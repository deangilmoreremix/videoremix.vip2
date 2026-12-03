import { describe, expect, it } from "vitest";
import { hasClerkSessionHint } from "../src/providers/clerkSessionHint";
import { needsFullAuth } from "../src/providers/AuthBoundary";

describe("hasClerkSessionHint", () => {
  it("is false with no cookies", () => {
    expect(hasClerkSessionHint("")).toBe(false);
  });

  it("is false for unrelated cookies", () => {
    expect(hasClerkSessionHint("theme=dark; _ga=GA1.2.3")).toBe(false);
  });

  it("is false when Clerk says signed out (__client_uat=0)", () => {
    expect(hasClerkSessionHint("__client_uat=0; theme=dark")).toBe(false);
    expect(hasClerkSessionHint("__client_uat_AbC123=0")).toBe(false);
  });

  it("is true when __client_uat holds a sign-in time", () => {
    expect(hasClerkSessionHint("a=b; __client_uat=1700000000")).toBe(true);
    expect(hasClerkSessionHint("__client_uat_AbC123=1700000000")).toBe(true);
  });

  it("is true when a session cookie is present", () => {
    expect(hasClerkSessionHint("__session=eyJhbGciOi")).toBe(true);
    expect(hasClerkSessionHint("__session_AbC123=eyJhbGciOi")).toBe(true);
  });

  it("ignores empty values and look-alike names", () => {
    expect(hasClerkSessionHint("__session=")).toBe(false);
    expect(hasClerkSessionHint("my__session=abc; __client_uatx=5")).toBe(false);
  });
});

describe("needsFullAuth", () => {
  it("lets a first-time anonymous visitor read the landing page without Clerk", () => {
    expect(needsFullAuth("/", "")).toBe(false);
  });

  it("loads Clerk for signed-in visitors on the landing page", () => {
    expect(needsFullAuth("/", "__client_uat=1700000000")).toBe(true);
  });

  it("always loads Clerk off the landing page", () => {
    for (const path of ["/signin", "/signup", "/dashboard", "/pricing", "/apps", "/admin"]) {
      expect(needsFullAuth(path, "")).toBe(true);
    }
  });
});

describe("hasClerkSessionHint with URL-safe suffixes", () => {
  it("accepts - and _ in the cookie suffix", () => {
    expect(hasClerkSessionHint("__session_ab-c_D=jwt")).toBe(true);
    expect(hasClerkSessionHint("__client_uat_Wj-p_Z=1700000000")).toBe(true);
    expect(hasClerkSessionHint("__client_uat_Wj-p_Z=0")).toBe(false);
  });
});
