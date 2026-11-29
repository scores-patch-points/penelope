// organs/reason-route.mjs — WHICH REASONING A STATEMENT NEEDS, NESTED HOW, read through the full canonical reader. Penelope's wiring of janus's flow:
//
//   READ   khora native/reading.js::readDocument with `rows: true` (THE door, pharos-gated; one entry in the pharos log per read). English parses through grammar-en,
//          any other language through grammar-ud's parser for it; a language with no parser is the reader's typed gap, never English applied to it.
//   MEOT   each sentence's UD rows -> an EOTRich@1 meaning record through khora's own toEot (organs/say-eot.mjs::recordOf): the flow reasons on marks, not strings.
//   MOOD   khora adapters/text/question-grammar.en.js::readQuestion for English (statement | polar | wh, and what a wh-word admits); other languages: `no_question_grammar`.
//   CUES   what each function word CAN mean: janus priors/reasoning-cues-<code>.json where one is received (English); otherwise DERIVED from the hyperlexicon's translation
//          links by janus native/organs/cue-transfer.mjs when a store is in reach (HYPERLEXICON_BIN names a HyperlexiconBin@2 directory), the candidates being the
//          language's own SCONJ, CCONJ and AUX lemmas from its UD grammar; with no store, the typed gap `hyperlexicon-absent` and FEATURE cues only. Never English.
//   FLOW   janus native/organs/reasoning-flow.js::flow over the record: readings COMPETE and the path that leaves the least unexplained through organs competent on
//          that shape wins (surprise in bits, learned trails).
// flowOfRead(w, ...) runs the flow over a read the caller ALREADY made (converse reads each turn once and must not read twice); route(text) reads and then flows.
// It does not formalise a clause into an organ's input (`content_not_formalised`): that is said, not hidden.
import fs from "node:fs";
import zlib from "node:zlib";
import { kernelImport, kernelPath } from "./kernel-reach.mjs";
import { loadKhora } from "./derive-say.mjs";
import { recordOf } from "./say-eot.mjs";
import crypto from "node:crypto";
import { openLoom, loomStatus } from "./weave-mark.mjs";
import * as RW from "./reason-weave.mjs";

const ISO3 = { en: "eng", fr: "fra", de: "deu", es: "spa", it: "ita", el: "ell", grc: "grc", sa: "san", pt: "por", nl: "nld", ru: "rus" };
const ISO1 = Object.fromEntries(Object.entries(ISO3).map(([a, b]) => [b, a]));
let DEPS = null;
export async function routeDeps() {
  if (DEPS) return DEPS;
  const [RD, QG, RN, CT, K] = await Promise.all([kernelImport("khora", "native/reading.js"), kernelImport("khora", "native/adapters/text/question-grammar.en.js"), kernelImport("janus", "native/organs/reasoning-flow.js"), kernelImport("janus", "native/organs/cue-transfer.mjs"), loadKhora()]);
  DEPS = { RD, QG, RN, CT, K, cues: new Map() }; return DEPS;
}

/** cuesFor(D, code) -> { table, standing, gap } : received, derived from the hyperlexicon, or a typed gap. Cached per language. */
export async function cuesFor(D, code) {
  if (D.cues.has(code)) return D.cues.get(code);
  let out = null;
  try { const f = kernelPath("janus", `priors/reasoning-cues-${code}.json`); if (fs.existsSync(f)) out = { table: D.RN.cueTable(JSON.parse(fs.readFileSync(f, "utf8"))), standing: "received", gap: null }; } catch { out = null; }
  if (!out) {
    const dir = process.env.HYPERLEXICON_BIN;
    if (!dir || !fs.existsSync(dir)) out = { table: null, standing: null, gap: { gap: "hyperlexicon-absent", language: code, why: "no received cue table for this language and no hyperlexicon store in reach (HYPERLEXICON_BIN); feature cues only, never English" } };
    else {
      const B = await kernelImport("janus", "native/organs/hyperlexicon/bin.mjs"), store = B.openHyperlexiconBin(dir);
      const eng = JSON.parse(fs.readFileSync(kernelPath("janus", "priors/reasoning-cues-eng.json"), "utf8")), candidates = {};
      const gf = kernelPath("janus", `priors/ud-grammar-${code}.json.gz`);
      if (fs.existsSync(gf)) { const G = JSON.parse(zlib.gunzipSync(fs.readFileSync(gf))); for (const k of Object.keys(G.forms ?? {})) { const [upos, lemma] = k.split("|"); const cls = upos === "SCONJ" ? "connectives" : upos === "CCONJ" ? "coordinators" : upos === "AUX" ? "modals" : null; if (cls && lemma) candidates[lemma] = cls; } }
      const nullPool = Object.values(eng).filter((v) => v && typeof v === "object" && !Array.isArray(v)).flatMap((o) => Object.keys(o)).filter((w) => w.length > 2);
      const r = D.CT.transferCues({ store, source: eng, target: ISO1[code] ?? code, candidates, nullPool, head: store.head ?? null });
      out = r.gap ? { table: null, standing: null, gap: r } : { table: D.RN.cueTable(r.table), standing: "derived", gap: null, refused: r.refused.length };
    }
  }
  D.cues.set(code, out); return out;
}

/** flowOfRead(w, { language, trails, only }) -> per sentence results, over a read the caller already made. `only(i)` keeps sentence i (default: all). */
export async function flowOfRead(w, { language = "en", trails, only = () => true } = {}) {
  const D = await routeDeps(), code = ISO3[language] ?? language, C = await cuesFor(D, code), out = [];
  for (const [si, s] of (w.sentences ?? []).entries()) {
    if (!only(si)) continue;
    const rows = w.parse?.[si]?.rows ?? [];
    if (!rows.length) { out.push({ index: si, text: s.text, mood: null, reading: null, readings: [], contested: [], gaps: [{ gap: "no_rows", why: "the reader gave this sentence no parse" }] }); continue; }
    const q = language === "en" ? D.QG.readQuestion(s.text, { model: D.K.model }) : null;
    const rec = await recordOf(rows, { text: s.text, language: code });
    const r = D.RN.flow(rec, { cues: C.table, trails, question: q ? { form: q.form, admits: q.admits } : null });
    out.push({ index: si, offset: s.offset ?? null, text: s.text, mood: q?.form ?? null, reading: r.best?.show ?? null, surprise: r.best?.surprise ?? null, margin: r.margin, tiedPaths: r.tiedPaths, contested: r.contested, unexplained: r.unexplained,
      readings: r.best?.readings ?? [], alternatives: r.alternatives, record: rec, flow: r, cues: C.standing, gaps: [...r.gaps.filter((g) => !(C.gap && g.gap === "no_reasoning_cues")), ...(C.gap ? [C.gap] : []), ...(q || language === "en" ? [] : [{ gap: "no_question_grammar", language }])] });
  }
  return out;
}

/** route(text, { language, minCharacters, trails, allowDegraded, weave }) -> { door, sentences, pharos, gaps }.
 *  THE PHAROS BOTH WAYS (default): the loom is opened by Penelope's pointer (weave: true, or { pointer, dir }); the trails are FOLDED FROM THE LOG's reason-credit marks,
 *  and every path and held reading is written back (organs/reason-weave.mjs). With no pointer the loom is off, nothing is learned or written, and `pharos.why` says so.
 *  `weave: false` reads without the log (the caller says so). allowDegraded goes to the reader and the pharos log marks the entry; never set by default. */
export async function route(text, { language = "en", minCharacters = 1, trails = null, allowDegraded = false, weave = true } = {}) {
  const D = await routeDeps();
  if (weave && !loomStatus().on) await openLoom(typeof weave === "object" ? weave : {});
  const on = !!weave && loomStatus().on, T = trails ?? (on ? RW.trailsFromPharos(D.RN) : D.RN.makeTrails());
  const w = await D.RD.readDocument(String(text ?? ""), { language, rows: true, minCharacters, allowDegraded });
  const sentences = await flowOfRead(w, { language, trails: T }), woven = [];
  if (on) { const doc = crypto.createHash("sha256").update(String(text ?? "")).digest("hex").slice(0, 16); for (const s of sentences) if (s.readings) woven.push(...await RW.weaveFlow(s, { addr: `read:${doc}#s${s.offset ?? s.index}` })); }
  return { door: "khora native/reading.js#readDocument (rows) -> say-eot.recordOf (toEot) -> janus reasoning-flow.js -> the pharos (reason log)", language, degraded: allowDegraded, parseBy: w.parseBy ?? null, sentences,
    pharos: on ? { on: true, log: RW.LOG, credits: T.credits ?? 0, woven: woven.length, refused: woven.filter((x) => !x.ok).length } : { on: false, why: weave ? loomStatus().why : "the caller read without the log (weave: false)" },
    gaps: (w.gaps ?? []).map((g) => (typeof g === "string" ? { gap: g } : g)) };
}
