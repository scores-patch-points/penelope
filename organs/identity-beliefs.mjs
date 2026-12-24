// penelope/organs/identity-beliefs.mjs — "THESE TWO ARE ONE", AS A BELIEF. janus offers a join (a possibility, never more). Penelope carries a running state
// across the reading, in the order read: DEF states what would have to be true, EVA accumulates what bears on it, REC lands it and takes it back. Each pair is
// tested by itself: SAMENESS NEVER CHAINS (owner, 2026-11-30).
//
//   refused  a witnessed difference: number or gender marked on both and disjoint, or both take part in one predication as two
//   held     independent support, and MORE of it than every rival partner the reading offered by then (the bound is the text's own field; no number is typed in)
//   waiting  possible, not yet distinguished from a rival, or with no independent support
// Evidence is bits: an agreement counts -log2 of how common that value is among the mentions read so far (rare agreement says more).
//
// THE DARK ROOM, closed by the guards this system already uses:
//   1. a source never seconds its own sighting (corroboration.js): the channel janus proposed a link on gives that link no support;
//   2. the same law for her own ground: what a held belief passes to a being (a gender, a number it did not mark) may refute later joins, NEVER support one;
//   3. a re-sighting that teaches nothing appends nothing (metacognition.js): a state or test unchanged on rerun writes no entry.
// And she can be surprised against what she holds: a join that would be held on its own but collides only with something her own belief supplied REOPENS
// that belief (REC). Neither wins by being first.
//
// TYPED GAPS: the channels are declared (number, gender, relation, predicate; lemma only where janus did not use it); who is speaking is not read; a belief's
// movement is recorded and not yet used to stop asking; nothing leaves a waiting pair behind before the document ends.
//
// IT PILES UP (`accumulate`): every candidate the reading offered stays a possibility, and every later sentence bears on all of them, so a waiting pair can be
// held, and a held one overtaken and reopened. What arrives for a candidate B of an anaphor A:
//   recurrence  B's lemma is later seen doing what A did: the rarity of that predicate, once per sentence
//   company     elsewhere in the text, OTHER lemmas are seen doing both what A did and what B did: how far above chance, at the cursor (never B's own sighting)
// A pair that no arrival moves writes nothing new.
export const WRITER = "penelope";
export const KINDS = Object.freeze({ belief_proposed: "DEF·Figure", belief_test: "EVA·Figure", belief_state: "REC·Figure" });
import { createHash } from "node:crypto";
const featsOf = (f) => { const o = {}; if (!f || f === "_") return o; if (typeof f === "object") return f; for (const kv of String(f).split("|")) { const [k, v] = kv.split("="); if (k) o[k] = v; } return o; };
const base = (d) => String(d ?? "").split(":")[0];
const ARGUMENT = new Set(["nsubj", "obj", "iobj", "obl"]);
const meets = (x, y) => { const b = String(y).split(","); return String(x).split(",").some((v) => b.includes(v)); };

/** mentionsOf({ sentences, mentions }) → khora's mentions with what the rows say of each: lemma, relation, predicate, features */
export function mentionsOf({ sentences, mentions }) {
  const rows = new Map(); for (const s of sentences) for (const r of s.rows) rows.set(`${s.order}.${r.id}`, r);
  return mentions.map((m) => {
    const r = rows.get(`${m.order}.${m.row}`) ?? {}, F = featsOf(r.feats), written = m.kind === "written";
    const pred = written ? rows.get(`${m.order}.${r.head}`) : r;
    return { entry: m.entry, order: m.order, row: +m.row, written, upos: r.upos, reflexive: F.Reflex === "Yes", lemma: written && (r.upos === "NOUN" || r.upos === "PROPN") ? String(r.lemma ?? r.form).normalize("NFC") : null,
      relation: written ? base(r.deprel) : "nsubj", predicate: pred ? String(pred.lemma ?? pred.form) : null, predicateAt: written ? r.head : r.id, number: m.number ?? null, gender: m.gender ?? null };
  }).sort((a, b) => a.order - b.order || a.row - b.row || (a.written ? -1 : 1));
}
/** a difference the reading itself witnesses between two mentions, or null */
export function differenceOf(a, b, ground) {
  for (const k of ["number", "gender"]) {
    const x = a[k] ?? ground?.get(a.entry)?.[k]?.value, y = b[k] ?? ground?.get(b.entry)?.[k]?.value;
    if (x && y && !meets(x, y)) return { channel: k, a: x, b: y, from: [a, b].filter((m) => !m[k] && ground?.get(m.entry)?.[k]).map((m) => ground.get(m.entry)[k].belief) };
  }
  if (a.order === b.order && a.predicateAt === b.predicateAt && a.entry !== b.entry && ARGUMENT.has(a.relation) && ARGUMENT.has(b.relation) && !a.reflexive && !b.reflexive) return { channel: "two_in_one_predication", from: [] };
  return null;
}
/** support(a, b, seen, skip) → { bits, channels } — only what khora observed on each of the two; `skip` is the channel janus proposed on (or null) */
export function supportOf(a, b, seen, skip) {
  const channels = [];
  for (const k of ["number", "gender", "lemma", "relation", "predicate"]) {
    if (skip === k || !a[k] || !b[k] || a[k] !== b[k]) continue;
    const t = seen[k], p = ((t?.counts.get(a[k]) ?? 0) + 1) / ((t?.total ?? 0) + (t?.counts.size ?? 0) + 1);
    channels.push({ channel: k, value: a[k], bits: +(-Math.log2(p)).toFixed(4) });
  }
  return { bits: +channels.reduce((s, c) => s + c.bits, 0).toFixed(4), channels };
}
const BASIS = { "same-lemma": "lemma", presence: null, person: null };

/**
 * weighLinks(layer, links, { selfSupport }) → { beliefs: Map key → { link, state, bits, rival, why, history }, ground }
 *   links: janus's proposals [{ from, to, type }] (mention entry ids). selfSupport: true is the CONTROL ARM that removes both dark-room guards.
 */
export function weighLinks(layer, links, { selfSupport = false, accumulate = false, predicateOf = (m) => m.predicate } = {}) {
  const ms = mentionsOf(layer), byEntry = new Map(ms.map((m) => [m.entry, m])), seen = {}, ground = new Map(), beliefs = new Map(), waitingOn = new Map();
  for (const l of links) if (byEntry.has(l.from) && byEntry.has(l.to)) (waitingOn.get(l.from) ?? waitingOn.set(l.from, []).get(l.from)).push(l);
  const field = new Map();   // the rivals a later mention can join: the latest mention of each lemma, and of each unread-lemma mention
  const effective = (m) => (selfSupport ? { ...m, number: m.number ?? ground.get(m.entry)?.number?.value ?? null, gender: m.gender ?? ground.get(m.entry)?.gender?.value ?? null } : m);
  const land = (b, state, why) => { if (b.state === state) return; b.history.push({ from: b.state, to: state, why }); b.state = state; };
  const lose = (key) => { for (const g of ground.values()) for (const k of ["number", "gender"]) if (g[k]?.belief === key) delete g[k]; };
  // what has been read of predicates and who does them, for the piling up
  const did = new Map(), doers = new Map(), open = [], said = { total: 0, counts: new Map() };
  const company = (p, q, not) => { if (!p || !q || p === q) return 0; const first = doers.get(p), other = doers.get(q); if (!first || !other) return 0; let both = 0; for (const x of first) if (x !== not && other.has(x)) both++; return both ? Math.max(0, Math.log2((both * did.size) / (first.size * other.size))) : 0; };
  const totalOf = (belief, c) => c.base + c.recur + company(belief.predicate, c.predicate, c.lemma);
  const give = (belief, key) => { for (const [x, y] of [[belief.a, belief.b], [belief.b, belief.a]]) for (const k of ["number", "gender"]) if (!x[k] && y[k]) { const g = ground.get(x.entry) ?? ground.set(x.entry, {}).get(x.entry); g[k] ??= { value: y[k], belief: key }; } };
  const rejudge = (belief, key, at) => {
    const t = totalOf(belief, belief.target); let rival = null; for (const c of belief.candidates) { const v = totalOf(belief, c); if (!rival || v > rival.bits) rival = { entry: c.entry, bits: v }; }
    belief.bits = +t.toFixed(4); belief.rival = rival && { entry: rival.entry, bits: +rival.bits.toFixed(4) };
    const holds = t > 0 && (!rival || t > rival.bits + 1e-9);
    if (holds && belief.state !== "held") { land(belief, "held", `sentence ${at}: more independent support than every rival`); give(belief, key); }
    else if (!holds && belief.state === "held") { land(belief, "waiting", `sentence ${at}: reopened, a rival has as much or more`); lose(key); }
    else if (!holds && belief.state === "proposed") land(belief, "waiting", t > 0 ? "a rival has as much" : "no support independent of the proposal");
    belief.why = belief.history.at(-1)?.why ?? null;
  };
  // a sentence closes: what it showed bears on every pair still open, then each is tested again
  const close = (mentions, at) => {
    const arrived = new Map();
    for (const c of mentions) { const p = predicateOf(c); if (!c.lemma || !p) continue; (did.get(c.lemma) ?? did.set(c.lemma, new Set()).get(c.lemma)).add(p); (doers.get(p) ?? doers.set(p, new Set()).get(p)).add(c.lemma); said.counts.set(p, (said.counts.get(p) ?? 0) + 1); said.total++; (arrived.get(c.lemma) ?? arrived.set(c.lemma, []).get(c.lemma)).push(c); }
    for (const { belief, key } of open) {
      for (const [lemma, cs] of arrived) { const hit = belief.byLemma.get(lemma); if (!hit || !belief.predicate) continue;
        if (cs.some((x) => predicateOf(x) === belief.predicate && x.entry !== belief.a.entry && x.entry !== hit.entry && x.order > belief.a.order)) hit.recur += -Math.log2(((said.counts.get(belief.predicate) ?? 0) + 1) / (said.total + said.counts.size + 1)); }
      rejudge(belief, key, at);
    }
  };
  let now = [];
  for (const [i, a] of ms.entries()) {
    now.push(a);
    for (const l of waitingOn.get(a.entry) ?? []) {
      const b = byEntry.get(l.to), key = `same:${l.from}~${l.to}`, skip = selfSupport ? null : BASIS[l.type] ?? null;
      const belief = { link: l, state: "proposed", bits: 0, rival: null, why: null, history: [] }; beliefs.set(key, belief);
      const diff = differenceOf(a, b, ground);
      const own = supportOf(effective(a), effective(b), seen, skip);
      let rival = null; const rivals = []; for (const r of field.values()) { if (r.entry === a.entry || r.entry === b.entry || (r.lemma && r.lemma === b.lemma) || differenceOf(a, r, ground)) continue; const s = supportOf(effective(a), effective(r), seen, skip).bits; rivals.push({ m: r, bits: s }); if (!rival || s > rival.bits) rival = { entry: r.entry, bits: s }; }
      belief.bits = own.bits; belief.rival = rival; belief.channels = own.channels; belief.difference = diff;
      const wouldHold = own.bits > 0 && (!rival || own.bits > rival.bits);
      if (accumulate) {
        if (diff) { land(belief, "refused", diff.channel); belief.why = diff.channel; continue; }
        const cand = (m, bits) => ({ entry: m.entry, lemma: m.lemma, predicate: predicateOf(m), base: bits, recur: 0 });
        Object.assign(belief, { a, b, predicate: predicateOf(a), target: cand(b, own.bits), candidates: rivals.map((r) => cand(r.m, r.bits)) });
        belief.byLemma = new Map(); for (const c of [...belief.candidates, belief.target]) if (c.lemma) belief.byLemma.set(c.lemma, c);
        open.push({ belief, key }); continue;
      }
      if (diff) {
        // it collides only with something her own belief supplied, and would stand without it: reopen that belief, and wait on this one
        if (diff.from.length && wouldHold && !selfSupport) { for (const k of diff.from) { const old = beliefs.get(k); if (old?.state === "held") { land(old, "waiting", `reopened: a join with its own support collides with what this belief supplied (${diff.channel})`); lose(k); } } land(belief, "waiting", "collides with a belief now reopened"); }
        else land(belief, "refused", diff.channel);
      } else if (wouldHold) {
        land(belief, "held", rival ? "more independent support than every rival" : "independent support and no rival");
        for (const [x, y] of [[a, b], [b, a]]) for (const k of ["number", "gender"]) if (!x[k] && y[k]) { const g = ground.get(x.entry) ?? ground.set(x.entry, {}).get(x.entry); g[k] ??= { value: y[k], belief: key }; }
      } else land(belief, "waiting", own.bits > 0 ? "a rival has as much" : "no support independent of the proposal");
    }
    for (const k of ["number", "gender", "lemma", "relation", "predicate"]) if (a[k]) { const t = (seen[k] ??= { counts: new Map(), total: 0 }); t.counts.set(a[k], (t.counts.get(a[k]) ?? 0) + 1); t.total++; }
    field.set(a.lemma ?? a.entry, a);
    if (accumulate && ms[i + 1]?.order !== a.order) { close(now, a.order); now = []; }
  }
  return { beliefs, ground };
}

/** depositBeliefs({ P, dir, doc }, beliefs) → { proposed, tested, landed, unchanged } — her own entries, resting on janus's proposals */
export function depositBeliefs({ P, dir, doc }, beliefs, linkEntry, have) {
  const h = P.open("reading", { dir, writer: WRITER });
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const batch = []; const n = { proposed: 0, tested: 0, landed: 0, unchanged: 0 };
  for (const [addr, b] of beliefs) {
    const prior = have.get(addr), same = prior && prior.body.to === b.state && Math.abs((prior.body.bits ?? 0) - b.bits) < 1e-3;
    if (same) { n.unchanged++; continue; }
    const of = [linkEntry.get(addr)].filter(Boolean);
    if (!prior) { batch.push({ cell: KINDS.belief_proposed, kind: "belief_proposed", addr, of, body: { doc, holder: WRITER, giver: "janus", basis: b.link.type, bound: "more independent support than every rival, and no witnessed difference" } }); n.proposed++; }
    batch.push({ cell: KINDS.belief_test, kind: "belief_test", addr, of, body: { doc, bits: b.bits, channels: b.channels, rival: b.rival, difference: b.difference ? { channel: b.difference.channel, fromBelief: b.difference.from.length > 0 } : null } }); n.tested++;
    batch.push({ cell: KINDS.belief_state, kind: "belief_state", addr, of: prior ? [prior.id] : of, body: { doc, holder: WRITER, to: b.state, from: prior?.body.to ?? "proposed", bits: b.bits, why: b.why ?? b.history.at(-1)?.why ?? null, history: b.history } }); n.landed++;
  }
  if (batch.length) P.weaveMany(h, batch);
  return n;
}

// HIGH IS PROBABILITY. janus's possibilities are all kept; nothing here removes one. Each gets its SHARE of everything that bears on it:
//   from below   janus's activation for it
//   its own      the bits of independent support (supportOf), and, piled up, the later recurrence and company
//   a difference the text itself witnesses weighs it to nothing — still listed, with its witness
//   feed back    what an EARLIER anaphor's probable join passed to a being (a number, a gender) weighs against a later anaphor that clashes with it, by
//                exactly that join's probability: (1 - p). It never adds support (the dark room), and it is never a deletion.
// NONE OF THESE IS HER DEFAULT. With nothing borne on it, an anaphor is nobody's: "none of these" holds the whole share. A candidate takes share from it
// only by evidence beyond chance: its weight is (its part of janus's activation) x (2^bits - 1) x doubt, against 1 for "none". Zero bits: still listed,
// still possible, no probability yet. THE ONE TYPED-IN CHOICE: "none" weighs what the whole field weighs at chance.
// TYPED GAP: first and second person are not weighed here.
export const NONE = "none";
export function weighPossibilities(layer, possible, { feedback = false, piled = false } = {}) {
  const ms = mentionsOf(layer), byEntry = new Map(ms.map((m) => [m.entry, m])), byFrom = new Map(possible.map((x) => [x.from, x])), seen = {}, ground = new Map(), out = new Map();
  const beingOf = (m) => m.lemma ? `${m.lemma}|${m.number ?? ""}` : m.entry;
  // what is read AFTER an anaphor, for the piled-up reading: who is later seen doing what
  const did = new Map(), doers = new Map(), later = new Map(), count = new Map(); let total = 0;
  if (piled) for (const c of ms) if (c.lemma && c.predicate) { (did.get(c.lemma) ?? did.set(c.lemma, new Set()).get(c.lemma)).add(c.predicate); (doers.get(c.predicate) ?? doers.set(c.predicate, new Set()).get(c.predicate)).add(c.lemma); const k = `${c.lemma}\u0001${c.predicate}`; (later.get(k) ?? later.set(k, []).get(k)).push(c.order); count.set(c.predicate, (count.get(c.predicate) ?? 0) + 1); total++; }
  const after = (a, b) => {
    if (!piled || !b.lemma || !a.predicate) return 0;
    const orders = later.get(`${b.lemma}\u0001${a.predicate}`) ?? [], times = new Set(orders.filter((o) => o > a.order)).size, rarity = -Math.log2(((count.get(a.predicate) ?? 0) + 1) / (total + count.size + 1));
    let both = 0; const first = doers.get(a.predicate), other = doers.get(b.predicate); if (first && other && a.predicate !== b.predicate) for (const x of first) if (x !== b.lemma && other.has(x)) both++;
    return times * rarity + (both ? Math.max(0, Math.log2((both * did.size) / (first.size * other.size))) : 0);
  };
  for (const a of ms) {
    const x = byFrom.get(a.entry);
    if (x) {
      const weighed = x.candidates.map((c) => {
        const b = byEntry.get(c.to); if (!b) return null;
        const difference = differenceOf(a, b, null) ?? (c.agrees ? null : { channel: "agreement" });
        const bits = supportOf(a, b, seen, null).bits + after(a, b);
        let doubt = 1; if (feedback) for (const g of ground.get(beingOf(b)) ?? []) if (a[g.k] && !b[g.k] && !meets(a[g.k], g.v)) doubt *= 1 - g.p;
        return { to: c.to, activation: c.activation, bits: +bits.toFixed(4), doubt, difference: difference?.channel ?? null };
      }).filter(Boolean);
      // in logs, so that many bits do not overflow: log weight of each candidate; "none" is 0
      const field = x.candidates.reduce((s, c) => s + c.activation, 0);
      const logs = weighed.map((c) => (c.difference || c.doubt <= 0 || c.bits <= 0 || !(c.activation > 0) ? -Infinity : Math.log2(c.activation / field) + c.bits + Math.log2(1 - 2 ** -c.bits) + Math.log2(c.doubt)));
      const top = Math.max(0, ...logs), sum = logs.reduce((s, l) => s + 2 ** (l - top), 2 ** -top);
      weighed.forEach((c, i) => { c.p = 2 ** (logs[i] - top) / sum; });
      weighed.push({ to: NONE, activation: 0, bits: 0, doubt: 1, difference: null, p: 2 ** -top / sum });
      weighed.sort((p, q) => q.p - p.p || (q.to === NONE) - (p.to === NONE) || q.activation - p.activation);
      out.set(a.entry, weighed);
      for (const c of weighed) { if (!c.p || c.to === NONE) continue; const b = byEntry.get(c.to); for (const k of ["number", "gender"]) if (a[k] && !b[k]) (ground.get(beingOf(b)) ?? ground.set(beingOf(b), []).get(beingOf(b))).push({ k, v: a[k], p: c.p }); }
    }
    for (const k of ["number", "gender", "lemma", "relation", "predicate"]) if (a[k]) { const t = (seen[k] ??= { counts: new Map(), total: 0 }); t.counts.set(a[k], (t.counts.get(a[k]) ?? 0) + 1); t.total++; }
  }
  return out;
}

const hashOf = (text) => createHash("sha256").update(text).digest("hex");

/** depositShares({ P, dir, doc }, readings, restOn, have) → { added, unchanged } — her probabilities, resting on janus's possibilities.
 *  readings: [[name, shares], ...] in the order she reached them; each supersedes the one before. When an anaphor's whole sequence is what the
 *  log already ends with, nothing is written: an unchanged rerun adds no entry. */
export function depositShares({ P, dir, doc }, readings, restOn, have) {
  const h = P.open("reading", { dir, writer: WRITER });
  if (!P.hasKind(h, "belief_share")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:belief_share", body: { name: "belief_share", cell: "EVA·Pattern" } });
  const todo = new Map(); let unchanged = 0;
  for (const from of readings[0]?.[1].keys() ?? []) {
    const steps = readings.map(([reading, shares]) => { const body = (shares.get(from) ?? []).map((c) => [c.to, +c.p.toFixed(4), c.difference]); return { reading, body }; });
    // the whole sequence is told apart by its hash: the shares themselves stand once, in the entries (an older entry holds the sequence written out)
    const sequence = hashOf(JSON.stringify(steps)), prior = have.get(`share:${from}`), had = prior?.body.sequence_sha256 ?? (prior?.body.sequence ? hashOf(prior.body.sequence) : null);
    if (had === sequence) { unchanged++; continue; }
    todo.set(from, { steps, sequence, last: prior?.id });
  }
  let added = 0;
  readings.forEach((_, i) => {
    const froms = [...todo.keys()]; if (!froms.length) return;
    const batch = froms.map((from) => { const t = todo.get(from), s = t.steps[i];
      return { cell: "EVA·Pattern", kind: "belief_share", addr: `share:${from}`, of: [restOn.get(from), t.last].filter(Boolean),
        body: { doc, holder: WRITER, reading: s.reading, shares: s.body, ...(i === readings.length - 1 ? { sequence_sha256: t.sequence } : {}) } }; });
    // an earlier step is written one entry at a time: the next one must name its id
    if (i < readings.length - 1) batch.forEach((input, j) => { todo.get(froms[j]).last = P.weaveUnchained(h, input).id; });
    else P.weaveMany(h, batch);
    added += batch.length;
  });
  return { added, unchanged };
}
