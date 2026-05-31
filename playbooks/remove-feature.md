# Playbook: remove-feature

> The recipe `/handler` runs when Phase-0.5 intent triage classifies the request as `remove`
> (see `commands/handler.md`). Deleting code is not "delete the file" — it is **trace → delete the
> whole orphaned chain → prove nothing dangles.** Threads the existing engine (worker, fresh
> reviewer, deterministic gate, decide-and-log) the same as any other run.
> Reuse, don't rebuild: tracing is grep/peek-first; the gate is the project's own build + a grep.

## When this playbook fires

Phase-0.5 classified the intent as **`remove`** (rip out a feature / endpoint / module / flag).
Otherwise the `add`/`extend`/`fix` blueprint loop runs.

## A. TRACE _(map the full blast radius before deleting anything)_

Dispatch a scout sub-agent (the orchestrator directs; it doesn't trace by hand). Map **everything** that
references the target — net wider than the obvious file:

- **Importers / callers** — every module that imports or calls the target (grep the symbol + path).
- **Routes / registration** — router tables, DI containers, plugin/skill manifests, config entries.
- **Tests** — unit/integration/e2e that exercise the target (they must go too, not be left red).
- **Docs / comments / dead config** — README, env keys, feature flags, migration notes.

Output: a `removal-map.md` listing the target + every referencing site. This is the deletion
checklist and the verification checklist in one.

## B. DELETE _(dispatch one worker to remove the orphaned chain)_

Dispatch ONE worker sub-agent (Opus 4.8, `xhigh` effort) with the START contract: load `removal-map.md` + the
referencing files only. Instruction: delete the target AND its now-orphaned chain — callers that
exist only to call it, dead routes, dead tests, dead config/docs. Do NOT leave half-wired stubs.
If a reference is load-bearing for _other_ features, stop and surface it (don't blindly cascade).

If the removal spans overlapping paths, dispatch with `isolation: worktree` (G3).

## C. VERIFY _(done = nothing dangles + it still builds)_

Fresh reviewer sub-agent (writer ≠ reviewer). Order: deterministic → no-dangling grep → build.

1. **No dangling references (deterministic grep gate):** `git diff --name-only` + grep the project
   for the removed symbol / path / route / flag. **Zero hits outside the diff = pass.** Any
   surviving reference fails the gate. Reviewer pastes raw grep output as evidence.
2. **No dead code left behind:** confirm the orphaned chain (callers/tests/config from
   `removal-map.md`) is actually gone, not just the leaf.
3. **Build + test gate:** the project build / typecheck / test suite exits 0 with the target gone.
   A red gate → loop back to the worker (self-heal); `fail_stop_threshold` (3).

A removal passes only with a clean grep + a green build, both with raw-output evidence.

## D. SHIP & LOG

Per SUPERVISOR.md: group the diff into cohesive commits, slop-check, auto-merge on green + fleet
APPROVE, delete the branch. Append a plain-English entry to `log/<today>.md`: what was removed, the
chain that came with it, the clean-grep evidence, every fail-stop. Tag the run with its run-ID (the
bd issue ID).

## Definition of done for this playbook

The target and its orphaned chain are gone, a project-wide grep for it is empty, the build/test gate
is green, and the diff merged. Nothing dangles — that is the whole point.
