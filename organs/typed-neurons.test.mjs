// penelope/organs/typed-neurons.test.mjs — a typed neuron is read off the log, fires on what defines it, and refuses what it is not typed for.
// Needs PHAROS_LIB and PENELOPE_KIT (organs/outside.mjs); skipped with the need named without them.
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { recordEvidence, induce } from "./terrain-work.mjs";
import { neuronsIn, unitsIn, fires, wire, signatureOf, TypeMismatch } from "./typed-neurons.mjs";

const P = await handed("PHAROS_LIB");
await handed("PENELOPE_KIT");

const world = () => {
  const h = P.open("penelope", { dir: fs.mkdtempSync(path.join(os.tmpdir(), "neurons-")), writer: "penelope.test" });
  recordEvidence(h, Array.from({ length: 24 }, (_, i) => [{ entityRef: `e${i}`, featureKey: `g${i % 3}`, sequencePosition: i }, { entityRef: `e${i}`, featureKey: "shared", sequencePosition: i + 100 }]).flat());
  induce(h, { populationMinPrevalence: 0.02, populationPermutations: 12 });
  return h;
};

test("neurons are read off the log, typed Entity to Kind, and none is released", () => {
  const ns = neuronsIn(world());
  assert.ok(ns.length >= 3);
  for (const n of ns) { assert.deepEqual(n.type, { in: "Entity", out: "Kind" }); assert.equal(n.released, false); assert.ok(n.defines.length > 0); }
});

test("every member of a neuron fires it", () => {
  const h = world(), units = new Map(unitsIn(h).map((u) => [u.entityRef, u]));
  for (const n of neuronsIn(h)) for (const m of n.members) assert.equal(fires(n, units.get(m)).fires, true, `${m} is a member of ${n.kindKey} and must fire it`);
});

test("a neuron fires on what carries what defines it, and says what a unit missed", () => {
  const [n] = neuronsIn(world());
  const has = { entityRef: "x", terrain: "Entity", signatures: n.defines }, lacks = { entityRef: "y", terrain: "Entity", signatures: [n.defines[0]] };
  assert.equal(fires(n, has).fires, true);
  const r = fires(n, lacks);
  assert.equal(r.fires, false);
  assert.deepEqual(r.missed, n.defines.slice(1));
});

test("a unit of another terrain is refused, and a neuron cannot feed one of its own type", () => {
  const [a, b] = neuronsIn(world());
  assert.throws(() => fires(a, { entityRef: "k", terrain: "Kind", signatures: a.defines }), (e) => e instanceof TypeMismatch && e.want === "Entity" && e.got === "Kind");
  assert.throws(() => wire(a, b), (e) => e instanceof TypeMismatch);
});

test("a neuron that defines nothing never fires", () => {
  assert.equal(fires({ type: { in: "Entity", out: "Kind" }, defines: [] }, { entityRef: "z", terrain: "Entity", signatures: ["anything=true"] }).fires, false);
});

test("a signature is the key and the value as JSON", () => {
  assert.equal(signatureOf("upos", "PROPN"), 'upos="PROPN"');
  assert.equal(signatureOf("shared"), "shared=true");
});
