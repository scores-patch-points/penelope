// penelope/organs/beings-held.mjs — PENELOPE HOLDS BEINGS, AND REOPENS THEM. A mention is offered every earlier mention (janus); how much each bears
// on it is given from outside (a reading habit: log weights for each candidate and for "someone new"). What is hers:
//   shares     of everything offered, "none of these" included. None is her default: a join is held only when ONE BEING outweighs none.
//   beings     the share of a being is the sum of the shares of its mentions: the question is who, not which word
//   pairs      sameness never chains unchecked: the habit is told every member of the being, so each can be tested against the anaphor
//   passes     surer kinds of join are judged first (`rank`, lowest first), so the later ones are weighed against fuller beings
//   revision   after the first reading every anaphor is judged again, with what was read LATER now in the beings; its own join, and everything that
//              rests on it, is taken out first, so a join never supports itself. Passes repeat until nothing moves or a reading returns (a cycle).
// Nothing is deleted: the first reading is returned beside the revised one.
export const NONE = "none";

/** what judging one anaphor reads and decides, over a pointer as it stands */
function judging({ order, offers, score }) {
  const byEntry = new Map(order.map((m) => [m.entry, m])), at = new Map(order.map((m, i) => [m.entry, i]));
  const rootsOf = (pointer) => { const memo = new Map(); const root = (e) => { const path = []; let x = e; while (!memo.has(x) && pointer.get(x)) { path.push(x); x = pointer.get(x); } const r = memo.get(x) ?? x; for (const y of path) memo.set(y, r); memo.set(x, r); return r; }; for (const m of order) root(m.entry); return memo; };
  const judge = (a, pointer, upTo) => {
    const roots = rootsOf(pointer), members = new Map();
    for (let i = 0; i < order.length; i++) { const m = order[i]; if (i >= upTo || m.entry === a.entry) continue; const r = roots.get(m.entry); (members.get(r) ?? members.set(r, []).get(r)).push(m); }
    // what rests on this anaphor is not evidence about it
    const own = roots.get(a.entry);
    const cands = offers.get(a.entry).filter((c) => roots.get(c) !== own).map((c) => ({ b: byEntry.get(c), root: roots.get(c), being: members.get(roots.get(c)) ?? [byEntry.get(c)] }));
    // READ: every mention whose being this judgement looked at. If none of those beings changes, judging again would see the same thing.
    const read = new Set(offers.get(a.entry));
    const beingOf = (e) => { read.add(e); return byEntry.has(e) && roots.get(e) !== own ? members.get(roots.get(e)) ?? [byEntry.get(e)] : byEntry.has(e) ? [byEntry.get(e)] : []; };
    if (!cands.length) return { to: null, shares: [{ to: NONE, p: 1 }], read, cands, beingOf, own };
    const { logs, none } = score(a, cands, beingOf);
    const top = Math.max(...logs, none ?? -Infinity), w = logs.map((l) => Math.exp(l - top)), n = none === null ? 0 : Math.exp(none - top), Z = w.reduce((s, x) => s + x, n);
    const beings = new Map(); cands.forEach((c, i) => { const g = beings.get(c.root) ?? beings.set(c.root, { sum: 0, best: i }).get(c.root); g.sum += w[i]; if (w[i] > w[g.best]) g.best = i; });
    let held = null; for (const g of beings.values()) if (!held || g.sum > held.sum) held = g;
    const to = held && (none === null || held.sum > n) ? cands[held.best].b.entry : null;
    const shares = cands.map((c, i) => ({ to: c.b.entry, p: w[i] / Z })).concat(none === null ? [] : [{ to: NONE, p: n / Z }]).sort((x, y) => y.p - x.p);
    return { to, shares, read, cands, beingOf, own };
  };
  return { byEntry, at, rootsOf, judge };
}

/**
 * holdBeings({ order, offers, given, score, revise }) → { first, revised, passes, settled }
 *   order   the mentions in reading order (each has .entry)
 *   offers  Map entry → [candidate entry], nearest first (anaphors only)
 *   given   Map entry → entry: joins that are not hers to weigh here (a noun repeating a noun, the one speaking)
 *   score   (a, [{ b, being: [mention] }], beingOf) → { logs: [number], none: number | null }; none null = the habit offers no "someone new";
 *           beingOf(entry) → the mentions of the being that mention is now held in (an anaphor's own joins left out)
 *   first / revised: { pointer: Map entry → entry | null, shares: Map entry → [{ to, p }] }
 */
export function holdBeings({ order, offers, given = new Map(), score, revise = true, rank = () => 0 }) {
  const { at, judge } = judging({ order, offers, score });
  const pointer = new Map(given), shares = new Map(), reads = new Map(), anaphors = order.filter((m) => offers.has(m.entry)).sort((x, y) => rank(x) - rank(y));
  for (const a of anaphors) pointer.delete(a.entry);
  for (const a of anaphors) { const j = judge(a, pointer, at.get(a.entry)); if (j.to) pointer.set(a.entry, j.to); shares.set(a.entry, j.shares); reads.set(a.entry, j.read); }
  const first = { pointer: new Map(pointer), shares: new Map(shares) };
  let passes = 0, settled = !revise; const seen = new Set();
  const key = () => anaphors.map((a) => pointer.get(a.entry) ?? "").join("|");
  while (revise) {
    seen.add(key()); let moved = 0; passes++;
    for (const a of anaphors) {
      const was = pointer.get(a.entry) ?? null; pointer.delete(a.entry);
      const j = judge(a, pointer, order.length); if (j.to) pointer.set(a.entry, j.to); shares.set(a.entry, j.shares); reads.set(a.entry, j.read); if (j.to !== was) moved++;
    }
    if (!moved) { settled = true; break; }
    if (seen.has(key())) break;
  }
  return { first, revised: { pointer, shares }, reads, passes, settled };
}

/** reholdBeings({ order, offers, score, pointer, reads, pinned, mention, to, rank }) — ONE CALL IS CHANGED FROM OUTSIDE (`mention` is now one with `to`,
 *  or with nothing), AND ONLY WHAT READ A CHANGED BEING IS JUDGED AGAIN, and then what read what that moved, until nothing more does.
 *    pointer, reads   as they stood (reads: Map anaphor → the mentions its judgement looked at)
 *    pinned           anaphors not hers to judge again (told)
 *  → { pointer, reads, shares, rejudged: Set, moved: Set, touched: Set (mentions whose being changed), settled } */
export function reholdBeings({ order, offers, score, pointer: was, reads: read, pinned = new Set(), mention, to, rank = () => 0 }) {
  const { byEntry, at, rootsOf, judge } = judging({ order, offers, score });
  const pointer = new Map(was), reads = new Map(read), shares = new Map(), rejudged = new Set(), moved = new Set(), touched = new Set(), queue = new Set();
  const fixed = new Set(pinned).add(mention);
  const beingAt = (p, m) => { const roots = rootsOf(p), r = roots.get(m); return order.filter((x) => roots.get(x.entry) === r).map((x) => x.entry); };
  const change = (m, target) => {
    const before = beingAt(pointer, m);
    if (target) pointer.set(m, target); else pointer.delete(m);
    const changed = new Set([...before, ...beingAt(pointer, m)]); for (const e of changed) touched.add(e);
    for (const [a, seen] of reads) if (a !== m && !fixed.has(a) && offers.has(a) && [...seen].some((e) => changed.has(e))) queue.add(a);
  };
  if (to && rootsOf(new Map([...pointer].filter(([k]) => k !== mention))).get(to) === mention) throw new Error("that would make the being circle on itself");
  change(mention, to);
  const states = new Set(); let settled = true;
  while (queue.size) {
    const a = [...queue].map((e) => byEntry.get(e)).sort((x, y) => rank(x) - rank(y) || at.get(x.entry) - at.get(y.entry))[0]; queue.delete(a.entry);
    const old = pointer.get(a.entry) ?? null, trial = new Map(pointer); trial.delete(a.entry);
    const j = judge(a, trial, order.length); rejudged.add(a.entry); reads.set(a.entry, j.read); shares.set(a.entry, j.shares);
    if (j.to === old) continue;
    const key = `${a.entry}>${j.to}|${[...pointer].map((x) => x.join(">")).sort().join("|")}`; if (states.has(key)) { settled = false; break; } states.add(key);
    moved.add(a.entry); change(a.entry, j.to);
  }
  return { pointer, reads, shares, rejudged, moved, touched, settled };
}

/** looked(…, { pointer, mention }) → the possibilities one anaphor has over a pointer as it stands, for saying why: { a, cands, beingOf } */
export function looked({ order, offers, score, pointer, mention }) {
  const { byEntry, judge } = judging({ order, offers, score }), p = new Map(pointer); p.delete(mention);
  const j = judge(byEntry.get(mention), p, order.length); return { a: byEntry.get(mention), cands: j.cands, beingOf: j.beingOf };
}

/** wouldMove(…, { pointer, pinned }) → the anaphors that judging again, one at a time over this pointer, would change: none, when the calls have settled */
export function wouldMove({ order, offers, score, pointer, pinned = new Set() }) {
  const { judge } = judging({ order, offers, score });
  return order.filter((a) => offers.has(a.entry) && !pinned.has(a.entry)).filter((a) => { const p = new Map(pointer); p.delete(a.entry); return judge(a, p, order.length).to !== (pointer.get(a.entry) ?? null); }).map((a) => a.entry);
}
