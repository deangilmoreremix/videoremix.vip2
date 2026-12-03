import React from "react";
import { Check, KeyRound, Rocket } from "lucide-react";

const frame = "agentos-panel relative overflow-hidden rounded-2xl p-5 sm:p-6";

/** One-click start: a progress bar that fills, then flips to "live". */
export const DeployCard: React.FC = () => (
  <div className={frame} aria-label="Example: your workspace starting up">
    <div className="flex items-center gap-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-agentos-brand/15 text-agentos-brand">
        <Rocket className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white">Your workspace</p>
        <p className="font-mono text-xs text-white/40">videoremix.vip/dashboard</p>
      </div>
    </div>
    <div className="lp-deploy-bar mt-6 h-1.5 overflow-hidden rounded-full bg-white/10">
      <span />
    </div>
    <div className="relative mt-4 h-6 text-sm">
      <span className="lp-deploy-loading absolute inset-0 text-white/55">Setting things up...</span>
      <span className="lp-deploy-live absolute inset-0 inline-flex items-center gap-1.5 font-semibold text-emerald-400">
        <Check className="h-4 w-4" aria-hidden="true" /> Your workspace is ready
      </span>
    </div>
  </div>
);

const PROVIDERS = ["OpenAI", "Your agents", "Your apps", "Your runs"];

/** Bring-your-own-key: a key types itself in, a cursor walks the chips. */
export const KeyCard: React.FC = () => (
  <div className={frame} aria-label="Example: adding your own OpenAI key">
    <div className="flex items-center gap-2 text-sm font-semibold text-white">
      <KeyRound className="h-4 w-4 text-agentos-brand" aria-hidden="true" /> Add your key
    </div>
    <div className="mt-4 flex items-center gap-2">
      <div className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono text-xs text-white/70">
        <span>sk-</span>
        <span className="lp-key-type">&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;</span>
      </div>
      <span className="rounded-lg bg-agentos-brand px-3 py-2 text-xs font-semibold text-white">Connect</span>
    </div>
    <div className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {PROVIDERS.map((name, i) => (
        <span
          key={name}
          className="lp-provider rounded-lg border border-white/10 px-2 py-2 text-center text-xs text-white/70"
          style={{ "--lp-delay": `${i * 0.5}s` } as React.CSSProperties}
        >
          {name}
        </span>
      ))}
    </div>
  </div>
);

const AGENTS = ["Scout", "Operator", "Analyst"];
const CONTEXT = ["Knowledge", "Memory", "Approvals"];

/** Workspace panel: tabs, agent chips and a context list lighting up in turn. */
export const WorkspaceCard: React.FC = () => (
  <div className={frame} aria-label="Example: a workspace with agents and context">
    <div className="flex gap-1.5 text-xs">
      {["Growth", "Operations", "Research"].map((tab, i) => (
        <span
          key={tab}
          className={`rounded-md px-2.5 py-1 ${i === 0 ? "bg-white/10 text-white" : "text-white/45"}`}
        >
          {tab}
        </span>
      ))}
    </div>
    <div className="relative mt-4 flex flex-wrap gap-2">
      {AGENTS.map((name) => (
        <span key={name} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-white/80">
          {name}
        </span>
      ))}
      <div className="lp-ws-menu absolute left-0 top-9 z-10 rounded-lg border border-white/10 bg-[hsl(var(--card))] p-2 text-xs text-white/70 shadow-xl">
        Run an app &middot; Add to mission
      </div>
    </div>
    <ul className="lp-ws-ctx mt-8 space-y-2">
      {CONTEXT.map((label, i) => (
        <li
          key={label}
          className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-xs text-white/70"
          style={{ "--lp-delay": `${i * 0.6}s` } as React.CSSProperties}
        >
          {label}
          <span className="text-white/35">private to this workspace</span>
        </li>
      ))}
    </ul>
  </div>
);
