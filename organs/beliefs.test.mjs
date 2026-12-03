// Penelope's side only: janus's clause and inference entries are made by hand here (as janus would write them), so these tests say nothing about reading or proving.
// Needs the pharos and Zenodotus siblings.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openPenelope, consider, belief, answer, who, judge, weigh, standingOf, PENELOPE } from "./beliefs.mjs";
const P = await import("../../pharos/lib/pharos.mjs");
const W = await import("../../pharos/lib/writers.mjs");

const KEY = "claim-A";
function world() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "beliefs-"));
  const janus = P.open("beliefs", { dir, writer: "janus" });
  for (const [kind, cell] of [["clause", "SEG·Figure"], ["inference", "SYN·Figure"]]) P.weave(janus, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  const pen = openPenelope(dir);
  let n = 0;
  const tell = (source, polarity, key = KEY, asserted = true) => {
    P.weave(janus, { cell: "SEG·Figure", kind: "clause", addr: `clause:${n}`, body: { source, polarity, key, asserted, observation: `obs:${n++}`, language: "eng", meaning: {} } });
    return consider(pen);
  };
  const infer = (key, polarity, premises) => P.weave(janus, { cell: "SYN·Figure", kind: "inference", addr: `inference:${polarity}|${key}`, body: { key, polarity, supports: [{ premises }] } });
  return { dir, pen, tell, infer };
}
const write = () => "S.";
const moved = (wrote) => wrote.find((e) => e.kind === "belief_test").body.movedBits;

test("one source is never enough, and saying it again changes nothing", () => {
  const { pen, tell } = world();
  tell("minutes", "affirm");
  assert.equal(belief(pen, KEY).state, "waiting");
  assert.equal(answer(pen, KEY, { write }).text, "Not held yet; minutes told me: S.");
  assert.equal(moved(tell("minutes", "affirm")), 0);
  assert.equal(belief(pen, KEY).state, "waiting");
});

test("held, contested, held again: every state is kept and an earlier cursor still answers", () => {
  const { pen, tell } = world();
  tell("minutes", "affirm");
  const second = tell("reporter", "affirm");
  assert.equal(belief(pen, KEY).state, "held");
  const cursor = P.entries(pen).length, agree = moved(second);
  const deny = tell("clerk", "deny");
  assert.equal(belief(pen, KEY).state, "contested");
  assert.ok(moved(deny) > agree, "a denial moves more than the second agreeing source did");
  assert.equal(who(pen, KEY)[PENELOPE], "conceded");
  assert.equal(belief(pen, KEY, { upTo: cursor }).state, "held");
  tell("clerk", "affirm");
  assert.deepEqual(belief(pen, KEY).history, ["waiting", "held", "contested", "held"]);
});

test("two denials refuse it; one affirmation and one denial are contested", () => {
  const a = world(); a.tell("auditor", "deny"); a.tell("bank", "deny");
  assert.equal(belief(a.pen, KEY).state, "refused");
  const b = world(); b.tell("auditor", "affirm"); b.tell("bank", "deny");
  assert.equal(belief(b.pen, KEY).state, "contested");
});

test("claims stay apart, an unread saying is testimony for nothing, and nothing is written twice", () => {
  const { pen, tell } = world();
  tell("minutes", "affirm"); tell("reporter", "affirm", "claim-B");
  assert.equal(belief(pen, KEY).state, "waiting");
  assert.equal(belief(pen, "claim-B").state, "waiting");
  assert.equal(tell("neighbour", "affirm", "claim-C", false).length, 0, "a clause nobody asserted is testimony for nothing");
  assert.equal(consider(pen).length, 0);
  assert.throws(() => belief(pen, undefined), /claim key/);
});

test("a new handle reads the same states, and each writer stays in its own cells", () => {
  const { dir, pen, tell } = world();
  tell("minutes", "affirm"); tell("reporter", "affirm");
  const again = openPenelope(dir);
  assert.deepEqual(belief(again, KEY).history, belief(pen, KEY).history);
  const au = W.audit(P.entries(again), { policy: { khora: ["Existence"], janus: ["Structure"], penelope: ["Interpretation"] } });
  assert.deepEqual([au.ok, au.violations.length, au.gaps.length], [true, 0, 0]);
});

test("an inference is never held: it stands on its premises, falls with them, and shows who told against it", () => {
  const { pen, tell, infer } = world();
  tell("a", "affirm", "rule"); tell("b", "affirm", "case");
  infer("so", "affirm", [{ key: "rule", polarity: "affirm" }, { key: "case", polarity: "affirm" }]);
  weigh(pen);
  assert.equal(standingOf(pen, "so", "affirm").standing, "rests_on_waiting");
  tell("c", "affirm", "rule"); tell("d", "affirm", "case"); weigh(pen);
  assert.equal(standingOf(pen, "so", "affirm").standing, "follows_from_held");
  assert.equal(belief(pen, "so").state, "unheard", "a conclusion is nobody's testimony");
  tell("e", "deny", "so"); weigh(pen);
  assert.deepEqual(standingOf(pen, "so", "affirm").toldAgainst, ["e"]);
  tell("f", "deny", "case"); weigh(pen);
  assert.deepEqual(standingOf(pen, "so", "affirm").history, ["rests_on_waiting", "follows_from_held", "follows_from_held", "undermined"]);
  assert.equal(weigh(pen).length, 0);
});

test("the test alone: a verdict survives only if no single source decides it", () => {
  const t = (source, polarity) => ({ source, polarity });
  assert.equal(judge([]).state, "unheard");
  assert.equal(judge([t("a", "affirm")]).state, "waiting");
  assert.equal(judge([t("a", "affirm"), t("b", "affirm")]).state, "held");
  assert.equal(judge([t("a", "affirm"), t("b", "affirm"), t("c", "affirm"), t("d", "deny")]).state, "contested");
});
