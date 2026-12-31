// penelope/organs/works-against.mjs: WHAT ONE DOING DOES TO ANOTHER THAT HANGS ON IT. "Help me hold them", "begin to hold them" bring the holding about; "stop holding them", "keep him from holding them" work against it.
// No word is listed, in any language: each is told by its dictionary explanations, read by the one reader (`panini.senses` doings; Panini organs/doing-told.mjs), and an explanation works against what hangs on it where
//   it denies the doing it tells ("not to continue"), or denies the one that hangs on that ("to try not to do");
//   what hangs on it hangs by the reader's role for what one goes away from (apādāna: "to keep from doing"), or by a small word that carries that role elsewhere in these explanations;
//   the doing it is told by works against, by its own explanations ("to stop; to quit"), and so on round; of two doings one in the other, one alone does ("to cause to cease", not "to stop preventing"). A denied one that works against does not.
//   against(told, word, language) -> { share, of } share: how much of its meanings, the first counting most (1, 1/2, 1/3 ...), work against; null where the dictionary tells nothing of it
//   keepsGoing(told, word, language, holds) -> whether a doing keeps somebody in what it is joined to
//   side(share) -> "brings_about" | "works_against" | "either" | null
// MEASURED on 82 common doings of seven languages (2026-12-30: 40 that work against what hangs on them, 42 that do not), and the two numbers set by it: of 22 at FROM or over, 20 work against ("force" and "teach" do not); of 52 at UPTO or
// under, 36 do not, and 16 do that say it by the small word they take ("escape from", "protect from") or are told thinly ("beenden", "voorkomen"). Between them it may be either, and she asks.
// TYPED GAPS: what a doing takes for granted ("manage to", "forget to") is known only as far as an explanation denies something. A noun on the way ("an end to", "a way of") is passed over.
export const FROM = 0.3, UPTO = 0.2; const low = (s) => String(s ?? "").toLowerCase(), base = (r) => String(r ?? "").split(":")[0];
export const AWAY = "apādāna"; // the reader's role for what one goes away from
const NEG = (x) => (x?.feats ?? []).some((f) => (f.name === "Polarity" && f.value === "Neg") || (f.name === "PronType" && f.value === "Neg"));
/** the small words by which something goes away from something, as the reader's roles have them in these explanations: more often than not */
export function awayWords(told) { const n = new Map(); for (const m of Object.values(told).flat(2)) for (const a of m.arcs) { const node = m.nodes.find((x) => x.key === a.to); if (!a.karaka) continue; for (const w of small(m, node)) { const t = n.get(w) ?? n.set(w, [0, 0]).get(w); t[1]++; if (a.karaka === AWAY) t[0]++; } } return new Set([...n].filter(([, [a, all]]) => a * 2 > all).map(([w]) => w)); }
const small = (m, node) => (node?.markers ?? []).map((k) => m.markers.find((x) => x.key === k)).filter((x) => ["case", "mark"].includes(base(x?.rel))).map((x) => low(x.lemma));
const ROUNDS = 12;
/** settle(told) -> Map("<language>|<word>" -> share): all of them together, round after round, for they are told by one another. What nothing more is told of works against nothing; one told only by others not settled yet waits ("cease: to stop"), and is not held for either */
export function settle(told, away = awayWords(told)) {
  const S = new Map(), of = (lemma) => { const k = `eng|${low(lemma)}`; return told[k]?.length ? S.get(k) ?? null : 0; };
  const denied = (m, key) => { const n = m.nodes.find((x) => x.key === key); return NEG(n) || (n?.markers ?? []).some((x) => NEG(m.markers.find((y) => y.key === x))) || m.arcs.some((a) => a.from === key && base(a.rel) === "advmod" && NEG(m.nodes.find((x) => x.key === a.to))); };
  const part = (m) => { const root = m.arcs.find((a) => a.from == null)?.to, heads = [root, ...m.arcs.filter((a) => a.from === root && base(a.rel) === "conj").map((a) => a.to)].map((k) => m.nodes.find((n) => n.key === k)).filter((n) => n?.upos === "VERB"), got = [];
    for (const n of heads) { const h = n.key, helper = (n.markers ?? []).map((x) => m.markers.find((y) => y.key === x)).find((x) => x?.upos === "VERB"), hang = m.arcs.filter((a) => a.from === h || m.arcs.some((b) => b.from === h && b.to === a.from)).map((a) => ({ a, x: m.nodes.find((y) => y.key === a.to) })).filter(({ x }) => x);
      const leads = hang.some(({ a, x }) => (a.karaka === AWAY && a.from === h) || (["VERB", "PRON"].includes(x.upos) && small(m, x).some((w) => away.has(w)))) || hang.some(({ a, x }) => a.from === h && x.upos === "VERB" && ["xcomp", "ccomp", "advcl"].includes(base(a.rel)) && denied(m, a.to));
      const mine = helper ? of(helper.lemma) : hang.some(({ a, x }) => a.from === h && !["obj", "conj", "xcomp", "ccomp", "advcl"].includes(base(a.rel)) && x.upos !== "PUNCT" && !small(m, x).length) ? 0 : of(n.lemma), next = leads ? null : hang.find(({ a, x }) => x.upos === "VERB" && (a.from === h ? ["xcomp", "ccomp"] : ["acl"]).includes(base(a.rel))) ?? hang.find(({ a, x }) => a.from === h && x.upos === "NOUN" && ["obj", "obl"].includes(base(a.rel)) && told[`eng|${low(x.lemma)}`]?.length), then = next ? of(next.x.lemma) : 0;
      const v = leads ? 1 : mine === null || then === null ? null : mine * (1 - then) + then * (1 - mine); got.push(v === null ? null : denied(m, h) ? 1 - v : v); }
    const known = got.filter((x) => x !== null); return known.length ? known.reduce((a, b) => a + b, 0) / known.length : null; };
  for (let r = 0, moved = true; moved && r < ROUNDS; r++) { moved = false; for (const [k, senses] of Object.entries(told)) { let sum = 0, all = 0; senses.forEach((parts, i) => { const v = parts.map(part).filter((x) => x !== null); if (!v.length) return; const w = 1 / (i + 1); all += w; sum += (w * v.reduce((a, b) => a + b, 0)) / v.length; }); if (!all) continue; const now = sum / all; if (Math.abs((S.get(k) ?? -1) - now) > 1e-3) { S.set(k, now); moved = true; } } }
  return S;
}
export function against(told, word, language = "eng", S = settle(told)) { const k = `${language}|${low(word)}`; return { share: told[k]?.length ? S.get(k) ?? 0 : null, of: k }; }
/** whether a doing keeps somebody in what it is joined to by a small word ("keep them IN bondage"), as one of its meanings has it: told as something done in a state (holds: the words that say it, names-of.mjs; joined there by a small word too)
 *  that is neither ending it nor going from it ("to preserve in a certain state"; not "to end a practice", "to release from a state") */
export function keepsGoing(told, word, language, holds, S = settle(told), away = awayWords(told)) {
  return (told[`${language}|${low(word)}`] ?? []).flat().some((m) => m.nodes.some((n) => { if (n.upos !== "NOUN" || !holds.has(low(n.lemma)) || !(small(m, n).length || m.nodes.some((x) => x.upos === "ADP") /* left open at its end: "to maintain the condition of" whoever it is done to */)) return false; let k = n.key; for (let i = 0; i < m.nodes.length; i++) { const x = m.nodes.find((y) => y.key === k), a = m.arcs.find((y) => y.to === k); if (!x) return false;
    if (x.upos === "VERB") { const t = `eng|${low(x.lemma)}`, s = told[t]?.length ? S.get(t) ?? 0 : 0; return !NEG(x) && s <= UPTO; } if (a?.karaka === AWAY || small(m, x).some((w) => away.has(w))) return false; if (!a || a.from == null) return false; k = a.from; } return false; }));
}
export const side = (share) => (share === null ? null : share >= FROM ? "works_against" : share <= UPTO ? "brings_about" : "either");
