// share-eval.mjs <corefud-data-dir> <split> — LOW IS POSSIBILITY, HIGH IS PROBABILITY. janus keeps every being present at each anaphor (khora's layer,
// read off the log) and deposits them; Penelope gives each its share and deposits that; a later reading supersedes an earlier one. Checked against a
// CorefUD gold, over the anaphors the gold marks: is the right being among the possibilities; is the likeliest one right; are the shares honest
// (does a pair given a higher share turn out right more often)? A candidate the gold does not mark counts as wrong. "none" is right when no candidate is.
// env: as study.mjs. The three steps study.mjs names stand on the log: the hub's study.mjs starts them.
import fs from "node:fs"; import { createHash } from "node:crypto"; import { weighPossibilities, depositShares } from "../../organs/identity-beliefs.mjs"; import { study, measured, newest, dir, P } from "./study.mjs";
const [DIR, split] = process.argv.slice(2), S = study(DIR), { docs: layers, file, source } = S.logged(split), h = P.open("reading", { dir, writer: "penelope" }), have = newest(h, "belief_share");
const ARMS = ["janus.recency", "penelope.weighed", "penelope.fed_back", "penelope.piled"];
const A = Object.fromEntries(ARMS.map((k) => [k, { right: 0, mass: 0, bins: [[0, 0], [0, 0], [0, 0], [0, 0]], none: { said: 0, saidRight: 0, named: 0, namedRight: 0, janusSame: 0 } }]));
let anaphors = 0, covered = 0, sizes = 0, changed = 0, changedBefore = 0, changedAfter = 0; const wrote = { possibilities: 0, shares: 0, unchanged: 0 };
for (const { doc, L, ent } of layers) {
  const { possible, wrote: jp } = S.linked({ doc }, { possible: true, write: "possible" }); wrote.possibilities += jp.added;
  const rest = new Map(); for (const e of P.entries(h)) if (e.kind === "janus.possibilities" && e.body.doc === doc) rest.set(e.body.candidates && e.addr.slice("possible:".length), e.id);
  const weighed = weighPossibilities(L, possible), fed = weighPossibilities(L, possible, { feedback: true }), piled = weighPossibilities(L, possible, { feedback: true, piled: true });
  // her two readings, in order: at the offer, then after the whole document has borne on it. The second supersedes the first.
  const dep = depositShares({ P, dir, doc }, [["at_offer", fed], ["piled", piled]], rest, have); wrote.shares += dep.added; wrote.unchanged += dep.unchanged;
  for (const x of possible) {
    const me = ent.get(x.from); if (!me || !x.candidates.length) continue; anaphors++; sizes += x.candidates.length;
    const present = x.candidates.some((c) => ent.get(c.to) === me), right = (to) => (to === "none" ? !present : ent.get(to) === me); if (present) covered++;
    const total = x.candidates.reduce((s, c) => s + (c.agrees ? c.activation : 0), 0);
    const recency = x.candidates.map((c) => ({ to: c.to, p: c.agrees && total ? c.activation / total : 0 })).sort((p, q) => q.p - p.p);
    const arms = { "janus.recency": recency, "penelope.weighed": weighed.get(x.from), "penelope.fed_back": fed.get(x.from), "penelope.piled": piled.get(x.from) };
    for (const [k, list] of Object.entries(arms)) { if (k !== "janus.recency") { const top = list?.[0]; if (top) { const N = A[k].none, ok = right(top.to) ? 1 : 0; if (top.to === "none") { N.said++; N.saidRight += ok; } else { N.named++; N.namedRight += ok; N.janusSame += recency[0]?.p && right(recency[0].to) ? 1 : 0; } } }
      const top = list?.[0]; if (!top || !top.p) continue; const ok = right(top.to) ? 1 : 0; A[k].right += ok; A[k].mass += list.filter((c) => right(c.to)).reduce((s, c) => s + c.p, 0); const b = A[k].bins[Math.min(3, Math.floor(top.p * 4))]; b[0] += ok; b[1]++; }
    const before = weighed.get(x.from)?.[0], aft = fed.get(x.from)?.[0]; if (before?.p && aft?.p && before.to !== aft.to) { changed++; if (right(before.to)) changedBefore++; if (right(aft.to)) changedAfter++; }
  }
}
measured(`measure:share:${source}`, { layer: "beliefs", arm: "possibility-probability-none-default", split, exploratory: true, gold: createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 16), anaphors, covered, arms: A, feedback: { changed, rightBefore: changedBefore, rightAfter: changedAfter } });
const pct = (a, b) => (b ? `${(100 * a / b).toFixed(1)}% (${a}/${b})` : "-");
console.log(`anaphors the gold marks ${anaphors}; right one among the possibilities ${pct(covered, anaphors)}; possibilities each ${(sizes / anaphors).toFixed(1)}`);
for (const k of ARMS) console.log(`${k.padEnd(20)} likeliest is right ${pct(A[k].right, anaphors)}  mean share on the right one ${(100 * A[k].mass / anaphors).toFixed(1)}%  | when its share is 0-25 / 25-50 / 50-75 / 75-100: ${A[k].bins.map(([r, n]) => pct(r, n)).join("  ")}`);
for (const k of ARMS.slice(1)) { const N = A[k].none; console.log(`${k.padEnd(20)} said none ${N.said}, right to ${pct(N.saidRight, N.said)} | named someone ${N.named}, right ${pct(N.namedRight, N.named)}; janus recency on those same ones ${pct(N.janusSame, N.named)}`); }
console.log(`feedback changed the likeliest in ${changed}: right before ${changedBefore}, right after ${changedAfter}`);
console.log(`${source}: log ${JSON.stringify(wrote)}`);
process.exit(0);
