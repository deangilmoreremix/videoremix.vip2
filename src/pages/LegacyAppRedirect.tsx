// src/pages/LegacyAppRedirect.tsx
//
// Old app links (/ai-runner/:slug, /agents/:id) predate the dashboard. For an
// Awesome LLM app they now open the app's dashboard screen, which matches its
// upstream UI (src/config/appScreens.ts); any other slug keeps its existing
// page, passed in as children.

import type { ReactNode } from "react";
import { Navigate, useParams } from "react-router-dom";
import { getAppMeta } from "../config/appRegistry";
import { dashboardAppPath } from "../config/appScreens";
import { resolveCanonicalSlug } from "../utils/appLaunch";

/** The dashboard path an old app link should open, or null to keep the old page. */
export function legacyAppDestination(slug: string | undefined): string | null {
  if (!slug) return null;
  const canonical = getAppMeta(slug) ? slug : resolveCanonicalSlug(slug);
  if (!canonical || getAppMeta(canonical)?.family !== "awesome-llm") return null;
  return dashboardAppPath(canonical);
}

const LegacyAppRedirect: React.FC<{ children: ReactNode }> = ({ children }) => {
  const params = useParams<{ slug?: string; id?: string }>();
  const destination = legacyAppDestination(params.slug ?? params.id);
  return destination ? <Navigate to={destination} replace /> : <>{children}</>;
};

export default LegacyAppRedirect;
