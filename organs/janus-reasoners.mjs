// organs/janus-reasoners.mjs — THE ONE DOOR from penelope to janus's pure reasoners (argumentation, many-valued, bayes, decision, public announcement).
// Penelope reaches a sibling only through organs/kernel-reach.mjs (rule 4: no second door); this is that reach, named, for the five organs janus added
// (janus priors/reasoning-taxonomy.json rows E1, P1, P2, I1, B2, T1, E2). With janus absent, or without those organs, every call is the TYPED
// `janus-absent` (KernelAbsentError), never a quiet fallback. Each organ is pure: no model, no reader, no request, and none imports the taxonomy.
//
//   const R = await janusReasoners();   // { argumentation, manyValued, bayes, decision, announcement }
//   weighLayers(R, { prior, layers })   // the contract of penelope's anaphor-weigh, in exact rationals (below)
import { kernelImport, kernelHas } from "./kernel-reach.mjs";

export const REASONER_FILES = Object.freeze({
  argumentation: "native/organs/formal-argumentation.js",
  manyValued: "native/organs/many-valued.js",
  bayes: "native/organs/bayes.js",
  decision: "native/organs/decision.js",
  announcement: "native/organs/public-announcement.js",
});
/** True only when janus is here AND carries all five (a janus from before the organs lands is not enough). */
export const haveReasoners = () => Object.values(REASONER_FILES).every((f) => kernelHas("janus", f));
export async function janusReasoners() {
  const out = {};
  for (const [name, file] of Object.entries(REASONER_FILES)) out[name] = await kernelImport("janus", file);
  return out;
}

/**
 * weighLayers(R, { prior, layers }) — candidate weighing as Bayesian updating, keeping "a trial is a HARD zero, a giver is a SOFT likelihood".
 *   prior   a fraction (bayes.frac): the candidate's standing before any layer speaks
 *   layers  in order:
 *     { kind: "giver", right, of, says: "yes" | "no" }   the giver's measured record is (right + 1) / (of + 2) (Laplace), so its "yes" has likelihood r when the
 *                                                          candidate is right and 1 - r when it is wrong; a "no" is the reverse. r < 1 always, so a giver's
 *                                                          "no" LOWERS a candidate and can never remove it.
 *     { kind: "trial", holds: true | false }              a named trial on what holds in the marks: false is a HARD ZERO (the candidate is out), true says
 *                                                          nothing a giver has not already said and changes nothing.
 * Assumes the layers are conditionally independent given the candidate (bayes.sequential's own assumption); two readings of ONE giver are not two layers.
 * Returns { posterior, out } with posterior an exact fraction and out true when a trial knocked the candidate out.
 */
export function weighLayers(R, { prior, layers }) {
  const { bayes } = R;
  let p = prior, out = false;
  for (const L of layers ?? []) {
    if (L.kind === "trial") { if (L.holds === false) { p = bayes.ZERO; out = true; } else if (L.holds !== true) throw new TypeError("weighLayers: a trial holds true or false"); continue; }
    if (L.kind !== "giver" || !(L.of >= 0) || !(L.right >= 0) || L.right > L.of || !["yes", "no"].includes(L.says)) throw new TypeError("weighLayers: a giver layer is { kind: 'giver', right, of, says: 'yes'|'no' } with 0 <= right <= of");
    if (out) continue; // a candidate already knocked out stays out: no giver brings it back
    const r = bayes.frac(L.right + 1, L.of + 2), q = bayes.sub(bayes.ONE, r);
    p = bayes.posterior({ prior: p, likelihood: L.says === "yes" ? r : q, likelihoodNot: L.says === "yes" ? q : r });
  }
  return { posterior: p, out };
}
