// eval/terrain-prentice.mjs: Penelope judges the Prentice consequence probe's presses (eval/terrain-prentice-PREREG.md, stamped first) and scores her own judgement.
// Handed in, no defaults: PRENTICE_CONSEQUENCES (the probe's consequence-results.jsonl, read only), PHAROS_LIB (the log library), PRENTICE_LOG_DIR (where the log lives).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeJudgement } from "../organs/terrain/judge.mjs";
import { induceFor } from "../organs/terrain/for-whom.mjs";
import { dealt } from "../organs/terrain/judge.mjs";
import { pharos as P } from "../organs/outside.mjs";

const need = (name, what) => { if (!process.env[name]) throw new Error(`typed gap: ${name} is not set (${what})`); return process.env[name]; };
const here = path.dirname(fileURLToPath(import.meta.url));
const stamp = fs.readFileSync(path.join(here, "terrain-prentice-STAMP.txt"), "utf8").split(/\s+/)[0];
const occ = fs.readFileSync(need("PRENTICE_CONSEQUENCES", "the probe's consequence-results.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((r) => r.occurrence)
  .map((o, i) => ({ ...o, ref: `${o.label}@${o.phase}#${o.seed}`, order: i + 1, feats: Object.fromEntries(o.V.map((f) => { const [, k, v] = f.split(":"); return [k, v]; })) }));
const rowsOf = (xs) => xs.map((o) => ({ entity: o.ref, at: o.order, witness: `probe:${o.phase}:${o.seed}`, features: o.feats }));
const roleOf = new Map(occ.map((o) => [o.ref, o.role]));
const SAV = ["Save", "Confirm", "Done", "Schedule it", "Create"], REF = ["Cancel", "Close", "Discard", "Never mind"];
const FOR = { A: { who: "a person who has filled the form in", errand: "get this event saved", relevant: ["stored", "window", "error", "buttons", "afterbuttons"] }, B: { who: "a person looking round the form", errand: "see more of the form", relevant: ["window", "buttons", "afterbuttons"] } };
const majority = (refs) => { const c = {}; for (const r of refs) c[roleOf.get(r)] = (c[roleOf.get(r)] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]; };
const matchN = (k, f) => k.signatures.filter((s) => { const i = s.indexOf("="); return JSON.stringify(f[s.slice(0, i)] ?? null) === s.slice(i + 1); }).length / (k.signatures.length || 1);

function score(kinds) {
  const inKind = new Map(); for (const k of kinds) for (const m of k.members) inKind.set(m, k.id);
  const pure = kinds.reduce((n, k) => n + k.members.filter((m) => roleOf.get(m) === majority(k.members)).length, 0), placed = inKind.size;
  const cnt = {}; for (const o of occ.filter((o) => o.phase === "pre" && o.role === "saver")) if (inKind.has(o.ref)) cnt[inKind.get(o.ref)] = (cnt[inKind.get(o.ref)] || 0) + 1;
  const star = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0];
  const ps = occ.filter((o) => o.phase === "post" && o.role === "saver" && REF.includes(o.label)), pd = occ.filter((o) => o.phase === "post" && o.role === "dismisser" && SAV.includes(o.label));
  const rename = star ? ps.filter((o) => inKind.get(o.ref) === star).length : 0, collision = star ? pd.filter((o) => inKind.get(o.ref) === star).length : 0;
  let together = 0, pairs = 0;
  for (const ph of ["pre", "post"]) { const s = occ.filter((o) => o.phase === ph && o.role === "saver" && inKind.has(o.ref)), d = occ.filter((o) => o.phase === ph && o.role === "dismisser" && inKind.has(o.ref)); for (const a of s) for (const b of d) { pairs++; together += inKind.get(a.ref) === inKind.get(b.ref); } }
  return { kinds: kinds.length, sizes: kinds.map((k) => k.members.length), inKind: placed, of: occ.length, purity: placed ? pure / placed : 0, rename: ps.length ? rename / ps.length : 0, renameN: [rename, ps.length], collision: pd.length ? collision / pd.length : 0, collisionN: [collision, pd.length], together: pairs ? together / pairs : 0, pairs };
}
function transfer(forWhom, control, seed) {
  const labels = [...new Set(occ.map((o) => o.label))].sort(), held = new Set(labels.filter((_l, i) => i % 2 === 1));
  const train = occ.filter((o) => !held.has(o.label)), test = occ.filter((o) => held.has(o.label));
  let rows = rowsOf(train); if (control) rows = dealt(rows, seed);
  const kinds = induceFor(forWhom, rows).kinds, kindRole = new Map(kinds.map((k) => [k.id, majority(k.members)]));
  let right = 0, wrong = 0, undecided = 0;
  for (const o of test) { const sc = kinds.map((k) => matchN(k, o.feats)), top = Math.max(0, ...sc), tied = kinds.filter((_k, i) => sc[i] === top); if (!kinds.length || top === 0 || (tied.length > 1 && new Set(tied.map((k) => kindRole.get(k.id))).size > 1)) { undecided++; continue; } kindRole.get(tied[0].id) === o.role ? right++ : wrong++; }
  const guess = Math.max(...Object.values(test.reduce((c, o) => ((c[o.role] = (c[o.role] || 0) + 1), c), {})));
  return { right, wrong, undecided, n: test.length, guess };
}

const LOG = "terrain-prentice", dir = need("PRENTICE_LOG_DIR", "where the log lives"), out = {}, CONTROLS = 5, SEED = 5;
for (const [who, f] of Object.entries(FOR)) {
  const w = writeJudgement({ log: LOG, forWhom: f, rows: rowsOf(occ), split: "REUSED", stamp, controls: CONTROLS, seed: SEED, witness: "the probe's consequence-results.jsonl: what each press was observed to do (stored, window, error, buttons)" }, { P, dir });
  const real = score(w.judgement.kinds), ctl = w.nullEntry.runs.map((r, i) => score(induceFor(f, dealt(rowsOf(occ), r.seed)).kinds)), tr = transfer(f, false), trc = transfer(f, true, SEED);
  out[who] = { errand: f.errand, split: "REUSED", stamp, real, controls: ctl, transfer: tr, transferControl: trc, ids: w.ids };
  const h = w.handle;
  if (!P.hasKind(h, "terrain-scored")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:terrain-scored", body: { name: "terrain-scored", cell: "EVA·Pattern", why: "a terrain-judgement scored against the probe's own roles (held back from the induction): purity, rename, collision, relativity, transfer, with split and stamp" } });
  P.weave(h, { cell: "EVA·Pattern", kind: "terrain-scored", addr: `scored:${w.ids.judgement}`, of: [w.ids.judgement, w.ids.null], body: { forWhom: w.judgement.forWhom, split: "REUSED", stamp, real, controls: ctl, transfer: tr, transferControl: trc }, basis: { via: "penelope", forWhom: w.judgement.forWhom, split: "REUSED", stamp } });
  const pc = (a, b) => (b ? `${a}/${b} (${Math.round((100 * a) / b)}%)` : "none"), s = (r) => `${r.kinds} kinds ${r.sizes.join("+")}, in a kind ${pc(r.inKind, r.of)}, purity ${Math.round(100 * r.purity)}%, rename ${pc(...r.renameN)}, collision ${pc(...r.collisionN)}, pairs together ${Math.round(100 * r.together)}% of ${r.pairs}`;
  console.log(`\n== for-whom ${who} "${f.errand}"  [REUSED, stamp ${stamp.slice(0, 12)}]\n real: ${s(real)}\n transfer: right ${tr.right}, wrong ${tr.wrong}, undecided ${tr.undecided} of ${tr.n}; commonest-role guess ${tr.guess}`);
  ctl.forEach((c, i) => console.log(` control ${i + 1}: ${s(c)}`)); console.log(` transfer on a dealt control: right ${trc.right}, wrong ${trc.wrong}, undecided ${trc.undecided}`);
}
fs.writeFileSync(path.join(here, "terrain-prentice-results.json"), JSON.stringify(out, null, 1));
