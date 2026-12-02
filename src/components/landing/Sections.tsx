import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Reveal } from "./Reveal";

const brandBtn =
  "lp-shine bg-agentos-brand inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-[var(--shadow-glow)] hover:brightness-110";
const ghostBtn =
  "inline-flex items-center gap-2 rounded-xl border border-white/15 px-6 py-3 text-sm font-semibold text-white/85 hover:bg-white/[0.06]";

export const SectionTitle: React.FC<{ id: string; eyebrow?: string; title: string; lead?: string; center?: boolean }> = ({
  id,
  eyebrow,
  title,
  lead,
  center,
}) => (
  <Reveal className={center ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
    {eyebrow && <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-agentos-brand-soft">{eyebrow}</p>}
    <h2 id={id} className="font-display text-3xl font-semibold text-white sm:text-4xl">
      {title}
    </h2>
    {lead && <p className="mt-4 text-white/60">{lead}</p>}
  </Reveal>
);

/* ---------------- Hero ---------------- */

const PARTICLES = Array.from({ length: 10 }, (_, i) => ({
  left: `${8 + i * 9}%`,
  top: `${55 + ((i * 17) % 35)}%`,
  dur: `${9 + (i % 5) * 2}s`,
  delay: `${-(i * 1.3)}s`,
  dx: `${(i % 2 ? 1 : -1) * (14 + i * 3)}px`,
}));

export const Hero: React.FC<{ total: number }> = ({ total }) => (
  <section className="relative mx-auto max-w-6xl px-4 pb-10 pt-14 text-center sm:px-6 sm:pt-20" aria-labelledby="hero-h">
    <div className="lp-hero-glow" aria-hidden="true" />
    {PARTICLES.map((p, i) => (
      <span
        key={i}
        className="lp-particle"
        aria-hidden="true"
        style={{ left: p.left, top: p.top, "--lp-dur": p.dur, "--lp-delay": p.delay, "--lp-dx": p.dx } as React.CSSProperties}
      />
    ))}
    <p className="relative mx-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs uppercase tracking-[0.14em] text-white/70">
      <span className="h-1.5 w-1.5 rounded-full bg-agentos-brand" aria-hidden="true" />
      AI workforce platform
    </p>
    <h1
      id="hero-h"
      className="relative mx-auto mt-6 max-w-4xl font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl"
    >
      {total} AI apps.
      <br />
      <span className="text-agentos-brand">An AI workforce</span> to run them.
    </h1>
    <p className="relative mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white/65 sm:text-lg">
      Use the best open-source AI apps yourself, or hand them to AI agents that work while you
      don&apos;t. One dashboard, your own OpenAI key, nothing to buy per app.
    </p>
    <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
      <Link to="/signup" className={brandBtn}>
        Start free <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <Link to="/apps" className={ghostBtn}>
        Browse the {total} apps
      </Link>
    </div>
    <p className="relative mt-4 text-xs text-white/45">Free to sign up &middot; Runs on your own OpenAI key</p>

    <div className="lp-float relative mx-auto mt-14 max-w-5xl">
      <figure className="agentos-panel lp-orbit overflow-hidden rounded-2xl" style={{ boxShadow: "var(--shadow-glow)" }}>
        <picture>
          <source srcSet="/landing/mission-control.webp" type="image/webp" />
          <img
            src="/landing/mission-control.jpg"
            alt="SapienX AgentOS Mission Control: agents linked to the missions they work on"
            width={1440}
            height={900}
            // @ts-expect-error fetchpriority is valid HTML but not yet in React's types
            fetchpriority="high"
            decoding="async"
            className="block h-auto w-full"
          />
        </picture>
      </figure>
    </div>
    <div className="lp-scroll-cue mx-auto mt-8 h-8 w-5 rounded-full border border-white/25" aria-hidden="true">
      <span className="mx-auto mt-1.5 block h-1.5 w-1 rounded-full bg-white/60" />
    </div>
  </section>
);

/* ---------------- Marquee ---------------- */

export const Marquee: React.FC<{ items: string[]; speed?: number; label: string }> = ({ items, speed = 38, label }) => (
  <div className="lp-marquee py-4" role="list" aria-label={label}>
    <div className="lp-marquee-track" style={{ "--lp-speed": `${speed}s` } as React.CSSProperties}>
      {[0, 1].map((copy) =>
        items.map((item) => (
          <span
            key={`${copy}-${item}`}
            role={copy === 0 ? "listitem" : undefined}
            aria-hidden={copy === 1 ? true : undefined}
            className="whitespace-nowrap rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-white/70"
          >
            {item}
          </span>
        )),
      )}
    </div>
  </div>
);

/* ---------------- Feature pills ---------------- */

export const Pills: React.FC<{ items: { icon: React.ElementType; title: string; body: string }[] }> = ({ items }) => (
  <section className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6" aria-label="Highlights">
    <ul className="grid gap-4 md:grid-cols-3">
      {items.map(({ icon: Icon, title, body }, i) => (
        <Reveal as="li" key={title} delay={i * 90} className="agentos-card flex items-start gap-4 rounded-2xl p-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-agentos-brand/15 text-agentos-brand">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-semibold text-white">{title}</h3>
            <p className="mt-1 text-sm text-white/60">{body}</p>
          </div>
        </Reveal>
      ))}
    </ul>
  </section>
);

/* ---------------- Workers ---------------- */

export type Worker = { name: string; role: string; body: string; hue: number };

const Avatar: React.FC<{ name: string; hue: number }> = ({ name, hue }) => (
  <svg viewBox="0 0 96 96" className="h-24 w-24" role="img" aria-label={`${name} avatar`}>
    <defs>
      <linearGradient id={`g-${name}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={`hsl(${hue} 80% 62%)`} />
        <stop offset="1" stopColor={`hsl(${hue + 50} 70% 38%)`} />
      </linearGradient>
    </defs>
    <circle cx="48" cy="48" r="46" fill={`url(#g-${name})`} opacity="0.25" />
    <circle cx="48" cy="38" r="15" fill={`url(#g-${name})`} />
    <path d="M18 84c4-18 16-26 30-26s26 8 30 26" fill={`url(#g-${name})`} />
    <rect x="40" y="35" width="5" height="4" rx="2" fill="#0a0d14" />
    <rect x="51" y="35" width="5" height="4" rx="2" fill="#0a0d14" />
  </svg>
);

export const Workers: React.FC<{ workers: Worker[] }> = ({ workers }) => (
  <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    {workers.map((w, i) => (
      <Reveal as="li" key={w.name} delay={i * 90} className="agentos-card flex flex-col items-center rounded-2xl p-6 text-center">
        <div className="lp-bob" style={{ "--lp-delay": `${i * -1.1}s` } as React.CSSProperties}>
          <Avatar name={w.name} hue={w.hue} />
        </div>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-agentos-brand-soft">{w.role}</p>
        <h3 className="mt-1 text-lg font-semibold text-white">{w.name}</h3>
        <p className="mt-2 text-sm leading-relaxed text-white/60">{w.body}</p>
      </Reveal>
    ))}
  </ul>
);

/* ---------------- Gallery ---------------- */

export type Shot = { src: string; title: string; alt: string };

export const Gallery: React.FC<{ shots: Shot[] }> = ({ shots }) => {
  const [index, setIndex] = useState(0);
  const shot = shots[index];
  const go = (step: number) => setIndex((i) => (i + step + shots.length) % shots.length);
  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Screens">
          {shots.map((s, i) => (
            <button
              key={s.src}
              role="tab"
              aria-selected={i === index}
              onClick={() => setIndex(i)}
              className={`rounded-full border px-3 py-1.5 text-xs transition ${
                i === index ? "border-agentos-brand bg-agentos-brand/15 text-white" : "border-white/10 text-white/60 hover:text-white"
              }`}
            >
              {s.title}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={() => go(-1)} aria-label="Previous screen" className="rounded-full border border-white/10 p-2 text-white/70 hover:text-white">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button onClick={() => go(1)} aria-label="Next screen" className="rounded-full border border-white/10 p-2 text-white/70 hover:text-white">
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      <figure className="agentos-panel mt-4 overflow-hidden rounded-2xl" style={{ boxShadow: "var(--shadow-glow)" }}>
        <picture key={shot.src}>
          <source srcSet={shot.src.replace(/\.jpg$/, ".webp")} type="image/webp" />
          <img
            src={shot.src}
            alt={shot.alt}
            width={1440}
            height={900}
            loading="lazy"
            decoding="async"
            className="lp-shot-in block h-auto w-full"
          />
        </picture>
      </figure>
    </div>
  );
};

/* ---------------- Use cases ---------------- */

export const UseCases: React.FC<{ items: { title: string; body: string; to: string }[] }> = ({ items }) => (
  <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    {items.map(({ title, body, to }, i) => (
      <Reveal as="li" key={title} delay={i * 80} className="agentos-card group rounded-2xl p-6">
        <h3 className="font-semibold text-white">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-white/60">{body}</p>
        <Link to={to} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-agentos-brand-soft group-hover:underline">
          Get started <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </Reveal>
    ))}
  </ul>
);

/* ---------------- Pricing ---------------- */

type Billing = "monthly" | "yearly" | "lifetime";

export type Plan = {
  name: string;
  blurb: string;
  price: Record<Billing, number>;
  features: string[];
  popular?: boolean;
  to: string;
};

const SUFFIX: Record<Billing, string> = { monthly: "/month", yearly: "/year", lifetime: " once" };

export const Pricing: React.FC<{ plans: Plan[] }> = ({ plans }) => {
  const [billing, setBilling] = useState<Billing>("yearly");
  return (
    <div className="mt-10">
      <div className="mx-auto flex w-fit gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1" role="group" aria-label="Billing period">
        {(["monthly", "yearly", "lifetime"] as Billing[]).map((b) => (
          <button
            key={b}
            onClick={() => setBilling(b)}
            aria-pressed={billing === b}
            className={`rounded-full px-4 py-1.5 text-sm capitalize transition ${
              billing === b ? "bg-agentos-brand text-white" : "text-white/60 hover:text-white"
            }`}
          >
            {b}
          </button>
        ))}
      </div>
      <ul className="mt-8 grid gap-4 lg:grid-cols-3">
        {plans.map((plan, i) => {
          const price = plan.price[billing];
          return (
            <Reveal
              as="li"
              key={plan.name}
              delay={i * 90}
              className={`agentos-card relative flex flex-col rounded-2xl p-6 ${plan.popular ? "lp-orbit" : ""}`}
            >
              {plan.popular && (
                <span className="absolute right-4 top-4 rounded-full bg-agentos-brand px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  Most popular
                </span>
              )}
              <h3 className="text-lg font-semibold text-white">{plan.name}</h3>
              <p className="mt-1 text-sm text-white/55">{plan.blurb}</p>
              <p className="mt-5 font-display text-4xl font-bold text-white">
                ${price}
                <span className="text-sm font-normal text-white/45">{price === 0 ? "" : SUFFIX[billing]}</span>
              </p>
              <ul className="mt-5 flex-1 space-y-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-white/70">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-agentos-brand" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link to={plan.to} className={`mt-6 justify-center ${plan.popular ? brandBtn : ghostBtn}`}>
                {price === 0 ? "Start free" : `Get ${plan.name}`}
              </Link>
            </Reveal>
          );
        })}
      </ul>
    </div>
  );
};

/* ---------------- FAQ ---------------- */

export const Faq: React.FC<{ items: { q: string; a: string }[]; visible?: number }> = ({ items, visible = 4 }) => {
  const [open, setOpen] = useState<number | null>(0);
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, visible);
  return (
    <div className="mt-8 space-y-3">
      {shown.map(({ q, a }, i) => (
        <div key={q} className="agentos-card rounded-2xl">
          <button
            className="flex w-full items-center justify-between gap-4 p-5 text-left font-semibold text-white"
            aria-expanded={open === i}
            aria-controls={`faq-${i}`}
            onClick={() => setOpen(open === i ? null : i)}
          >
            {q}
            <Plus className={`h-4 w-4 shrink-0 text-white/40 transition-transform ${open === i ? "rotate-45" : ""}`} aria-hidden="true" />
          </button>
          <div id={`faq-${i}`} className="lp-faq-body" data-open={open === i}>
            <div>
              <p className="px-5 pb-5 text-sm leading-relaxed text-white/60">{a}</p>
            </div>
          </div>
        </div>
      ))}
      {!all && items.length > visible && (
        <button onClick={() => setAll(true)} className="text-sm font-semibold text-agentos-brand-soft hover:underline">
          Show all {items.length} questions <ArrowRight className="ml-1 inline h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};
