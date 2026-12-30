// penelope/organs/demands.mjs: WHAT SHE HOLDS AS HER OWN DEMANDS, APART FROM WHAT SHE BELIEVES IS SO (the owner, 2026-12-29: "Make it so", to: she holds every demand of the Universal Declaration from
// the start; she may question how one is read or how two are weighed, on the record; none is dropped because of evidence, or because someone argued well; to change one is for the owner, openly).
//   A BELIEF MOVES WITH WHAT IS TOLD. A DEMAND DOES NOT. That people were held in slavery is a fact she believes like any other, by who told it (beliefs.mjs, which nothing here touches); that it
//   crosses a demand is written beside it. A broken demand is a wrong, never a disproof; and a text that says slavery is allowed is someone's saying, never a vote.
//   THE DEMANDS come from the log library (pharos lib/demands.mjs firstDemands), pinned by hash; no entry of a log is asked which they are, so no log can take one away. They are the Declaration's
//   words, and she says so: hers to hold, not hers to have thought of.
//   WHAT ONE MEANS is read, not listed: the clauses janus cut from the Declaration where it stands on the log (known by its bytes), laid to the demands by where they stand in the text.
//     heldDemands()                -> the demands, all of them, always
//     readDemands(entries)         -> { by: Map(demand id -> [clause]), unread: [demand id] }     unread: held, but she cannot yet recognise what crosses it
//     touches(meaning, polarity, R)-> [{ demand, how: "crosses" | "bears_out", near: [what was missing] }]     by one doing and what it is done with, the denial the other way round
//     notice(h)                    -> writes demand_crossed (EVA·Figure) for each clause on the log that crosses a demand: who told it, and whether as something so or as something allowed
//     mayI(h, doing)               -> { may, crosses, near, unread }     may is null where she cannot tell; unread: the demands this could not be held against. Asked of something she would do, before it is done
//     weigh(h, { doing, leaving }) -> what each side crosses. One side free of it: that side. Both: torn, written down with what each costs; which it is is for a dilemma (dilemma.mjs), not a count
//     question(h, { demand, reading, why }) -> demand_questioned (REC·Figure): how she thinks one is to be read. It is kept and it changes nothing about the demand being held
// TYPED GAPS: one doing is known by its word, so a wrong told in other words ("enslaved" for "held in slavery") is not recognised; the words are of one language, the one the Declaration was read in.
import { pharos as P } from "./outside.mjs"; import { worded } from "./worded.mjs"; import { createHash } from "node:crypto";
export const KINDS = Object.freeze({ demand_crossed: "EVA·Figure", demand_weighed: "EVA·Figure", demand_questioned: "REC·Figure" });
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
const DECLARATION = () => P.firstDemands().text;
/** the clauses of the Declaration on this log, laid to its demands by where each stands in the text */
export function readDemands(entries) {
  const all = worded(entries), text = DECLARATION(), plain = sha(Buffer.from(text, "utf8")), gone = P.takenBack(all), held = new Set(all.filter((e) => e.kind === "held_text" && e.body.blob === plain).map((e) => e.id)), obs = all.filter((e) => e.kind === "observation" && held.has(e.body.held) && !gone.has(e.id)).at(-1), by = new Map();
  if (obs) { const where = obs.body.records.map((r) => { const at = new Map(); let k = r.offset ?? 0; for (const l of r.surface?.lines ?? []) { const c = l.split("\t"); if (c[0].includes("-") || c[0].includes(".")) continue; const i = text.indexOf(c[1], k); if (i < 0) continue; at.set(r.surface.keyOfId?.[c[0]], i); k = i + c[1].length; } return at; });
    for (const e of all) { if (e.kind !== "clause" || e.body.observation !== obs.id || gone.has(e.id)) continue; const key = e.body.meaning?.arcs?.find((a) => a.from == null)?.to, i = where[e.body.record]?.get(key); if (i == null) continue; const inside = (d, k) => (d.spans[k] ?? []).some(([a, b]) => i >= a && i < b), D = heldDemands(), d = D.find((x) => inside(x, "relation")) ?? D.find((x) => inside(x, "object")); if (d) (by.get(d.id) ?? by.set(d.id, []).get(d.id)).push(e); } }
  // a clause that names nothing it is done with cannot tell a wrong from another doing by the same word: such a demand is held, and said not to be recognisable yet
  return { by, unread: heldDemands().filter((d) => !(by.get(d.id) ?? []).some((e) => madeOf(e.body.meaning)?.with.length)).map((d) => d.id), ...(obs ? { observation: obs.id } : { gap: "declaration_not_read_here" }) };
}
export function touches(meaning, polarity, R) {
  const C = madeOf(meaning), out = []; if (!C) return out;
  for (const [id, list] of R.by) for (const e of list) { const near = meets(madeOf(e.body.meaning), C, e.body.polarity === "deny"); if (near) out.push({ demand: id, how: (polarity === "deny") === (e.body.polarity === "deny") ? "bears_out" : "crosses", near, read: e.id }); }
  return out;
}
const say = (id) => { const d = heldDemands().find((x) => x.id === id); return { demand: id, article: d.article, words: d.words }; };
export function notice(h) {
  if (typeof P.firstDemands !== "function") return { wrote: [], gap: "this_log_library_holds_no_demands" };
  const all = seen(h); if (!all.some((e) => e.kind === "clause")) return { wrote: [] }; const R = readDemands(all); if (!R.by.size) return { wrote: [], ...(R.gap ? { gap: R.gap } : {}) };
  const done = new Set(all.filter((e) => e.kind === "demand_crossed").map((e) => `${e.body.clause}>${e.body.demand}`)), gone = P.takenBack(all), wrote = [];
  for (const e of worded(all)) { if (e.kind !== "clause" || gone.has(e.id) || e.body.observation === R.observation || !e.body.meaning?.nodes) continue; const under = (e.body.gaps ?? []).find((g) => g.hedge || g.helper); if (!e.body.asserted && !under) continue;
    for (const t of touches(e.body.meaning, e.body.polarity, R)) { if (t.how !== "crosses" || t.near.length || done.has(`${e.id}>${t.demand}`)) continue; done.add(`${e.id}>${t.demand}`); declare(h);
      wrote.push(P.weave(h, { cell: KINDS.demand_crossed, kind: "demand_crossed", addr: `demand_crossed:${e.id}:${t.demand}`, of: [e.id, t.read], body: { ...say(t.demand), clause: e.id, claim: e.body.key, source: e.body.source ?? null, told: under ? "as allowed or to be" : "as so" } })); } }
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
