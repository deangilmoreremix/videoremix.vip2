// src/providers/clerkSessionHint.ts
//
// Clerk leaves two cookies on the app's own domain that say whether a visitor
// is signed in, readable without loading Clerk:
//   __client_uat[_suffix]  seconds since sign-in, or 0 when signed out
//   __session[_suffix]     the session JWT, present only when signed in
// A first-time visitor has neither. The landing page uses this to skip loading
// Clerk for visitors who cannot be signed in. It is a hint, not an
// authentication check: nothing is authorised on it, and a wrong "no" only
// means the real providers load when the visitor goes to another page.

const COOKIE = /^(__client_uat|__session)(_[A-Za-z0-9_-]+)?$/;

export const hasClerkSessionHint = (cookieString?: string): boolean => {
  const raw = cookieString ?? (typeof document === "undefined" ? "" : document.cookie);
  if (!raw) return false;
  for (const part of raw.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const name = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    const match = COOKIE.exec(name);
    if (!match || !value) continue;
    if (match[1] === "__client_uat" && value === "0") continue;
    return true;
  }
  return false;
};
