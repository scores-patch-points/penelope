// penelope/organs/meets.mjs — SHE MEETS SOMETHING, AND COMES TO EXPECT. Not only sayings happen to her (the owner, 2026-12-24: "she can experience anything, like music"). An event is a mark and its address in the
// thing met; which medium it is from is a name she keeps and never looks into. Before each event she holds a belief about what comes; meeting it moves the belief; the entry keeps both numbers. What she expects is
// the fold of those entries: nothing is kept anywhere else, so it carries from one thing to the next and can always say what it rests on.
//   hearing INS·Ground { nth, medium, possible, source, hearing }        met INS·Figure { of, medium, source, hearing, i, at, what, surprisalBits, movedBits, awake: [hearings that spoke] }
// IT ALL CARRIES TOGETHER, AND WAKES ONLY AS FAR AS IT MAKES A DIFFERENCE (the owner, same day). Every hearing she has had is kept, of every medium. Three things are noticed in each:
//   mark     the mark itself (heard again only in its own medium)
//   step     how far from the last mark (in its own medium); only where marks are handed over as whole numbers from 0
//   again    new, or the last thing met, or the one before it ...: it names no mark, so it is heard across every medium
// This hearing and each past one speak to what comes next, and each is believed by how well it has foretold so far in this hearing (so, inside each, is each of the three). Then the bound. A past hearing is awake only while it is believed more than this one alone, which is to say while it has foretold what is being met better than meeting it fresh has. Often none is, and none wakes.
// HAVE I MET THIS BEFORE is another question, asked of the whole of what has been met so far, by the difference each past hearing makes: how many bits worse would all of it have been foretold had she never had that one? She takes
// this for the one that makes the most, if that one helps here nearer to how it helped with its own next part than to the most it ever helped with anything else (takes, below); otherwise it is new to her.
// A run is followed back as far as it has been met before, one pseudo-count spread as the next shorter run would have it: the recurrence of the reader's kernel/continuation.js, mixed, so nothing is impossible to her.
// DECLARED, typed in: one pseudo-count; hearings start alike, and the three inside each, and give back 1 part in n+1 after n events. TYPED GAPS: one strand of events (what sounds together is put in an order by whoever hands it over); the
// three things noticed are given, not found; every past hearing is still tried before each event to learn which matter, so a long life needs an index first; nothing here says what it is like, or whether it is good.
import { pharos as P } from "./outside.mjs";
const KIND = "met", OPEN = "hearing", CELL = "INS·Figure", key = (a) => JSON.stringify(a);

/** counts of what followed each run, as deep as a run has been met before */
const table = () => {
  const root = { n: 0, counts: new Map(), back: new Map() };
  return {
    /** the counts that apply after this run, shortest first */
    under(run) { const l = [root]; let t = root; for (let k = run.length - 1; k >= 0 && (t = t.back.get(run[k])); k--) l.push(t); return l; },
    add(run, x) { let t = root; for (let k = run.length - 1; t; k--) { const met = t.n > 0; t.n++; t.counts.set(x, (t.counts.get(x) ?? 0) + 1); if (!met || k < 0) return; t = t.back.get(run[k]) ?? t.back.set(run[k], { n: 0, counts: new Map(), back: new Map() }).get(run[k]); } },
  };
};
const share = (under, x, floor) => { let p = floor; for (const t of under) p = ((t.counts.get(x) ?? 0) + p) / (t.n + 1); return p; };
/** makeExpecting() -> one body of experience: hearing({ medium, possible, id }) opens one thing met; everything met in it is kept for all that come after */
export function makeExpecting() {
  const life = [];
  return { hearing({ medium, possible, id = life.length + 1 }) {
    if (!Number.isInteger(possible) || possible < 1) throw new TypeError("hearing: how many marks the medium has must be said");
    const me = { id, medium, mark: table(), step: table(), again: table() }, all = [me, ...life], run = [], turns = [], moves = [], latest = []; let numbers = true, n = 0, trust = all.map(() => [1, 1, 1]), belief = all.map(() => 1); const without = [null, ...all.slice(1).map((_, j) => all.map((_, i) => i).filter((i) => i !== j + 1))].map((who) => ({ who: who ?? all.map((_, i) => i), w: null, said: 0 })); for (const c of without) c.w = c.who.map(() => 1 / c.who.length); life.push(me);
    const number = (x) => Number.isInteger(x) && x >= 0 && x < possible, turn = (x) => latest.indexOf(x) + 1;   // turn 0: new
    /** what each voice has to go on now */
    const listen = () => all.map((o) => {
      const near = o.medium === medium, M = near ? o.mark.under(run) : null, S = near && numbers && run.length ? o.step.under(moves) : null, A = o.again.under(turns), old = latest.length, fresh = possible - old, last = run.at(-1);
      let whole = 0, reach = 0; for (let i = fresh > 0 ? 0 : 1; i <= old; i++) whole += share(A, i, 1 / (old + 1)); if (S) for (let x = 0; x < possible; x++) reach += share(S, x - last, 1 / possible);
      return { M, S, last, gives: (x) => { const i = turn(x); return [M && share(M, x, 1 / possible), S && number(x) ? share(S, x - last, 1 / possible) / reach : null, share(A, i, 1 / (old + 1)) / whole / (i ? 1 : Math.max(1, fresh))]; } };
    });
    /** what one hearing says of a mark: the three things noticed, one that cannot speak here leaving its share to the others */
    const says = (g, i) => { let p = 0, w = 0; for (let k = 0; k < 3; k++) if (g[k] !== null) { p += trust[i][k] * g[k]; w += trust[i][k]; } return p / w; };
    const mix = (said, who) => { let p = 0, w = 0; for (const i of who) { p += belief[i] * said[i]; w += belief[i]; } return p / w; }, rest = (c) => [...c, Math.max(0, 1 - c.reduce((a, b) => a + b, 0))];
    const apart = (now, was) => now.reduce((s, q, k) => s + (q > 1e-12 && was[k] > 1e-12 ? q * Math.log2(q / was[k]) : 0), 0), said = (V, x) => V.map((v, i) => says(v.gives(x), i));
    /** the bound: who is awake before the next event (this hearing always is), and what they give each mark */
    const wake = (V = listen()) => {
      const who = [0].concat([...all.keys()].slice(1).filter((i) => belief[i] > belief[0]).sort((a, b) => belief[b] - belief[a] || a - b));
      return { who, chance: (x) => mix(said(V, x), who) };
    };
    const it = {
      chance: (x) => wake().chance(x), chances: (xs) => { const w = wake(); return xs.map(w.chance); }, awake: () => wake().who.slice(1).map((i) => all[i].id),
      /** how many bits each past hearing has saved her so far in this one: the difference it makes */
      difference: () => all.slice(1).map((o, j) => ({ id: o.id, bits: without[0].said - without[j + 1].said })),
      /** the past hearing she takes this for, with the bits it makes and what all the others make together; or null: it is new to her */
      recognises: () => { const d = it.difference().sort((a, b) => b.bits - a.bits), others = d.slice(1).reduce((s, x) => s + Math.max(0, x.bits), 0); return d.length && d[0].bits > others ? { ...d[0], others } : null; },
      /** how far each hearing is believed now, this one first */
      trust: () => { const w = belief.reduce((a, b) => a + b, 0); return all.map((o, i) => ({ id: o.id, trust: belief[i] / w })); },
      /** meets it. measure: also gives its surprise, who was awake, and how far it moved her: what the same voices would now answer to the question just put, from what they did answer (KL, bits), over every mark met here and all else together */
      meet(x, { quiet = false, measure = false } = {}) {
        const i = turn(x), marks = i ? [...latest] : [...latest, x], V = quiet ? null : listen(), w = quiet ? null : wake(V), out = quiet ? null : { surprisalBits: -Math.log2(w.chance(x)), awake: w.who.slice(1).map((k) => all[k].id) }, was = measure ? rest(marks.map(w.chance)) : null;
        if (!quiet) { const g = V.map((v) => v.gives(x)), each = g.map(says), back = (l) => { const W = l.reduce((a, b) => a + b, 0); return l.map((y) => (1 - 1 / (n + 1)) * (y / W) + 1 / (n + 1) / l.length); }; n++;
          trust = trust.map((t, a) => back(t.map((y, k) => (g[a][k] === null ? y : (y * g[a][k]) / each[a])))); belief = back(belief.map((y, a) => y * each[a]));
          for (const c of without) { const p = c.who.reduce((t, a, k) => t + c.w[k] * each[a], 0); c.said += Math.log2(p); c.w = back(c.w.map((y, k) => y * each[c.who[k]])); } }
        numbers &&= number(x); const d = numbers && run.length ? x - run.at(-1) : null;
        me.mark.add(run, x); me.again.add(turns, i); if (d !== null) me.step.add(moves, d);
        if (measure) { const U = listen(), now = rest(marks.map((m) => mix(said(U, m), w.who))); out.movedBits = Math.max(0, apart(now, was)); }
        if (d !== null) moves.push(d); turns.push(i); if (i) latest.splice(i - 1, 1); latest.unshift(x); run.push(x); return out;
      },
    }; return it;
  } };
}
/** all she has met, hearing by hearing, each in its own order (a hearing is written at once, so the log keeps no order inside it), the hearings in the order of their openings */
function past(h) {
  const runs = new Map(), opened = []; for (const e of P.entries(h)) { if (e.kind === OPEN) opened.push(e); if (e.kind === KIND) (runs.get(e.body.of) ?? runs.set(e.body.of, []).get(e.body.of)).push(e); }
  return opened.sort((a, b) => a.body.nth - b.body.nth).map((o) => ({ ...o.body, id: o.id, events: (runs.get(o.id) ?? []).sort((a, b) => a.body.i - b.body.i) }));
}
const lived = (hearings) => { const E = makeExpecting(); for (const o of hearings) { const H = E.hearing(o); for (const e of o.events) H.meet(e.body.what, { quiet: true }); } return E; };
/** one hearing gone through again after all that came before it, as it was the first time */
const again = (all, o) => { const H = lived(all.filter((x) => x.nth < o.nth)).hearing(o); for (const e of o.events) H.meet(e.body.what); return H; };
/** meets(h, { medium, possible, source, events: [{ at, what }], goOn }) -> the entries written, one for each event, in order. goOn: if the last thing she met is this same source, this is more of it, not another hearing */
export function meets(h, { medium, possible, source, events, goOn = false } = {}) {
  if (!medium || !source || !Array.isArray(events)) throw new TypeError("meets: a medium, a source and its events are needed");
  if (!events.length) return [];
  for (const [name, cell] of [[KIND, CELL], [OPEN, "INS·Ground"]]) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const all = past(h), last = all.at(-1), more = goOn && last?.medium === medium && last.source === source ? last : null, H = more ? again(all, more) : lived(all).hearing({ medium, possible }), from = more?.events.length ?? 0;
  const o = more ?? (() => { const nth = all.length + 1, hearing = all.filter((o) => o.medium === medium && o.source === source).length + 1, e = P.weave(h, { cell: "INS·Ground", kind: OPEN, addr: `${OPEN}:${nth}`, of: all.length ? [all.at(-1).id] : [], body: { nth, medium, possible, source, hearing } }); return { ...e.body, id: e.id }; })();
  P.weaveMany(h, events.map(({ at, what }, k) => ({ cell: CELL, kind: KIND, addr: `${KIND}:${o.nth}:${from + k}`, of: [o.id], body: { of: o.id, medium, source, hearing: o.hearing, i: from + k, at, what, ...H.meet(what, { measure: true }) } })));
  return past(h).find((x) => x.id === o.id).events.slice(from);
}
/** takes(before, now) -> which of the things met before she takes this for, or null: it is new to her. Each is { id, source, medium, possible, marks }.
 *  The one that makes the most difference here, if it helps here more than halfway from the most it ever helped with anything else she has met to how much it helped with its own next part; all over as many events
 *  (half of what was met of it, or all there is of this if that is less). Nothing says what is ordinary for a language or a kind of thing: a past thing that merely shares it helps others as much.
 *  TYPED GAP: two past things and one new take three or four hearings gone through again. */
export function takes(before, now) {
  const hear = (past, o, marks, at) => { const E = makeExpecting(); for (const p of past) { const H = E.hearing(p); for (const x of p.marks) H.meet(x, { quiet: true }); } const H = E.hearing({ ...o, id: null }), help = (id) => H.difference().find((d) => d.id === id)?.bits ?? 0; let then = null; marks.forEach((x, i) => { H.meet(x); if (at && i + 1 === at.n) then = help(at.id); }); return { all: H.difference(), then, help }; };
  const first = hear(before, now, now.marks).all.sort((a, b) => b.bits - a.bits)[0], a = first?.bits > 0 && before.find((p) => p.id === first.id), n = a ? Math.min(Math.floor(a.marks.length / 2), now.marks.length) : 0; if (!n || !before.some((p) => p !== a && p.source !== a.source)) return null;   // nothing else met to set it against: she cannot tell what is this one's own
  const half = Math.floor(a.marks.length / 2), here = hear(before, now, now.marks.slice(0, n), { id: a.id, n }).then, own = Math.max(0, hear(before.map((p) => (p === a ? { ...a, marks: a.marks.slice(0, half) } : p)), a, a.marks.slice(half, half + n)).help(a.id));
  let others = 0; for (const p of before) { if (here <= (own + others) / 2) return null; if (p !== a && p.source !== a.source) others = Math.max(others, hear(before.filter((q) => q !== p), p, p.marks.slice(0, n)).help(a.id)); }   // stops as soon as the answer cannot change
  return here > (own + others) / 2 ? { id: a.id, source: a.source, bits: first.bits, here, own, others } : null;
}
/** things(hearings) -> what she has met, thing by thing: each hearing in turn is joined to the one she takes it for, or else is a new thing. What she takes for one thing is one thing from then on, so being met twice makes it better
 *  known and never sets it against itself; `rests` keeps which hearings it was made of, and nothing on the log is changed by it. TYPED GAPS: a wrong joining stays joined; gone through again from the first each time it is asked */
export function things(hearings) {
  const all = []; for (const o of hearings) { const same = all.find((x) => x.source === o.source && x.medium === o.medium); if (same) { same.marks = [...same.marks, ...o.marks]; same.rests.push(o.id); } else all.push({ ...o, rests: [o.id], alone: true }); }
  for (let more = true; more;) { more = false; for (const u of [...all].reverse()) if (u.alone && all.includes(u)) { const rest = all.filter((x) => x !== u), t = rest.find((x) => x.id === takes(rest, u)?.id); if (!t) continue; const [a, b] = all.indexOf(t) < all.indexOf(u) ? [t, u] : [u, t]; a.marks = [...a.marks, ...b.marks]; a.rests.push(...b.rests); a.alone = false; all.splice(all.indexOf(b), 1); more = true; } }
  return all;
}
const asMet = (o) => ({ id: o.id, source: o.source, medium: o.medium, possible: o.possible, marks: o.events.map((e) => e.body.what) });
/** recognise(h, { medium, source }) -> what she takes the latest hearing of this for (see takes): { hearing: the first one of that thing, source, rests: all of them, bits, here, own, others }, or null, it is new to her */
export function recognise(h, { medium, source } = {}) {
  const all = past(h), o = all.findLast((x) => x.medium === medium && x.source === source); if (!o) return null;
  const met = things(all.filter((x) => x.nth < o.nth).map(asMet)), r = takes(met, asMet(o)); if (!r) return null; const { id, ...rest } = r; return { hearing: id, rests: met.find((t) => t.id === id).rests, ...rest };
}
/** expects(h, { medium, possible, after }) -> what she expects next after these marks: each with its chance, likeliest first; how far each hearing is believed; and the past hearings awake for it, on which it rests */
export function expects(h, { medium, possible, after = [] } = {}) {
  const all = past(h), E = lived(all), H = E.hearing({ medium, possible }); for (const x of after) H.meet(x);
  const known = [...new Set([...all.filter((o) => o.medium === medium).flatMap((o) => o.events.map((e) => e.body.what)), ...after])], c = H.chances(known), list = known.map((what, i) => ({ what, chance: c[i] })).sort((a, b) => b.chance - a.chance || (key(a.what) < key(b.what) ? -1 : 1));
  return { list, new: Math.max(0, 1 - c.reduce((a, b) => a + b, 0)), trust: H.trust(), rests: H.awake() };
}
