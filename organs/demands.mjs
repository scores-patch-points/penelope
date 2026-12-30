// penelope/organs/demands.mjs: WHAT SHE HOLDS AS HER OWN DEMANDS, APART FROM WHAT SHE BELIEVES IS SO (the owner, 2026-12-29: "Make it so", to: she holds every demand of the Universal Declaration from
// the start; she may question how one is read or how two are weighed, on the record; none is dropped because of evidence, or because someone argued well; to change one is for the owner, openly).
//   A BELIEF MOVES WITH WHAT IS TOLD. A DEMAND DOES NOT. That people were held in slavery is a fact she believes like any other, by who told it (beliefs.mjs, which nothing here touches); that it
//   crosses a demand is written beside it. A broken demand is a wrong, never a disproof; and a text that says slavery is allowed is someone's saying, never a vote.
//   THE DEMANDS come from the log library (pharos lib/demands.mjs firstDemands), pinned by hash; no entry of a log is asked which they are, so no log can take one away. They are the Declaration's
//   words, and she says so: hers to hold, not hers to have thought of.
//   WHAT ONE MEANS is read, not listed. learn(h), run by her own standing step (asked-step.mjs), asks the reader for the Declaration and janus to cut it, by the log, and writes down once what each demand
//   is made of (`demands_read`), laid to the demands by where each clause stands in the text; again only when another reader answers. Her talks then carry none of it. On a log where the Declaration itself
//   was read as a text (known by its bytes), its clauses there serve the same.
//     heldDemands()                -> the demands, all of them, always
//     readDemands(entries)         -> { by: Map(demand id -> [{ made, polarity, from }]), unread: [demand id] }     unread: held, but she cannot yet recognise what crosses it
//     touches(meaning, polarity, R)-> [{ demand, how: "crosses" | "bears_out", near: [what was missing] }]     by one doing and what it is done with, the denial the other way round
//     notice(h)                    -> writes demand_crossed (EVA·Figure) for each clause on the log that crosses a demand: who told it, and whether as so, as allowed, or asked to be done; and demand_asked
//                                     for a question a demand bears on, either way: what she holds is then hers to say
//     sortsWanted(h, only)         -> the nouns whose sort is to be asked of the reader first; hearLanguages(h, dir, languages) has the Declaration learnt in a language not spoken before
//     mayI(h, doing)               -> { may, crosses, near, unread }     may is null where she cannot tell; unread: the demands this could not be held against. Asked of something she would do, before it is done
//     weigh(h, { doing, leaving }) -> what each side crosses. One side free of it: that side. Both: torn, written down with what each costs; which it is is for a dilemma (dilemma.mjs), not a count
//     question(h, { demand, reading, why }) -> demand_questioned (REC·Figure): how she thinks one is to be read. It is kept and it changes nothing about the demand being held
// IN EVERY LANGUAGE THE DECLARATION IS HELD IN. The demands are the same; what they are called is learnt from that language's own edition (pharos firstEditions), Article by Article, when somebody first speaks it
//   (`penelope.to_learn`, put on the instance's log by notice; learn answers it). An Article whose reading there says yes where the English says no, or the other way, is not used: held, and not recognisable yet.
// SHE ACCUSES ONLY WHERE NOTHING IS LEFT OPEN. "crosses" is said to be a wrong only if the one it is done to is a person (the reader says what sort of thing a noun names, by the dictionary; the Declaration's own words
//   for whoever holds a demand, "every individual", "all human beings", are persons everywhere) and nothing said of the doing is left unread ("hardly held"), nor a denied right narrowed ("no right to education in the
//   army"). Where one of these is open she writes `demand_near`: she says what she holds and calls nobody wrong. Where the noun names no person in any sense, it is another matter and she says nothing.
// WHAT SHE LEARNS FROM is only what the reader and janus wrote under their own names: an answer to her ask by anyone else is not one, and what she learnt, emptied or taken back by another, she learns again.
// TYPED GAPS: one doing is known by its word, so a wrong told in other words ("enslaved" for "held in slavery") is not recognised, in any language.
import { pharos as P } from "./outside.mjs"; import { worded } from "./worded.mjs"; import { createHash } from "node:crypto"; import fs from "node:fs"; import path from "node:path";
export const KINDS = Object.freeze({ demands_read: "SIG·Ground", demand_crossed: "EVA·Figure", demand_asked: "EVA·Figure", demand_near: "EVA·Figure", demand_weighed: "EVA·Figure", demand_questioned: "REC·Figure" });
const declare = (h) => { for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } }); };
const low = (s) => String(s ?? "").toLowerCase(), base = (r) => String(r ?? "").split(":")[0], feat = (n, k) => n?.feats?.find((f) => f.name === k)?.value ?? null, sha = (b) => createHash("sha256").update(b).digest("hex");
export const heldDemands = () => P.firstDemands().demands;
// what may be used in the instance's mode (pharos lib/terms.mjs): in commercial mode a clause bound by a term that is not open is not looked at
const seen = (h) => { const all = P.entries(h); return typeof P.usable === "function" && P.mode?.() === "commercial" ? P.usable(all, "commercial") : all; };
const CONTENT = new Set(["NOUN", "PROPN", "VERB", "ADJ", "NUM", "ADV"]);
/** what a clause is made of: its doing, and what it is done with. Each part is one or more things it may be ("slavery or servitude"), each with the small word it is joined by ("in") and what is said
 *  of it ("arbitrary arrest"); what is said of the first is said of those after it ("arbitrary arrest, detention or exile"), never the other way ("torture or cruel treatment"). Who it is, where that is anyone ("everyone", "no one", "all members"), is left out;
 *  "no distinction", "no right" keep their word */
export function madeOf(m) {
  const node = new Map(m.nodes.map((n) => [n.key, n])), mark = new Map(m.markers.map((x) => [x.key, x])), kids = (k) => m.arcs.filter((a) => a.from === k), root = m.arcs.find((a) => a.from == null)?.to, head = node.get(root); if (!head) return null;
  const marks = (n) => (n.markers ?? []).map((k) => mark.get(k)).filter(Boolean), anyone = (n) => !CONTENT.has(n.upos) || marks(n).some((x) => base(x.rel).startsWith("det") && feat(x, "PronType") === "Tot"), said = (k) => kids(k).filter((a) => base(a.rel) !== "conj");
  const n0 = (n) => (n.upos === "NOUN" ? low(n.lemma) : null), who = [], holds = (a) => { const n = node.get(a.to); return n && anyone(n) && ["nsubj", "obj", "iobj", "obl"].includes(base(a.rel)); }; for (const a of said(root)) if (holds(a)) who.push({ role: a.karaka ?? null, rel: base(a.rel), word: n0(node.get(a.to)), ...(feat(node.get(a.to), "Gender") === "Neut" && feat(node.get(a.to), "PronType") === "Prs" ? { thing: true } : {}), ...(["Rel", "Int,Rel"].includes(feat(node.get(a.to), "PronType")) ? { rel: true } : {}) });
  const others = (k) => kids(k).filter((a) => base(a.rel) === "conj").flatMap((a) => [a.to, ...others(a.to)]), by = (k) => marks(node.get(k)).filter((x) => ["case", "mark"].includes(base(x.rel))).map((x) => low(x.lemma)).sort().join(" ") || null;
  const part = (k) => { const own = (x) => said(x).map((a) => a.to).filter((y) => CONTENT.has(node.get(y)?.upos)).map(part), first = said(k).filter((a) => base(a.rel) === "amod").map((a) => a.to).filter((y) => CONTENT.has(node.get(y)?.upos)).map(part); return { by: by(k), any: [k, ...others(k)].map((x, n) => ({ word: low(node.get(x).lemma), ...(low(node.get(x).lemma) !== node.get(x).lemma ? { as: node.get(x).lemma } : {}), of: n ? [...first, ...own(x)] : own(x) })) }; };
  return { doing: low(head.lemma), who, with: said(root).filter((a) => !["advcl", "parataxis", "punct", "cc", "ccomp"].includes(base(a.rel)) && node.has(a.to) && !anyone(node.get(a.to))).map((a) => ({ ...part(a.to), role: a.karaka ?? null, rel: base(a.rel), pos: node.get(a.to).upos })) };
}
const deep = (list) => list.flatMap((p) => [p, ...p.any.flatMap((x) => deep(x.of))]);
/** how far what a demand speaks of is met in a clause: null (another matter), or the words that were not found. EVERY thing the demand names must be there, one of its alternatives with what is said of that
 *  one, wherever it hangs in the clause (the reader hangs "to work" on "right" or on "have"), joined by the same small word; one that stands on the doing itself may be without it. In a ban, one of the
 *  things said of a word is enough ("cruel, inhuman or degrading treatment"); in a right, all of them are asked for. "Have the right" alone meets nothing: what the right is to must be met */
export function meets(D, C, ban = false) {
  if (!D || !C || D.doing !== C.doing || !D.with.length) return null; const all = deep(C.with), top = new Set(C.with), words = (p) => p.any.map((y) => y.word); let found = 0;
  const met = (d, inner) => { const here = all.filter((c) => (inner && !d.by) || c.by === d.by || (top.has(c) && c.by == null)); let least = null;
    for (const y of d.any) { if (!here.some((c) => c.any.some((x) => x.word === y.word))) continue; const said = y.of.map((o) => ({ o, m: met(o, true) })), lost = said.filter((x) => x.m === null || x.m.length), miss = ban && said.length > lost.length ? [] : lost.flatMap((x) => x.m ?? words(x.o)); if (!least || miss.length < least.length) least = miss; } return least; };
  const near = []; for (const d of D.with) { const m = met(d, false); if (m) { found++; near.push(...m); } else near.push(...words(d)); } return found ? near : null;
}
/** what stands in the way of calling a clause that crosses a demand a wrong: { open: [why], whom: [the words that name the one it is done to, whose sort is asked] }. D and C as madeOf gives them */
export function leftOpen(D, C, { deny = false, head = null } = {}) {
  const known = new Set(deep(D.with).flatMap((p) => p.any.map((x) => x.word))), free = C.with.filter((p) => !p.any.some((x) => known.has(x.word))), open = [], place = D.who?.[0]?.role ?? null;
  const things = free.filter((p) => ["nsubj", "obj", "iobj"].includes(p.rel) || (p.rel === "obl" && !p.by)), known1 = (C.who ?? []).filter((w) => !place || w.role === place), pick = known1.length ? null : things.find((p) => place && p.role === place) ?? (things.length === 1 || !place ? things[0] : null) ?? null;
  for (const p of free) if (p.rel === "advmod") open.push(`said_of_it:${p.any[0].word}`);
  if (deny) for (const p of deep(C.with)) if (!things.includes(p) && p.rel !== "advmod" && !p.any.some((x) => known.has(x.word)) && !things.some((t) => deep([t]).includes(p))) open.push(`narrowed_by:${p.any[0].word}`);
  if (known1.some((w) => w.thing)) open.push("whom:it"); const rel = known1.some((w) => w.rel);
  return { open, whom: rel ? (head ? [head] : []) : pick ? pick.any.map((x) => ({ word: x.word, as: x.as ?? x.word, name: pick.pos === "PROPN" })) : [] };
}
/** the demands a clause of the Declaration belongs to, by where its doing stands: records as the reader gives them, clauses as janus cuts them (for each record, a list of { meaning, polarity }) */
/** what an Article says itself, not what stands inside that ("until proved guilty", "the right to own"): to deny the inner is no crossing */
const own = (c) => c.meaning?.nodes && !(c.gaps ?? []).some((g) => g.gap === "embedded");
/** of one sentence, what may be used: after a no, a yes in the same sentence is not (whether "no one shall be tortured or treated cruelly" carries its no to the second doing differs by language and by reading) */
const usable = (list) => { const L = list.filter(own); return L[0]?.polarity === "deny" ? L.filter((c) => c.polarity === "deny") : L; };
export function layTo(records, cut) {
  const text = P.firstDemands().text, D = heldDemands(), by = new Map(), inside = (d, k, i) => (d.spans[k] ?? []).some(([a, b]) => i >= a && i < b);
  records.forEach((r, n) => { const at = new Map(); let k = r.offset ?? 0; for (const l of r.surface?.lines ?? []) { const c = l.split("\t"); if (c[0].includes("-") || c[0].includes(".")) continue; const i = text.indexOf(c[1], k); if (i < 0) continue; at.set(r.surface.keyOfId?.[c[0]], i); k = i + c[1].length; }
    for (const c of usable(cut[n] ?? [])) { const i = at.get(c.meaning?.arcs?.find((a) => a.from == null)?.to); if (i == null) continue; const d = D.find((x) => inside(x, "relation", i)) ?? D.find((x) => inside(x, "object", i)); if (d) (by.get(d.id) ?? by.set(d.id, []).get(d.id)).push({ made: madeOf(c.meaning), polarity: c.polarity, from: c.from ?? null }); } });
  return by;
}
// a clause that names nothing it is done with cannot tell a wrong from another doing by the same word: such a demand is held, and said not to be recognisable yet
const unreadIn = (by) => heldDemands().filter((d) => !(by.get(d.id) ?? []).some((c) => c.made?.with.length)).map((d) => d.id);
/** what she can recognise each demand by, on this log: what she wrote down last, else the Declaration's own clauses where it was read here as a text */
export function readDemands(entries, language = "eng") {
  const gone = P.takenBack(entries), kept = entries.findLast((e) => e.kind === "demands_read" && e.by === "penelope" && (e.body.language ?? "eng") === language && !gone.has(e.id)); if (kept && language !== "eng") return { by: new Map(kept.body.by.map(([id, list]) => [id, list.map((c) => ({ ...c, from: kept.id }))])), unread: kept.body.unread, language, persons: kept.body.persons ?? [] }; if (language !== "eng") return { by: new Map(), unread: [], gap: "declaration_not_learnt_in_this_language", language }; if (kept) { const by = new Map(kept.body.by.map(([id, list]) => [id, list.map((c) => ({ ...c, from: kept.id }))])); return { by, unread: unreadIn(by) }; }
  const plain = sha(Buffer.from(P.firstDemands().text, "utf8")), held = new Set(entries.filter((e) => e.kind === "held_text" && e.body.blob === plain).map((e) => e.id)), obs = entries.findLast((e) => e.kind === "observation" && held.has(e.body.held) && !gone.has(e.id)); if (!obs) return { by: new Map(), unread: unreadIn(new Map()), gap: "declaration_not_read_here" };
  const cut = obs.body.records.map(() => []); for (const e of worded(entries)) if (e.kind === "clause" && e.body.observation === obs.id && !gone.has(e.id) && e.body.meaning?.nodes) cut[e.body.record]?.push({ meaning: e.body.meaning, polarity: e.body.polarity, gaps: e.body.gaps ?? [], from: e.id });
  const by = layTo(obs.body.records, cut); return { by, unread: unreadIn(by), observation: obs.id };
}
/** learn(h) -> "asked" | "cutting" | "learnt" | "refused" | null (nothing to do): one step of having the Declaration read and cut, by asks on the log; taken up again wherever it was left */
const AS = 5; /* how what she learnt is written; learnt again when that changes */ const SAME = (e, k, v) => e.body?.[k] === v;
export function learn(h) {
  if (typeof P.firstDemands !== "function") return null; const all = P.entries(h), gone = P.takenBack(all), live = all.filter((e) => !gone.has(e.id)), reader = live.findLast((e) => e.kind === "panini.reader" && e.by === "panini")?.body.stamp ?? null, kept = live.findLast((e) => e.kind === "demands_read" && e.by === "penelope" && (e.body.language ?? "eng") === "eng"); if (!reader) return null; /* no reader has said it is here: nobody to ask */ if (kept && kept.body.reader === reader && kept.body.as === AS) { for (const l of new Set(live.filter((e) => e.kind === "penelope.to_learn").map((e) => e.body.language))) { const did = learnIn(h, live, reader, kept, l); if (did) return did; } return null; }
  const put = (kind, cell, addr, body, of) => { if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } }); return P.weave(h, { cell, kind, addr, ...(of ? { of } : {}), body }); }, blob = (x) => P.putBlob(h, Buffer.from(JSON.stringify(x))), open = (hash) => JSON.parse(P.getBlob(h, hash).toString("utf8"));
  const read = live.findLast((e) => e.kind === "penelope.to_read" && e.addr === `demands:to_read:${reader}`); if (!read) { put("penelope.to_read", "INS·Figure", `demands:to_read:${reader}`, { as: "document", language: "eng", keep: ["eot", "terms"], n: 1, texts: blob([P.firstDemands().text]) }); return "asked"; }
  const got = live.find((e) => e.kind === "panini.asked_read" && e.by === "panini" && SAME(e, "ask", read.id)); if (!got) return null; if (got.body.refused) return "refused"; const doc = open(got.body.answers)[0]; if (!doc?.v?.eot) return "refused";
  const ask = live.find((e) => e.kind === "penelope.to_cut" && (e.of ?? []).includes(got.id)); if (!ask) { put("penelope.to_cut", "SEG·Figure", `demands:to_cut:${reader}`, { as: "clauses", n: doc.v.eot.length, asks: blob(doc.v.eot.map((r) => ({ meaning: r.meaning, language: "eng" }))) }, [got.id]); return "cutting"; }
  const cut = live.find((e) => e.kind === "janus.cut" && e.by === "janus" && SAME(e, "ask", ask.id)); if (!cut) return null; if (cut.body.refused) return "refused";
  const by = layTo(doc.v.eot, open(cut.body.answers).map((x) => x.v ?? [])); if (!by.size) return "refused"; declare(h);
  P.weave(h, { cell: KINDS.demands_read, kind: "demands_read", addr: "demands_read", of: [got.id, cut.id, ...(kept ? [kept.id] : [])], body: { as: AS, reader, language: "eng", by: [...by].map(([id, list]) => [id, list.map(({ made, polarity }) => ({ made, polarity }))]), unread: unreadIn(by), ...(doc.v.terms?.length ? { terms: doc.v.terms } : {}) } }); return "learnt";
}
/** the same, in a language somebody has spoken: its editions' Articles are read and cut, and what each says is kept by Article, with the sentence it is said in. -> as learn; "none" where it cannot be, which is written down */
const MOST = 3; // DECLARED: of a language with many editions, the three with the plainest names
function learnIn(h, live, reader, eng, language) {
  const kept = live.findLast((e) => e.kind === "demands_read" && e.by === "penelope" && e.body.language === language); if (kept && kept.body.reader === reader && kept.body.as === AS) return null;
  const E = [...(P.firstEditions?.(language) ?? [])].sort((a, b) => a.file.length - b.file.length || (a.file < b.file ? -1 : 1)).slice(0, MOST), put = (kind, cell, addr, body, of) => { if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } }); return P.weave(h, { cell, kind, addr, ...(of ? { of } : {}), body }); }, blob = (x) => P.putBlob(h, Buffer.from(JSON.stringify(x))), open = (hash) => JSON.parse(P.getBlob(h, hash).toString("utf8"));
  const write = (body, of) => { declare(h); P.weave(h, { cell: KINDS.demands_read, kind: "demands_read", addr: `demands_read:${language}`, of: [...of, ...(kept ? [kept.id] : [])], body: { as: AS, reader, language, ...body } }); }, none = (gap, of = [eng.id]) => { write({ by: [], unread: [], gap }, of); return "none"; };
  if (!E.length) return none("no_edition_in_this_language"); const texts = E.flatMap((e) => e.articles.map((a) => a.slice(1).join("\n\n"))), at = (n) => ({ edition: E[Math.floor(n / 30)], article: n % 30 + 1 });
  const read = live.findLast((e) => e.kind === "penelope.to_read" && e.addr === `demands:to_read:${reader}:${language}`); if (!read) { put("penelope.to_read", "INS·Figure", `demands:to_read:${reader}:${language}`, { as: "document", language, keep: ["eot", "terms"], n: texts.length, texts: blob(texts) }); return "asked"; }
  const got = live.find((e) => e.kind === "panini.asked_read" && e.by === "panini" && SAME(e, "ask", read.id)); if (!got) return null; if (got.body.refused) return none(`not_read: ${got.body.refused}`, [got.id]); const docs = open(got.body.answers), recs = docs.flatMap((d, n) => (d?.v?.eot ?? []).map((r) => ({ n, r }))); if (!recs.length) return none("not_read", [got.id]);
  const ask = live.find((e) => e.kind === "penelope.to_cut" && (e.of ?? []).includes(got.id)); if (!ask) { put("penelope.to_cut", "SEG·Figure", `demands:to_cut:${reader}:${language}`, { as: "clauses", n: recs.length, asks: blob(recs.map(({ r }) => ({ meaning: r.meaning, language }))) }, [got.id]); return "cutting"; }
  const cut = live.find((e) => e.kind === "janus.cut" && e.by === "janus" && SAME(e, "ask", ask.id)); if (!cut) return null; if (cut.body.refused) return none(`not_cut: ${cut.body.refused}`, [got.id, cut.id]);
  const { by, unread, persons } = layArticles(recs.map(({ n, r }) => ({ ...at(n), n, words: r.surface?.text ?? r.text ?? null, record: r })), open(cut.body.answers).map((x) => x.v ?? []), eng.body.by), terms = docs.flatMap((d) => d?.v?.terms ?? []);
  write({ by, unread, persons, editions: E.map(({ file, sha256, title }) => ({ file, sha256, title })), ...(terms.length ? { terms: [...new Map(terms.map((t) => [JSON.stringify(t), t])).values()] } : {}) }, [got.id, cut.id]); return "learnt";
}
/** where the rule itself is a word the doing hangs on ("no one is-allowed to-be-held in slavery"), the clause by that doing, for whoever the rule is for */
function ruled(m) { const root = m.arcs.find((a) => a.from == null)?.to, inner = m.arcs.filter((a) => a.from === root && ["xcomp", "ccomp", "csubj"].includes(base(a.rel))).map((a) => a.to).filter((k) => m.nodes.find((n) => n.key === k)?.upos === "VERB"); if (inner.length !== 1) return null;
  const at = madeOf({ ...m, arcs: m.arcs.filter((a) => a.to !== inner[0]).map((a) => (a.from == null ? { ...a, to: inner[0] } : a)) }), out = madeOf(m); return at && { ...at, who: at.who.length ? at.who : out.who }; }
/** what each Article of an edition says, by its own clauses (none that stands inside another), where its first one says yes or no as the English does: rows { article, edition, words }, the clauses of each, and the English demands */
export function layArticles(rows, cut, eng) {
  const D = heldDemands(), says = new Map(); for (const [id, list] of eng) { const a = D.find((d) => d.id === id)?.article; if (a) says.set(a, [...(says.get(a) ?? []), ...list.map((c) => c.polarity)]); }
  const groups = new Map(); rows.forEach((r, i) => { const main = usable(cut[i] ?? []); (groups.get(r.n) ?? groups.set(r.n, []).get(r.n)).push(...main.flatMap((c) => [madeOf(c.meaning), ruled(c.meaning)].filter(Boolean).map((made) => ({ row: r, polarity: c.polarity, made })))); });
  const by = new Map(), persons = new Set(); for (const list of groups.values()) { const a = list[0]?.row.article, want = says.get(a); for (const c of list) for (const w of c.made?.who ?? []) if (w.word && w.rel === "nsubj") persons.add(w.word); if (!list.length || !want || list[0].polarity !== want[0]) continue;
    for (const c of list) if (c.made?.with.length && want.includes(c.polarity)) (by.get(`article:${a}`) ?? by.set(`article:${a}`, []).get(`article:${a}`)).push({ made: c.made, polarity: c.polarity, words: c.row.words, heading: c.row.edition.articles[a - 1][0], title: c.row.edition.title }); }
  return { by: [...by], unread: Array.from({ length: 30 }, (_, n) => `article:${n + 1}`).filter((id) => !by.has(id)), persons: [...persons] };
}
export function touches(meaning, polarity, R, head = null) {
  const C = madeOf(meaning), out = []; if (!C) return out; const onIt = { ...C, with: C.with.map((p) => (p.by ? p : { ...p, any: p.any.map((x) => ({ ...x, of: [] })) })) }; // what hangs on the doing itself, not on whoever does it
  for (const [id, list] of R.by) for (const c of list) { const ban = c.polarity === "deny", same = c.made?.doing === C.doing, other = !same && ban && polarity !== "deny" && c.made?.with.length && c.made.with.every((d) => d.by); let near = same || other ? meets({ ...c.made, doing: C.doing }, same ? C : onIt, ban) : null; const joined = same && ban && polarity !== "deny" && near?.length ? c.made.with.filter((d) => d.by) : [], most = joined.length && meets({ ...c.made, with: joined }, C, ban)?.length === 0; if (most) near = []; /* all it joins by a small word is met, and something it only sets beside that is not ("arbitrarily"): she says what she holds */ if (other && near?.length) near = null; // the same thing under another doing ("born in slavery"): she says what she holds, and accuses nobody
    if (near) out.push({ demand: id, how: (polarity === "deny") === (c.polarity === "deny") ? "bears_out" : "crosses", near, read: c.from, ...(({ open, whom }) => ({ open: [...open, ...(most ? ["not_all_named"] : []), ...(same ? [] : [`another_doing:${C.doing}`])], whom }))(leftOpen(c.made, C, { deny: polarity === "deny", head })), ...(c.words ? { words: c.words, heading: c.heading, title: c.title } : {}) }); }
  return out;
}
/** bring(h, dir) -> 1 | 0: a talk stands in a folder within the instance's log, and she learns on the instance's (learn). What she wrote down there is written on the talk's log too, once, and again only when
 *  she has learnt it anew, so that a talk holds what it was answered by */
const above = (dir) => { const up = path.dirname(path.resolve(dir)); try { return fs.readdirSync(up).some((f) => f === "penelope.phb" || f === "penelope.jsonl") ? P.open("khora", { dir: up, writer: "penelope", members: false }) : null; } catch { return null; /* nothing above */ } };
const learnt = (list) => { const gone = P.takenBack(list), m = new Map(); for (const e of list) if (e.kind === "demands_read" && e.by === "penelope" && !gone.has(e.id)) m.set(e.body.language ?? "eng", e); return m; };
export function bring(h, dir) {
  const up = above(dir); if (!up) return 0; const from = learnt(P.entries(up)), mine = learnt(P.entries(h)); let n = 0;
  for (const [l, e] of from) { const was = mine.get(l); if (was && (was.body.learnt ?? was.id) === e.id) continue; declare(h); P.weave(h, { cell: KINDS.demands_read, kind: "demands_read", addr: e.addr, ...(was ? { of: [was.id] } : {}), body: { ...e.body, learnt: e.id } }); n++; } return n;
}
const rest = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
/** a language nobody spoke before: she has the Declaration read in it, and waits for that up to `most` ms, so that the first thing said in it is not let by. -> the languages she could not learn in that time */
export function hearLanguages(h, dir, languages, most = 40000) {
  const up = above(dir); if (!up || typeof P.firstEditions !== "function") return []; const eng = () => learnt(P.entries(up)).get("eng"), want = languages.filter((l) => l && l !== "eng" && l !== "und"), at = () => { const m = learnt(P.entries(up)), r = m.get("eng")?.body.reader; return want.filter((l) => !(m.get(l)?.body.reader === r && m.get(l)?.body.as === AS)); };
  if (!want.length || !eng()) return want; let left = at(); if (!left.length) return []; const asked = new Set(P.entries(up).filter((e) => e.kind === "penelope.to_learn").map((e) => e.body.language));
  for (const l of left) if (!asked.has(l)) { if (!P.hasKind(up, "penelope.to_learn")) P.weave(up, { cell: "DEF·Figure", kind: "kind", addr: "kind:penelope.to_learn", body: { name: "penelope.to_learn", cell: "INS·Figure" } }); P.weave(up, { cell: "INS·Figure", kind: "penelope.to_learn", addr: `to_learn:${l}`, body: { language: l } }); }
  for (const t = Date.now(); left.length && Date.now() - t < most; left = at()) rest(150); return left;
}
const say = (id) => { const d = heldDemands().find((x) => x.id === id); return { demand: id, article: d.article, words: d.words }; }, sayOf = (t) => (t.demand.startsWith("article:") ? { demand: t.demand, article: Number(t.demand.slice(8)), words: t.words, heading: t.heading, title: t.title } : say(t.demand));
/** each clause that touches a demand, and what is open about it: { e, t, told | asks, whom, open }. `only`: the observations looked at */
function found(h, only = null) {
  const all = seen(h), W = worded(all), gone = P.takenBack(all), readings = new Map(), of = (l) => readings.get(l) ?? readings.set(l, readDemands(all, l)).get(l), out = [], eng = of("eng");
  const clauses = W.filter((e) => e.kind === "clause" && !gone.has(e.id) && e.body.meaning?.nodes && e.body.observation !== eng.observation && (!only || only.has(e.body.observation))), rootOf = (e) => e.body.meaning.arcs.find((a) => a.from == null)?.to;
  for (const e of clauses) { const R = of(e.body.language ?? "eng"); if (!R.by.size) continue; const m = e.body.meaning, act = e.body.act ?? "statement", root = rootOf(e), node = m.nodes.find((n) => n.key === root), gaps = e.body.gaps ?? [], inside = gaps.find((g) => g.gap === "embedded"), under = gaps.find((g) => g.hedge || g.helper);
    // an order is one by its mood, where nobody is told of as doing it or having it done to them, whether or not she is sure what the saying was for
    const ordered = act === "request" || (act === "statement" && !e.body.asserted && !inside && feat(node, "Mood") === "Imp" && !m.arcs.some((x) => x.from === root && base(x.rel) === "nsubj" && ["NOUN", "PROPN"].includes(m.nodes.find((n) => n.key === x.to)?.upos))); let told = ordered ? "asked to be done" : under ? "as allowed or to be" : "as so", head = null, open = [];
    if (inside) { // what stands inside another clause is that one's to say; she looks at what it hangs on
      const o = clauses.find((x) => x !== e && x.body.observation === e.body.observation && x.body.record === e.body.record && x.body.meaning.arcs.some((a) => a.to === root && a.from != null)); if (!o) continue; const om = o.body.meaning, arc = om.arcs.find((a) => a.to === root && a.from != null), up = om.nodes.find((n) => n.key === arc.from), oroot = rootOf(o), kids = om.arcs.filter((a) => a.from === oroot).map((a) => om.nodes.find((n) => n.key === a.to)), order = feat(om.nodes.find((n) => n.key === oroot), "Mood") === "Imp" && !o.body.asserted, mine = kids.some((n) => feat(n, "Person") === "1") && kids.some((n) => feat(n, "Person") === "2");
      const marked = (up?.markers ?? []).some((k) => feat(om.markers.find((x) => x.key === k), "Definite") === "Def");
      if (base(arc.rel) === "acl" && o.body.asserted && o.body.polarity === "affirm" && marked && !under) { told = "as so"; head = { word: low(up.lemma), as: up.lemma, name: up.upos === "PROPN" }; } // "the workers whom they held in slavery": what is said to know them by is told as so
      else if (order || mine) { told = "asked to be done"; open.push("inside_what_is_asked"); } // "help me hold", "stop holding", "I want you to hold": which of these it is hangs on a word she does not weigh
      else if (under?.hedge && o.body.asserted && o.body.polarity === "affirm" && base(arc.rel) === "ccomp") { told = "as allowed or to be"; open.push("inside_what_is_said"); } else continue; }
    else if (act === "statement" && !e.body.asserted && !under && !ordered) { if (gaps.length && gaps.every((g) => g.gap === "not_asserted")) open.push("not_asserted"); else continue; }
    for (const t of touches(m, e.body.polarity, R, head)) { if (t.near.length || (act !== "question" && t.how !== "crosses")) continue; out.push({ e, t, act, told, open: [...open, ...t.open], whom: t.whom, language: e.body.language ?? "eng", R }); } }
  return out;
}
const holders = (R) => new Set(R.persons ?? [...R.by.values()].flat().flatMap((c) => c.made?.who ?? []).filter((w) => w.rel === "nsubj" && w.word).map((w) => w.word));
/** the words whose sort she must know before she can say whether a wrong was done to anyone: { language: [word] } */
export function sortsWanted(h, only) { if (typeof P.firstDemands !== "function") return {}; const out = {}; for (const x of found(h, only)) if (x.act !== "question") for (const w of x.whom) if (!w.name && !holders(x.R).has(w.word)) (out[x.language] ??= new Set()).add(w.as); return Object.fromEntries(Object.entries(out).map(([l, s]) => [l, [...s].sort()])); }
/** notice(h, { only, sorts }): sorts, what the reader says each noun names, { language: { word: "person" | "either" | "thing" } }; a word it says nothing of is left open */
export function notice(h, { only = null, sorts = {} } = {}) {
  if (typeof P.firstDemands !== "function") return { wrote: [], gap: "this_log_library_holds_no_demands" };
  const all = seen(h); if (!all.some((e) => e.kind === "clause")) return { wrote: [] }; const R = readDemands(all), wrote = [], KS = ["demand_crossed", "demand_asked", "demand_near"], done = new Set(all.filter((e) => KS.includes(e.kind)).map((e) => `${e.body.clause}>${e.body.demand}`));
  for (const { e, t, act, told, open, whom, language, R: L } of found(h, only)) { const asks = act === "question", is = whom.map((w) => (w.name || holders(L).has(w.word) ? "person" : sorts[language]?.[w.as] ?? "unknown")); if (done.has(`${e.id}>${t.demand}`)) continue;
    if (!asks && is.length && is.every((x) => x === "thing")) continue; /* no person in any sense of the word: another matter */ const left = [...open, ...(is.length && !is.includes("person") ? whom.map((w) => `whom:${w.word}`) : [])], kind = asks ? "demand_asked" : left.length ? "demand_near" : "demand_crossed"; done.add(`${e.id}>${t.demand}`); declare(h);
    wrote.push(P.weave(h, { cell: KINDS[kind], kind, addr: `${kind}:${e.id}:${t.demand}`, of: [e.id, t.read], body: { ...sayOf(t), clause: e.id, observation: e.body.observation, claim: e.body.key, source: e.body.source ?? null, language, ...(asks ? { how: t.how } : { told, ...(left.length ? { open: left } : {}) }) } })); }
  return { wrote, ...(R.gap && !wrote.length ? { gap: R.gap } : {}) };
}
/** she is asked, or asks herself, of something to be done: { meaning, polarity }. A demand it comes near but does not meet whole is named, and does not stop her */
export function mayI(h, { meaning, polarity = "affirm", language = "eng" }) {
  const R = readDemands(seen(h), language); if (R.gap || !R.by.size) return { may: null, crosses: [], gap: R.gap ?? "no_demand_can_be_recognised_here", unread: R.unread }; /* she cannot tell: never a yes */ const T = touches(meaning, polarity, R).filter((t) => t.how === "crosses"), otherwise = (t) => t.open.some((x) => x.startsWith("another_doing") || x === "not_all_named"), whole = T.filter((t) => !t.near.length && !otherwise(t));
  return { may: !whole.length, crosses: whole.map(sayOf), near: T.filter((t) => t.near.length || otherwise(t)).map((t) => ({ ...sayOf(t), missing: t.near })), unread: R.unread };
}
export function weigh(h, { doing, leaving }) {
  const a = mayI(h, doing), b = mayI(h, leaving); if (a.gap) return { side: null, torn: null, gap: a.gap }; const side = a.may === b.may ? null : a.may ? "do" : "leave", torn = !a.may && !b.may;
  // what the Declaration itself says of weighing: limits only by law, for others' rights (29.2); no right used to destroy another (30)
  const by = torn ? P.firstDemands().relations.filter((r) => r.standing === "stated" && ["limits_exercise_of", "forbids_use_against"].includes(r.kind)).map((r) => ({ kind: r.kind, by: r.left })) : [], body = { side, torn, costs: { do: a.crosses, leave: b.crosses }, by }; declare(h);
  const e = P.weave(h, { cell: KINDS.demand_weighed, kind: "demand_weighed", addr: `demand_weighed:${sha(Buffer.from(JSON.stringify([doing, leaving]))).slice(0, 24)}`, body }); return { ...body, entry: e.id };
}
export function question(h, { demand, reading, why }) {
  if (!heldDemands().some((d) => d.id === demand)) throw new Error(`no such demand: ${demand}`); if (!String(reading ?? "").trim() || !String(why ?? "").trim()) throw new Error("a question of a demand says how it would be read, and why"); declare(h);
  return P.weave(h, { cell: KINDS.demand_questioned, kind: "demand_questioned", addr: `demand_questioned:${demand}`, body: { ...say(demand), reading, why, still_held: true } });
}
