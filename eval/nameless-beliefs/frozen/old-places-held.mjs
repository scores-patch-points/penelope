#!/usr/bin/env node
// places-held.mjs: WHICH WORD SHE BELIEVES A WORD IS, AND WHERE IT IS ANOTHER. Totals are what was met; a belief is what she could not break. Read from the log: one janus.place_totals, and the panini.word_places it rests on
// (she needs them text by text, to take each away). Written: one penelope.places_held (EVA·Pattern) resting on the totals. Clues and words are ids to her; she reads no spelling.
//   1. A CLAIM: "this word is X", or "this word, met so, is X" (so: one clue of place or company).
//   2. SHE TRIES TO BREAK IT, twice. Take away any one VOICE (whose pairing it is; two texts paired by one hand are one voice): somebody must still say it. Take away any one TEXT: X must still be the commonest, in every voice.
//      Held: at least two voices, and every one of them stands on X. Contested: every voice stands, on different words: all are kept. Waiting: one voice only, or one text makes it, or a draw.
//   3. WHAT IS WRITTEN is the difference that makes a difference: what each word is, and only those clues where it is held to be something ELSE. A clue that says what the word says anyway is not written (`same` counts them).
//   4. WHO MAY USE IT: `modes`: a voice is heard in a mode only where every source it rests on may be used there. One voice left, all of it waits.
//   body { totals, voices, beliefs: <blob [[w, clue or null, is, places]]>, contested: <blob [[w, clue or null, [what each voice says]]]>, held, elsewhere, same, contests, waiting, modes }
//   NOT DONE: clues together (each is weighed alone); how sure she is; a third text to settle a contested one.
//   node organs/places-held.mjs <logdir>       env PHAROS_LIB
import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
export const WRITER = "penelope", KIND = "penelope.places_held", CELL = "EVA·Pattern";
const MODES = { commercial: ["open"], noncommercial: ["open", "noncommercial"] }, cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// the commonest, or null where there is none or a draw
const best = (m) => { let k = null, n = 0, draw = false; for (const [x, c] of m) if (c > n) { k = x; n = c; draw = false; } else if (c === n && c) draw = true; return draw ? null : k; };
/** stands(texts) -> what one voice says whichever text is taken away, or null. texts: Map text -> Map is -> count */
export function stands(texts) { const all = new Map(); for (const m of texts.values()) for (const [k, n] of m) all.set(k, (all.get(k) ?? 0) + n); const x = best(all); if (x === null) return null; for (const m of texts.values()) { const less = new Map(all); for (const [k, n] of m) less.set(k, less.get(k) - n); if (best(less) !== x) return null; } return x; }

/** weighPlaces(files) -> { beliefs, contested, held, elsewhere, same, contests, waiting }: pure. files: [{ voice, text, rows }] */
export function weighPlaces(files) {
  const C = new Map(), see = (key, voice, text, is) => { let v = C.get(key); if (!v) C.set(key, (v = new Map())); let t = v.get(voice); if (!t) v.set(voice, (t = new Map())); let m = t.get(text); if (!m) t.set(text, (m = new Map())); m.set(is, (m.get(is) ?? 0) + 1); };
  for (const { voice, text, rows } of files) for (const { w, is, by } of rows) { see(JSON.stringify([w, null]), voice, text, is); for (const c of by) see(JSON.stringify([w, c]), voice, text, is); }
  const base = new Map(), beliefs = [], contested = [], n = { held: 0, elsewhere: 0, same: 0, contests: 0, waiting: 0 }, line = [...C].map(([k, v]) => [...JSON.parse(k), v]).sort((a, b) => (a[1] !== null) - (b[1] !== null) || cmp(a[0], b[0]) || cmp(a[1], b[1]));
  for (const [w, clue, voices] of line) { const said = voices.size < 2 ? [null] : [...voices].sort((a, b) => cmp(a[0], b[0])).map(([, t]) => stands(t)); if (said.includes(null)) { n.waiting++; continue; }
    if (new Set(said).size > 1) { n.contests++; contested.push([w, clue, said]); continue; }
    const is = said[0]; if (clue === null) { base.set(w, is); n.held++; } else if (base.get(w) === is) { n.same++; continue; } else n.elsewhere++;
    let places = 0; for (const t of voices.values()) for (const m of t.values()) places += m.get(is) ?? 0; beliefs.push([w, clue, is, places]); }
  return { beliefs, contested, ...n };
}

/** holdPlaces({ P, dir }) -> the body written; asked again with nothing changed it adds nothing */
export function holdPlaces({ P, dir }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), t = all.findLast((e) => e.kind === "janus.place_totals" && !gone.has(e.id)); if (!t) throw new Error("nothing was counted on this log yet");
  const live = new Map(all.map((e) => [e.id, e])), from = t.of.map((id) => live.get(id)).filter((e) => e?.kind === "panini.word_places"); if (from.some((e) => gone.has(e.id))) throw new Error("a text these totals rest on was taken back: count again first");
  const files = from.map((e) => ({ voice: e.body.voice, text: e.body.text, sources: e.body.sources, rows: JSON.parse(P.getBlob(h, e.body.rows).toString("utf8")) })), status = (id) => all.findLast((e) => e.kind === "panini.marks_source" && !gone.has(e.id) && e.body.id === id)?.body.status ?? "check";
  const say = ({ held, elsewhere, same, contests, waiting }) => ({ held, elsewhere, same, contests, waiting }), w = weighPlaces(files), done = new Map([[files.length, say(w)]]), modes = Object.fromEntries(Object.entries(MODES).map(([mode, ok]) => { const may = files.filter((f) => f.sources.every((s) => ok.includes(status(s)))); return [mode, { voices: [...new Set(may.map((f) => f.voice))].sort(cmp), ...(done.get(may.length) ?? say(weighPlaces(may))) }]; }));
  const blob = (x) => P.putBlob(h, Buffer.from(JSON.stringify(x))), body = { totals: t.id, voices: [...new Set(files.map((f) => f.voice))].sort(cmp), beliefs: blob(w.beliefs), contested: blob(w.contested), ...say(w), modes }, addr = "places_held:all";
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const prior = all.findLast((e) => e.kind === KIND && e.addr === addr && !gone.has(e.id)); if (prior && P.canonical(prior.body) === P.canonical(body)) return { ...body, added: 0 };
  P.weave(h, { cell: CELL, kind: KIND, addr, body, of: [t.id, ...(prior ? [prior.id] : [])] }); return { ...body, added: 1 };
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !lib) { console.error("refused: PHAROS_LIB=<module> node organs/places-held.mjs <logdir>"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); console.log(JSON.stringify(holdPlaces({ P, dir: path.resolve(dir) })));
}
