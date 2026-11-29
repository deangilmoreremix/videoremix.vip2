// supabase/functions/run-ai-app/responses-request.ts
//
// Builds the Responses API request for one app run. Both transports (HTTP and
// WebSocket) in index.ts use it. It has no Deno APIs, so vitest can test it.
//
// The configs label what each app needs (web search, files, vision, code,
// realtime). Not every label is a Responses tool, so this module translates them:
//   web_search_preview -> { type: "web_search" }  (OpenAI and xAI both accept it)
//   code_execution     -> { type: "code_interpreter", container: { type: "auto" } }
//   file_search        -> sent only with vector store ids the browser supplied
//   vision             -> the image goes in as an input_image part, not a tool
//   realtime           -> handled by the separate realtime socket, not a tool

import type { AppConfig, ToolType } from "./app-configs.ts";

const MAX_VECTOR_STORE_IDS = 10;
const MAX_VECTOR_STORE_ID_LENGTH = 128;
const VECTOR_STORE_KEYS = ["vector_store_ids", "vectorStoreIds", "vector_store_id", "vectorStoreId"];
const IMAGE_KEYS = ["image_url", "imageUrl", "image", "propertyImage", "screenshot", "screenshotUrl"];

type Inputs = Record<string, unknown>;

function asInputs(inputs: unknown): Inputs {
  return typeof inputs === "object" && inputs !== null && !Array.isArray(inputs) ? (inputs as Inputs) : {};
}

/** The vector store ids the browser sent: strings only, bounded in count and length. */
export function vectorStoreIds(inputs: unknown): string[] {
  const given = asInputs(inputs);
  const raw = VECTOR_STORE_KEYS.map((key) => given[key]).find((value) => value !== undefined && value !== null);
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return list
    .filter((id): id is string => typeof id === "string")
    .map((id) => id.trim())
    .filter((id) => id.length > 0 && id.length <= MAX_VECTOR_STORE_ID_LENGTH)
    .slice(0, MAX_VECTOR_STORE_IDS);
}

/** The Responses tools for an app's labels. Labels that are not tools are left out. */
export function buildResponseTools(toolTypes: ToolType[] | undefined, inputs: unknown): Record<string, unknown>[] {
  const tools: Record<string, unknown>[] = [];
  for (const toolType of toolTypes ?? []) {
    switch (toolType) {
      case "web_search_preview":
        tools.push({ type: "web_search" });
        break;
      case "code_execution":
        tools.push({ type: "code_interpreter", container: { type: "auto" } });
        break;
      case "file_search": {
        const ids = vectorStoreIds(inputs);
        if (ids.length > 0) tools.push({ type: "file_search", vector_store_ids: ids });
        break;
      }
      // "vision" and "realtime" are capabilities, not tools.
    }
  }
  return tools;
}

/** The image an app was given, when it is a URL the model can fetch or a data URL. */
export function imageInput(inputs: unknown): string | null {
  const given = asInputs(inputs);
  for (const key of IMAGE_KEYS) {
    const value = given[key];
    if (typeof value !== "string") continue;
    const trimmed = value.trim();
    if (/^https?:\/\/\S+$/i.test(trimmed) || /^data:image\/[a-z0-9.+-]+;base64,/i.test(trimmed)) return trimmed;
  }
  return null;
}

/** The prompt text: context, the app's instructions, then each input on its own line. */
export function buildPromptText(config: AppConfig, inputs: unknown, context?: string): string {
  let text = context ? `${context}\n\n` : "";
  text += `${config.systemPrompt}\n\n`;
  if (typeof inputs === "object" && inputs !== null) {
    for (const [key, value] of Object.entries(inputs as Inputs)) {
      if (VECTOR_STORE_KEYS.includes(key)) continue;
      if (value === undefined || value === null || value === "") continue;
      const formatted = typeof value === "object" ? JSON.stringify(value, null, 2) : String(value);
      text += `\n${key}: ${formatted}`;
    }
  } else if (inputs !== undefined && inputs !== null) {
    text += String(inputs);
  }
  return text;
}

export interface BuildRequestOptions {
  config: AppConfig;
  inputs: unknown;
  context?: string;
  model: string;
  stream: boolean;
}

/** The full Responses API request body for one run. */
export function buildResponsesRequest({ config, inputs, context, model, stream }: BuildRequestOptions) {
  const text = buildPromptText(config, inputs, context);
  const image = config.tools?.includes("vision") ? imageInput(inputs) : null;
  const body: Record<string, unknown> = {
    model,
    input: image
      ? [
          {
            role: "user",
            content: [
              { type: "input_text", text },
              { type: "input_image", image_url: image },
            ],
          },
        ]
      : text,
    stream,
    instructions:
      `Return valid JSON matching the expected output structure. No additional text outside JSON. ` +
      `Expected keys: ${config.expectedOutputKeys.join(", ")}`,
  };
  const tools = buildResponseTools(config.tools, inputs);
  if (tools.length > 0) body.tools = tools;
  return body;
}
