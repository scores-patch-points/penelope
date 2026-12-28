// penelope/eval/standing/standing.mjs — A THING IN ONE WORK IS A THING IN ANOTHER. Pure: no log, no clock, no file. A referent is lent inside one work (organs/entity.mjs); this says when two works' referents
// are one, by the company they keep and never by a spelling: it is handed links (janus.link), which carry no name of what fills a slot, and it asks for none.
//   COMPANY   the slots a referent fills: a doing's alias key and the role in it.       TIE   over the slots two referents both fill, the sum of how surprising each slot is
//   ONE       each is the other's best, and its lead over the best rival on either side is larger than any lead found when the slots are dealt again inside each work. A rival as good is silence:
//             two databases listed together keep the same company, and so neither is called one with either
// SAMENESS NEVER CHAINS (owner, 2026-11-30): every pair stands by itself. SAME KIND IS NOT SAME THING: organs/kind.mjs says the first, and nothing here reads it.
// IT FAILED ITS TEST (RESULT.md: 29 right of 84), so no stage calls it and nothing it says goes on the log. DECLARED: DEALS deals; a pair needs MIN shared slots. What it is worth is in eval/standing/RESULT.md.
import { dealer, idOf } from "../../organs/form.mjs"; import { slotKey } from "../../organs/kind.mjs";
export const DEALS = 20, MIN = 2;
/** companyOf(links) → Map(work → Map(referent → Set(slot))). A pointing word whose referent is open says nothing of anyone's company */
export function companyOf(links) { const W = new Map();
  for (const { body: b } of links) for (const s of b.slots) { if (s.open || !s.referent) continue; const w = W.get(b.doc) ?? W.set(b.doc, new Map()).get(b.doc), c = w.get(s.referent) ?? w.set(s.referent, new Set()).get(s.referent); c.add(`${b.doing.alias_key}@${slotKey(s)}`); }
  return W; }
/** surprise(company) → what one slot is worth: the log of how many referents there are over how many fill it */
export function surprise(W) { const n = new Map(); let N = 0; for (const w of W.values()) for (const c of w.values()) { N++; for (const k of c) n.set(k, (n.get(k) ?? 0) + 1); } return (k) => Math.log(N / (n.get(k) ?? 1)); }
/** leads(A, B, worth) → [{ a, b, tie, lead, on }]: the pairs that are each other's best, with how far ahead of the best rival on either side */
export function leads(A, B, worth, min = MIN) {
  const at = new Map(); for (const [b, c] of B) for (const k of c) (at.get(k) ?? at.set(k, []).get(k)).push(b);
  const best = new Map(), see = (side, id, other, tie) => { const k = side + id, x = best.get(k) ?? best.set(k, { to: null, tie: 0, next: 0 }).get(k); if (tie > x.tie) { x.next = x.tie; x.tie = tie; x.to = other; } else if (tie > x.next) x.next = tie; }, ties = [];
  for (const [a, c] of A) { const t = new Map(); for (const k of c) for (const b of at.get(k) ?? []) { const x = t.get(b) ?? t.set(b, { tie: 0, on: [] }).get(b); x.tie += worth(k); x.on.push(k); } for (const [b, x] of t) { see("a", a, b, x.tie); see("b", b, a, x.tie); ties.push({ a, b, ...x }); } }
  return ties.filter((x) => { const p = best.get("a" + x.a), q = best.get("b" + x.b); return x.on.length >= min && p.to === x.b && q.to === x.a && x.tie > p.next && x.tie > q.next; }).map((x) => ({ ...x, lead: x.tie - Math.max(best.get("a" + x.a).next, best.get("b" + x.b).next) })); }
/** the slots of one work dealt again among its referents, each keeping how many it has */
function dealt(A, r) { const all = [...A.values()].flatMap((c) => [...c]); for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } let i = 0; return new Map([...A].map(([id, c]) => [id, new Set(all.slice(i, (i += c.size)))])); }
/** standingOf(links, { seed }) → [{ one, referents, works, tie, lead, line, on }] */
export function standingOf(links, { seed, deals = DEALS, min = MIN, pairs = null } = {}) {
  if (!seed) throw new TypeError("typed gap: the null is dealt: a seed is needed"); const W = companyOf(links), worth = surprise(W), works = [...W.keys()].sort(), out = [];
  for (const [x, y] of pairs ?? works.flatMap((w, i) => works.slice(i + 1).map((v) => [w, v]))) { const A = W.get(x), B = W.get(y); if (!A || !B) continue; const found = leads(A, B, worth, min); if (!found.length) continue;
    const r = dealer(`${seed}|${x}|${y}`); let line = 0; for (let i = 0; i < deals; i++) for (const l of leads(dealt(A, r), dealt(B, r), worth, min)) if (l.lead > line) line = l.lead;
    for (const f of found) if (f.lead > line) { const referents = [f.a, f.b].sort(); out.push({ one: idOf(`standing|${referents.join("|")}`), referents, works: [x, y], tie: f.tie, lead: f.lead, line, on: f.on.sort() }); } }
  return out; }
