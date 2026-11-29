// organs/reason-route.mjs — WHICH REASONING A STATEMENT NEEDS, NESTED HOW, read through the full canonical reader. Penelope's wiring of janus's router:
//
//   READ   khora native/reading.js::readDocument with `rows: true` (THE door, pharos-gated; one entry in the pharos log per read). English parses through grammar-en,
//          any other language through grammar-ud's parser for it; a language with no parser is the reader's typed gap, never English applied to it.
//   MEOT   each sentence's UD rows -> an EOTRich@1 meaning record through khora's own toEot (organs/say-eot.mjs::recordOf): the router reasons on marks, not strings.
//   MOOD   khora adapters/text/question-grammar.en.js::readQuestion for English (statement | polar | wh, and what a wh-word admits); other languages: `no_question_grammar`.
//   FLOW   janus native/organs/reasoning-flow.js::flow over the record: readings COMPETE and the path that leaves the least unexplained through organs competent on
//          that shape wins (surprise in bits, learned trails); the grammar prior janus/priors/reasoning-cues-<code>.json says only what a word CAN mean.
// The result names, per sentence, the winning path (its readings, their organs and rows, the nesting), its surprise, the margin to the runner-up and what stays contested. It does not formalise a clause into an organ's input (`content_not_formalised`): that is said, not hidden.
import fs from "node:fs";
import { kernelImport, kernelPath } from "./kernel-reach.mjs";
import { loadKhora } from "./derive-say.mjs";
import { recordOf } from "./say-eot.mjs";

const ISO3 = { en: "eng", fr: "fra", de: "deu", es: "spa", it: "ita", el: "ell", grc: "grc", sa: "san", pt: "por", nl: "nld", ru: "rus" };
let DEPS = null;
export async function routeDeps() {
  if (DEPS) return DEPS;
  const [RD, QG, RN, K] = await Promise.all([kernelImport("khora", "native/reading.js"), kernelImport("khora", "native/adapters/text/question-grammar.en.js"), kernelImport("janus", "native/organs/reasoning-flow.js"), loadKhora()]);
  DEPS = { RD, QG, RN, K, cues: new Map() }; return DEPS;
}
function cuesFor(D, code) {
  if (D.cues.has(code)) return D.cues.get(code);
  let t = null; try { const f = kernelPath("janus", `priors/reasoning-cues-${code}.json`); if (fs.existsSync(f)) t = D.RN.cueTable(JSON.parse(fs.readFileSync(f, "utf8"))); } catch { t = null; }
  D.cues.set(code, t); return t;
}

/** route(text, { language, minCharacters, trails, allowDegraded }) -> { door, sentences: [{ text, mood, reading, surprise, margin, contested, unexplained, readings, record, flow, gaps }], gaps }
 *  allowDegraded is passed to the reader and the pharos log marks the entry degraded; it is never set by default. */
export async function route(text, { language = "en", minCharacters = 1, trails = null, allowDegraded = false } = {}) {
  const D = await routeDeps(), code = ISO3[language] ?? language;
  const w = await D.RD.readDocument(String(text ?? ""), { language, rows: true, minCharacters, allowDegraded });
  const gaps = [...(w.gaps ?? []).map((g) => (typeof g === "string" ? { gap: g } : g))];
  const cues = cuesFor(D, code), out = []; trails ??= D.RN.makeTrails();
  for (const [si, s] of (w.sentences ?? []).entries()) {
    const rows = w.parse?.[si]?.rows ?? [];
    if (!rows.length) { out.push({ text: s.text, mood: null, reading: null, readings: [], gaps: [{ gap: "no_rows", why: "the reader gave this sentence no parse" }] }); continue; }
    const q = language === "en" ? D.QG.readQuestion(s.text, { model: D.K.model }) : null;
    const rec = await recordOf(rows, { text: s.text, language: code });
    const r = D.RN.flow(rec, { cues, trails, question: q ? { form: q.form, admits: q.admits } : null });
    out.push({ text: s.text, mood: q?.form ?? null, reading: r.best?.show ?? null, surprise: r.best?.surprise ?? null, margin: r.margin, tiedPaths: r.tiedPaths, contested: r.contested, unexplained: r.unexplained, readings: r.best?.readings ?? [], alternatives: r.alternatives, record: rec, flow: r, gaps: [...r.gaps, ...(q ? [] : [{ gap: "no_question_grammar", language }])] });
  }
  return { door: "khora native/reading.js#readDocument (rows) -> say-eot.recordOf (toEot) -> janus reasoning-flow.js", language, degraded: allowDegraded, parseBy: w.parseBy ?? null, sentences: out, gaps };
}
