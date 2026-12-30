#!/usr/bin/env node
// penelope/organs/void-said.mjs — HER CALL ON WHAT WAS GATHERED TOWARDS A VOID, AND WHAT SHE SAYS. janus declared what is open (`janus.void`) and which told doings meet each
// (`janus.void_met`); she says those that make a difference downstream: a doing is said only if it adds something not yet said (a doing with a referent in a kāraka, or what
// fills an asked place). One that adds nothing is left out and listed. Her saying is quotation with its place, in the order the voids opened; she writes no sentence of her own
// here and no connecting word. What was asked and nobody told stays in `open`, by the words of the asking and the kāraka. However much she says comes from what was open.
//   penelope.void_said (REC·Pattern)  { doc, parts: [{ text, work, sentence, round, fills: [{ want, word }] }], left_out, open: [{ want, of, asked_in }], unsupported: 0, gaps }
//   node organs/void-said.mjs <logdir>     env: PHAROS_LIB
import { existsSync, realpathSync } from "node:fs"; import { makeExpecting } from "./meets.mjs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
export const WRITER = "penelope", KIND = "penelope.void_said", CELL = "REC·Pattern";
export const GAPS = Object.freeze(["said_as_quotation_only", "joining_words_not_learned", "order_by_expectation_not_measured"]);

// THE ORDER WITHIN A ROUND IS WHAT SHE HAS LEARNED TO EXPECT (meets.mjs): every run of doings she has met, a run for each giver, is a hearing; of the parts left, the one she most expects
// after what is already said comes next; where she expects them alike, the order of the text. No outline. Rounds stay: what answers comes before what it opened.
function ordered(parts, told) {
  if (parts.length < 2) return parts; const history = typeof told === "function" ? told() : told; // one thing to say has one order: what she met before is not gone through for it
  const marks = new Map(); for (const x of [...history.flat(), ...parts.map((p) => p.doing)]) if (!marks.has(x)) marks.set(x, marks.size);
  if (!history.length || marks.size < 2) return parts;
  const E = makeExpecting(), medium = { medium: "doing", possible: marks.size }; for (const run of history) { const h = E.hearing(medium); for (const x of run) h.meet(marks.get(x), { quiet: true }); }
  const now = E.hearing(medium), out = [], left = [...parts];
  while (left.length) { const round = Math.min(...left.map((p) => p.round)), can = left.filter((p) => p.round === round), chance = now.chances(can.map((p) => marks.get(p.doing))); const next = can[chance.indexOf(Math.max(...chance))];
    out.push(next); left.splice(left.indexOf(next), 1); now.meet(marks.get(next.doing), { quiet: true }); }
  return out;
}

/** sayOf({ voids: [{ id, ...body }], meets: [body], links: Map(addr → body), textOf(work, sentence), wordAt(place) }) → one saying for each asking work */
export function sayOf({ voids, meets, links, textOf, wordAt, gaps = [], history = [] }) {
  return [...new Set(voids.map((v) => v.doc))].map((doc) => {
    const mine = new Map(voids.filter((v) => v.doc === doc).map((v) => [v.id, v])), got = meets.filter((m) => mine.has(m.void)).sort((a, b) => a.round - b.round || (a.doc < b.doc ? -1 : a.doc > b.doc ? 1 : a.sentence - b.sentence));
    const parts = new Map(), said = new Set(), left = [];
    for (const m of got) {
      const v = mine.get(m.void), l = links.get(m.link), at = `${m.doc}#${m.sentence}`;
      const adds = l.slots.map((s) => `${l.doing.alias_key}|${s.karaka}|${s.referent}`).concat(m.filler ? `${v.doing}|${v.want}|${m.filler.referent ?? wordAt(m.filler.place)}` : []).filter((x) => !said.has(x));
      if (!adds.length) { left.push({ work: m.doc, sentence: m.sentence }); continue; }
      for (const x of adds) said.add(x);
      const p = parts.get(at) ?? parts.set(at, { text: textOf(m.doc, m.sentence), work: m.doc, sentence: m.sentence, round: m.round, fills: [], for: [], of: [], doing: l.doing.alias_key }).get(at);
      for (const r of v.refs ?? []) { const s = l.slots.find((x) => x.referent === r), w = s?.mention && wordAt(s.mention); if (w && !p.of.includes(w)) p.of.push(w); }
      let a = v; while (a.from && mine.has(a.from)) a = mine.get(a.from); const q = textOf(a.doc, a.sentence); if (!p.for.includes(q)) p.for.push(q);
      if (m.filler && v.asked) p.fills.push({ want: v.want, word: wordAt(m.filler.place) });
    }
    const met = new Set(got.map((m) => m.void));
    const open = [...mine.values()].filter((v) => v.asked && !met.has(v.id)).map((v) => ({ want: v.want, of: wordAt(v.at), asked_in: textOf(v.doc, v.sentence) }));
    return { doc, parts: ordered([...parts.values()], history).map(({ doing, ...p }) => p), left_out: left.filter((x) => !parts.has(`${x.work}#${x.sentence}`)), open, unsupported: 0, gaps: [...GAPS, ...gaps] };
  });
}

export function sayVoidSaid({ P, dir, only = null }) {   // only: the asking works to speak of (the new saying's)
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), live = all.filter((e) => !gone.has(e.id));
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const newest = new Map(), rec = new Map(), spoken = (v) => !only || only.has(v.body.doc); for (const e of live) { if (e.kind === "janus.link" && e.by === "janus" && !(newest.get(e.addr)?.at > e.at)) newest.set(e.addr, e); if (e.kind === "observation" && e.by === "khora") rec.set(e.body.doc, e.body.records); }
  const history = () => { const runs = new Map(), at = new Map(); for (const l of newest.values()) { const k = `${l.body.doc}#${l.body.sentence}`; (at.get(k) ?? at.set(k, []).get(k)).push(l.body.doing.alias_key); }
    for (const e of live) if (e.kind === "observation" && e.by === "khora") (e.body.records ?? []).forEach((_, i) => { const d = at.get(`${e.body.doc}#${i}`); if (d) (runs.get(e.body.source) ?? runs.set(e.body.source, []).get(e.body.source)).push(...d); }); return [...runs.values()]; };
  const voidsIn = live.filter((e) => e.kind === "janus.void" && e.by === "janus" && spoken(e)), theirs = new Set(voidsIn.map((e) => e.addr.slice(5))), metIn = live.filter((e) => e.kind === "janus.void_met" && e.by === "janus" && theirs.has(e.body.void));
  const textOf = (d, s) => rec.get(d)?.[s]?.surface?.text ?? null;
  const wordAt = (place) => { const [, d, s, t] = /^sha256:(.+)#s(\d+)t([^:]+)/.exec(place) ?? [], r = rec.get(d)?.[s], key = r?.surface?.keyOfId?.[t]; return r?.surface?.lines?.map((l) => l.split("\t")).find((c) => c[0] === t)?.[1] ?? r?.meaning?.nodes?.find((n) => n.key === key)?.lemma ?? null; }; // regex-ok: a log address
  const out = sayOf({ voids: voidsIn.map((e) => ({ id: e.addr.slice(5), ...e.body })), meets: metIn.map((e) => e.body), links: new Map([...newest].map(([a, e]) => [a, e.body])), textOf, wordAt, history, gaps: live.filter((e) => e.kind === "janus.void_run").flatMap((e) => e.body.gaps).filter((g, i, a) => a.indexOf(g) === i) });
  const stood = new Map(live.filter((e) => e.kind === KIND).map((e) => [e.addr, e]));
  for (const s of out) { const addr = `void_said:${s.doc}`, prior = stood.get(addr); if (prior && P.canonical(prior.body) === P.canonical(s)) continue; P.weave(h, { cell: CELL, kind: KIND, addr, body: s, of: [...voidsIn, ...metIn].filter((e) => e.body.doc === s.doc || voidsIn.some((v) => v.body.doc === s.doc && e.body.void === v.addr.slice(5))).map((e) => e.id).concat(prior ? [prior.id] : []) }); }
  return out;
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir] = process.argv.slice(2), lib = process.env.PHAROS_LIB, refuse = (why) => { console.error(`refused: ${why}`); process.exit(2); };
  if (!dir) refuse("usage: node organs/void-said.mjs <logdir>"); if (!lib) refuse("set PHAROS_LIB to the log library's module");
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href);
  for (const s of sayVoidSaid({ P, dir: path.resolve(dir) })) console.log(JSON.stringify(s, null, 1));
}
