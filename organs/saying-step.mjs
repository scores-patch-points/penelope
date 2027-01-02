#!/usr/bin/env node
// penelope/organs/saying-step.mjs — HER STEP ON THE LOG FOR A SAYING (owner, 2026-12-25: "repos should never call each other and all just write to an instances shared
// pharos"). One process; it is handed the log's folder and which saying to fold, and nothing of any other part. What the reader read, what khôra perceived and what janus
// found reach her as their entries on that log; what she believes and what she has to say leave her as hers. The instance starts the stages in this order, each after the
// part before it has written:
//   before      (after the reader's read)        what each sentence of the saying is for, and what a word she never met is taken for: `penelope.before`, one for each
//                                                sentence, resting on the reader's read of it. Khôra takes the act and the taking from it when she perceives the sentence.
//   notes       (after khôra has perceived)      her entries on each observation, as they always were: intent_test and intent, heard, of_herself, whom_in_talk (from the
//                                                reader's `panini.whom`), said_to_her
//   took-back   (after janus has cut the claims) whether this saying takes an earlier telling back (took-back.mjs)
//   earlier     (after janus has cut the claims, what the saying speaks of is met like anything else (meets-said.mjs), and she says which earlier talk of the same person, if
//                before it answers; only where   any, she takes this one for: `penelope.same_talk { saying, source, whose, takes, also, recalls }`. `also` names the sources of that
//                the instance asks for it)       talk, for whoever answers a question this talk leaves open; `recalls` its own words, the first time she knows it. Whose a talk is
//                                                stands on the saying (`instance.saying.whose`); with nobody named a talk is compared with none but itself.
//   weigh       (after janus has answered)       consider what was told, weigh what janus inferred (beliefs.mjs); and then `say`, in the same stage
//   say         (within weigh, and again after   what she has to say, as one entry:
//                the reader has answered her)    `penelope.said { saying, said, read, gaps }` (said.mjs). Where a sentence of hers needs
//                                                the reader's kernel she writes what she needs (say-eot.mjs: penelope.to_record, .to_say, .to_agree) and stops without writing
//                                                the reply; the instance has the reader answer and starts this stage again, and it goes on from the log.
//   node organs/saying-step.mjs <logdir> <stage> <saying>     one stage, once
//   node organs/saying-step.mjs --stay                        one stage for every line `{ "dir", "stage", "saying" }` on stdin; answers `{ "done": true }` or
//                                                             `{ "refused": true, "why" }`. The line names what to fold and carries no hand-off.
// Run again on the same log a stage adds nothing.
// env: PHAROS_LIB (the log library's module); KHORA_PRIORS_DIR (the priors folder, for the grammar file of the language
// she writes in). No PENELOPE_KIT: nothing of another part's, nor of the library's, is used on this path.
// HER OWN RECORD (asked "who are you") is the instance's, read off the log (`instance.record`: its name, id, start, parts and what its door can do).
import { unweaveFound } from "./unweave-step.mjs";
import fs from "node:fs"; import path from "node:path"; import readline from "node:readline"; import { fileURLToPath } from "node:url";
import { pharos as P } from "./outside.mjs";
import { believeIntent, signsOf, noteIntent } from "./intent.mjs"; import { believeHeard, noteHeard } from "./heard.mjs"; import { noteHerself, namesField, ownedOfHers } from "./herself.mjs"; import { noteWhom } from "./whom-talk.mjs";
import { noteSaidToHer } from "./said-to-her.mjs"; import { between, observationsWith, partiesOf } from "./between.mjs"; import { noteTookBack } from "./took-back.mjs"; import { consider, openPenelope, weigh } from "./beliefs.mjs"; import { doingsWanted, notice as noticeDemands, bring as bringDemands, hearLanguages, sortsWanted } from "./demands.mjs"; import { replyTo } from "./said.mjs"; import { askBy } from "./say-eot.mjs"; import { meetsSaid } from "./meets-said.mjs"; import { holdLanguages } from "./language-held.mjs"; import { underCall } from "./rivals-called.mjs"; import { knowsOf } from "./mind-in-talk.mjs"; import { sayVoidSaid } from "./void-said.mjs"; import { holdTalk } from "./talk-referents.mjs";
import { intoReply, noteInside, noteSignal } from "./signal-called.mjs"; import { lenses } from "./lens.mjs"; import { worded } from "./worded.mjs"; import * as U from "../kernel/undecided.mjs"; import * as TR from "../kernel/trail-rules.mjs";
const LOG = "khora", ACT = { asks: "question", tells: "statement", requests: "request" };
export const KINDS = Object.freeze({ "penelope.before": "REC·Ground", "penelope.said": "REC·Figure", "penelope.same_talk": "SYN·Figure", "penelope.knows": "INS·Figure", "penelope.present": "NUL·Figure", "penelope.to_sense": "DEF·Ground", "reason-reading": "EVA·Figure", "reason-collapse": "EVA·Figure", "reason-credit": "REC·Pattern", "reason-standing": "EVA·Pattern" });
const reasonAt = (op, grain) => Object.freeze({ cell: `${op}·${grain}`, op, grain });
const REASON_TESTED = reasonAt("EVA", "Figure"), REASON_TESTED_ALL = reasonAt("EVA", "Pattern"), REASON_LEARNED = reasonAt("REC", "Pattern"), REASON_MARKED = reasonAt("SIG", "Pattern");
const declare = (h) => { for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } }); };
const blob = (h, hash, what) => { const b = P.getBlob(h, hash); if (!b) throw new Error(`${what} are not in the log`); return JSON.parse(b.toString("utf8")); };
const taking = (rec) => { const t = believeHeard(rec); return t ? { took: t.took, text: t.text, meaning: t.meaning } : null; };

/** what the log holds of one saying: its entry, the reader's whole read and its reads of each sentence alone, her entries before, and khôra's observations (once she has perceived) */
function sayingOn(h, saying) {
  const all = P.entries(h), s = all.find((e) => e.id === saying && e.kind === "instance.saying"); if (!s) throw new Error("no such saying on the log (instance.saying)");
  const whole = all.find((e) => e.kind === "panini.saying_read" && e.body.saying === saying); if (!whole) throw new Error("the reader's read of this saying is not on the log");
  const reads = all.filter((e) => e.kind === "panini.sentence_read" && e.body.saying === saying).sort((a, b) => a.body.n - b.body.n), befores = all.filter((e) => e.kind === "penelope.before" && e.body.saying === saying).sort((a, b) => a.body.n - b.body.n);
  const heldOf = new Map(); for (const e of all) if (e.kind === "held_text") for (const id of e.of ?? []) heldOf.set(id, e.id);
  const obsOf = new Map(all.filter((e) => e.kind === "observation").map((e) => [e.body.held, e]));
  return { all, s, whole, reads, befores, observations: () => reads.map((r) => { const o = obsOf.get(heldOf.get(r.id)); if (!o) throw new Error(`sentence ${r.body.n} of the saying was not perceived: no observation rests on its read`); return o; }) };
}

/** what this saying tells, as who did and was told what (mind-in-talk.mjs), written once: the whole talk of this asker is read for what is a place; only tellings are kept */
function noteKnows(h, { saying, source, obs, befores, all, s }) {
  if (all.some((e) => e.kind === "penelope.knows" && e.body.saying === saying)) return;
  const mine = new Set(obs.map((o) => o.id)), parties = partiesOf(s, all.findLast((e) => e.kind === "instance.record")?.body), earlier = observationsWith(all, s).filter((e) => !mine.has(e.id)), records = [...earlier, ...obs].flatMap((e) => e.body.records ?? []);
  const whom = P.entries(h).filter((e) => e.kind === "whom_in_talk" && mine.has(e.body.observation));
  const whomAt = (i, id) => { const key = obs[i]?.body.records?.[0]?.surface.keyOfId?.[id], w = key && whom.findLast((e) => e.body.observation === obs[i].id && e.body.key === key); return w?.body.to ? String(w.body.to).toLowerCase() : null; };
  const count = obs.flatMap((o) => o.body.records ?? []).length, tells = (i) => befores[i]?.body.act === "statement";
  const { events, forms } = knowsOf({ records, count, tells, whomAt, parties });
  // every telling keeps its place in the order, so an event's `n` names the words it rests on
  const told = obs.map((o, i) => ({ observation: o.id, text: befores[i]?.body.text ?? "", lemmas: tells(i) ? (o.body.records?.[0]?.meaning?.nodes ?? []).filter((n) => n.upos === "NOUN" || n.upos === "PROPN").map((n) => String(n.lemma ?? "").toLowerCase()) : null }));
  declare(h); P.weave(h, { cell: KINDS["penelope.knows"], kind: "penelope.knows", addr: `knows:${saying}`, of: obs.map((o) => o.id), body: { saying, source, ...(between(s) ? { talk: s.body.talk } : {}), parties, events: events.filter((e) => e.kind !== "present"), told, forms } });
  // WHO IS STILL HERE is asserted, one entry for each being each sentence shows: nothing transformed, with what showed it. Nobody absent is written
  for (const e of new Map(events.filter((x) => x.kind === "present").map((x) => [`${x.n}:${x.being}`, x])).values()) P.weave(h, { cell: KINDS["penelope.present"], kind: "penelope.present", addr: `present:${saying}:${e.n}:${e.being}`, of: [obs[e.n]?.id ?? obs[0].id], body: { saying, source, n: e.n, being: e.being, by: e.by, sure: e.sure } });
}

/** her own record as it was handed to this saying: the instance's entry, what she has met from the asker, and what the asker said last before this */
function ownRecord(h, S, saying) {
  const source = S.s.body.source, own = S.all.findLast((e) => e.kind === "instance.record")?.body ?? null; if (!own) return null;
  const met = P.entries(h).filter((e) => e.kind === "observation" && e.body.source === source).length, before = S.all.filter((e) => e.kind === "instance.saying" && e.body.source === source && e.id !== saying).at(-1)?.body.text ?? null;
  return { name: own.name, id: own.id ?? null, started: own.started ?? null, parts: own.versions ?? own.parts ?? {}, ...(own.edition ? { edition: own.edition } : {}), can: own.can ?? null, how: own.how ?? null, met, before };
}

/** asked in another language about something of hers: whether the noun names a field of her record is the dictionary's to say, asked of the reader on the log. -> true while it has not answered */
function awaitsSense(h, S, { saying, language }) {
  if (language === "eng" || language === "und") return false;
  const obs = S.observations(), records = blob(h, S.whole.body.records, "the records of the saying"), words = [...new Set(obs.flatMap((o, n) => ownedOfHers(records[n])))].sort(); if (!words.length) return false;
  const ask = S.all.find((e) => e.kind === "penelope.to_sense" && e.body.saying === saying && !e.body.sorts && !e.body.stands && !e.body.meaning && !e.body.doings), got = ask && S.all.find((e) => e.kind === "panini.senses" && e.body.ask === ask.id);
  if (!got) { if (!ask) { declare(h); P.weave(h, { cell: KINDS["penelope.to_sense"], kind: "penelope.to_sense", addr: `to_sense:${saying}`, of: [saying], body: { saying, language, words } }); } return true; }
  if (got.body.refused) return false;
  const senses = blob(h, got.body.senses, "what the dictionary said"), all = (w) => [...(senses[w] ?? []), ...(senses[w] ?? []).flatMap((x) => x.of ?? []).flatMap((b) => senses[String(b).toLowerCase()] ?? [])];
  obs.forEach((o, n) => noteHerself(P, h, { observation: o.id, record: records[n], own: ownRecord(h, S, saying), field: (lemma) => namesField(lemma, language, all(lemma)) }));
  return false;
}

/** before a wrong is laid to anyone: what sort of thing each noun names that a demand she holds may have been broken against, asked of the reader (its dictionary). -> true while it has not answered; else what was touched is written */
function awaitsSorts(h, S, saying) {
  const only = new Set(S.observations().map((o) => o.id)), all = P.entries(h), asks = all.filter((e) => e.kind === "penelope.to_sense" && e.body.saying === saying && e.body.sorts), got = (a) => all.find((e) => e.kind === "panini.senses" && e.body.ask === a.id); let waits = false; const sorts = {}, natures = {};
  if (!all.some((e) => ["demand_crossed", "demand_near", "demand_asked"].includes(e.kind) && only.has(e.body.observation))) for (const [language, words] of Object.entries(sortsWanted(h, only))) { const a = asks.find((x) => x.body.language === language); if (!a) { declare(h); P.weave(h, { cell: KINDS["penelope.to_sense"], kind: "penelope.to_sense", addr: `to_sort:${saying}:${language}`, of: [saying], body: { saying, language, words, sorts: true } }); waits = true; } else if (!got(a)) waits = true; else { sorts[language] = got(a).body.sorts ?? {}; natures[language] = got(a).body.nature ?? {}; } }
  const doings = {}; if (!all.some((e) => ["demand_crossed", "demand_near", "demand_asked"].includes(e.kind) && only.has(e.body.observation))) for (const [language, words] of Object.entries(doingsWanted(h, only))) { const a = all.find((e) => e.kind === "penelope.to_sense" && e.body.saying === saying && e.body.doings && e.body.language === language); // what each doing on the way does to what hangs on it: the dictionary's to say (works-against.mjs)
    if (!a) { declare(h); P.weave(h, { cell: KINDS["penelope.to_sense"], kind: "penelope.to_sense", addr: `to_doing:${saying}:${language}`, of: [saying], body: { saying, language, words, doings: true } }); waits = true; } else if (!got(a)) waits = true; else if (got(a).body.doings) doings[language] = blob(h, got(a).body.doings, "how the doings are explained"); }
  if (waits) return true; noticeDemands(h, { only, sorts, natures, doings }); lenses(P, h, { saying, source: S.s.body.source, clauses: worded(P.entries(h)).filter((e) => e.kind === "clause" && only.has(e.body.observation) && e.body.meaning?.nodes), only }); return false;
}

/** weave: her half of the reasoning flow ON THIS SAID SAYING, read off the same log: from each `reason-path` janus laid, the reading she takes (`reason-reading`);
 *  from each `reason-slot`, the open difference decided for the asker under the least path as the named rule (`reason-collapse`) and the credits its decision
 *  teaches (`reason-credit`, REC·Pattern); then every shape tested across the credits by her own trail-rules (`reason-standing`, EVA·Pattern). Her one handle on
 *  the one log, her own kernel, no other part's code. Re-run adds nothing. */
function weaveReason(h, saying) {
  const all = P.entries(h), mine = (e) => e.body?.saying === saying, have = (kind, addr) => all.some((e) => e.kind === kind && e.addr === addr);
  const paths = all.filter((e) => e.kind === "reason-paths" && mine(e)), slots = all.filter((e) => e.kind === "reason-slot" && mine(e));
  const doneSlots = new Set(all.filter((e) => e.kind === "reason-collapse").flatMap((e) => e.of ?? [])), said = all.find((e) => e.id === saying && e.kind === "instance.saying");
  const forWhom = said?.body?.source ?? "the asker"; declare(h);
  for (const p of paths) {
    const addr = `reason-reading:${p.body.statement}`; if (have("reason-reading", addr)) continue;
    const open = new Set((p.body.tied ?? []).map((c) => c.cue)), taken = (p.body.readings ?? []).filter((r) => !(r.consumes ?? []).some((m) => open.has(m)));
    P.weave(h, { cell: KINDS["reason-reading"], kind: "reason-reading", addr, of: [p.id], body: { saying, n: p.body.n, record: p.body.record, statement: p.body.statement, status: REASON_TESTED,
      readings: taken.map((r) => ({ kind: r.kind, row: r.row, organ: r.organ, shape: r.shape })), open: [...open] } });
  }
  const byStatement = new Map(paths.map((p) => [p.body.statement, p]));
  for (const s of slots) {
    if (doneSlots.has(s.id)) continue;
    const b = s.body, p = byStatement.get(b.statement), least = new Set((p?.body?.readings ?? []).map((r) => r.kind));
    const rec = U.undecided({ question: b.question, slot: b.slot, candidates: b.candidates, cursor: b.cursor, giver: b.giver });
    let idx = rec.candidates.findIndex((c) => c.value !== "idle" && least.has(c.value)); if (idx < 0) idx = rec.candidates.findIndex((c) => c.value === "idle");
    const rule = "the least path of the reasoning flow, with no further word from the asker";
    const col = U.collapse(rec, { forWhom: { id: forWhom }, rule: { name: rule, giver: "janus reasoning-flow.js", decide: () => (idx < 0 ? {} : { chosen: idx }) }, cursor: b.statement });
    const colAddr = `reason-collapse:${b.statement}:${b.cue}`; let colId = null;
    if (!have("reason-collapse", colAddr)) { const ce = P.weave(h, { cell: KINDS["reason-collapse"], kind: "reason-collapse", addr: colAddr, of: [s.id], body: { saying, ...JSON.parse(JSON.stringify(col)), status: REASON_TESTED } }); colId = ce?.id ?? null; }
    const of = colId ? [colId] : [];
    rec.candidates.forEach((c, i) => {
      const caddr = `reason-credit:${b.statement}:${b.cue}#${c.value}`; if (have("reason-credit", caddr)) return; // `settled_by`: whoever's word settled it. Nobody's here, so it is kept and teaches nothing
      const body = c.value === "idle" ? { saying, statement: b.statement, cue: b.cueKind, idle: i === idx } : { saying, statement: b.statement, shape: c.features.shape, ok: i === idx };
      P.weave(h, { cell: KINDS["reason-credit"], kind: "reason-credit", addr: caddr, of, body: { ...body, settled_by: null, status: REASON_LEARNED } });
    });
  }
  const fresh = P.entries(h), credits = fresh.filter((e) => e.kind === "reason-credit" && typeof e.body?.shape === "string" && e.body.settled_by);
  const deposits = credits.map((e, i) => { const sh = e.body.shape, k = sh.indexOf("|"); return { head: sh.slice(k + 1), route: sh.slice(0, k), ok: !!e.body.ok, at: i, id: e.id }; });
  const last = new Map(); for (const e of fresh.filter((x) => x.kind === "reason-standing")) last.set(`${e.body.head}|${e.body.route}`, e.body.status?.cell);
  for (const head of [...new Set(deposits.map((d) => d.head))]) for (const r of TR.promoteHead(deposits, head)) {
    const status = r.state === "promoted" ? REASON_TESTED_ALL : REASON_MARKED, saddr = `reason-standing:${r.route}|${head}`;
    if (last.get(`${head}|${r.route}`) === status.cell) continue; // written whenever it changes, down as well as up: the newest stands
    P.weave(h, { cell: KINDS["reason-standing"], kind: "reason-standing", addr: saddr, of: deposits.filter((d) => d.head === head).map((d) => d.id),
      body: { saying, head, route: r.route, settled: true, status, heldOut: { obs: r.obs, nullMax: r.nullMax }, nullN: r.nullN, train: r.train, test: r.test, rule: "trail-rules M4" } });
  }
}

/** lays what was gathered on the reply's own sentences: only a command's account, and only where nothing else answered it. An asking is janus's answer (follows.mjs) and stays so: this step does not read who
 *  only says a thing (assertion_unread), so it does not answer where she would not */
export function gathered(sayings, S, reply) {
  const mine = new Set(S.observations().map((o) => o.body.doc));
  for (const s of sayings.filter((x) => mine.has(x.doc))) for (const item of reply.said) {
    const parts = s.parts.filter((p) => p.for.includes(item.text)); if (!parts.length || parts.some((p) => p.fills.length) || item.unanswered || item.answer || item.filled || item.count || item.clock || item.herself) continue;
    const word = parts.flatMap((p) => p.of)[0] ?? "";
    delete item.nothingRead; item.act = "request";
    Object.assign(item, { filled: [{ who: word, words: word, rests: parts.map((p) => p.text), said: null }], place: "said" });
  }
}

/** fold({ dir, stage, saying }): one stage on the log at `dir` */
export async function fold({ dir, stage, saying }) {
  if (!dir) throw new Error("no log folder named"); if (!saying) throw new Error("which saying is to be folded was not named"); dir = path.resolve(dir);
  const h = openPenelope(dir, LOG), S = sayingOn(h, saying), source = S.s.body.source, language = S.s.body.language ?? S.all.findLast((e) => e.kind === "panini.language" && e.body.saying === saying)?.body.language ?? "und"; // as given, else as the reader told it on the log; never English by default
  if (stage === "before") {
    if (S.befores.length) return; declare(h);
    const records = blob(h, S.whole.body.records, "the records of the saying"), follows = observationsWith(S.all, S.s).at(-1)?.id ?? null; // the saying this one comes after: the last of this talk, the asker's or, between others, whoever spoke
    records.forEach((r, n) => { const t = taking(r), b = believeIntent(signsOf(t ? { ...r, meaning: t.meaning } : r, { follows })) /* what it is for is judged of the reading she takes up ("wut is a castle", taken for "what is a castle", asks): judged of what was typed it told */, read = S.reads[n]; if (!read) throw new Error(`the reader's read of sentence ${n} alone is not on the log`);
      P.weave(h, { cell: KINDS["penelope.before"], kind: "penelope.before", addr: `before:${saying}:${n}`, of: [read.id], body: { saying, read: read.id, n, act: ACT[b.intent] ?? "statement", intent: b, text: r.surface.text, taken: blob(h, read.body.records, `the records of sentence ${n}`).map(taking) } }); });
    return;
  }
  if (stage === "notes") {
    const obs = S.observations(); if (!obs.length || S.all.some((e) => e.kind === "intent" && e.body.observation === obs[0].id)) return;
    const records = blob(h, S.whole.body.records, "the records of the saying"); for (const r of records) { const t = taking(r); if (t) r.taken = t; }
    obs.forEach((o, n) => noteIntent(P, h, { observation: o.id, belief: { ...S.befores[n].body.intent, text: S.befores[n].body.text } }));
    const mine = new Set(obs.map((o) => o.id)); for (const o of P.entries(h).filter((e) => mine.has(e.id))) o.body.records.forEach((rec, i) => { if (rec.taken) noteHeard(P, h, { observation: o.id, record: i, belief: rec.taken }); });
    if (!between(S.s)) obs.forEach((o, n) => noteHerself(P, h, { observation: o.id, record: records[n], own: ownRecord(h, S, saying), field: (lemma) => namesField(lemma, language) }));
    const whom = S.all.find((e) => e.kind === "panini.whom" && e.body.saying === saying); // the reader says who is possible; she holds whom the word is taken for
    if (whom && !whom.body.gap) for (const x of whom.body.words) noteWhom(P, h, { observation: obs[x.n].id, record: 0, key: x.key, word: x.word, line: whom.body.line ?? null });
    if (!between(S.s)) obs.forEach((o, n) => noteSaidToHer(P, h, { observation: o.id, record: records[n] }));
    noteKnows(h, { saying, source, obs, befores: S.befores, all: S.all, s: S.s });
    return;
  }
  if (stage === "referents") { const { holdEntities } = await import("./entity.mjs"); for (const doc of new Set(S.observations().map((o) => o.body.doc).filter(Boolean))) holdEntities({ P, dir, doc }); holdTalk({ P, dir, source, saying }); return; }
  if (stage === "languages") { holdLanguages({ P, h, saying }); return; }
  if (stage === "unweave") { const looked = path.join(dir, "..", "thought"); if (fs.existsSync(looked)) unweaveFound({ P, dir: looked }); return; } // what was looked up stands on the log beside this one (the hub's thought/): what a later finding defeats is taken back (unweave-step.mjs)
  if (stage === "took-back") { for (const o of S.observations()) noteTookBack(P, h, { observation: o.id }); return; }
  if (stage === "earlier") {
    if (S.all.some((e) => e.kind === "penelope.same_talk" && e.body.saying === saying)) return;
    const whose = S.s.body.whose ?? null, r = meetsSaid(h, { source, ...(whose === null ? {} : { whose }) }), now = P.entries(h);
    // only the same person's own talks are carried over, and never this talk into itself
    const also = r.takes && whose !== null ? [...new Set(now.filter((e) => e.kind === "hearing" && r.takes.rests.includes(e.id) && e.body.whose === whose && e.body.source !== source).map((e) => e.body.source))] : [];
    declare(h); P.weave(h, { cell: KINDS["penelope.same_talk"], kind: "penelope.same_talk", addr: `same_talk:${saying}`, of: [saying, ...(r.takes?.rests ?? [])], body: { saying, source, whose, takes: r.takes ?? null, also, recalls: r.recalls ?? null } });
    return;
  }
  if (stage === "weave") { weaveReason(h, saying); return; }
  // HER CALL AMONG WHAT REASON LEFT OPEN, before she says anything (decide-step.mjs). janus settles what follows and says where it stops; where his ruling comes back
  // CONTESTED she calls, for this asker, and said.mjs carries that call into the reply. Where it comes back held or refused she writes nothing, so a log with nothing
  // contested on it is untouched by this and the reply is exactly what it was. Nothing is trusted here that she does not already trust: `personOf` reads this asker off
  // the log, and a property rules only where a standing admits it, which is a measurement and not a constant (note-standing.mjs).
  if (stage === "decide") {
    const { decide: callSame } = await import("./decide-step.mjs");
    const { personOf } = await import("./asker.mjs");
    const entries = P.entries(h);
    callSame(P, h, { entries, person: personOf(entries, source) ?? { who: source, trusted: [source] } });
    return;
  }
  if (stage === "weigh") { consider(h); weigh(h); if ([undefined, "open", "goes on"].includes(noteSignal(P, h, saying)?.body.call)) hearLanguages(h, dir, [language]); /* what is no language's words was said in none: which one the reader took it for is no reason to learn that one */ bringDemands(h, dir); stage = "say"; } /* what was told that crosses a demand she holds is written beside her belief, which it does not touch (demands.mjs); where she has not learnt them yet, nothing is */ // having weighed, she goes straight on to what she has to say: one line from the instance, not two
  if (stage === "say") {
    if (P.entries(h).some((e) => e.kind === "penelope.said" && e.body.saying === saying)) return;
    if (between(S.s)) { declare(h); P.weave(h, { cell: KINDS["penelope.said"], kind: "penelope.said", addr: `said:${saying}`, of: [saying], body: { saying, said: [], read: S.whole.body.gaps ?? [], gaps: [], overheard: true } }); return; } // nobody spoke to her: she has heard it, and says nothing
    if (awaitsSorts(h, S, saying)) return; if (awaitsSense(h, S, { saying, language })) return;
    const waiting = askBy({ P, h, saying }); let reply;
    try { reply = await replyTo({ P, entries: underCall(P, h, saying), saying, language }); } catch (e) { if (e?.pending && waiting()) return; throw e; } finally { askBy(null); } // she has asked the reader; the stage is started again when it has answered
    // A TALK SHE HAS HAD BEFORE is shown by its own words, as they were kept, and when they were said: the words that brought it back the first time she knows it; and where
    // janus's answer to something asked in this saying rests on a telling of that talk, that telling's words instead. Nothing else is said of it; with no such talk, nothing.
    const all = P.entries(h), same = all.findLast((e) => e.kind === "penelope.same_talk" && e.body.saying === saying); let recall = same?.body.recalls ?? null;
    if (same) { const byId = new Map(all.map((e) => [e.id, e])), mine = new Set(S.observations().map((o) => o.id));
      for (const i of all.filter((e) => e.kind === "inference" && mine.has(byId.get(e.body.asked)?.body.observation))) { const c = (i.body.rests ?? []).map((id) => byId.get(id)).find((x) => x?.body?.source && x.body.source !== source), o = c && byId.get(c.body.observation), text = o?.body.records?.[c.body.record]?.surface?.text ?? null;
        if (text) { recall = { text, at: o.at, source: c.body.source, whose: same.body.whose, saying: o.id }; break; } } }
    // WHAT WAS GATHERED TOWARDS WHAT THIS SAYING LEAVES OPEN (void-said.mjs), where nothing else answered that sentence: the words asked of, with the sayings gathered, as kept
    if (all.some((e) => e.kind === "janus.void")) gathered(sayVoidSaid({ P, dir, only: new Set(S.observations().map((o) => o.body.doc)) }), S, reply);
    const called = noteSignal(P, h, saying); noteInside(P, h, called); reply = intoReply(reply, called, S.s.body.text); // what is no language's words is answered for what it is (signal-called.mjs)
    declare(h); P.weave(h, { cell: KINDS["penelope.said"], kind: "penelope.said", addr: `said:${saying}`, of: [saying, ...(recall ? [same.id] : [])], body: { saying, ...JSON.parse(JSON.stringify(reply)), ...(recall ? { recall } : {}) } });
    return;
  }
  throw new Error(`penelope has no stage "${stage}"`);
}

// HER STAGES AND WHAT EACH NEEDS, hers to say (`--watch <logdir>`: each is taken up whenever the log holds what it needs, and nobody tells her; pharos lib/tend.mjs reads the
// marks). `say` asks the reader for a sentence's kernel and is started again when every ask has its answer; her reply on the log is what ends it.
const HER_ASKS = Object.freeze({ "penelope.to_record": "panini.record", "penelope.to_say": "panini.words", "penelope.to_agree": "panini.agreed", "penelope.to_word_for": "panini.word_for", "penelope.to_sense": "panini.senses", "penelope.to_look_up": "tekne.looked_up" });
export const STAGES = Object.freeze([
  { stage: "before", needs: ["reader.read"] },
  { stage: "notes", needs: ["khora.perceive"] },
  { stage: "took-back", needs: ["janus.segment"] },
  { stage: "languages", needs: ["reader.rivals"], optional: "a change of language is not noticed:" },
  { stage: "unweave", needs: ["reader.read"], optional: "what no longer holds is not taken back:" },
  { stage: "earlier", needs: ["penelope.took-back"], only: { flag: "earlier" }, optional: "she does not know a talk she has had before:" },
  { stage: "referents", needs: ["khora.perceive", "reader.joins"], optional: "what is left open is not generated towards:" }, // entity.mjs for each sentence, talk-referents.mjs for the talk as one work
  { stage: "weave", needs: ["janus.reason"], optional: "what this saying's reading teaches is not written:" },
  { stage: "weigh", needs: ["janus.answer", "janus.left-open", "janus.rivals", "janus.signal", "penelope.languages", "janus.develop"] }, // left-open: where the saying asks (`janus.owed`), which her answer from who saw, did and was told what reads
  // she calls before she speaks, and only where something was open: with nothing contested on the log this writes nothing and costs the turn nothing
  { stage: "decide", needs: ["janus.segment"], optional: "a contested identity is not called, and no call reaches the reply:" },
  { stage: "say", needs: ["penelope.weigh", "penelope.decide"], waits: Object.keys(HER_ASKS), gives: "penelope.said" },
]);
async function watch() {
  const { tend } = P;
  let over = false; process.stdin.resume(); process.stdin.on("end", () => { over = true; });
  await tend({ P, dir: path.resolve(process.argv[3]), part: "penelope", stages: STAGES, answeredBy: HER_ASKS, fold, stop: () => over }); process.exit(0);
}

if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) { // run as a command, by whatever path
  if (process.argv[2] === "--watch") await watch();
  else if (process.argv[2] === "--stay") {
    for await (const line of readline.createInterface({ input: process.stdin })) { if (!line.trim()) continue; let out; try { await fold(JSON.parse(line)); out = { done: true }; } catch (e) { out = { refused: true, why: String(e?.message ?? e).slice(0, 400) }; } process.stdout.write(JSON.stringify(out) + "\n"); }
    process.exit(0); // the instance closed the line: nothing is left to fold
  } else {
    const [dir, stage, saying] = process.argv.slice(2); if (!dir || !stage || !saying) { console.error("refused: usage: node organs/saying-step.mjs <logdir> <stage> <saying> | --stay"); process.exit(2); }
    try { await fold({ dir, stage, saying }); console.log(JSON.stringify({ done: true })); process.exit(0); } catch (e) { console.log(JSON.stringify({ refused: true, why: String(e?.message ?? e).slice(0, 400) })); process.exit(2); }
  }
}
