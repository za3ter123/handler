# MODEL-TUNING — model-tuning overlay for /handler (Opus 4.8)

> 4.8 knobs for /handler. Tuning only; the rest of the doctrine is model-agnostic. Loaded by `SUPERVISOR.md`
> with `policy.json`. Authored 2026-05-29 from Anthropic's authoritative 4.8 docs (cited). Supersedes
> the `prior-model tombstone` tombstone. Assumes the operator runs `claude-opus-4-8` (1M-context variant).

## The fence (read first)

4.8 is Anthropic's most capable GA model → it needs the **least** babysitting. The harness adds only
**structural levers** (fresh context, separate verification, decomposition), never prompt nags. 4.8 is
*more* capable than 4.7 at what the old overlay nagged about (tool-triggering, long-context, compaction),
so the fence is **tighter** here: remove a 4.7-era nag before adding one. Unsure whether to add a rule? Don't.

## Role → model / effort (the token lever lives here)

**Effort (verified):** the API/Claude-Code **default is `high`** on 4.8 (was `xhigh` on 4.7), but the
agentic recommendation is unchanged — _"Start with `xhigh` for coding and agentic use cases, use `high`
for most other intelligence-sensitive workloads"_ (effort doc, "Recommended … for Claude Opus 4.8"). /handler
is long-horizon agentic → **pin `xhigh` on Opus reasoning roles explicitly.** Do NOT downgrade Opus roles
to `high` to save tokens — that's an unverified blog claim and risks the orchestrator. Save tokens by
routing **sub-roles to cheaper MODELS** instead (below). `max` reserved for the AMPLIFY frontier arm; it
overthinks structured output, so never use it on graders.

**4.8 makes `xhigh` cheaper than on 4.7:** adaptive thinking _"triggers reasoning only when it judges the
turn needs it … fewer wasted thinking tokens vs 4.7 at the same effort"_ (whats-new-4-8). And per-level
behavior is _"more reliable"_ — set the right tier, don't prompt around it.

**Model routing is THE controllable token lever in Claude Code** (see §"What's reachable" — caching and
per-subagent effort are NOT). Route by difficulty to the cheapest model that holds quality (`policy.json
model_by_role` / `difficulty_routing` is canonical). Pricing $/MTok in·out: **Opus 4.8 = 5·25** (orchestrator
+ hard-tier only), **Sonnet 4.6 = 3·15** (40% off, keeps adaptive thinking → easy/mid building+review),
**Haiku 4.5 = 1·5** (80% off, NO thinking, 200k ctx → graders + bulk reading only). Reserving Opus for the
brain + hard steps and pushing everything else down a tier is the bulk of the savings, with thinking intact.

`max_tokens`: at `xhigh`/`max`, start at **64k** so the model has room to think+act (effort doc).

## Thinking on 4.8 (adaptive only — unchanged from 4.7)

- Thinking is **adaptive only, off unless `thinking:{type:"adaptive"}`**; depth is raised via **`effort`**,
  not a budget. `thinking.budget_tokens` → **HTTP 400**; `MAX_THINKING_TOKENS` framing is dead.
- `temperature`/`top_p`/`top_k` at non-default → **HTTP 400**; leave default, steer via prompt.
- Only 4.8 change here is *quality* (self-throttle, above), not a new knob. `claude-api` skill = authoritative.

## Dispatch-prompt migration (4.7 → 4.8)

- **(a) Relax the tool nag.** 4.8 is _"less likely to skip a required tool call"_ than 4.7. Keep an explicit
  fan-out command ("spawn a worker for each of X,Y,Z") as orchestration hygiene, but drop the "remember to
  invoke the skill/tool" nagging — there's no 4.8 fan-out regression to correct, so don't assert one.
- **(b) Strip scaffolding.** 4.8 follows literally + self-verifies natively → remove "double-check / give
  status updates / verify the layout" boilerplate (wasted tokens + literal over-compliance).
- **(c) Explicit worker scope.** Name exact files/outcome; an ambiguous "improve X" gets scoped narrow.

## 1M context tuning

4.8 **improves** long-context over 4.7 (_"better long-context handling, fewer compactions, better
compaction recovery; long traces stay on task with fewer post-compact derailments"_, whats-new-4-8). So:

- **No fixed rot-onset %.** The old "~40–60%" figure was never Anthropic's; don't carry it. Keep the
  supervisor lean anyway — but 4.8 tolerates a longer, fuller trace before degradation than 4.7.
- **Tokenizer UNCHANGED from 4.7** (that change was 4.6→4.7). **Don't re-baseline** token thresholds for 4.8.
- Supervisor stays lean (push raw reading to sub-agents); workers may take a bigger slice per fresh context
  before splitting; the hard-tier verifier fleet loads the whole relevant context. Auto-compact is ON; a
  self-summary is **still never the done-signal** (4.8 recovers better but the rule stands).

## What's reachable in Claude Code vs what needs the Agent SDK (honesty fence)

**Reachable now (use these):** the **model** of each dispatched sub-agent (Haiku/Sonnet/Opus) — this is the
real token lever, routed in `policy.json`. Difficulty-calibrated fleet size. Lazy doctrine loading.

**NOT reachable via Claude Code Task/subagent dispatch — Agent-SDK / direct-API only; do NOT write policy
that assumes them:** explicit prompt-cache breakpoints (`cache_control`); guaranteed/measurable cache hits
across dispatches (the runtime may passively cache the system prompt, but it's not controllable); per-subagent
`output_config.effort` pass-through (uncertain — rely on the model choice, not effort, for sub-role savings);
**mid-conversation `system` messages** (cheap re-steer, cache-preserving); **structured outputs** (`strict`
JSON verdicts); **Message Batches** (50% off, stacks with caching); **Outcomes** blind grader; **server-side
compaction**; `speed:"fast"`. These are the genuine next unlock — but adopting them is an **architectural
move (rebuild /handler dispatch on the Agent SDK), not a doctrine edit.** Until then /handler reaches none of them.
`claude-api` skill is authoritative for all of the above.

## Changelog (4.7 → 4.8, for the next retune)

Model id `-4-7`→`-4-8` everywhere · default effort dropped to `high` but `xhigh` still the agentic start
(pin it) · adaptive thinking self-throttles (xhigh cheaper) · tool-triggering improved (demoted the tool nag)
· long-context/compaction improved (removed the invented rot %) · tokenizer unchanged (no re-baseline) ·
cache min now 1,024 tok · added: mid-conv system messages, `speed:"fast"` (both Agent-SDK-tier) · **token
pass 2026-05-29: model-routing by difficulty is the one in-Claude-Code lever; caching/effort/batches fenced
as Agent-SDK-only; this overlay compressed ~3,600→~1,900 tok to cut per-run load.**
