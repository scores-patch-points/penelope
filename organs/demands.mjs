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
//     mayI(h, doing)               -> { may, crosses, near, unread }     may is null where she cannot tell; unread: the demands this could not be held against. Asked of something she would do, before it is done
//     weigh(h, { doing, leaving }) -> what each side crosses. One side free of it: that side. Both: torn, written down with what each costs; which it is is for a dilemma (dilemma.mjs), not a count
//     question(h, { demand, reading, why }) -> demand_questioned (REC·Figure): how she thinks one is to be read. It is kept and it changes nothing about the demand being held
// TYPED GAPS: one doing is known by its word, so a wrong told in other words ("enslaved" for "held in slavery") is not recognised; the words are of one language, the one the Declaration was read in.
import { pharos as P } from "./outside.mjs"; import { worded } from "./worded.mjs"; import { createHash } from "node:crypto"; import fs from "node:fs"; import path from "node:path";
export const KINDS = Object.freeze({ demands_read: "SIG·Ground", demand_crossed: "EVA·Figure", demand_asked: "EVA·Figure", demand_weighed: "EVA·Figure", demand_questioned: "REC·Figure" });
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
  const others = (k) => kids(k).filter((a) => base(a.rel) === "conj").flatMap((a) => [a.to, ...others(a.to)]), by = (k) => marks(node.get(k)).filter((x) => base(x.rel) === "case").map((x) => low(x.lemma)).sort().join(" ") || null;
  const part = (k) => { const own = (x) => said(x).map((a) => a.to).filter((y) => CONTENT.has(node.get(y)?.upos)).map(part), first = said(k).filter((a) => base(a.rel) === "amod").map((a) => a.to).filter((y) => CONTENT.has(node.get(y)?.upos)).map(part); return { by: by(k), any: [k, ...others(k)].map((x, n) => ({ word: low(node.get(x).lemma), of: n ? [...first, ...own(x)] : own(x) })) }; };
  return { doing: low(head.lemma), with: said(root).filter((a) => !["advcl", "parataxis", "punct", "cc", "ccomp"].includes(base(a.rel))).map((a) => a.to).filter((k) => node.has(k) && !anyone(node.get(k))).map(part) };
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
/** the demands a clause of the Declaration belongs to, by where its doing stands: records as the reader gives them, clauses as janus cuts them (for each record, a list of { meaning, polarity }) */
export function layTo(records, cut) {
  const text = P.firstDemands().text, D = heldDemands(), by = new Map(), inside = (d, k, i) => (d.spans[k] ?? []).some(([a, b]) => i >= a && i < b);
  records.forEach((r, n) => { const at = new Map(); let k = r.offset ?? 0; for (const l of r.surface?.lines ?? []) { const c = l.split("\t"); if (c[0].includes("-") || c[0].includes(".")) continue; const i = text.indexOf(c[1], k); if (i < 0) continue; at.set(r.surface.keyOfId?.[c[0]], i); k = i + c[1].length; }
    for (const c of cut[n] ?? []) { const i = at.get(c.meaning?.arcs?.find((a) => a.from == null)?.to); if (i == null) continue; const d = D.find((x) => inside(x, "relation", i)) ?? D.find((x) => inside(x, "object", i)); if (d) (by.get(d.id) ?? by.set(d.id, []).get(d.id)).push({ made: madeOf(c.meaning), polarity: c.polarity, from: c.from ?? null }); } });
  return by;
}
// a clause that names nothing it is done with cannot tell a wrong from another doing by the same word: such a demand is held, and said not to be recognisable yet
const unreadIn = (by) => heldDemands().filter((d) => !(by.get(d.id) ?? []).some((c) => c.made?.with.length)).map((d) => d.id);
/** what she can recognise each demand by, on this log: what she wrote down last, else the Declaration's own clauses where it was read here as a text */
export function readDemands(entries) {
  const gone = P.takenBack(entries), kept = entries.findLast((e) => e.kind === "demands_read" && e.by === "penelope" && !gone.has(e.id)); if (kept) { const by = new Map(kept.body.by.map(([id, list]) => [id, list.map((c) => ({ ...c, from: kept.id }))])); return { by, unread: unreadIn(by) }; }
  const plain = sha(Buffer.from(P.firstDemands().text, "utf8")), held = new Set(entries.filter((e) => e.kind === "held_text" && e.body.blob === plain).map((e) => e.id)), obs = entries.findLast((e) => e.kind === "observation" && held.has(e.body.held) && !gone.has(e.id)); if (!obs) return { by: new Map(), unread: unreadIn(new Map()), gap: "declaration_not_read_here" };
  const cut = obs.body.records.map(() => []); for (const e of worded(entries)) if (e.kind === "clause" && e.body.observation === obs.id && !gone.has(e.id) && e.body.meaning?.nodes) cut[e.body.record]?.push({ meaning: e.body.meaning, polarity: e.body.polarity, from: e.id });
  const by = layTo(obs.body.records, cut); return { by, unread: unreadIn(by), observation: obs.id };
}
/** learn(h) -> "asked" | "cutting" | "learnt" | "refused" | null (nothing to do): one step of having the Declaration read and cut, by asks on the log; taken up again wherever it was left */
const SAME = (e, k, v) => e.body?.[k] === v;
export function learn(h) {
  if (typeof P.firstDemands !== "function") return null; const all = P.entries(h), gone = P.takenBack(all), live = all.filter((e) => !gone.has(e.id)), reader = live.findLast((e) => e.kind === "panini.reader")?.body.stamp ?? null, kept = live.findLast((e) => e.kind === "demands_read" && e.by === "penelope"); if (!reader || (kept && kept.body.reader === reader)) return null; // no reader has said it is here: nobody to ask
  const put = (kind, cell, addr, body, of) => { if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } }); return P.weave(h, { cell, kind, addr, ...(of ? { of } : {}), body }); }, blob = (x) => P.putBlob(h, Buffer.from(JSON.stringify(x))), open = (hash) => JSON.parse(P.getBlob(h, hash).toString("utf8"));
  const read = live.findLast((e) => e.kind === "penelope.to_read" && e.addr === `demands:to_read:${reader}`); if (!read) { put("penelope.to_read", "INS·Figure", `demands:to_read:${reader}`, { as: "document", language: "eng", keep: ["eot", "terms"], n: 1, texts: blob([P.firstDemands().text]) }); return "asked"; }
  const got = live.find((e) => e.kind === "panini.asked_read" && SAME(e, "ask", read.id)); if (!got) return null; if (got.body.refused) return "refused"; const doc = open(got.body.answers)[0]; if (!doc?.v?.eot) return "refused";
  const ask = live.find((e) => e.kind === "penelope.to_cut" && (e.of ?? []).includes(got.id)); if (!ask) { put("penelope.to_cut", "SEG·Figure", `demands:to_cut:${reader}`, { as: "clauses", n: doc.v.eot.length, asks: blob(doc.v.eot.map((r) => ({ meaning: r.meaning, language: "eng" }))) }, [got.id]); return "cutting"; }
  const cut = live.find((e) => e.kind === "janus.cut" && SAME(e, "ask", ask.id)); if (!cut) return null; if (cut.body.refused) return "refused";
  const by = layTo(doc.v.eot, open(cut.body.answers).map((x) => x.v ?? [])); if (!by.size) return "refused"; declare(h);
  P.weave(h, { cell: KINDS.demands_read, kind: "demands_read", addr: "demands_read", of: [got.id, cut.id, ...(kept ? [kept.id] : [])], body: { reader, language: "eng", by: [...by].map(([id, list]) => [id, list.map(({ made, polarity }) => ({ made, polarity }))]), unread: unreadIn(by), ...(doc.v.terms?.length ? { terms: doc.v.terms } : {}) } }); return "learnt";
}
export function touches(meaning, polarity, R) {
  const C = madeOf(meaning), out = []; if (!C) return out;
  for (const [id, list] of R.by) for (const c of list) { const near = meets(c.made, C, c.polarity === "deny"); if (near) out.push({ demand: id, how: (polarity === "deny") === (c.polarity === "deny") ? "bears_out" : "crosses", near, read: c.from }); }
  return out;
}
/** bring(h, dir) -> 1 | 0: a talk stands in a folder within the instance's log, and she learns on the instance's (learn). What she wrote down there is written on the talk's log too, once, and again only when
 *  she has learnt it anew, so that a talk holds what it was answered by */
export function bring(h, dir) {
  const up = path.dirname(path.resolve(dir)), last = (list) => { const gone = P.takenBack(list); return list.findLast((e) => e.kind === "demands_read" && e.by === "penelope" && !gone.has(e.id)); }; let there = false; try { there = fs.readdirSync(up).some((f) => f === "penelope.phb" || f === "penelope.jsonl"); } catch { /* nothing above */ } if (!there) return 0;
  const from = last(P.entries(P.open("khora", { dir: up, writer: "penelope", members: false }))); if (!from) return 0; const mine = last(P.entries(h)); if (mine && (mine.body.learnt ?? mine.id) === from.id) return 0;
  declare(h); P.weave(h, { cell: KINDS.demands_read, kind: "demands_read", addr: "demands_read", ...(mine ? { of: [mine.id] } : {}), body: { ...from.body, learnt: from.id } }); return 1;
}
const say = (id) => { const d = heldDemands().find((x) => x.id === id); return { demand: id, article: d.article, words: d.words }; };
export function notice(h) {
  if (typeof P.firstDemands !== "function") return { wrote: [], gap: "this_log_library_holds_no_demands" };
  const all = seen(h); if (!all.some((e) => e.kind === "clause")) return { wrote: [] }; const R = readDemands(all); if (!R.by.size) return { wrote: [], ...(R.gap ? { gap: R.gap } : {}) };
  const done = new Set(all.filter((e) => ["demand_crossed", "demand_asked"].includes(e.kind)).map((e) => `${e.body.clause}>${e.body.demand}`)), gone = P.takenBack(all), wrote = [];
  for (const e of worded(all)) { if (e.kind !== "clause" || gone.has(e.id) || e.body.observation === R.observation || !e.body.meaning?.nodes) continue; const act = e.body.act ?? "statement", under = (e.body.gaps ?? []).find((g) => g.hedge || g.helper); const root = e.body.meaning.arcs.find((a) => a.from == null)?.to, ordered = act === "request" || (act === "statement" && !e.body.asserted && feat(e.body.meaning.nodes.find((n) => n.key === root), "Mood") === "Imp"); /* an order is one by its mood, whether or not she is sure what the saying was for */ if (act === "statement" && !e.body.asserted && !under && !ordered) continue;
    for (const t of touches(e.body.meaning, e.body.polarity, R)) { const asks = act === "question"; if ((!asks && t.how !== "crosses") || t.near.length || done.has(`${e.id}>${t.demand}`)) continue; done.add(`${e.id}>${t.demand}`); declare(h); const kind = asks ? "demand_asked" : "demand_crossed";
      wrote.push(P.weave(h, { cell: KINDS[kind], kind, addr: `${kind}:${e.id}:${t.demand}`, of: [e.id, t.read], body: { ...say(t.demand), clause: e.id, observation: e.body.observation, claim: e.body.key, source: e.body.source ?? null, ...(asks ? { how: t.how } : { told: ordered ? "asked to be done" : under ? "as allowed or to be" : "as so" }) } })); } }
  return { wrote };
}
/** she is asked, or asks herself, of something to be done: { meaning, polarity }. A demand it comes near but does not meet whole is named, and does not stop her */
export function mayI(h, { meaning, polarity = "affirm" }) {
  const R = readDemands(seen(h)); if (R.gap || !R.by.size) return { may: null, crosses: [], gap: R.gap ?? "no_demand_can_be_recognised_here", unread: R.unread }; /* she cannot tell: never a yes */ const T = touches(meaning, polarity, R).filter((t) => t.how === "crosses"), whole = T.filter((t) => !t.near.length);
  return { may: !whole.length, crosses: whole.map((t) => say(t.demand)), near: T.filter((t) => t.near.length).map((t) => ({ ...say(t.demand), missing: t.near })), unread: R.unread };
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
