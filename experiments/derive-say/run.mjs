// experiments/derive-say/run.mjs — DS-1, the one run. See PREREG.md (read it first; this file only executes it).
//   node experiments/derive-say/run.mjs --stamp   writes STAMP.json (refuses if it exists): sha256 of PREREG.md, derive-say.mjs, this file, UTC
//   node experiments/derive-say/run.mjs           verifies the stamp, runs ONCE, writes results.json and RESULTS.md (refuses to overwrite)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import http from "node:http";
import https from "node:https";
import { fileURLToPath } from "node:url";
import { deriveSay, loadKhora, seenByReader } from "../../organs/derive-say.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..");
const FILES = { "PREREG.md": path.join(HERE, "PREREG.md"), "organs/derive-say.mjs": path.join(REPO, "organs/derive-say.mjs"), "experiments/derive-say/run.mjs": path.join(HERE, "run.mjs") };
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const STAMP = path.join(HERE, "STAMP.json"), RESULTS = path.join(HERE, "RESULTS.md"), JSONOUT = path.join(HERE, "results.json");

if (process.argv.includes("--stamp")) {
  if (fs.existsSync(STAMP)) { console.error("STAMP.json exists: a stamp is written once"); process.exit(2); }
  const stamp = { experiment: "DS-1", utc: new Date().toISOString(), seed: 20261128, sha256: Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, sha(f)])) };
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
let s = 20261128 >>> 0;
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
const GIVER = "owner:ds1-fixture";
const rows = [], refusalTypes = {}, examples = { said: [], refusals: [] };
const bump = (t) => { refusalTypes[t] = (refusalTypes[t] ?? 0) + 1; };
const fixtures = [...Array(200).keys()].map((i) => fixture(i, "chain")).concat([...Array(200).keys()].map((i) => fixture(200 + i, "branch")));
for (const f of fixtures) {
  const pairs = f.edges.map(([a, b]) => [faces(f.names[a]), faces(f.names[b])]);
  const C = goldClosure(pairs);
  const sentences = shuffle(f.edges.map(([a, b]) => sentenceOf(f.rel, f.names[a], f.names[b])));
  const real = await deriveSay({ sentences, relation: f.rel.lemma, giver: GIVER, K });
  const none = await deriveSay({ sentences, relation: f.rel.lemma, giver: null, K });
  // PERMUTED: objects permuted among the sentences (identity redrawn)
  const subjects = f.edges.map(([a]) => f.names[a]), objects = f.edges.map(([, b]) => f.names[b]);
  let perm = null;
  for (let t = 0; t < 20 && !perm; t += 1) { const p = shuffle(objects); if (p.some((o, i) => o !== objects[i])) perm = p; }
  const permPairs = perm ? subjects.map((a, i) => [faces(a), faces(perm[i])]) : null;
  const permSent = perm ? shuffle(subjects.map((a, i) => sentenceOf(f.rel, a, perm[i]))) : null;
  const permRun = perm ? await deriveSay({ sentences: permSent, relation: f.rel.lemma, giver: GIVER, K }) : null;
  const tripleSet = (r) => new Set(r.said.map((x) => `${x.recovered.subject}|${x.recovered.object}`));
  const S = tripleSet(real);
  const readable = !real.refused.some((x) => READ_FAIL.has(x.type));
  real.refused.forEach((x) => bump(x.type));
  const premiseText = new Set(sentences);
  const row = {
    index: f.index, stratum: f.stratum, relation: f.rel.lemma, premises: sentences.length, closure: C.size, said: S.size,
    sound: sub(S, C), complete: eq(S, C), readable, vetoed: real.refused.some((x) => x.type === "vetoed"),
    netNew: real.said.every((x) => !premiseText.has(x.text)),
    depthMax: real.said.reduce((m, x) => Math.max(m, x.depth), 0),
    noGiverSaid: none.said.length,
    perm: permRun ? (() => { const Cp = goldClosure(permPairs), Sp = tripleSet(permRun); return { closureDiffers: !eq(Cp, C), saidDiffers: !eq(Sp, S), sound: sub(Sp, Cp), complete: eq(Sp, Cp) }; })() : null,
  };
  rows.push(row);
  if (examples.said.length < 6 && f.stratum === "chain" && real.said.length) examples.said.push({ premises: sentences, said: real.said.map((x) => x.text).sort() });
  if (examples.refusals.length < 4 && real.refused.length && !real.refused.every((x) => x.type === "no_licence")) examples.refusals.push({ stratum: f.stratum, premises: sentences, refused: real.refused.slice(0, 2) });
}
globalThis.fetch = orig.fetch; http.request = orig.hreq; https.request = orig.sreq;
await new Promise((r) => stub.close(r));

// ---- score ----------------------------------------------------------------------------------------------------------------------
const by = (st, pred = () => true) => rows.filter((r) => r.stratum === st && pred(r));
const rate = (rs, f) => ({ k: rs.filter(f).length, n: rs.length, ci95: wilson(rs.filter(f).length, rs.length) });
const permRows = rows.filter((r) => r.perm);
const result = {
  experiment: "DS-1", split: "EXPLORATORY (generated fixtures, nothing held out)", stamp, utc_run: new Date().toISOString(),
  fixtures: rows.length, rejectedNames, requests,
  P1_sound_all: rate(rows, (r) => r.sound),
  P2_netnew_all: rate(rows, (r) => r.netNew),
  P3_noGiver_zero: rate(rows, (r) => r.noGiverSaid === 0),
  P4_permuted_moves: { applicable: rate(permRows.filter((r) => r.stratum === "chain" && r.perm.closureDiffers), (r) => r.perm.saidDiffers), branchApplicable: rate(permRows.filter((r) => r.stratum === "branch" && r.perm.closureDiffers), (r) => r.perm.saidDiffers), permutedFixtures: permRows.length, notPermutable: rows.length - permRows.length, permutedSound: rate(permRows, (r) => r.perm.sound), permutedComplete: rate(permRows, (r) => r.perm.complete) },
  P5_requests: requests,
  P6_complete_chain_readable: rate(by("chain", (r) => r.readable), (r) => r.complete),
  chain: { readable: rate(by("chain"), (r) => r.readable), complete_all: rate(by("chain"), (r) => r.complete), sound: rate(by("chain"), (r) => r.sound), saidMean: +(by("chain").reduce((a, r) => a + r.said, 0) / 200).toFixed(2), depthMax: Math.max(...by("chain").map((r) => r.depthMax)) },
  branch: { readable: rate(by("branch"), (r) => r.readable), complete_all: rate(by("branch"), (r) => r.complete), complete_readable: rate(by("branch", (r) => r.readable), (r) => r.complete), vetoed: rate(by("branch"), (r) => r.vetoed), sound: rate(by("branch"), (r) => r.sound), saidMean: +(by("branch").reduce((a, r) => a + r.said, 0) / 200).toFixed(2) },
  P7_branch_shortfall_unexplained: by("branch", (r) => r.readable && !r.complete && !r.vetoed).length,
  refusalTypes, examples,
};
fs.writeFileSync(JSONOUT, JSON.stringify({ ...result, rows }, null, 1) + "\n");
const f4 = (o) => `${o.k}/${o.n} [${o.ci95[0]}, ${o.ci95[1]}]`;
const verdict = (ok) => ok ? "HELD" : "FALSIFIED";
const p = result;
const md = `# DS-1 results — derive-say (EXPLORATORY, generated fixtures, nothing held out)

Stamp \`${stamp.utc}\`; PREREG sha256 \`${stamp.sha256["PREREG.md"]}\`, organ \`${stamp.sha256["organs/derive-say.mjs"]}\`, run \`${stamp.sha256["experiments/derive-say/run.mjs"]}\`.
Run at ${result.utc_run}. Seed 20261128. ${rows.length} fixtures (200 chain, 200 branch). Generator rejected ${rejectedNames} candidate names the reader's prior had seen. Written by \`run.mjs\`; not edited.

| prediction | measured | verdict |
|---|---|---|
| P1 soundness, S ⊆ C, all fixtures | ${f4(p.P1_sound_all)} | ${verdict(p.P1_sound_all.k === p.P1_sound_all.n)} |
| P2 net new, no said sentence is a premise's | ${f4(p.P2_netnew_all)} | ${verdict(p.P2_netnew_all.k === p.P2_netnew_all.n)} |
| P3 no giver says nothing | ${f4(p.P3_noGiver_zero)} | ${verdict(p.P3_noGiver_zero.k === p.P3_noGiver_zero.n)} |
| P4 CHAIN: permuted premises move the said set (where the closure moves) | ${f4(p.P4_permuted_moves.applicable)} | ${verdict(p.P4_permuted_moves.applicable.k === p.P4_permuted_moves.applicable.n)} |
| P5 model requests over the whole run | ${p.P5_requests} | ${verdict(p.P5_requests === 0)} |
| P6 chain, READABLE fixtures, S = C | ${f4(p.P6_complete_chain_readable)} | ${verdict(p.P6_complete_chain_readable.k === p.P6_complete_chain_readable.n)} |
| P7 branch shortfall not explained by veto or unreadable | ${p.P7_branch_shortfall_unexplained} fixtures | ${verdict(p.P7_branch_shortfall_unexplained === 0)} |

## Reported, no bar
- CHAIN: readable ${f4(p.chain.readable)}; S = C over ALL fixtures ${f4(p.chain.complete_all)}; mean sentences said ${p.chain.saidMean}; deepest product (hops) ${p.chain.depthMax}.
- BRANCH: readable ${f4(p.branch.readable)}; vetoed ${f4(p.branch.vetoed)}; S = C over readable ${f4(p.branch.complete_readable)}; sound ${f4(p.branch.sound)}; mean said ${p.branch.saidMean}.
- PERMUTED arm, BRANCH (reported, both arms expected vetoed): said set moves where the closure moves ${f4(p.P4_permuted_moves.branchApplicable)}.\n- PERMUTED arm (${p.P4_permuted_moves.permutedFixtures} permutable, ${p.P4_permuted_moves.notPermutable} not): sound against its own closure ${f4(p.P4_permuted_moves.permutedSound)}; complete ${f4(p.P4_permuted_moves.permutedComplete)}.
- Refusals by type (REAL arm, all fixtures): ${JSON.stringify(p.refusalTypes)}.

## Examples (chain, REAL arm)
${p.examples.said.map((e) => `- premises: ${e.premises.map((x) => `“${x}”`).join(" ")}\n  said: ${e.said.map((x) => `“${x}”`).join(" ")}`).join("\n")}

## Refusals, an excerpt
${p.examples.refusals.map((e) => `- (${e.stratum}) ${e.premises.map((x) => `“${x}”`).join(" ")}\n  ${JSON.stringify(e.refused)}`).join("\n")}

Per-fixture rows: \`results.json\`. What this does not show: PREREG §0 and §6.
`;
fs.writeFileSync(RESULTS, md);
console.log(md);
process.exit(0);
