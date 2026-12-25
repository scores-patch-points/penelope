#!/usr/bin/env node
// penelope/organs/kind-step.mjs — HER STEP ON THE LOG FOR KINDS OF REFERENTS (typed Link → Kind). One process; it is given the log's folder and a seed and nothing
// else. It loads no other part: what a referent does and undergoes reaches it as janus's link entries on that log (janus.link: a doing with its kāraka slots
// filled by referent ids), and what forms leaves it as hers. organs/kind.mjs does the forming (pure); this file reads and writes the log.
//   node organs/kind-step.mjs <logdir> form     every link that stands on the log: kinds formed across works, written with their members
//   node organs/kind-step.mjs <logdir> show     what stands: each kind with its counts, what it takes and what it is cut against (no word: none is here)
//   penelope.kind         (SIG·Pattern)  kind:<id>                 one kind: its contexts (slots of doings, by key), its first-band groups, core members, works,
//                                                                 the line it cleared, what it takes, what it does not meet where a rival does. Rests on its members.
//   penelope.kind_member  (REC·Figure)   member:<kind>:<referent>  one referent recognised as of the kind by the contexts it carries; rests (`of`) on the LINK
//                                                                 entries where it fills them, so a kind walks down: kind, member, link, place, the saved rows.
//   penelope.kind_run     (EVA·Pattern)  kinds:<seed>:<works>      what the run read and formed, the lines, and its typed gaps
// Run again on the same log it adds nothing. A kind that no longer forms is ended (appended, resting on the old one), never erased.
// env: PHAROS_LIB (the log library's module, a path or a file URL; no default); KIND_SEED (the null is dealt: no default).
// It reads only janus.link entries written by janus. The slot's word class is not on a link, so a kind's share in a word class is not said here (`class_unread`).
import path from "node:path"; import { existsSync, realpathSync } from "node:fs"; import { fileURLToPath, pathToFileURL } from "node:url";
import { unitsOf, formKinds, describe, TYPE, MIN_CONTEXTS, HALF_SHARE } from "./kind.mjs";
import { BOUND, HALF, DEALS } from "./form.mjs";

export const WRITER = "penelope", FAMILIES = Object.freeze(["x", "f"]);
export const KINDS = Object.freeze({ "penelope.kind": "SIG·Pattern", "penelope.kind_member": "REC·Figure", "penelope.kind_run": "EVA·Pattern" });
export const GAPS = Object.freeze([{ gap: "typed_dials", detail: `a unit needs ${MIN_CONTEXTS} contexts; a context counts at a share of ${HALF_SHARE} or more; form.mjs BOUND ${BOUND}, HALF ${HALF}, DEALS ${DEALS}` },
  { gap: "never_not_cross_checked", detail: "what a kind does not meet is not checked with its strongest work left out" }, { gap: "class_unread", detail: "a link carries no word class: a kind's share in one is not said here" },
  { gap: "doing_known_by_alias", detail: "the word-keyed family knows a doing across works by janus's alias key (a word under a hash)" }, { gap: "referent_within_one_read", detail: "a referent id holds within one read: a unit is a referent in one work" },
  { gap: "kind_not_recognised_across_runs", detail: "an id is the hash of how a kind formed: after more reading it forms again under a new id and the old one is ended; matching old to new by where they fire (organs/recognise.mjs) is not done here" }]);

/** linksOn(P, h) → the janus.link entries that stand (newest at each address, proposed, not taken back): [{ id, body }] */
export function linksOn(P, h) { const all = P.entries(h), gone = P.takenBack(all), newest = new Map(); for (const e of all) if (e.kind === "janus.link" && e.by === "janus" && !gone.has(e.id) && !(newest.get(e.addr)?.at > e.at)) newest.set(e.addr, e);
  return [...newest.values()].filter((e) => e.body.standing === "proposed").map((e) => ({ id: e.id, body: e.body })); }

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
  for (const [addr, e] of have) if (!seen.has(addr) && e.kind !== "penelope.kind_run" && e.body.standing !== "ended") { batch.push({ cell: e.cell, kind: e.kind, addr, body: { ...e.body, standing: "ended" }, of: [e.id] }); ended++; }
  added += batch.length - ended;
  const runAddr = `kinds:${seed}:${works}`, runBody = { seed, works, links: links.length, units: units.size, kinds: want.length, members: memberCount, families, type: TYPE, gaps: GAPS }, stood = have.get(runAddr);
  if (!stood || P.canonical(stood.body) !== P.canonical(runBody)) { batch.push({ cell: KINDS["penelope.kind_run"], kind: "penelope.kind_run", addr: runAddr, body: runBody, ...(stood ? { of: [stood.id] } : {}) }); added++; }
  if (batch.length) P.weaveMany(h, batch);
  return { works, links: links.length, units: units.size, kinds: want.length, members: memberCount, added, ended, unchanged, families };
}

/** kindsOn(P, h) → the kinds that stand on the log, each with its members: [{ entry, body, members: [{ entry, body, of }] }] */
export function kindsOn(P, h) { const all = P.entries(h), gone = P.takenBack(all), newest = new Map(); for (const e of all) if (e.by === WRITER && !gone.has(e.id) && (e.kind === "penelope.kind" || e.kind === "penelope.kind_member") && !(newest.get(e.addr)?.at > e.at)) newest.set(e.addr, e);
  const members = new Map(); for (const e of newest.values()) if (e.kind === "penelope.kind_member" && e.body.standing === "recognised") (members.get(e.body.kind) ?? members.set(e.body.kind, []).get(e.body.kind)).push({ entry: e.id, body: e.body, of: e.of });
  return [...newest.values()].filter((e) => e.kind === "penelope.kind" && e.body.standing === "formed").map((e) => ({ entry: e.id, body: e.body, members: members.get(e.body.id) ?? [] })).sort((a, b) => (a.body.id < b.body.id ? -1 : 1)); }

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) { // run as a command, by whatever path
  const [dirArg, verb] = process.argv.slice(2), refuse = (why) => { console.error(`refused: ${why}`); process.exit(2); };
  if (!dirArg || !["form", "show"].includes(verb)) refuse("usage: node organs/kind-step.mjs <logdir> form | show");
  const lib = process.env.PHAROS_LIB; if (!lib) refuse("set PHAROS_LIB to the log library's module: she holds no log library of her own");
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href), dir = path.resolve(dirArg);
  if (verb === "form") { if (!process.env.KIND_SEED) refuse("set KIND_SEED: the null is dealt, so a seed is needed"); console.log(JSON.stringify({ penelope: "kinds formed", ...formOnLog({ P, dir, seed: process.env.KIND_SEED }) })); }
  else for (const k of kindsOn(P, P.open("reading", { dir, writer: WRITER }))) console.log(`${k.body.id} ${k.body.family} contexts ${k.body.contexts.length} members ${k.body.members} works ${k.body.works} takes ${k.body.takes.length} not-met ${k.body.never.map((n) => `${n.karaka} (${n.met} of ${n.expected} expected; rival ${n.rival})`).join(", ") || "none"} | commonest slot ${k.body.slot_share?.slot} ${k.body.slot_share?.share} (base ${k.body.slot_share?.base})`);
}
