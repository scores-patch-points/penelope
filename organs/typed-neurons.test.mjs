// penelope/organs/typed-neurons.test.mjs — a typed neuron is read off the log, fires on what defines it, and refuses what it is not typed for.
// Needs PHAROS_LIB and PENELOPE_KIT (organs/outside.mjs); skipped with the need named without them.
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { recordEvidence, induce } from "./terrain-work.mjs";
import { neuronsIn, unitsIn, fires, wire, signatureOf, TypeMismatch } from "./typed-neurons.mjs";
import { planted, A } from "./terrain-planted.mjs";

const P = await handed("PHAROS_LIB");
await handed("PENELOPE_KIT");

const world = () => {
  const h = P.open("penelope", { dir: fs.mkdtempSync(path.join(os.tmpdir(), "neurons-")), writer: "penelope.test" });
  recordEvidence(h, planted().rows.flatMap((r) => Object.entries(r.features).map(([featureKey, featureValue]) => ({ entityRef: r.entity, featureKey, featureValue, sequencePosition: r.at, witness: r.witness }))));
  induce(h, A);
  return h;
};

test("neurons are read off the log, typed Entity to Kind, for someone, and none is released", () => {
  const ns = neuronsIn(world());
  assert.ok(ns.length >= 2);
  for (const n of ns) { assert.deepEqual(n.type, { in: "Entity", out: "Kind" }); assert.equal(n.released, false); assert.equal(n.forWhom.errand, A.errand); assert.ok(n.defines.length > 0); }
});

test("a neuron fires on exactly the units its kind counts: the ones that carry its signature", () => {
  const h = world(), units = unitsIn(h);
  for (const n of neuronsIn(h)) assert.equal(units.filter((u) => fires(n, u).fires).length, n.matching, `${n.kindKey}`);
});

test("a neuron fires on what carries what defines it, and says what a unit missed", () => {
  const n = neuronsIn(world()).find((x) => x.defines.length > 1);
  assert.ok(n, "a kind with more than one defining feature");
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
