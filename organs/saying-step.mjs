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
//   weigh       (after janus has answered)       consider what was told, weigh what janus inferred (beliefs.mjs); and then `say`, in the same stage
//   say         (within weigh, and again after   what she has to say, as one entry:
//                the reader has answered her)    `penelope.said { saying, said, read, gaps }` (said.mjs). Where a sentence of hers needs
//                                                the reader's kernel she writes what she needs (say-eot.mjs: penelope.to_record, .to_say, .to_agree) and stops without writing
//                                                the reply; the instance has the reader answer and starts this stage again, and it goes on from the log.
//   node organs/saying-step.mjs <logdir> <stage> <saying>     one stage, once
//   node organs/saying-step.mjs --stay                        one stage for every line `{ "dir", "stage", "saying" }` on stdin; answers `{ "done": true }` or
//                                                             `{ "refused": true, "why" }`. The line names what to fold and carries no hand-off.
// Run again on the same log a stage adds nothing.
// env: PHAROS_LIB (the log library's module); PENELOPE_KIT (a module that exports bayesSurprise: the kernel's belief measure, from the library); KHORA_PRIORS_DIR (the
// priors folder, for the grammar file of the language she writes in). No reader and no janus in the kit: none is used on this path.
// HER OWN RECORD (asked "who are you") is the instance's, read off the log (`instance.record`: its name, id, start, parts and what its door can do).
import fs from "node:fs"; import path from "node:path"; import readline from "node:readline"; import { fileURLToPath } from "node:url";
import { pharos as P } from "./outside.mjs";
import { believeIntent, signsOf, noteIntent } from "./intent.mjs"; import { believeHeard, noteHeard } from "./heard.mjs"; import { noteHerself } from "./herself.mjs"; import { noteWhom } from "./whom-talk.mjs";
import { noteSaidToHer } from "./said-to-her.mjs"; import { noteTookBack } from "./took-back.mjs"; import { consider, openPenelope, weigh } from "./beliefs.mjs"; import { replyTo } from "./said.mjs"; import { askBy } from "./say-eot.mjs";
const LOG = "khora", ACT = { asks: "question", tells: "statement", requests: "request" };
export const KINDS = Object.freeze({ "penelope.before": "REC·Ground", "penelope.said": "REC·Figure" });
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

/** fold({ dir, stage, saying }): one stage on the log at `dir` */
export async function fold({ dir, stage, saying }) {
  if (!dir) throw new Error("no log folder named"); if (!saying) throw new Error("which saying is to be folded was not named"); dir = path.resolve(dir);
  const h = openPenelope(dir, LOG), S = sayingOn(h, saying), source = S.s.body.source, language = S.s.body.language ?? "eng";
  if (stage === "before") {
    if (S.befores.length) return; declare(h);
    const records = blob(h, S.whole.body.records, "the records of the saying"), follows = S.all.filter((e) => e.kind === "observation" && e.body.source === source).at(-1)?.id ?? null; // the saying this one comes after: the asker's last on the log
    records.forEach((r, n) => { const b = believeIntent(signsOf(r, { follows })), read = S.reads[n]; if (!read) throw new Error(`the reader's read of sentence ${n} alone is not on the log`);
      P.weave(h, { cell: KINDS["penelope.before"], kind: "penelope.before", addr: `before:${saying}:${n}`, of: [read.id], body: { saying, read: read.id, n, act: ACT[b.intent] ?? "statement", intent: b, text: r.surface.text, taken: blob(h, read.body.records, `the records of sentence ${n}`).map(taking) } }); });
    return;
  }
  if (stage === "notes") {
    const obs = S.observations(); if (!obs.length || S.all.some((e) => e.kind === "intent" && e.body.observation === obs[0].id)) return;
    const records = blob(h, S.whole.body.records, "the records of the saying"); for (const r of records) { const t = taking(r); if (t) r.taken = t; }
    obs.forEach((o, n) => noteIntent(P, h, { observation: o.id, belief: { ...S.befores[n].body.intent, text: S.befores[n].body.text } }));
    const mine = new Set(obs.map((o) => o.id)); for (const o of P.entries(h).filter((e) => mine.has(e.id))) o.body.records.forEach((rec, i) => { if (rec.taken) noteHeard(P, h, { observation: o.id, record: i, belief: rec.taken }); });
    const met = P.entries(h).filter((e) => e.kind === "observation" && e.body.source === source).length, own = S.all.findLast((e) => e.kind === "instance.record")?.body ?? null;
    obs.forEach((o, n) => noteHerself(P, h, { observation: o.id, record: records[n], own: own ? { name: own.name, id: own.id ?? null, started: own.started ?? null, parts: own.parts ?? {}, can: own.can ?? null, met } : null }));
    const whom = S.all.find((e) => e.kind === "panini.whom" && e.body.saying === saying); // the reader says who is possible; she holds whom the word is taken for
    if (whom && !whom.body.gap) for (const x of whom.body.words) noteWhom(P, h, { observation: obs[x.n].id, record: 0, key: x.key, word: x.word, line: whom.body.line ?? null });
    obs.forEach((o, n) => noteSaidToHer(P, h, { observation: o.id, record: records[n] }));
    return;
  }
  if (stage === "took-back") { for (const o of S.observations()) noteTookBack(P, h, { observation: o.id }); return; }
  if (stage === "weigh") { consider(h); weigh(h); stage = "say"; } // having weighed, she goes straight on to what she has to say: one line from the instance, not two
  if (stage === "say") {
    if (P.entries(h).some((e) => e.kind === "penelope.said" && e.body.saying === saying)) return;
    const waiting = askBy({ P, h, saying }); let reply;
    try { reply = await replyTo({ P, entries: P.entries(h), saying, language }); } catch (e) { if (e?.pending && waiting()) return; throw e; } finally { askBy(null); } // she has asked the reader; the stage is started again when it has answered
    declare(h); P.weave(h, { cell: KINDS["penelope.said"], kind: "penelope.said", addr: `said:${saying}`, of: [saying], body: { saying, ...JSON.parse(JSON.stringify(reply)) } });
    return;
  }
  throw new Error(`penelope has no stage "${stage}"`);
}

if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) { // run as a command, by whatever path
  if (process.argv[2] === "--stay") {
    for await (const line of readline.createInterface({ input: process.stdin })) { if (!line.trim()) continue; let out; try { await fold(JSON.parse(line)); out = { done: true }; } catch (e) { out = { refused: true, why: String(e?.message ?? e).slice(0, 400) }; } process.stdout.write(JSON.stringify(out) + "\n"); }
    process.exit(0); // the instance closed the line: nothing is left to fold
  } else {
    const [dir, stage, saying] = process.argv.slice(2); if (!dir || !stage || !saying) { console.error("refused: usage: node organs/saying-step.mjs <logdir> <stage> <saying> | --stay"); process.exit(2); }
    try { await fold({ dir, stage, saying }); console.log(JSON.stringify({ done: true })); process.exit(0); } catch (e) { console.log(JSON.stringify({ refused: true, why: String(e?.message ?? e).slice(0, 400) })); process.exit(2); }
  }
}
