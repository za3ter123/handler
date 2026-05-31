# ACE — Agentic Compounding Engine

The `/handler` self-learning playbook: a small, deterministic, **voteable** set of
tactical _if-then_ rules that `/handler` has learned. `/handler` injects the most
relevant rules into its context at **PLAN** time, then after it **verifies** a
build it votes each applied rule helpful or harmful. Stale or net-harmful rules
get **evicted**. This is the compounding-smartness layer.

## How it differs from a semantic note store

|                | note store               | ACE                              |
| -------------- | ------------------------ | -------------------------------- |
| Shape          | semantic note store      | small if-then rule set           |
| Recall         | embedding/keyword search | tag/keyword overlap + vote score |
| Lifecycle      | notes accumulate         | rules are voted + evicted        |
| Use in `/handler` | "what do I know about X" | "what tactics apply, ranked"     |

## The mechanism does NO LLM calls

ACE only **stores, ranks, and evicts**. The vote signal (helpful vs harmful) is
decided by the caller — `/handler` — based on whether following the rule led to a
verified/passing result or a false lead. ACE itself is pure, deterministic
bookkeeping: same input log → same output, every time. Built-in Node only, zero
npm dependencies.

## Data model — `playbook.jsonl`

Append-only event log, one JSON object per line. Three event kinds:

```jsonc
// rule — add or edit a rule (latest entry for an id wins; editing un-evicts)
{"kind":"rule","id":"kebab-id","if":"condition","then":"action","tags":["verify","website"],"ts":"2026-05-26T00:00:00.000Z"}

// vote — record an outcome signal for a rule
{"kind":"vote","id":"kebab-id","verdict":"helpful","note":"caught a broken import","ts":"..."}

// evict — retire a rule (written by `evict`)
{"kind":"evict","id":"kebab-id","reason":"net-harmful (helpful=0, harmful=3)","ts":"..."}
```

**Current state = fold the log:**

- A rule exists if it was added and not later evicted.
- `helpful` / `harmful` = counts of its votes.
- The **latest** `rule` entry for an id wins (lets rules be edited in place).
- Re-adding/editing an id **un-evicts** it (the rule was rewritten) and **keeps
  its existing votes**.
- A vote for an unknown id is a no-op (warned on stderr).

## Commands

Run with built-in Node: `node ace.mjs <command> [flags]`. The store lives next
to `ace.mjs` (`playbook.jsonl`). A missing/empty store is handled gracefully.

### `add` — append a rule

```bash
node ace.mjs add --id deterministic-gate-before-llm-review \
  --if "a code slice reports finished" \
  --then "run tests/lint/typecheck and require a green exit FIRST; only then LLM review" \
  --tags verify,gate,tests
# -> added rule: deterministic-gate-before-llm-review
```

`--id` must be kebab-case. `--if` and `--then` are required. `--tags` is an
optional comma-separated list.

### `inject` — print top-N relevant rules (read this at PLAN)

```bash
node ace.mjs inject --context "verify a website UI before shipping" --limit 5
# # ACE playbook — top 5 rules (inject at PLAN):
# - (frontend-verify-in-real-browser +0/-0) IF a slice renders UI THEN drive it with Playwright MCP ... [frontend,browser,verify,playwright]
# - (engineer-harness-before-building +0/-0) IF starting a new feature ... [plan,verify,harness,acceptance]
# ...
```

Ranking (deterministic, stable):

1. **With `--context`:** tag/keyword overlap with the context text (desc), then
2. net score (`helpful - harmful`, desc), then
3. recency (latest touch, desc), then id (asc) as the final tiebreak.

- **Without `--context`:** net score → recency → id.

`--limit` defaults to **7**.

### `vote` — record an outcome (call at VERIFY/SHIP)

```bash
node ace.mjs vote --id deterministic-gate-before-llm-review --helpful --note "caught a broken import"
node ace.mjs vote --id some-rule --harmful --note "sent us down a false lead"
```

Pass exactly one of `--helpful` / `--harmful`. `--note` is optional context.

### `evict` — retire dead rules (run during maintenance)

```bash
node ace.mjs evict
# evicted 1 rule(s):
# - gamma-rule: net-harmful (helpful=0, harmful=3)
```

A rule is evicted when **either**:

- `harmful >= helpful + 2` — clearly net-harmful, **or**
- it has not been added/voted/touched in **60 days** AND its net score `<= 0` —
  stale & unproven.

Eviction appends an `evict` event with the reason.

### `stats` — overview

```bash
node ace.mjs stats
# ACE stats
#   active rules : 9
#   evicted      : 0
#   total ids    : 9
#   top 5 by net score: ...
#   bottom 5 by net score: ...
```

## How `/handler` calls ACE (the 3 integration points)

1. **PLAN — inject.** Before planning a job, run
   `node ace.mjs inject --context "<the spec / situation in plain words>"` and
   paste the printed rules into the PLAN context so learned tactics shape the
   plan.
2. **VERIFY / SHIP — vote.** After the fresh-context reviewer verifies a slice,
   for each injected rule that was actually applied, run
   `node ace.mjs vote --id <id> --helpful` (following it led to a passing/verified
   result) or `--harmful` (it led to a false lead / failure), with a `--note`.
3. **MAINTENANCE — evict.** Periodically (e.g. session-close or a maintenance
   pass) run `node ace.mjs evict` to retire net-harmful and stale-unproven
   rules, and `node ace.mjs add` to record newly-learned tactics.

## Smoke test

```bash
node test-ace.mjs   # prints PASS/FAIL per assertion; exits non-zero on any failure
```

The test runs the real CLI against an isolated temp store, so it never touches
the live `playbook.jsonl`.
