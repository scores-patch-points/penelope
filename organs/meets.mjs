// penelope/organs/meets.mjs — SHE MEETS SOMETHING, AND COMES TO EXPECT. Not only sayings happen to her (the owner, 2026-12-24: "she can experience anything, like music"). An event is a mark and its address in the
// thing met; which medium it is from is a name she keeps and never looks into. Before each event she holds a belief about what comes; meeting it moves the belief; the entry keeps both numbers. What she expects is
// the fold of those entries: nothing is kept anywhere else, so it carries from one thing to the next and can always say what it rests on.
//   met   INS·Figure   { medium, source, hearing, i, at, what, surprisalBits, movedBits }
// THE BELIEF. For what followed each run of up to `back` events: the counts met, with one pseudo-count spread as the next shorter run would have it, down to every mark the medium has being alike.
// The same recurrence at several grains as the reader's kernel/continuation.js, but mixed: a mark never met still has a chance, so a surprise is always a finite number.
// DECLARED, typed in: BACK = 4, one pseudo-count. TYPED GAPS: one strand of events (what sounds together is put in an order by whoever hands it over); nothing here says what it is like, or whether it is good.
import { pharos as P } from "./outside.mjs";
export const BACK = 4;
const KIND = "met", CELL = "INS·Figure", key = (a) => JSON.stringify(a);

/** makeExpecting({ possible, back }) -> the belief alone, pure: chance(run, what), meet(run, what), all(run) */
export function makeExpecting({ possible, back = BACK } = {}) {
  if (!Number.isInteger(possible) || possible < 1) throw new TypeError("makeExpecting: how many marks the medium has must be said");
  const tables = Array.from({ length: back + 1 }, () => new Map()), run = (r, k) => (k ? key(r.slice(-k)) : ""), depth = (r) => Math.min(back, r.length);
  const chance = (r, what) => { let p = 1 / possible; for (let k = 0; k <= depth(r); k++) { const t = tables[k].get(run(r, k)); if (t) p = ((t.counts.get(what) ?? 0) + p) / (t.n + 1); } return p; };
  const seen = (r) => [...(tables[0].get("")?.counts.keys() ?? [])];
  return {
    chance, seen,
    meet(r, what) { for (let k = 0; k <= depth(r); k++) { const c = run(r, k), t = tables[k].get(c) ?? tables[k].set(c, { n: 0, counts: new Map() }).get(c); t.n++; t.counts.set(what, (t.counts.get(what) ?? 0) + 1); } },
    /** every mark met so far with its chance after this run, likeliest first; `new` is the chance of one never met */
    all(r) { const list = seen(r).map((what) => ({ what, chance: chance(r, what) })).sort((a, b) => b.chance - a.chance || (key(a.what) < key(b.what) ? -1 : 1)); return { list, new: Math.max(0, 1 - list.reduce((s, x) => s + x.chance, 0)) }; },
  };
}
/** how far one event moved her, in bits: from what she expected after this run before it, to what she would expect there now (KL of after from before) */
function moved(E, r, what, possible) {
  const marks = E.seen(r), known = marks.includes(what) ? marks : [...marks, what], before = known.map((m) => E.chance(r, m)); E.meet(r, what); const after = known.map((m) => E.chance(r, m));
  let kl = known.reduce((s, _, i) => s + after[i] * Math.log2(after[i] / before[i]), 0); const b = 1 - before.reduce((x, y) => x + y, 0), a = 1 - after.reduce((x, y) => x + y, 0);
  if (possible > known.length && a > 0 && b > 0) kl += a * Math.log2(a / b);
  return Math.max(0, kl);
}
/** what she has met of a medium, hearing by hearing, each in its own order (they are written many at once, so the log's order says nothing) */
function past(h, medium) {
  const runs = new Map(); for (const e of P.entries(h)) if (e.kind === KIND && e.body.medium === medium) { const id = key([e.body.source, e.body.hearing]); (runs.get(id) ?? runs.set(id, []).get(id)).push(e); }
  return [...runs.values()].map((r) => r.sort((a, b) => a.body.i - b.body.i));
}
const learnt = (hearings, possible, back) => { const E = makeExpecting({ possible, back }); for (const r of hearings) r.forEach((e, i) => E.meet(r.slice(Math.max(0, i - back), i).map((x) => x.body.what), e.body.what)); return E; };
/** meets(h, { medium, possible, source, events: [{ at, what }] }) -> the entries written, one for each event, in order */
export function meets(h, { medium, possible, source, events, back = BACK } = {}) {
  if (!medium || !source || !Array.isArray(events)) throw new TypeError("meets: a medium, a source and its events are needed");
  if (!events.length) return [];
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const before = past(h, medium), E = learnt(before, possible, back), hearing = before.filter((r) => r[0].body.source === source).length + 1, run = [];
  P.weaveMany(h, events.map(({ at, what }, i) => {
    const r = run.slice(-back), surprisalBits = -Math.log2(E.chance(r, what)), movedBits = moved(E, r, what, possible); run.push(what);
    return { cell: CELL, kind: KIND, addr: `${KIND}:${medium}:${source}:${hearing}:${i}`, of: [], body: { medium, source, hearing, i, at, what, surprisalBits, movedBits } };
  }));
  return past(h, medium).find((r) => r[0].body.source === source && r[0].body.hearing === hearing);
}
/** expects(h, { medium, possible, after }) -> what she expects after this run, and what it rests on: every event that followed the longest part of the run she has met before */
export function expects(h, { medium, possible, after = [], back = BACK } = {}) {
  const hearings = past(h, medium), rests = []; let deep = 0;
  for (const r of hearings) r.forEach((e, i) => { let k = 0; while (k < back && k < i && k < after.length && key(r[i - 1 - k].body.what) === key(after.at(-1 - k))) k++; if (k > deep) { deep = k; rests.length = 0; } if (k === deep) rests.push(e.id); });
  return { ...learnt(hearings, possible, back).all(after), back: deep, rests };
}
