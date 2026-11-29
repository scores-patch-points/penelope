// organs/learner-ladder.mjs — identity as a limit, ANSWERED BY THE QUESTIONER.
//
// Who defines what counts as "same" vs "other"? Not the system, not a builder,
// not a hidden tolerance. THE QUESTIONER. This organ refuses to hold a definition
// of sameness of its own: it takes a declared QUESTIONER, and applies that
// questioner's criteria at each of the three GRAINS (Ground, Figure, Pattern —
// the cube's own resolutions, primitive, not "coarse/fine").
//
// A questioner declares, per grain:
//   probe   (fold) -> the value it reads at this grain (what it looks at)
//   same    (x, y) -> true | false | null   THAT QUESTIONER's criterion for "the same"
//           (null = its criterion cannot read these values: silent, never "same")
//   power   0..1   the MEASURED rate at which this criterion separates known
//           non-equivalent pairs (0 = never; it cannot support "same")
// plus name, by, why, frame, tolerance — all declared, never defaulted.
//
// The verdict values are primitives:
//   NUL   the questioner's criterion finds no difference that makes a difference here
//   SIG   the questioner's criterion finds a difference that makes a difference here
//   gap   the criterion is silent, or has no power (a typed hole, never "same")
//
// The three grains are NOT assumed to be ordered by strictness — they are three
// different orders of difference (0, n, 1). So the honest output is the verdict
// AT EACH GRAIN, plus which grains the questioner's own criteria call same/other,
// and whether the answer is frame-dependent (the questioner's criteria disagree
// across grains — their business, disclosed, never overruled).
//
// PURE. No model, no clock. The same questioner judges identically every time.

import { judgementGlyphs } from "./glyph-record.mjs";

export const LEARNER_LADDER_SCHEMA = "LearnerLadder@1";
export const GRAINS = Object.freeze(["Ground", "Figure", "Pattern"]); // the three resolutions (primitive)
export const VERDICTS = Object.freeze(["NUL", "SIG", "gap"]);

const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const str = (x) => typeof x === "string" && x.trim().length > 0;
const refuse = (reason, detail) => ({ ok: false, reason, ...(detail ? { detail } : {}) });

/**
 * declareQuestioner({ name, by, why, frame, tolerance, grains }) -> the questioner, or a refusal.
 *   grains: { Ground: {probe, same, power, why?}, Figure: {...}, Pattern: {...} }   (each optional; an absent grain is a gap)
 * The questioner DEFINES same/other. Nothing here defaults a tolerance, a power, or a criterion.
 */
export function declareQuestioner(spec = {}) {
  if (!isObj(spec)) return refuse("no_questioner");
  if (!str(spec.by)) return refuse("unbylined", "a questioner is declared by someone");
  if (!str(spec.why)) return refuse("no_why", "a questioner says why its criteria are its criteria");
  if (!str(spec.frame)) return refuse("no_frame", "the standard of meaning (the frame) is declared");
  if (!(typeof spec.tolerance === "number" ? Number.isFinite(spec.tolerance) : str(spec.tolerance))) return refuse("no_tolerance", "the questioner's tolerance is declared, never defaulted");
  const grains = {};
  for (const g of GRAINS) {
    const c = spec.grains?.[g];
    if (c == null) { grains[g] = null; continue; }
    if (!isObj(c)) return refuse("bad_grain", `${g} criterion is an object or absent`);
    if (typeof c.probe !== "function") return refuse("no_probe", `${g}: the questioner states what it reads (a probe)`);
    if (typeof c.same !== "function") return refuse("no_same", `${g}: the questioner states its criterion for 'the same'`);
    if (typeof c.power !== "number" || !Number.isFinite(c.power) || c.power < 0 || c.power > 1) return refuse("no_power", `${g}: power is declared, a number 0..1 (0 = the criterion never separated non-equivalent pairs)`);
    grains[g] = Object.freeze({ probe: c.probe, same: c.same, power: c.power, why: c.why ?? null });
  }
  return Object.freeze({ ok: true, name: spec.name ?? null, by: spec.by, why: spec.why, frame: spec.frame, tolerance: spec.tolerance, grains: Object.freeze(grains) });
}

/**
 * judgeLearner({ questioner, a, b }) -> the judgement over the three grains.
 * The questioner's own criteria decide same/other; the organ only applies them and
 * refuses to answer where the criterion is silent or powerless.
 * Returns { rungs: [{grain, verdict, why}], byGrain, same, other, gaps, frameDependent, standing }.
 */
export function judgeLearner({ questioner = null, a = {}, b = {} } = {}) {
  if (!isObj(questioner) || questioner.ok !== true) return refuse("no_questioner", "a declared questioner is required; the organ holds no definition of sameness of its own");
  const rungs = [];
  for (const g of GRAINS) {
    const c = questioner.grains?.[g];
    let verdict, why, value = null;
    if (!c) { verdict = "gap"; why = `${g}: the questioner declared no criterion here`; }
    else {
      let x, y, same;
      try { x = c.probe(a); y = c.probe(b); same = c.same(x, y); } catch { x = y = undefined; same = null; }
      value = { a: x ?? null, b: y ?? null };
      if (same === null || same === undefined) { verdict = "gap"; why = `${g}: the questioner's criterion cannot read these values (silent, never 'same')`; }
      else if (same === true && !(c.power > 0)) { verdict = "gap"; why = `${g}: the criterion is powerless — absence of a difference it could never have found is not evidence`; }
      else if (same === true) { verdict = "NUL"; why = `${g}: the questioner's criterion finds no difference that makes a difference`; }
      else { verdict = "SIG"; why = `${g}: the questioner's criterion finds a difference that makes a difference`; }
    }
    rungs.push({ grain: g, verdict, why, value, power: c?.power ?? null });
  }
  const byGrain = Object.fromEntries(rungs.map((r) => [r.grain, r.verdict]));
  const same = rungs.filter((r) => r.verdict === "NUL").map((r) => r.grain);
  const other = rungs.filter((r) => r.verdict === "SIG").map((r) => r.grain);
  const gaps = rungs.filter((r) => r.verdict === "gap").map((r) => ({ grain: r.grain, why: r.why }));
  const decided = same.length + other.length;
  const standing = decided === 0 ? "undetermined" : other.length === 0 ? "same" : same.length === 0 ? "other" : "mixed";
  const out = {
    schema: LEARNER_LADDER_SCHEMA,
    questioner: { name: questioner.name, by: questioner.by, frame: questioner.frame, tolerance: questioner.tolerance },
    rungs, byGrain, same, other, gaps,
    frameDependent: same.length > 0 && other.length > 0, // the questioner's own criteria disagree across grains
    standing, // "same" | "other" | "mixed" | "undetermined" — read off the questioner's criteria, never ours
  };
  // THE RECORD, AS GLYPHS AND NOTHING ELSE: one cell per grain (∅ NUL, ○ SIG, ∅∥○ gap).
  out.glyphs = judgementGlyphs(out);
  return out;
}

/** verdictAt(j, grain) -> NUL | SIG | gap | refused — the questioner's verdict at one grain. */
export function verdictAt(j, grain) {
  if (!isObj(j) || !isObj(j.byGrain)) return "refused";
  return GRAINS.includes(grain) ? j.byGrain[grain] : "refused";
}
