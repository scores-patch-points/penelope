// penelope/organs/terrain-work.mjs — terrain induction's WORK PRODUCT. What induction generates is written to the pharos log of the instance that ran it, and is read
// back from there. Nothing here hands an induced object to a caller. The log library is handed in (organs/outside.mjs, PHAROS_LIB); so is the inner inducer (PENELOPE_KIT).
//
//   terrain_evidence  SIG·Figure   one witnessed feature of one unit; cites (`of`) the entry it was read from
//   terrain_run       EVA·Pattern  one run of induction against its null: the options, what it saw, what it found; cites nothing it did not read
//   terrain_candidate SIG·Pattern  one induced category, a HYPOTHESIS: its members, what they share, its cohesion against the null; cites the run and the evidence under it
//
// A candidate is never released here. Induction's own standing is "structural_kind_hypothesis" (terrain-induction.mjs); only a held-out consequence earns one (a later entry).
import crypto from "node:crypto";
import { pharos as P } from "./outside.mjs";
import { terrainEvidence, createTerrainInductionIndex, terrainInductionCandidates, terrainInductionDiagnostics } from "./terrain-induction.mjs";

export const KINDS = Object.freeze({ terrain_evidence: "SIG·Figure", terrain_run: "EVA·Pattern", terrain_candidate: "SIG·Pattern" });
const hash = (value) => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 16);

function declare(h) {
  for (const [kind, cell] of Object.entries(KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
}

/** write evidence: [{ entityRef, featureKey, featureValue?, sequencePosition?, of: [entry ids it was read from] }]. Returns the entries written */
export function recordEvidence(h, items) {
  declare(h);
  return items.map((it) => {
    if (!it.entityRef || !it.featureKey) throw new TypeError("evidence needs entityRef and featureKey");
    // induction (kept as it was in Zenodotus) returns NO candidates, and no error, for evidence with no position: 24 units, 3 candidates with one and 0 without. A refusal that says so, not an empty answer.
    if (!Number.isFinite(it.sequencePosition)) throw new TypeError(`evidence for ${it.entityRef}/${it.featureKey} needs a sequencePosition: induction finds nothing, silently, without one`);
    return P.weave(h, { cell: KINDS.terrain_evidence, kind: "terrain_evidence", addr: `evidence:${it.entityRef}/${it.featureKey}`, of: it.of ?? [],
      body: { entityRef: it.entityRef, featureKey: it.featureKey, featureValue: it.featureValue ?? true, sequencePosition: it.sequencePosition } });
  });
}

/** the evidence the log holds now: the latest entry at each address */
export function evidenceIn(h) {
  const latest = new Map();
  for (const e of P.entries(h)) if (e.kind === "terrain_evidence") latest.set(e.addr, e);
  return [...latest.values()];
}

/** read the evidence off the log, run induction, write the run and each candidate. Returns the entries written (log entries, not induction's own objects) */
export function induce(h, options = {}) {
  declare(h);
  const evidence = evidenceIn(h);
  const index = createTerrainInductionIndex(evidence.map((e) => terrainEvidence({ id: e.id, entityRef: e.body.entityRef, featureKey: e.body.featureKey, featureValue: e.body.featureValue,
    sequencePosition: e.body.sequencePosition, witness: e.id })), options);
  const found = terrainInductionCandidates(index), diag = terrainInductionDiagnostics(index);
  const entities = new Set(evidence.map((e) => e.body.entityRef)).size;
  const runId = hash({ evidence: evidence.map((e) => e.id).sort(), options });
  const run = P.weave(h, { cell: KINDS.terrain_run, kind: "terrain_run", addr: `terrain_run:${runId}`, of: [],
    body: { options, evidence: evidence.length, entities, candidates: found.length, withheld: { noHoldout: diag.withheldNoHoldout, noConsequence: diag.withheldNoConsequence }, earned: diag.earnedKinds } });
  const written = [run];
  for (const c of found) {
    const part = (p) => ({ signature: p.signature, prevalence: p.prevalence, populationPrevalence: p.populationPrevalence, distinctiveness: p.distinctiveness });
    const shares = c.standardParameters.map(part), distinguishes = c.distinguishingParameters.map(part);
    written.push(P.weave(h, { cell: KINDS.terrain_candidate, kind: "terrain_candidate", addr: `terrain_candidate:${c.kindKey}`, of: [run.id, ...new Set(c.evidenceRefs)],
      body: { kindKey: c.kindKey, standing: c.standing, mechanism: c.mechanism, released: false, members: c.memberRefs, shares, distinguishes, cohesion: c.cohesion, cohesionThreshold: c.cohesionThreshold, cohesionNull: c.cohesionNull,
        type: { in: "Entity", out: "Kind" } } }));
  }
  return written;
}

/** the candidates the log holds now: the latest entry at each address */
export function candidatesIn(h) {
  const latest = new Map();
  for (const e of P.entries(h)) if (e.kind === "terrain_candidate") latest.set(e.addr, e);
  return [...latest.values()];
}
