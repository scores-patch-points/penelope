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
// this for the one that makes the most, if what the two do for each other is theirs alone (takes, below); otherwise it is new to her.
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
const share = (under, x, floor, never = false) => { let p = never ? 0 : floor; for (const t of under) p = ((t.counts.get(x) ?? 0) + p) / (t.n + 1); return p; };
/** makeExpecting() -> one body of experience: hearing({ medium, possible, id }) opens one thing met; everything met in it is kept for all that come after */
export function makeExpecting() {
  const life = [];
  return { hearing({ medium, possible, id = life.length + 1 }) {
    if (!Number.isInteger(possible) || possible < 1) throw new TypeError("hearing: how many marks the medium has must be said");
    const me = { id, medium, mark: table(), step: table(), again: table() }, before = life.length, run = [], turns = [], moves = [], latest = []; let numbers = true, n = 0; life.push(me);
    // how far each hearing is believed is set out when something is first asked of them. One only gone through again (quiet) asks nothing, and setting it out for each past hearing against each other one cost, with n of them, n × n × n
    let all, trust, belief, without; const believe = () => { if (all) return; all = [me, ...life.slice(0, before)]; trust = all.map(() => [1, 1, 1]); belief = all.map(() => 1);
      without = [null, ...all.slice(1).map((_, j) => all.map((_, i) => i).filter((i) => i !== j + 1))].map((who) => ({ who: who ?? all.map((_, i) => i), w: null, said: 0 })); for (const c of without) c.w = c.who.map(() => 1 / c.who.length); };
    const number = (x) => Number.isInteger(x) && x >= 0 && x < possible, turn = (x) => latest.indexOf(x) + 1;   // turn 0: new
    /** what each voice has to go on now */
    const listen = () => (believe(), all).map((o) => {
      const near = o.medium === medium, M = near ? o.mark.under(run) : null, S = near && numbers && run.length ? o.step.under(moves) : null, A = o.again.under(turns), old = latest.length, fresh = possible - old, last = run.at(-1);
      let whole = 1, reach = 0; if (fresh <= 0) whole -= share(A, 0, 1 / (old + 1)); for (const i of A[0].counts.keys()) if (i > old) whole -= share(A, i, 1 / (old + 1), true);   // what is left when the turns that cannot come here are taken out
      if (S) for (let x = 0; x < possible; x++) reach += share(S, x - last, 1 / possible);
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
      difference: () => (believe(), all).slice(1).map((o, j) => ({ id: o.id, bits: without[0].said - without[j + 1].said })),
      /** the past hearing she takes this for, with the bits it makes and what all the others make together; or null: it is new to her */
      recognises: () => { const d = it.difference().sort((a, b) => b.bits - a.bits), others = d.slice(1).reduce((s, x) => s + Math.max(0, x.bits), 0); return d.length && d[0].bits > others ? { ...d[0], others } : null; },
      /** how far each hearing is believed now, this one first */
      trust: () => { believe(); const w = belief.reduce((a, b) => a + b, 0); return all.map((o, i) => ({ id: o.id, trust: belief[i] / w })); },
      /** meets it. measure: also gives its surprise, who was awake, and how far it moved her: what the same voices would now answer to the question just put, from what they did answer (KL, bits), over every mark met here and all else together */
      meet(x, { quiet = false, measure = false } = {}) {
        const i = turn(x), marks = i ? [...latest] : [...latest, x], V = quiet ? null : listen(), w = quiet ? null : wake(V), out = quiet ? null : { surprisalBits: -Math.log2(w.chance(x)), awake: w.who.slice(1).map((k) => all[k].id) }, was = measure ? rest(marks.map(w.chance)) : null;
        if (!quiet) { const g = V.map((v) => v.gives(x)), each = (out.each = g.map(says)), back = (l) => { const W = l.reduce((a, b) => a + b, 0); return l.map((y) => (1 - 1 / (n + 1)) * (y / W) + 1 / (n + 1) / l.length); }; n++;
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
/** NOTHING ABOUT US WITHOUT US (the owner, 2026-12-24: each person's talk is compared only with their own). whose: the person a hearing belongs to, or null, nobody's (a book). What is somebody's wakes for them alone, in what she expects as
 *  much as in what she recognises; what is nobody's wakes for anyone; and nobody's never wakes somebody's. TYPED GAP: a person's yes to sharing has no place here yet */
const theirs = (all, whose) => all.filter((o) => o.whose == null || o.whose === whose);
const lived = (hearings) => { const E = makeExpecting(); for (const o of hearings) { const H = E.hearing(o); for (const e of o.events) H.meet(e.body.what, { quiet: true }); } return E; };
const told = ({ each, ...kept }) => kept;   // what goes on the log
/** one hearing gone through again after all that came before it, as it was the first time */
const again = (all, o) => { const H = lived(all.filter((x) => x.nth < o.nth)).hearing(o); for (const e of o.events) H.meet(e.body.what); return H; };
/** meets(h, { medium, possible, source, events: [{ at, what }], goOn }) -> the entries written, one for each event, in order. goOn: if the last thing she met is this same source, this is more of it, not another hearing */
export function meets(h, { medium, possible, source, events, goOn = false, whose = null } = {}) {
  if (!medium || !source || !Array.isArray(events)) throw new TypeError("meets: a medium, a source and its events are needed");
  if (!events.length) return [];
  for (const [name, cell] of [[KIND, CELL], [OPEN, "INS·Ground"]]) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const every = past(h), all = theirs(every, whose), last = all.at(-1), more = goOn && last?.medium === medium && last.source === source && (last.whose ?? null) === whose ? last : null, H = more ? again(all, more) : lived(all).hearing({ medium, possible }), from = more?.events.length ?? 0;
  const o = more ?? (() => { const nth = every.length + 1, hearing = all.filter((o) => o.medium === medium && o.source === source).length + 1, e = P.weave(h, { cell: "INS·Ground", kind: OPEN, addr: `${OPEN}:${nth}`, of: all.length ? [all.at(-1).id] : [], body: { nth, medium, possible, source, hearing, ...(whose === null ? {} : { whose }) } }); return { ...e.body, id: e.id }; })();
  P.weaveMany(h, events.map(({ at, what, called }, k) => ({ cell: CELL, kind: KIND, addr: `${KIND}:${o.nth}:${from + k}`, of: [o.id], body: { of: o.id, medium, source, hearing: o.hearing, i: from + k, at, what, ...(called ? { called } : {}), ...told(H.meet(what, { measure: true })) } })));
  return past(h).find((x) => x.id === o.id).events.slice(from);
}
/** takes(before, now) -> which of the things met before she takes this for, or null: it is new to her. Each is { id, source, medium, possible, marks }.
 *  The one that makes the most difference here, if what the two do for each other is theirs alone: more than that one does for anything else she has met and the next best does here put together, and the same the other way about,
 *  from this to that; and past the bits it takes to say which two of all she has met are being called one, so the more she has met the more it takes. Any two are compared over as many events as the shorter has. Nothing says what is ordinary for a language or a kind of thing: a past thing that merely shares it helps others as much.
 *  What was met twice must be handed over as one thing (see things), or the two hearings share the difference. With nothing else met to set the two against she cannot tell, and does not decide. */
export function takes(before, now, seen = new Map()) {
  // seen: what each of them is helped by, weighed once for as long as the same things are being compared
  const best = (o, n = o.marks.length) => { const at = `${n} ${o.id}`; if (!seen.has(at)) { const R = [...before, now].filter((p) => p !== o), d = differences(R, o, n); seen.set(at, R.map((p, j) => ({ p, bits: d[j] })).sort((x, y) => y.bits - x.bits)); } return seen.get(at); };
  const top = best(now)[0]; if (!(top?.bits > 0)) return null; const a = top.p; if (!before.some((p) => p !== a && p.source !== a.source)) return null;
  const price = Math.log2((before.length * (before.length + 1)) / 2);   // the bits it takes to say which two, of all there are, are one
  let others = 0; const alone = (x, y) => { // what x does for y is theirs alone
    const at = new Map(), here = (n) => at.get(n) ?? at.set(n, (([b, c]) => (b.p === x ? { bits: b.bits, next: Math.max(0, c?.bits ?? 0) } : null))(best(y, n))).get(n); if (!here(y.marks.length)) return false;
    for (const p of before) { if (p === a || p === now || p.source === a.source) continue; const n = Math.min(p.marks.length, y.marks.length), h = here(n), o = Math.max(0, best(p, n).find((q) => q.p === x).bits); others = Math.max(others, o); if (!h || h.bits - price <= o + h.next) return false; } return true; };
  return best(a)[0].p === now && alone(a, now) && alone(now, a) ? { id: a.id, source: a.source, bits: top.bits, others } : null;
}
// How well one thing met foretells another rests on those two alone, so it is worked out once for each pair, as far as it is asked, and kept while this program runs. Nothing is rounded: the answers are those of a hearing gone through whole.
const kept = new Map(), quick = new WeakMap(), one = (o) => { const q = quick.get(o.marks); if (q && q.medium === o.medium && q.possible === o.possible) return q; const k = key([o.medium, o.possible, o.marks]), x = kept.get(k) ?? kept.set(k, { medium: o.medium, possible: o.possible, marks: o.marks, by: new Map() }).get(k); quick.set(o.marks, x); return x; };
/** what p (or, with no p, this hearing by itself) gave each of the first n events of o */
function gave(p, o, n) {
  const x = one(o), y = p ? one(p) : null; let g = x.by.get(y); if (!g) { const E = makeExpecting(); if (y) { const H = E.hearing(y); for (const m of y.marks) H.meet(m, { quiet: true }); } x.by.set(y, (g = { H: E.hearing({ medium: x.medium, possible: x.possible }), said: [] })); }
  while (g.said.length < n) g.said.push(g.H.meet(x.marks[g.said.length]).each.at(-1)); return g.said;
}
/** how many bits each of these has saved over the first n events of o: what the whole of them foretold, against the whole without it */
export function differences(before, o, n) {
  const V = [null, ...before].map((p) => gave(p, o, n)), N = V.length, w = new Float64Array(N), y = new Float64Array(N), without = (j) => { const m = N - (j ? 1 : 0); w.fill(1 / m); if (j) w[j] = 0; let bits = 0; for (let t = 0; t < n; t++) { let p = 0; for (let k = 0; k < N; k++) if (k !== j || !j) p += y[k] = w[k] * V[k][t]; bits += Math.log2(p); const keep = (1 - 1 / (t + 2)) / p, back = 1 / (t + 2) / m; for (let k = 0; k < N; k++) if (k !== j || !j) w[k] = keep * y[k] + back; } return bits; };
  const all = without(0); return before.map((_, j) => all - without(j + 1));
}
/** things(hearings, held) -> (held: hearing -> the one she has already taken it for, off her log; those two are one before anything is weighed)
 *   what she has met, thing by thing: each hearing in turn is joined to the one she takes it for, or else is a new thing. What she takes for one thing is one thing from then on, so being met twice makes it better
 *  known and never sets it against itself; `rests` keeps which hearings it was made of, and nothing on the log is changed by it. TYPED GAPS: a wrong joining stays joined; gone through again from the first each time it is asked */
export function things(hearings, held = new Map()) {
  const all = []; for (const o of hearings) { const as = held.get(o.id), same = all.find((x) => (x.source === o.source && x.medium === o.medium) || (as && x.rests.includes(as))); if (same) { if (as && same.rests.includes(as)) same.alone = false; same.marks = [...same.marks, ...o.marks]; same.rests.push(o.id); } else all.push({ ...o, rests: [o.id], alone: true }); }
  let seen = new Map(); for (let more = true; more;) { more = false; for (const u of [...all].reverse()) if (u.alone && all.includes(u)) { const rest = all.filter((x) => x !== u), t = rest.find((x) => x.id === takes(rest, u, seen)?.id); if (!t) continue; seen = new Map(); const [a, b] = all.indexOf(t) < all.indexOf(u) ? [t, u] : [u, t]; a.marks = [...a.marks, ...b.marks]; a.rests.push(...b.rests); a.alone = false; all.splice(all.indexOf(b), 1); more = true; } }
  return all;
}
const asMet = (o) => ({ id: o.id, source: o.source, medium: o.medium, possible: o.possible, marks: o.events.map((e) => e.body.what) });
/** known(h, { medium, whose }) -> the marks met that may wake for this person: mark -> { times, called: how it was first said, where that was kept } */
export function known(h, { medium, whose = null } = {}) {
  const m = new Map(); for (const o of theirs(past(h), whose)) if (o.medium === medium) for (const e of o.events) { const k = m.get(e.body.what) ?? m.set(e.body.what, { times: 0, called: e.body.called ?? null }).get(e.body.what); k.times++; } return m;
}
/** recognise(h, { medium, source }) -> what she takes the latest hearing of this for (see takes): { hearing: the first one of that thing, source, rests: all of them, bits, others }, or null, it is new to her */
export function recognise(h, { medium, source, whose = null } = {}) {
  const all = theirs(past(h), whose), o = all.findLast((x) => x.medium === medium && x.source === source && (x.whose ?? null) === whose); if (!o) return null;
  // WHAT SHE HAS TAKEN FOR ONE THING STAYS ONE until it is taken back or she takes it for another: else each new asking about a thing would be one more rival to it, and the same question would stop being answered
  const E = P.entries(h), gone = P.takenBack(E), held = new Map(E.filter((e) => e.kind === "recognised" && !gone.has(e.id)).map((e) => [e.body.hearing, e])), met = things(all.filter((x) => x.nth < o.nth).map(asMet), new Map([...held].map(([k, e]) => [k, e.body.as])));
  const was = held.get(o.id), t = was && met.find((x) => x.rests.includes(was.body.as)), r = takes(met, asMet(o)) ?? (t ? { id: t.id, source: t.source, bits: was.body.bits, held: was.id } : null); if (!r) return null; const { id, ...rest } = r; return { hearing: id, rests: met.find((t) => t.id === id).rests, ...rest };
}
/** expects(h, { medium, possible, after }) -> what she expects next after these marks: each with its chance, likeliest first; how far each hearing is believed; and the past hearings awake for it, on which it rests */
export function expects(h, { medium, possible, after = [], whose = null } = {}) {
  const all = theirs(past(h), whose), E = lived(all), H = E.hearing({ medium, possible }); for (const x of after) H.meet(x);
  const known = [...new Set([...all.filter((o) => o.medium === medium).flatMap((o) => o.events.map((e) => e.body.what)), ...after])], c = H.chances(known), list = known.map((what, i) => ({ what, chance: c[i] })).sort((a, b) => b.chance - a.chance || (key(a.what) < key(b.what) ? -1 : 1));
  return { list, new: Math.max(0, 1 - c.reduce((a, b) => a + b, 0)), trust: H.trust(), rests: H.awake() };
}
