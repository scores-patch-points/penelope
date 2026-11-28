// shifts.test.mjs — her three shifts, pure. Each claim with its falsifier.
import test from "node:test";
import assert from "node:assert/strict";
import { SHIFTS, audience, weaving, unweaving, weavingMark, audienceMark, referentLadder } from "./shifts.mjs";
const is = { verdict4: { value: "is" } }, isNot = { verdict4: { value: "is-not" } }, unsaid = { verdict4: { unsaid: true } };
const cand = (stops) => ({ pid: "t1/a=t2/b", stops }), R = { ladder: referentLadder({ ratified: true }) };
test("the shifts are her three operators: EVA, DEF, REC", () => { assert.deepEqual([SHIFTS.audience.operator, SHIFTS.weaving.operator, SHIFTS.unweaving.operator], ["EVA", "DEF", "REC"]); assert.equal(referentLadder().ok, true); });
test("the audience never says same bare, and a key alone commits nothing: the hold names the trials awaited", () => {
  const j = audience(cand({ key: is, agreement: unsaid, token: unsaid })); assert.equal(j.ok, true); assert.equal(j.sameUpTo, "key");
  const d = weaving(j); assert.equal(d.verdict, "held"); assert.deepEqual(d.awaiting.map((a) => a.rung), ["agreement", "token"]);
});
test("committed when no rung says different and the strictest rung (the trial) says same; a hole on a looser rung does not block it; the trial undecided holds", () => {
  assert.equal(weaving(audience(cand({ key: is, agreement: is, token: is }), R)).verdict, "committed");
  assert.equal(weaving(audience(cand({ key: is, agreement: unsaid, token: is }), R)).verdict, "committed");
  const u = weaving(audience(cand({ key: is, agreement: is, token: is }))); assert.equal(u.verdict, "held", "an unratified ladder never commits"); assert.equal(u.passedUnratified, true); assert.ok(u.awaiting.at(-1).why.includes("not ratified"));
  const d = weaving(audience(cand({ key: is, agreement: is, token: unsaid }))); assert.equal(d.verdict, "held"); assert.deepEqual(d.awaiting.map((a) => a.rung), ["token"]);
});
test("a rung that says different refuses, and says where", () => { const d = weaving(audience(cand({ key: is, agreement: isNot, token: unsaid }))); assert.equal(d.verdict, "refused"); assert.equal(d.refusedAt, "agreement"); });
test("a stricter rung saying same after a looser one said different is not an order: held, never committed or refused", () => { const d = weaving(audience(cand({ key: isNot, agreement: is, token: is }))); assert.equal(d.verdict, "held"); });
test("no stops is a refusal of the judge, woven as a hold with its reason", () => { const d = weaving(audience({ pid: "p" })); assert.equal(d.verdict, "held"); assert.ok(d.awaiting[0].why.includes("no_stops")); });
test("the unweaving: a definition the new judgement does not support comes out, with what moved; one it supports stays", () => {
  const j1 = audience(cand({ key: is, agreement: is, token: is }), R), d1 = weaving(j1), m1 = audienceMark(j1, { log: "l", of: ["c1"] });
  const j2 = audience(cand({ key: is, agreement: isNot, token: is }), R), u = unweaving(m1.body, j2, d1);
  assert.equal(u.unweave, true); assert.equal(u.moved, true); assert.ok(u.why.includes("committed") && u.why.includes("agreement same -> different")); assert.equal(u.rec.changed.length, 1);
  const again = unweaving(m1.body, j1, d1); assert.equal(again.unweave, false); assert.equal(again.moved, false);
  assert.equal(unweaving(null, j2, d1).unweave, false);
});
test("the marks carry her byline, the cell of the shift and what they rest on", () => { const j = audience(cand({ key: is, agreement: is, token: is })), w = weavingMark(weaving(j), { log: "l", of: ["j1"] }); assert.equal(w.cell, "DEF·Figure"); assert.equal(w.addr, "same:t1/a=t2/b"); assert.deepEqual(w.of, ["j1"]); assert.equal(audienceMark(j, { log: "l", of: ["c"] }).cell, "EVA·Figure"); });
