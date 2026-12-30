// penelope/organs/stands-against.mjs: WHAT THE TEXTS SHE HOLDS STAND AGAINST, BY THEIR OWN SENTENCES, AND EACH OF THOSE NAMELESS (the owner, 2026-12-30: "we need to also be using all the other declarations we found"; "we need these in all the
// languages and we reason in nameless referents"). The Universal Declaration and the other twelve at one level.
//   standsAgainst(clauses, { forbids, articleOf }) -> [{ ref, at: [demand id], alias: { eng: [word] } }]     clauses: [{ id, made, polarity }], as demands.mjs madeOf makes them
//     ref     which it is: the hash of THE PLACE IT STANDS AT, the first of its places in the order the texts are held in. No word is in it, so the editions of one place in every language are of one thing, and a text added after changes no ref
//     at      every place that stands against it: the demands a saying is held against, each to be said in the speaker's own language out of that text's own edition
//     alias   words for it, for whoever must meet it in a text (the reader: the dictionary explains every language's words in English, so English is what it is met by). Nothing here or after decides by them
//   A thing is stood against where a clause bars it ("no one shall be held in slavery"), asks to be protected against it, gives being free from it, or where the text is kept as naming it so (pharos lib/core-texts.mjs forbids);
//   "without discrimination" is one more place of what is stood against elsewhere, and none by itself ("without limitation").
//   given(clauses, ...) -> [{ ref, at, alias }]     what a demand says everybody is ("born free and equal"), for whoever looks for its contrary
// NOT TAKEN: what is barred only in some way ("arbitrary arrest"), and what the same Article speaks of so ("such interference").
import { createHash } from "node:crypto"; import { brotliDecompressSync } from "node:zlib"; import { pharos as P } from "./outside.mjs";
const PUT = new Set(["hold", "subject"]), INTO = new Set(["to", "in", "under"]), KEEP = new Set(["protect", "guard"]), KIND = new Set(["act", "form", "kind", "sort", "type", "victim"]); // DECLARED, of the language the demands are read in first: how they say somebody is put into a thing, or kept from it ("separated against their will" is neither); a noun that only says "one of" ("any act of genocide"); what tells nothing off ("any", "such")
export const refOf = (...place) => `r:${createHash("sha256").update(JSON.stringify(place)).digest("hex").slice(0, 16)}`;
const inner = (x) => (KIND.has(x.word) ? x.of.filter((o) => o.by).flatMap((o) => o.any.flatMap(inner)) : [x]), ANY = new Set(["any", "all", "such"]), told = (o) => o.rel === "amod" && !o.any.every((y) => ANY.has(y.word)), plain = (x) => !x.of.some(told), under = (p) => p.any.flatMap((x) => x.of.flatMap((q) => [{ p: q, on: x }, ...under(q)]));
const gather = (hits, { slot }) => { const by = new Map(); for (const { word, id } of hits) { const n = by.get(word) ?? by.set(word, { at: [], alias: { eng: [word] } }).get(word); if (!n.at.includes(id)) n.at.push(id); } const nth = new Map(); return [...by.values()].map((n) => { const k = nth.get(n.at[0]) ?? 0; nth.set(n.at[0], k + 1); return { ref: refOf(slot, n.at[0], k), ...n }; }); };
export function standsAgainst(clauses, { forbids = [], articleOf = (id) => id } = {}) {
  const hits = [], also = [], some = new Set(), put = (x, id, to = hits) => { if (x.pos !== "NOUN") return; if (plain(x)) to.push({ word: x.word, id }); };
  for (const c of clauses) for (const { p } of c.made ? c.made.with.flatMap((p) => [{ p }, ...under(p)]) : []) for (const x of p.any) if (x.of.some((o) => told(o) || (o.rel === "nmod" && ["on", "upon", "with"].includes(o.by)))) some.add(`${articleOf(c.id)}|${x.word}`);
  for (const c of clauses) { const m = c.made; if (!m) continue; const parts = m.with.flatMap((p) => [{ p, on: { word: m.doing, pos: m.pos } }, ...under(p)]);
    if (c.polarity !== "deny") for (const { p, on } of parts) for (const x of p.any.flatMap(inner)) { if ((p.by === "against" && (on.pos !== "VERB" || KEEP.has(on.word))) || (p.by === "from" && on.pos === "ADJ")) put(x, c.id); else if (p.by === "without") put(x, c.id, also); }
    if (c.polarity === "deny" && PUT.has(m.doing)) { const into = m.with.filter((p) => p.rel === "obl" && INTO.has(p.by)); if (into.length === 1 && !m.with.some((p) => p.by && p.rel === "obl" && !into.includes(p))) for (const x of into[0].any.flatMap(inner)) put(x, c.id); } }
  for (const c of clauses) for (const { p } of c.made ? c.made.with.flatMap((p) => [{ p }, ...under(p)]) : []) if (p.by === "against" && p.any.some((x) => some.has(`${articleOf(c.id)}|${x.word}`))) for (const x of p.any) some.add(`${articleOf(c.id)}|${x.word}`); // "such interference or attacks": both are the ones told of before
  const kept = [...hits.filter((h) => !some.has(`${articleOf(h.id)}|${h.word}`)), ...forbids.map(({ thing, id }) => ({ word: thing, id }))], words = new Set(kept.map((h) => h.word));
  const order = new Map(clauses.map((c, i) => [c.id, i])); return gather([...kept, ...also.filter((h) => words.has(h.word))].sort((a, b) => (order.get(a.id) ?? 1e9) - (order.get(b.id) ?? 1e9)), { slot: "against" });
}
export const given = (clauses) => gather(clauses.filter((c) => c.polarity === "affirm" && c.made?.who.length).flatMap((c) => c.made.with.filter((p) => !p.by && p.pos === "ADJ").flatMap((p) => p.any.map((x) => ({ word: x.word, id: c.id })))), { slot: "given" });
/** WHAT EVERYBODY HAS A RIGHT TO, by the texts' own clauses ("everyone has the right to life"): given too, and `right` on it, for whoever looks for what is wished gone from somebody ("death to ...": the cessation of life) */
export const rights = (clauses) => gather(clauses.filter((c) => c.polarity === "affirm" && c.made).flatMap((c) => c.made.with.flatMap((p) => p.any).filter((x) => x.word === "right").flatMap((x) => x.of.filter((o) => o.by === "to").flatMap((o) => o.any.filter((y) => y.pos === "NOUN" && !y.of.length).map((y) => ({ word: y.word, id: c.id }))))), { slot: "right" }).map((n) => ({ ...n, right: true }));
/** every clause of every text learnt here, read in English, each under its demand's id */
export function clausesHeld(entries) {
  const gone = P.takenBack(entries), last = new Map(); for (const e of entries) if (["core_read", "demands_read"].includes(e.kind) && e.by === "penelope" && (e.body.language ?? "eng") === "eng" && !gone.has(e.id)) last.set(e.body.text ?? "udhr", e);
  const order = ["udhr", ...(P.coreTexts?.() ?? []).map((t) => t.id)]; return order.flatMap((text) => { const e = last.get(text); return !e || e.body.gap ? [] : text === "udhr" ? e.body.by.flatMap(([id, l]) => l.map((c) => ({ id, ...c }))) : JSON.parse(brotliDecompressSync(Buffer.from(e.body.by, "base64")).toString("utf8")).map((c) => ({ id: `${text}:${c.place}`, ...c })); });
}
export const forbidsHeld = () => (P.coreTexts?.() ?? []).flatMap((t) => t.demands.flatMap((d) => [d.forbids?.thing ?? []].flat().filter((x) => typeof x === "string" && !["object", "substance"].some((s) => d.forbids.sorts?.includes(s)) && !(d.forbids.to && !d.forbids.sorts)).map((thing) => ({ thing, id: d.id }))));
/** the Article a demand is of, by its place */
export const articleOf = (id) => { const d = id.startsWith("udhr:") && P.firstDemands().demands.find((x) => x.id === id); return d ? `udhr:${d.article}` : id.replace(/^([^:]+:[^.]+).*$/, "$1"); }; // regex-ok: a place's own number
/** the same, once for a log's newest reading of the texts */
let last = null; export const heldFor = (entries) => { const at = entries.findLast((e) => ["core_read", "demands_read"].includes(e.kind) && e.by === "penelope")?.id ?? null; if (!last || last.at !== at) last = { at, held: heldAgainst(entries) }; return last.held; };
/** all of it, off a log */
export const heldAgainst = (entries) => { const C = clausesHeld(entries); return { against: standsAgainst(C, { forbids: forbidsHeld(), articleOf }), given: [...given(C), ...rights(C)] }; };
