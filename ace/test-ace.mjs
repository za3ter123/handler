#!/usr/bin/env node
// Smoke test for ACE. Built-in Node only. Runs the real CLI (ace.mjs) as a
// child process against an ISOLATED temp store so it never touches the live
// playbook.jsonl. Run: node test-ace.mjs
//
// Exercises: add -> inject (with/without context) -> vote helpful/harmful ->
// evict -> stats. Prints PASS/FAIL per assertion and exits non-zero on failure.

import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, copyFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SRC = join(__dirname, "ace.mjs");

// Isolated sandbox: copy ace.mjs into a temp dir so its sibling playbook.jsonl
// lives in the sandbox, not next to the real one.
const sandbox = mkdtempSync(join(tmpdir(), "ace-test-"));
const CLI = join(sandbox, "ace.mjs");
copyFileSync(SRC, CLI);

let pass = 0;
let failed = 0;

function ace(...args) {
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
  return { out: r.stdout || "", err: r.stderr || "", code: r.status };
}

function check(name, cond) {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    failed++;
    console.log(`FAIL  ${name}`);
  }
}

try {
  // --- empty store handled gracefully ---
  let r = ace("inject");
  check("empty store: inject does not crash", r.code === 0);
  check("empty store: reports empty", /empty/.test(r.out));

  r = ace("stats");
  check("empty store: stats reports 0 active", /active rules : 0/.test(r.out));

  // --- add three rules with distinct tags ---
  ace(
    "add",
    "--id",
    "alpha-rule",
    "--if",
    "doing alpha",
    "--then",
    "do A",
    "--tags",
    "alpha,verify",
  );
  ace(
    "add",
    "--id",
    "beta-rule",
    "--if",
    "doing beta",
    "--then",
    "do B",
    "--tags",
    "beta,deploy",
  );
  ace(
    "add",
    "--id",
    "gamma-rule",
    "--if",
    "doing gamma",
    "--then",
    "do C",
    "--tags",
    "gamma,verify",
  );

  r = ace("stats");
  check("after 3 adds: 3 active rules", /active rules : 3/.test(r.out));

  // --- inject respects --limit ---
  r = ace("inject", "--limit", "2");
  const ruleLines = r.out.split("\n").filter((l) => l.startsWith("- "));
  check("inject respects --limit (2 lines)", ruleLines.length === 2);

  // --- inject ranks by context relevance ---
  r = ace("inject", "--context", "I am doing beta deploy work");
  const firstLine = r.out.split("\n").find((l) => l.startsWith("- ")) || "";
  check(
    "inject ranks context match first (beta-rule)",
    firstLine.includes("beta-rule"),
  );

  // --- votes change net score ranking ---
  ace("vote", "--id", "alpha-rule", "--helpful", "--note", "worked");
  ace("vote", "--id", "alpha-rule", "--helpful");
  ace("vote", "--id", "alpha-rule", "--helpful");
  r = ace("inject", "--limit", "1"); // no context -> rank by net score
  const top = r.out.split("\n").find((l) => l.startsWith("- ")) || "";
  check(
    "most-helpful rule ranks first without context",
    top.includes("alpha-rule") && top.includes("+3/-0"),
  );

  // --- a rule voted harmful 3x (helpful 0) gets evicted ---
  ace("vote", "--id", "gamma-rule", "--harmful");
  ace("vote", "--id", "gamma-rule", "--harmful");
  ace("vote", "--id", "gamma-rule", "--harmful");
  r = ace("evict");
  check(
    "evict reports gamma-rule (harmful 3, helpful 0)",
    /gamma-rule/.test(r.out) && /net-harmful/.test(r.out),
  );

  // --- evicted rule no longer injected ---
  r = ace("inject", "--limit", "10");
  check("evicted rule not injected", !r.out.includes("gamma-rule"));

  r = ace("stats");
  check("stats reflects 1 evicted", /evicted      : 1/.test(r.out));
  check("stats reflects 2 active after evict", /active rules : 2/.test(r.out));

  // --- a net-positive rule is NOT evicted by the harmful rule ---
  r = ace("evict");
  check("second evict: nothing more to evict", /nothing to evict/.test(r.out));

  // --- editing a rule (re-add) keeps its votes and un-evicts ---
  ace(
    "add",
    "--id",
    "alpha-rule",
    "--if",
    "doing alpha v2",
    "--then",
    "do A2",
    "--tags",
    "alpha",
  );
  r = ace("inject", "--context", "alpha", "--limit", "1");
  const edited = r.out.split("\n").find((l) => l.startsWith("- ")) || "";
  check(
    "re-added rule keeps votes (+3) and shows new text",
    edited.includes("+3/-0") && edited.includes("do A2"),
  );

  // --- bad input is rejected ---
  r = ace("add", "--id", "Bad_ID", "--if", "x", "--then", "y");
  check("rejects non-kebab id (nonzero exit)", r.code !== 0);

  r = ace("vote", "--id", "alpha-rule");
  check("vote without verdict fails", r.code !== 0);
} finally {
  if (existsSync(sandbox)) rmSync(sandbox, { recursive: true, force: true });
}

console.log("");
console.log(`RESULT: ${pass} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
