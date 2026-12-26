// penelope/organs/terrain-induction.test.mjs — the standing gate that came with terrain induction from Zenodotus, and that nothing need be handed in. (That an earned abstraction is the only
// released path is asked of the library's own registry, in Zenodotus native/tests/standing-gate.test.js.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { createTerrainInductionIndex, terrainEvidence, terrainInductionCandidates, terrainInductionDiagnostics } from "./terrain-induction.mjs";

// a small population: nine entities, three groups of three, one feature shared by all, so a basin forms (as the Zenodotus gate had it)
const population = () => {
  const entries = [];
  for (let i = 0; i < 9; i += 1) {
    const entityRef = `entity:${i}`;
    entries.push(terrainEvidence({ id: `ev:${i}:1`, entityRef, featureKey: `group:${i % 3}`, featureValue: true, sequencePosition: i }));
    entries.push(terrainEvidence({ id: `ev:${i}:2`, entityRef, featureKey: "shared", featureValue: true, sequencePosition: i + 100 }));
  }
  return createTerrainInductionIndex(entries, { populationMinPrevalence: 0.02, populationPermutations: 12 });
};

test("every population candidate is withheld, standing candidate", () => {
  const diag = terrainInductionDiagnostics(population());
  assert.equal(diag.populationKindCandidates.length > 0, true);
  for (const c of diag.populationKindCandidates) {
    assert.equal(c.released, false);
    assert.equal(c.standing, "candidate");
    assert.match(c.releaseWhy, /WITHHELD|candidate|coherence/i);
  }
});

// what the old arrangement gave (the inducer handed in from Zenodotus native/kernel at b4053e88) for the population above
const RECORDED = [{"kindKey":"kind:basin:1ibvh4a","members":["entity:0","entity:3","entity:6"],"cohesion":1,"binding":0.6570986599277262,"threshold":0.3358504261852819,"p":0.15384615384615385},
  {"kindKey":"kind:basin:1tl6m4r","members":["entity:1","entity:4","entity:7"],"cohesion":1,"binding":0.6570986599277262,"threshold":0.3358504261852819,"p":0.15384615384615385},
  {"kindKey":"kind:basin:1iudckc","members":["entity:2","entity:5","entity:8"],"cohesion":1,"binding":0.6570986599277262,"threshold":0.3358504261852819,"p":0.15384615384615385}];

test("the same population gives the same kinds as before the inducer came here", () => {
  const c = terrainInductionCandidates(population());
  assert.deepEqual(c.map((x) => ({ kindKey: x.kindKey, members: x.memberRefs, cohesion: x.cohesion, binding: x.field.bindingEnergy, threshold: x.cohesionNull.threshold, p: x.cohesionNull.pValue })), RECORDED);
});
