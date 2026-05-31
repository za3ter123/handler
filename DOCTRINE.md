# The Doctrine — fused from 20 talks

Playbook distilled from 20 transcripts, ranked by independent expert convergence. Built 2026-05-24.

**Sources:**
- **Boris Cherny** — Claude Code creator (qGAuqbbj1Ls, KWrsLqnB6vA, jdLFeBkiy3M)
- **Gary Tan** — YC CEO + GStack OSS (0TZNQT3Eusc, GN0yhCt9qeo, NC5xFYvZSf8)
- **Andrej Karpathy** — + CLAUDE.md encoding his rules (yfeHoOkn2TI, EeYkZloXIww)
- **"Roman" power-user series** — 9 first-principles talks on context/agents (the rest). High-signal, marketing-funnel: specific _numbers_ = heuristics, not gospel.

**[CONSENSUS]** = multiple independent speakers (highest trust) | **[SINGLE]** = one source | **[CLAIM]** = number/assertion not in official docs — use as heuristic.

---

## TIER 1 — Non-negotiables (everyone agrees)

### 1. Plan before you build. The plan IS the work. [CONSENSUS — strongest in corpus]

Boris ("pour energy into plans"), Gary Tan (`/office hours` 6-question gate before code), Karpathy ("list assumptions first"), Roman ("double your plan-mode time"). 4+ independent sources.

- Interrogate request _before_ coding — forcing interview kills ambiguity so model never decides at "game time."
- **Adversarial reviewer sub-agent grills the plan** (Boris's "grill me", GStack security role, Boris's "staff reviewer" verdicts plan only).
- **IMPL:** `/grill` exists ✓ (reuse, don't rebuild). `/handler` PLAN phase = interview + adversarial plan-review _before_ dispatching workers.

### 2. Context is the whole game. Protect it ruthlessly. [CONSENSUS — every Roman talk + Karpathy + Boris]

"Context rot" silently drops effective intelligence. LLMs stateless & hyper-sensitive to input.

- **Keep CLAUDE.md tiny.** Boris ~2k tokens; Karpathy = 65 lines; Roman = "3–5 lines of permanent truths." Delete-and-rebuild when bloated.
- **Sub-agents = fresh isolated context = N× effective brain.** Use liberally, in parallel.
- **Steer what gets read** — "peek first" (grep / read first ~1000 chars) before loading; repo = searchable environment, not a dump. "A map, not a novel."
- **Trim dead context** (`/rewind` truncates session; double-Esc to branch then trim back).
- **IMPL:** Phase 1 brain-slim (228KB→48KB) ✓. `/handler` mines via sub-agents so raw material never floods main session ✓.

### 3. Verification SEPARATE from generation. [CONSENSUS — Boris, Karpathy, Roman ×3]

OpenAI "why LLMs hallucinate" paper: generating ~2× harder than checking. Writer cannot reliably check own work.

- **Deterministic checks beat LLM judgment:** tests/linter/typecheck > rules > LLM-as-judge. ~50-line bash linter scoped to `git diff` (Stop hook) beats full LLM reviewer.
- **Fresh-context verifier sub-agent** does review — never the author.
- **Goal-driven prompting** = binary check: "write a test that reproduces the bug, then make it pass" — not "fix the bug." Replace judgment calls with checkable success criteria.
- **IMPL:** writer≠reviewer in CLAUDE.md §2 + verifier agent ✓. `/handler` VERIFY = fresh reviewer + deterministic gate first, LLM-judge last.

### 4. Be the CEO / orchestrator, not the typist. [CONSENSUS — Gary Tan, Boris, Roman]

"Everyone is a CEO now." Parallel sessions, **cap ~5** (Gary Tan) — more = can't supervise. **Verify wiring, not just building** — sub-agents build islands, skip integration; "ask your agent what actually got connected."

- **IMPL:** the `/handler` premise ✓. Add explicit "integration check" after parallel worker waves.

### 4b. Three harness ingredients = orchestration + context + execution-environment. [Caleb Bright / Warren]

Harness = loop + context window + **execution environment** engineered so iterations chain **hands-off**: CI-gated auto-merge handoff, isolated branches/worktrees per run, per-run preview for frontend so next iteration inherits verified state via git, not the orchestrator's context.

- **IMPL:** SHIP auto-merges on green + deletes branch; workers chain through merge order (reap-before-dispatch); reuse `ship-and-watch` / `harness-release` / `harness-sync`. Don't rebuild — wire existing release skills into loop.

---

## TIER 2 — High-value, strongly supported

### 5. Run Opus at high effort (`xhigh` on 4.8). [Boris — SINGLE, from creator]

Opus below "extra-high" effort on hard agentic work "acts dumb and makes mistakes." Use the effort parameter.

- **IMPL:** statusline shows `effort.level` ✓. `/handler` pins `claude-opus-4-8` + **`xhigh`** for itself & reasoning workers. (4.8 API default = `high`; `xhigh` = documented agentic/coding starting point — set explicitly; `max` overthinks structured output, reserved for AMPLIFY frontier arm; graders run `low`/`medium`.) Rule in SUPERVISOR.md / MODEL-TUNING.md.

### 6. Skills/commands wrap repeated work — don't hoard them. [CONSENSUS — Boris, Roman, Anthropic eng]

- **Inner-loop test:** ~2–3×/week + same pattern + preloaded context helps → skill.
- **Cap 5–10 skills**; delete/rewrite constantly.
- **Deterministic scripts → skill's tools layer** — "trade AI tokens for code compute: cheaper, faster, repeatable."
- **Slash commands force skill inside sub-agent** = "determinism bridge."
- Flags: `user-invocable: false` (agent-only), `disable-model-invocation` (human-only/high-risk).

### 7. Front-end? Verify in a real browser. [Boris — his self-cited highest-impact lever]

`claude --chrome`; write → see in browser → iterate. Verification _loop_, not one-shot.

- **IMPL:** `/handler` adds Chrome visual-verify step for front-end work.

### 8. Hooks + loops + schedules remove you as bottleneck. [CONSENSUS — Gary Tan, Boris, Karpathy]

"You can't be there to prompt the next thing." Trio: **hooks** (PostToolUse / Stop / SessionStart — e.g. auto-ingest dropped resources, session-recap to knowledge folder, verifier on Stop) | **`/loop`** (local, timed) | **`/schedule`** (cloud, timed).

- **IMPL:** "gone-for-days" autonomy + claude-autoresume arming (Phase 3).

### 9. Build a knowledge base that compounds. [CONSENSUS — Karpathy, Roman]

3-layer KB: **raw** (immutable source of truth) → **wiki** (Claude-maintained, cross-referenced) → **schema** (structure rules). Resource-drop hook auto-ingests + re-links. Auto-research loops; setup self-improves between sessions.

- **IMPL:** a local semantic note store + an append-only lessons log ✓. Wire SessionStart/recap hook to feed it. (Phase 4 self-improvement.)

---

## TIER 3 — Strategic framing (judgment, not mechanics)

### 10. Build ADJACENT to AI progress. [Gary Tan]

Build things that get _more_ valuable as models improve — don't stand in front of the steamroller. **Domain evals + judgment = moat**, not code.

### 11. "It's a skill issue, not a capability issue." [Karpathy — quoted in 2 videos]

Model fails → usual cause = _how you drove it_ (context, plan, verification), not the model. Fix the operator before blaming the tool.

---

## Contradictions resolved

- **CLAUDE.md: onboarding doc (Boris) vs. "3–5 lines, get rules OUT" (Roman/ACE).** Resolution: lean CLAUDE.md of permanent truths; route detailed rules to skills/path-scoped rule files loading only when relevant. Both camps agree on failure mode (bloat → rot); differ only on where overflow goes. My rules/ecc path-scoped setup already does this.
- **Roman's hard numbers** (23–26K lean tokens, "90% intelligence drop," <50%/100k "dumb zone", 30k plan cap): directionally right — heuristics, not docs.

## What this validates (already done)

Phase 1 brain-slim ← Pillar 2 | writer≠reviewer ← Pillar 3 | `/handler` operator frame ← Pillar 4 | `/grill` ← Pillar 1 | subagents-liberally ← Pillars 2 & 4 | statusline effort/limits ← Pillars 5 & 2.

## Build order (reuse-first — most exists)

- **A.** `/handler` SUPERVISOR.md + policy.json + handler.md — Tiers 1–4 as actual run-loop.
- **B.** Front-end Chrome verify + integration-wiring check → VERIFY.
- **C.** Hooks: SessionStart recap → knowledge base; Stop → deterministic verifier gate.
- **D.** Arm claude-autoresume + `/loop`/`/schedule` for gone-for-days (Pillar 8).
- **E.** Inner-loop skill audit — keep 5–10, prune rest (Pillar 6).
