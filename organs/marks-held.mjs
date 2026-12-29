#!/usr/bin/env node
// marks-held.mjs: WHAT SHE COMES TO BELIEVE FROM FILES OTHER PEOPLE MARKED. A mark is a claim by its giver, not a fact. Read from the log: one janus.marks_meet (which fields and values of two givers fall on the same
// words), the two panini.marked_schema it rests on, and the panini.marks_source of each. Written: one penelope.marks_held (EVA·Pattern) resting on the meeting. She reads no names of marks: places and numbers only.
//   1. SHE TRIES TO BREAK EACH TIE. Value u of one giver is value v of the other only if each is the other's most frequent partner, and still is with any one stretch of the text taken away. SAYING NOTHING
//      IS A PARTNER TOO (-1): a value that mostly falls where the other giver is silent says something he does not say, and is tied to nothing. (Without this "superlative" was tied to "positive".)
//   2. HER OWN TEST OF A CLAIM (beliefs.mjs), at every shared word and tied field: it must survive removing any one source. Both givers say it: held. They say different things: contested, and both sayings are kept.
//      One value has no tie that stood: waiting. WHOSE MARK IT IS is read row by row from the file's `by` (a source may have taken some of
//      its marks from another): the same teller on both sides is ONE voice, and what it says twice waits. (Found 2026-12-28: two Greek New Testaments, different files and licences, had their word forms from one hand.)
//   3. THE SLIM RECORD. A held claim is not written: it follows from either file and the ties. What is written word by word is only `differ`, the places where the givers part: the differences that make a difference.
//      `slim` is the bytes of the ties and the differences; `full` the bytes of both files. Nothing is lost by it: the entry rests on the files, which are kept whole.
//   4. WHO MAY USE IT. A belief may be used only where every source it rests on may be. `modes` says what stands in each; a mode that leaves one giver leaves everything waiting ("one says so"). A field may have a licence of its own (`status`), and is asked by that.
//   body { meet, sources, ties: <blob [[field, u, v, words]]>, fields: [{ a, b, held, contested, waiting, one_voice }], differ: <blob [[row a, row b, field, u, v]]>, held, contested, waiting, one_voice, slim, full, modes }     one_voice: how many of the waiting are one teller heard twice
//   NOT DONE: which of two givers is right at a contested place (a third teller is wanted there); that two sources copied one another where no source's line says so.
//   node organs/marks-held.mjs <logdir> <meeting id>       env PHAROS_LIB
import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
export const WRITER = "penelope", KIND = "penelope.marks_held", CELL = "EVA·Pattern";
const MODES = { commercial: ["open"], noncommercial: ["open", "noncommercial"] };

/** standing(counts) -> Map u -> [v, words]: the ties of one field that stood. counts: [[u, v, ...words in each stretch]] */
export function standing(counts) {
  const stretches = counts.length ? counts[0].length - 2 : 0;
  const best = (drop) => { const u = new Map(), v = new Map(), see = (m, k, other, n) => { const b = m.get(k); if (!b || n > b[1]) m.set(k, [other, n, false]); else if (n === b[1]) b[2] = true; };   // a draw is nobody's best
    for (const [a, b, ...c] of counts) { let n = 0; for (let i = 0; i < c.length; i++) if (i !== drop) n += c[i]; if (n) { see(u, a, b, n); see(v, b, a, n); } }
    return new Map([...u].filter(([a, [b, , draw]]) => a >= 0 && b >= 0 && !draw && v.get(b)[0] === a && !v.get(b)[2]).map(([a, [b, n]]) => [a, [b, n]])); };
  const all = best(-1), less = Array.from({ length: stretches }, (_, i) => best(i)); return new Map([...all].filter(([a, [b]]) => less.every((m) => m.get(a)?.[0] === b)));
}

// which teller gives each row, from [[from this row on, which]]; a file that does not say is its source's own
const givers = (c, R, own, n) => { const out = Array(n), by = c.by ?? [[0, 0]], names = R.tellers ?? [own]; let k = -1; for (let i = 0; i < n; i++) { while (k + 1 < by.length && by[k + 1][0] <= i) k++; out[i] = names[by[k][1]]; } return out; };
/** weighMarks({ meet, A, B, values, places }) -> { ties, fields, differ }: pure. A, B: Map of field ref -> { at: which value each row has, by: who gives it there } */
export function weighMarks({ meet, A, B, values, places }) {
  const ties = [], differ = [], fields = meet.fields.map((f, k) => { const t = standing(values[k]), back = new Set([...t.values()].map(([v]) => v)), { at: a, by: p } = A.get(f.a), { at: b, by: q } = B.get(f.b), sum = { a: f.a, b: f.b, held: 0, contested: 0, waiting: 0, one_voice: 0 };
    for (const [u, [v, n]] of t) ties.push([k, u, v, n]);
    for (const [i, j] of places) { const u = a[i], v = b[j]; if (u < 0 || v < 0) continue; if (!t.has(u) || !back.has(v)) sum.waiting++; else if (t.get(u)[0] !== v) { sum.contested++; differ.push([i, j, k, u, v]); } else if (p[i] === q[j]) { sum.waiting++; sum.one_voice++; } else sum.held++; }
    return sum; });
  return { ties, fields, differ };
}

/** holdMarks({ P, dir, meeting }) -> the body written; asked again with nothing changed it adds nothing */
export function holdMarks({ P, dir, meeting }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), live = new Map(all.filter((e) => !gone.has(e.id)).map((e) => [e.id, e])), m = live.get(meeting); if (m?.kind !== "janus.marks_meet") throw new Error(`no meeting of marks at ${meeting}`);
  const json = (b) => JSON.parse(P.getBlob(h, b).toString("utf8")), S = [m.body.a, m.body.b].map((id) => live.get(id)), files = S.map((s) => live.get(s?.body.file)); if (S.some((s) => !s) || files.some((f) => !f)) throw new Error("a file the meeting rests on was taken back");
  const col = (s) => { const R = json(s.body.rows); return new Map(R.columns.map((c) => [c.ref, { at: c.at, by: givers(c, R, s.body.source, c.at.length) }])); }, sources = S.map((s) => s.body.source), status = sources.map((id) => all.findLast((e) => e.kind === "panini.marks_source" && !gone.has(e.id) && e.body.id === id)?.body.status ?? "check");
  const w = weighMarks({ meet: m.body, A: col(S[0]), B: col(S[1]), values: json(m.body.values), places: json(m.body.places) }), sum = (k) => w.fields.reduce((a, f) => a + f[k], 0), text = [w.ties, w.differ].map((x) => Buffer.from(JSON.stringify(x))), [ties, differ] = text.map((x) => P.putBlob(h, x));
  const now = { held: sum("held"), contested: sum("contested"), waiting: sum("waiting"), one_voice: sum("one_voice") }, own = S.map((s, i) => { const m = new Map((s.body.fields ?? []).map((f) => [f.ref, f.status])); return (ref) => m.get(ref) ?? status[i]; });
  const modes = Object.fromEntries(Object.entries(MODES).map(([mode, ok]) => { const out = { held: 0, contested: 0, waiting: 0, one_voice: 0 };
    for (const f of w.fields) { const may = [[f.a, 0], [f.b, 1]].filter(([ref, i]) => ok.includes(status[i]) && ok.includes(own[i](ref))).length; if (may === 2) for (const k of Object.keys(out)) out[k] += f[k]; else if (may) out.waiting += f.held + f.contested + f.waiting; }
    return [mode, { sources: [...new Set(sources.filter((_, i) => ok.includes(status[i])))], ...out }]; }));
  const body = { meet: meeting, sources, ties, fields: w.fields, differ, ...now, slim: text[0].length + text[1].length, full: files.reduce((a, f) => a + f.body.size, 0), modes }, addr = `marks_held:${meeting}`;
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const prior = all.findLast((e) => e.kind === KIND && e.addr === addr && !gone.has(e.id)); if (prior && P.canonical(prior.body) === P.canonical(body)) return { ...body, added: 0 };
  P.weave(h, { cell: CELL, kind: KIND, addr, body, of: [meeting, ...(prior ? [prior.id] : [])] }); return { ...body, added: 1 };
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir, meeting] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !meeting || !lib) { console.error("refused: PHAROS_LIB=<module> node organs/marks-held.mjs <logdir> <meeting id>"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); console.log(JSON.stringify(holdMarks({ P, dir: path.resolve(dir), meeting })));
}
