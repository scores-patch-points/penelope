// referent-eot.mjs <corefud-data-dir> <split> <lang> — DOES EOT NOW CARRY WHO IS WHO? Run after link-eval.mjs and who-hold.mjs on the same log. Each stored sentence is written as EOT
// again from its rows, janus writes the referent addresses from what Penelope holds, the clauses are cut (clausesOf), and then ONLY the addresses found in the clause meanings are
// read back and scored against the gold (unofficial stand-in scorer). Beside it: what she holds, scored directly, and how many mentions and nominal words carry an address.
// env: as study.mjs; OUT_DIR. The three steps study.mjs names stand on the log: the hub's study.mjs starts them.
import fs from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
import { heldOf } from "../../organs/who-held.mjs"; import { study, ask, dir, P } from "./study.mjs";
import { sysLines } from "./sys-conllu.mjs";
const [DIR, split, lang] = process.argv.slice(2);
const S = study(DIR), { docs, source } = S.logged(split), h = P.open("reading", { dir, writer: "penelope" });
const NOMINAL = new Set(["NOUN", "PROPN", "PRON"]), n = { mentions: 0, carried: 0, nominal: 0, nominalWith: 0, gold: 0, goldMention: 0, goldCarried: 0, records: 0, noClause: 0, unplaced: 0, shared: 0, sharedCommon: 0, sharedCommonNamed: 0 };
const fromEot = [], direct = [];
docs.forEach(({ doc, L, gdoc, tokenOf, gold }, index) => {
  const pointer = [...heldOf(P, h, doc)], joins = new Map(pointer.filter(([, to]) => to).map(([from, to]) => [from, { to, entry: `${from}~${to}` }]));
  const records = ask("panini", gdoc.sents.map((g, order) => ({ rows: L.sentences.find((s) => s.order === order)?.rows ?? [], text: g.text, language: lang })), "records");
  const [out] = ask("janus", [{ records, mentions: L.mentions, joins: [...joins] }], "referred"), carried = new Map(), members = new Map(); // entry → address as found in a clause meaning
  const seen = records.map(() => new Map());
  records.forEach((rec, order) => {
    const cl = out[order].clauses; n.records++; if (!cl.length) n.noClause++; n.unplaced += out[order].unplaced.length;
    for (const c of cl) for (const x of c.meaning.nodes) seen[order].set(x.key, x);
    for (const x of seen[order].values()) { if (!NOMINAL.has(x.upos)) continue; n.nominal++; if (x.referent) n.nominalWith++; }
  });
  for (const m of L.mentions) { n.mentions++; const x = seen[m.order].get(records[m.order].surface.keyOfId[m.row]), id = x?.[m.kind === "unwritten" ? "unwritten" : "referent"]; if (!id) continue; n.carried++; carried.set(m.entry, id); (members.get(id) ?? members.set(id, []).get(id)).push({ m, x }); }
  const atToken = new Set(L.mentions.map((m) => tokenOf.get(m.entry))), withId = new Set(L.mentions.filter((m) => carried.has(m.entry)).map((m) => tokenOf.get(m.entry)));
  for (const k of gold.keys()) { n.gold++; if (atToken.has(k)) n.goldMention++; if (withId.has(k)) n.goldCarried++; }
  for (const [, ms] of members) { if (ms.length < 2) continue; const named = ms.some((y) => y.x.upos === "PROPN"); for (const y of ms) { n.shared++; if (y.x.upos === "NOUN") { n.sharedCommon++; if (named) n.sharedCommonNamed++; } } }
  fromEot.push(...sysLines(gdoc, index, { sentences: L.sentences, mentions: L.mentions.filter((m) => carried.has(m.entry)) }, [...carried].filter(([e, id]) => e !== id)));
  direct.push(...sysLines(gdoc, index, L, pointer));
});
const OUT = process.env.OUT_DIR ?? path.join(tmpdir(), "referent-eot"); fs.mkdirSync(OUT, { recursive: true });
const a = S.conll(split, direct, path.join(OUT, `${source}.held`)), b = S.conll(split, fromEot, path.join(OUT, `${source}.from_eot`));
const pc = (x, y) => `${x}/${y} (${(100 * x / y).toFixed(1)}%)`;
console.log(`${source}: ${docs.length} documents, ${n.records} sentences (${n.noClause} cut into no clause)`);
console.log(`khora mentions carrying an address in a clause meaning: ${pc(n.carried, n.mentions)} (no node for the word: ${n.unplaced})`);
console.log(`noun, name and pronoun words in clause meanings carrying one: ${pc(n.nominalWith, n.nominal)}`);
console.log(`gold mention heads: khora admitted ${pc(n.goldMention, n.gold)}; carrying an address in EOT ${pc(n.goldCarried, n.gold)}`);
console.log(`mentions sharing an address with another: ${n.shared}; common nouns among them ${n.sharedCommon}, of those on a referent that also has a name ${n.sharedCommonNamed}`);
console.log(`CoNLL (unofficial stand-in): what she holds ${a.toFixed(2)} | read back from the addresses in EOT only ${b.toFixed(2)}`);
