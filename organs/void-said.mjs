#!/usr/bin/env node
// penelope/organs/void-said.mjs — HER CALL ON WHAT WAS GATHERED TOWARDS A VOID, AND WHAT SHE SAYS. janus declared what is open (`janus.void`) and which told doings meet each
// (`janus.void_met`); she says those that make a difference downstream: a doing is said only if it adds something not yet said (a doing with a referent in a kāraka, or what
// fills an asked place). One that adds nothing is left out and listed. Her saying is quotation with its place, in the order the voids opened; she writes no sentence of her own
// here and no connecting word. What was asked and nobody told stays in `open`, by the words of the asking and the kāraka. However much she says comes from what was open.
//   penelope.void_said (REC·Pattern)  { doc, parts: [{ text, work, sentence, round, fills: [{ want, word }] }], left_out, open: [{ want, of, asked_in }], unsupported: 0, gaps }
//   node organs/void-said.mjs <logdir>     env: PHAROS_LIB
import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
export const WRITER = "penelope", KIND = "penelope.void_said", CELL = "REC·Pattern";
export const GAPS = Object.freeze(["said_as_quotation_only", "joining_words_and_order_within_a_round_not_learned"]);

/** sayOf({ voids: [{ id, ...body }], meets: [body], links: Map(addr → body), textOf(work, sentence), wordAt(place) }) → one saying for each asking work */
export function sayOf({ voids, meets, links, textOf, wordAt, gaps = [] }) {
  return [...new Set(voids.map((v) => v.doc))].map((doc) => {
    const mine = new Map(voids.filter((v) => v.doc === doc).map((v) => [v.id, v])), got = meets.filter((m) => mine.has(m.void)).sort((a, b) => a.round - b.round || (a.doc < b.doc ? -1 : a.doc > b.doc ? 1 : a.sentence - b.sentence));
    const parts = new Map(), said = new Set(), left = [];
    for (const m of got) {
      const v = mine.get(m.void), l = links.get(m.link), at = `${m.doc}#${m.sentence}`;
      const adds = l.slots.map((s) => `${l.doing.alias_key}|${s.karaka}|${s.referent}`).concat(m.filler ? `${v.doing}|${v.want}|${m.filler.referent ?? wordAt(m.filler.place)}` : []).filter((x) => !said.has(x));
      if (!adds.length) { left.push({ work: m.doc, sentence: m.sentence }); continue; }
      for (const x of adds) said.add(x);
      const p = parts.get(at) ?? parts.set(at, { text: textOf(m.doc, m.sentence), work: m.doc, sentence: m.sentence, round: m.round, fills: [], for: [] }).get(at);
      let a = v; while (a.from && mine.has(a.from)) a = mine.get(a.from); const q = textOf(a.doc, a.sentence); if (!p.for.includes(q)) p.for.push(q);
      if (m.filler && v.asked) p.fills.push({ want: v.want, word: wordAt(m.filler.place) });
    }
    const met = new Set(got.map((m) => m.void));
    const open = [...mine.values()].filter((v) => v.asked && !met.has(v.id)).map((v) => ({ want: v.want, of: wordAt(v.at), asked_in: textOf(v.doc, v.sentence) }));
    return { doc, parts: [...parts.values()], left_out: left.filter((x) => !parts.has(`${x.work}#${x.sentence}`)), open, unsupported: 0, gaps: [...GAPS, ...gaps] };
  });
}

export function sayVoidSaid({ P, dir }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), live = all.filter((e) => !gone.has(e.id));
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const newest = new Map(), rec = new Map(); for (const e of live) { if (e.kind === "janus.link" && e.by === "janus" && !(newest.get(e.addr)?.at > e.at)) newest.set(e.addr, e); if (e.kind === "observation" && e.by === "khora") rec.set(e.body.doc, e.body.records); }
  const voidsIn = live.filter((e) => e.kind === "janus.void" && e.by === "janus"), metIn = live.filter((e) => e.kind === "janus.void_met" && e.by === "janus");
  const textOf = (d, s) => rec.get(d)?.[s]?.surface?.text ?? null;
  const wordAt = (place) => { const [, d, s, t] = /^sha256:(.+)#s(\d+)t([^:]+)/.exec(place) ?? [], r = rec.get(d)?.[s], key = r?.surface?.keyOfId?.[t]; return r?.surface?.lines?.map((l) => l.split("\t")).find((c) => c[0] === t)?.[1] ?? r?.meaning?.nodes?.find((n) => n.key === key)?.lemma ?? null; }; // regex-ok: a log address
  const out = sayOf({ voids: voidsIn.map((e) => ({ id: e.addr.slice(5), ...e.body })), meets: metIn.map((e) => e.body), links: new Map([...newest].map(([a, e]) => [a, e.body])), textOf, wordAt, gaps: live.filter((e) => e.kind === "janus.void_run").flatMap((e) => e.body.gaps).filter((g, i, a) => a.indexOf(g) === i) });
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
