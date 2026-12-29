#!/usr/bin/env node
// penelope/organs/hole.mjs: DOES THIS WORD MEAN THE SAME IN THESE TWO PLACES? Asked of the HOLE: the word is taken out of both sentences and what is left is compared.
// One process; it is given the log's folder and two places, and loads no other part. The sentences are khora's saved rows on the log. OFF: nothing calls it; it runs when it is asked.
//   node organs/hole.mjs <logdir> <place a> <place b> --lang <code> [--bear <doubt>]     a place is khora's: sha256:<doc>#s<sentence>t<row>:<kind>
//   env: PHAROS_LIB (the log library's module) and HOLE_EMBEDDER (the address of an embedder on this machine). Neither has a default.
// IT NOMINATES, IT DOES NOT RULE. An embedding is nearness only (rule 12). It writes one `penelope.hole` (SIG·Figure), standing "proposed": the share for "same", the doubt, and a lean.
// Nothing here writes `same_referent`, and nothing reads this kind yet: two uses with one meaning are not one referent.
//   lean      "same" or "other" only where the doubt is no more than the asker can bear (--bear: the doubt that would make no difference to what is done next, so it is the asker's to say);
//             "undecided" otherwise, when no bound is given, and wherever a gap is named. Not looked at is never "same".
//   gaps      doubt_does_not_carry (the share is given, not to be relied on), no_line_for_language, not_the_same_word (measured only on two uses of one lemma and part of speech), place_not_read
// SHE DOES NOT LEAN YET. MEASURED (English, eval/hole/RESULT.md): on the test set the line was fitted beside, right on 70.2% of 1,000 held-back pairs with an honest doubt. ON OTHER TEXT IT DOES NOT CARRY:
// on 1,593 pairs of SemCor, 53.4% right, and what it called 87% was 60%. So a line leans only where its `carries` is true, and none is; the share is written, with the gap doubt_does_not_carry.
// In Arabic, Chinese, French and Russian there is no line. TYPED GAP: the line was fitted for one embedder, and only that one may be asked.
import { existsSync, readFileSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import { whereOf } from "./entity.mjs";
export const WRITER = "penelope", KIND = "penelope.hole", CELL = "SIG·Figure", TABLE = JSON.parse(readFileSync(new URL("./hole-lines.json", import.meta.url), "utf8"));
const written = (r) => Number.isInteger(Number(r.id));

/** holeOf(rows, id) -> the sentence with that row left out, or null when no such row is written */
export const holeOf = (rows, id) => { const W = (rows ?? []).filter(written); return W.some((r) => String(r.id) === String(id)) ? W.filter((r) => String(r.id) !== String(id)).map((r) => r.form).join(" ") : null; };
export const likeness = (a, b) => { let x = 0, m = 0, n = 0; for (let i = 0; i < a.length; i++) { x += a[i] * b[i]; m += a[i] * a[i]; n += b[i] * b[i]; } return x / (Math.sqrt(m * n) || 1); };
export const shareOf = (like, line) => 1 / (1 + Math.exp(-(line.w * (like - line.mean) / line.sd + line.b)));
/** leanOf(share, bear) -> { doubt, lean }: she leans only while her doubt is no more than the asker can bear */
export function leanOf(share, bear = null) {
  if (bear != null && !(bear >= 0 && bear < 0.5)) throw new RangeError("bear is a doubt from 0 up to, not including, a half");
  const doubt = Math.min(share, 1 - share); return { doubt, lean: bear == null || doubt > bear ? "undecided" : share > 0.5 ? "same" : "other" };
}

/** readHole(a, b, { lang, embed, bear, table }) -> { share, likeness, doubt, lean, bear, gap }. a, b: { rows, id }. embed: async (texts) -> vectors, asked only when nothing is missing */
export async function readHole(a, b, { lang, embed, bear = null, table = TABLE } = {}) {
  leanOf(0.5, bear);
  const line = Object.hasOwn(table.lines, lang ?? "") ? table.lines[lang] : null, stop = (gap) => ({ share: null, likeness: null, doubt: null, lean: "undecided", bear, gap });
  if (!line) return stop("no_line_for_language");
  const of = (u) => (u.rows ?? []).find((r) => written(r) && String(r.id) === String(u.id)), x = of(a), y = of(b); if (!x || !y) return stop("place_not_read");
  if (!x.lemma || x.lemma.toLowerCase() !== y.lemma?.toLowerCase() || x.upos !== y.upos) return stop("not_the_same_word");
  const H = [holeOf(a.rows, a.id), holeOf(b.rows, b.id)]; if (H.some((h) => !h)) return stop("nothing_around_the_word");
  const [u, v] = await embed(H.map((h) => table.embedder.prefix + h)), like = Number(likeness(u, v).toFixed(6)), share = Number(shareOf(like, line).toFixed(4)), { doubt, lean } = leanOf(share, line.carries === true ? bear : null);
  return { share, likeness: like, doubt: Number(doubt.toFixed(4)), lean, bear, gap: line.carries === true ? null : "doubt_does_not_carry" };
}

/** embedderAt(url) -> embed; refuses any embedder but the one the lines were fitted with */
export async function embedderAt(url, { model, digest } = TABLE.embedder) {
  const has = ((await (await fetch(`${url}/api/tags`, { signal: AbortSignal.timeout(5000) })).json()).models ?? []).find((m) => m.name === model);
  if (!has?.digest?.startsWith(digest)) throw new Error(`the embedder at that address does not hold ${model} ${digest}, which the lines were fitted with`);
  return async (input) => { const r = await fetch(`${url}/api/embed`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model, input }), signal: AbortSignal.timeout(300000) }); if (!r.ok) throw new Error(`the embedder answered ${r.status}`); return (await r.json()).embeddings; };
}

/** sayHole({ P, dir }, { a, b, lang, bear, embed }) -> the body written. Asked again with nothing changed it adds nothing; a changed answer rests on the one before it */
export async function sayHole({ P, dir }, { a, b, lang, bear = null, embed }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), pair = [a, b].sort();
  const S = pair.map((place) => { const s = all.findLast((e) => e.kind === "khora.sentence" && !gone.has(e.id) && e.addr === place.slice(0, place.indexOf("t", place.indexOf("#s")))); return { entry: s?.id ?? null, id: whereOf(place).row, rows: s ? JSON.parse(P.getBlob(h, s.body.rows).toString("utf8")) : null }; });
  const said = await readHole(S[0], S[1], { lang, embed, bear }), body = { a: pair[0], b: pair[1], lang: lang ?? null, standing: "proposed", ...said, embedder: TABLE.embedder.digest };
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const addr = `hole:${pair.join("~")}`, prior = all.findLast((e) => e.addr === addr && e.by === WRITER && !gone.has(e.id));
  if (prior && P.canonical(prior.body) === P.canonical(body)) return prior.body;
  P.weave(h, { cell: CELL, kind: KIND, addr, body, of: [...new Set([...S.map((s) => s.entry), prior?.id].filter(Boolean))] }); return body;
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2), take = (n) => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; }, lang = take("--lang"), bear = take("--bear"), [dir, a, b] = args, lib = process.env.PHAROS_LIB, url = process.env.HOLE_EMBEDDER;
  if (!dir || !a || !b || !lang || !lib || !url) { console.error("refused: node organs/hole.mjs <logdir> <place a> <place b> --lang <code> [--bear <doubt>], with PHAROS_LIB and HOLE_EMBEDDER set"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href);
  console.log(JSON.stringify(await sayHole({ P, dir: path.resolve(dir) }, { a, b, lang, bear: bear == null ? null : Number(bear), embed: await embedderAt(url) }))); }
