// src/providers/AuthBoundary.tsx
//
// Chooses how much auth the app needs right now.
//
//   * First-time anonymous visitor on "/"  -> AnonymousAuthProvider: signed out,
//     no Clerk script, no Supabase client, no auth sync. The landing page is
//     the whole story there.
//   * Anyone with a Clerk session cookie, or on any other route -> the real
//     providers (Clerk + AuthProvider), loaded as one chunk.
//
// The switch is decided during render from the current path, so a route that
// needs Clerk (/signin, /dashboard, /pricing ...) never renders without it.
// It is one-way: once the real providers are in, they stay. Moving from the
// anonymous to the real providers remounts the app once, on a navigation.

import React, { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { AnonymousAuthProvider } from "../context/AuthContextCore";
import { hasClerkSessionHint } from "./clerkSessionHint";

let fullAuthModule: Promise<typeof import("./FullAuth")> | null = null;
const loadFullAuth = () => (fullAuthModule ??= import("./FullAuth"));
// React.lazy keeps a rejected import forever, so when the chunk fails to load
// the only reliable recovery is a reload of the current URL (see FullAuthError).
const FullAuth = lazy(loadFullAuth);

/** True when the landing page can run without Clerk. Exported for tests. */
export const needsFullAuth = (pathname: string, cookieString?: string): boolean =>
  pathname !== "/" || hasClerkSessionHint(cookieString);

/** Shown when the auth chunk could not be downloaded. Reloading is the retry. */
class FullAuthErrorBoundary extends React.Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    fullAuthModule = null;
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" style={{ padding: "4rem 1rem", textAlign: "center", color: "#fff", background: "#0b1020", minHeight: "100vh" }}>
        <p>Something went wrong while loading sign-in.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{ marginTop: "1rem", padding: "0.6rem 1.2rem", borderRadius: 8, background: "#e6007a", color: "#fff" }}
        >
          Reload page
        </button>
      </div>
    );
  }
}

export const AuthBoundary: React.FC<{ children: ReactNode; fallback: ReactNode }> = ({ children, fallback }) => {
  const { pathname } = useLocation();
  const [sticky, setSticky] = useState(() => needsFullAuth(pathname));
  const full = sticky || needsFullAuth(pathname);

  useEffect(() => {
    if (full && !sticky) setSticky(true);
  }, [full, sticky]);

  // While anonymous on the landing page, fetch the real providers in the
  // background (not run) so the first navigation to /signin etc. is instant:
  // after the first interaction, or after a few seconds.
  useEffect(() => {
    if (full) return;
    // A failed warm-up is harmless: the landing page does not need Clerk, and
    // a navigation that does will load it (and report its own failure).
    const warm = () => {
      loadFullAuth().catch(() => {
        fullAuthModule = null;
      });
    };
    const timer = window.setTimeout(warm, 6000);
    const events = ["pointerdown", "keydown", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, warm, { once: true, passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, warm));
    };
  }, [full]);

  if (!full) return <AnonymousAuthProvider>{children}</AnonymousAuthProvider>;
  return (
    <FullAuthErrorBoundary>
      <Suspense fallback={fallback}>
        <FullAuth>{children}</FullAuth>
      </Suspense>
    </FullAuthErrorBoundary>
  );
};
