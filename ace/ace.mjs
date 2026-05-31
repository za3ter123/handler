#!/usr/bin/env node
// ACE — Agentic Compounding Engine. The /handler self-learning playbook.
// An append-only, voteable, auto-injected/evicted if-then rule set.
// Built-in Node only. ZERO npm dependencies. Deterministic. NO LLM calls.
//
// Run: node ace.mjs <command> [flags]
// Commands: add | inject | vote | evict | stats
// See README.md for the data model and how /handler calls this.

import { readFileSync, existsSync, appendFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const STORE = join(__dirname, "playbook.jsonl");

// --- thresholds (named constants, no magic numbers) ---
const EVICT_NET_HARM_MARGIN = 2; // harmful >= helpful + 2  => clearly net-harmful
const STALE_DAYS = 60; // not touched in 60d AND net<=0 => stale & unproven
const DEFAULT_INJECT_LIMIT = 7;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// Argument parsing (tiny, dependency-free)
// ---------------------------------------------------------------------------
function parseArgs(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) {
        flags[key] = true; // boolean flag
      } else {
        flags[key] = next;
        i++;
      }
    }
  }
  return flags;
}

function nowIso() {
  return new Date().toISOString();
}

function kebabOk(id) {
  return typeof id === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id);
}

// ---------------------------------------------------------------------------
// Store: read append-only log, fold into current state
// ---------------------------------------------------------------------------
function readEvents() {
  if (!existsSync(STORE)) return [];
  const raw = readFileSync(STORE, "utf8");
  const events = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      events.push(JSON.parse(trimmed));
    } catch {
      // Skip a corrupt line rather than crash the whole tool.
      process.stderr.write(`ace: skipping unparseable log line\n`);
    }
  }
  return events;
}

function appendEvent(ev) {
  mkdirSync(dirname(STORE), { recursive: true });
  appendFileSync(STORE, JSON.stringify(ev) + "\n", "utf8");
}

// Fold the event log into current rule state.
// Returns Map<id, ruleState> where ruleState =
//   { id, if, then, tags, ts, helpful, harmful, evicted, evictReason,
//     lastTouchTs }  (lastTouchTs = most recent add/vote/evict ts)
function foldState(events) {
  const rules = new Map();
  for (const ev of events) {
    if (!ev || !ev.id) continue;
    const id = ev.id;
    if (ev.kind === "rule") {
      // Latest rule entry for an id wins (allows editing). Preserve votes.
      const prev = rules.get(id);
      rules.set(id, {
        id,
        if: ev.if ?? "",
        then: ev.then ?? "",
        tags: Array.isArray(ev.tags) ? ev.tags : [],
        ts: ev.ts ?? "",
        helpful: prev ? prev.helpful : 0,
        harmful: prev ? prev.harmful : 0,
        // Re-adding/editing a rule un-evicts it (the rule was rewritten).
        evicted: false,
        evictReason: null,
        lastTouchTs: ev.ts ?? (prev ? prev.lastTouchTs : ""),
      });
    } else if (ev.kind === "vote") {
      const r = rules.get(id);
      if (!r) continue; // vote for unknown/never-added rule is a no-op
      if (ev.verdict === "helpful") r.helpful++;
      else if (ev.verdict === "harmful") r.harmful++;
      if (ev.ts && ev.ts > r.lastTouchTs) r.lastTouchTs = ev.ts;
    } else if (ev.kind === "evict") {
      const r = rules.get(id);
      if (!r) continue;
      r.evicted = true;
      r.evictReason = ev.reason ?? "evicted";
      if (ev.ts && ev.ts > r.lastTouchTs) r.lastTouchTs = ev.ts;
    }
  }
  return rules;
}

function netScore(r) {
  return r.helpful - r.harmful;
}

function activeRules(rules) {
  return [...rules.values()].filter((r) => !r.evicted);
}

// ---------------------------------------------------------------------------
// Relevance scoring for `inject`
// ---------------------------------------------------------------------------
const STOPWORDS = new Set([
  "the",
  "a",
  "an",
  "and",
  "or",
  "but",
  "to",
  "of",
  "in",
  "on",
  "for",
  "is",
  "are",
  "be",
  "with",
  "at",
  "by",
  "it",
  "this",
  "that",
  "from",
  "as",
  "i",
  "we",
  "you",
  "my",
  "our",
  "make",
  "build",
  "do",
  "doing",
  "need",
  "want",
]);

function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

// overlap = how many context tokens hit the rule's tags + if/then text.
function relevanceScore(rule, ctxTokens) {
  if (ctxTokens.length === 0) return 0;
  const hay = new Set([
    ...rule.tags.map((t) => String(t).toLowerCase()),
    ...tokenize(rule.if),
    ...tokenize(rule.then),
  ]);
  let overlap = 0;
  for (const tok of ctxTokens) if (hay.has(tok)) overlap++;
  return overlap;
}

// Deterministic comparator. Sort key: relevance desc, net desc, recency desc,
// then id asc as the final tiebreak so output is fully stable.
function makeComparator(ctxTokens) {
  return (a, b) => {
    if (ctxTokens.length > 0) {
      const ra = relevanceScore(a, ctxTokens);
      const rb = relevanceScore(b, ctxTokens);
      if (rb !== ra) return rb - ra;
    }
    const na = netScore(a);
    const nb = netScore(b);
    if (nb !== na) return nb - na;
    if (b.lastTouchTs !== a.lastTouchTs)
      return b.lastTouchTs < a.lastTouchTs ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  };
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------
function cmdAdd(flags) {
  const id = flags.id;
  if (!kebabOk(id)) {
    fail(`add: --id must be a kebab-case id (got: ${JSON.stringify(id)})`);
  }
  if (!flags.if || flags.if === true) fail("add: --if <condition> is required");
  if (!flags.then || flags.then === true)
    fail("add: --then <action> is required");
  const tags =
    typeof flags.tags === "string"
      ? flags.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];
  const ev = {
    kind: "rule",
    id,
    if: flags.if,
    then: flags.then,
    tags,
    ts: nowIso(),
  };
  appendEvent(ev);
  console.log(`added rule: ${id}`);
}

function cmdInject(flags) {
  const limitRaw = flags.limit;
  const limit =
    limitRaw && limitRaw !== true
      ? parseInt(limitRaw, 10)
      : DEFAULT_INJECT_LIMIT;
  const safeLimit =
    Number.isFinite(limit) && limit > 0 ? limit : DEFAULT_INJECT_LIMIT;
  const context = typeof flags.context === "string" ? flags.context : "";
  const ctxTokens = tokenize(context);

  const rules = activeRules(foldState(readEvents()));
  if (rules.length === 0) {
    console.log("# ACE playbook: (empty — no rules to inject)");
    return;
  }
  rules.sort(makeComparator(ctxTokens));
  const top = rules.slice(0, safeLimit);

  console.log(`# ACE playbook — top ${top.length} rules (inject at PLAN):`);
  for (const r of top) {
    const tagStr = r.tags.length ? ` [${r.tags.join(",")}]` : "";
    console.log(
      `- (${r.id} +${r.helpful}/-${r.harmful}) IF ${r.if} THEN ${r.then}${tagStr}`,
    );
  }
}

function cmdVote(flags) {
  const id = flags.id;
  if (!id || id === true) fail("vote: --id <id> is required");
  let verdict = null;
  if (flags.helpful) verdict = "helpful";
  if (flags.harmful) verdict = "harmful";
  if (!verdict) fail("vote: pass --helpful or --harmful");
  if (flags.helpful && flags.harmful)
    fail("vote: pass exactly one of --helpful / --harmful");

  // Warn (but still record) if the rule isn't known — the fold will no-op it.
  const rules = foldState(readEvents());
  if (!rules.has(id)) {
    process.stderr.write(
      `ace: warning — voting on unknown rule '${id}' (no-op until added)\n`,
    );
  }
  const ev = {
    kind: "vote",
    id,
    verdict,
    note: typeof flags.note === "string" ? flags.note : "",
    ts: nowIso(),
  };
  appendEvent(ev);
  console.log(`voted ${verdict}: ${id}`);
}

function cmdEvict() {
  const rules = foldState(readEvents());
  const active = activeRules(rules);
  const now = Date.now();
  const evicted = [];

  for (const r of active) {
    const net = netScore(r);
    let reason = null;

    if (r.harmful >= r.helpful + EVICT_NET_HARM_MARGIN) {
      reason = `net-harmful (helpful=${r.helpful}, harmful=${r.harmful})`;
    } else {
      const touched = r.lastTouchTs ? Date.parse(r.lastTouchTs) : NaN;
      const ageDays = Number.isFinite(touched)
        ? (now - touched) / MS_PER_DAY
        : Infinity;
      if (ageDays >= STALE_DAYS && net <= 0) {
        const ageStr = Number.isFinite(ageDays)
          ? Math.floor(ageDays)
          : "unknown";
        reason = `stale & unproven (untouched ${ageStr}d, net=${net})`;
      }
    }

    if (reason) {
      appendEvent({ kind: "evict", id: r.id, reason, ts: nowIso() });
      evicted.push({ id: r.id, reason });
    }
  }

  if (evicted.length === 0) {
    console.log("evict: nothing to evict.");
    return;
  }
  console.log(`evicted ${evicted.length} rule(s):`);
  for (const e of evicted) console.log(`- ${e.id}: ${e.reason}`);
}

function cmdStats() {
  const rules = foldState(readEvents());
  const all = [...rules.values()];
  const active = all.filter((r) => !r.evicted);
  const evicted = all.filter((r) => r.evicted);

  console.log(`ACE stats`);
  console.log(`  active rules : ${active.length}`);
  console.log(`  evicted      : ${evicted.length}`);
  console.log(`  total ids    : ${all.length}`);

  if (active.length === 0) {
    console.log("  (no active rules)");
    return;
  }

  const byNet = [...active].sort((a, b) => {
    if (netScore(b) !== netScore(a)) return netScore(b) - netScore(a);
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  console.log(`  top 5 by net score:`);
  for (const r of byNet.slice(0, 5)) {
    console.log(
      `    ${r.id}  net=${netScore(r)} (+${r.helpful}/-${r.harmful})`,
    );
  }
  console.log(`  bottom 5 by net score:`);
  for (const r of byNet.slice(-5).reverse()) {
    console.log(
      `    ${r.id}  net=${netScore(r)} (+${r.helpful}/-${r.harmful})`,
    );
  }
}

function fail(msg) {
  process.stderr.write(`ace: ${msg}\n`);
  process.exit(1);
}

function usage() {
  console.log(`ACE — /handler self-learning playbook (built-in Node, no deps)

Usage: node ace.mjs <command> [flags]

Commands:
  add     --id <kebab-id> --if "<cond>" --then "<action>" [--tags a,b,c]
  inject  [--context "<situation>"] [--limit N=7]
  vote    --id <id> --helpful|--harmful [--note "..."]
  evict
  stats

Examples:
  node ace.mjs add --id deterministic-gate-first --if "a slice is finished" \\
      --then "run tests/build/typecheck and require green exit BEFORE any LLM review" \\
      --tags verify,gate
  node ace.mjs inject --context "verify a website build before shipping" --limit 5
  node ace.mjs vote --id deterministic-gate-first --helpful --note "caught a broken import"
  node ace.mjs evict
  node ace.mjs stats
`);
}

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------
function main() {
  const [, , cmd, ...rest] = process.argv;
  const flags = parseArgs(rest);
  switch (cmd) {
    case "add":
      return cmdAdd(flags);
    case "inject":
      return cmdInject(flags);
    case "vote":
      return cmdVote(flags);
    case "evict":
      return cmdEvict();
    case "stats":
      return cmdStats();
    case undefined:
    case "help":
    case "--help":
    case "-h":
      return usage();
    default:
      fail(`unknown command '${cmd}' (try: node ace.mjs help)`);
  }
}

main();
