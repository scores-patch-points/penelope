// penelope/organs/terrain-work.mjs — terrain induction's WORK PRODUCT. What induction generates is written to the pharos log of the instance that ran it, and is read back
// from there; nothing here hands an induced object to a caller. The log library is handed in (organs/outside.mjs, PHAROS_LIB), and so is the inner inducer (PENELOPE_KIT).
//
//   terrain_evidence   SIG·Figure   one witnessed feature of one unit, at one position; cites (`of`) the entry it was read from (a being, a button press, a document...)
//   terrain_candidate  SIG·Pattern  one induced kind, FOR SOMEONE (forWhom in its body and basis): its signature, how many units match it, its cohesion against the module's null;
//                                   cites the evidence of every unit that matches it. A hypothesis: never released here
//   (organs/judge.mjs adds terrain-judgement, DEF·Pattern, and its terrain-null, EVA·Pattern)
//
// A kind is for someone only through which evidence is handed in (organs/for-whom.mjs): no induction without { who, errand, relevant }, and no unit without a position.
import { pharos as P } from "./outside.mjs";
import { induceFor } from "./for-whom.mjs";

export const KINDS = Object.freeze({ terrain_evidence: "SIG·Figure", terrain_candidate: "SIG·Pattern" });
const gap = (what) => new TypeError(`typed gap: ${what}`);

/** the signature induction gives a feature: key=value, the value as JSON, an absent value meaning true */
export const signatureOf = (featureKey, featureValue) => `${featureKey}=${featureValue === undefined ? "true" : JSON.stringify(featureValue)}`;
/** does a unit's feature vector carry every signature? A kind is its signature, so this is how its units are counted (the module lists only a capped sample of them) */
export const matchesSignatures = (signatures, features) => signatures.every((sig) => { const at = sig.indexOf("="); return JSON.stringify(features[sig.slice(0, at)] ?? null) === sig.slice(at + 1); });

function declare(h) {
  for (const [kind, cell] of Object.entries(KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
}

/** write evidence: [{ entityRef, featureKey, featureValue?, sequencePosition, witness?, of: [entry ids it was read from] }]. Returns the entries written */
export function recordEvidence(h, items) {
  declare(h);
  return items.map((it) => {
    if (!it.entityRef || !it.featureKey) throw new TypeError("evidence needs entityRef and featureKey");
    // induction (kept as it was in Zenodotus) returns NO kinds, and no error, for evidence with no position: 24 units, 3 kinds with one and 0 without. A refusal that says so, not an empty answer.
    if (!Number.isFinite(it.sequencePosition)) throw gap(`evidence for ${it.entityRef}/${it.featureKey} needs a sequencePosition: induction finds nothing, silently, without one`);
    return P.weave(h, { cell: KINDS.terrain_evidence, kind: "terrain_evidence", addr: `evidence:${it.entityRef}/${it.featureKey}`, of: it.of ?? [],
      body: { entityRef: it.entityRef, featureKey: it.featureKey, featureValue: it.featureValue ?? true, sequencePosition: it.sequencePosition, witness: it.witness ?? null } });
  });
}

/** the evidence that stands now (what was taken back does not): the latest entry at each address */
export function evidenceIn(h) {
  const latest = new Map();
  for (const e of P.fold(h, { kind: "terrain_evidence" }).entries) latest.set(e.addr, e);
  return [...latest.values()];
}

/** the units the log holds evidence for, as induceFor takes them, only with the features the errand depends on: { rows, evidenceOf: unit -> the evidence entries it rests on } */
export function rowsIn(h, forWhom) {
  if (!Array.isArray(forWhom?.relevant) || !forWhom.relevant.length) throw gap("a kind is for someone: forWhom needs { who, errand, relevant: [the feature keys this errand depends on] }");
  const relevant = new Set(forWhom.relevant), by = new Map();
  for (const e of evidenceIn(h)) {
    if (!relevant.has(e.body.featureKey)) continue;
    if (!by.has(e.body.entityRef)) by.set(e.body.entityRef, { features: {}, ats: new Set(), witness: null, evidence: [] });
    const u = by.get(e.body.entityRef);
    u.features[e.body.featureKey] = e.body.featureValue; u.ats.add(e.body.sequencePosition); u.witness ??= e.body.witness; u.evidence.push(e.id);
  }
  const rows = [], evidenceOf = new Map();
  for (const [entity, u] of by) {
    if (u.ats.size > 1) throw gap(`${entity} has evidence at ${u.ats.size} positions (${[...u.ats].join(", ")}): a unit stands at one position`);
    rows.push({ entity, at: [...u.ats][0], witness: u.witness, features: u.features }); evidenceOf.set(entity, u.evidence);
  }
  return { rows, evidenceOf };
}

/** read the evidence off the log, induce for someone, write each kind found. Returns the candidate entries written (log entries, not induction's own objects) */
export function induce(h, forWhom, options = {}) {
  declare(h);
  const { rows, evidenceOf } = rowsIn(h, forWhom), out = induceFor(forWhom, rows, options), written = [];
  for (const k of out.kinds) {
    const matching = rows.filter((r) => matchesSignatures(k.signatures, r.features)).map((r) => r.entity);
    written.push(P.weave(h, { cell: KINDS.terrain_candidate, kind: "terrain_candidate", addr: `terrain_candidate:${out.forWhom.errand}:${k.id}`,
      of: [...new Set(matching.flatMap((unit) => evidenceOf.get(unit) ?? []))], basis: { via: "penelope", forWhom: out.forWhom },
      body: { kindKey: k.id, forWhom: out.forWhom, standing: k.standing, admissible: k.admissible, released: false, signatures: [...k.signatures], matching: matching.length,
        membersListed: k.members.length, cohesion: k.cohesion, threshold: k.threshold, type: { in: "Entity", out: "Kind" } } }));
  }
  return written;
}

/** the candidates that stand now: the latest entry at each address. Whether what they rest on still stands is typed-neurons.mjs neuronsIn */
export function candidatesIn(h) {
  const latest = new Map();
  for (const e of P.fold(h, { kind: "terrain_candidate" }).entries) latest.set(e.addr, e);
  return [...latest.values()];
}
