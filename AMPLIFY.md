# AMPLIFY — capability-amplification ladder for /handler

> Loaded by `SUPERVISOR.md`. Test-time-compute levers for the HARDEST steps — closes part of the gap to a stronger model where a strong verifier exists (NOT literal parity). Gated + expensive by design — **structural compute levers, not behavioral rules.** Obeys `MODEL-TUNING.md` fence: strongest model = least babysitting; add levers, not nags.

## The honest ceiling (read first)

Amplification **bounded by verifier quality.** Best-of-N works only because the **deterministic gate + verifier fleet pick the real winner** — same lever as `VERIFICATION.md` Rule 0 ("deterministic gate reveals the truth") + the internal review-arm finding (green gate separates real win from confident wrong answer). The selector IS the amplifier; samples are raw material.

**Not magic, not literal model-parity.** Closes a chunk of the gap on tasks with a **strong verifier — no more.**

- No strong verifier on a step → **amplification ≈ wasted spend.** Fall back to normal flow.
- Weak/lying selector makes best-of-N pick plausible-wrong N× more confidently — **worse than a single attempt.** Never amplify a step whose acceptance criteria aren't checkable.
- "Even for a minute" = deliberate, capped burst of frontier-grade output, not default mode.

## The ladder (apply ONLY on `hard` tier or explicit MYTHOS bid)

### 1. Best-of-N parallel sampling + verifier selection — _core amplifier_

Dispatch **K independent fresh-context workers on the SAME step spec** (default K=3, max 5), worktree-isolated. Reuse `dispatching-parallel-agents`; do NOT rebuild fan-out.

- Each attempt runs to FINISH contract (green deterministic gate + per-criterion evidence).
- **Deterministic gate + verifier fleet** (`VERIFICATION.md` Part 2) scores every attempt.
- **Winner = most acceptance criteria passing on green gate.** Red gate disqualifies outright (Rule 0) — red can never beat green.
- Discard losers. **LOG: which attempt won, criteria-passed count, run-IDs of all K** (auditable, not a black box).
- Caps: K ≤ `max_parallel_workers` (5); worktree isolation (SUPERVISOR G3) applies.

### 2. Iterative refinement — _bounded generator→evaluator on the winner_

Run winning attempt through **`gan-build` generator→evaluator loop** (don't rebuild), **max 3 rounds**: verifier finds issues → worker fixes → re-verify. Stop when fleet clean OR rounds exhausted (log it — best we have). gan-build's pass-threshold + deterministic gate are stop condition, not a vibe.

### 3. Council for DESIGN decisions — _not code_

Hard part = **judgment / architecture / go-no-go** with multiple valid paths → convene `council` (four-voice) or `llm-council` (5 independent voices → anonymous peer-review → synthesis) **at PLAN, before committing.** Reuse; cite, don't reinvent.

- Amplifies the **decision**, not implementation. Do NOT run council on "how do I write this function" — that's what best-of-N + gate are for.
- Output feeds Intent block / plan; chosen path still goes through normal DISPATCH→VERIFY.

## MYTHOS bid — _opt-in, decide-and-log, ONE hard step_

Handler invokes (and logs) on a single hard step — whole ladder at max:

- best-of-N at **`max_k` (5)**
- **full MAV verifier fleet** (`VERIFICATION.md` Part 2, hard-tier roster, all parallel)
- **council on design** (step 3) if step has a real design fork
- **`max` effort** on every dispatch in this arm — the ONE place `max` is justified on 4.8 (frontier arm); thinking is adaptive + rises with effort, no token-budget knob (`MODEL-TUNING.md`)

Cost: **N×.** `cost_ceiling_per_run` fail-stop still applies — MYTHOS bid that would blow the ceiling fail-stops + logs like any other run. Bid = deliberate capped burst on the ONE step worth it, never a standing mode.

## When NOT to amplify

- **easy / mid tiers** — normal flow; amplifying correct work is waste, adversarial re-run risks **false-critical fabrication** the difficulty-calibration guards against (`VERIFICATION.md` Rule 2).
- **steps without strong verifier** — no real selector → no real amplification; don't spend N×.
- **cost ceiling would trip** — `cost_ceiling_per_run` wins; fail-stop + log.

## One-line summary

Best-of-N + verifier selection, bounded refinement, council-for-decisions — gated to `hard`/MYTHOS, anchored on deterministic gate. The gate is the ceiling; without it, don't amplify.
