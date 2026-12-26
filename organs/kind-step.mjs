#!/usr/bin/env node
// penelope/organs/kind-step.mjs — HER STEP ON THE LOG FOR KINDS OF REFERENTS (typed Link → Kind). One process; it is given the log's folder and a seed and nothing
// else. It loads no other part: what a referent does and undergoes reaches it as janus's link entries on that log (janus.link: a doing with its kāraka slots
// filled by referent ids), and what forms leaves it as hers. organs/kind.mjs does the forming (pure); this file reads and writes the log.
//   node organs/kind-step.mjs <logdir> form     every link that stands on the log: kinds formed across works, written with their members
//   node organs/kind-step.mjs <logdir> show     what stands: each kind with its counts, what it takes and what it is cut against (no word: none is here)
//   node organs/kind-step.mjs <logdir> at           AT EVERY NEED THAT STANDS OPEN (owner, 2026-12-25: a neuron "requires a task to need to accopmlish, the for whom"): first credit, for calls that have
//                                                   since been shown right or wrong; then, for each open word janus's link waits for, the kinds formed at earlier needs, and only if none settles it one
//                                                   forming, from the cases that bear on it. Started after janus's link step; janus's link step is started again after it. Header of `atNeeds` below.
//   penelope.kind         (SIG·Pattern)  kind:<id>                 one kind: its contexts (slots of doings, by key), its first-band groups, core members, works,
//                                                                 the line it cleared, what it takes, what it does not meet where a rival does. Rests on its members.
//   penelope.kind_member  (REC·Figure)   member:<kind>:<referent>  one referent recognised as of the kind by the contexts it carries; rests (`of`) on the LINK
//                                                                 entries where it fills them, so a kind walks down: kind, member, link, place, the saved rows.
//   penelope.kind_run     (EVA·Pattern)  kinds:<seed>:<works>      what the run read and formed, the lines, and its typed gaps
// Run again on the same log it adds nothing. A kind that no longer forms is ended (appended, resting on the old one), never erased.
// env: PHAROS_LIB (the log library's module, a path or a file URL; no default); KIND_SEED (the null is dealt: no default).
// It reads only janus.link entries written by janus. The slot's word class is not on a link, so a kind's share in a word class is not said here (`class_unread`).
import path from "node:path"; import { existsSync, realpathSync } from "node:fs"; import { fileURLToPath, pathToFileURL } from "node:url";
import { unitsOf, formKinds, describe, waysOf, proves, slotKey, TYPE, MIN_CONTEXTS, HALF_SHARE } from "./kind.mjs";
import { BOUND, HALF, DEALS, dealer } from "./form.mjs";

export const WRITER = "penelope", FAMILIES = Object.freeze(["x", "f"]);
export const KINDS = Object.freeze({ "penelope.kind": "SIG·Pattern", "penelope.kind_member": "REC·Figure", "penelope.kind_run": "EVA·Pattern" });
export const GAPS = Object.freeze([{ gap: "typed_dials", detail: `a unit needs ${MIN_CONTEXTS} contexts; a context counts at a share of ${HALF_SHARE} or more; form.mjs BOUND ${BOUND}, HALF ${HALF}, DEALS ${DEALS}` },
  { gap: "never_not_cross_checked", detail: "what a kind does not meet is not checked with its strongest work left out" }, { gap: "class_unread", detail: "a link carries no word class: a kind's share in one is not said here" },
  { gap: "doing_known_by_alias", detail: "the word-keyed family knows a doing across works by janus's alias key (a word under a hash)" }, { gap: "referent_within_one_read", detail: "a referent id holds within one read: a unit is a referent in one work" },
  { gap: "kind_not_recognised_across_runs", detail: "an id is the hash of how a kind formed: after more reading it forms again under a new id and the old one is ended; matching old to new by where they fire (organs/recognise.mjs) is not done here" }]);

/** linksOn(P, h) → the janus.link entries that stand (newest at each address, proposed, not taken back): [{ id, addr, body }] */
export function linksOn(P, h) { const all = P.entries(h), gone = P.takenBack(all), newest = new Map(); for (const e of all) if (e.kind === "janus.link" && e.by === "janus" && !gone.has(e.id) && !(newest.get(e.addr)?.at > e.at)) newest.set(e.addr, e);
  return [...newest.values()].filter((e) => e.body.standing === "proposed").map((e) => ({ id: e.id, addr: e.addr, body: e.body })); }

/** formOnLog({ P, dir, seed }) → { works, links, units, kinds, members, added, ended, unchanged, families } */
export function formOnLog({ P, dir, seed }) {
  if (!seed) throw new TypeError("typed gap: the null is dealt: a seed is needed (KIND_SEED)");
  const h = P.open("reading", { dir, writer: WRITER }), defs = Object.entries(KINDS).filter(([name]) => !P.hasKind(h, name)).map(([name, cell]) => ({ cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } })); if (defs.length) P.weaveMany(h, defs);
  const links = linksOn(P, h), units = unitsOf(links), works = new Set(links.map((l) => l.body.doc)).size, want = [], families = {};
  for (const family of FAMILIES) { const F = formKinds(units, { seed, family }), said = describe(F.kinds, F.strands, { line: F.info.threshold }); families[family] = { strands: F.strands.length, cuts: F.info.cuts, line: F.info.threshold, dealtTop: F.info.dealtTop ?? null, pairsTried: F.info.pairsTried ?? null, firstBand: F.first.length, kinds: F.kinds.length, merges: F.info.merges };
    F.kinds.forEach((K, i) => { const core = K.core.map((x) => F.strands[x]), own = new Set(K.contexts), ws = new Set(core.map((u) => u.work));
      const members = core.map((u) => { const unit = units.get(u.id), carries = u.features.filter((f) => own.has(f)); return { addr: `member:${K.id}:${u.id}`, of: [...new Set(carries.flatMap((c) => unit.ctx.get(c).links))], body: { kind: K.id, referent: u.id, doc: u.work, carries, fit: carries.length, standing: "recognised" } }; });
      const per = K.contexts.map((c) => { const us = F.strands.filter((u) => u.features.includes(c)); return { key: c, units: us.length, works: new Set(us.map((u) => u.work)).size }; });
      want.push({ addr: `kind:${K.id}`, members, body: { id: K.id, type: TYPE, terrain: "Kind", family, standing: "formed", contexts: per, groups: K.groups.length, members: core.length, works: ws.size, line: F.info.threshold, score: Number.isFinite(K.score) ? +K.score.toFixed(4) : null, takes: said[i].takes, never: said[i].never, slot_share: said[i].slot_share, seed } }); }); }
  const have = new Map(), all = P.entries(h), gone = P.takenBack(all); for (const e of all) if (e.by === WRITER && !gone.has(e.id) && (e.kind === "penelope.kind" || e.kind === "penelope.kind_member" || e.kind === "penelope.kind_run") && !(have.get(e.addr)?.at > e.at)) have.set(e.addr, e);
  // every write goes in a few batches (weaveMany): on a long log a single weave re-reads the whole log
  let added = 0, ended = 0, unchanged = 0, memberCount = 0; const seen = new Set(), same = (prior, body, of) => prior && P.canonical(prior.body) === P.canonical(body) && of.every((id) => prior.of.includes(id)), mBatch = [];
  for (const k of want) for (const m of k.members) { memberCount++; seen.add(m.addr); const prior = have.get(m.addr); if (same(prior, m.body, m.of)) { unchanged++; continue; } mBatch.push({ cell: KINDS["penelope.kind_member"], kind: "penelope.kind_member", addr: m.addr, body: m.body, of: prior ? [...m.of, prior.id] : m.of }); }
  if (mBatch.length) { P.weaveMany(h, mBatch); added += mBatch.length; for (const e of P.entries(h)) if (e.by === WRITER && e.kind === "penelope.kind_member" && !(have.get(e.addr)?.at > e.at)) have.set(e.addr, e); }
  const batch = [];
  for (const k of want) { const ids = k.members.map((m) => have.get(m.addr).id); seen.add(k.addr); const prior = have.get(k.addr); if (same(prior, k.body, ids)) { unchanged++; continue; } batch.push({ cell: KINDS["penelope.kind"], kind: "penelope.kind", addr: k.addr, body: k.body, of: prior ? [...ids, prior.id] : ids }); }
  for (const [addr, e] of have) if (!seen.has(addr) && e.kind !== "penelope.kind_run" && !e.body.formed_at && e.body.standing !== "ended") { batch.push({ cell: e.cell, kind: e.kind, addr, body: { ...e.body, standing: "ended" }, of: [e.id] }); ended++; }
  added += batch.length - ended;
  const runAddr = `kinds:${seed}:${works}`, runBody = { seed, works, links: links.length, units: units.size, kinds: want.length, members: memberCount, families, type: TYPE, gaps: GAPS }, stood = have.get(runAddr);
  if (!stood || P.canonical(stood.body) !== P.canonical(runBody)) { batch.push({ cell: KINDS["penelope.kind_run"], kind: "penelope.kind_run", addr: runAddr, body: runBody, ...(stood ? { of: [stood.id] } : {}) }); added++; }
  if (batch.length) P.weaveMany(h, batch);
  return { works, links: links.length, units: units.size, kinds: want.length, members: memberCount, added, ended, unchanged, families };
}

// ── AT A NEED ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// A NEED is her own open belief (penelope.entity_belief with `need`) that janus.link waits for with two outcomes or more ("none of these" is one). Janus's link IS the stake: it rests on the belief and holds the
//   slot open. No link that waits: nothing would change, so it is no need (`no_difference`). Janus's step not run yet: `not_worked`, which is another thing and is said apart.
// A CASE is a slot whose one was SHOWN by something that does not rest on a call of hers: a person's telling, or a later sentence that tells the same doing again with a noun in that slot and at least one other slot on the
//   same one. Every way it could have been settled goes in, the right one and the others. A call of hers that nothing showed is never a case.
// THE ORDER IN WHICH KINDS ARE TRIED: promoted, then borne less failed here, then elsewhere, then fewest times tried in vain, then most shared contexts, then id. The first TRIED only. So a kind that never helps falls back and is no
//   longer tried; nothing is deleted. Being met with silence moves nothing. Same log, same answer: nothing is ordered by time or entry id.
// TYPED IN, not measured: TRIED, FORMINGS a run, CASES a need, a fifth set aside. NOT DONE: an asker who waits (the chat path): there the line and the asking belong to the reply.
export const TRIED = 8, FORMINGS = 3, CASES = 400;
let recognise, settleNeed, creditShown, standingsOn, restsOn, holdEntities; // her own organs, loaded when a need is worked: `form` and `show` run without them
const organs = async () => { ({ recognise } = await import("./recognise.mjs")); ({ settleNeed, creditShown, standingsOn, restsOn } = await import("./reason-weave.mjs")); ({ holdEntities } = await import("./entity.mjs")); };
const placeAt = (p) => { const [, d, a, b] = /^sha256:(.*)#s(\d+)t([\d.]+)/.exec(p) ?? []; return { doc: d, s: Number(a), t: Number(b) }; };
/** shownLater(links, mention) → { referent, by } | null: the first later sentence that tells the doing at `mention` again, a noun in its slot and another slot on the same one */
export function shownLater(links, mention) {
  const here = links.find((l) => l.body.slots.some((s) => s.mention === mention)); if (!here) return null; const mine = here.body.slots.find((s) => s.mention === mention), key = slotKey(mine), others = here.body.slots.filter((s) => s !== mine && !s.open);
  const noun = (s) => s.basis === "anchor" || s.basis === "same-word", again = links.filter((l) => l.body.doc === here.body.doc && l.body.sentence > here.body.sentence && l.body.doing.alias_key === here.body.doing.alias_key && l.body.doing.polarity === here.body.doing.polarity).sort((a, b) => a.body.sentence - b.body.sentence || placeAt(a.body.doing.place).t - placeAt(b.body.doing.place).t);
  for (const l of again) { const there = l.body.slots.find((s) => slotKey(s) === key && noun(s)); if (!there) continue; const both = others.map((o) => [o, l.body.slots.find((s) => slotKey(s) === slotKey(o) && !s.open)]).filter(([, x]) => x);
    if (both.length && both.every(([o, x]) => o.referent === x.referent) && (mine.possible ?? []).some((x) => x.referent === there.referent)) return { referent: there.referent, by: l.id }; }
  return null;
}
/** what the log holds for this: links, beliefs, collapses, credits, need-formed kinds, the cases */
function needView(P, h) {
  const all = P.entries(h), gone = P.takenBack(all), byId = new Map(all.map((e) => [e.id, e])), links = linksOn(P, h), at = new Map(), newest = new Map(), folded = new Set(), byDoc = new Map(), collapses = all.filter((e) => e.kind === "reason-collapse" && e.addr.startsWith("need:") && !gone.has(e.id));
  for (const l of links) { (byDoc.get(l.body.doc) ?? byDoc.set(l.body.doc, []).get(l.body.doc)).push(l); for (const s of l.body.slots) (at.get(s.mention) ?? at.set(s.mention, []).get(s.mention)).push(l); }
  for (const e of all) { if (gone.has(e.id)) continue; if (["penelope.entity_belief", "penelope.kind", "reason-standing"].includes(e.kind)) newest.set(e.addr, e); if (e.kind === "janus.link_fold") folded.add(e.body.doc); }
  const hers = (id) => collapses.some((c) => restsOn(byId, id, c.id)), beliefs = [...newest.values()].filter((e) => e.kind === "penelope.entity_belief"), cases = new Map();
  for (const b of beliefs) { const m = b.body.mention, l = at.get(m)?.[0]; if (!l || (b.body.possible ?? []).length < 2) continue; let shown = null; const rests = b.body.standing === "told" ? collapses.find((c) => restsOn(byId, b.id, c.id) && c.body.verdict === "chosen") : null;
    if (b.body.standing === "told") { if (b.body.told && !(rests && rests.body.chosen.value === b.body.told)) shown = { referent: b.body.told, by: b.id }; } else { shown = shownLater(byDoc.get(b.body.doc), m); if (shown && hers(shown.by)) shown = null; }
    if (!shown) continue; const ways = waysOf(byDoc.get(b.body.doc), m); if (ways.length) cases.set(m, { mention: m, doc: b.body.doc, by: shown.by, link: l.id, ways: ways.map((w) => ({ ...w, right: w.referent === shown.referent })) }); }
  return { all, gone, byId, links, byDoc, at, beliefs, folded, collapses, cases, credits: all.filter((e) => e.kind === "reason-credit" && e.body.outcome && !gone.has(e.id)), standings: [...newest.values()].filter((e) => e.kind === "reason-standing"), kinds: [...newest.values()].filter((e) => e.kind === "penelope.kind" && e.body.formed_at && e.body.standing === "formed") };
}
const carries = (way, contexts) => { let n = 0; for (const c of contexts) if (way.ctx.has(c)) n++; return n; }, isOf = (way, contexts) => carries(way, contexts) >= MIN_CONTEXTS;
/** expects(need, contexts, cases) → { chosen, share, right, met, texts } | { chosen: null, why }: which one the kind settles the need on. Of the ways of this kind, the share that proved right (half a count added), counted
 *  with the kind's strongest text left out, is what those of the need's ways that are of it have between them, parted by the reader's shares; the others and "none of these" have what is left. One is taken when it
 *  outweighs all of that together. The call must be the same whichever one text is left out, and the right ways must come from two texts or more. */
export function expects(need, contexts, cases) {
  const by = new Map(); let met = 0, right = 0; for (const c of cases) for (const w of c.ways) { if (!isOf(w, contexts)) continue; const x = by.get(c.doc) ?? by.set(c.doc, { n: 0, r: 0 }).get(c.doc); x.n++; met++; if (w.right) { x.r++; right++; } }
  const docs = [...by].sort((a, b) => b[1].r - a[1].r || b[1].n - a[1].n || (a[0] < b[0] ? -1 : 1)), texts = docs.filter(([, x]) => x.r).length, no = (why) => ({ chosen: null, why, right, met, texts }); if (texts < 2) return no("shown right in fewer than two texts");
  const of = need.ways.filter((w) => isOf(w, contexts)).sort((a, b) => b.share - a.share || (a.referent < b.referent ? -1 : 1)), all = of.reduce((s, w) => s + w.share, 0); if (!of.length || !(all > 0)) return no("none of these is of the kind");
  const call = (x) => { const v = ((right - x.r + 0.5) / (met - x.n + 1)) * (of[0].share / all); return v > 0.5 ? v : null; }; if (call(docs[0][1]) == null) return no("no one outweighs the rest"); if (docs.some(([, x]) => call(x) == null)) return no("it hangs on one text");
  return { chosen: of[0].referent, share: +call(docs[0][1]).toFixed(4), right, met, texts };
}

/** atNeeds({ P, dir, seed }) → { credited, needs, no_difference, not_worked, settled, tried_in_vain, formed, recognised, standings } */
export async function atNeeds({ P, dir, seed }) {
  if (!seed) throw new TypeError("typed gap: the null is dealt: a seed is needed (KIND_SEED)"); await organs();
  const h = P.open("reading", { dir, writer: WRITER }), said = { credited: [], needs: 0, no_difference: 0, not_worked: 0, settled: 0, tried_in_vain: 0, formed: 0, recognised: 0, standings: 0 }, touched = new Set();
  // 1. CREDIT: what was called and has since been shown
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  let V = needView(P, h); const done = new Set(V.credits.map((e) => e.body.collapse)), newestAt = new Map(V.collapses.map((e) => [e.addr, e]));
  for (const c of [...newestAt.values()].filter((e) => e.body.verdict === "chosen" && !done.has(e.id)).sort((a, b) => (a.addr < b.addr ? -1 : 1))) { const m = c.body.need.slot, b = V.beliefs.find((x) => x.body.mention === m); if (!b) continue; let r = null;
    if (b.body.standing === "told") { if (b.body.told !== c.body.chosen.value) r = creditShown(P, h, { collapse: c.id, shown: b.body.told, by: b.id, person: b.body.by }); } // a telling that only agrees is silence
    else { const s = shownLater(V.byDoc.get(b.body.doc) ?? [], m); if (s) r = creditShown(P, h, { collapse: c.id, shown: s.referent, by: s.by }); }
    if (r?.outcome) { said.credited.push({ need: c.addr, kind: c.body.kind, outcome: r.outcome }); touched.add(b.body.doc); } }
  if (said.credited.length) { said.standings = (await standingsOn(P, h)).length; V = needView(P, h); }
  // 2. THE NEEDS that stand open and were not yet worked, by address
  const worked = new Set(V.collapses.map((e) => e.addr)), needs = [];
  for (const b of V.beliefs) { const m = b.body.mention; if (b.body.standing !== "open" || !b.body.need || worked.has(`need:${m}`)) continue; if (!V.folded.has(b.body.doc)) { said.not_worked++; continue; }
    const stake = (V.at.get(m) ?? []).filter((l) => l.body.slots.some((s) => s.mention === m && s.open)); if (!stake.length) { said.no_difference++; continue; }
    const share = new Map(b.body.possible.map((x) => [x.referent, x.share])); needs.push({ sort: "penelope.entity_belief", belief: b.id, mention: m, doc: b.body.doc, waits: { who: "step", id: stake[0].addr }, stake: stake.map((l) => l.id), candidates: b.body.possible, nothing: (b.body.nothing ?? 0) + (b.body.unplaced ?? 0), ways: waysOf(V.byDoc.get(b.body.doc), m).map((w) => ({ ...w, share: share.get(w.referent) ?? 0 })) }); }
  const order = (a, b) => { const x = placeAt(a.mention), y = placeAt(b.mention); return b.stake.length - a.stake.length || (x.doc < y.doc ? -1 : x.doc > y.doc ? 1 : 0) || x.s - y.s || x.t - y.t; }; needs.sort(order); said.needs = needs.length;
  let formings = 0; const looks = V.collapses.filter((e) => e.body.forming).length, kinds = V.kinds.map((e) => ({ id: e.body.id, entry: e.id, contexts: e.body.contexts.map((c) => c.key) }));
  for (const n of needs) { const mineAt = placeAt(n.mention), cases = [...V.cases.values()].filter((c) => { if (c.doc !== n.doc) return true; const p = placeAt(c.mention), by = V.byId.get(c.by); return p.s < mineAt.s && (by.kind !== "janus.link" || by.body.sentence < mineAt.s); }); // what stood before the need: other texts, and this one up to here
    const head = `${n.sort}>${n.waits.who}`, net = (id, here) => V.credits.reduce((s, e) => s + (e.body.shape?.startsWith(`kind:${id}|`) && (e.body.shape === `kind:${id}|${head}`) === here ? (e.body.ok ? 1 : -1) : 0), 0), vain = (id) => V.collapses.filter((e) => e.body.tried?.includes(id) && e.body.kind !== id).length, best = (k) => Math.max(0, ...n.ways.map((w) => carries(w, k.contexts)));
    const rank = kinds.map((k) => ({ k, fit: best(k), up: V.standings.some((e) => e.body.head === head && e.body.route === `kind:${k.id}` && e.body.state === "promoted") ? 1 : 0, here: net(k.id, true), away: net(k.id, false), vain: vain(k.id) })).filter((x) => x.fit >= MIN_CONTEXTS).sort((a, b) => b.up - a.up || b.here - a.here || b.away - a.away || a.vain - b.vain || b.fit - a.fit || (a.k.id < b.k.id ? -1 : 1)).slice(0, TRIED).map((x) => x.k), tried = [];
    const attempt = (k) => { const x = expects(n, k.contexts, cases); tried.push(k.id); return x.chosen ? { k, x } : null; }; let got = null, forming = false; for (const k of rank) if ((got = attempt(k))) break;
    if (!got && formings < FORMINGS && cases.length && n.ways.some((w) => w.ctx.size >= MIN_CONTEXTS)) { formings++; forming = true; const made = formAt(P, h, { n, cases, seed, kinds, looks: looks + formings }); said.formed += made.filter((k) => !k.known).length; said.recognised += made.filter((k) => k.known).length; for (const k of made) { const i = kinds.findIndex((x) => x.id === k.id); if (i >= 0) kinds[i] = k; else kinds.push(k); } for (const k of made) if (!tried.includes(k.id) && (got = attempt(k))) break; }
    const leaning = n.candidates[0]?.referent ?? null, used = { slots: cases.length, texts: new Set(cases.map((c) => c.doc)).size };
    await settleNeed(P, h, n, { chosen: got?.x.chosen ?? null, kind: got?.k.id ?? null, kindEntry: got?.k.entry ?? null, tried, forming, expects: got ? { share: got.x.share, right: got.x.right, met: got.x.met, texts: got.x.texts } : null, without: { standing: "open", leaning }, changed: got ? got.x.chosen !== leaning : false, cases: used });
    if (got) { said.settled++; touched.add(n.doc); } else said.tried_in_vain++; }
  for (const doc of [...touched].sort()) holdEntities({ P, dir, doc }); // her beliefs and loans as they now stand; what follows from them is janus's
  return said;
}

/** one forming, at the need `n`: the cases that share two contexts with a way of the need, set among as many dealt from the log; a fifth of the slots set aside to know a kind again by */
function formAt(P, h, { n, cases, seed, kinds, looks }) {
  const s = `${seed}|${n.mention}`, lot = (label, xs) => { const r = dealer(`${s}|${label}`), by = new Map(); for (const x of [...xs].sort((a, b) => (a.mention < b.mention ? -1 : 1)).map((c) => [r(), c]).sort((a, b) => a[0] - b[0])) (by.get(x[1].doc) ?? by.set(x[1].doc, []).get(x[1].doc)).push(x[1]); const out = [], rows = [...by.values()]; for (let i = 0; rows.some((l) => i < l.length); i++) for (const l of rows) if (i < l.length) out.push(l[i]); return out; }; // by lot, evenly over the texts
  const take = (xs, most) => { const out = []; let k = 0; for (const c of xs) { if (k + c.ways.length > most) break; out.push(c); k += c.ways.length; } return out; }, bears = (c) => c.ways.some((w) => n.ways.some((v) => carries(w, [...v.ctx.keys()]) >= MIN_CONTEXTS));
  const near = take(lot("bearing", cases.filter(bears)), CASES / 2), far = take(lot("dealt", cases.filter((c) => !near.includes(c))), CASES / 2), r = dealer(`${s}|aside`), pool = [...near, ...far].map((c) => ({ c, aside: r() < 0.2 })), use = pool.filter((x) => !x.aside).flatMap((x) => x.c.ways), aside = pool.filter((x) => x.aside).flatMap((x) => x.c.ways);
  const units = new Map(use.map((w) => [w.id, w])), F = formKinds(units, { seed: s, family: "r", bound: 1 }), right = new Set(F.strands.flatMap((u, i) => (units.get(u.id).right ? [i] : []))), cut = proves(F.kinds.map((k) => k.core), F.strands, right, { seed: s, looks }), kept = F.kinds.map((K, i) => ({ K, cut: cut.by[i] })).filter((x) => x.cut.keeps);
  if (!kept.length) return [];
  const fires = (id, contexts) => ({ id, at: aside.flatMap((w, i) => (isOf(w, contexts) ? [i] : [])) }), A = kept.map((x) => fires(x.K.id, x.K.contexts)), B = kinds.map((k) => fires(k.id, k.contexts)), same = B.length && aside.length ? recognise(A, B, { N: aside.length, textOf: aside.map((w) => w.work), seed: s }).same : [], byId = new Map(cases.map((c) => [c.mention, c]));
  return kept.sort((a, b) => b.cut.without - a.cut.without || (a.K.id < b.K.id ? -1 : 1)).map(({ K, cut: c }) => { const known = same.find((x) => x.a === K.id)?.b ?? null, id = known ?? K.id, core = K.core.map((i) => units.get(F.strands[i].id)), of = [...new Set(core.flatMap((w) => [byId.get(w.mention).link, byId.get(w.mention).by]))], prior = known ? kinds.find((k) => k.id === known).entry : null;
    const e = P.weave(h, { cell: KINDS["penelope.kind"], kind: "penelope.kind", addr: `kind:${id}`, of: [n.belief, ...of, ...(prior ? [prior] : [])], body: { id, type: TYPE, terrain: "Kind", family: "r", standing: "formed", formed_at: n.belief, waits: n.waits, contexts: K.contexts.map((key) => { const us = F.strands.filter((u) => u.features.includes(key)); return { key, units: us.length, works: new Set(us.map((u) => u.work)).size }; }), groups: K.groups.length, members: core.length, works: new Set(core.map((w) => w.work)).size,
      right: core.filter((w) => w.right).length, among: { ways: F.strands.length, right: right.size }, line: F.info.threshold, score: Number.isFinite(K.score) ? +K.score.toFixed(4) : null, proved: { line: +cut.line.toFixed(4), without_strongest: +c.without.toFixed(4), texts: c.works }, recognised: known ? "the older id is kept" : !B.length ? "no older kind" : A.find((x) => x.id === K.id).at.length < 2 ? "cannot be judged" : "none", takes: [], never: [], slot_share: null, seed: s } });
    return { id, entry: e.id, contexts: K.contexts, known: !!known }; });
}

/** kindsOn(P, h) → the kinds that stand on the log, each with its members: [{ entry, body, members: [{ entry, body, of }] }] */
export function kindsOn(P, h) { const all = P.entries(h), gone = P.takenBack(all), newest = new Map(); for (const e of all) if (e.by === WRITER && !gone.has(e.id) && (e.kind === "penelope.kind" || e.kind === "penelope.kind_member") && !(newest.get(e.addr)?.at > e.at)) newest.set(e.addr, e);
  const members = new Map(); for (const e of newest.values()) if (e.kind === "penelope.kind_member" && e.body.standing === "recognised") (members.get(e.body.kind) ?? members.set(e.body.kind, []).get(e.body.kind)).push({ entry: e.id, body: e.body, of: e.of });
  return [...newest.values()].filter((e) => e.kind === "penelope.kind" && e.body.standing === "formed").map((e) => ({ entry: e.id, body: e.body, members: members.get(e.body.id) ?? [] })).sort((a, b) => (a.body.id < b.body.id ? -1 : 1)); }

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) { // run as a command, by whatever path
  const [dirArg, verb] = process.argv.slice(2), refuse = (why) => { console.error(`refused: ${why}`); process.exit(2); };
  if (!dirArg || !["form", "at", "show"].includes(verb)) refuse("usage: node organs/kind-step.mjs <logdir> form | at | show");
  const lib = process.env.PHAROS_LIB; if (!lib) refuse("set PHAROS_LIB to the log library's module: she holds no log library of her own");
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href), dir = path.resolve(dirArg);
  if (verb === "at") { if (!process.env.KIND_SEED) refuse("set KIND_SEED: the null is dealt, so a seed is needed"); console.log(JSON.stringify({ penelope: "at needs", ...(await atNeeds({ P, dir, seed: process.env.KIND_SEED })) })); }
  else if (verb === "form") { if (!process.env.KIND_SEED) refuse("set KIND_SEED: the null is dealt, so a seed is needed"); console.log(JSON.stringify({ penelope: "kinds formed", ...formOnLog({ P, dir, seed: process.env.KIND_SEED }) })); }
  else for (const k of kindsOn(P, P.open("reading", { dir, writer: WRITER }))) console.log(`${k.body.id} ${k.body.family} contexts ${k.body.contexts.length} members ${k.body.members} works ${k.body.works} takes ${k.body.takes.length} not-met ${k.body.never.map((n) => `${n.karaka} (${n.met} of ${n.expected} expected; rival ${n.rival})`).join(", ") || "none"} | commonest slot ${k.body.slot_share?.slot} ${k.body.slot_share?.share} (base ${k.body.slot_share?.base})`);
}
