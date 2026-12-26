// belief-eval.mjs <corefud-data-dir> <split> — Penelope weighs janus's proposed joins, read OFF THE LOG (khora's layer and janus's links, as
// deposited by link-eval.mjs), deposits her beliefs there, and each state is checked PAIR BY PAIR against a CorefUD gold (sameness never chains).
// Right = both mentions' heads carry one gold entity. A mention the gold does not mark counts as wrong (a lower bound); the share among pairs with
// both marked is given beside it. Controls: shuffled (janus's targets permuted inside the document) and no-guard (both dark-room guards removed).
// env: as study.mjs. The three steps study.mjs names stand on the log: the hub's study.mjs starts them.
import fs from "node:fs"; import { createHash } from "node:crypto";
const [DIR, split] = process.argv.slice(2);
import { weighLinks, depositBeliefs, mentionsOf } from "../../organs/identity-beliefs.mjs"; import { study, measured, newest as newestOf, dir, P } from "./study.mjs";
const S = study(DIR), { docs, file, source } = S.logged(split), gold = fs.readFileSync(file);
const h = P.open("reading", { dir, writer: "penelope" }), have = newestOf(h, "belief_state", (e) => e.by === "penelope");
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const tally = {}, add = (k, ok, both) => { const t = (tally[k] ??= { n: 0, right: 0, both: 0 }); t.n++; if (ok) t.right++; if (both) t.both++; };
const wrote = { proposed: 0, tested: 0, landed: 0, unchanged: 0 }; let missing = 0;
const at = new Map(P.entries(h).map((e, i) => [e.id, i])); // the controls draw from the mentions in the order they were written
for (const { doc, L, ent } of docs) {
  if (!L.links.length) { missing++; continue; }
  L.links.sort((a, b) => (a.from + a.to < b.from + b.to ? -1 : 1)); L.mentions.sort((a, b) => (at.get(a.entry) ?? 0) - (at.get(b.entry) ?? 0));
  const judge = (k, l) => { const a = ent.get(l.from), b = ent.get(l.to); add(k, !!a && a === b, !!a && !!b); };
  const first = weighLinks(L, L.links), mine = weighLinks(L, L.links, { accumulate: true });
  for (const [k, b] of first.beliefs) judge(`first.${b.state}`, b.link);
  for (const [k, b] of mine.beliefs) {
    const path_ = b.history.map((x) => x.to), was = first.beliefs.get(k).state;
    if (b.state === "held" && was !== "held") judge("piled.newly_held", b.link);
    if (b.state !== "held" && was === "held") judge("piled.held_at_first_only", b.link);
    if (path_.some((x, i) => x === "waiting" && path_[i - 1] === "held")) { judge("penelope.ever_reopened", b.link); judge(`reopened.ends_${b.state}`, b.link); }
  }
  // control: what each mention does is permuted inside the document, for the piling up only
  const ids = L.mentions.map((m) => m.entry), preds = new Map(mentionsOf(L).map((m) => [m.entry, m.predicate])), pool = ids.map((id) => preds.get(id));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const swap = new Map(ids.map((id, i) => [id, pool[i]]));
  for (const [k, b] of weighLinks(L, L.links, { accumulate: true, predicateOf: (m) => swap.get(m.entry) }).beliefs) { judge(`scrambled.${b.state}`, b.link); if (b.state === "held" && first.beliefs.get(k).state !== "held") judge("scrambled.newly_held", b.link); }
  for (const [, b] of mine.beliefs) { judge("janus.proposed", b.link); judge(`penelope.${b.state}`, b.link); judge(`type.${b.link.type}.${b.state}`, b.link); if (b.history.some((x) => x.to === "waiting" && x.from === "held")) void 0; }
  const targets = L.links.map((l) => l.to); for (let i = targets.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [targets[i], targets[j]] = [targets[j], targets[i]]; }
  const mixed = L.links.map((l, i) => ({ ...l, to: targets[i] })).filter((l) => l.from !== l.to);
  for (const [, b] of weighLinks(L, mixed, { accumulate: true }).beliefs) { judge("shuffled.proposed", b.link); judge(`shuffled.${b.state}`, b.link); }
  for (const [, b] of weighLinks(L, L.links, { selfSupport: true, accumulate: true }).beliefs) judge(`noguard.${b.state}`, b.link);
  const n = depositBeliefs({ P, dir, doc }, mine.beliefs, L.linkEntry, have); for (const k in wrote) wrote[k] += n[k];
}
measured(`measure:belief:${source}`, { layer: "beliefs", arm: "pairs.accumulated", split, exploratory: true, gold: createHash("sha256").update(gold).digest("hex").slice(0, 16), counts: tally });
const line = (k) => { const t = tally[k]; if (!t) return `${k.padEnd(34)} none`; return `${k.padEnd(34)} ${String(t.n).padStart(5)} pairs  right ${(100 * t.right / t.n).toFixed(1)}% (${t.right})  of both-marked ${t.both ? (100 * t.right / t.both).toFixed(1) : "-"}%`; };
for (const k of ["janus.proposed", "first.held", "penelope.held", "piled.newly_held", "piled.held_at_first_only", "scrambled.held", "scrambled.newly_held", "penelope.waiting", "penelope.refused", "penelope.ever_reopened", "reopened.ends_held", "reopened.ends_waiting", "shuffled.proposed", "shuffled.held", "noguard.held"]) console.log(line(k));
for (const k of Object.keys(tally).filter((x) => x.startsWith("type.") && x.endsWith(".held")).sort()) console.log(line(k), "| proposed", (() => { const p = k.split(".")[1]; let n = 0, r = 0; for (const [q, t] of Object.entries(tally)) if (q.startsWith(`type.${p}.`)) { n += t.n; r += t.right; } return `${(100 * r / n).toFixed(1)}% (${r}/${n})`; })());
console.log(`${source}: docs ${docs.length} (without links ${missing}); log: ${JSON.stringify(wrote)}`);
process.exit(0);
