# /handler — North Star (the real why)

> This is the purpose `/handler` must not drift from.

## What /handler is for

`/handler` is not a developer helper. It is the layer that turns a **generic Claude (or any AI)** into a **top-1% operator** — one that thinks and works like the giants of the AI game (Karpathy, Boris Cherny, Gary Tan, et al.) — and wraps that capability so a **person who cannot build anything** can use it by just *talking*.

The user does **nothing technical**. They state a wish in plain language and hand over raw material. `/handler` does the rest: asks the right questions, picks the stack, builds, tests in a real browser, fixes what's broken, iterates, and hands back a finished, working product.

**Canonical example:** "Make a website for my brand." User gives some pictures and a name. `/handler` interviews them in plain English, scaffolds the site, builds the admin panel, generates content, verifies it renders and works, and returns a previewable link — with zero technical input from the user.

This is the engine behind the Agent-IDE vision ([[ide-thingy-vision]], [[agent-ide-project]]): the god-tier brain, packaged for people who don't know what a brain is.

## What's already true (the engine — ~80%)

The "think like the giants" doctrine is encoded in `policy.json` and proven: Opus 4.8 @ `xhigh` effort (`max` reserved for the AMPLIFY frontier arm), parallel-cap-5 supervision, plan-first + adversarial grill, writer≠reviewer, deterministic-tests-before-LLM-judge, `--chrome` browser verify, fail-stop-at-3, decide-and-log autonomy. The 6-phase supervisor loop (PLAN→DISPATCH→SUPERVISE→VERIFY→DECIDE→SHIP) works. See `DESIGN.md` and `SUPERVISOR.md`.

## The gap to the North Star (the missing ~20%)

`/handler` today assumes the user hands it a *blueprint*. A normal person has a *wish*, not a blueprint. Four pieces close it:

1. **Non-technical intake** — plain-language interview (soft `grill`) that turns a vague wish + assets into a spec + acceptance criteria, no jargon.
2. **Request→stack router** — detect website / app / automation / doc and auto-bind the right builder (e.g. `astro-builder` for sites).
3. **Done = it actually works** — non-technical definition-of-done: renders in a real browser, admin panel functions, previewable link; Playwright-verified, looped until true.
4. **Human-language handback** — report the result in plain English (link + what was done), never a PR diff.

## Honest horizon

With `astro-builder` + browser-verify + the worker/reviewer loop, "vague request → working brand website/directory/simple app" is reachable now. "Anything for anyone" is the direction to compound toward, not a single switch. Every new technique you feed it is fuel to widen what `/handler` can do hands-off.
