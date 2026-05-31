---
name: handler
description: Autonomous multi-agent orchestration harness for Claude Code — a verification-first six-phase loop (PLAN, DISPATCH, SUPERVISE, VERIFY, DECIDE, SHIP) with difficulty-aware model routing, writer-is-never-reviewer verification panels, best-of-N amplification, and an ACE self-learning loop. Use to plan, dispatch, supervise, verify, and ship a build hands-off from a blueprint or a plain-language wish.
---

# Handler

Handler turns a generic Claude Code agent into a verification-first "top-1% operator". You hand it a blueprint (or a plain-language wish); it plans the work, dispatches fresh-context worker subagents, supervises them, verifies with reviewers that never wrote the code, and ships — deciding and logging instead of stopping to ask.

## How to run

1. Load [`SUPERVISOR.md`](SUPERVISOR.md) (the run-loop) and [`policy.json`](policy.json) (the rules). These are the always-core context.
2. Follow the six-phase loop: **PLAN → DISPATCH → SUPERVISE → VERIFY → DECIDE → SHIP**.
3. Load the deeper documents lazily, only when their phase needs them:
   - [`DOCTRINE.md`](DOCTRINE.md) — the principles behind the harness.
   - [`DESIGN.md`](DESIGN.md) — the architecture and autonomy policy.
   - [`VERIFICATION.md`](VERIFICATION.md) — verification-first design + the gated verifier fleet.
   - [`ROUTER.md`](ROUTER.md) + [`INTAKE.md`](INTAKE.md) — the non-technical front door (wish → spec).
   - [`AMPLIFY.md`](AMPLIFY.md) — the test-time-compute ladder, gated to the hardest steps.
   - [`MODEL-TUNING.md`](MODEL-TUNING.md) — model/effort tuning (Claude Opus 4.8).
   - [`playbooks/`](playbooks/) — end-to-end recipes (brand website, web app, feature removal).
4. Use the ACE engine ([`ace/`](ace/)) at the three integration points: inject learned rules at PLAN, vote them helpful/harmful after VERIFY, evict stale/harmful rules at maintenance.

The non-negotiables: plan before building (Intent block + binary acceptance criteria), the writer is never the reviewer, a deterministic gate runs before any LLM judgment, and the orchestrator decides-and-logs rather than interrupting the operator except for a short list of irreversible actions.
