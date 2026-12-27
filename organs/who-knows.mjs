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
// TYPED GAPS: coming back does not show what changed meanwhile (whether a container can be seen into is not read); a claim with no listener reaches only its holder
// (saying and thinking are not told apart); a listener is taken to believe the teller; inference from what is known is not made.
export const READER = "holder:reader";
export const BASIS = Object.freeze({ SAW: "saw", DID: "did", TOLD: "told", SAID_TO_HOLD: "said to hold", READ: "read" });

/** recordOf(events) → { entries, where(being, upTo), holds(holder, thing, upTo), thinks(holder, other, thing, upTo), outOfLoop(being, upTo) } */
export function recordOf(events) {
  const entries = [], moves = [], things = new Map(), at = new Map(), late = []; let scene = null;
  const put = (e) => entries.push(Object.freeze({ seq: entries.length, ...e }));
  const present = (place) => (place == null ? [] : [...at].filter(([, p]) => p === place).map(([b]) => b));
  const seen = (e, place, guess, seq = e.n) => {
    const here = new Set(present(place)); if (e.by) here.add(e.by);
    const w = Object.freeze([...here]);
    for (const h of here) put({ n: seq, holder: h, thing: e.thing, place: e.place, basis: h === e.by ? BASIS.DID : BASIS.SAW, with: w, where: place, ...(guess ? { guess } : {}) });
  };
  for (const e of events) {
    if (e.kind === "move") {
      const was = at.get(e.being) ?? null, left = was === e.place;
      if (left) at.delete(e.being); else { at.set(e.being, e.place); scene = e.place; }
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
  const holds = (holder, thing, upTo = Infinity) => last((x) => x.holder === holder && x.thing === thing, upTo);
  /** what `holder` takes `other` to hold: the last thing that reached `other` while `holder` was there (or was the one telling). Null: holder never saw it reach them. */
  const thinks = (holder, other, thing, upTo = Infinity) => (holder === READER ? holds(other, thing, upTo) : last((x) => x.holder === other && x.thing === thing && x.with.includes(holder), upTo));
  const whereIs = (being, upTo = Infinity) => { let p = null; for (const m of moves) if (m.being === being && m.n <= upTo) p = m.place; return p; };
  /** what the reader has and the being has not: never had, or holds otherwise */
  const outOfLoop = (being, upTo = Infinity) => [...new Set(entries.filter((x) => x.holder === READER && x.n <= upTo).map((x) => x.thing))].map((thing) => ({ thing, reader: holds(READER, thing, upTo), being: holds(being, thing, upTo) })).filter((d) => d.being?.place !== d.reader.place).map((d) => Object.freeze({ thing: d.thing, reader: d.reader.place, holds: d.being?.place ?? null, kind: d.being ? "otherwise" : "never had" }));
  return Object.freeze({ entries: Object.freeze(entries), moves: Object.freeze(moves), where: whereIs, holds, thinks, outOfLoop });
}
