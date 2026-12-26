// link-eval.mjs <corefud-data-dir> <split> [--base <sys.conllu>] [--written-only] — khora's mentions are read off the log, janus links them there; the links are then
// scored per arm against a CorefUD gold (MUC, B-cubed, CEAF-e, CoNLL F1; head match; the reader's stand-in scorer, UNOFFICIAL). What khôra admitted is
// on the log already: the reader's scripts/gold-read.mjs leaves its read of each gold sentence's text there, khôra's own step perceives it (that file names the commands). Gold trees are never read. Arms: janus (the links as deposited), same-lemma only, no presence links, no agreement,
// shuffled (the same anaphor links with their targets permuted inside the document: the control), ceiling (khora's mentions clustered by the gold: the
// best any linker could do with these mentions), and the read door's own system file when given.
// env: as study.mjs; OUT_DIR. The three steps study.mjs names stand on the log: the hub's study.mjs starts them.
import fs from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os"; import { createHash } from "node:crypto"; import { sysLines } from "./sys-conllu.mjs"; import { study, measured, layerAt, dir, P } from "./study.mjs";
const argv = process.argv.slice(2), at = argv.indexOf("--base"), baseFile = at >= 0 ? argv[at + 1] : null, writtenOnly = argv.includes("--written-only"), [DIR, split] = argv, S = study(DIR);
const { file, documents: docs } = S.documents(split), source = path.basename(file) + (writtenOnly ? ":written-only" : ""), h = P.open("reading", { dir, writer: "penelope" });
const perceived = new Set(P.entries(h).filter((e) => e.kind === "khora.admission_run").map((e) => e.addr)), nameOf = (d) => createHash("sha256").update(d.sents.map((x) => x.text).join("\n")).digest("hex").slice(0, 32), absent = docs.filter((d) => !perceived.has(`sha256:${nameOf(d)}`));
if (absent.length) throw new Error(`khôra has perceived ${docs.length - absent.length} of the ${docs.length} documents of ${source} on this log: run the reader's scripts/gold-read.mjs, then her step`);
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const ARMS = ["janus", "same-lemma-only", "no-presence", "no-agreement", "shuffled", "ceiling"];
const outLines = Object.fromEntries(ARMS.map((a) => [a, []])), totals = { links: {}, unbound: {}, added: 0, withdrawn: 0, unchanged: 0, mentions: 0 }, runs = [];
const layers = docs.map((d) => { const read = layerAt(h, nameOf(d)); return { d, L: writtenOnly ? { ...read, mentions: read.mentions.filter((m) => m.kind === "written") } : read }; }), marks = S.marks(layers);
layers.forEach(({ d, L }, index) => {
  const of = { doc: nameOf(d), written: writtenOnly }, full = S.linked(of, { write: "links" }), { wrote } = full; runs.push(wrote.run);
  for (const k of ["added", "withdrawn", "unchanged"]) totals[k] += wrote[k];
  for (const l of full.links) totals.links[l.type] = (totals.links[l.type] ?? 0) + 1; for (const [k, v] of Object.entries(full.unbound)) totals.unbound[k] = (totals.unbound[k] ?? 0) + v; totals.mentions += L.mentions.length;
  const bare = S.linked(of, { agreement: false });
  const targets = full.links.filter((l) => l.type === "presence").map((l) => l.to); for (let i = targets.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [targets[i], targets[j]] = [targets[j], targets[i]]; }
  let n = 0; const shuffled = full.links.map((l) => (l.type === "presence" ? { ...l, to: targets[n++] } : l));
  // the ceiling: the mentions the gold takes for one being, joined to the first of them
  const first = new Map(), gold = []; for (const [entry, being] of marks[index].ent) if (first.has(being)) gold.push({ from: entry, to: first.get(being) }); else first.set(being, entry);
  const arms = { janus: full.links, "same-lemma-only": full.links.filter((l) => l.type === "same-lemma"), "no-presence": full.links.filter((l) => l.type !== "presence"), "no-agreement": bare.links, shuffled, ceiling: gold };
  for (const [arm, links] of Object.entries(arms)) outLines[arm].push(...sysLines(d, index, L, links.map((l) => [l.from, l.to])));
});
const OUT = process.env.OUT_DIR ?? path.join(tmpdir(), "link-eval"); fs.mkdirSync(OUT, { recursive: true });
const results = {}; for (const arm of ARMS) results[arm] = S.measures(split, outLines[arm], path.join(OUT, `${source}.${arm}.conllu`.replaceAll(":", "-")));
if (baseFile) results["read-door.baseline"] = S.measures(split, fs.readFileSync(baseFile, "utf8").split("\n"), path.join(OUT, `${source}.read-door.baseline.conllu`.replaceAll(":", "-")));
const goldHash = createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 16);
for (const [arm, m] of Object.entries(results)) {
  measured(`measure:link:${source}:${arm}`, { layer: "links", arm, split, exploratory: true, scorer: "corefud-standin-score.py (unofficial)", gold: goldHash, scores: m, ...(arm === "janus" ? { runs } : {}) });
  console.log(`${arm.padEnd(20)} CoNLL ${m.conll.toFixed(2)}   MUC r ${m.muc.r} p ${m.muc.p}`);
}
console.log(`${source}: docs ${docs.length}, mentions ${totals.mentions}, links ${JSON.stringify(totals.links)}, unbound ${JSON.stringify(totals.unbound)}; log: added ${totals.added}, withdrawn ${totals.withdrawn}, unchanged ${totals.unchanged}`);
process.exit(0);
