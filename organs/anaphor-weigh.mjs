// organs/anaphor-weigh.mjs — WEIGHING who a pronoun means (EVA), 2026-11-28.
// The owner: "name gender is an EVA that is always revisable"; "the whole deal with DEF, EVA and REC is they can be wrong, and they can be true vs false, which is different from what geometrically holds in SEG,
// CON, SYN." So: what HOLDS of a candidate (where it stands, its role in each sentence, whether its marks agree) is janus's geometry and is handed in. What is CLAIMED of it by a giver (this name is a woman's;
// a doctor is a kind of person; a subject of the last sentence is who a subject pronoun usually means) can be false. Such a claim never strikes a candidate out: it is a LAYER of weight, carried with the giver's
// name and how often that giver has been right, and the weighing can be made again when the text says otherwise.
//
//   layerFromRate({ giver, says, rate, of })   a giver that says yes / no of a candidate and has a measured rate of being right (right of `of`): the weight is log(rate) when it says yes, log(1 - rate) when
//                                              it says no. The rate is the giver's own measurement, with one count of doubt added to each side so a perfect record on few cases is not certainty:
//                                              (right + 1) / (of + 2). No rate is a refusal: an unmeasured giver does not weigh.
//   layerFromCounts({ giver, yes, no })        a giver that is itself counts (a word seen as a person `yes` times and as something else `no` times): log((yes + 1) / (yes + no + 2)).
//   layerFromScore({ giver, score, rate })     a giver that hands a log-score per candidate (a trained ranker): taken as it is.
//   weigh({ pronoun, candidates: [{ ref, layers, trials }] })
//        -> { schema, pronoun, ranked: [{ ref, p, sum, layers, survived }] the candidates left standing, heaviest first, fallen: [{ ref, by, from }], top, confidence (the top's share of the weight among
//             those standing), margin, givers: [names], trials: how many were run, open: why nothing can be said | null }
//   decide(weighing) -> { verdict: "stands-alone" | "stands-among" | "none-stands", ref, standing, why, awaiting }   see FALSIFICATION below. The weighing is kept either way: a later one may differ (REC).
// A candidate with no layer weighs as the others' absence of evidence: zero. Layers of different candidates need not match; a giver silent on one candidate adds nothing to it and is listed as silent.
// PURE: no imports, no clock, no randomness, no log. She reads no text: the pronoun and the candidates are what janus listed.
export const WEIGH_SCHEMA = "AnaphorWeigh@1";
export const KIND = "anaphor-weighing", CELL = "EVA·Figure";
const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const refuse = (why) => ({ giver: null, weight: 0, refused: why });

export function layerFromRate({ giver, says, right, of, note = null } = {}) {
  if (typeof giver !== "string" || !giver) return refuse("unbylined_giver");
  if (says !== true && says !== false) return { giver, weight: 0, silent: true };
  if (!Number.isInteger(right) || !Number.isInteger(of) || of <= 0 || right < 0 || right > of) return { ...refuse("unmeasured_giver"), giver };
  const rate = (right + 1) / (of + 2);
  return { giver, says, weight: Math.log(says ? rate : 1 - rate), rate: +rate.toFixed(4), measured: { right, of }, ...(note ? { note } : {}) };
}
export function layerFromCounts({ giver, yes, no, note = null } = {}) {
  if (typeof giver !== "string" || !giver) return refuse("unbylined_giver");
  if (!Number.isInteger(yes) || !Number.isInteger(no) || yes < 0 || no < 0) return { giver, weight: 0, silent: true };
  const share = (yes + 1) / (yes + no + 2);
  return { giver, weight: Math.log(share), share: +share.toFixed(4), counts: { yes, no }, ...(note ? { note } : {}) };
}
export function layerFromScore({ giver, score, note = null } = {}) {
  if (typeof giver !== "string" || !giver) return refuse("unbylined_giver");
  return isNum(score) ? { giver, weight: score, ...(note ? { note } : {}) } : { giver, weight: 0, silent: true };
}

// FALSIFICATION IS THE ONLY WAY SHE CAN SAY ANYTHING STANDS (the owner, 2026-11-28). A weight nominates; it never confirms. A candidate is knocked out only by a TRIAL: something that holds in the marks
// (janus's geometry: two arguments of one verb are not one; a singular pronoun does not mean a plural noun), handed in per candidate as `trials: [{ rule, failed: true | false, from }]`. A giver's claim is
// never a trial: it can itself be false. What she may then say, strongest first:
//   stands-alone      exactly one candidate survived every trial run on it: the only one left standing
//   stands-among      several survived: the top by weight is her WORKING claim, with how many rivals still stand; no trial is left to separate them, and the hold says so
//   none-stands       every candidate was knocked out (or there were none): nothing is claimed
export function weigh({ pronoun = null, candidates = [] } = {}) {
  const cs = (candidates ?? []).filter((c) => c && c.ref !== undefined && c.ref !== null);
  if (!cs.length) return { schema: WEIGH_SCHEMA, pronoun, ranked: [], fallen: [], top: null, confidence: null, margin: null, givers: [], trials: 0, open: "no candidates" };
  const felled = (c) => (c.trials ?? []).find((t) => t && t.failed === true && typeof t.rule === "string" && t.rule) ?? null, standing = cs.filter((c) => !felled(c)), fallen = cs.filter(felled).map((c) => ({ ref: c.ref, by: felled(c).rule, from: felled(c).from ?? null }));
  const trials = cs.reduce((n, c) => n + (c.trials ?? []).filter((t) => t && (t.failed === true || t.failed === false)).length, 0);
  if (!standing.length) return { schema: WEIGH_SCHEMA, pronoun, ranked: [], fallen, top: null, confidence: null, margin: null, givers: [], trials, open: "every candidate was knocked out by a trial" };
  const sums = standing.map((c) => (c.layers ?? []).reduce((n, l) => n + (isNum(l?.weight) ? l.weight : 0), 0)), mx = Math.max(...sums), ex = sums.map((v) => Math.exp(v - mx)), z = ex.reduce((a, b) => a + b, 0);
  const ranked = standing.map((c, i) => ({ ref: c.ref, p: ex[i] / z, sum: sums[i], layers: (c.layers ?? []).filter((l) => l && l.giver), survived: (c.trials ?? []).filter((t) => t && t.failed === false).map((t) => t.rule) })).sort((a, b) => b.p - a.p || String(a.ref).localeCompare(String(b.ref)));
  const top = ranked[0], second = ranked[1] ?? null, givers = [...new Set(ranked.flatMap((r) => r.layers.filter((l) => !l.silent && !l.refused).map((l) => l.giver)))].sort();
  return { schema: WEIGH_SCHEMA, pronoun, ranked: ranked.map((r) => ({ ...r, p: +r.p.toFixed(4), sum: +r.sum.toFixed(4) })), fallen, top: top.ref, confidence: +top.p.toFixed(4), margin: +(top.p - (second?.p ?? 0)).toFixed(4), givers, trials,
    open: ranked.length > 1 && !givers.length ? "several stand and no giver weighed them: the order is not evidence" : null };
}
export function decide(w) {
  if (!w || w.top == null) return { verdict: "none-stands", ref: null, standing: 0, why: w?.open ?? "nothing weighed" };
  const n = w.ranked.length;
  if (n === 1) return { verdict: "stands-alone", ref: w.top, standing: 1, why: w.fallen.length ? `the only candidate left standing: ${w.fallen.length} knocked out by trial` : "the only candidate there was: nothing tried to break it" };
  return { verdict: "stands-among", ref: w.top, standing: n, weight: w.confidence, why: w.open ?? `a working claim: the heaviest of ${n} that stand; no trial is left to separate them`, awaiting: "a trial that separates the standing candidates (the text saying of one what the pronoun's class cannot be said of, or a clause that makes two of them differ)" };
}
/** bodyOf(weighing, { evidence }) -> the body of her EVA entry at KIND, CELL: the weighing itself (every candidate with every layer and its giver) and what it rests on */
export const bodyOf = (w, { binding = null, givers = [] } = {}) => ({ schema: WEIGH_SCHEMA, at: w.pronoun?.at ?? null, pronoun: w.pronoun?.form ?? null, decision: decide(w), top: w.top, weight: w.confidence, margin: w.margin, trials: w.trials, fallen: w.fallen, ranked: w.ranked, rests_on: { binding, givers } });
