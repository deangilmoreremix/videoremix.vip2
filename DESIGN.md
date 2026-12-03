# DESIGN.md — VideoRemix.vip / SapienX AgentOS

The site and the product share one design system: the AgentOS tokens in
`src/styles/agentos.css`, scoped to `.agentos-root` (and `html[data-agentos-theme]`
inside the dashboard). Pages outside `.agentos-root` still use the older Tailwind
palette in `tailwind.config.js` (`primary` indigo, `secondary` pink). New pages
should use the AgentOS tokens.

## Colour (dark is the default)

HSL triplets, used as `hsl(var(--token))`:

| Token | Value | Use |
|---|---|---|
| `--background` | `222 36% 6%` | page |
| `--card` | `222 28% 10%` | cards, panels |
| `--muted` / `--muted-foreground` | `222 20% 15%` / `218 13% 66%` | quiet surfaces, secondary text |
| `--border` | `220 18% 19%` | hairlines |
| `--primary` / `--agentos-brand-primary` | `345 100% 49%` | brand crimson: CTAs, highlights, focus ring |
| `--accent-foreground` | `345 100% 68%` | lighter brand tint for text on dark |
| `--agentos-operational-accent` | `264 70% 64%` | purple: operational / secondary accent |
| `--status-success / warning / danger` | `153 71% 49%` / `38 92% 60%` / `0 73% 57%` | status only |

Tailwind exposes these as `agentos-brand`, `agentos-brand-soft`, `agentos-bg`,
`agentos-card`, `agentos-border`, and so on. There is no gold in the system; the
only gold is the birthday page's own palette (`src/styles/birthday-special.css`).
A light theme override exists at `html[data-agentos-theme="light"]`.

## Type

System stacks, no webfont requests:
display `Futura, Avenir Next, Inter`; body `Avenir Next, Helvetica Neue, Inter`;
mono `SF Mono, Menlo`. Headlines are `font-display`, semibold or bold, tight
leading (about 1.05 for hero). Eyebrow labels are small, uppercase, widely
tracked, in the brand tint.

## Surfaces

- `.agentos-panel`: gradient panel with a hairline border and `--shadow-panel`.
  Screenshots and mock UIs sit in panels.
- `.agentos-card`: flat card for lists and grids.
- `--shadow-glow`: used on the hero image and primary buttons.
- `.mission-canvas-backdrop` + `.mission-canvas-pattern`: the dotted grid behind pages.

## Motion

CSS keyframes on `transform` and `opacity` only. No animation library on the
landing route or in the app shell (header, bottom nav, menus, modals use
`.shell-*` classes in `src/index.css`).

- Landing page motion lives in `src/styles/landing.css` (`lp-*` classes): scroll
  reveal, hero halo, particles, floating hero image, orbiting border ring,
  marquees, deploy/key/workspace mock loops, worker bob, shine on CTAs.
- Every loop and transition is switched off under `prefers-reduced-motion`.
- `framer-motion` is still used inside lazy-loaded pages. Do not import it from
  anything the landing page or the shell loads eagerly.

## Layout

Content width `max-w-6xl`, `px-4 sm:px-6`. Sections breathe with `py-16`.
Headlines left-aligned except the final CTA and pricing. Mobile first: no
horizontal scroll at 390 px (checked by `tests/agentos/e2e-landing.spec.ts`).

## Performance rules for the landing route

1. Do not import the app catalog (`config/appRegistry`, `data/appsData`). Use
   `src/data/landingStats.ts`, regenerated with
   `node scripts/agentos/generate-landing-stats.mjs`.
2. Do not import Clerk, the Supabase client or `useApps` into eagerly loaded
   code. `useAuth` comes from `context/AuthContext` (light); the Clerk-backed
   provider is loaded by `providers/AuthBoundary`.
3. Decorative widgets (cursor, audio, live activity) are lazy and not mounted on `/`.
4. Hero image is the only `fetchpriority="high"` image; everything else is lazy.
