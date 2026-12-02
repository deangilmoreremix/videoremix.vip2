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
const FullAuth = lazy(loadFullAuth);

/** True when the landing page can run without Clerk. Exported for tests. */
export const needsFullAuth = (pathname: string, cookieString?: string): boolean =>
  pathname !== "/" || hasClerkSessionHint(cookieString);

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
    const warm = () => void loadFullAuth();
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
    <Suspense fallback={fallback}>
      <FullAuth>{children}</FullAuth>
    </Suspense>
  );
};
