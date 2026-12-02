#!/usr/bin/env node
// Type-check gate: the repo has a large backlog of old TypeScript errors, so
// instead of failing on all of them this fails only when a file gets MORE
// errors than the committed baseline (typecheck-baseline.json).
//   node scripts/typecheck-gate.mjs            compare against the baseline
//   node scripts/typecheck-gate.mjs --update   rewrite the baseline
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const BASELINE = new URL("../typecheck-baseline.json", import.meta.url);
const run = spawnSync("npx", ["tsc", "--noEmit", "-p", "tsconfig.app.json", "--pretty", "false"], {
  encoding: "utf8",
  maxBuffer: 256 * 1024 * 1024,
});
const out = `${run.stdout || ""}${run.stderr || ""}`;
const counts = {};
for (const line of out.split("\n")) {
  const m = line.match(/^(.+?)\(\d+,\d+\): error TS\d+/);
  if (m) counts[m[1]] = (counts[m[1]] || 0) + 1;
}
const total = Object.values(counts).reduce((a, b) => a + b, 0);

if (process.argv.includes("--update") || !existsSync(BASELINE)) {
  const sorted = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(BASELINE, JSON.stringify({ total, files: sorted }, null, 2) + "\n");
  console.log(`Baseline written: ${total} errors in ${Object.keys(counts).length} files.`);
  process.exit(0);
}

const base = JSON.parse(readFileSync(BASELINE, "utf8")).files;
const worse = Object.entries(counts).filter(([f, n]) => n > (base[f] || 0));
if (worse.length) {
  console.error("New TypeScript errors (file: now vs baseline):");
  for (const [f, n] of worse) console.error(`  ${f}: ${n} vs ${base[f] || 0}`);
  process.exit(1);
}
const baseTotal = Object.values(base).reduce((a, b) => a + b, 0);
console.log(`Type-check gate passed: ${total} errors (baseline ${baseTotal}).`);
if (total < baseTotal) console.log("Fewer errors than the baseline: run with --update to lock in the gain.");
