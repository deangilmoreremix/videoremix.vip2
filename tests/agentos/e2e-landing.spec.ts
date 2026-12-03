// tests/agentos/e2e-landing.spec.ts
//
// Smoke test for the landing page at "/". Runs through the same config as the
// AgentOS e2e spec:
//   AGENTOS_BASE_URL=http://localhost:4173 npx playwright test --config=playwright.agentos.config.ts e2e-landing
import { expect, test } from "@playwright/test";

test.describe("landing page", () => {
  test("renders and has no uncaught errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("AI apps");
    await expect(page.getByRole("link", { name: /start free/i }).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("does not scroll sideways on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("gallery tabs switch the screenshot", async ({ page }) => {
    await page.goto("/");
    const tab = page.getByRole("button", { name: "Dashboard", exact: true });
    await tab.scrollIntoViewIfNeeded();
    await tab.click();
    await expect(tab).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('img[src="/landing/dashboard-home.jpg"]')).toBeVisible();
  });

  test("pricing toggle changes the price", async ({ page }) => {
    await page.goto("/");
    const lifetime = page.getByRole("button", { name: /^lifetime$/i });
    await lifetime.scrollIntoViewIfNeeded();
    await lifetime.click();
    await expect(page.getByText("$699")).toBeVisible();
    await expect(page.getByText("$1999")).toBeVisible();
  });

  test("FAQ expands and shows every question", async ({ page }) => {
    await page.goto("/");
    const question = page.getByRole("button", { name: /Where is my API key kept/ });
    await question.scrollIntoViewIfNeeded();
    await question.click();
    await expect(question).toHaveAttribute("aria-expanded", "true");
    await page.getByRole("button", { name: /Show all/ }).click();
    await expect(page.locator('button[aria-controls^="faq-"]')).toHaveCount(6);
  });

  test("motion is off when the visitor asks for reduced motion", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    const marquee = page.locator(".lp-marquee-track").first();
    await expect(marquee).toBeVisible();
    expect(await marquee.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await context.close();
  });
});
