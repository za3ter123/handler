# /handler — The Hands-Off Orchestrator Harness

**Design doc — the architecture behind the Handler harness.**

---

## One line

You type `/handler <blueprint>`. I plan it, hand the grunt work to a fleet of worker
subagents you can watch, supervise them so they escalate to *me* (not you), verify
the result, and ship — surviving usage limits and running for days while you're gone.

---

## The cast (who does what)

| Role | Who | What they do | Maps to |
|------|-----|--------------|---------|
| **Operator** | You | Hand me a blueprint. Approve phase gates. Otherwise gone. | — |
| **Chief-of-staff** | Me (this session) | Plan, dispatch, supervise, decide on escalations, log everything, ship. Never grunt-work. | new `/handler` layer |
| **Advisor** | `claude-code-harness:advisor` | Answers blocked workers (PLAN / CORRECTION / STOP). I drive it. | existing harness agent |
| **Employees** | `claude-code-harness:worker` ×N | Do the actual building. Fresh context each. Self-review. Escalate when stuck. | existing harness agent |
| **Reviewer** | `claude-code-harness:reviewer` | Read-only. APPROVE / REQUEST_CHANGES. Writer never reviews own work. | existing harness agent |

**This is ~95% reuse.** The only new thing is the chief-of-staff *supervisor loop*
that sits above the harness and removes you from the decision path.

---

## The flow

```
/handler <blueprint>
   │
   ▼
1. PLAN        I expand your blueprint into a spec + acceptance criteria.
               (reuse: /harness-plan). File issues into bd (beads) as the work queue.
   │
   ▼
2. DISPATCH    I spawn worker subagents — in parallel, bounded to ~3-5 at a time.
               (reuse: breezing / /harness-work --parallel). YOU CAN WATCH THEM
               (see "Visibility" below).
   │
   ▼
3. SUPERVISE   Workers run. When one gets blocked it emits advisor-request.v1.
               → I catch it and answer using the advisor — NOT you.
               Each worker self-reviews (6 hard checks) before reporting done.
   │
   ▼
4. VERIFY      Reviewer agent (fresh context) checks each finished slice.
               REQUEST_CHANGES → loops back to a worker automatically (self-heal).
               APPROVE → moves on. Writer ≠ reviewer, always.
   │
   ▼
5. DECIDE      I make the ship/wait/redo call myself and LOG it.
               (your policy: "decide everything, just log it")
   │
   ▼
6. SHIP        Commit + release. (reuse: /harness-release). Update bd. Write a log entry.
```

---

## Visibility — watching your employees

This is the "see more than one instance working" view you asked for. Three layers:

1. **Live worker teams.** `breezing` / `/harness-work --parallel N` runs multiple
   workers at once; the harness surfaces each one's status as they go.
2. **Progress surface.** `/harness-progress` + the harness Progress HTML shows every
   worker's state (running / blocked / done) on one screen.
3. **The Handler log.** `~/.claude/handler/log/<date>.md` — a plain-English running journal:
   what each worker did, every escalation and how I decided it, what shipped. This is
   what you skim when you get back after days away.

---

## Autonomy policy — "decide everything, just log it"

Default: **I decide. I log. I don't wake you.**

The ONLY things that still pause for you (hard floor — not negotiable, enforced by the
harness guardrail engine at the tool level, not by my judgment):

- `git push --force` over existing history (harness rule R06)
- `git reset --hard` that would destroy uncommitted work (R11)
- Writes to a protected branch (R12)
- Deleting *your* data (not scratch/temp)

Everything else — including outward-facing actions, since you said decide-and-log — I
handle and record. Spend/failure safety: if the same task fails **3×** or a run blows a
cost ceiling, I stop that thread and log it rather than burn resources in a loop.

> Honest note: I can't *disable* the harness's irreversibility guardrails, and I
> shouldn't — they're the seatbelt that makes "gone for days" safe. They fire maybe
> once a month. Everything else is autonomous.

---

## Surviving the usage limit + running for days

Three engines combine to make this safe — **dormant until you arm them:**

1. **An auto-resume watcher** — watches for the usage-limit block, sleeps until reset,
   resumes the work. *This is your "something to wake you up."* You arm it as a scheduled task.
2. **Native auto-compact** (`settings.json autoCompactEnabled: true`) — keeps a
   session from drowning in context by compacting automatically.
3. **A durable queue** so resume knows what's left: workers claim/close **bd** (beads) tickets,
   so after any restart I read `bd ready` and continue. No memory loss across limits.

`bypassPermissions` is already on, so nothing stalls waiting for a click.

---

## Files this creates (all update-resistant by location)

Everything lives **outside** `plugins/cache/` so a harness update can't touch it:

```
~/.claude/handler/
  DESIGN.md            ← this file
  SUPERVISOR.md        ← the chief-of-staff policy I load when running /handler
  policy.json          ← the decide/log/escalate rules (editable by you)
  log/<date>.md        ← the Handler log (created at runtime, not shipped)
~/.claude/commands/
  handler.md              ← the /handler entrypoint (slash command)
```

Phase 3 also runs ONE setup command to arm the auto-resume watcher's scheduled task. No
new tools written — only wiring.

---

## What I will NOT do

- Not rebuild the harness, GSD, or the autoresume/autopilot tools — reuse only.
- Not rewrite my own brain (CLAUDE.md) automatically — self-improvement goes to an
  append-only lessons log + bd, never silent self-edits (collapse-resistant, per the
  videos).
- Not touch your `settings.json` hooks or the ECC plugin in Phase 2.

---

## Build order (phase by phase, you gate each)

- **Phase 2a** — Write `SUPERVISOR.md` + `policy.json` + `handler.md` command. Dry-run on a
  tiny throwaway task so you can watch one worker go end-to-end. *(needs your nod after
  you read this doc)*
- **Phase 2b** — Wire bd as the work queue + the Handler log.
- **Phase 3** — Arm the auto-resume watcher + auto-compact for the gone-for-days story.
- **Phase 4** — Append-only self-improvement (lessons log feeding back into planning).

Nothing gets built until you approve this design.
