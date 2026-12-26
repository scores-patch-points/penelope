// penelope/organs/meets-said.mjs — WHAT IS SAID, AS SOMETHING MET (organs/meets.mjs). Clauses on the log are referents and roles, the same for every language; this gives them as events. Nothing here reads a word, names a
// language, or looks at a capital letter: a mark is whatever the thing was called there (its alias, joined back by janus into `meaning`; `claim` is the same with no names), and is only ever compared for being the same.
//   order   sentence, clause, then from the doing outwards by role. The order of words belongs to the language, so it is not used.
//   what    the things and people spoken of. The part each plays and the doing were tried beside them and made her recognise less (eval/meets-anything/PLAN.md).
// All that is said is one medium, whatever the language, so a name that travels is met again. TYPED GAPS: the same story in another language is met as new, since a thing has no identity across languages on the log but its
// name; two people of one name are one mark here; a pronoun is left out until it is held to be someone.
import { pharos as P } from "./outside.mjs";
import { worded } from "./worded.mjs";
import { meets, recognise, known } from "./meets.mjs";
export const SAID = Object.freeze({ medium: "said", possible: 1e6 });   // DECLARED: how many names there could be
const SPOKEN = new Set(["NOUN", "PROPN"]), role = (a) => String(a.panini ?? a.karaka ?? a.rel ?? "");
/** spokenOf(meaning) -> the keys of what is spoken of in one clause or sentence, from the doing outwards, by role */
export function spokenOf(meaning) {
  const node = new Map((meaning?.nodes ?? []).map((n) => [n.key, n])), under = new Map(), out = [], seen = new Set(); for (const a of meaning?.arcs ?? []) (under.get(a.from ?? null) ?? under.set(a.from ?? null, []).get(a.from ?? null)).push(a);
  const by = (a, b) => (role(a) < role(b) ? -1 : role(a) > role(b) ? 1 : String(a.to).localeCompare(String(b.to), "en", { numeric: true })), go = (k) => { if (seen.has(k)) return; seen.add(k); const n = node.get(k); if (n && SPOKEN.has(n.upos) && n.lemma) out.push(n); for (const a of [...(under.get(k) ?? [])].sort(by)) go(a.to); };
  for (const a of under.get(null) ?? []) go(a.to); return out;
}
/** saidEvents(entries, { source }) -> [{ at, what }]: what one source spoke of, in the order it was said. An embedded clause stands on the log twice, inside its sentence and by itself: each thing is given once */
export function saidEvents(entries, { source = null } = {}) {
  const gone = P.takenBack(entries), nth = new Map(), by = new Map(); for (const e of entries) { if (e.kind === "observation") nth.set(e.id, nth.size); if (e.kind === "clause" && !gone.has(e.id) && !gone.has(e.body.observation) && (source === null || e.body.source === source)) by.set(e.addr, e); }
  const place = (e) => { const [i, j] = e.addr.split(":").slice(-2).map(Number); return [nth.get(e.body.observation) ?? 0, i, j]; }, given = new Set(), out = [];
  for (const { e, p } of [...by.values()].map((e) => ({ e, p: place(e) })).sort((a, b) => a.p[0] - b.p[0] || a.p[1] - b.p[1] || a.p[2] - b.p[2])) for (const n of spokenOf(e.body.meaning)) { const at = `${e.body.observation}:${p[1]}:${n.key}`; if (!given.has(at)) { given.add(at); out.push({ at, what: n.lemma, language: e.body.language ?? null }); } }
  return out;
}
/** heardAs(events, met, ties) -> the same events, each heard as a thing already met when the dictionary ties the two: ties(word, language) gives the names and short meanings it has for a word, and two are tied when these meet.
 *  Of several, the one with most ties, then the one met most often, then by its mark. Tied to nothing, it is its own. How it was said is kept beside it (`called`). GAP: where the dictionary gives its meanings in one language, that one stands in the middle */
export function heardAs(events, met, ties) {
  const by = new Map(); for (const [mark, k] of met) for (const n of ties(k.called?.word ?? mark, k.called?.language ?? null)) (by.get(n) ?? by.set(n, []).get(n)).push(mark);
  return events.map(({ at, what, language }) => { const c = new Map(); if (!met.has(what)) for (const n of ties(what, language)) for (const m of by.get(n) ?? []) c.set(m, (c.get(m) ?? 0) + 1); const best = [...c].sort((a, b) => b[1] - a[1] || met.get(b[0]).times - met.get(a[0]).times || (a[0] < b[0] ? -1 : 1))[0]; return { at, what: best?.[0] ?? what, called: { word: what, language } }; });
}
/** recall(h, { source, whose, takes }) -> the words of the thing met before that brought it back: { text, at (when they were said), source, whose, saying }, or null. Said once: that this talk is that thing goes on the log (`recognised`,
 *  resting on both hearings and on the saying), and what stands there already is not new to say. Of all the sayings of that thing, the one whose things, met again in this talk, had surprised her most when she met them there; of
 *  equals, the first said. The words are the bytes that were kept, never put together here. What was taken back is not recalled; a saying whose words were not kept is passed over */
export function recall(h, { source, whose = null, takes }) {
  const E = P.entries(h), gone = P.takenBack(E), by = new Map(E.map((e) => [e.id, e])), now = E.findLast((e) => e.kind === "hearing" && e.body.medium === SAID.medium && e.body.source === source && (e.body.whose ?? null) === whose); if (!now) return null;
  if (E.some((e) => e.kind === "recognised" && e.body.hearing === now.id && takes.rests.includes(e.body.as))) return null;
  const met = E.filter((e) => e.kind === "met"), here = new Set(met.filter((e) => e.body.of === now.id).map((e) => e.body.what)), sayings = new Map();
  for (const e of met) { if (e.body.of === now.id || !takes.rests.includes(e.body.of) || !here.has(e.body.what)) continue; const o = by.get(e.body.at.split(":")[0]), kept = by.get(o?.body.held); if (!kept?.body.blob || gone.has(o.id) || gone.has(kept.id)) continue; const s = sayings.get(o.id) ?? sayings.set(o.id, { o, kept, hearing: e.body.of, bits: 0 }).get(o.id); s.bits += e.body.surprisalBits; }
  const best = [...sayings.values()].reduce((a, b) => (a && a.bits >= b.bits ? a : b), null), was = by.get(best?.hearing ?? takes.hearing);
  if (!P.hasKind(h, "recognised")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:recognised", body: { name: "recognised", cell: "SYN·Figure" } });
  P.weave(h, { cell: "SYN·Figure", kind: "recognised", addr: `recognised:${now.body.nth}:${was.body.nth}`, of: [now.id, was.id, ...(best ? [best.o.id] : [])], body: { hearing: now.id, as: was.id, saying: best?.o.id ?? null, bits: takes.bits } });
  const words = best && P.getBlob(h, best.kept.body.blob); if (words == null) return null;
  return { text: Buffer.from(words).toString("utf8"), at: best.kept.at, source: was.body.source, whose: was.body.whose ?? null, saying: best.o.id };
}
/** meetsSaid(h, { source, as }) -> what this source has said that she has not yet met, met now; and what she takes it for. `as` names the occasion (a talk, a book), so that one source can be met more than once. `whose`: the person it belongs to; not given, it belongs to that occasion alone and is compared with nobody's; null, given on purpose, is nobody's (a book). `ties`: the dictionary, handed in (see heardAs); without it a word is only itself */
export function meetsSaid(h, { source, as = source, whose = as, ties = null } = {}) {
  const entries = worded(P.entries(h)), had = new Set(entries.filter((e) => e.kind === "met" && e.body.medium === SAID.medium).map((e) => e.body.at)), fresh = saidEvents(entries, { source }).filter((e) => !had.has(e.at));
  const wrote = meets(h, { ...SAID, source: as, events: ties ? heardAs(fresh, known(h, { medium: SAID.medium, whose }), ties) : fresh, goOn: true, whose }); const takes = recognise(h, { ...SAID, source: as, whose });
  return { wrote, takes, recalls: takes && recall(h, { source: as, whose, takes }) };
}
