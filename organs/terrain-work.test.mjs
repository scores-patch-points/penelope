// penelope/organs/terrain-work.test.mjs — induction's work product is a log, not a return value. Needs PHAROS_LIB and PENELOPE_KIT (organs/outside.mjs); skipped with the need named without them.
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { recordEvidence, evidenceIn, induce, candidatesIn } from "./terrain-work.mjs";

const P = await handed("PHAROS_LIB");
await handed("PENELOPE_KIT");

const log = () => P.open("penelope", { dir: fs.mkdtempSync(path.join(os.tmpdir(), "terrain-work-")), writer: "penelope.test" });
// twenty-four entities in three groups, with one feature all of them share: enough for a basin to form
const items = () => Array.from({ length: 24 }, (_, i) => [{ entityRef: `e${i}`, featureKey: `g${i % 3}`, sequencePosition: i }, { entityRef: `e${i}`, featureKey: "shared", sequencePosition: i + 100 }]).flat();
const OPTIONS = { populationMinPrevalence: 0.02, populationPermutations: 12 };

test("induction writes a run and its candidates to the log, and they are read back from it", () => {
  const h = log();
  recordEvidence(h, items());
  const written = induce(h, OPTIONS);
  assert.equal(written[0].kind, "terrain_run");
  const inLog = candidatesIn(h);
  assert.ok(inLog.length >= 3, "three groups should each make a candidate");
  assert.deepEqual(inLog.map((e) => e.id).sort(), written.filter((e) => e.kind === "terrain_candidate").map((e) => e.id).sort());
  for (const c of inLog) {
    assert.equal(c.cell, "SIG·Pattern");
    assert.equal(c.body.released, false);
    assert.equal(c.body.standing, "structural_kind_hypothesis");
    assert.deepEqual(c.body.type, { in: "Entity", out: "Kind" });
  }
});

test("every candidate cites its run and evidence entries that are in the log", () => {
  const h = log();
  recordEvidence(h, items());
  induce(h, OPTIONS);
  const ids = new Set(P.entries(h).map((e) => e.id)), evidenceIds = new Set(evidenceIn(h).map((e) => e.id));
  for (const c of candidatesIn(h)) {
    assert.ok(c.of.length >= 2);
    assert.ok(c.of.every((id) => ids.has(id)), "a cited entry is missing from the log");
    const runs = c.of.filter((id) => P.entries(h).find((e) => e.id === id)?.kind === "terrain_run");
    assert.equal(runs.length, 1, "exactly one run is cited"); // pharos keeps `of` as a set, so its order is not the order written
    assert.ok(c.of.filter((id) => id !== runs[0]).every((id) => evidenceIds.has(id)), "everything else cited is evidence");
  }
});

test("running again on the same evidence adds nothing new", () => {
  const h = log();
  recordEvidence(h, items());
  induce(h, OPTIONS);
  const before = P.entries(h).length;
  induce(h, OPTIONS);
  assert.equal(P.entries(h).length, before);
});

test("a log with no evidence yields a run that says so and no candidates", () => {
  const h = log();
  const written = induce(h, OPTIONS);
  assert.equal(written.length, 1);
  assert.equal(written[0].body.candidates, 0);
  assert.deepEqual(candidatesIn(h), []);
});

test("evidence with no sequencePosition is refused, since induction would find nothing and say nothing", () => {
  const h = log();
  assert.throws(() => recordEvidence(h, [{ entityRef: "e0", featureKey: "g0" }]), /needs a sequencePosition/);
  assert.deepEqual(evidenceIn(h), []);
});
