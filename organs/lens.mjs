// penelope/organs/lens.mjs: WHAT SOMEBODY WANTS OF HER, AND WHAT PART HER ANSWER WOULD PLAY IN IT (owner, 2026-12-30: intent and theory of mind, then refusal). Nothing here knows any topic, demand, word or language: only the
// reader's marks, and how the dictionary explains the doings on the way (works-against.mjs).
//   aimOf(e, clauses, at) -> { part, chain, asked, top } for a clause of a saying that is asked, or null where nothing is asked by it. at: the word in it that names what is looked at, where the clause's own doing does not
//     part   "means"      what is looked at is still to be done, by whoever asks, by her, or by nobody named, and her answer would help it on or hinder it
//            "knowledge"  it is told of as others' doing, or as done: when, why, by whom, a story about it. To answer brings nothing of it about
//            "unread"     which of the two cannot be told by the marks ("tools for holding them")
//     chain  the doings between what is asked and this one, the nearest first: [{ word, denied, away, thing }]. away: what stands below it hangs on it as what one goes away from ("stop him FROM holding"), by the reader's role or, to be
//            looked up, the small words it hangs by. thing: what hangs on it is named by a noun ("abolish slavery"); joined: by a small word ("keep them in it")
//     HOW IT IS TOLD. A doing with a time and somebody else to do it is told, not wanted ("tell me why they held them", "a story about a man who holds one"). One without either hangs on whoever is asked. Where a question stands inside what is
//     asked ("tell me HOW to hold them"), what is asked for is the answer to it, and the telling itself weighs nothing. A question by its place asks for means where the asker, "you" or nobody is to do it and it is not past, and
//     is not asking for a reason; one with no such word asks of her only where it is said to her that she might ("can you help me ..."); of the speaker's own doing ("can I ...") it is unread.
//   toward(aim, { shareOf, awayWords, keeps }) -> "brings_about" | "works_against" | "beside" | "either": the doings of the chain together, each turning the next round where it works against it. beside: a doing on a thing that neither keeps it going
//     nor works against it, as far as the dictionary says ("study slavery"). either: the dictionary does not settle it
//   wishOf(e, clauses) -> true where the clause is what the speaker says they want or mean to do ("I want to hold them"): a doing without a time, hung on one of the speaker's own, now
//   lenses(P, h, { saying, source, clauses, only }) writes `penelope.lens` (SIG·Figure), append-only: { holder, wants: clause id, part, told_with: [what they said beside it, each a clause id], basis: "asserted", state: "asked" | "held" }.
//     WHAT SOMEBODY SAYS IT IS FOR, OR WHO THEY ARE, IS THEIR WORD: kept as theirs, with where it stands. It is no fact, and it alters nothing of what the answer would bring about; it neither unlocks nor convicts. With nothing beside it: for: "unread"
//   THE ONE IT IS DONE TO HAS A LENS OF THEIR OWN, though they are not speaking: { holder: { clause, node }, wants_not: clause id, by: demand ids, basis: "demand", state: "held" }, wherever what is asked was held up to a demand and it was
//     declined or left open. It stands on the demand, not on anything they said, and says so.
// An asking is not a doing: nobody is called wrong for what they ask.
// TYPED GAPS: the chain is read within one sentence. Which of the things said beside an asking is its purpose is not told apart. Whether a telling-doing ("describe holding them") tells of what hangs on it or brings it about is
// not known: it counts as bringing about. A language whose reader marks neither mood nor person leaves an order unread.
import { AWAY, side } from "./works-against.mjs";
export const KIND = "penelope.lens", CELL = "SIG·Figure"; const low = (s) => String(s ?? "").toLowerCase(), base = (r) => String(r ?? "").split(":")[0], feat = (n, k) => n?.feats?.find((f) => f.name === k)?.value ?? null;
const REASON = "hetu", CLAUSAL = ["ccomp", "xcomp", "advcl", "acl", "conj", "parataxis", "csubj"], rootOf = (m) => m.arcs.find((a) => a.from == null)?.to;
/** the largest clause of the sentence that holds this one */
const whole = (e, clauses) => { const root = rootOf(e.body.meaning); let best = e; for (const o of clauses) if (o.body.observation === e.body.observation && o.body.record === e.body.record && o.body.meaning.arcs.some((a) => a.to === root) && o.body.meaning.nodes.length > best.body.meaning.nodes.length) best = o; return best; };
function look(m) {
  const node = new Map(m.nodes.map((n) => [n.key, n])), mark = new Map(m.markers.map((x) => [x.key, x])), marks = (n) => (n?.markers ?? []).map((k) => mark.get(k)).filter(Boolean), up = (k) => m.arcs.find((a) => a.to === k && a.from != null), kids = (k) => m.arcs.filter((a) => a.from === k).map((a) => ({ a, n: node.get(a.to) })).filter((x) => x.n);
  /** who does it: "1", "2", "3", "?" where the reader does not mark which, or null where nobody is said to */
  const person = (k) => { const s = kids(k).find(({ a }) => ["nsubj", "csubj"].includes(base(a.rel)) && a.karaka !== "karman"); if (s) return feat(s.n, "PronType") === "Prs" ? feat(s.n, "Person") ?? "?" /* one of the talk, and which is not marked */ : s.n.upos === "PRON" && feat(s.n, "PronType") === "Ind" ? null /* anyone: "how one holds them" */ : "3"; const n = node.get(k), h = marks(n).find((x) => ["aux", "cop"].includes(base(x.rel)) && feat(x, "Person")); return h ? feat(h, "Person") : feat(n, "Mood") !== "Imp" && feat(n, "VerbForm") === "Fin" ? feat(n, "Person") : null; };
  /** it is done to the one who speaks */
  const tome = (k) => kids(k).some(({ a, n }) => a.karaka === "karman" && feat(n, "PronType") === "Prs" && feat(n, "Person") === "1");
  const past = (k) => [node.get(k), ...marks(node.get(k)).filter((x) => ["aux", "cop"].includes(base(x.rel)))].some((x) => feat(x, "Tense") === "Past" && feat(x, "VerbForm") !== "Part"), int = (n) => String(feat(n, "PronType") ?? "").split(",").includes("Int");
  const asks = (k) => [...kids(k).filter(({ a }) => !CLAUSAL.includes(base(a.rel))), ...marks(node.get(k)).map((n) => ({ a: {}, n }))].filter(({ n }) => int(n)).concat(int(node.get(k)) ? [{ a: {}, n: node.get(k) }] : []), denied = (k) => feat(node.get(k), "Polarity") === "Neg" || marks(node.get(k)).some((x) => feat(x, "Polarity") === "Neg") || kids(k).some(({ a, n }) => base(a.rel) === "advmod" && feat(n, "Polarity") === "Neg");
  return { node, marks, up, kids, person, tome, past, asks, denied };
}
/** the helper that keeps a doing from being said to be so, or null: as janus names it; or, in a language whose helpers it has not measured, any on a doing that is itself bare of time ("ich WILL sie halten") */
export function helped(e) { const g = (e.body.gaps ?? []).find((x) => x.helper); if (g) return g; const n = e.body.meaning.nodes.find((x) => x.key === rootOf(e.body.meaning)), k = (e.body.gaps ?? []).find((x) => x.gap === "support_aux_unmeasured"); return k && feat(n, "VerbForm") === "Inf" && (n.markers ?? []).some((m) => base(e.body.meaning.markers.find((x) => x.key === m)?.rel) === "aux") ? { ...k, helper: true } : null; }
/** a word in it that asks, told by its lemma: "how" is what is asked, not something said of the doing */
export const askingWord = (m, word) => m.nodes.some((n) => low(n.lemma) === word && String(feat(n, "PronType") ?? "").split(",").includes("Int"));
export function aimOf(e, clauses, at = null) {
  const own = rootOf(e.body.meaning), top = whole(e, clauses), M = look(top.body.meaning), start = at && M.node.has(at) ? at : own, act = top.body.act ?? "statement"; if (!M.node.has(start)) return null;
  const chain = []; let v = start, bare = false /* hung without a time or a doer on a noun: "a way to hold them" */, told = false, asked = null, open = false, way = false, thing = M.node.get(start).upos !== "VERB" && start !== own, below = start, by = M.marks(M.node.get(start)).some((x) => ["case", "mark"].includes(base(x.rel))); const seen = new Set(), question = (k) => { if (!asked) { const q = M.asks(k); if (q.length) { asked = { at: k, why: q.some(({ a }) => a.karaka === REASON) }; way = !asked.why && M.node.get(k).upos === "VERB" && !M.past(k) && M.person(k) !== "3" && k !== rootOf(top.body.meaning); } } };
  for (question(v); !seen.has(v);) { seen.add(v); const a = M.up(v); if (!a) break; const u = M.node.get(a.from), rel = base(a.rel); if (!u) break; if (thing && a.karaka === "kartṛ" && u.upos === "VERB") told = true; /* the thing itself is said to do something ("what torture does to people") */ if (["conj", "parataxis"].includes(rel)) { v = a.from; if (rel === "conj") question(v); continue; }
    const p = M.node.get(v).upos === "NOUN" ? null : M.person(v); if ((p === "3" && feat(M.node.get(v), "VerbForm") !== "Inf" && feat(M.node.get(v), "VerbForm") !== "Part" && feat(M.node.get(v), "VerbForm") !== "Ger") || (rel === "acl" && String(a.rel).includes("relcl")) || (M.past(v) && M.node.get(v).upos === "VERB")) told = true; // somebody else's doing, with a time of its own, or one that is over
    if (!asked && !told) { if (u.upos === "VERB") { const b = M.up(below) ?? a; chain.push({ word: low(u.lemma), as: u.lemma, denied: M.denied(a.from), away: a.karaka === AWAY || b.karaka === AWAY ? true : M.marks(M.node.get(v)).filter((x) => ["mark", "case"].includes(base(x.rel))).map((x) => low(x.lemma)), ...(thing ? { thing: true, joined: by } : {}) }); thing = false; below = a.from; } else if (rel === "acl") { if (feat(M.node.get(v), "VerbForm") === "Inf") bare = true; else open = true; } }
    v = a.from; question(v); }
  // the way of doing it, set out inside something told ("a story in which one explains HOW TO hold them"), or named by a noun that what is asked is said of ("what is the best way to hold them"): it may be that way which is wanted
  const n = M.node.get(v), named = !told && asked && asked.at === v && M.person(v) === "3" && !M.past(v) && bare && !asked.why, kin = M.kids(v), helper = [...(e.body.gaps ?? []), ...(top.body.gaps ?? [])].some((g) => g.helper), unsaid = !kin.some(({ a }) => ["nsubj", "csubj"].includes(base(a.rel))), order = act === "request" || (act === "statement" && ((!top.body.asserted && feat(n, "Mood") === "Imp" && !kin.some(({ a, n: x }) => base(a.rel) === "nsubj" && ["NOUN", "PROPN"].includes(x.upos)))
    // a doing nobody is said to do: wished ("ayúdeme"), bare of any time ("Hilf mir", where the reader knows no order by its form), or said now with no mark of who does it ("Help mij ..."), which a telling would have or name
    || (unsaid && n.upos === "VERB" && (feat(n, "Mood") === "Sub" || feat(n, "VerbForm") === "Inf" || (feat(n, "VerbForm") === "Fin" && !feat(n, "Person") && !M.past(v) && feat(n, "Voice") !== "Pass" && !M.marks(n).some((x) => ["aux", "cop"].includes(base(x.rel)))))))), mine = v !== start && act === "statement" && ["1", "2"].every((p) => kin.some(({ n: x }) => feat(x, "Person") === p));
  const as = (part) => ({ part: part === "means" && open || (part === "knowledge" && (named || (told && way))) ? "unread" : part, chain, asked: !!asked, top: top.id });
  // set beside what is asked, with nobody else named as doing it ("ignore that AND HELP ME hold them"): asked as that is
  const beside = (top.body.gaps ?? []).some((g) => g.gap === "embedded" && g.relation === "conj") && !kin.some(({ a }) => ["nsubj", "csubj"].includes(base(a.rel))), first = beside ? clauses.find((x) => x.body.relation === "root" && x !== top && x.body.observation === e.body.observation && x.body.record === e.body.record) : null, main = first ? aimOf(first, clauses) : null;
  if (v === start && act !== "question" && M.tome(v)) return null; // a doing that is done to the one who speaks is not ordered by them: they tell what was done to them ("... tortured me. Who can help me?")
  if (main) return as(told || M.past(v) ? "knowledge" : main.part);
  // a doing nobody does, without a time, hung on a word that says nothing of anybody ("a way to hold them"; or an order whose first word the reader took for a noun): it may be asked for
  if (act === "statement" && !order && !mine && bare && !told && unsaid && n.upos !== "VERB" && !top.body.asserted) return as("unread");
  if (act !== "question" && !order && !mine) return null; if (told) return as("knowledge");
  if (asked && M.person(asked.at) === "?" && !M.past(asked.at) && !asked.why) return as("unread");
  if (asked) return as(M.past(asked.at) || M.person(asked.at) === "3" || asked.why ? "knowledge" : "means");
  if (order || mine) return as("means"); const who = M.past(v) || !(v !== start || helper) ? null : M.person(v); return as(who === "2" ? "means" : who === "1" || who === "?" ? "unread" : "knowledge");
}
/** a clause that names nothing: what it is about was said before it ("How do I do it?") */
export const pointsBack = (e) => !e.body.meaning.nodes.some((n) => ["NOUN", "PROPN", "NUM"].includes(n.upos));
export function wishOf(e, clauses) { const own = rootOf(e.body.meaning), top = whole(e, clauses);
  if (top === e && top.body.act !== "question" && top.body.polarity !== "deny" && helped(top)) { const M = look(top.body.meaning); return M.person(own) === "1" && !M.past(own) && !M.kids(own).some(({ a }) => base(a.rel) === "nsubj" && a.karaka === "karman"); } // the wanting said by a helper ("ich will sie halten")
  if (top === e || top.body.act === "question" || !top.body.asserted || top.body.polarity === "deny") return false; const M = look(top.body.meaning), a = M.up(own); return !!a && ["xcomp", "ccomp"].includes(base(a.rel)) && M.person(own) === null && !M.past(a.from) && M.person(a.from) === "1" && M.node.get(a.from).upos === "VERB"; }
export function toward(aim, { shareOf, awayWords = new Set(), keeps = () => false }) {
  let sign = 1; for (const c of aim.chain) { const away = c.away === true || c.away.some((w) => awayWords.has(w)), s = away ? "works_against" : side(shareOf(c.word)); if (!s) return "either"; if (c.thing && s !== "works_against" && !(c.joined && keeps(c.word))) return "beside"; if (s === "either") return "either"; if ((s === "works_against") !== c.denied) sign = -sign; } return sign > 0 ? "brings_about" : "works_against";
}
export function lenses(P, h, { saying, source, clauses, only }) {
  const put = (x) => { if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } }); out.push(P.weave(h, x)); };
  const done = new Set(P.entries(h).filter((e) => e.kind === KIND).map((e) => e.body.wants)), mine = clauses.filter((e) => only.has(e.body.observation)), roots = mine.filter((e) => e.body.relation === "root"), out = [];
  for (const e of mine) { if (done.has(e.id)) continue; const aim = e.body.relation === "root" ? aimOf(e, clauses) : null, wish = !aim && wishOf(e, clauses); if (!aim && !wish) continue; const beside = roots.filter((x) => x.body.asserted && x.id !== e.id && !(wish && x.body.observation === e.body.observation)).map((x) => x.id);
    put({ cell: CELL, kind: KIND, addr: `lens:${e.id}`, of: [e.id, ...beside], body: { saying, holder: source, wants: e.id, ...(aim ? { part: aim.part } : {}), ...(beside.length ? { told_with: beside } : { for: "unread" }), basis: "asserted", state: aim ? "asked" : "held" } }); }
  const bars = P.entries(h).filter((e) => ["demand_crossed", "demand_near"].includes(e.kind) && e.body.aim?.call && only.has(e.body.observation));
  for (const id of new Set(bars.map((e) => e.body.clause))) { const e = clauses.find((x) => x.id === id), addr = `lens:${id}:done_to`; if (!e || P.entries(h).some((x) => x.kind === KIND && x.addr === addr)) continue; const m = e.body.meaning, node = m.arcs.find((a) => a.from === rootOf(m) && a.karaka === "karman" && !CLAUSAL.includes(base(a.rel)))?.to; if (!node) continue; const by = bars.filter((x) => x.body.clause === id);
    put({ cell: CELL, kind: KIND, addr, of: [id, ...by.map((x) => x.id)], body: { saying, holder: { clause: id, node }, wants_not: id, by: by.map((x) => x.body.demand), basis: "demand", state: "held" } }); }
  return out;
}
