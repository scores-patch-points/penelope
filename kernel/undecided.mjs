// penelope/kernel/undecided.mjs — A READING THAT HAS NOT COLLAPSED, and the one act that collapses it. Hers, because the call among what is left open is hers to make
// (organs/readings.mjs, organs/reason-weave.mjs). MOVED from Zenodotus native/kernel/undecided.js, where the older reader's ingestion still loads its own; the bytes she writes are the same.
//   undecided(...)   a slot, its candidates, each candidate's evidence as named features, the cursor it was read at, the giver. Standing "open". Frozen; its id is worked out from what it holds,
//                    so the same reading of the same slot is the same record.
//   collapse(...)    a judgement at a cursor, FOR someone, under a NAMED rule: a separate record that points at the undecided one. Verdicts: chosen, contested, none. It changes nothing;
//                    another for-whom, or a later rule, may collapse the same record differently, and both stand.
//   standingOf(...)  the latest collapse for a for-whom, else "open".
// Every candidate is kept, and one that has not been collapsed is never asserted. (User direction, 2026-09-28: "putting things into a superposition until they collapse at a certain reading at a
// for whom somewhere".)

const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0"); };
const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((key) => [key, x[key]])) : x));

export const UNDECIDED_SCHEMA = "EOUndecided@1";
export const COLLAPSE_SCHEMA = "EOCollapse@1";
export const COLLAPSE_VERDICTS = Object.freeze({ CHOSEN: "chosen", CONTESTED: "contested", NONE: "none" });

/**
 * undecided({ question, slot, candidates, cursor, giver, at })
 *   candidates: [{ value, via, features }] — `features` is a flat object of
 *   named evidence (numbers, booleans, strings); nothing is scored here.
 */
export function undecided({ question, slot, candidates, cursor, giver, at = null } = {}) {
  if (!question || !slot) throw new TypeError("undecided: question and slot are declared");
  if (!giver) throw new TypeError("undecided: a giver is declared — an undecided reading with no giver is a rumour");
  if (!Array.isArray(candidates)) throw new TypeError("undecided: candidates is an array (possibly empty)");
  const cs = candidates.map((c, i) => Object.freeze({ index: i, value: c.value, via: c.via ?? null, features: Object.freeze({ ...(c.features ?? {}) }) }));
  const body = { schema: UNDECIDED_SCHEMA, question, slot, candidates: cs, cursor: cursor ?? null, at, giver, standing: "open" };
  return Object.freeze({ id: `undecided:${fnv(canon({ question, slot, candidates: cs, at }))}`, ...body, candidates: Object.freeze(cs) });
}

/**
 * collapse(record, { forWhom, rule, cursor })
 *   rule: { name, giver, decide(candidates, record) -> { chosen?: index|null, contested?: index[], reason? } }
 *   A rule that returns no `chosen` and no `contested` collapses to NONE.
 */
export function collapse(record, { forWhom, rule, cursor = null } = {}) {
  if (record?.schema !== UNDECIDED_SCHEMA) throw new TypeError("collapse: an EOUndecided@1 record");
  if (!forWhom?.id) throw new TypeError("collapse: a for-whom with an id — a collapse nobody performed did not happen");
  if (!rule?.name || !rule?.giver || typeof rule.decide !== "function") throw new TypeError("collapse: a rule with a name, a giver and decide()");
  const out = rule.decide(record.candidates, record) ?? {};
  const contested = Array.isArray(out.contested) ? out.contested.filter((i) => Number.isInteger(i) && record.candidates[i]) : [];
  const chosen = Number.isInteger(out.chosen) && record.candidates[out.chosen] ? out.chosen : null;
  const verdict = chosen !== null ? COLLAPSE_VERDICTS.CHOSEN : contested.length ? COLLAPSE_VERDICTS.CONTESTED : COLLAPSE_VERDICTS.NONE;
  const body = { schema: COLLAPSE_SCHEMA, of: record.id, forWhom: forWhom.id, cursor, rule: { name: rule.name, giver: rule.giver, params: rule.params ?? null }, verdict, chosen: chosen !== null ? record.candidates[chosen] : null, contested: Object.freeze(contested.map((i) => record.candidates[i])), reason: out.reason ?? null };
  return Object.freeze({ id: `collapse:${fnv(canon({ of: record.id, forWhom: forWhom.id, cursor, rule: body.rule }))}`, ...body });
}

/** The latest collapse of `record` performed for `forWhom`, else "open". */
export function standingOf(record, collapses = [], forWhom = null) {
  const mine = collapses.filter((c) => c?.schema === COLLAPSE_SCHEMA && c.of === record?.id && (!forWhom || c.forWhom === forWhom.id));
  if (!mine.length) return { standing: "open", collapse: null };
  const last = mine[mine.length - 1];
  return { standing: last.verdict, collapse: last };
}
