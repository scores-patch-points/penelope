// penelope/organs/who-held.mjs — WHO IS WHO, HELD ON THE LOG. janus offers, a kept reading habit says how much each offer bears, and Penelope holds
// (beings-held.mjs: none is her default). What she holds goes into the log, one entry per mention judged, revised by new entries, never overwritten.
//   penelope.join   (REC·Figure)  standing "held" (to = the earlier mention it is one with) | "none" | "withdrawn"; basis "weighed" by her, or
//                                 "given" (janus's same-word link, not hers to weigh) | "told" (a named source corrected it; the latest telling stands, and she
//                                 does not weigh it again: a typed gap, tellings are not yet tested against each other); the habit's sha;
//                                 rests on the mention, the offer, the prior entry. `read`: the mentions (positions in reading order) whose being
//                                 the judgement looked at
//   reading.difference (SIG·Figure) a call that was overturned: what it was, what it is now, who told, and the clues that carried the old call
//                                 against the new one. Nothing is learned from it yet
// The habit is Panini's (scripts/coref-habit.mjs), learned over one admission habit, and only good over mentions admitted that way:
//   PANINI_HABITS_DIR  the folder of kept habits;  PANINI_HOME  the Panini checkout that reads them
// THE SAFE PASSES (Panini tables/who-passes.json, read when present; PANINI_SIEVES=off to leave them out): what they join is not weighed; its basis on the log
// is "sieve". They are given the speakers a CALLER declared on the layer's sentences (speakersOf: khora records them from declared turns, janus layerOf carries them);
// a sentence with none declared has none: quotation marks and the floor held are all the sieves have there. The document's `source` is who told it, never a speaker.
// No folder named, or none for the language: she weighs nothing and the gap no_linking_habit is named. A habit missing, with changed bytes, or learned
// over another admission than the one khora's run names: a refusal, never a quiet fall back.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { holdBeings, reholdBeings, looked, wouldMove } from "./beings-held.mjs";
import { mentionsOf, differenceOf, WRITER } from "./identity-beliefs.mjs";
import { floorsOf, partyOf, accessOf } from "./floors.mjs";

export const KIND = "penelope.join";
export const DIFFERENCE = "reading.difference";
const WHO = ["third", "speech", "noun"];
/** declared order of judging: surer kinds first (nouns, then first and second person, then third) */
const RANK = { noun: 0, speech: 1, third: 2 };

/** speakersOf(layer) → Map(sentence order → { speaker, addressee? }): who speaks each sentence, as a CALLER declared it (khora's sentence entry, carried by janus layerOf). Panini's sieve pass 1
 *  ("speaker": the I, you and we of one speaker are one) reads this. A sentence with no declared speaker is left out, and with none declared the map is empty: the sieves then run as they did
 *  without one. A speaker is a non-empty string; anything else is no speaker, never a guess. The weigher reports how many sentences had one (`spoken`). */
export function speakersOf(layer) {
  const m = new Map();
  for (const s of layer?.sentences ?? []) if (typeof s.speaker === "string" && s.speaker) m.set(s.order, { speaker: s.speaker, ...(typeof s.addressee === "string" && s.addressee ? { addressee: s.addressee } : {}) });
  return m;
}

// A habit with a keyed copy beside it (Panini's scripts/habit-index.mjs, named for the habit's sha) is looked up clue by clue; without one, or with
// PANINI_HABITS_WHOLE=1, it is read whole and its bytes checked. Which of the two happened is said on the habit returned (`loaded`).
async function kept(folder, habit, paniniHome) {
  const manifest = JSON.parse(readFileSync(path.join(folder, "MANIFEST.json"), "utf8")), e = manifest.find((x) => x.habit === habit);
  if (!e) throw new Error(`no kept habit ${habit} in ${folder}: learn it with Panini's scripts/who-learn.mjs`);
  const indexer = paniniHome && path.join(paniniHome, "scripts", "habit-index.mjs");
  if (process.env.PANINI_HABITS_WHOLE !== "1" && indexer && existsSync(indexer)) {
    const value = await (await import(pathToFileURL(indexer).href)).open(folder, e);
    if (value) return { value, entry: e, loaded: "indexed" };
  }
  const bytes = readFileSync(path.join(folder, e.file)), sha = createHash("sha256").update(bytes).digest("hex");
  if (sha !== e.sha256) throw new Error(`${e.file}: sha256 differs from its manifest`);
  return { value: JSON.parse(gunzipSync(bytes).toString("utf8")), entry: e, loaded: "whole" };
}

/** weigherFor(language, { admission, karakaRows, offersOf }) → { habit: { sha256, name, treebank } | null, gap, reach, weigh(layer, links) }
 *    admission  the sha of the admission habit khora's run names, or null for khora's own rule
 *    weigh(layer, janusLinks) → { offers: [{ from, candidates }], given: Map, first, revised } */
export async function weigherFor(language, { admission = null, karakaRows, offersOf, habitsDir = process.env.PANINI_HABITS_DIR, paniniHome = process.env.PANINI_HOME } = {}) {
  const none = (detail) => ({ habit: null, gap: { gap: "no_linking_habit", language, detail }, weigh: null });
  if (!habitsDir) return none("PANINI_HABITS_DIR is not set");
  if (!existsSync(habitsDir)) throw new Error(`habits folder not found at ${habitsDir}: learn them with Panini's scripts/who-learn.mjs, or unset PANINI_HABITS_DIR`);
  const folders = readdirSync(habitsDir).map((d) => path.join(habitsDir, d)).filter((d) => existsSync(path.join(d, "MANIFEST.json"))
    && JSON.parse(readFileSync(path.join(d, "MANIFEST.json"), "utf8")).some((e) => e.habit === "admission" && e.code === language));
  if (!folders.length) return none(`no habits for ${language} in the habits folder`);
  if (folders.length > 1) throw new Error(`${folders.length} sets of habits for ${language}; keep one in PANINI_HABITS_DIR`);
  const name = admission ? "ranker-learned" : "ranker-khora", { value, entry, loaded } = await kept(folders[0], name, paniniHome);
  if (admission && value.admission !== admission) throw new Error(`the mentions were admitted with habit ${admission.slice(0, 12)}, but ${name} was learned over ${String(value.admission).slice(0, 12)}: admit again, or learn again`);
  const reader = paniniHome && path.join(paniniHome, "scripts", "coref-habit.mjs");
  if (!reader || !existsSync(reader)) throw new Error("a habit is kept but Panini is not found: set PANINI_HOME to a Panini checkout");
  const { habit } = await import(pathToFileURL(reader).href);
  const H = habit({ mentionsOf, differenceOf, karakaRows, floorsOf, partyOf, accessOf, stem: language });
  const models = Object.fromEntries(WHO.map((w) => [w, H.load({ ...value.models[w], K: value.K })]));
  // the safe passes, if Panini names any: their reader, the reporting verbs and head kinds it keeps for this language
  const passFile = path.join(paniniHome, "tables", "who-passes.json"), passes = process.env.PANINI_SIEVES !== "off" && existsSync(passFile) ? JSON.parse(readFileSync(passFile, "utf8")).passes : [];
  let safe = null;
  if (passes.length) {
    const from = async (f) => import(pathToFileURL(path.join(paniniHome, "scripts", f)).href);
    const { sieves } = await from("sieves.mjs"), { reports } = await from("reports.mjs"), { quotations } = await from("lists.mjs");
    const verbs = new Set((await kept(folders[0], "reporting", null)).value.verbs), kinds = (await kept(folders[0], "kinds", null)).value;
    const R = reports({ describe: H.describe, karakaRows, stem: language, quotations }), known = { types: new Map(kinds.types), genders: new Map(kinds.genders) };
    safe = (layer) => {
      const floored = H.describe(layer, { roles: "karaka", floors: { held: (x, m) => R.floorsFor(x, m, verbs, floorsOf) } });
      const out = sieves({ mentions: floored, layer, passes, knowledge: { ...known, speakers: speakersOf(layer), quotes: quotations(layer), quoteSpeakers: R.quoteSpeakers(layer, H.describe(layer), verbs) } });
      const joins = new Map(), last = new Map();
      for (const m of out.mentions) { if (m.predicative) continue; const root = out.root.get(m.entry); if (last.has(root)) joins.set(m.entry, last.get(root)); last.set(root, m.entry); }
      return joins;
    };
  }
  const setUp = (layer, links, told) => {
    const offered = WHO.map((w) => [w, offersOf(layer, { reach: value.reach, who: w })]), whoOf = new Map(offered.flatMap(([w, list]) => list.map((o) => [o.from, w])));
    const offers = offered.flatMap(([, list]) => list.filter((o) => o.candidates.length)), asked = new Map(offers.map((o) => [o.from, o.candidates.map((c) => c.to)]));
    const given = new Map(links.filter((l) => l.type === "same-lemma" && !asked.has(l.from)).map((l) => [l.from, l.to]));
    const sieved = new Set();
    for (const [from, to] of safe?.(layer) ?? []) { given.set(from, to); asked.delete(from); sieved.add(from); }
    // what a source has told is not hers to weigh: it stands among the givens
    for (const [from, to] of told) { asked.delete(from); if (to) given.set(from, to); else given.delete(from); }
    const ms = H.describe(layer, { roles: "karaka" });
    const score = (a, c, beingOf) => models[whoOf.get(a.entry)](a, c, beingOf), rank = (a) => RANK[whoOf.get(a.entry)];
    for (const from of told.keys()) sieved.delete(from);
    return { offers: offers.filter((o) => !told.has(o.from)), asked, given, ms, score, rank, whoOf, sieved };
  };
  function weigh(layer, links, { told = new Map() } = {}) {
    const x = setUp(layer, links, told);
    const out = holdBeings({ order: x.ms, offers: x.asked, given: x.given, score: x.score, rank: x.rank });
    const at = new Map(x.ms.map((m, i) => [m.entry, i]));
    const reads = new Map([...out.reads].map(([a, seen]) => [a, [...seen].map((e) => at.get(e)).filter((i) => i !== undefined).sort((p, q) => p - q)]));
    return { offers: x.offers, given: new Map([...x.given].filter(([f]) => !told.has(f))), first: out.first, revised: out.revised, reads, passes: out.passes, settled: out.settled, told, sieved: x.sieved, spoken: speakersOf(layer).size };
  }
  /** rejudge(layer, links, { joins, from, to, check }) — one call is told otherwise. joins: Map mention → the newest join body. Only what read a changed
   *  being is judged again. check: also weigh everything afresh with the same telling, to see whether the short way reached the same calls. */
  function rejudge(layer, links, { joins, from, to, check = false }) {
    const told = new Map([...joins].filter(([, b]) => b.basis === "told").map(([f, b]) => [f, b.to]));
    const x = setUp(layer, links, told), at = new Map(x.ms.map((m, i) => [m.entry, i]));
    if (!at.has(from) || (to && !at.has(to))) throw new Error("no such mention in this document");
    if (to && at.get(to) === at.get(from)) throw new Error("a mention is not told to be itself");
    const pointer = new Map([...joins].filter(([, b]) => b.standing === "held").map(([f, b]) => [f, b.to]));
    const reads = new Map();
    for (const [a] of x.asked) { const b = joins.get(a); if (!b?.read) throw new Error("the calls on the log do not say what they read: hold again first"); reads.set(a, new Set(b.read.map((i) => x.ms[i].entry))); }
    const models_ = Object.values(models), meter = new Set(); for (const m of models_) m.meter = meter;
    const pinned = new Set(told.keys());
    const r = reholdBeings({ order: x.ms, offers: x.asked, score: x.score, rank: x.rank, pointer, reads, pinned, mention: from, to });
    for (const m of models_) m.meter = null;
    // why the call that is overturned had stood: the clues of the old choice and of what is told now, over the beings as they stood
    let clues = null, gap = null;
    if (!x.asked.has(from)) gap = told.has(from) ? "was_told" : x.sieved.has(from) ? "was_given_by_a_safe_pass" : "was_given_by_janus";
    else {
      const l = looked({ order: x.ms, offers: x.asked, score: x.score, pointer, mention: from }), why = models[x.whoOf.get(from)].why(l.a, l.cands, l.beingOf);
      const was = pointer.get(from) ?? null, rootOf = (e) => { let y = e; const seen = new Set(); while (pointer.get(y) && y !== from && !seen.has(y)) { seen.add(y); y = pointer.get(y); } return y; };
      const find = (e) => { if (!e) return why.none; const i = l.cands.findIndex((c) => c.b.entry === e), j = i >= 0 ? i : l.cands.findIndex((c) => c.root === rootOf(e)); return j >= 0 ? why.cands[j] : null; };
      const old = find(was), now = find(to);
      if (!now) gap = "told_choice_was_never_offered";
      const sum = (l_) => (l_ ?? []).reduce((t, [, w]) => t + w, 0), a = new Map(old ?? []), b = new Map(now ?? []);
      const differ = (p, q) => [...p].filter(([k]) => !q.has(k)).sort((m, n) => Math.abs(n[1]) - Math.abs(m[1]));
      clues = { old: differ(a, b), told: now ? differ(b, a) : null, score: { old: sum(old), told: now ? sum(now) : null } };
    }
    let agrees = null;
    if (check) {
      const t = new Map(told).set(from, to), y = setUp(layer, links, t), full = holdBeings({ order: y.ms, offers: y.asked, given: y.given, score: y.score, rank: y.rank });
      const differ = x.ms.filter((m) => (full.revised.pointer.get(m.entry) ?? null) !== (r.pointer.get(m.entry) ?? null)).map((m) => m.entry);
      // and whether the short way left any call that would still move if looked at: a dependency it failed to follow
      agrees = { differ: differ.length, mentions: differ, judgedAfresh: y.asked.size, wouldStillMove: wouldMove({ order: x.ms, offers: x.asked, score: x.score, pointer: r.pointer, pinned: new Set(t.keys()) }).length };
    }
    const positions = (seen) => [...seen].map((e) => at.get(e)).filter((i) => i !== undefined).sort((p, q) => p - q);
    return { pointer: r.pointer, reads: new Map([...r.reads].filter(([a]) => r.rejudged.has(a)).map(([a, s]) => [a, positions(s)])), rejudged: r.rejudged, moved: r.moved, touched: r.touched, settled: r.settled,
      clues, gap, agrees, judgements: x.asked.size, cluesLooked: meter.size, cluesHeld: models_.reduce((n, m) => n + m.held, 0) };
  }
  return { habit: { sha256: entry.sha256, name, treebank: entry.treebank, loaded }, gap: null, reach: value.reach, weigh, rejudge };
}

export const newestJoins = (P, h, doc) => { const m = new Map(); for (const e of P.entries(h)) if (e.kind === KIND && e.body.doc === doc && !(m.get(e.addr)?.at > e.at)) m.set(e.addr, e); return m; };

/** depositHeld({ P, dir, doc }, { offers, given, revised }, { habit, restOn }) → { added, withdrawn, unchanged }; restOn: Map mention → janus's offer entry */
export function depositHeld({ P, dir, doc }, { offers, given, revised, reads = new Map(), told = new Map(), sieved = new Set() }, { habit, restOn = new Map() }) {
  const h = P.open("reading", { dir, writer: WRITER });
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: "REC·Figure" } });
  const have = newestJoins(P, h, doc), batch = [], seen = new Set(); let added = 0, withdrawn = 0, unchanged = 0;
  const judged = new Map([...offers.map((o) => [o.from, "weighed"]), ...[...given.keys()].map((f) => [f, sieved.has(f) ? "sieve" : "given"])]);
  for (const [from, basis] of judged) {
    const addr = `join:${from}`, to = revised.pointer.get(from) ?? null, standing = to ? "held" : "none", prior = have.get(addr); seen.add(addr);
    const read = reads.get(from) ?? null;
    if (prior && prior.body.standing === standing && prior.body.to === to && prior.body.habit === habit.sha256 && `${prior.body.read ?? ""}` === `${read ?? ""}`) { unchanged++; continue; }
    batch.push({ cell: "REC·Figure", kind: KIND, addr, of: [from, to, restOn.get(from), prior?.id].filter(Boolean), body: { doc, holder: WRITER, standing, to, from, basis, habit: habit.sha256, ...(read ? { read } : {}) } }); added++;
  }
  for (const [addr, e] of have) if (!seen.has(addr) && e.body.standing !== "withdrawn" && !(e.body.basis === "told" && told.has(e.body.from))) { batch.push({ cell: "REC·Figure", kind: KIND, addr, of: [e.id], body: { ...e.body, standing: "withdrawn", to: null } }); withdrawn++; }
  if (batch.length) P.weaveMany(h, batch);
  return { added, withdrawn, unchanged };
}

/** heldOf(P, h, doc) → Map mention → the mention it is held to be one with, as the log stands */
export function heldOf(P, h, doc) {
  return new Map([...newestJoins(P, h, doc).values()].filter((e) => e.body.standing === "held").map((e) => [e.body.from, e.body.to]));
}

/** depositCorrection({ P, dir, doc }, { layer, links, from, to, by, check }, W) → what rejudge found, with the entries written. The telling and the calls
 *  it moved supersede the older entries; the overturn itself is kept as a difference mark. A call judged again that came out the same, having looked at
 *  the same, writes nothing. */
export function depositCorrection({ P, dir, doc }, { layer, links, from, to = null, by, check = false }, W) {
  if (typeof by !== "string" || !by) throw new Error("a correction names who told it");
  const h = P.open("reading", { dir, writer: WRITER });
  if (!P.hasKind(h, DIFFERENCE)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${DIFFERENCE}`, body: { name: DIFFERENCE, cell: "SIG·Figure" } });
  const have = newestJoins(P, h, doc), joins = new Map([...have.values()].map((e) => [e.body.from, e.body])), prior = have.get(`join:${from}`);
  const was = { standing: prior?.body.standing ?? "none", to: prior?.body.to ?? null, basis: prior?.body.basis ?? null };
  const out = W.rejudge(layer, links, { joins, from, to, check }), standing = to ? "held" : "none";
  const telling = P.weave(h, { cell: "REC·Figure", kind: KIND, addr: `join:${from}`, of: [from, to, prior?.id].filter(Boolean), body: { doc, holder: WRITER, standing, to, from, basis: "told", by, habit: W.habit.sha256 } });
  const batch = [];
  for (const a of out.rejudged) {
    const old = have.get(`join:${a}`), next = out.pointer.get(a) ?? null, read = out.reads.get(a), s = next ? "held" : "none";
    if (old.body.to === next && old.body.standing === s && `${old.body.read}` === `${read}`) continue;
    batch.push({ cell: "REC·Figure", kind: KIND, addr: old.addr, of: [a, next, old.id, telling.id].filter(Boolean), body: { ...old.body, standing: s, to: next, read } });
  }
  if (batch.length) P.weaveMany(h, batch);
  const mark = P.weave(h, { cell: "SIG·Figure", kind: DIFFERENCE, addr: `difference:join:${from}`, of: [telling.id, prior?.id].filter(Boolean),
    body: { doc, mention: from, was, now: { standing, to, basis: "told", by }, clues: out.clues, gap: out.gap, judgedAgain: out.rejudged.size, moved: out.moved.size, touched: [...out.touched], of: out.judgements, cluesLooked: out.cluesLooked, cluesHeld: out.cluesHeld, settled: out.settled } });
  return { ...out, telling: telling.id, mark: mark.id, joinsWritten: 1 + batch.length, was };
}
