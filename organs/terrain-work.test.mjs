// penelope/organs/terrain-work.test.mjs — induction's work product is a log, not a return value, and every kind in it is for someone.
// Needs PHAROS_LIB and PENELOPE_KIT (organs/outside.mjs); skipped with the need named without them.
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { recordEvidence, evidenceIn, rowsIn, induce, candidatesIn, matchesSignatures } from "./terrain-work.mjs";
import { planted, SORTS, A, B } from "./terrain-planted.mjs";

const P = await handed("PHAROS_LIB");
await handed("PENELOPE_KIT");

const log = () => P.open("penelope", { dir: fs.mkdtempSync(path.join(os.tmpdir(), "terrain-work-")), writer: "penelope.test" });
/** the planted buttons as a log would hold them: one source entry per press, one evidence entry per feature citing it */
function world() {
  const h = log(), { rows } = planted();
  P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:press", body: { name: "press", cell: "INS·Figure" } });
  const items = rows.flatMap((r) => {
    const press = P.weave(h, { cell: "INS·Figure", kind: "press", addr: `press:${r.entity}`, body: { entity: r.entity } });
    return Object.entries(r.features).map(([featureKey, featureValue]) => ({ entityRef: r.entity, featureKey, featureValue, sequencePosition: r.at, witness: r.witness, of: [press.id] }));
  });
  recordEvidence(h, items);
  return h;
}
test("induction writes its kinds to the log, each for someone, and they are read back from it", () => {
  const h = world(), written = induce(h, A), inLog = candidatesIn(h);
  assert.ok(written.length >= 2);
  assert.deepEqual(inLog.map((e) => e.id).sort(), written.map((e) => e.id).sort());
  for (const c of inLog) {
    assert.equal(c.cell, "SIG·Pattern");
    assert.equal(c.body.released, false); assert.equal(c.body.admissible, false); assert.equal(c.body.standing, "structural_kind_hypothesis");
    assert.equal(c.body.forWhom.errand, A.errand); assert.equal(c.basis.forWhom.who, A.who);
    assert.deepEqual(c.body.type, { in: "Entity", out: "Kind" });
    assert.ok(c.body.matching >= c.body.membersListed, "a kind is counted by its signature, not by the capped sample the module lists");
  }
});

test("every kind cites evidence that is in the log, and that evidence cites the press it was read from", () => {
  const h = world(); induce(h, A);
  const all = new Map(P.entries(h).map((e) => [e.id, e])), evidenceIds = new Set(evidenceIn(h).map((e) => e.id));
  for (const c of candidatesIn(h)) {
    assert.ok(c.of.length > 0 && c.of.every((id) => evidenceIds.has(id)), "a kind cites evidence, and nothing else");
    for (const id of c.of) assert.ok(all.get(id).of.every((src) => all.get(src)?.kind === "press"), "evidence cites a press");
  }
});

const kindsOf = (h, forWhom, features) => candidatesIn(h).filter((c) => c.body.forWhom.errand === forWhom.errand && matchesSignatures(c.body.signatures, features)).map((c) => c.body.kindKey);

test("the same buttons sort differently for another errand: apart for A, together for B", () => {
  const h = world(); induce(h, A); induce(h, B);
  const fin = SORTS.finish, dis = SORTS.dismiss, open = SORTS.open;
  assert.equal(kindsOf(h, A, fin).length, 1, "for A a finisher belongs to one kind");
  assert.notDeepEqual(kindsOf(h, A, fin), kindsOf(h, A, dis), "for A the finisher and the dismisser are different kinds");
  assert.deepEqual(kindsOf(h, B, fin), kindsOf(h, B, dis), "for B they are one kind: both close the form");
  assert.notDeepEqual(kindsOf(h, B, fin), kindsOf(h, B, open), "for B the openers are another");
});

test("running again on the same evidence adds nothing new", () => {
  const h = world(); induce(h, A);
  const before = P.entries(h).length;
  induce(h, A);
  assert.equal(P.entries(h).length, before);
});

test("it refuses what it is not given: a for-whom, a position, one position per unit", () => {
  const h = world();
  assert.throws(() => induce(h, null), /a kind is for someone/);
  assert.throws(() => induce(h, { who: "x", errand: "y", relevant: [] }), /a kind is for someone/);
  assert.throws(() => recordEvidence(log(), [{ entityRef: "e0", featureKey: "g0" }]), /needs a sequencePosition/);
  const g = log();
  recordEvidence(g, [{ entityRef: "u", featureKey: "a", featureValue: "1", sequencePosition: 1 }, { entityRef: "u", featureKey: "b", featureValue: "1", sequencePosition: 2 }]);
  assert.throws(() => rowsIn(g, { who: "x", errand: "y", relevant: ["a", "b"] }), /one position/);
});

test("a log with no evidence yields no kinds, and says nothing it does not know", () => {
  const h = log();
  assert.deepEqual(induce(h, A), []);
  assert.deepEqual(candidatesIn(h), []);
});
