// organs/judge.mjs: Penelope's terrain judgement. (Ported from the terrain-induction worktree at 20ab667; the rng is handed in and the judgement is written to the instance's own log, citing the candidates it judges.)
// "These units fall into these kinds, for this errand, with this evidence, against this null."
//
// THE CELL: DEF·Pattern. A kind is a class defined from what its members share (Differentiate; Interpretation, because it is a reading of the units for
// someone; Pattern, the grain of the paradigm, the class across instances, as spine/def.mjs's DEF·Pattern defines "against the paradigm"). Not REC: the
// module gives its kinds the standing structural_kind_hypothesis, admissible false, and landing a belief is REC's act (organs/beliefs.mjs), not done here.
// The null is a separate EVA·Pattern entry `of` the judgement: a check is a different act from the saying, and nothing is checked that was not first said.
//
// THE NULL: the same instances re-induced with the evidence dealt across them (consequences, order and witness each dealt on their own seed, as the
// Prentice erratum showed dealing the consequences alone leaves the module's other inputs intact). The organ REPORTS what the control formed beside what
// the real run formed; it types no line over which a kind "passes". How many control runs is declared by the caller (a count that decides what is read is
// never defaulted here: typed gap).
//
// FOR WHOM: every entry carries { who, errand, relevant } in its body and basis. A kind is for someone only through which evidence is handed in; induceFor
// refuses an induction without it, and so does this door.
import crypto from "node:crypto";
import { induceFor } from "./for-whom.mjs";
import { need, pharos as handedPharos } from "./outside.mjs";
import { rowsIn, induce, matchesSignatures } from "./terrain-work.mjs";

// the seeded generator is Panini's kernel/rng, not hers: handed in (PENELOPE_KIT), looked up at the call
const lcg = (...args) => need("rng").lcg(...args);
const shuffled = (...args) => need("rng").shuffled(...args);

export const JUDGEMENT_SCHEMA = "TerrainJudgement@1";
export const NULL_SCHEMA = "TerrainNull@1";
export const KINDS = Object.freeze({
  "terrain-judgement": { cell: "DEF·Pattern", why: "kinds of unit induced from what the units share, for a declared errand: a class defined across instances (the paradigm grain)" },
  "terrain-null": { cell: "EVA·Pattern", why: "the same induction re-run on evidence dealt across the units: what a kind has to beat; a check of one terrain-judgement" },
});
const gap = (what) => new TypeError(`typed gap: ${what}`);
const stable = (v) => JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
const sha = (v) => crypto.createHash("sha256").update(stable(v)).digest("hex");

/** the induction's inputs, dealt: features (the whole vector), position and witness each on their own seed */
export function dealt(rows, seed) {
  const f = shuffled(rows.map((r) => r.features), lcg(seed)), a = shuffled(rows.map((r) => r.at), lcg(seed + 1)), w = shuffled(rows.map((r) => r.witness ?? null), lcg(seed + 2));
  return rows.map((r, i) => ({ entity: r.entity, at: a[i], witness: w[i], features: f[i] }));
}
/**
 * the induction's inputs, dealt COLUMN BY COLUMN: each feature on its own seed, so the co-occurrence of features is destroyed and only each feature's own spread is kept; position and witness too.
 * The whole-vector dealing above keeps every unit's vector intact, so a kind's SIGNATURE survives it by construction (found 2026-12-15 running it: the same signature in every control run).
 * What it tests is whether position and witness tell the sort. This one is the null for "beyond chance": a kind has to beat the kinds that form from the features' spread alone.
 */
export function dealtColumns(rows, seed) {
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r.features)))].sort();
  const col = Object.fromEntries(keys.map((k, i) => [k, shuffled(rows.map((r) => r.features[k]), lcg(seed + 3 + i))]));
  const a = shuffled(rows.map((r) => r.at), lcg(seed + 1)), w = shuffled(rows.map((r) => r.witness ?? null), lcg(seed + 2));
  return rows.map((r, i) => ({ entity: r.entity, at: a[i], witness: w[i], features: Object.fromEntries(keys.filter((k) => col[k][i] !== undefined).map((k) => [k, col[k][i]])) }));
}
const kindSig = (k) => [...k.signatures].sort().join("&");
const plain = (k) => ({ id: k.id, signatures: [...k.signatures], members: [...k.members], membersListed: k.members.length, cohesion: k.cohesion, threshold: k.threshold, standing: k.standing, admissible: k.admissible });

/**
 * judgeTerrain({ forWhom, rows, split, stamp, controls, seed }) -> { judgement, nullEntry }  (pure: nothing is written)
 * rows: [{ entity, at, witness?, features }]. split: DEV | FRESH | HELD-OUT | REUSED | EXPLORATORY. stamp: the protocol's stamp (sha of its PREREG).
 * controls: how many dealt re-runs (declared by the caller, no default). seed: the first dealing seed (declared, so the run can be redone).
 */
export function judgeTerrain({ forWhom, rows, split, stamp, controls, seed, options = {} } = {}) {
  if (!SPLITS.has(split)) throw gap(`a judgement quotes its split (${[...SPLITS].join("/")}), not ${split}`);
  if (!stamp || typeof stamp !== "string") throw gap("a judgement quotes the stamp of the protocol it was run under (the sha of its PREREG, taken before scoring)");
  if (!Number.isInteger(controls) || controls < 1) throw gap("controls: how many dealt re-runs to compare against is the caller's to declare (no default); at least 1");
  if (!Number.isInteger(seed)) throw gap("seed: the first dealing seed is declared so the control can be redone");
  const real = induceFor(forWhom, rows, options);
  const runs = Array.from({ length: controls }, (_x, i) => { const s = seed + 3 * i, out = induceFor(forWhom, dealt(rows, s), options); return { seed: s, kinds: out.kinds.map(plain) }; });
  const runsC = Array.from({ length: controls }, (_x, i) => { const s = seed + 1000 + 40 * i, dealtRows = dealtColumns(rows, s), out = induceFor(forWhom, dealtRows, options); return { seed: s, dealtRows, kinds: out.kinds.map(plain) }; });
  const evidence = { units: rows.length, handedIn: real.handedIn, sha256: sha({ forWhom: real.forWhom.relevant, rows: rows.map((r) => [r.entity, r.at, r.witness ?? null, Object.fromEntries(real.forWhom.relevant.map((k) => [k, r.features?.[k] ?? null]))]) }), split, stamp };
  const kinds = real.kinds.map((k) => {
    const sig = kindSig(k), same = runs.map((r) => r.kinds.filter((c) => kindSig(c) === sig)), sameC = runsC.map((r) => r.kinds.filter((c) => kindSig(c) === sig));
    return { ...plain(k), control: { runsWithSameSignature: same.filter((x) => x.length).length, of: controls, cohesionThere: same.flat().map((c) => c.cohesion) },
      matching: rows.filter((r) => matchesSignatures(k.signatures, r.features)).length,
      controlColumns: { runsWithSameSignature: sameC.filter((x) => x.length).length, of: controls, cohesionThere: sameC.flat().map((c) => c.cohesion),
        matchingThere: runsC.map((r) => r.dealtRows.filter((d) => matchesSignatures(k.signatures, d.features)).length) } };
  });
  const judgement = { schema: JUDGEMENT_SCHEMA, forWhom: real.forWhom, evidence, instrument: { module: "organs/terrain-induction.mjs", options, note: "its own defaults when options is empty; nothing tuned here" }, kinds, kindCount: kinds.length, diagnostics: real.diagnostics,
    gaps: ["a kind has the standing structural_kind_hypothesis and is not admitted: Penelope's own test (proposed, tested, landed for someone who trusts the sources) replaces the module's release rule later",
      "the module lists only a capped sample of a kind's members (its neighbour count): count a kind by matching its signatures, not by `members`",
      "control (whole vectors dealt) keeps every signature by construction: it tests whether position and witness tell the sort. controlColumns (each feature dealt on its own) is the null for beyond-chance, and the module can re-form the same kind there, at the same cohesion, from the features' spread alone (a conjunction of common features is supplied by chance): read matching beside controlColumns.matchingThere, not whether a kind formed",
      "no line decides here that a kind beats its null: the control is reported beside it (kinds[].control, the terrain-null entry) for a reader or a scored run to weigh"] };
  const nullEntry = { schema: NULL_SCHEMA, forWhom: real.forWhom, evidence: { sha256: evidence.sha256, split, stamp }, dealt: ["features", "at", "witness"], dealtColumns: ["each feature", "at", "witness"], controls, seed, runsColumns: runsC.map((r) => ({ seed: r.seed, kindCount: r.kinds.length, kinds: r.kinds.map((k) => ({ signatures: k.signatures, cohesion: k.cohesion, threshold: k.threshold })) })), runs: runs.map((r) => ({ seed: r.seed, kindCount: r.kinds.length, kinds: r.kinds.map((k) => ({ signatures: k.signatures, cohesion: k.cohesion, threshold: k.threshold })) })), real: { kindCount: kinds.length } };
  return { judgement, nullEntry };
}
const SPLITS = new Set(["DEV", "FRESH", "HELD-OUT", "REUSED", "EXPLORATORY"]);

/**
 * writeJudgement({ log, by, witness, ...judgeTerrain args }, { P, dir }) -> { judgement, nullEntry, ids } : weave both onto the shared log.
 * P is the log library, HANDED in (PHAROS_LIB via outside.mjs); without it, the NotGiven refusal. Kinds are declared once per log.
 */
export function writeJudgement({ log = "default", witness, ...args } = {}, { P = handedPharos, dir, handle = null, of = [] } = {}) {
  if (!witness || typeof witness !== "string") throw gap("witness: how the caller knows the units' consequences (what was observed), recorded in the basis");
  if (typeof P.weave !== "function") throw gap("the log library has no weave"); // reading it first: with no library handed in this refuses, naming PHAROS_LIB, before any induction is run
  const out = judgeTerrain(args), h = handle ?? P.open(log, { writer: "penelope", ...(dir ? { dir } : {}) });
  for (const [kind, { cell, why }] of Object.entries(KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell, why } });
  const basis = { via: "penelope", forWhom: out.judgement.forWhom, witness, split: args.split, stamp: args.stamp };
  const addr = `terrain:${out.judgement.evidence.sha256.slice(0, 16)}:${out.judgement.forWhom.errand}`;
  const j = P.weave(h, { cell: KINDS["terrain-judgement"].cell, kind: "terrain-judgement", addr, of, body: out.judgement, basis });
  const n = P.weave(h, { cell: KINDS["terrain-null"].cell, kind: "terrain-null", addr, of: [j.id], body: out.nullEntry, basis });
  return { ...out, ids: { judgement: j.id, null: n.id }, handle: h };
}

/**
 * judgeInLog(h, { forWhom, split, stamp, controls, seed, witness, options }) -> { judgement, nullEntry, ids, candidates }
 * The whole work product on the instance's log h: read the evidence off it, induce, write the candidates (each citing its evidence), judge them against the dealt control,
 * and write the judgement (citing the candidates) and its null (citing the judgement). The chain reaches whatever the evidence cites.
 */
export function judgeInLog(h, { forWhom, split, stamp, controls, seed, witness, options = {} } = {}, { P = handedPharos } = {}) {
  const candidates = induce(h, forWhom, options), { rows } = rowsIn(h, forWhom);
  const out = writeJudgement({ forWhom, rows, split, stamp, controls, seed, witness, options }, { P, handle: h, of: candidates.map((e) => e.id) });
  return { ...out, candidates };
}
