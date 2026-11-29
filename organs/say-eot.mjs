// organs/say-eot.mjs — PENELOPE'S WAY BACK: a meaning record (EOT) written into a language through that language's grammar. Generation is hers (janus's card: "doesn't include
// artifact generation (penelope)"), so the mouth's sentences are made HERE, from meaning, and never from a sentence template.
//
//   rows   the canonical reader's own UD rows (khora native/reading.js::readDocument with rows), never a second parse
//   core   the clause's CORE, chosen by role and by UD feature only: the predicate, its subject and object subtrees, its auxiliaries, and an adverb only if the reader marked it
//          Polarity=Neg. Nothing is chosen by matching a word.
//   compose  a NEW proposition at the meaning layer: the subject of one premise, the predicate of another, the object of a third, re-headed into one clause. A referent keeps the
//          node the reader gave it; only its role in the new event is assigned.
//   write  khora kernel: toEot (rows -> meaning), annotationFromMeaning + linearize (the grammar's MEASURED order parameters) + the form table. English also has the kernel's
//          measured irregular table and regular tail (kernel/eot-realize.js); any other language has only its grammar's form table, and a form it never attested is written as its
//          lemma with the typed gap `form_unattested`, never with English morphology.
// The grammar is DATA from the priors home (khora native/the-fold/prior-source.mjs: janus/priors/ud-grammar-<code>.json.gz). A language with no grammar is the typed gap `no_grammar`.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { kernelImport } from "../../pharos/lib/reach.mjs";

let K = null;
async function kernel() {
  if (K) return K;
  const [E, Z, PS] = await Promise.all([kernelImport("zenodotus", "native/kernel/eot-rich.js"), kernelImport("zenodotus", "native/kernel/eot-realize.js"), kernelImport("zenodotus", "native/the-fold/prior-source.mjs")]);
  K = { E, Z, PS }; return K;
}
const writers = new Map();
/** loadWriter(code) -> { code, order, forms, spaced, giver, sha256 } | { gap: "no_grammar", code, looked } */
export async function loadWriter(code = "eng") {
  if (writers.has(code)) return writers.get(code);
  const { PS } = await kernel(), dir = PS.priorsHome().dir, f = dir ? path.join(dir, `ud-grammar-${code}.json.gz`) : null;
  if (!f || !fs.existsSync(f)) { const g = { gap: "no_grammar", code, looked: f }; writers.set(code, g); return g; }
  const G = JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
  const W = { code, order: G.order ?? {}, forms: new Map(Object.entries(G.forms ?? {})), spaced: G.spaced !== false, giver: G.giver ?? null, sha256: G.sha256 ?? null, treebank: G.treebank ?? null };
  writers.set(code, W); return W;
}

const hasFeat = (row, kv) => String(row?.feats ?? "").split("|").includes(kv);
const kidsOf = (rows, id) => rows.filter((r) => r.head === id);
function subtree(rows, id) { const out = [], todo = [id]; while (todo.length) { const x = todo.pop(); const r = rows.find((q) => q.id === x); if (!r) continue; out.push(r); for (const k of kidsOf(rows, x)) todo.push(k.id); } return out; }

/** The clause's core around its predicate row `predId`: { pred, subj: [rows], obj: [rows], aux: [rows], neg: [rows] } chosen by deprel and UD feature. */
export function coreOf(rows, predId) {
  const pred = rows.find((r) => r.id === predId); if (!pred) return null;
  const kids = kidsOf(rows, predId), first = (rel) => kids.find((k) => String(k.deprel).split(":")[0] === rel) ?? null;
  const s = first("nsubj"), o = first("obj");
  return { pred, subj: s ? subtree(rows, s.id) : [], obj: o ? subtree(rows, o.id) : [], aux: kids.filter((k) => k.deprel === "aux"), neg: kids.filter((k) => hasFeat(k, "Polarity=Neg")), subjHead: s, objHead: o };
}

/** compose({ subj, pred, obj, aux, neg }) -> rows of ONE clause: each part is a list of source rows; the predicate's row heads the clause, the subject and object subtrees hang on it
 *  as nsubj and obj, auxiliaries and negation as their own relations. Ids are renumbered; a part's internal heads are kept. */
export function compose({ subj = [], pred, obj = [], aux = [], neg = [] }) {
  if (!pred) throw new TypeError("say-eot.compose: a clause needs a predicate row");
  const parts = [{ rows: [pred], role: "root" }, { rows: subj, role: "nsubj" }, { rows: obj, role: "obj" }, { rows: aux, role: "aux" }, { rows: neg, role: null }];
  const out = [], idOf = new Map(); let n = 0;
  for (const p of parts) for (const r of p.rows) { const key = p.role === "root" ? "pred" : `${p.role}:${r.id}:${out.length}`; n += 1; idOf.set(r, n); out.push({ ...r, id: n, _src: r, _part: p }); }
  const predNew = idOf.get(pred);
  for (const r of out) {
    const p = r._part, src = r._src;
    if (p.role === "root") { r.head = 0; r.deprel = "root"; }
    else {
      const inPart = p.rows.find((q) => q.id === src.head && q !== src); // a head inside the same part keeps its link
      if (inPart) r.head = idOf.get(inPart); else { r.head = predNew; if (p.role) r.deprel = p.role; }
    }
    delete r._src; delete r._part;
  }
  return out;
}

/** recordOf(rows, { text, language }) -> an EOTRich@1 meaning record, by khora's own toEot. */
export async function recordOf(rows, { text = null, language = "eng" } = {}) {
  const { E } = await kernel();
  const tokens = rows.map((r) => ({ id: r.id, form: r.form, lemma: r.lemma, upos: r.upos, xpos: r.xpos ?? "_", feats: r.feats ?? "_", head: r.head, deprel: r.deprel, deps: "_", misc: "_" }));
  return E.toEot({ tokens, lines: [], comments: [], multi: [], empty: [], sentId: null, text: text ?? tokens.map((t) => t.form).join(" ") }, { language });
}

/** write(record, W) -> { text, gaps }. Through the grammar's measured order and form table; English adds the kernel's measured irregular table and regular tail. */
export async function write(record, W) {
  if (!W || W.gap) return { text: null, gaps: [W ?? { gap: "no_grammar" }] };
  const { E, Z } = await kernel(), gaps = [];
  if (W.code === "eng") return { text: Z.realizeRecord(record, { forms: W.forms, params: W.order }), gaps, by: "khora kernel/eot-realize.js::realizeRecord" };
  const rows = E.annotationFromMeaning(record), order = E.linearize(rows, W.order), byKey = new Map(rows.map((r) => [r.key, r])), toks = [];
  for (const k of order) { const r = byKey.get(k); if (!r) continue; const f = W.forms.get(`${r.upos}|${r.lemma}|${Z.normFeats(r.feats)}`); if (f === undefined) gaps.push({ gap: "form_unattested", lemma: r.lemma, upos: r.upos }); toks.push(f ?? r.lemma); }
  return { text: toks.join(W.spaced ? " " : ""), gaps, by: "khora kernel annotationFromMeaning + linearize, the grammar's form table" };
}
