// src/context/AuthContext.tsx
//
// Public entry for the auth hook and types. It re-exports only the light core,
// so importing useAuth never loads Clerk or the Supabase client. The Clerk-backed
// provider is in ./AuthProvider (loaded on demand by providers/AuthBoundary).
export { useAuth } from "./AuthContextCore";
export type { AuthContextType, AuthErrorState, AuthState } from "./AuthContextCore";
