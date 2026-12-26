// who-learn.mjs <corefud-data-dir> — PENELOPE LEARNS WHAT THE WHO-IS-WHO READING NEEDS, ONCE, and keeps it:
//   admission     which words are mentions (the reader's: Panini scripts/admission.mjs)
//   reporting     which verbs report speech (reports.mjs)
//   kinds         which kind and sex a head lemma has most often named, where the corpus marks them (lists.mjs)
//   ranker-<a>    for each admission a (khora's rule, the trial hand rule, the learned one): the sentence reach, and the learned weights that
//                 weigh "this is that earlier mention" for third-person anaphors, first and second person, and nouns (coref-habit.mjs)
// from the corpus's training file, with every ninth document HELD OUT (typed: index % 9 == 4) so that who-read.mjs has text nothing was learned from.
// The learned admission that makes the ranker's training mentions is cross-fitted: each half of the documents is admitted by what the other half taught.
// env: as study.mjs; WHO_HABITS_DIR. The three steps study.mjs names stand on the log: the hub's study.mjs starts them.
import path from "node:path";
import { habit } from "../../organs/who/coref-habit.mjs";
import { reports } from "../../organs/who/reports.mjs";
import { corpusKnowledge, quotations } from "../../organs/who/lists.mjs";
import { store } from "../../organs/who/habits-store.mjs";
import { study, heldOut, need, WHO } from "./study.mjs";
const [DIR] = process.argv.slice(2);
const Q = study(DIR, { classes: !!process.env.WHO_CANDIDATE_CLASS }), S = store(need("WHO_HABITS_DIR"), DIR);
const { file, parsedBy, documents: all } = Q.documents("train"), train = path.basename(file), learning = all.map((d, n) => ({ d, n })).filter(({ n }) => !heldOut(n));
const meta = { train, heldOut: all.map((d, n) => n).filter(heldOut), parsedBy };
const layers = learning.map(({ d, n }) => ({ d, n, sentences: Q.rowsOf(d) }));
Q.label(layers);
const full = Q.admission(layers), halves = [0, 1].map((h) => Q.admission(layers.filter((x, i) => i % 2 !== h)));
const kept = S.save("admission", full.saved(), { ...meta, code: Q.stem, from: `the marked mention heads, over ${parsedBy ?? "the treebank's trees"}, with khora's participant rule as a clue` });
const cross = halves.map((A, h) => A.many(layers.filter((x, i) => i % 2 === h).map((x) => ({ sentences: x.sentences, tag: x.n })))), over = (by) => () => by(layers.map((x) => x.sentences)).map((list, i) => Q.asLayer(list, layers[i].n));
// the mentions of every training document, by each admission
const ADMIT = { khora: over(Q.own), hand: over(Q.wide), learned: () => layers.map((x, i) => cross[i % 2][i >> 1]) };
const H = habit({ nounClass: Q.nounClass });
const ARMS_ONLY = process.env.WHO_LEARN_ARMS?.split(","); // e.g. khora,learned: the hand-rule arm is skipped
for (const [name, admit] of Object.entries(ADMIT).filter(([n]) => !ARMS_ONLY || ARMS_ONLY.includes(n))) {
  const mentions = admit(), made = layers.map((x, i) => ({ sentences: x.sentences, mentions: mentions[i] })), marks = Q.marks(made.map((L, i) => ({ d: layers[i].d, L }))), layersOf = made.map((L, i) => ({ L, ...marks[i] }));
  const reach = H.reachOf(layersOf);
  const models = {};
  for (const who of WHO) models[who] = H.learn({ train: layersOf, reach, offered: Q.offered, newChoice: true, beings: true, who, roles: "karaka", speech: who !== "noun", floors: null });
  // the word counts are the same for the three: kept once
  const saved = Object.fromEntries(Object.entries(models).map(([who, m]) => [who, m.saved()])), K = saved[WHO[0]].K;
  for (const who of WHO) delete saved[who].K;
  // the learned ranker is good only over the admission it was learned with: it says which
  const e = S.save(`ranker-${name}`, { ...(name === "learned" ? { admission: kept.sha256 } : {}), reach, K, models: saved }, { ...meta, code: Q.stem, from: `mentions marked as one, over ${name} admission` });
  console.log(`ranker-${name}: reach ${reach}; examples ${WHO.map((w) => `${w} ${models[w].trained}`).join(", ")}; ${(e.bytes / 1e6).toFixed(1)} MB`);
  if (name === "khora") {
    const R = reports({ describe: H.describe, quotations }), verbs = R.learn(layersOf);
    S.save("reporting", { verbs: [...verbs], seen: [...verbs.seen] }, { ...meta, code: Q.stem, from: "who the first and second persons under a verb are" });
    const known = corpusKnowledge(learning.map((x) => x.d));
    S.save("kinds", { types: [...known.types], genders: [...known.genders] }, { ...meta, code: Q.stem, from: "marked entity types and the gender of pronouns marked as one with a head" });
    console.log(`reporting verbs ${verbs.size}; head kinds ${known.types.size}; head genders ${known.genders.size}`);
  }
}
for (const e of S.manifest()) console.log(`${e.habit.padEnd(16)} ${e.status.padEnd(10)} ${e.licence} ${e.bytes} bytes ${e.sha256.slice(0, 12)}`);
console.log(`saved in ${S.dir}; learned from ${learning.length} documents, held out ${meta.heldOut.length}`);
process.exit(0);
