// organs/learner-ladder.mjs — identity as a limit over a LEARNER's resolutions.
//
// The rung is not "casual vs strict" (arbitrary scrutiny). The rung is what a
// system that can learn can actually DISTINGUISH — the features its model
// reads at that resolution. A difference makes a difference exactly when it
// moves the learner's PREDICTION beyond the learner's own measured noise floor
// (the surprise threshold below which it treats a difference as noise). Identity
// is the limit: "same beyond a difference that makes no difference to this
// learner's predictions," from some resolution to the strictest covered.
//
// A fold is { feature: value }. A resolution is { name, features, power }:
//   features  the features the learner can read at this resolution (coarse -> fine)
//   power     the MEASURED rate (0..1) at which this resolution separates known
//             non-equivalent pairs. power 0 CANNOT support "same": absence of a
//             difference found by a resolution that could not have found one is
//             not evidence (it may still support "different" — a difference found
//             is a difference).
// The learner is `predict(projectedFold) -> category` (a generalizer: it maps
// what it can see to what it expects) and `noiseFloor` (its own surprise
// threshold, MEASURED, never a hand-set 0.05).
//
// PURE. No model, no clock. The same folds and resolutions judge identically.

export const LEARNER_LADDER_SCHEMA = "LearnerLadder@1";
export const VERDICTS = Object.freeze(["same", "different", "undecided"]);

const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

/** project(fold, features) -> { value, missing } — the part of the fold the
 *  resolution can read. A feature the fold lacks is a SILENT hole, never a
 *  default. */
export function project(fold, features) {
  const f = isObj(fold) ? fold : {};
  const value = {};
  let missing = false;
  for (const k of features ?? []) {
    if (!(k in f) || f[k] == null) { missing = true; continue; }
    value[k] = f[k];
  }
  return { value, missing };
}

/** distance(ya, yb, noiseFloor) -> true when the learner treats them as the same.
 *  Numbers compare within the noise floor; anything else compares by identity. */
function samePrediction(ya, yb, noiseFloor) {
  if (typeof ya === "number" && typeof yb === "number") return Math.abs(ya - yb) <= noiseFloor;
  return ya === yb;
}

/**
 * judgeLearner({ a, b, resolutions, predict, noiseFloor }) -> the judgement.
 *
 *   a, b         folds: { feature: value }
 *   resolutions  [{ name, features, power }], ordered loosest -> strictest
 *   predict      (projectedValue, features) -> prediction (category or number); the learner's expectation
 *   noiseFloor   the learner's measured surprise threshold (default 0 = exact)
 *
 * Returns { rungs, steps, monotone, limit, sameUpTo, differentFrom,
 *           frameDependent, range, accumulates } — the same shape the equivalence
 *   judge carries, but every rung is the learner's own resolution.
 */
export function judgeLearner({ a = {}, b = {}, resolutions = [], predict = (v) => JSON.stringify(v), noiseFloor = 0 } = {}) {
  const rungs = [];
  for (const R of resolutions) {
    const pa = project(a, R.features), pb = project(b, R.features);
    const power = typeof R.power === "number" ? R.power : 0;
    let verdict, why;
    if (pa.missing || pb.missing) {
      verdict = "undecided";
      why = "silent: a feature this resolution needs is missing from a fold";
    } else {
      const ya = predict(pa.value, R.features), yb = predict(pb.value, R.features);
      const same = samePrediction(ya, yb, noiseFloor);
      if (same && !(power > 0)) {
        verdict = "undecided";
        why = "powerless: absence of a difference this resolution could not have found is not evidence";
      } else if (same) {
        verdict = "same";
        why = "the learner predicts the same thing from both folds";
      } else {
        verdict = "different";
        why = "the learner predicts differently: the difference makes a difference to it";
      }
    }
    rungs.push({ rung: R.name, features: R.features, power, verdict, why });
  }

  // first difference: every step where the verdict changes
  const steps = [];
  for (let i = 1; i < rungs.length; i++) {
    if (rungs[i].verdict !== rungs[i - 1].verdict) steps.push({ from: rungs[i - 1].rung, to: rungs[i].rung, was: rungs[i - 1].verdict, becomes: rungs[i].verdict });
  }

  const decided = rungs.filter((r) => r.verdict !== "undecided");
  const missingRungs = rungs.filter((r) => r.verdict === "undecided").map((r) => ({ rung: r.rung, why: r.why }));

  // monotone: among decided rungs, no "different" is followed by a "same"
  let seenDifferent = false, monotone = true;
  for (const r of decided) { if (r.verdict === "different") seenDifferent = true; else if (seenDifferent) monotone = false; }

  // the limit: the verdict that holds from some rung to the strictest covered
  const last = rungs[rungs.length - 1];
  let limit = { verdict: "undecided", from: null, why: "the strictest rung is not decided" };
  if (!monotone) {
    limit = { verdict: "undecided", from: null, why: "the resolutions are not ordered for this pair: a friction the learner registers at one resolution it does not register at a stricter one" };
  } else if (last && last.verdict !== "undecided") {
    let i = rungs.length - 1; while (i > 0 && rungs[i - 1].verdict === last.verdict) i--;
    limit = { verdict: last.verdict, from: rungs[i].rung, why: `holds from ${rungs[i].rung} to ${last.rung}` };
  }

  const sameRungs = decided.filter((r) => r.verdict === "same");
  const diffRungs = decided.filter((r) => r.verdict === "different");
  return {
    schema: LEARNER_LADDER_SCHEMA,
    rungs,
    steps,
    monotone,
    limit,
    sameUpTo: monotone && sameRungs.length ? sameRungs[sameRungs.length - 1].rung : null,
    differentFrom: monotone && diffRungs.length ? diffRungs[0].rung : null,
    frameDependent: monotone && sameRungs.length > 0 && diffRungs.length > 0,
    range: { covered: decided.map((r) => r.rung), incompleteOver: missingRungs },
  };
}

/** verdictAt(j, rung) -> same | different | undecided — the judgement read at one resolution. */
export function verdictAt(j, rung) {
  if (!isObj(j) || !Array.isArray(j.rungs)) return "refused";
  const r = j.rungs.find((x) => x.rung === rung);
  return r ? (j.monotone ? r.verdict : "undecided") : "refused"; // a resolution the ladder does not hold is not answered
}
