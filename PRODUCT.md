# PRODUCT.md — VideoRemix.vip / SapienX AgentOS

## What it is

VideoRemix.vip is the home of SapienX AgentOS: a dashboard with two parts.

1. **An AI app library.** 117 open-source apps (the awesome-llm-apps collection,
   rebuilt from Python/Streamlit as React apps that run in the browser), in 16
   categories. Anyone signed in can run them with their own OpenAI key.
2. **An AI workforce.** Agents that run those apps for you: on request, on a
   schedule, or chained in missions, with approvals before anything sensitive
   and a history of what each agent did. Mission Control shows agents, missions
   and models on one canvas.

The older VideoRemix catalog (apps sold individually, listed in `AGENTS.md` and
`APPS_CATALOG.md`) sits alongside it.

## Who it is for

Solo founders, agencies, creators and small teams who want AI work done
repeatably without buying a tool per task or handing over a model bill. They
are comfortable in a web dashboard; they do not need to write code.

## Principles

- **Your key, your bill.** Apps run on the visitor's own OpenAI key. The key is
  never written into a prompt and stays on the device when running an app; it is
  stored encrypted only if the user lets agents work while they are away.
- **Nothing surprising.** Sensitive steps (like sending an email) wait for
  approval. Numbers on the site come from the real catalog, never hand-typed.
- **Fast first load.** The landing page is a marketing page first. See the
  performance rules in `DESIGN.md`.

## Pricing (see `AGENTS.md` and `src/components/PricingSection.tsx`)

- Subscription tiers: Free ($0); Pro ($29/month, $290/year, $699 lifetime);
  Business ($79/month, $790/year, $1,999 lifetime).
- Individual app catalog: 102 apps at $97 lifetime each; 15 premium apps at
  $197 lifetime each ($397 bundle offer).
- Model usage is billed by OpenAI directly, not by VideoRemix.

## Voice

Plain, specific, calm. Say what the thing does and what it costs. No inflated
claims, no invented customer numbers.

## Where things live

| Thing | Path |
|---|---|
| Landing page | `src/pages/SapienXLandingPage.tsx`, `src/components/landing/`, `src/styles/landing.css` |
| Dashboard (AgentOS) | `src/pages/agentos/`, `src/components/agentos/` |
| Design tokens | `src/styles/agentos.css` |
| Auth | `src/context/AuthContextCore.tsx` (light), `AuthProvider.tsx` (Clerk), `src/providers/AuthBoundary.tsx` |
| AgentOS backend | `supabase/functions/agentos-*`, `supabase/migrations/*agentos*` |
| Landing smoke tests | `tests/agentos/e2e-landing.spec.ts` |
