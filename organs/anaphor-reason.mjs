// organs/anaphor-reason.mjs — PENELOPE REASONS ABOUT WHO A PRONOUN MEANS, with the reasoners janus built (2026-11-28; the owner: "make it so").
// The three things her pronoun work did by hand, now done by the pure reasoners through ONE door (organs/janus-reasoners.mjs, itself over kernel-reach):
//   WEIGH    exact Bayes (janus bayes.js via weighLayers): a giver's measured record is a soft likelihood, a failed trial is a hard zero. The candidates left standing are
//            normalised to a distribution in exact fractions. A candidate's posterior is the chance that IT is the one, given the layers that spoke of it; the shares among the standing
//            candidates are those posteriors over their sum (a declared modelling step: one referent is meant, so the candidates are exclusive).
//   ASK      expected utility (janus decision.js): answer with candidate i, or ask the asker. Utilities are the CALLER's, exact fractions: `gain` for a right answer, `lossWrong` for a
//            wrong one, `costAsk` for asking (the asker then supplies the right answer, so a question is worth `gain - costAsk`). No default: with none declared she refuses (`no_costs`).
//   REVISE   formal argumentation (janus formal-argumentation.js, grounded semantics): later judgements attack the definitions they no longer support; the definitions in the grounded
//            extension stand, the rest fall. Which attacks exist is HER call (an input); at most 14 arguments (the organ's limit).
// Pure over the reasoners R = await janusReasoners(); nothing is read or written here. With janus absent or without the organs, the door raises the typed `janus-absent`.
// NOT MEASURED AS A DECIDER: nothing here has been scored against gold. On the explore files the ants found no choice among candidates beaten by weighting
// (khora identity/novels/ants/TRAIL.jsonl); this organ puts the arithmetic on the exact reasoners, it does not claim to choose better.
export const REASON_SCHEMA = "AnaphorReason@1";
const refusal = (why, detail) => ({ schema: REASON_SCHEMA, ok: false, why, ...(detail ? { detail } : {}) });

/** weighExact(R, { prior, candidates: [{ ref, layers }] }) -> { ok, standing: [{ ref, posterior, share }], fallen: [{ ref }], total } (fractions as [n, d] BigInt pairs; `show` them with R.bayes.show) */
export function weighExact(R, { prior, candidates } = {}) {
  const { bayes: B } = R, weighLayers = R.__weighLayers;
  if (typeof weighLayers !== "function") return refusal("no_weigh_door", "pass the object returned by withDoor(R)");
  if (!prior) return refusal("no_prior");
  const rows = (candidates ?? []).filter((c) => c && c.ref !== undefined && c.ref !== null).map((c) => ({ ref: c.ref, ...weighLayers(R, { prior, layers: c.layers ?? [] }) })), standing = rows.filter((r) => !r.out), fallen = rows.filter((r) => r.out).map((r) => ({ ref: r.ref }));
  if (!standing.length) return { schema: REASON_SCHEMA, ok: true, standing: [], fallen, total: B.ZERO };
  const total = standing.reduce((s, r) => B.add(s, r.posterior), B.ZERO);
  if (B.eq(total, B.ZERO)) return { schema: REASON_SCHEMA, ok: true, standing: standing.map((r) => ({ ref: r.ref, posterior: r.posterior, share: B.ZERO })), fallen, total };
  return { schema: REASON_SCHEMA, ok: true, standing: standing.map((r) => ({ ref: r.ref, posterior: r.posterior, share: B.div(r.posterior, total) })).sort((a, b) => B.cmp(b.share, a.share) || String(a.ref).localeCompare(String(b.ref))), fallen, total };
}

/** askOrAnswer(R, weighing, { gain, lossWrong, costAsk }) -> { ok, act: "answer"|"ask", ref, eu: { <id>: fraction }, tie } or a refusal. */
export function askOrAnswer(R, weighing, { gain, lossWrong, costAsk } = {}) {
  const { bayes: B } = R;
  if (!gain || !lossWrong || !costAsk) return refusal("no_costs", "gain, lossWrong and costAsk are declared by the caller (exact fractions); there is no default");
  if (!weighing?.ok || !weighing.standing.length) return refusal("nothing_stands");
  const states = weighing.standing.map((s) => ({ id: String(s.ref), p: s.share })), neg = B.sub(B.ZERO, lossWrong);
  const actions = [...weighing.standing.map((s) => ({ id: `answer:${s.ref}`, u: Object.fromEntries(states.map((t) => [t.id, t.id === String(s.ref) ? gain : neg])) })), { id: "ask", u: Object.fromEntries(states.map((t) => [t.id, B.sub(gain, costAsk)])) }];
  const r = R.decision.expectedUtilities({ states, actions }), best = r.maximal, pick = best.includes("ask") && best.length === 1 ? "ask" : best.find((b) => b !== "ask") ?? "ask";
  return { schema: REASON_SCHEMA, ok: true, act: pick === "ask" ? "ask" : "answer", ref: pick === "ask" ? null : pick.slice("answer:".length), best, tie: best.length > 1, eu: r.eu, dominated: r.dominated };
}

/** standingDefinitions(R, { definitions: [id], attacks: [[attackerId, targetId]] }) -> { ok, standing: [id], fallen: [id] } (arguments are the definitions and the judgements that attack them; at most 14) */
export function standingDefinitions(R, { definitions = [], judgements = [], attacks = [] } = {}) {
  const args = [...definitions, ...judgements];
  if (args.length > 14) return refusal("too_many_arguments", `${args.length} > 14 (the organ's limit); revise a smaller set`);
  const g = new Set(R.argumentation.grounded({ args, attacks }));
  return { schema: REASON_SCHEMA, ok: true, standing: definitions.filter((d) => g.has(d)), fallen: definitions.filter((d) => !g.has(d)), grounded: [...g] };
}

/** withDoor(R) -> R with the door's weighLayers attached (so this file imports nothing and stays testable against any R) */
export const withDoor = (R, weighLayers) => Object.assign(Object.create(R), { __weighLayers: weighLayers });
