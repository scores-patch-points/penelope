#!/usr/bin/env node
// places-held.mjs: WHAT SHE TOOK EACH WORD TO MEAN, AT A POINT: A SNAPSHOT OF A FOLD. THIS IS HOW SHE READS, NOT WHAT SHE HOLDS OF THE WORLD (the owner, 2026-12-29): it says which thing a word names, never what a text claims or whether it is so. Nothing is weighed here: believe.mjs weighs one word when asked, and this asks it of each and writes the answers down. Asked again of the same
// places it gives the same; with more places it gives a new snapshot resting on the old, and both stay. How a belief is made, and which cuts were chosen by hand, is said in believe.mjs.
// Read from the log: one penelope.referents_held, one janus.place_totals, and the panini.word_places it rests on. Written: one penelope.places_held (EVA·Pattern).
//   WHAT IS WRITTEN is the difference that makes a difference: what each word commonly is, and only those clues where it is held to be something ELSE.
//   WHO MAY USE IT: `modes`: a voice is heard in a mode only where every source it rests on may be used there. One voice left, all of it waits.
//   body { totals, referents, voices, signs: <blob { sign: word }>, beliefs: <blob [[sign, clue or null, referent, places, share, sure]]>, contested: <blob [[sign, clue or null, [what each voice says]]]>, held, elsewhere, same, folded, chance, contests, waiting, modes }
//     share: how much of its places bore it out, in the weaker voice (how likely it is right). sure: tens of odds against chance (how unlikely it is nothing), null for what a word commonly is
//   meaningOf(beliefs, signs) reads a snapshot back: a word and its clues in, a referent out. Spelling is used at that door only.
//   node organs/places-held.mjs <logdir>       env PHAROS_LIB
import { brotliCompressSync, brotliDecompressSync } from "node:zlib"; import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url"; import { mind, nameClue } from "./believe.mjs"; export { nameClue };
export const WRITER = "penelope", KIND = "penelope.places_held", CELL = "EVA·Pattern";
const MODES = { commercial: ["open"], noncommercial: ["open", "noncommercial"] }, cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** weighPlaces(files, refOf) -> { signs, beliefs, contested, ... }: pure. files: [{ voice, text, rows }]; refOf(original, w) -> referent or null */
export const weighPlaces = (files, refOf = (is) => is) => snapshotOf(mind({ layers: [{ name: "baseline", files }], refOf }));
/** snapshotOf(mind) -> the same, of a mind already made: every word asked once and the answers written down */
export function snapshotOf(m) {
  const out = { held: 0, elsewhere: 0, same: 0, folded: 0, chance: 0, contests: 0, waiting: 0 }, signs = {}, beliefs = [], contested = [];
  for (const w of m.words()) { const b = m.believe(w); for (const k of ["same", "folded", "chance", "waiting"]) out[k] += b[k]; out.contests += b.contested.length; out.elsewhere += b.elsewhere.length; if (b.common || b.elsewhere.length || b.contested.length) signs[b.sign] = w; if (b.common) { out.held++; beliefs.push([b.sign, null, b.common.ref, b.common.places, b.common.share, null]); } for (const e of b.elsewhere) beliefs.push([b.sign, e.clue, e.ref, e.places, e.share, e.sure]); for (const [c, s] of b.contested) contested.push([b.sign, c, s]); }
  return { signs, beliefs, contested, ...out };
}
/** laySenses(G, name, snapshot) lays it on the one stack (pharos lib/ground.mjs): it lies on the readings it was made from, down to the Declaration, and cannot be opened without them. openSenses(G, name) gives it back with `meaning`.
 *  A newer one goes on top under its own name; the older stays, and says what she held then. What is met on a device is not laid: it is a layer (believe.mjs) */
export const laySenses = (G, name, s) => G.lay(`senses:${name}`, brotliCompressSync(Buffer.from(JSON.stringify(s))), { made_from: G.list.at(-1)?.id ?? null, held: s.held, elsewhere: s.elsewhere });
export function openSenses(G, name) { const s = JSON.parse(brotliDecompressSync(G.open(`senses:${name}`)).toString("utf8")); return { ...s, meaning: meaningOf(s.beliefs, s.signs) }; }
/** meaningOf(beliefs, signs) -> (w, clues) => { ref, share, sure, clue } or null: the surest clue that speaks, else what the word commonly is */
export function meaningOf(beliefs, signs) { const at = new Map(Object.entries(signs).map(([s, w]) => [w, s])), base = new Map(), own = new Map(), by = new Map(), word = new Map(Object.entries(signs)); for (const b of beliefs) if (b[1] === null) { base.set(word.get(b[0]), b[2]); own.set(b[0], b); } else by.set(`${b[0]} ${b[1]}`, b);
  return (w, clues = []) => { const s = at.get(w); let best = null; for (const c of clues) { const b = by.get(`${s} ${nameClue(c, base)}`); if (b && (!best || b[5] > best[5] || (b[5] === best[5] && cmp(b[1], best[1]) < 0))) best = b; } const b = best ?? own.get(s); return b ? { ref: b[2], share: b[4], sure: b[5], clue: b[1] } : null; }; }

/** holdPlaces({ P, dir }) -> the body written; asked again with nothing changed it adds nothing */
export function holdPlaces({ P, dir }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), t = all.findLast((e) => e.kind === "janus.place_totals" && !gone.has(e.id)); if (!t) throw new Error("nothing was counted on this log yet"); const g = all.findLast((e) => e.kind === "penelope.referents_held" && !gone.has(e.id)); if (!g) throw new Error("no referents are held on this log yet: form them first");
  const live = new Map(all.map((e) => [e.id, e])), came = new Map(); all.forEach((e, i) => { if (e.kind === "panini.word_places" && !came.has(e.addr)) came.set(e.addr, i); }); const from = t.of.map((id) => live.get(id)).filter((e) => e?.kind === "panini.word_places").sort((a, b) => came.get(a.addr) - came.get(b.addr)); if (from.some((e) => gone.has(e.id))) throw new Error("a text these totals rest on was taken back: count again first");
  const files = from.map((e) => ({ voice: e.body.voice, text: e.body.text, sources: e.body.sources, rows: JSON.parse(P.getBlob(h, e.body.rows).toString("utf8")) })), status = (id) => all.findLast((e) => e.kind === "panini.marks_source" && !gone.has(e.id) && e.body.id === id)?.body.status ?? "check";
  const to = new Map(JSON.parse(P.getBlob(h, g.body.referents).toString("utf8")).flatMap((r) => Object.keys(r.names).map((n) => [JSON.stringify([r.original, n]), r.id]))), refOf = (is, w) => to.get(JSON.stringify([is, w])) ?? null, say = ({ signs, beliefs, contested, ...n }) => n, w = weighPlaces(files, refOf), done = new Map([[files.length, say(w)]]), modes = Object.fromEntries(Object.entries(MODES).map(([mode, ok]) => { const may = files.filter((f) => f.sources.every((s) => ok.includes(status(s)))); return [mode, { voices: [...new Set(may.map((f) => f.voice))].sort(cmp), ...(done.get(may.length) ?? say(weighPlaces(may, refOf))) }]; }));
  const blob = (x) => P.putBlob(h, Buffer.from(JSON.stringify(x))), body = { totals: t.id, referents: g.id, voices: [...new Set(files.map((f) => f.voice))].sort(cmp), signs: blob(w.signs), beliefs: blob(w.beliefs), contested: blob(w.contested), ...say(w), modes }, addr = "places_held:all";
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const prior = all.findLast((e) => e.kind === KIND && e.addr === addr && !gone.has(e.id)); if (prior && P.canonical(prior.body) === P.canonical(body)) return { ...body, added: 0 };
  P.weave(h, { cell: CELL, kind: KIND, addr, body, of: [t.id, g.id, ...(prior ? [prior.id] : [])] }); return { ...body, added: 1 };
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !lib) { console.error("refused: PHAROS_LIB=<module> node organs/places-held.mjs <logdir>"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); console.log(JSON.stringify(holdPlaces({ P, dir: path.resolve(dir) })));
}
