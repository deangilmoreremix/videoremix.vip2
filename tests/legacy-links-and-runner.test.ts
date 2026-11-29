import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_REGISTRY } from "../src/config/appRegistry";
import { dashboardAppPath } from "../src/config/appScreens";
import { LEGACY_SLUG_ALIASES } from "../src/utils/appLaunch";
import { legacyAppDestination } from "../src/pages/LegacyAppRedirect";

const ROOT = join(__dirname, "..");

describe("old app links", () => {
  it("open every Awesome LLM app's dashboard screen", () => {
    for (const app of APP_REGISTRY.filter((entry) => entry.family === "awesome-llm")) {
      expect(legacyAppDestination(app.slug), app.slug).toBe(dashboardAppPath(app.slug));
    }
  });

  it("resolve legacy aliases of Awesome LLM apps", () => {
    const [alias, canonical] =
      Object.entries(LEGACY_SLUG_ALIASES).find(
        ([, target]) => APP_REGISTRY.find((app) => app.slug === target)?.family === "awesome-llm",
      ) ?? [];
    expect(alias).toBeTruthy();
    expect(legacyAppDestination(alias)).toBe(dashboardAppPath(canonical as string));
  });

  it("leave everything else on its existing page", () => {
    const external = APP_REGISTRY.find((app) => app.family === "external");
    expect(legacyAppDestination(external?.slug)).toBeNull();
    expect(legacyAppDestination("opulent-drive")).toBeNull();
    expect(legacyAppDestination(undefined)).toBeNull();
  });
});

describe("the deployable run-ai-app folder is the live runner", () => {
  const source = readFileSync(join(ROOT, "supabase/functions/run-ai-app/index.ts"), "utf8");

  it("runs on the user's key and has no credit gate", () => {
    expect(source).toContain("resolveProvider(");
    expect(source).not.toMatch(/credit_balances|CREDIT_BALANCE_UNAVAILABLE|creditGate/);
  });

  it("keeps the credit-gated version out of deploys (folder starts with _)", () => {
    expect(existsSync(join(ROOT, "supabase/functions/_run-ai-app-credits/credit-core.ts"))).toBe(true);
    expect(existsSync(join(ROOT, "supabase/functions/run-ai-app-live"))).toBe(false);
  });

  it("is open to the gateway, as it is live", () => {
    expect(readFileSync(join(ROOT, "supabase/config.toml"), "utf8")).toMatch(/\[functions\.run-ai-app\][^[]*verify_jwt = false/);
  });
});
