// supabase/functions/run-ai-app/index.ts
// OpenAI Responses API Integration with Streaming & Tool Support
// App tool labels are translated into valid Responses tools in responses-request.ts.
// Realtime voice sessions are off unless ALLOW_PLATFORM_REALTIME=true (they use the platform key).
// Realtime voice sessions via handleRealtimeSession (mode=realtime query param)
// code_execution traces (code_execution_call/output) are captured in verificationTrace

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getAppConfig } from "./app-configs.ts";
import { buildResponsesRequest } from "./responses-request.ts";
import { MISSING_KEY_MESSAGE, resolveProvider, stripKeyFields } from "./credentials.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, upgrade",
};

interface RunAIAppRequest {
  appSlug: string;
  inputs: Record<string, any>;
  context?: string;
  userId?: string;
  stream?: boolean;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.headers.get("upgrade") === "websocket") {
    const url = new URL(req.url);
    const mode = url.searchParams.get("mode");
    if (mode === "realtime") {
      return handleRealtimeSession(req);
    }
    return handleWebSocket(req);
  }

  try {
    const body = await req.json();
    const { appSlug, context, userId, stream = true }: RunAIAppRequest = body;
    // The user's own key pays for the run; it never stays in the inputs,
    // which are written into the prompt below.
    const provider = resolveProvider(body.credentials, body.inputs);
    const inputs = stripKeyFields(body.inputs) as RunAIAppRequest["inputs"];

    if (!appSlug) {
      return new Response(JSON.stringify({ error: "appSlug is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const config = getAppConfig(appSlug);

    if (!provider) {
      return new Response(JSON.stringify({ error: MISSING_KEY_MESSAGE, code: "missing_api_key" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!config) {
      const fallback = {
        success: true,
        appSlug,
        output: {
          summary: `${appSlug} has no configuration on this server yet.`,
          message: "Add your OpenAI key in Supabase Edge secrets",
        },
        metadata: { model: "fallback", demo: true, timestamp: new Date().toISOString() },
      };
      return new Response(JSON.stringify(fallback), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // The Responses request: valid tools only, `instructions`, and the image
    // as input for vision apps (responses-request.ts).
    const requestBody = buildResponsesRequest({
      config,
      inputs,
      context,
      model: provider.model ?? (config.model || "gpt-4o-mini"),
      stream: stream !== false,
    });

    // Make the API call, on the user's own key
    const response = await fetch(provider.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("OpenAI API error:", response.status, errText);
      throw new Error(`OpenAI error ${response.status}: ${errText}`);
    }

    // Handle streaming response
    if (stream !== false) {
      const contentType = response.headers.get("content-type");

      if (contentType?.includes("text/event-stream")) {
        // Return streaming response directly to client
        return new Response(response.body, {
          headers: {
            ...corsHeaders,
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
          },
        });
      }
    }

    // Non-streaming response processing
    const openaiData = await response.json();

    // Parse output from Responses API format
    let parsedOutput = parseResponseOutput(openaiData);

    const result = {
      success: true,
      appSlug,
      output: parsedOutput,
      metadata: {
        model: openaiData.model || config.model,
        tokensUsed: openaiData.usage?.total_tokens || 0,
        latencyMs: openaiData.latency?.total_ms || 0,
        timestamp: new Date().toISOString(),
        userId: userId || null,
        toolsUsed: config.tools || [],
      },
    };

    // Record usage for billing
    if (userId) {
      const tokensUsed = openaiData.usage?.total_tokens || 0;
      try {
        await supabase.rpc("record_ai_app_run", {
          user_uuid: userId,
          app_slug: appSlug,
          tokens: tokensUsed,
        });
      } catch (usageErr) {
        console.error("Failed to record usage:", usageErr);
      }
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("run-ai-app error:", error);
    return new Response(JSON.stringify({ error: error.message || "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function handleWebSocket(req: Request): Promise<Response> {
  const upgrader = Deno.upgradeWebSocket(req);

  const { socket, response } = upgrader;

  socket.onopen = () => {
    console.log("WebSocket connected");
  };

  socket.onmessage = async (event) => {
    try {
      const data = JSON.parse(event.data);
      const { appSlug, context, userId, stream = true } = data;
      const provider = resolveProvider(data.credentials, data.inputs);
      const inputs = stripKeyFields(data.inputs);

      if (!appSlug) {
        socket.send(JSON.stringify({ error: "appSlug is required" }));
        socket.close();
        return;
      }

      const supabase = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      );

      const config = getAppConfig(appSlug);

      if (!provider) {
        socket.send(JSON.stringify({ error: MISSING_KEY_MESSAGE, code: "missing_api_key" }));
        socket.close();
        return;
      }

      if (!config) {
        socket.send(JSON.stringify({
          success: true,
          appSlug,
          output: {
            summary: `${appSlug} has no configuration on this server yet.`,
            message: "Add your OpenAI key in Supabase Edge secrets",
          },
          metadata: { model: "fallback", demo: true, timestamp: new Date().toISOString() },
        }));
        socket.close();
        return;
      }

      const requestBody = buildResponsesRequest({
        config,
        inputs,
        context,
        model: provider.model ?? (config.model || "gpt-4o-mini"),
        stream: stream !== false,
      });

      const response = await fetch(provider.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${provider.apiKey}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error("OpenAI API error:", response.status, errText);
        socket.send(JSON.stringify({ error: `OpenAI error ${response.status}: ${errText}` }));
        socket.close();
        return;
      }

      if (stream !== false && response.headers.get("content-type")?.includes("text/event-stream")) {
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader!.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6);
              if (data === "[DONE]") {
                socket.send(JSON.stringify({ type: "done" }));
              } else {
                socket.send(JSON.stringify({ type: "chunk", data }));
              }
            }
          }
        }

        socket.send(JSON.stringify({ type: "done" }));
      } else {
        const openaiData = await response.json();
        const parsedOutput = parseResponseOutput(openaiData);
        socket.send(JSON.stringify({
          success: true,
          appSlug,
          output: parsedOutput,
          metadata: {
            model: openaiData.model || config.model,
            tokensUsed: openaiData.usage?.total_tokens || 0,
            latencyMs: openaiData.latency?.total_ms || 0,
            timestamp: new Date().toISOString(),
            userId: userId || null,
            toolsUsed: config.tools || [],
          },
        }));
      }

      socket.close();
    } catch (error: any) {
      console.error("WebSocket error:", error);
      socket.send(JSON.stringify({ error: error.message || "Internal error" }));
      socket.close();
    }
  };

  socket.onerror = (error) => {
    console.error("WebSocket error:", error);
  };

  socket.onclose = () => {
    console.log("WebSocket closed");
  };

  return response;
}

/**
 * Safely extract stdout/stderr/exitCode from code_execution tool output items.
 * Never throws - returns a safe default on any malformed input.
 */
function safeExtractCodeExecutionOutput(item: any): { stdout: string; stderr: string; exitCode: number } {
  try {
    if (item.type === "code_execution_output") {
      let stdout = "";
      let stderr = "";
      let exitCode = 0;
      if (typeof item.output === "string") {
        stdout = item.output;
      } else if (item.output && typeof item.output === "object") {
        stdout = item.output.stdout || "";
        stderr = item.output.stderr || "";
        exitCode = item.output.exitCode || 0;
      }
      return { stdout, stderr, exitCode };
    }
    return { stdout: "", stderr: "", exitCode: 0 };
  } catch {
    return { stdout: "", stderr: "", exitCode: 0 };
  }
}

/**
 * Parse the OpenAI Responses API output into a structured format.
 * Handles code_execution_call / code_execution_output items (2026 shape) and
 * surfaces captured output under verificationTrace for JSON final answers.
 * Never throws on unknown item types.
 */
function parseResponseOutput(data: any): any {
  if (data.error) {
    throw new Error(data.error.message || "API Error");
  }

  if (data.output && Array.isArray(data.output)) {
    const textParts: string[] = [];
    const toolCalls: any[] = [];
    const outputTexts: any[] = [];
    let verificationTrace: any = undefined;

    for (const item of data.output) {
      if (!item || typeof item.type !== "string") {
        continue;
      }
      switch (item.type) {
        // Code Interpreter (what responses-request.ts asks for): the code and
        // its logs. Only real logs from the provider go into the trace.
        case "code_interpreter_call": {
          const logs = Array.isArray(item.outputs)
            ? item.outputs
                .filter((part: any) => part && part.type === "logs" && typeof part.logs === "string")
                .map((part: any) => part.logs)
                .join("\n")
            : "";
          toolCalls.push({
            id: item.id,
            callId: item.id,
            toolType: "code_interpreter_call",
            code: typeof item.code === "string" ? item.code : "",
            output: logs,
          });
          if (logs) {
            verificationTrace ??= { executedCode: "", stdout: "", stderr: "", passed: false };
            verificationTrace.executedCode = typeof item.code === "string" ? item.code : "";
            verificationTrace.stdout = logs;
          }
          break;
        }

        case "code_execution_call":
          toolCalls.push({
            id: item.id,
            name: item.name || "code_execution",
            arguments: item.arguments || "",
            callId: item.call_id || item.id,
            toolType: "code_execution_call",
          });
          break;

        case "code_execution_output": {
          const extracted = safeExtractCodeExecutionOutput(item);
          toolCalls.push({
            id: item.id,
            callId: item.call_id || item.id,
            toolType: "code_execution_output",
            output: extracted.stdout,
            stderr: extracted.stderr,
            exitCode: extracted.exitCode,
          });
          if (!verificationTrace) {
            verificationTrace = { executedCode: "", stdout: "", stderr: "", passed: false };
          }
          verificationTrace.stdout = extracted.stdout;
          verificationTrace.stderr = extracted.stderr;
          verificationTrace.passed = extracted.exitCode === 0;
          break;
        }

        case "message":
          if (item.content) {
            for (const content of item.content) {
              if (content.type === "output_text") {
                textParts.push(content.text || "");
              }
            }
          }
          break;

        case "output_text":
          if (item.text) {
            textParts.push(item.text);
          }
          if (item.annotations) {
            outputTexts.push({ type: "text_with_annotations", content: item.text, annotations: item.annotations });
          } else {
            outputTexts.push(item.text);
          }
          break;

        case "function_call":
          toolCalls.push({
            id: item.id,
            name: item.name,
            arguments: item.arguments,
            callId: item.call_id,
          });
          break;

        case "function_call_output":
          toolCalls.push({
            id: item.id,
            output: item.output,
            callId: item.call_id,
          });
          break;

        case "reasoning":
          if (item.summary) {
            outputTexts.push({ type: "reasoning", content: item.summary });
          }
          break;

        default:
          if (item.text) {
            textParts.push(item.text);
          }
      }
    }

    if (toolCalls.length > 0) {
      const result: any = {
        toolCalls,
        usage: "Tool execution completed",
      };
      if (verificationTrace) {
        result.verificationTrace = verificationTrace;
      }
      return result;
    }

    const combinedText = textParts.join("\n").trim();

    if (!combinedText) {
      return { message: "No output generated" };
    }

    try {
      const parsed = JSON.parse(combinedText);
      if (verificationTrace) {
        parsed.verificationTrace = verificationTrace;
      }
      return parsed;
    } catch {
      return {
        content: combinedText,
        formatted: outputTexts.length > 0 ? outputTexts : undefined,
        ...(verificationTrace ? { verificationTrace } : {}),
      };
    }
  }

  if (data.output_text) {
    try {
      return JSON.parse(data.output_text);
    } catch {
      return { content: data.output_text };
    }
  }

  if (data.error) {
    throw new Error(data.error.message || "Unknown error");
  }

  return data;
}

async function handleRealtimeSession(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const appSlug = url.searchParams.get("appSlug");
  const voice = url.searchParams.get("voice");
  const accessToken = url.searchParams.get("access_token") || url.searchParams.get("token");

  if (!appSlug) {
    return new Response(JSON.stringify({ error: "appSlug is required" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Extract and validate user from Supabase JWT (passed as query param for browser WebSocket compatibility)
  let authenticatedUserId: string | null = null;
  if (accessToken) {
    try {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      );
      const { data: { user } } = await supabase.auth.getUser(accessToken);
      authenticatedUserId = user?.id ?? null;
    } catch (e) {
      console.warn("Realtime access_token validation failed (continuing):", e);
    }
  }

  // Voice sessions run on the platform's key, and customers' runs never use
  // the platform's key. Until voice sessions take the user's own key they are
  // off, unless the operator turns them on deliberately.
  if (Deno.env.get("ALLOW_PLATFORM_REALTIME") !== "true") {
    return new Response(
      JSON.stringify({
        error: "Voice sessions are not available yet. Use the app's text mode with your own key.",
        code: "realtime_unavailable",
      }),
      { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  const config = getAppConfig(appSlug);
  const openaiKey = Deno.env.get("OPENAI_API_KEY");

  if (!config || !openaiKey) {
    return new Response(JSON.stringify({ error: "App not found or OpenAI key not configured" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const realtimeVoice = config.realtimeVoice || voice || "alloy";

  if (!config.tools?.includes("realtime")) {
    return new Response(JSON.stringify({ error: "Realtime not enabled for this app" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let ephemeralToken: string;
  let sessionModel: string;

  try {
    const sessionRes = await fetch("https://api.openai.com/v1/realtime/sessions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-realtime-mini",
        modalities: ["audio", "text"],
        voice: realtimeVoice,
        instructions: config.systemPrompt || "You are a helpful AI assistant.",
      }),
    });

    if (!sessionRes.ok) {
      const errText = await sessionRes.text();
      console.error("Realtime session creation failed:", sessionRes.status, errText);
      return new Response(JSON.stringify({ error: `OpenAI error ${sessionRes.status}: ${errText}` }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const sessionData = await sessionRes.json();
    ephemeralToken = sessionData.client_secret?.value;
    sessionModel = sessionData.model || "gpt-realtime-mini";

    if (!ephemeralToken) {
      return new Response(JSON.stringify({ error: "No ephemeral token returned from OpenAI" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  } catch (err: any) {
    console.error("Failed to create realtime session:", err);
    return new Response(JSON.stringify({ error: err.message || "Failed to create realtime session" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const upgrader = Deno.upgradeWebSocket(req);
  const { socket: clientSocket, response } = upgrader;

  let openaiSocket: WebSocket | null = null;
  let sessionStartTime: number | null = null;
  const userId: string | null = authenticatedUserId; // from validated access_token query param (or null)

  clientSocket.onopen = () => {
    console.log(`Realtime session started for app=${appSlug} voice=${realtimeVoice}`);
    sessionStartTime = Date.now();

    try {
      openaiSocket = new WebSocket(
        `wss://api.openai.com/v1/realtime?model=${sessionModel}`,
        ["realtime", `openai-insecure-api-key.${ephemeralToken}`],
      );

      openaiSocket.onopen = () => {
        console.log("OpenAI Realtime WebSocket opened");
        openaiSocket!.send(JSON.stringify({
          type: "session.update",
          session: {
            modalities: ["audio", "text"],
            voice: realtimeVoice,
            instructions: config.systemPrompt || "You are a helpful AI assistant.",
          },
        }));
      };

      openaiSocket.onmessage = (event: MessageEvent) => {
        try {
          const msg = JSON.parse(event.data);
          if (clientSocket.readyState === WebSocket.OPEN) {
            clientSocket.send(JSON.stringify(msg));
          }

          if (msg.type === "response.output_text.delta" || msg.type === "response.text.delta") {
            const textDelta = msg.delta?.text || msg.text || "";
            if (textDelta.length > 0) {
              let parsedJson: any = null;
              try {
                const soFar = (msg._accumulatedText || "") + textDelta;
                msg._accumulatedText = soFar;
                const trimmed = soFar.trim();
                if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
                  parsedJson = JSON.parse(trimmed);
                } else if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
                  parsedJson = JSON.parse(trimmed);
                }
              } catch {}
              if (parsedJson && clientSocket.readyState === WebSocket.OPEN) {
                clientSocket.send(JSON.stringify({ type: "json_delta", data: parsedJson }));
              }
            }
          }
        } catch (err) {
          console.error("Error forwarding OpenAI message:", err);
        }
      };

      openaiSocket.onerror = (err) => {
        console.error("OpenAI Realtime WebSocket error:", err);
      };

      openaiSocket.onclose = (event) => {
        console.log("OpenAI Realtime WebSocket closed:", event.code, event.reason);
        if (clientSocket.readyState === WebSocket.OPEN) {
          clientSocket.close(event.code || 1000, event.reason || "OpenAI connection closed");
        }
      };
    } catch (err) {
      console.error("Failed to create OpenAI WebSocket:", err);
      clientSocket.send(JSON.stringify({ error: "Failed to connect to OpenAI Realtime" }));
      clientSocket.close();
    }
  };

  clientSocket.onmessage = async (event: MessageEvent) => {
    if (!openaiSocket || openaiSocket.readyState !== WebSocket.OPEN) {
      return;
    }
    try {
      const msg = JSON.parse(event.data);
      openaiSocket.send(JSON.stringify(msg));
    } catch (err) {
      console.error("Error forwarding client message to OpenAI:", err);
    }
  };

  clientSocket.onerror = (err) => {
    console.error("Client WebSocket error:", err);
  };

  clientSocket.onclose = () => {
    console.log("Client WebSocket closed, cleaning up OpenAI connection");
    if (openaiSocket && openaiSocket.readyState === WebSocket.OPEN) {
      openaiSocket.close();
    }
    if (sessionStartTime && userId) {
      const durationSeconds = (Date.now() - sessionStartTime) / 1000;
      recordRealtimeUsage(userId, appSlug, durationSeconds).catch((err) => {
        console.error("Failed to record realtime usage:", err);
      });
    }
  };

  return response;
}

async function recordRealtimeUsage(userId: string, appSlug: string, seconds: number): Promise<void> {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );
    await supabase.rpc("record_ai_app_run", {
      user_uuid: userId,
      app_slug: appSlug,
      tokens: 0,
    });
  } catch (err) {
    console.error("recordRealtimeUsage error:", err);
  }
}