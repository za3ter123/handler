# Playbook: web-app

> The end-to-end recipe `/handler` runs when the router (`ROUTER.md`) classes a non-technical wish as a
> **web-app** — people log in and data persists (a booking tool, a directory with submissions, a
> tracker, a dashboard). It threads the existing engine (workers, reviewer, browser-verify,
> decide-and-log) through the four front-door pieces: **intake → build → verify → handback.**
> Reuse, don't rebuild: the build itself is the installed Next.js + Supabase skills.

## When this playbook fires
The router classified the request as a **web-app wish** from a non-technical user (see `ROUTER.md`
and Phase-0 triage in `commands/handler.md`). A website wish goes to `brand-website.md`; a technical
blueprint runs the normal loop.

## A. INTAKE  *(front-door piece 1)*
Follow `~/.claude/handler/INTAKE.md`: the CORE interview protocol + the **web-app question module**.
Read any dropped assets first; ask ≤2 rounds of plain-language questions; play the spec back; write
`spec.md` into the project dir with binary acceptance criteria.

Project dir: default `<projects-dir>/<app-slug>/`. Create it. This is where the app lives.
The spec must name: the roles who log in, the core data objects it tracks, the one key action a
user takes, whether an admin/dashboard is needed, and any integrations (all from the web-app module).

## B. BUILD  *(front-door piece 2 — router bound this here)*
Web-app ⇒ bind the **Next.js + Supabase** stack via the installed skills:
`nextjs-supabase-auth` (`~/.claude/skills/nextjs-supabase-auth/`) for auth, and
`nextjs-app-router-patterns` (`~/.claude/skills/nextjs-app-router-patterns/`) for App-Router
structure, Server Components, and Server Actions. (`app-builder` may orchestrate scaffolding if useful.)
- Dispatch ONE worker sub-agent (Opus 4.8, `xhigh` effort). Hand it: `spec.md`, the project dir, the asset paths.
- Worker instruction: scaffold the Next.js App-Router app and build, to the spec —
  **(1)** sign-up / log-in / sign-out auth via `nextjs-supabase-auth` (browser + server clients,
  middleware, auth callback); **(2)** the core data object(s) with create + list + persist;
  **(3)** the one key user action, wired end-to-end; **(4)** an admin/dashboard if the spec says yes.
  Wire the user's assets (logo/brand/photos/colours); seed real content, not lorem ipsum. Build in
  the project dir. Self-review against the acceptance criteria before reporting done.
- **Runtime keys are the user's, set in the *project's* `.env` only** (`NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`). If they're missing, **fall back to a local/stub mode** (e.g. a
  local SQLite/in-memory store or mocked auth so the flows still run and verify), and note "connect
  your real database" as an **optional upgrade** in the handback. Do NOT block the build or ask the
  user for keys.
- If overlapping parallel work is ever needed, dispatch workers with `isolation: worktree` (G3).

## C. VERIFY  *(front-door piece 3 — done = it actually works)*
Fresh reviewer sub-agent (writer ≠ reviewer). Order: deterministic → browser → criteria.
1. **Deterministic:** `next build` exits 0; typecheck and lint clean (exit 0). Reviewer pastes raw
   command output — no green exit code, not done.
2. **Real browser (Playwright MCP):** start the dev/preview server, then for EACH acceptance
   criterion drive it live: `browser_navigate` → `browser_snapshot` → `browser_take_screenshot`.
   - **Auth works:** complete sign-up then log-in as a test user; confirm a logged-in state renders.
   - **Data persists:** create one core object, then **refresh / re-query** and confirm it's still
     there (persistence across reload, not just an optimistic UI flash).
   - **Key action works end-to-end:** perform the primary action and verify the *result*, not just
     that the button exists.
   - **Admin/dashboard loads** (if spec: yes) and shows what users created; a test edit persists.
   - **Narrow viewport** (`browser_resize` ~390px) — layout doesn't break.
   - Per-criterion screenshot / exit-code evidence.
3. **REQUEST_CHANGES → loop back to the worker** automatically (self-heal). `fail_stop_threshold` = 3
   per criterion; if still failing, stop that thread and surface it honestly in the handback.
4. **Integration-wiring assertion:** confirm routes are actually wired, auth actually gates protected
   pages, and the data is actually connected (created records read back from the store) — not orphan
   files (Pillar 4).

A criterion passes only with screenshot/exit-code evidence. "Looks done" is not done.

## D. HANDBACK  *(front-door piece 4 — human language, not a diff)*
The user can't read a PR. Report in plain English, e.g.:

```
Your <App> is ready. Preview it here: <local preview URL or deployed link>

What it does:
- People can sign up and log in.
- They can <key action — e.g. post a listing / book a slot / log an entry>, and it's saved —
  I tested it and it's still there after a refresh.
- You have an admin area at /admin where you can <see/manage what users create>.

What I tested: sign-up and log-in, creating a <core object> and confirming it sticks, the main
action working start to finish, and the admin area — all on desktop and phone-sized screens.

To put it live (optional, I can do this too): <one plain sentence>.
Optional upgrades I skipped (say the word): <connect your real database so data is shared
across devices / add payments / add email notifications>.
```

No file lists, no diffs, no stack names unless they ask. Offer the obvious next step. Then SHIP &
LOG per SUPERVISOR.md: append a plain-English entry to `log/<today>.md` (what shipped, every
fail-stop, every decision). Record any reusable lesson in the append-only lessons log (ACE).

## Definition of done for this playbook
All `spec.md` acceptance criteria pass with evidence — auth works, a created record persists across a
refresh, the key action works end-to-end, the admin/dashboard loads (if specified), and the mobile
layout holds — the user has a working preview link, and the handback is in plain English. If runtime
keys were absent, the app runs in local/stub mode and the real-database connect is offered as an
optional upgrade. The user did nothing technical — that is the whole point.
