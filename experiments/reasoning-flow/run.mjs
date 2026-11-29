// experiments/reasoning-flow/run.mjs — RF-1, preregistered in PREREG.md. `--stamp` writes STAMP.json once; `--dry OUTDIR` runs the instrument on DEV ONLY
// (dev items scored as if fresh, written outside the experiment); the bare run refuses unless every stamped file still hashes, then runs ONCE.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { fileURLToPath } from "node:url";
import { route, routeDeps } from "../../organs/reason-route.mjs";
import { kernelPath } from "../../organs/kernel-reach.mjs";
import { items } from "./gen.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const FILES = { "experiments/reasoning-flow/PREREG.md": path.join(HERE, "PREREG.md"), "experiments/reasoning-flow/run.mjs": path.join(HERE, "run.mjs"), "experiments/reasoning-flow/gen.mjs": path.join(HERE, "gen.mjs"),
  "organs/reason-route.mjs": path.join(ROOT, "organs", "reason-route.mjs"), "janus:native/organs/reasoning-flow.js": kernelPath("janus", "native/organs/reasoning-flow.js"), "janus:priors/reasoning-cues-eng.json": kernelPath("janus", "priors/reasoning-cues-eng.json") };
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
if (process.argv.includes("--stamp")) {
  if (fs.existsSync(path.join(HERE, "STAMP.json"))) throw new Error("RF-1 is already stamped");
  fs.writeFileSync(path.join(HERE, "STAMP.json"), JSON.stringify({ experiment: "RF-1", utc: new Date().toISOString(), seeds: { dev: 1, fresh: 20261129 }, perFamily: 20, sha256: Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, sha(f)])) }, null, 2) + "\n");
  console.log("stamped"); process.exit(0);
}
const DRY = process.argv.includes("--dry") ? process.argv[process.argv.indexOf("--dry") + 1] : null;
if (!DRY) { const S = JSON.parse(fs.readFileSync(path.join(HERE, "STAMP.json"), "utf8")); for (const [k, f] of Object.entries(FILES)) if (sha(f) !== S.sha256[k]) throw new Error(`RF-1 refuses: ${k} no longer hashes to its stamp`); if (fs.existsSync(path.join(HERE, "results.json"))) throw new Error("RF-1 has run once already"); }
const OUT = DRY ?? HERE, PER = 20, dev = items("dev", 1, PER), fresh = DRY ? items("dev", 2, PER) : items("fresh", 20261129, PER);

const D = await routeDeps();
// one read per statement (the reader's sentence cut joined some short statements when they were read as one document); a statement the reader cuts in two is kept whole by its first sentence and counted
// a statement pharos refuses under FULL-CAPACITY (measured on the dry run: the reader skips its vocabulary pass on very short statements such as "Birds fly.") is read again
// with allowDegraded, which the pharos log marks degraded; the count is reported, never hidden
async function readAll(list) { const out = []; for (const it of list) { let r, degraded = false; try { r = await route(it.text, {}); } catch (e) { if (e.code !== "FULL_CAPACITY") throw e; r = await route(it.text, { allowDegraded: true }); degraded = true; } out.push({ ...it, read: r.sentences[0] ?? { record: null }, cut: r.sentences.length, degraded }); } return out; }
const devRead = await readAll(dev), freshRead = await readAll(fresh);
const flowOf = (it, trails) => D.RN.flow(it.read.record ?? null, { cues: D.cues.get("eng"), trails, question: it.read.mood && it.read.mood !== "statement" ? { form: it.read.mood } : null });
const cueOf = (res, kind) => res.cues.find((c) => c.kind === kind) ?? null;
const predict = (res, kind) => { const c = cueOf(res, kind); if (!c) return "missing"; if (res.contested.some((x) => x.cue === c.id)) return "contested"; return res.best.readings.find((r) => r.consumes.includes(c.id))?.kind ?? "idle"; };
// a confirmation: the readings of THIS statement whose anchor cue has the gold kind and whose reading is the gold reading
const confirmed = (res, gold) => new Set(res.readings.filter((r) => gold.some(([kind, reading]) => r.kind === reading && cueOf(res, kind) && r.consumes.includes(cueOf(res, kind).id))).map((r) => r.id));
const lcg = (seed) => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
function shuffledGold(list) {   // permute the gold readings among dev items that share the same cue kind (the marginal mix kept, the context link broken)
  const r = lcg(20261130), pools = new Map();
  for (const it of list) for (const [k, g] of it.gold) { if (!pools.has(k)) pools.set(k, []); pools.get(k).push(g); }
  for (const xs of pools.values()) for (let i = xs.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; }
  const at = new Map([...pools.keys()].map((k) => [k, 0]));
  return list.map((it) => ({ ...it, gold: it.gold.map(([k]) => { const g = pools.get(k)[at.get(k)]; at.set(k, at.get(k) + 1); return [k, g]; }) }));
}
function train(list) { const T = D.RN.makeTrails(); for (const it of list) { const res = flowOf(it, T); T.learn(res, confirmed(res, it.gold)); } return T; }
const arms = { COLD: D.RN.makeTrails(), TRAINED: train(devRead), SHUFFLED: train(shuffledGold(devRead)) };
// PRESET: the first sense the prior lists for the cue (what a table router does), the counterfactual rule of reasoning-nest, and "generic" for a bare plural
const presetOf = (res, kind) => { const c = cueOf(res, kind); if (!c) return "missing"; if (kind === "mark:if") { const cf = res.readings.find((r) => r.consumes.includes(c.id) && (r.kind === "counterfactual" || r.kind === "hypothetical")); if (cf) return cf.kind; } return c.reads?.[0] ?? "idle"; };

const rows = [];
for (const it of freshRead) for (const [kind, gold] of it.gold) {
  const row = { family: it.family, contestedFamily: it.contestedFamily, cue: kind, gold, text: it.text };
  for (const [a, T] of Object.entries(arms)) row[a] = predict(flowOf(it, T), kind);
  row.PRESET = presetOf(flowOf(it, arms.COLD), kind); rows.push(row);
}
const nestRows = freshRead.filter((it) => it.nest).map((it) => { const res = flowOf(it, arms.TRAINED), outer = cueOf(res, it.nest[0]), inner = cueOf(res, it.nest[1]);
  const o = outer && res.best.readings.find((r) => r.consumes.includes(outer.id)), n = inner && res.best.readings.find((r) => r.consumes.includes(inner.id));
  const ok = !!(o && n && o.holes[0] && (n.at === o.holes[0] || n.holes[1] === o.holes[0])); return { family: it.family, text: it.text, ok, show: res.best.show }; });

const acc = (xs, a) => xs.filter((r) => r[a] === r.gold).length;
const wilson = (x, n) => { if (!n) return [0, 0]; const z = 1.959963984540054, p = x / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n), h = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n)); return [(c - h) / d, (c + h) / d]; };
// exact one-sided McNemar: among items where the two arms differ, is A right more often than B? (binomial tail at 1/2)
const mcnemar = (xs, A, B) => { let b = 0, c = 0; for (const r of xs) { const a = r[A] === r.gold, bb = r[B] === r.gold; if (a && !bb) b += 1; if (!a && bb) c += 1; } const n = b + c; let tail = 0; const lnC = (n, k) => { let s = 0; for (let i = 1; i <= k; i += 1) s += Math.log(n - k + i) - Math.log(i); return s; }; for (let k = b; k <= n; k += 1) tail += Math.exp(lnC(n, k) - n * Math.LN2); return { aOnly: b, bOnly: c, p: n ? Math.min(1, tail) : 1 }; };
const contestedItems = rows.filter((r) => ["SINCE_T", "SINCE_C", "MUST_O", "MUST_E", "WHILE_T", "WHILE_C", "MAY_P", "MAY_E", "GEN"].includes(r.family) || r.cue === "aux:might" || r.cue === "aux:must");
const singleSenseMulti = rows.filter((r) => ["mark:if", "attitude:know", "attitude:believe", "attitude:say", "mark:because"].includes(r.cue));
const out = { experiment: "RF-1", degradedReads: { dev: devRead.filter((x) => x.degraded).length, fresh: freshRead.filter((x) => x.degraded).length }, cutInTwo: freshRead.filter((x) => x.cut !== 1).length, split: DRY ? "DRY (dev seeds 1 and 2, dev vocabulary)" : "FRESH (seed 20261129, vocabulary disjoint from dev)", items: rows.length, statements: freshRead.length,
  arms: Object.fromEntries(["COLD", "TRAINED", "SHUFFLED", "PRESET"].map((a) => [a, { all: acc(rows, a), contested: acc(contestedItems, a), singleSenseMulti: acc(singleSenseMulti, a), contestedRate: rows.filter((r) => r[a] === "contested").length, missing: rows.filter((r) => r[a] === "missing").length }])),
  n: { all: rows.length, contested: contestedItems.length, singleSenseMulti: singleSenseMulti.length },
  tests: { trainedVsShuffled: mcnemar(contestedItems, "TRAINED", "SHUFFLED"), trainedVsPreset: mcnemar(contestedItems, "TRAINED", "PRESET"), trainedVsCold: mcnemar(contestedItems, "TRAINED", "COLD") },
  nesting: { ok: nestRows.filter((x) => x.ok).length, of: nestRows.length },
  byFamily: Object.fromEntries([...new Set(rows.map((r) => r.family))].map((f) => [f, Object.fromEntries(["COLD", "TRAINED", "SHUFFLED", "PRESET"].map((a) => [a, `${acc(rows.filter((r) => r.family === f), a)}/${rows.filter((r) => r.family === f).length}`]))])),
  shapesLearned: Object.keys(arms.TRAINED.snapshot().shapes).length, rows, nestRows };
const P = [];
const A = out.arms, nC = out.n.contested, nS = out.n.singleSenseMulti;
P.push(["Q1 competency without learning: single-sense multi-cue readings are right cold as often as trained", A.COLD.singleSenseMulti >= A.TRAINED.singleSenseMulti, `COLD ${A.COLD.singleSenseMulti}/${nS}, TRAINED ${A.TRAINED.singleSenseMulti}/${nS}`]);
P.push(["Q2 cold, a one-cue reading is never decided: every contested item is contested or missing", contestedItems.every((r) => r.COLD === "contested" || r.COLD === "missing" || r.COLD === "idle" && false), `COLD right ${A.COLD.contested}/${nC}`]);
P.push(["Q3 learning by context beats the shuffled null on contested items (McNemar p < 0.05)", out.tests.trainedVsShuffled.p < 0.05, JSON.stringify(out.tests.trainedVsShuffled)]);
P.push(["Q4 learned competency beats the preset first sense on contested items (McNemar p < 0.05)", out.tests.trainedVsPreset.p < 0.05, JSON.stringify(out.tests.trainedVsPreset)]);
P.push(["Q5 the contested rate falls from cold to trained", A.TRAINED.contestedRate < A.COLD.contestedRate, `COLD ${A.COLD.contestedRate}, TRAINED ${A.TRAINED.contestedRate}`]);
P.push(["Q6 nesting is found: every nested statement's outer reading takes the clause the inner reading lives in", out.nesting.ok === out.nesting.of, `${out.nesting.ok}/${out.nesting.of}`]);
out.verdicts = P.map(([id, held, detail]) => ({ id, held, detail }));
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(out, null, 1) + "\n");
const md = [`# RF-1 RESULTS — does competency, learned, decide what a statement needs?`, ``, `Split: ${out.split}. ${out.statements} statements, ${out.items} gold items. Read by khora readDocument (rows) -> toEot -> janus reasoning-flow.js.`, ``,
  `| prediction | held | detail |`, `|---|---|---|`, ...out.verdicts.map((v) => `| ${v.id} | ${v.held ? "HELD" : "**FALSIFIED**"} | ${v.detail} |`), ``,
  `| arm | all right | contested items right (Wilson 95%) | single-sense multi-cue right | contested left | cue missing |`, `|---|---|---|---|---|---|`,
  ...["COLD", "TRAINED", "SHUFFLED", "PRESET"].map((a) => `| ${a} | ${A[a].all}/${out.n.all} | ${A[a].contested}/${nC} (${wilson(A[a].contested, nC).map((x) => x.toFixed(3)).join("–")}) | ${A[a].singleSenseMulti}/${nS} | ${A[a].contestedRate} | ${A[a].missing} |`), ``,
  `| family | COLD | TRAINED | SHUFFLED | PRESET |`, `|---|---|---|---|---|`, ...Object.entries(out.byFamily).map(([f, v]) => `| ${f} | ${v.COLD} | ${v.TRAINED} | ${v.SHUFFLED} | ${v.PRESET} |`), ``,
  `Nesting (TRAINED): ${out.nesting.ok}/${out.nesting.of}. Shapes learned on dev: ${out.shapesLearned}. Degraded reads (pharos-marked): dev ${out.degradedReads.dev}, fresh ${out.degradedReads.fresh}; fresh statements the reader cut in two: ${out.cutInTwo}.`, ``];
fs.writeFileSync(path.join(OUT, "RESULTS.md"), md.join("\n")); console.log(md.join("\n"));
