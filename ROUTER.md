# ROUTER — request→stack classifier for /handler

> Loaded in Phase 0 of `commands/handler.md` when the operator's request is a **wish, not a blueprint**.
> A non-technical person states what they want in plain English; this router maps that wish to ONE
> class and binds the right playbook + installed builder skill. It never asks the user for jargon,
> never dead-ends, and never bypasses `policy.json`. Companion: `INTAKE.md` (the interview),
> `playbooks/*.md` (the recipes), `SUPERVISOR.md` (the run-loop the bound playbook threads through).

## Step 1 — classify the wish into ONE class

Read the wish (and any dropped assets) and pick the single best-fitting class. Match on what the
user wants to *happen*, not on words they used. Plain-language signals:

- **website** — a presence to *look at*; mostly read-only; the visitor browses and maybe contacts.
  - "make me a website / a site for my brand / a landing page / a portfolio / a blog"
  - "somewhere people can find my business, see my services, and message me"
  - "a one-pager for my product with my logo and photos"

- **web-app** — people *do something logged-in*; data is created, tracked, and persists.
  - "let people log in and book / track / submit / save their stuff"
  - "a dashboard where I can see my customers / orders / members"
  - "a directory where users sign up and post listings", "an app that tracks X for each user"

- **automation** — no UI to sit in; a process runs on a trigger and moves data between things.
  - "every day / every morning, do X automatically"
  - "when Y happens (a form fills, an email arrives), send / post / save Z"
  - "connect A to B so they stay in sync" (e.g. new lead → spreadsheet → Slack)

- **document** — a finished *artifact* to download/send, not software.
  - "write me a report / a proposal / a contract / a one-pager"
  - "make me a slide deck / a pitch presentation"
  - "turn these notes into a polished PDF / Word doc"

- **unknown** — the wish doesn't clearly fit one class, mixes several, or is too thin to tell.

When two classes both fit, prefer the one that captures the user's **core verb**: logging-in / tracking
/ persisting data ⇒ web-app (even if it also "has pages"); a recurring/triggered process ⇒ automation.

## Step 2 — bind the class to a playbook + the INSTALLED builder skill

All skills below are verified present on disk (`~/.claude/skills/<name>/SKILL.md`). Do not invent skills.

| Class | Playbook | Bound builder skill(s) — installed | Coverage status |
|-------|----------|-------------------------------------|-----------------|
| **website** | `playbooks/brand-website.md` | `astro-builder` | Full playbook |
| **web-app** | `playbooks/web-app.md` | `nextjs-supabase-auth` + `nextjs-app-router-patterns` (orchestrate via `app-builder` if useful) | Full playbook |
| **automation** | none yet → generic INTAKE + best-effort | `n8n-workflow-patterns` (n8n) or `zapier-make-patterns` (Zapier/Make); `workflow-automation` for durable-execution patterns; `supabase-automation` if it touches a Supabase DB | Best-effort, no full playbook |
| **document** | none yet → generic INTAKE + best-effort | `docx-official` (Word), `pptx-official` (slides), `pdf-official` / `make-pdf` (PDF) | Best-effort, no full playbook |
| **unknown** | none → graceful fallback (below) | best-effort pick after intake | Best-effort, never blocks |

- **website / web-app** are first-class: hand straight to the named playbook. The playbook runs
  INTAKE → BUILD (the bound skill) → browser-VERIFY → plain-English HANDBACK.
- **automation / document** have no full playbook yet: run the **CORE interview protocol** in
  `INTAKE.md` plus that type's thin question module, write `spec.md` with binary acceptance criteria,
  then dispatch a worker bound to the skill above. Verify what is verifiable (the workflow runs / the
  file opens and contains the required sections) and hand back in plain English. Do NOT over-build a
  playbook on the fly — best-effort over the existing engine is the bar here.

## Step 3 — `unknown` graceful fallback (the router never dead-ends)

If the class is `unknown`:

1. Run the **CORE interview protocol** in `INTAKE.md` (type-agnostic): ≤2 rounds of plain-language
   questions, sensible defaults, read dropped assets first, play the spec back.
2. From the answers, the wish almost always resolves into one of the four classes — re-run Step 1
   with the clarified intent and bind accordingly.
3. If it still doesn't resolve, make a **best-effort stack pick** (closest-fitting class + its bound
   skill), **record the assumption in `spec.md`** ("Assumed this is a <class> because …"), and proceed.
4. **Never block, never escalate to the operator for jargon, never hand back a menu of stacks.** The user
   stated a wish; the router's job is to turn it into a build, not to interrogate them about tech.

## Guardrails — the router does NOT bypass policy

The router only *selects* a playbook/skill; the run still obeys `policy.json` end-to-end:

- Opus 4.8 at **`xhigh` effort** for the orchestrator and reasoning workers; graders run `low`/`medium`.
- **Writer ≠ reviewer** — a fresh-context reviewer verifies; the builder never self-approves.
- **Fail-stop at 3** per criterion; **decide-and-log** autonomy (no menus to the operator).
- Any path that touches **auth / payments / DB / API** forces **production MODE** (see handler.md Phase 0.5).
- **Every path ends in SHIP & LOG** per `SUPERVISOR.md` — release + a plain-English entry in
  `log/<today>.md`. A wish that produced a working artifact is not done until it is shipped and logged.
