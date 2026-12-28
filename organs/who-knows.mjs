// penelope/organs/who-knows.mjs: WHO KNOWS WHAT, AND SINCE WHEN. floors.mjs holds what reached a party (said, heard, took part) and names two gaps: what a party
// takes to be true, including falsely, and presence at a scene without taking part. This fills them. The reader has read everything; a being has only what happened
// where it was, and what it was told. What it holds is therefore the LAST thing that reached it, which may no longer be so: a false belief is not stored as false,
// it is only older than the reader's.
//
// Append-only: an entry is never changed. "Holds" is read off the entries, at any point of the reading (`upTo`), so what somebody knew earlier stays answerable.
// Knows nothing of language: it takes events. organs/knows-from-reading.mjs makes them from a reading's marks.
//   move   { n, kind: "move", being, place }              the being is put at a place. Put where it already is, it has left it: a move that changes nothing is no move
//   at     { n, kind: "at", thing, place, by?, where? }   the thing is at a place; by: who did it (it is seen where that one is); where: the scene, if the caller knows it
//   claim  { n, kind: "claim", by, to: [beings], thing, place }  somebody's saying or thinking. Never a fact of the text; whoever it is told to holds it, from the teller
//   present { n, kind: "present", being, place, by? }     NUL: nothing has changed, the being is still here. It must be shown; `by` is what showed it (its ground)
//   frame  { n, kind: "frame", ground?, by? }             a ground, named by the reader's place or time word (by: which). Another ground: nobody is carried into it. The one already stood on, or
//                                                         one told to be inside it ("the fridge is in the kitchen"), is not another. With no name it is another
//   left   { n, kind: "left", being, from }               a doing that ends the being's tie to the ground: its trace is renewed no more until it is shown again. Nothing is written of where it is not
//   refute { n, kind: "refute", of: m }                   what sentence m told was corrected: a repellent mark on the places it gave
// PRESENCE IS A TRACE, NOT A STATE (owner, 2026-12-27). A being sees a doing only while its scent is still sensed there: laid by being shown (present, move), broken by a
// new frame, gone when it moves off, and faded out after a longer silence than this log has ever seen a being come back from (trace.mjs). Absence is never written.
// BEING KNOWN IS NOT BEING HERE: `recognised` is everyone ever shown and never fades, and nothing a being holds fades either.
// AVERSION: a place a correction fell on weighs less, never nothing. Its mark is as strong as the number of holdings the corrected telling had laid, and it fades at the
// rate corrections come in this log. It is passed over only while (fresh telling - mark)/(fresh telling + mark) is not above zero and another place stands.
// TYPED GAPS: coming back does not show what changed meanwhile (whether a container can be seen into is not read); a claim with no listener reaches only its holder
// (saying and thinking are not told apart); a listener is taken to believe the teller; inference from what is known is not made.
import { contrast, gapsOf, halfLife, reach, scent } from "./trace.mjs";
export const READER = "holder:reader";
export const BASIS = Object.freeze({ SAW: "saw", DID: "did", TOLD: "told", SAID_TO_HOLD: "said to hold", READ: "read" });

/** recordOf(events) → { entries, where(being, upTo), holds(holder, thing, upTo), thinks(holder, other, thing, upTo), outOfLoop(being, upTo), sensed(being, n) (on the last ground), recognised(upTo) } */
export function recordOf(events) {
  const entries = [], moves = [], things = new Map(), at = new Map(), trail = [], repel = [], refuted = []; let scene = null, ground = 0, stood = null;
  const put = (e) => entries.push(Object.freeze({ seq: entries.length, ...e }));
  const lay = (being, n, by) => trail.push(Object.freeze({ cell: "NUL·Figure", subject: being, n, ground, by }));
  // still sensed at sentence n: on this ground, not moved off (`at`), and not silent longer than anything here ever came back from
  const sensed = (being, n = Infinity) => { const own = trail.filter((m) => m.subject === being && m.ground === ground && m.n <= n); return at.has(being) && own.length > 0 && (n === Infinity || n - own.at(-1).n <= reach(gapsOf(trail, n))); };
  let now = Infinity;
  const present = (place) => (place == null ? [] : [...at].filter(([b, p]) => p === place && sensed(b, now)).map(([b]) => b));
  const seen = (e, place, guess, seq = e.n) => {
    const here = new Set(present(place)); if (e.by) here.add(e.by);
    const w = Object.freeze([...here]);
    for (const h of here) put({ n: seq, holder: h, thing: e.thing, place: e.place, basis: h === e.by ? BASIS.DID : BASIS.SAW, with: w, where: place, ...(guess ? { guess } : {}) });
  };
  for (const e of events) {
    now = e.n;
    if (e.kind === "frame") { const g = e.ground ?? null; if (g === null || (g !== stood && entries.findLast((x) => x.holder === READER && x.thing === g)?.place !== stood)) { ground++; at.clear(); scene = null; stood = g; } }
    else if (e.kind === "left") { const was = at.get(e.being) ?? null; if (at.delete(e.being)) moves.push(Object.freeze({ n: e.n, being: e.being, place: null, from: was })); }
    else if (e.kind === "present") { if (!at.has(e.being)) at.set(e.being, e.place); scene ??= at.get(e.being); lay(e.being, e.n, e.by ?? "shown"); }
    else if (e.kind === "refute") {
      const laid = entries.filter((x) => x.n === e.of), holders = new Set(laid.filter((x) => x.holder !== READER).map((x) => x.holder));
      for (const x of new Map(laid.map((y) => [`${y.thing}\0${y.place}`, y])).values()) repel.push({ subject: x.thing, place: x.place, n: e.n, weight: Math.max(1, holders.size) });
      if (laid.length) refuted.push({ subject: e.of, n: e.of }, { subject: e.of, n: e.n });
    } else if (e.kind === "move") {
      const was = at.get(e.being) ?? null, left = was === e.place;
      if (left) at.delete(e.being); else { at.set(e.being, e.place); scene = e.place; lay(e.being, e.n, "moved there"); }
      moves.push(Object.freeze({ n: e.n, being: e.being, place: left ? null : e.place, from: was }));
    } else if (e.kind === "at") {
      put({ n: e.n, holder: READER, thing: e.thing, place: e.place, basis: BASIS.READ, with: Object.freeze([]), where: null });
      const known = e.where ?? (e.by ? at.get(e.by) ?? null : things.get(e.place) ?? null);
      if (known !== null || e.by) { seen(e, known, null); if (known !== null && !e.by) things.set(e.thing, known); }
      else seen(e, scene, "the scene is not said: taken as the place last entered");
      if (e.by && known !== null) things.set(e.place, known);
      if (!things.has(e.thing) && present(e.place).length) things.set(e.thing, e.place);
    } else if (e.kind === "claim") {
      const to = [...new Set(e.to ?? [])], w = Object.freeze([e.by, ...to].filter(Boolean));
      if (to.length) for (const h of to) put({ n: e.n, holder: h, thing: e.thing, place: e.place, basis: BASIS.TOLD, via: Object.freeze([e.by]), with: w, where: null });
      else if (e.by) put({ n: e.n, holder: e.by, thing: e.thing, place: e.place, basis: BASIS.SAID_TO_HOLD, via: Object.freeze([]), with: w, where: null });
    } else throw new TypeError(`who-knows: typed gap: no such event "${e.kind}"`);
  }
  const last = (test, upTo) => { for (let i = entries.length - 1; i >= 0; i--) if (entries[i].n <= upTo && test(entries[i])) return entries[i]; return null; };
  // the latest place that reached them, unless a correction's mark still outweighs what was told of it since; with every place marked, the latest all the same
  const choose = (test, thing, upTo) => {
    const latest = last(test, upTo); if (!latest || !repel.some((m) => m.subject === thing && m.n <= upTo)) return latest;
    const mine = entries.filter((x) => x.n <= upTo && test(x)), end = upTo === Infinity ? Math.max(...entries.map((x) => x.n), ...repel.map((m) => m.n)) : upTo, hr = halfLife(gapsOf(refuted, end + 1)), ha = halfLife(gapsOf(trail, end + 1)), averted = [];
    for (let i = mine.length - 1; i >= 0; i--) {
      const x = mine[i]; if (averted.includes(x.place)) continue; const marks = repel.filter((m) => m.subject === thing && m.place === x.place && m.n <= upTo);
      const since = marks.length ? mine.filter((y) => y.place === x.place && y.n > marks.at(-1).n) : [];
      if (!marks.length || contrast(scent(since, end, ha), scent(marks, end, hr)) > 0) return averted.length ? Object.freeze({ ...x, averted: Object.freeze(averted) }) : x;
      averted.push(x.place);
    }
    return latest;
  };
  const holds = (holder, thing, upTo = Infinity) => choose((x) => x.holder === holder && x.thing === thing, thing, upTo);
  /** what `holder` takes `other` to hold: the last thing that reached `other` while `holder` was there (or was the one telling). Null: holder never saw it reach them. */
  const thinks = (holder, other, thing, upTo = Infinity) => (holder === READER ? holds(other, thing, upTo) : choose((x) => x.holder === other && x.thing === thing && x.with.includes(holder), thing, upTo));
  const whereIs = (being, upTo = Infinity) => { let p = null; for (const m of moves) if (m.being === being && m.n <= upTo) p = m.place; return p; };
  /** what the reader has and the being has not: never had, or holds otherwise */
  const outOfLoop = (being, upTo = Infinity) => [...new Set(entries.filter((x) => x.holder === READER && x.n <= upTo).map((x) => x.thing))].map((thing) => ({ thing, reader: holds(READER, thing, upTo), being: holds(being, thing, upTo) })).filter((d) => d.being?.place !== d.reader.place).map((d) => Object.freeze({ thing: d.thing, reader: d.reader.place, holds: d.being?.place ?? null, kind: d.being ? "otherwise" : "never had" }));
  const recognised = (upTo = Infinity) => [...new Set(trail.filter((m) => m.n <= upTo).map((m) => m.subject))];
  return Object.freeze({ entries: Object.freeze(entries), moves: Object.freeze(moves), trail: Object.freeze(trail), where: whereIs, holds, thinks, outOfLoop, sensed, recognised });
}
