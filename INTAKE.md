# INTAKE — the non-technical front door for /handler

> Loaded when the operator's request is a **wish, not a blueprint** (see Phase 0 triage in
> `commands/handler.md`). Turns a plain-language wish + some assets into a real spec with binary
> acceptance criteria — without making the user say a single technical word. `ROUTER.md` first
> classifies the wish (website / web-app / automation / document / unknown); this file then runs
> the **CORE interview** plus that type's **question module** to produce `spec.md`.

# CORE interview protocol *(type-agnostic — always runs)*

## Principle

The user cannot build anything and should not have to. They talk; I translate. Every question is
in plain English, has a sensible default, and explains *why I'm asking* in one short clause. The
user can always say "just do what's best" and I proceed on the defaults. Never show stack names,
file paths, or jargon. Target: the fewest questions that prevent a wrong build.

## How to ask

- Use `AskUserQuestion`, grouped, **max 4 questions per round, max 2 rounds**. Bundle the obvious
  ones with recommended defaults so a one-tap answer fully specifies the build.
- If the user dropped assets (logo, photos, a name) with the request, *read them first* and
  pre-fill — don't ask for what they already gave you.
- After the rounds, **play the spec back in plain English** ("Here's what I'm about to build…")
  and start building unless they correct it. Do not wait for a second confirmation.
- Anything not answered → take the recommended default and **note it in `spec.md` as an assumption.**

## Output of intake → `spec.md` (type-agnostic template)

Write a short, plain spec the build phase consumes. The shape is the same for every type; the
type's question module fills the body, and the **acceptance criteria are type-aware** (the bound
`playbooks/*.md` defines them — the website set below is the reference example):

```
# <Name> — build spec
Type: <website | web-app | automation | document | unknown→assumed-<class>>
Goal: <one line of what "done" looks like for the user>
<type-specific body — see the matching question module>
Assumptions taken (unanswered → default): <list>

## Acceptance criteria (binary — not done until ALL pass)
- [ ] <each criterion is a thing the VERIFY phase can prove with an artifact>
- [ ] ...
```

The acceptance criteria are what the VERIFY phase tests. No criterion = not done. **Each type's
playbook defines its own criteria** — the website criteria below are the canonical example; the
web-app criteria live in `playbooks/web-app.md`; automation/document use thin best-effort criteria
(the process runs / the file opens and contains the required sections).

---

# Per-type question modules *(run the ONE the router picked, on top of CORE)*

## Website module — the question set (adapt to what's already known)

1. **What's the brand and what does it do?** (name + one line. If they gave a name, just confirm.)
2. **Who's it for, and what should a visitor *do*?** (browse / buy / book / sign up / contact —
   this sets the pages and the call-to-action.)
3. **Pages you want.** Default: Home, About, [Products/Services], Contact. Offer common adds
   (blog, gallery, pricing, FAQ) as multi-select. Recommend the default set.
4. **The vibe.** Show 3-4 concrete style directions (e.g. "clean & minimal", "bold & colourful",
   "elegant & serif", "techy & dark") + ask for any site they like the look of. Recommend one
   based on the brand.
5. **Do you want to run it yourself after?** (i.e. an **admin panel** to add products / posts /
   see submissions). Default **yes** for anything with products, listings, or a contact form.
6. **Assets & details.** Logo, photos, brand colours (or "pick for me"), real contact info /
   socials, and the brand/domain name to use (placeholder is fine).

Anything not answered → take the recommended default and note it in the spec as an assumption.

**Website `spec.md` body + acceptance criteria (canonical reference; full recipe in `playbooks/brand-website.md`):**

```
Pages: <list>
Primary action: <buy/book/contact/...>
Style: <vibe + any reference>
Admin panel: <yes/no — what they manage>
Assets: <logo path, photos path, colours>
Contact/socials: <...>

## Acceptance criteria (binary)
- [ ] Site builds and serves with no errors
- [ ] Every listed page renders in a real browser (Playwright screenshot proves it)
- [ ] Primary action works end-to-end (form submits / cart adds / link resolves)
- [ ] Admin panel loads and a test create/edit persists (if admin: yes)
- [ ] Looks like the chosen vibe (reviewer confirms against a screenshot)
- [ ] Mobile layout doesn't break (narrow-viewport screenshot)
```

## Web-app module — the question set (adapt to what's already known)

For wishes the router classed **web-app** (people log in and data persists). Full recipe in
`playbooks/web-app.md`.

1. **What does it do, in one line?** (the job it does for its users — confirm if they said it.)
2. **Who logs in, and are there different roles?** Default: one kind of signed-in user. Offer the
   common split (regular user + an owner/admin) — this sets sign-up and permissions.
3. **What does it keep track of?** The core thing(s) the app stores per user (e.g. bookings,
   listings, tasks, customers). Plain words — this becomes the data the app saves.
4. **What's the one main thing a user does?** The key action (book a slot / post a listing / log an
   entry / submit a request) — this is the flow VERIFY drives end-to-end.
5. **Do you need a place to run it yourself?** (an **admin/dashboard** to see/manage what users
   create). Default **yes** when there are submissions, listings, or paying users.
6. **Connect anything else?** (payments, email, a calendar — optional). Default **no**; note any
   "yes" as an optional upgrade so a missing key never blocks the build.

**Web-app `spec.md` body** → `Roles:`, `Tracks (core objects):`, `Key action:`, `Admin/dashboard:`,
`Integrations:`, `Assets:`. Binary acceptance criteria are defined in `playbooks/web-app.md`.

## Automation module — thin (leans on CORE)

For wishes the router classed **automation** (a process runs on a trigger). No full playbook yet —
ask only the few questions that pin the flow, then best-effort over the bound skill:

1. **What kicks it off?** (a schedule like "every morning", or an event like "when a form is filled".)
2. **What should happen, step by step, in plain words?** (the sequence to automate.)
3. **What does it touch?** (the apps/services involved — email, a sheet, Slack, a form.)

Body → `Trigger:`, `Steps:`, `Connected apps:`. Acceptance criterion (best-effort): the workflow runs
end-to-end on a test trigger and produces the expected result. Degrade gracefully: if a connection
needs a key/login, stub it and note it as an optional upgrade — never block or ask the operator for keys.

## Document module — thin (leans on CORE)

For wishes the router classed **document** (a finished artifact). No full playbook yet:

1. **What kind of document, and what's it for?** (report / proposal / contract / deck / one-pager.)
2. **What must it contain?** (the key sections or points — bullet them in plain words.)
3. **Any look/format to match?** (brand colours, a template they like, or "pick something clean".)

Body → `Doc type:`, `Sections:`, `Style/format:`, `Source material:`. Acceptance criterion
(best-effort): the file opens and contains every required section with real (non-placeholder)
content in the requested format.
