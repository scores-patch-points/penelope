// penelope/organs/terrain-induction.test.mjs — the two standing-gate checks that came with terrain induction from Zenodotus, and the refusal when its inner pieces are not handed in.
// Needs PENELOPE_KIT (organs/outside.mjs) for the first two: a module that exports entityKindInduction and abstractionRegistry. Without it they are SKIPPED with the need named.
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTerrainInductionIndex, terrainEvidence, terrainInductionCandidates, terrainInductionDiagnostics } from "./terrain-induction.mjs";

const K = await handed("PENELOPE_KIT");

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

test("an earned abstraction is the only released path", () => {
  const { createAbstractionRegistry, admitAbstraction, earnAbstraction, releaseDecision } = K.abstractionRegistry;
  const admitted = admitAbstraction(createAbstractionRegistry(), { op: "SIG", grain: "Pattern", terrain: "Kind", label: "validated", depth: 0, memberRefs: ["a", "b", "c"] });
  const id = Object.values(admitted.abstractions)[0].id;
  const earned = earnAbstraction(admitted, { id, validation: { method: "held_out_consequence", effect: 0.5, pValue: 0.01 } });
  assert.equal(releaseDecision(earned, { id }).released, true);
  assert.equal(releaseDecision(admitted, { id }).released, false);
});

// a plain node:test, not the skipping one: this checks the refusal itself, in a child that is handed nothing
test("with nothing handed in, a call that needs the inner inducer refuses and names it", async () => {
  const code = `import(${JSON.stringify(new URL("./terrain-induction.mjs", import.meta.url).href)}).then((M) => {
    const ev = []; for (let i = 0; i < 24; i += 1) { ev.push(M.terrainEvidence({ id: "a" + i, entityRef: "e" + i, featureKey: "g" + (i % 3), featureValue: true, sequencePosition: i })); ev.push(M.terrainEvidence({ id: "b" + i, entityRef: "e" + i, featureKey: "shared", featureValue: true, sequencePosition: i + 100 })); }
    try { M.terrainInductionCandidates(M.createTerrainInductionIndex(ev, { populationMinPrevalence: 0.02, populationPermutations: 12 })); console.log("NO REFUSAL"); } catch (e) { console.log(e.code + " " + e.need); }
  })`;
  const env = { ...process.env }; delete env.PENELOPE_KIT;
  const out = execFileSync(process.execPath, ["-e", code], { env, cwd: fileURLToPath(new URL(".", import.meta.url)) }).toString().trim();
  assert.equal(out, "NOT_GIVEN entityKindInduction");
});
