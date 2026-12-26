// beings-eval.mjs <corefud-data-dir> — WHO IS WHO, joined safest first, and what each change adds. Two numbers:
//   trace   over every third-person anaphor the gold marks: following the held joins back, it reaches a noun of the right being; or, where the gold has
//           earlier mentions but never a noun, a first mention of that being; or, where nothing earlier is that being, it is held new
//   CoNLL   the linking score of all the held joins against the gold (unofficial stand-in scorer)
// Arms: before; +passes (kāraka roles, framing-verb clues, "I"/"you" judged, noun joins); +frames (the same, with Penelope's held floors: speaker and listener lasting
// and nesting); +minds (and what has reached each party: said, heard, taken part). Earlier arms, cumulative:
//   before     third-person anaphors judged with the parser's relations; a noun joins only a noun of its lemma; first and second person are one each
//   +kāraka    the roles are the kāraka reader's labels instead
//   +speaker   clues from the framing verbs' kartṛ and sampradāna; first and second person are judged like any anaphor, before the third
//   +nouns     a noun no earlier one of its lemma stands before is judged too, first of all passes
//   all, ud    the last arm again with the parser's relations for roles: what the kāraka labels are worth in the whole
// "oracle" joins every judged mention to its nearest right one.
// env: as study.mjs; OUT_DIR. The three steps study.mjs names stand on the log: the hub's study.mjs starts them.
import fs from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
import { habit } from "../../organs/who/coref-habit.mjs";
import { sysLines } from "./sys-conllu.mjs";
const [DIR] = process.argv.slice(2);
import { depositShares } from "../../organs/identity-beliefs.mjs"; import { holdBeings } from "../../organs/beings-held.mjs"; import { depositFloors, depositMinds } from "../../organs/floors.mjs";
import { study, measured, newest, dir, P, need, WHO } from "./study.mjs";
const S = study(DIR), { offered: offersOf } = S;
const H = habit(), train = S.trainLayers(), reach = H.reachOf(train);
const learned = new Map();
const model = (who, roles, speech, floors, minds) => { const k = `${who} ${roles} ${speech}${floors ? " frames" : ""}${minds ? " minds" : ""}`; return learned.get(k) ?? learned.set(k, H.learn({ train, reach, offered: offersOf, newChoice: true, beings: true, who, roles, speech, floors, minds })).get(k); };
const opens = H.opensOf(train);
const SPECS = {
  "before": { roles: "ud", speech: false, who: ["third"] },
  "+passes": { roles: "karaka", speech: true, who: ["third", "speech", "noun"] },
  "+frames": { roles: "karaka", speech: true, who: ["third", "speech", "noun"], floors: opens },
  "+minds": { roles: "karaka", speech: true, who: ["third", "speech", "noun"], floors: opens, minds: true },
};
const RANK = { noun: 0, speech: 1, third: 2 };
const { docs, source } = S.logged("dev"), h = P.open("reading", { dir, writer: "penelope" }), have = newest(h, "belief_share");
const ARMS = ["oracle", ...Object.keys(SPECS)];
const T = Object.fromEntries(ARMS.map((k) => [k, { trace: [0, 0], named: [0, 0], unnamed: [0, 0], fresh: [0, 0], speech: [0, 0], nounJoins: [0, 0] }]));
const heldFloors = [];
const lines = Object.fromEntries(ARMS.map((k) => [k, []])); const wrote = { offers: 0, shares: 0, unchanged: 0 };
for (const [index, { doc, L, ent, gdoc }] of docs.entries()) {
  const links = S.linksIn(L, reach);
  const offered = Object.fromEntries(["third", "speech", "noun"].map((w) => [w, offersOf(L, { reach, who: w })]));
  const whoOf = new Map(Object.entries(offered).flatMap(([w, list]) => list.map((o) => [o.from, w])));
  const run = (spec) => {
    const ms = H.describe(L, { roles: spec.roles, floors: spec.floors ?? null }), offers = new Map(spec.who.flatMap((w) => offered[w].filter((o) => o.candidates.length).map((o) => [o.from, o.candidates.map((c) => c.to)])));
    const given = new Map(links.filter((l) => (l.type === "same-lemma" || (l.type === "person" && !spec.who.includes("speech"))) && !offers.has(l.from)).map((l) => [l.from, l.to]));
    const models = Object.fromEntries(spec.who.map((w) => [w, model(w, spec.roles, spec.speech && w !== "noun", w !== "noun" ? spec.floors ?? null : null, w !== "noun" && !!spec.minds)]));
    return { ms, offers, ...holdBeings({ order: ms, offers, given, score: (a, c, beingOf) => models[whoOf.get(a.entry)](a, c, beingOf), rank: (a) => RANK[whoOf.get(a.entry)] }) };
  };
  const arms = {};
  for (const [name, spec] of Object.entries(SPECS)) arms[name] = run(spec);
  const ms = arms["+minds"].ms, by = new Map(ms.map((m) => [m.entry, m])), at = new Map(ms.map((m, i) => [m.entry, i]));
  const earlierOf = (from) => { const e = ent.get(from); return e ? ms.slice(0, at.get(from)).filter((m) => ent.get(m.entry) === e) : []; };
  { const pointer = new Map(links.filter((l) => l.type === "same-lemma" && ent.get(l.from) === ent.get(l.to)).map((l) => [l.from, l.to]));
    for (const w of ["noun", "speech", "third"]) for (const o of offered[w]) { const r = earlierOf(o.from).at(-1); if (r) pointer.set(o.from, r.entry); else pointer.delete(o.from); }
    arms.oracle = { revised: { pointer } }; }
  for (const name of ARMS) {
    const pointer = arms[name].revised.pointer, t = T[name];
    for (const { from } of offered.third) {
      const e = ent.get(from); if (!e) continue;
      const earlier = earlierOf(from), type = !earlier.length ? "fresh" : earlier.some((m) => m.named) ? "named" : "unnamed", to = pointer.get(from) ?? null; let ok;
      if (type === "fresh") ok = to === null;
      else if (to === null) ok = false;
      else { let x = to; const seen = new Set(); while (!by.get(x).named && pointer.get(x) && !seen.has(x)) { seen.add(x); x = pointer.get(x); } ok = ent.get(x) === e && (type === "named" ? by.get(x).named : !by.get(x).named); }
      t.trace[1]++; t[type][1]++; if (ok) { t.trace[0]++; t[type][0]++; }
    }
    for (const { from } of offered.speech) { const e = ent.get(from); if (!e) continue; const to = pointer.get(from) ?? null; t.speech[1]++; if (to ? ent.get(to) === e : !earlierOf(from).length) t.speech[0]++; }
    for (const { from } of offered.noun) { const to = pointer.get(from); if (!to || !ent.get(from)) continue; t.nounJoins[1]++; if (ent.get(to) === ent.get(from)) t.nounJoins[0]++; }
    lines[name].push(...sysLines(gdoc, index, L, [...pointer]));
  }
  // on the log: janus's offers, by his own step, then Penelope's two readings of them
  const all = Object.values(offered).flat().filter((o) => o.candidates.length);
  wrote.offers += S.written(doc, reach).added;
  const rest = new Map(); for (const e of P.entries(h)) if (e.kind === "janus.possibilities" && e.body.doc === doc) rest.set(e.addr.slice("possible:".length), e.id);
  const shape = (s) => new Map([...s].map(([k, v]) => [k, v.map((c) => ({ to: c.to, p: c.p, difference: null }))]));
  const dep = depositShares({ P, dir, doc }, [["passes_first", shape(arms["+minds"].first.shares)], ["passes_revised", shape(arms["+minds"].revised.shares)]], rest, have); wrote.shares += dep.added; wrote.unchanged += dep.unchanged; wrote.floors = (wrote.floors ?? 0) + depositFloors({ P, dir, doc }, ms.floors).added;
  heldFloors.push(...ms.floors.map((f) => f.depth));
  wrote.minds = (wrote.minds ?? 0) + depositMinds({ P, dir, doc }, { mentions: ms, pointer: arms["+minds"].revised.pointer }).added;
}
const OUT = process.env.OUT_DIR ?? path.join(tmpdir(), "beings-eval"); fs.mkdirSync(OUT, { recursive: true });
const pct = ([a, b]) => (b ? `${(100 * a / b).toFixed(1)}% (${a}/${b})` : "-");
console.log(`${source}: reach ${reach}; trained on ${[...learned].map(([k, m]) => `${k}: ${m.trained}`).join("; ")}`);
for (const k of ARMS) { const t = T[k]; t.conll = S.conll("dev", lines[k], path.join(OUT, `${source}.${k.replaceAll(" ", "_")}.conllu`));
  console.log(`${k.padEnd(9)} CoNLL ${t.conll.toFixed(2)} | trace ${pct(t.trace)} | to noun ${pct(t.named)} | never named ${pct(t.unnamed)} | new ${pct(t.fresh)} | I/you right ${pct(t.speech)} | new noun joins right ${pct(t.nounJoins)}`); }
console.log(`frames held ${heldFloors.length}, nested ${heldFloors.filter((d) => d > 1).length}; opening verbs learned ${opens.verbs.size}: ${[...opens.verbs].slice(0, 12).join(" ")}`);
console.log(`log ${JSON.stringify(wrote)}`);
measured(`measure:passes:${source}`, { layer: "coreference", arm: "speaker-frames-minds", split: "dev", exploratory: true, reach, results: T });
process.exit(0);
