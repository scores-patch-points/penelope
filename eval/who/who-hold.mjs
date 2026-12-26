// who-hold.mjs <corefud-data-dir> <split> <lang> — THE RUNNING STEP AFTER khora AND janus: for each document khora admitted on the log, Penelope weighs
// janus's offers with the kept linking habit that matches khora's admission, and deposits the offers (janus), her shares and what she holds (penelope).
// Nothing is learned and no gold is read while reading. THEN, as a separate check, what she holds is read back from the log and scored against the gold.
// env: as study.mjs; OUT_DIR. The three steps study.mjs names stand on the log: the hub's study.mjs starts them. WHO_HABITS_DIR.
import fs from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
import { sysLines } from "./sys-conllu.mjs";
const [DIR, split, lang] = process.argv.slice(2);
import { weigherFor, depositHeld, heldOf } from "../../organs/who-held.mjs"; import { depositShares } from "../../organs/identity-beliefs.mjs";
import { study, measured, layerAt, dir, P, WHO } from "./study.mjs";
const S = study(DIR);
const source = fs.readdirSync(DIR).find((f) => f.endsWith(`-${split}.conllu`));
const h = P.open("reading", { dir, writer: "penelope" });
const runs = new Map(); for (const e of P.entries(h)) if (e.kind === "khora.admission_run" && e.body.source === source && !(runs.get(e.addr)?.at > e.at)) runs.set(e.addr, e);
if (!runs.size) throw new Error(`khora has admitted nothing from ${source} on this log: run the reader's scripts/gold-read.mjs and her step first (its link-eval.mjs too, for janus's links)`);
const weighers = new Map(), total = { documents: 0, offers: 0, shares: 0, joins: 0, withdrawn: 0, unchanged: 0 };
for (const [addr, run] of runs) {
  const doc = addr.slice("sha256:".length), key = run.body.habit ?? "";
  const W = weighers.get(key) ?? weighers.set(key, await weigherFor(lang, { admission: run.body.habit ?? null })).get(key);
  if (!W.weigh) throw new Error(`${W.gap.gap}: ${W.gap.detail}`);
  const layer = layerAt(h, doc); S.label([layer]);
  const { links, offered, added } = S.written(doc, W.reach), out = W.weigh(layer, links, { offered });
  total.offers += added;
  const restOn = new Map(), have = new Map();
  for (const e of P.entries(h)) { if (e.kind === "janus.possibilities" && e.body.doc === doc) restOn.set(e.addr.slice("possible:".length), e.id); else if (e.kind === "belief_share" && !(have.get(e.addr)?.at > e.at)) have.set(e.addr, e); }
  const shape = (s) => new Map([...s].map(([k, v]) => [k, v.map((c) => ({ to: c.to, p: c.p, difference: null }))]));
  total.shares += depositShares({ P, dir, doc }, [["habit_first", shape(out.first.shares)], ["habit_revised", shape(out.revised.shares)]], restOn, have).added;
  const held = depositHeld({ P, dir, doc }, out, { habit: W.habit, restOn });
  total.joins += held.added; total.withdrawn += held.withdrawn; total.unchanged += held.unchanged; total.documents++;
  console.error(`held ${total.documents}/${runs.size}`);
}
console.log(`${source}: ${JSON.stringify(total)}; habit ${[...weighers.values()].map((w) => `${w.habit.name} ${w.habit.sha256.slice(0, 12)} (${w.habit.treebank})`).join(", ")}`);
// the check: only what stands on the log
const { docs } = S.logged(split);
const lines = [], written = []; let joins = 0;
docs.forEach(({ doc, L, gdoc }, index) => {
  const pointer = [...heldOf(P, h, doc)]; joins += pointer.length;
  lines.push(...sysLines(gdoc, index, L, pointer));
  written.push(...sysLines(gdoc, index, { sentences: L.sentences, mentions: L.mentions.filter((m) => m.kind === "written") }, pointer));
});
const OUT = process.env.OUT_DIR ?? path.join(tmpdir(), "who-hold"); fs.mkdirSync(OUT, { recursive: true });
const stem = path.join(OUT, `${source}.held_on_log`);
const result = { documents: docs.length, joins, all: S.conll(split, lines, `${stem}.conllu`), written: S.conll(split, written, `${stem}.written.conllu`) };
console.log(`from the log alone: ${result.documents} documents, ${joins} joins held; CoNLL ${result.all.toFixed(2)} | written only ${result.written.toFixed(2)} (unofficial stand-in)`);
measured(`measure:who-held:${source}`, { layer: "coreference", arm: "held-on-log", split, exploratory: true, wrote: total, result });
process.exit(0);
