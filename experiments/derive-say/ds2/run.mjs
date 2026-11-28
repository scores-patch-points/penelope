// experiments/derive-say/ds2/run.mjs — DS-2, the one run. See PREREG.md (read it first; this file only executes it).
//   node experiments/derive-say/run.mjs --stamp   writes STAMP.json (refuses if it exists): sha256 of PREREG.md, derive-say.mjs, this file, UTC
//   node experiments/derive-say/run.mjs           verifies the stamp, runs ONCE, writes results.json and RESULTS.md (refuses to overwrite)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import http from "node:http";
import https from "node:https";
import { fileURLToPath } from "node:url";
import { deriveSay, loadKhora, seenByReader } from "../../../organs/derive-say.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const FILES = { "PREREG.md": path.join(HERE, "PREREG.md"), "organs/derive-say.mjs": path.join(REPO, "organs/derive-say.mjs"), "experiments/derive-say/ds2/run.mjs": path.join(HERE, "run.mjs") };
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const STAMP = path.join(HERE, "STAMP.json"), RESULTS = path.join(HERE, "RESULTS.md"), JSONOUT = path.join(HERE, "results.json");

if (process.argv.includes("--stamp")) {
  if (fs.existsSync(STAMP)) { console.error("STAMP.json exists: a stamp is written once"); process.exit(2); }
  const stamp = { experiment: "DS-2", utc: new Date().toISOString(), seed: 20261129, sha256: Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, sha(f)])) };
  fs.writeFileSync(STAMP, JSON.stringify(stamp, null, 2) + "\n");
  console.log(JSON.stringify(stamp, null, 2));
  process.exit(0);
}

// ---- verify the freeze ----------------------------------------------------------------------------------------------------------
if (!fs.existsSync(STAMP)) { console.error("no STAMP.json: run --stamp first"); process.exit(2); }
if (fs.existsSync(RESULTS)) { console.error("RESULTS.md exists: DS-1 is run once. A second scoring is REUSED and goes in a new experiment."); process.exit(2); }
const stamp = JSON.parse(fs.readFileSync(STAMP, "utf8"));
for (const [k, f] of Object.entries(FILES)) if (sha(f) !== stamp.sha256[k]) { console.error(`FREEZE BROKEN: ${k} no longer hashes to its stamp`); process.exit(2); }

// ---- the seeded generator (the one derivation.js::redeal uses) --------------------------------------------------------------------
let s = 20261129 >>> 0;
const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const SYL = ["zor", "bla", "quen", "lo", "mar", "i", "vel", "pel", "tra", "dun", "ska", "mo", "ri", "kel", "fa", "nu", "gor", "thi", "wen", "sul"];
const REL = [{ lemma: "succeed", form: "succeeded" }, { lemma: "follow", form: "followed" }];

const K = await loadKhora();
let rejectedNames = 0;
function freshNames(n) {
  const out = [];
  while (out.length < n) {
    const k = 2 + Math.floor(rnd() * 2);
    let w = ""; for (let i = 0; i < k; i += 1) w += pick(SYL);
    const name = w[0].toUpperCase() + w.slice(1);
    if (out.includes(name) || seenByReader(K, name)) { rejectedNames += 1; continue; }
    out.push(name);
  }
  return out;
}
function fixture(index, stratum) {
  const rel = REL[index % 2];
  let names, edges = [];
  if (stratum === "chain") { names = freshNames(3 + Math.floor(rnd() * 5)); for (let i = 0; i + 1 < names.length; i += 1) edges.push([i, i + 1]); }
  else {
    names = freshNames(4 + Math.floor(rnd() * 4));
    for (let i = 0; i < names.length; i += 1) for (let j = i + 1; j < names.length; j += 1) if (rnd() < 0.35) edges.push([i, j]);
    const succ = (i) => edges.filter((e) => e[0] === i).length;
    if (!names.some((_, i) => succ(i) >= 2)) for (const e of [[0, 1], [0, 2]]) if (!edges.some((x) => x[0] === e[0] && x[1] === e[1])) edges.push(e);
  }
  return { index, stratum, rel, names, edges };
}
const faces = (n) => n.toLowerCase();
const sentenceOf = (rel, a, b) => `${a} ${rel.form} ${b}.`;
/** Warshall on a pair list: the plain closure, MINUS the premises' own pairs. Independent of khora's naiveJoin. */
function goldClosure(pairs) {
  const nodes = [...new Set(pairs.flat())];
  const reach = new Map(nodes.map((n) => [n, new Set()]));
  for (const [a, b] of pairs) reach.get(a).add(b);
  for (const k of nodes) for (const i of nodes) if (reach.get(i).has(k)) for (const j of reach.get(k)) reach.get(i).add(j);
  const own = new Set(pairs.map(([a, b]) => `${a}|${b}`));
  const out = new Set();
  for (const [a, set] of reach) for (const b of set) if (!own.has(`${a}|${b}`)) out.add(`${a}|${b}`);
  return out;
}
const eq = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));
const sub = (a, b) => [...a].every((x) => b.has(x));
const READ_FAIL = new Set(["unreadable", "passive_not_composed", "not_binary"]);
const wilson = (k, n) => { if (!n) return [null, null]; const z = 1.96, p = k / n, d = 1 + z * z / n; const c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [+(c - h).toFixed(4), +(c + h).toFixed(4)]; };

// ---- the request counter, and the stub every mouth door points at -------------------------------------------------------------------
let requests = 0;
const stub = http.createServer((q, r) => { requests += 1; r.end("{}"); });
await new Promise((r) => stub.listen(0, "127.0.0.1", r));
const stubUrl = `http://127.0.0.1:${stub.address().port}`;
const orig = { fetch: globalThis.fetch, hreq: http.request, sreq: https.request };
globalThis.fetch = (...a) => { requests += 1; return orig.fetch(...a); };
http.request = (...a) => { requests += 1; return orig.hreq(...a); };
https.request = (...a) => { requests += 1; return orig.sreq(...a); };
Object.assign(process.env, { PENELOPE_MOUTH_URL: stubUrl, OLLAMA_HOST: stubUrl, HEIMDALL_URL: stubUrl });

// ---- the run --------------------------------------------------------------------------------------------------------------------
const GIVER = "owner:ds2-fixture";
const rows = [], refusalTypes = {}, examples = { said: [], refusals: [] };
const bump = (t) => { refusalTypes[t] = (refusalTypes[t] ?? 0) + 1; };
const fixtures = [...Array(300).keys()].map((i) => fixture(i, "branch"));
for (const f of fixtures) {
  const pairs = f.edges.map(([a, b]) => [faces(f.names[a]), faces(f.names[b])]);
  const C = goldClosure(pairs);
  const sentences = shuffle(f.edges.map(([a, b]) => sentenceOf(f.rel, f.names[a], f.names[b])));
  const real = await deriveSay({ sentences, relation: f.rel.lemma, giver: GIVER, K, shape: "transitive" });
  const none = await deriveSay({ sentences, relation: f.rel.lemma, giver: null, K, shape: "transitive" });
  const subjects = f.edges.map(([a]) => f.names[a]), objects = f.edges.map(([, b]) => f.names[b]);
  let perm = null;
  for (let t = 0; t < 20 && !perm; t += 1) { const p = shuffle(objects); if (p.some((o, i) => o !== objects[i])) perm = p; }
  const permPairs = perm ? subjects.map((a, i) => [faces(a), faces(perm[i])]) : null;
  const permSent = perm ? shuffle(subjects.map((a, i) => sentenceOf(f.rel, a, perm[i]))) : null;
  const permRun = perm ? await deriveSay({ sentences: permSent, relation: f.rel.lemma, giver: GIVER, K, shape: "transitive" }) : null;
  const tripleSet = (r) => new Set(r.said.map((x) => `${x.recovered.subject}|${x.recovered.object}`));
  const S = tripleSet(real);
  const readable = !real.refused.some((x) => READ_FAIL.has(x.type));
  real.refused.forEach((x) => bump(x.type));
  const premiseText = new Set(sentences);
  // multi-path: count paths i→j over the (acyclic, i<j) edge list; a closure pair with ≥2 paths is a multi-path pair
  const npaths = new Map(); const out = (i) => f.edges.filter((e) => e[0] === i).map((e) => e[1]);
  const countFrom = (i, memo = new Map()) => { if (memo.has(i)) return memo.get(i); const m = new Map(); for (const j of out(i)) { m.set(j, (m.get(j) ?? 0) + 1); for (const [k, c] of countFrom(j, memo)) m.set(k, (m.get(k) ?? 0) + c); } memo.set(i, m); return m; };
  let multiPath = false; for (let i = 0; i < f.names.length; i += 1) for (const [j, c] of countFrom(i)) if (c >= 2 && C.has(`${faces(f.names[i])}|${faces(f.names[j])}`)) multiPath = true;
  const row = {
    index: f.index, relation: f.rel.lemma, premises: sentences.length, closure: C.size, said: S.size,
    sound: sub(S, C), complete: eq(S, C), readable, vetoed: real.refused.some((x) => x.type === "vetoed"),
    netNew: real.said.every((x) => !premiseText.has(x.text)), dupSaid: new Set(real.said.map((x) => x.text)).size !== real.said.length,
    depthMax: real.said.reduce((m, x) => Math.max(m, x.depth), 0), multiPath,
    noGiverSaid: none.said.length,
    perm: permRun ? (() => { const Cp = goldClosure(permPairs), Sp = tripleSet(permRun); return { readable: !permRun.refused.some((x) => READ_FAIL.has(x.type)), closureDiffers: !eq(Cp, C), saidDiffers: !eq(Sp, S), sound: sub(Sp, Cp) }; })() : null,
  };
  rows.push(row);
  if (examples.said.length < 6 && real.said.length && f.edges.length >= 4 && multiPath) examples.said.push({ premises: sentences, said: real.said.map((x) => x.text).sort() });
  if (examples.refusals.length < 4 && real.refused.length && !real.refused.every((x) => x.type === "no_licence")) examples.refusals.push({ premises: sentences, refused: real.refused.slice(0, 2) });
}
globalThis.fetch = orig.fetch; http.request = orig.hreq; https.request = orig.sreq;
await new Promise((r) => stub.close(r));

// ---- score ----------------------------------------------------------------------------------------------------------------------
const rate = (rs, f) => ({ k: rs.filter(f).length, n: rs.length, ci95: wilson(rs.filter(f).length, rs.length) });
const readable = rows.filter((r) => r.readable);
const bothRead = rows.filter((r) => r.readable && r.perm && r.perm.readable && r.perm.closureDiffers);
const result = {
  experiment: "DS-2", split: "EXPLORATORY (generated fixtures, nothing held out)", stamp, utc_run: new Date().toISOString(),
  fixtures: rows.length, rejectedNames, requests,
  Q1_sound: rate(rows, (r) => r.sound), Q2_complete_readable: rate(readable, (r) => r.complete), Q3_vetoed_readable: rate(readable, (r) => r.vetoed),
  Q4_netnew: rate(rows, (r) => r.netNew), Q5_noGiverZero: rate(rows, (r) => r.noGiverSaid === 0), Q6_requests: requests,
  Q7_permuted_moves: rate(bothRead, (r) => r.perm.saidDiffers), Q8_duplicates: rate(rows, (r) => r.dupSaid),
  reported: { nonEmptyClosure: rate(rows, (r) => r.closure > 0), readable: rate(rows, (r) => r.readable), saidMean: +(rows.reduce((a, r) => a + r.said, 0) / rows.length).toFixed(2), depthMax: Math.max(...rows.map((r) => r.depthMax)), multiPath: rows.filter((r) => r.multiPath).length },
  refusalTypes, examples,
};
fs.writeFileSync(JSONOUT, JSON.stringify({ ...result, rows }, null, 1) + "\n");
const f4 = (o) => `${o.k}/${o.n} [${o.ci95[0]}, ${o.ci95[1]}]`;
const V = (ok) => ok ? "HELD" : "FALSIFIED";
const p = result;
const md = `# DS-2 results — derive-say on branching premises, declared transitive (EXPLORATORY, generated fixtures, nothing held out)

Stamp \`${stamp.utc}\`; PREREG sha256 \`${stamp.sha256["PREREG.md"]}\`, organ \`${stamp.sha256["organs/derive-say.mjs"]}\`, run \`${stamp.sha256["experiments/derive-say/ds2/run.mjs"]}\`.
Run at ${result.utc_run}. Seed 20261129. ${rows.length} fixtures. Generator rejected ${rejectedNames} candidate names the reader's prior had seen. Written by \`run.mjs\`; not edited.

| prediction | measured | verdict |
|---|---|---|
| Q1 soundness, S ⊆ C | ${f4(p.Q1_sound)} | ${V(p.Q1_sound.k === p.Q1_sound.n)} |
| Q2 completeness on READABLE fixtures, S = C | ${f4(p.Q2_complete_readable)} | ${V(p.Q2_complete_readable.k === p.Q2_complete_readable.n)} |
| Q3 no READABLE fixture vetoed (count vetoed) | ${f4(p.Q3_vetoed_readable)} | ${V(p.Q3_vetoed_readable.k === 0)} |
| Q4 net new | ${f4(p.Q4_netnew)} | ${V(p.Q4_netnew.k === p.Q4_netnew.n)} |
| Q5 no giver says nothing | ${f4(p.Q5_noGiverZero)} | ${V(p.Q5_noGiverZero.k === p.Q5_noGiverZero.n)} |
| Q6 model requests | ${p.Q6_requests} | ${V(p.Q6_requests === 0)} |
| Q7 permuted premises move the said set (both arms fully read, closure moves) | ${f4(p.Q7_permuted_moves)} | ${V(p.Q7_permuted_moves.k === p.Q7_permuted_moves.n)} |
| Q8 a multi-path pair is said once (count of fixtures with a duplicated sentence) | ${f4(p.Q8_duplicates)} | ${V(p.Q8_duplicates.k === 0)} |

## Reported, no bar
- non-empty closure ${f4(p.reported.nonEmptyClosure)}; READABLE ${f4(p.reported.readable)}; mean sentences said ${p.reported.saidMean}; deepest product ${p.reported.depthMax} hops; fixtures with a multi-path pair ${p.reported.multiPath}.
- Refusals by type (REAL arm): ${JSON.stringify(p.refusalTypes)}.

## Examples (REAL arm)
${p.examples.said.map((e) => `- premises: ${e.premises.map((x) => `“${x}”`).join(" ")}\n  said: ${e.said.map((x) => `“${x}”`).join(" ")}`).join("\n")}

## Refusals, an excerpt
${p.examples.refusals.map((e) => `- ${e.premises.map((x) => `“${x}”`).join(" ")}\n  ${JSON.stringify(e.refused)}`).join("\n")}

Per-fixture rows: \`results.json\`. Limits: ../PREREG.md §0 and §6.
`;
fs.writeFileSync(RESULTS, md);
console.log(md);
process.exit(0);
