# VERIFICATION — how /handler proves a build is top-1%, not just complete

> Loaded by SUPERVISOR.md. Two halves: **(1) verification-first** — design the proof before building; **(2) gated verifier fleet** — parallel specialists gate the ship.
> Domain-agnostic. Grounded in Boris/Karpathy ("verifiability is the product") + internal review-arm & clone experiments (difficulty-calibrated reviewers; deterministic gates reveal truth).

---

## Part 1 — Verification-first (before any DISPATCH)

Build to pass a proof — don't build then wonder if it's good. In PLAN, before spawning any worker, produce `verification.md`.

**Intent block — four named fields, BEFORE acceptance criteria:**
- **`goal`** — one outcome this build delivers.
- **`non_goals`** — explicitly NOT building (scope fence).
- **`constraints`** — hard limits (stack, perf, security, "don't touch X").
- **`success_criteria`** — top-line conditions that mean done.

Fleet uses `non_goals` + `constraints` as **NEGATIVE checklist**: did we build something we said we wouldn't, or violate a stated limit?

**Binary acceptance criteria** — each checkable true/false, not a vibe. "Contact form POST returns 200 & row appears in DB", not "contact works".

**Exact check per criterion** — the command, test, or browser assertion that proves it. No check → not a criterion; cut it or make it checkable.

**Deterministic harness** — build/test/lint/typecheck commands that must exit 0. Write/stub tests now if absent (TDD where it fits).

**Difficulty tier** (drives fleet):
- `easy` — single file / cosmetic / additive
- `mid` — a feature, a few files
- `hard` — cross-cutting, security/auth/data, long-horizon, or parallel-wave

Acceptance criteria become the fleet's checklist. No criterion = nothing to gate on.

---

## Part 2 — The gated verifier fleet (VERIFY phase)

Replace "one reviewer" with a **calibrated fleet of fresh-context specialists**, gated.

### Rule 0 — deterministic gate FIRST (non-negotiable)

Run harness (tests/build/lint/typecheck) before any LLM reviewer.

- **Red gate → STOP.** Loop to a worker. No LLM reviewer runs on a red gate; no reviewer's "looks good" passes a slice the gate fails. (internal finding: deterministic gate reveals truth; LLM judgment floats on top, never instead.)
- **Worker self-report of "done/verified" is NEVER the done-signal.** Done = deterministic gate + fresh-reviewer evidence against acceptance checklist. Self-summary declaring done is ignored.
- Reviewers must cite **raw command output / screenshots** as evidence. "LGTM" without artifact → rejected.

### Rule 1 — writer is never a reviewer

Every reviewer = fresh-context agent that did not write the slice. Always.

### Rule 2 — calibrate fleet to difficulty tier (internal review-arm + clone experiments)

Adversarial-deceived reviewers **fabricate false criticals** on easy/mid correct code (proven in internal experiments). Scale accordingly:

| Tier | Fleet | Posture |
|------|-------|---------|
| **easy** | deterministic gate + **one neutral reviewer** | neutral |
| **mid** | gate + neutral reviewer + **1-2 specialists the change touches** (e.g. security if auth, perf if hot path) | neutral |
| **hard** | gate + **full parallel specialist fleet** + **adversarial** pass | adversarial-deceived only here, where it pays off |

### Rule 2.5 — change-triggered audits (fire by touched area, REGARDLESS of tier)

Rule 2 sets baseline fleet. Also inspect `git diff --name-only` + content grep; **auto-fire** matching audit whenever diff touches that area — even on `easy`:

| Touched area (path / content) | Auto-fired audit |
|-------------------------------|-----------------|
| auth / login / middleware | **security** |
| DB / migrations / schema | **data-integrity** |
| hot path / loops | **performance** |
| API endpoint / route | **API-contract** |
| queues / workers / locks | **concurrency** (race / idempotency) |
| new endpoints / error paths / logging | **observability** (logging + error bounds) |
| React / framework components | **framework-correctness** |

Risky diff drags in its audit regardless of change size.

### Rule 3 — specialist roster (reuse existing skills/agents — do NOT rebuild)

Run only specialists the slice touches. Each → APPROVE / REQUEST_CHANGES + evidence.

- **Correctness / tests** → `verifier` agent / `test-coverage`
- **Security** → `security-reviewer` agent / `security-scan` (mandatory for auth, input, payments, data, file/network)
- **Performance** → `performance-optimizer` (hot paths, N+1, bundle size)
- **Integration-wiring** → trace entry point → is new code imported/routed/called, or orphaned? (Pillar 4)
- **Frontend** → per-run preview (server tied to run-ID), browser-verify PRE-merge via Playwright MCP (`browser_navigate` → `browser_snapshot` → `browser_take_screenshot`) + `ui-review` / a11y. **Screenshots required input to auto-merge gate — no screenshot, no merge.**
- **Backend/API** → API-contract / `code-reviewer` (endpoint change → update consumers/docs?)
- **Data** → `database-reviewer` (migrations, integrity) for schema/DB changes
- **Concurrency** → `code-reviewer` (race conditions, idempotency, lock ordering) for queues/workers/locks
- **Observability** → `observability-engineer` (structured logging, error boundaries, traces) for new endpoints/error paths
- **Framework-correctness** → `react-best-practices` / `frontend-developer` (framework idioms, hooks rules, lifecycle) for React/framework components

For long/hard tasks prefer **fleet (MAV)** in parallel over one reviewer.

### Rule 4 — the gate

Ship **blocked** until every critical reviewer APPROVES with evidence. REQUEST_CHANGES → loop to worker (self-heal); `fail_stop_threshold` (3) per criterion. Handler may override non-critical FLAG only by **logging override + reason** (decide-and-log). Security/data CRITICAL findings are never auto-overridden.

### Rule 4.5 — find → reproduce (only reproduced findings count)

From `/ultrareview`'s cloud fleet (mandatory independent reproduction → **<1% false positives**): a flagged issue = **find**, not yet a block. Before any flagged issue blocks the gate or escalates, a **separate fresh agent** must **independently reproduce** it — re-run the failing check, re-derive the bug from cited evidence, confirm it's real. **Only reproduced findings count**; a find a second fresh agent cannot reproduce → dropped (logged as not-reproduced), never a blocker.

Cuts the **false-critical** problem. Composes with Rule 2 (internal review-arm experiment: adversarial-deceived reviewers fabricate false criticals on easy/mid correct code) — calibration sets *who reviews*; find→reproduce ensures *what they flag is real* before it stops a ship. Reproducer is neither writer nor original flagger. (`policy.json verify.find_then_reproduce: true`.)

### Rule 5 — feed ACE

After VERIFY, vote ACE rules applied (`handler/ace/`): helpful if following a rule → green/approved; harmful if → false lead or failure. Brain compounds this way (see `handler/ace/README.md`).

---

## Why this makes the brain smarter

"Complete" = it ran. "Top-1%" = survived calibrated adversarial proof anchored on green deterministic gate, by specialists who didn't write it — engine remembers which judgments paid off. Verification as the product.
