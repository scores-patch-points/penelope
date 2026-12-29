#!/usr/bin/env node
// referents-held.mjs: ONE THING UNDER SEVERAL NAMES, OR SEVERAL UNDER ONE. She proposes that every word a word of the original was rendered by names one thing, and then tries to deny it.
// Read from the log: one janus.renderings_swap and the panini.word_places it rests on. Written: one penelope.referents_held (EVA·Pattern). No spelling is compared; names are ids to her.
//   DENIED   two renderings the two hands hardly ever swap, though each is common enough that they would by chance: fewer than half as often as chance has it, and P < DENY. ("son" and "old" for one Hebrew word.)
//   JOINED   two renderings swapped at the same place in at least two texts, at least half as often as chance has it, and not denied. (Without the second, a few slips joined "old" to "child".) Two groups are never joined across a denial, and the same is asked of them as wholes, or a third name that slipped with both would join them.
//   neither  too seldom met to say: they stay apart and nothing is claimed (`undecided` counts them).
//   A REFERENT IS HELD where both hands stood at the same place and each used one of its names, in at least two texts. Else it waits, and is not written.
//   ITS ID IS THE PLACE IT WAS FIRST MET ("ref:<hash of passage and word of the original>"), so it walks down to a phenomenon (one no hand has placed on the very word waits: two things in one passage would share an id), and does not change when a name is added, dropped or spelled otherwise. First is by the order things came to the log, so a text read later, though it stands earlier in the book, changes no id.
//   body { swap, referents: <blob [{ id, at: [passage, original word's place], names: { name: places }, original, places }]>, denials: <blob [[original, name, name, times swapped, times by chance]]>, held, waiting, joined, denied, undecided }
//   NOT DONE: two words of the original that name one thing (only one hand wrote the original); a referent with no word.
//   node organs/referents-held.mjs <logdir>       env PHAROS_LIB
import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url"; import { createHash } from "node:crypto";
export const WRITER = "penelope", KIND = "penelope.referents_held", CELL = "EVA·Pattern", DENY = 0.001; const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
// chance of seeing so few where `mean` were to be looked for
const soFew = (n, mean) => { let t = Math.exp(-mean), s = t; for (let i = 1; i <= n; i++) { t *= mean / i; s += t; } return s; };

/** groupNames(swaps, first) -> per word of the original, its groups of names. swaps: [[original, a, b, { text: times }]]; first(original, name) -> a place to order by, so that no spelling does */
export function groupNames(swaps, first) {
  const by = new Map(), out = new Map(), denials = [], n = { joined: 0, denied: 0, undecided: 0 }; for (const s of swaps) { if (!by.has(s[0])) by.set(s[0], []); by.get(s[0]).push(s); }
  for (const [o, S] of by) {
    const A = new Map(), B = new Map(), pair = new Map(); let N = 0; const add = (m, k, v) => m.set(k, (m.get(k) ?? 0) + v), names = [...new Set(S.flatMap((s) => [s[1], s[2]]))].sort((x, y) => cmp(first(o, x), first(o, y))), ix = new Map(names.map((x, i) => [x, i]));
    for (const [, a, b, t] of S) { const c = Object.values(t).reduce((x, y) => x + y, 0), i = ix.get(a), j = ix.get(b); N += c; add(A, i, c); add(B, j, c); const k = i < j ? `${i} ${j}` : `${j} ${i}`; if (!pair.has(k)) pair.set(k, { n: 0, texts: new Set() }); const p = pair.get(k); p.n += c; for (const x of Object.keys(t)) p.texts.add(x); }
    const mean = (i, j) => ((A.get(i) ?? 0) * (B.get(j) ?? 0) + (A.get(j) ?? 0) * (B.get(i) ?? 0)) / N, met = (i, j) => pair.get(i < j ? `${i} ${j}` : `${j} ${i}`)?.n ?? 0, no = new Set(), yes = []; for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const p = pair.get(`${i} ${j}`), got = p?.n ?? 0, m = mean(i, j); if (got < m / 2 && soFew(got, m) < DENY) { no.add(`${i} ${j}`); n.denied++; denials.push([o, names[i], names[j], got, +m.toFixed(1)]); } else if (p?.texts.size >= 2 && got >= m / 2) yes.push([i, j, got]); else n.undecided++; }
    const group = names.map((_, i) => i), members = (g) => group.flatMap((x, i) => (x === g ? [i] : [])); yes.sort((x, y) => y[2] - x[2] || x[0] - y[0] || x[1] - y[1]);
    for (const [i, j] of yes) { const g = group[i], h = group[j]; if (g === h) { n.joined++; continue; } const G = members(g), H = members(h); if (G.some((x) => H.some((y) => no.has(x < y ? `${x} ${y}` : `${y} ${x}`)))) { n.undecided++; continue; } let got = 0, m = 0; for (const x of G) for (const y of H) { got += met(x, y); m += mean(x, y); } if (got < m / 2) { n.undecided++; continue; } n.joined++; const to = Math.min(g, h); for (const x of [...G, ...H]) group[x] = to; }
    out.set(o, [...new Set(group)].map((g) => { const m = new Set(members(g)), texts = new Set(); for (const [k, p] of pair) { const [i, j] = k.split(" ").map(Number); if (m.has(i) && m.has(j)) for (const t of p.texts) texts.add(t); } return { names: [...m].map((i) => names[i]), held: texts.size >= 2 }; }));
  }
  return { groups: out, denials, ...n };
}
/** formReferents(files, swaps) -> { referents, held, waiting, ... }: pure. files: [{ rows: [{ w, is, p, o }] }] */
export function formReferents(files, swaps) {
  const seen = new Map(); let came = 0; for (const { rows } of files) for (const r of rows) { const k = JSON.stringify([r.is, r.w]); let s = seen.get(k); if (!s) seen.set(k, (s = { n: 0, met: "~", at: null })); s.n++; if (s.n === 1) s.met = String(came).padStart(9, "0"); if (r.o && !s.at) { s.at = [r.p, r.o]; s.came = came; } came++; }
  const get = (o, w) => seen.get(JSON.stringify([o, w])), { groups, denials, ...n } = groupNames(swaps, (o, w) => get(o, w)?.met ?? "~"), referents = []; let waiting = 0;
  for (const [original, list] of groups) for (const g of list) { if (!g.held) { waiting++; continue; } const had = g.names.map((w) => [w, get(original, w)]).filter(([, s]) => s), at = had.map(([, s]) => s).filter((s) => s.at).sort((a, b) => a.came - b.came)[0]?.at; if (!at) { waiting++; continue; } referents.push({ id: `ref:${createHash("sha256").update(JSON.stringify(at)).digest("hex").slice(0, 16)}`, at, names: Object.fromEntries(had.map(([w, s]) => [w, s.n])), original, places: had.reduce((a, [, s]) => a + s.n, 0) }); }
  referents.sort((a, b) => cmp(a.id, b.id)); if (new Set(referents.map((r) => r.id)).size !== referents.length) throw new Error("two referents were first met at one place: the pairing does not say which word of the original is meant"); return { referents, denials, held: referents.length, waiting, ...n };
}
/** holdReferents({ P, dir }) -> the body written; asked again with nothing changed it adds nothing */
export function holdReferents({ P, dir }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), s = all.findLast((e) => e.kind === "janus.renderings_swap" && !gone.has(e.id)); if (!s) throw new Error("no two hands were laid side by side on this log yet");
  const live = new Map(all.map((e) => [e.id, e])), json = (b) => JSON.parse(P.getBlob(h, b).toString("utf8")), came = new Map(); all.forEach((e, i) => { if (e.kind === "panini.word_places" && !came.has(e.addr)) came.set(e.addr, i); }); const files = s.of.map((id) => live.get(id)).filter((e) => e?.kind === "panini.word_places").sort((a, b) => came.get(a.addr) - came.get(b.addr)).map((e) => ({ rows: json(e.body.rows) })), { referents, denials, ...n } = formReferents(files, json(s.body.swaps));
  const body = { swap: s.id, referents: P.putBlob(h, Buffer.from(JSON.stringify(referents))), denials: P.putBlob(h, Buffer.from(JSON.stringify(denials))), ...n }, addr = "referents_held:all"; if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const prior = all.findLast((e) => e.kind === KIND && e.addr === addr && !gone.has(e.id)); if (prior && P.canonical(prior.body) === P.canonical(body)) return { ...body, added: 0 };
  P.weave(h, { cell: CELL, kind: KIND, addr, body, of: [s.id, ...(prior ? [prior.id] : [])] }); return { ...body, added: 1 };
}
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !lib) { console.error("refused: PHAROS_LIB=<module> node organs/referents-held.mjs <logdir>"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); console.log(JSON.stringify(holdReferents({ P, dir: path.resolve(dir) })));
}
