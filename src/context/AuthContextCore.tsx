// src/context/AuthContextCore.tsx
//
// The light half of the auth context: the types, the context object, useAuth
// and an anonymous provider. It imports nothing heavy (no Clerk, no Supabase
// client), so the eager app shell can use useAuth without pulling those
// libraries into the first bundle.
//
// The Clerk-backed provider lives in AuthProvider.tsx and is loaded on demand
// (see providers/AuthBoundary.tsx).

import React, { createContext, useContext, useMemo, type ReactNode } from "react";
import type { User, Session } from "@supabase/supabase-js";

// Extend the minimal Supabase-like User shape used in this app
export type AppUser = {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
};

// Supabase AuthContext compatibility
export interface AuthErrorState {
  message: string;
  code?: string;
  recoverable: boolean;
}

export type AuthState = "idle" | "loading" | "authenticated" | "unauthenticated" | "error";

export interface AuthContextType {
  user: User | AppUser | null;
  session: Session | null;
  loading: boolean;
  isAuthenticated: boolean;
  authState: AuthState;
  error: AuthErrorState | null;
  sessionExpiresAt: number | null;
  isSessionExpiringSoon: boolean;

  signUp: (
    email: string,
    password: string,
    metadata?: Record<string, unknown>
  ) => Promise<{ user: AppUser | null; error: Error | null }>;
  signIn: (
    email: string,
    password: string
  ) => Promise<{ user: AppUser | null; error: Error | null }>;
  signOut: () => Promise<{ error: Error | null }>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  updateProfile: (
    updates: Record<string, unknown>
  ) => Promise<{ user: AppUser | null; error: Error | null }>;
  updateOnboardingAnswers: (
    answers: Record<string, unknown>
  ) => Promise<{ user: AppUser | null; error: Error | null }>;
  refreshSession: () => Promise<boolean>;

  clearError: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
};

const needsSignIn = <T,>(): Promise<{ user: null; error: Error } & T> =>
  Promise.resolve({ user: null, error: new Error("Sign in to continue.") } as { user: null; error: Error } & T);

/**
 * Stand-in for AuthProvider while a first-time anonymous visitor reads the
 * landing page: signed out, nothing loading, no Clerk. Every action reports
 * "sign in to continue"; none is reachable from the landing page, and
 * navigating anywhere else swaps in the real provider first.
 */
export const AnonymousAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const value = useMemo<AuthContextType>(
    () => ({
      user: null,
      session: null,
      loading: false,
      isAuthenticated: false,
      authState: "unauthenticated",
      error: null,
      sessionExpiresAt: null,
      isSessionExpiringSoon: false,
      signUp: () => needsSignIn(),
      signIn: () => needsSignIn(),
      signOut: () => Promise.resolve({ error: null }),
      resetPassword: () => Promise.resolve({ error: new Error("Sign in to continue.") }),
      updateProfile: () => needsSignIn(),
      updateOnboardingAnswers: () => needsSignIn(),
      refreshSession: () => Promise.resolve(false),
      clearError: () => {},
    }),
    [],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
