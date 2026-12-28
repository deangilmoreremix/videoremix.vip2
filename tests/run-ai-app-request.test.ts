// The live runner's Responses requests are valid, and every slug the
// browser sends has a config (or is a known gap, listed below).
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_CONFIGS, getAppConfig, type AppConfig } from "../supabase/functions/run-ai-app/app-configs";
import {
  buildResponseTools,
  buildResponsesRequest,
  imageInput,
} from "../supabase/functions/run-ai-app/responses-request";

const ROOT = join(__dirname, "..");
const VALID_TOOL_TYPES = new Set(["web_search", "code_interpreter", "file_search"]);

const config = (tools: AppConfig["tools"]): AppConfig => ({
  systemPrompt: "You are a test app.",
  model: "gpt-4o-mini",
  expectedOutputKeys: ["summary"],
  tools,
});

describe("run-ai-app Responses request", () => {
  it("sends instructions, never the unknown instruction field", () => {
    const body = buildResponsesRequest({ config: config([]), inputs: { request: "hi" }, model: "gpt-4o-mini", stream: false });
    expect(body.instructions).toMatch(/Expected keys: summary/);
    expect(body).not.toHaveProperty("instruction");
    expect(body).not.toHaveProperty("tools");
    expect(body.input).toMatch(/request: hi/);
  });

  it("builds only valid tools for every live config", () => {
    for (const [slug, app] of Object.entries(APP_CONFIGS)) {
      for (const tool of buildResponseTools(app.tools, {})) {
        expect(VALID_TOOL_TYPES.has(tool.type as string), `${slug}: ${String(tool.type)}`).toBe(true);
      }
    }
  });

  it("maps labels to Responses tools", () => {
    expect(buildResponseTools(["web_search_preview", "code_execution", "vision", "realtime"], {})).toEqual([
      { type: "web_search" },
      { type: "code_interpreter", container: { type: "auto" } },
    ]);
  });

  it("sends file_search only with bounded vector store ids", () => {
    expect(buildResponseTools(["file_search"], {})).toEqual([]);
    const ids = Array.from({ length: 15 }, (_, i) => `vs_${i}`);
    const [tool] = buildResponseTools(["file_search"], { vector_store_ids: [...ids, 5, "", "x".repeat(200)] });
    expect(tool).toEqual({ type: "file_search", vector_store_ids: ids.slice(0, 10) });
    const body = buildResponsesRequest({
      config: config(["file_search"]),
      inputs: { vector_store_ids: ["vs_1"], question: "q" },
      model: "m",
      stream: true,
    });
    expect(body.input).not.toMatch(/vs_1/);
  });

  it("sends a vision app's image as input_image", () => {
    const body = buildResponsesRequest({
      config: config(["vision"]),
      inputs: { imageUrl: "https://example.com/a.png", question: "what is this" },
      model: "m",
      stream: false,
    });
    expect(body.input).toEqual([
      {
        role: "user",
        content: [
          { type: "input_text", text: expect.stringContaining("question: what is this") },
          { type: "input_image", image_url: "https://example.com/a.png" },
        ],
      },
    ]);
    expect(imageInput({ image: "not a url" })).toBeNull();
    expect(typeof buildResponsesRequest({ config: config(["vision"]), inputs: { q: "x" }, model: "m", stream: false }).input).toBe("string");
  });

  it("is what both transports send", () => {
    const source = readFileSync(join(ROOT, "supabase/functions/run-ai-app/index.ts"), "utf8");
    expect(source.match(/buildResponsesRequest\(\{/g)?.length).toBe(2);
    expect(source).not.toMatch(/\.instruction\s*=/);
    expect(source).toMatch(/ALLOW_PLATFORM_REALTIME/);
  });
});

describe("run-ai-app strips keys at any depth", () => {
  it("removes nested key fields", async () => {
    (globalThis as unknown as { Deno: unknown }).Deno ??= { env: { get: () => undefined } };
    const { stripKeyFields } = await import("../supabase/functions/run-ai-app/credentials");
    expect(
      stripKeyFields({ settings: { openai_api_key: "sk-x", tone: "calm" }, list: [{ apiKey: "k", n: 1 }], q: "hi" }),
    ).toEqual({ settings: { tone: "calm" }, list: [{ n: 1 }], q: "hi" });
  });
});

// Slugs the browser can send that have no runner config yet. They are not
// Awesome LLM apps (those all resolve); a new slug must not join this list
// silently.
const KNOWN_GAPS = new Set([
  "academic-researcher",
  "openai-agentic-rag",
  "ai-funnelcraft",
  "ai-personalizationstudio",
  "ai-personalizedcontent",
  "ai-profilegen",
  "ai-router-ai-design-studio",
  "ai-salesassistant",
  "ai-salespage",
  "ai-screenrecorder",
  "ai-signature",
  "ai-skills",
  "ai-videoeditor",
  "code-reviewer",
  "content-creator",
  "data-analyst",
  "debugger",
  "decision-helper",
  "editor",
  "email-drafter",
  "fact-checker",
  "fullstack-developer",
  "local-contract-summary-ai",
  "local-risk-decision-ai-py",
  "meeting-notes",
  "project-planner",
  "python-expert",
  "referrals",
  "research-agent-openai-interaction-api",
  "salesmax",
  "smartcrmcloser",
  "openai-stateful-chat",
  "strategy-advisor",
  "technical-writer",
  "ux-designer",
  "visualization-expert",
]);

describe("run-ai-app configs cover the browser's slugs", () => {
  it("resolves every app component and converted page slug", () => {
    const slugs = new Set<string>();
    const registry = readFileSync(join(ROOT, "src/components/ai/apps/registry.ts"), "utf8");
    for (const match of registry.matchAll(/^\s*"([a-z0-9-]+)":\s*\(\)\s*=>\s*import/gm)) slugs.add(match[1]);
    const pages = join(ROOT, "src/pages/agents");
    for (const file of readdirSync(pages).filter((name) => name.endsWith(".tsx"))) {
      const source = readFileSync(join(pages, file), "utf8");
      for (const match of source.matchAll(/runViaRunner\(\s*["']([a-z0-9-]+)["']/g)) slugs.add(match[1]);
    }
    const missing = [...slugs].filter((slug) => !getAppConfig(slug) && !KNOWN_GAPS.has(slug));
    expect(missing).toEqual([]);
    expect(getAppConfig("email-memory-assistant")?.model).toBe("gpt-4o-mini");
  });
});

describe("edge function imports", () => {
  it("every relative import in supabase/functions resolves", () => {
    const base = join(ROOT, "supabase/functions");
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|tsx)$/.test(name)) files.push(path);
      }
    };
    walk(base);
    const broken: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(/(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g)) {
        if (!existsSync(resolve(dirname(file), match[1]))) broken.push(`${file.slice(base.length + 1)} -> ${match[1]}`);
      }
    }
    expect(broken).toEqual([]);
  });
});

describe("shared edge function modules", () => {
  it("parse, with no duplicate declarations", () => {
    // esbuild runs in a plain Node process: it cannot run inside jsdom.
    const script = `
      const fs = require("fs"), esbuild = require("esbuild");
      const dir = "supabase/functions/_shared";
      for (const name of fs.readdirSync(dir)) {
        if (name.endsWith(".ts")) esbuild.transformSync(fs.readFileSync(dir + "/" + name, "utf8"), { loader: "ts", sourcefile: name });
      }`;
    expect(() => execFileSync(process.execPath, ["-e", script], { cwd: ROOT, stdio: "pipe" })).not.toThrow();
  });
});

describe("edge functions", () => {
  it("every function entry point parses", () => {
    const script = `
      const fs = require("fs"), esbuild = require("esbuild");
      const base = "supabase/functions";
      for (const dir of fs.readdirSync(base)) {
        const file = base + "/" + dir + "/index.ts";
        if (!dir.startsWith("_") && fs.existsSync(file)) esbuild.transformSync(fs.readFileSync(file, "utf8"), { loader: "ts", sourcefile: file });
      }`;
    expect(() => execFileSync(process.execPath, ["-e", script], { cwd: ROOT, stdio: "pipe" })).not.toThrow();
  }, 30_000);
});

describe("account and checkout functions", () => {
  it.each(["change-user-password", "create-checkout-session"])("%s checks who is calling", (name) => {
    const source = readFileSync(join(ROOT, `supabase/functions/${name}/index.ts`), "utf8");
    expect(source).toMatch(/auth\.getUser\(token\)/);
  });
});

describe("purchase import", () => {
  it("requires a super admin before reading the upload", () => {
    const source = readFileSync(join(ROOT, "supabase/functions/import-personalizer-purchases/index.ts"), "utf8");
    const check = source.indexOf('rpc("is_super_admin")');
    expect(check).toBeGreaterThan(0);
    expect(check).toBeLessThan(source.indexOf("await req.json()"));
    expect(source).toMatch(/isSuperAdmin !== true[\s\S]*?status: 403/);
  });
});
