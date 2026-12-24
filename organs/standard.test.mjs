// standard.test.mjs — DEF, EVA, REC over a real pharos log. The answers are given by hand: no reader and no reasoner here.
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { judgeAgainst, holdStandard, standing, versions, judge, overrule, revise } from "./standard.mjs";
const P = await handed("PHAROS_LIB");

const log = () => P.open("standards", { dir: mkdtempSync(join(tmpdir(), "std-")), writer: "penelope" });
// "the physician resigned" for "the doctor resigned": who acted and what happened meet; what follows about surgery does not
const source = { who: ["e1"], happened: ["resign"], follows: ["holds-medical-licence", "may-hold-a-doctorate"] };
const rendering = { who: ["e1"], happened: ["resign"], follows: ["holds-medical-licence"] };

test("an answer lost or added in a counted question is not same; uncounted differences decide nothing", () => {
  const v = judgeAgainst(["who", "follows"], source, rendering);
  assert.equal(v.verdict, "not same");
  assert.deepEqual(v.lost, [{ question: "follows", answer: "may-hold-a-doctorate" }]);
  const w = judgeAgainst(["who", "happened"], source, rendering);
  assert.equal(w.verdict, "same");
  assert.equal(w.uncounted.length, 1);
  assert.equal(judgeAgainst(["who"], rendering, source).verdict, "same");
  assert.equal(judgeAgainst(["follows"], rendering, source).added.length, 1);
});

test("an unanswered counted question is cannot tell, never agreement; an empty answer is an answer", () => {
  assert.equal(judgeAgainst(["when"], source, rendering).verdict, "cannot tell");
  assert.equal(judgeAgainst(["when"], { when: null }, { when: [] }).verdict, "cannot tell");
  assert.equal(judgeAgainst(["when"], { when: [] }, { when: [] }).verdict, "same");
  assert.equal(judgeAgainst([], source, source).verdict, "cannot tell");
});

test("DEF needs a giver, someone it is for and something that could fail; a held one is not overwritten", () => {
  const h = log(), d = { id: "swap", for: "ana", giver: "owner", questions: ["who"] };
  assert.equal(holdStandard(P, h, { ...d, giver: "" }).gap.gap, "no_giver");
  assert.equal(holdStandard(P, h, { ...d, for: null }).gap.gap, "no_for");
  assert.equal(holdStandard(P, h, { ...d, questions: [] }).gap.gap, "no_questions");
  assert.equal(holdStandard(P, h, d).version, 1);
  assert.equal(holdStandard(P, h, { ...d, questions: ["happened"] }).gap.gap, "already_held");
});

test("EVA judges, strain says it judged wrong, REC rewrites the standard and keeps the old one", () => {
  const h = log();
  holdStandard(P, h, { id: "swap", for: "ana", giver: "owner", questions: ["who", "happened"] });
  const c = { id: "swap", caseId: "c1", maker: "model", judge: "penelope", source, rendering };
  assert.equal(judge(P, h, { ...c, maker: "penelope" }).gap.gap, "self_certified");
  const v = judge(P, h, c);
  assert.equal(v.verdict, "same");

  assert.equal(revise(P, h, { id: "swap", giver: "owner", add: ["follows"], because: [], why: "x" }).gap.gap, "no_strain");
  assert.equal(overrule(P, h, { verdict: v.entry, by: "model", says: "not same", why: "x" }).gap.gap, "not_theirs");
  assert.equal(overrule(P, h, { verdict: v.entry, by: "ana", says: "same", why: "x" }).gap.gap, "not_wrong");
  const s = overrule(P, h, { verdict: v.entry, by: "ana", says: "not same", why: "the doctorate no longer follows" });
  const rec = { id: "swap", giver: "owner", add: ["follows"], because: [s.entry], why: "what follows counts for ana" };
  assert.equal(revise(P, h, { ...rec, giver: "model" }).gap.gap, "not_the_giver");

  const before = P.entries(h).length, r = revise(P, h, rec);
  assert.equal(r.standard.version, 2);
  assert.deepEqual(r.rejudged, [{ case: "c1", was: "same", now: "not same", wanted: "not same" }]);
  assert.equal(standing(P, h, "swap").version, 2);
  assert.deepEqual(versions(P, h, "swap").map((x) => x.questions), [["happened", "who"], ["follows", "happened", "who"]]);
  assert.ok(P.entries(h).length > before);
  assert.ok(P.entries(h).some((e) => e.id === v.entry && e.body.verdict === "same"), "the earlier verdict stays as it was said");
  assert.equal(revise(P, h, { ...rec, add: ["when"] }).gap.gap, "stale_strain");
});

test("a case nobody answered under the new question comes out cannot tell, and the revision says so", () => {
  const h = log();
  holdStandard(P, h, { id: "swap", for: "ana", giver: "owner", questions: ["who"] });
  const v = judge(P, h, { id: "swap", caseId: "c1", maker: "model", judge: "penelope", source, rendering });
  const s = overrule(P, h, { verdict: v.entry, by: "owner", says: "not same", why: "when matters" });
  const r = revise(P, h, { id: "swap", giver: "owner", add: ["when"], because: [s.entry], why: "when counts" });
  assert.deepEqual(r.rejudged, [{ case: "c1", was: "same", now: "cannot tell", wanted: "not same" }]);
});
