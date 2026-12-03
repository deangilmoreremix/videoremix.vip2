// src/providers/FullAuth.tsx
//
// The real, Clerk-backed auth providers. Loaded on demand by AuthBoundary so
// the Clerk SDK, the Supabase client and the auth sync code stay out of the
// first bundle for anonymous visitors on the landing page.
import React, { type ReactNode } from "react";
import { ClerkProvider } from "./ClerkProvider";
import { AuthProvider } from "../context/AuthProvider";

const FullAuth: React.FC<{ children: ReactNode }> = ({ children }) => (
  <ClerkProvider>
    <AuthProvider>{children}</AuthProvider>
  </ClerkProvider>
);

export default FullAuth;
