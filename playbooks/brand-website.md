# Playbook: brand-website

> The end-to-end recipe `/handler` runs when the triage routes a non-technical "make me a
> website" wish here. It threads the existing engine (workers, reviewer, browser-verify,
> decide-and-log) through the four front-door pieces: **intake → build → verify → handback.**
> Reuse, don't rebuild: the build itself is the installed `astro-builder` skill.

## When this playbook fires
Phase-0 triage classified the request as a **website wish** from a non-technical user
(see `commands/handler.md`). Otherwise the normal blueprint loop runs.

## A. INTAKE  *(front-door piece 1)*
Follow `~/.claude/handler/INTAKE.md`. Read any dropped assets first; ask ≤2 rounds of plain-language
questions; play the spec back; write `spec.md` into the project dir with binary acceptance criteria.

Project dir: default `<projects-dir>/<brand-slug>/`. Create it. This is where the site lives.

## B. BUILD  *(front-door piece 2 — request→stack router)*
Website ⇒ bind the **`astro-builder`** skill (installed: `~/.claude/skills/astro-builder/`).
- Dispatch ONE worker sub-agent (Opus 4.8, `xhigh` effort). Hand it: `spec.md`, the project dir, the asset paths.
- Worker instruction: invoke the Astro Builder skill to scaffold the site to the spec — pages,
  vibe, admin panel, content collections; wire the user's assets (logo/photos/colours); seed real
  content, not lorem ipsum. Build in the project dir. Self-review against the acceptance criteria
  before reporting done.
- Run-time keys are the user's, set in the *project's* `.env` only (Turso for a DB, `GEMINI_API_KEY`
  for generated images). If a key is missing, the skill falls back to placeholders with proper alt
  text — note it in the handback as "optional upgrade", do NOT block the build or ask the user for keys.
- If overlapping parallel work is ever needed, dispatch workers with `isolation: worktree` (G3).

## C. VERIFY  *(front-door piece 3 — done = it actually works)*
Fresh reviewer sub-agent (writer ≠ reviewer). Order: deterministic → browser → criteria.
1. **Deterministic:** `astro build` (or the skill's build cmd) exits 0; typecheck/lint clean.
   Reviewer pastes raw command output — no green exit code, not done.
2. **Real browser (Playwright MCP):** start the dev/preview server, then for EACH acceptance
   criterion drive it live: `browser_navigate` → `browser_snapshot` → `browser_take_screenshot`.
   - Every listed page renders (screenshot each).
   - Primary action works (submit the contact form / add to cart / follow the CTA) — verify the
     result, not just that the button exists.
   - Admin panel loads; do a test create/edit and confirm it persists (re-query / refresh).
   - Narrow viewport (`browser_resize` ~390px) — layout doesn't break.
3. **REQUEST_CHANGES → loop back to the worker** automatically (self-heal). `fail_stop_threshold`
   = 3 per criterion; if still failing, stop that thread and surface it honestly in the handback.
4. **Integration-wiring assertion:** confirm pages are actually routed and the admin is actually
   wired to the data, not orphan files (Pillar 4).

A criterion passes only with screenshot/exit-code evidence. "Looks done" is not done.

## D. HANDBACK  *(front-door piece 4 — human language, not a diff)*
The user can't read a PR. Report in plain English, e.g.:

```
Your <Brand> site is ready. Preview it here: <local preview URL or deployed link>

What it has:
- <N> pages: <Home, About, …>
- <Primary action> works — I tested it and a submission shows up in your admin panel.
- An admin panel at /admin where you can <add products / see messages / write posts>.

To put it live (optional, I can do this too): <one plain sentence>.
Optional upgrades I skipped (say the word): <real product images via a Gemini key / a custom domain>.
```

No file lists, no diffs, no stack names unless they ask. Offer the obvious next step. Then SHIP &
LOG per SUPERVISOR.md: append a plain-English entry to `log/<today>.md` (what shipped, every
fail-stop, every decision). Record any reusable lesson in the append-only lessons log (ACE).

## Definition of done for this playbook
All `spec.md` acceptance criteria pass with evidence, the user has a working preview link, and the
handback is in plain English. The user did nothing technical — that is the whole point.
