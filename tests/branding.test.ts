// Every page is branded VideoRemix.vip: no user-visible "SapienX" or
// "AgentOS" text, and every page title names VideoRemix.vip.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "../src");

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, out);
    else if (/\.(tsx|ts)$/.test(name) && !/\.test\.|\.spec\./.test(name)) out.push(path);
  }
  return out;
}

/** The file without comments, so notes about the upstream port don't count. */
function withoutComments(source: string): string {
  return source
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
}

const files = sourceFiles(SRC);

describe("branding", () => {
  it("never shows SapienX", () => {
    const hits = files.filter((file) => /sapienx/i.test(withoutComments(readFileSync(file, "utf8"))));
    expect(hits.map((file) => file.slice(SRC.length + 1))).toEqual([]);
  });

  it("never shows AgentOS as a product name", () => {
    const hits: string[] = [];
    for (const file of files) {
      const code = withoutComments(readFileSync(file, "utf8"));
      // Text between tags, and string literals that are labels or titles.
      for (const match of code.matchAll(/>([^<>{}]*\bAgentOS\b[^<>{}]*)</g)) hits.push(`${file}: ${match[1].trim()}`);
      for (const match of code.matchAll(/(?:label|title|aria-label|alt|placeholder)\s*[=:]\s*["'`]([^"'`]*\bAgentOS\b[^"'`]*)["'`]/g)) {
        hits.push(`${file}: ${match[1]}`);
      }
    }
    // The Agno framework's own name in an upstream app's description is fine.
    expect(hits.filter((hit) => !/Agno/.test(hit))).toEqual([]);
  });

  it("names VideoRemix.vip in every page title", () => {
    const missing: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(/<title>([\s\S]*?)<\/title>/g)) {
        const title = match[1];
        // SEO.tsx builds its title from a prop and appends the brand itself.
        if (title.trim() === "{fullTitle}") continue;
        if (!/VideoRemix/.test(title)) missing.push(`${file.slice(SRC.length + 1)}: ${title.trim()}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("no longer calls itself a marketing personalization platform in titles or taglines", () => {
    const pages = [...files, join(SRC, "../index.html")];
    const hits = pages.filter((file) => /marketing personalization platform/i.test(
      (readFileSync(file, "utf8").match(/<title>[\s\S]*?<\/title>|<meta name="description"[^>]*>|>\s*Marketing Personalization Platform\s*</gi) ?? []).join("\n"),
    ));
    expect(hits).toEqual([]);
  });
});
