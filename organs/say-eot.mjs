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
import { createHash } from "node:crypto";
import { need } from "./outside.mjs";

// BY THE LOG (owner, 2026-12-25: "repos should never call each other and all just write to an instances shared pharos"). The three things the way back needs of the reader
// (rows put into a meaning record; a meaning record written through the grammar; rows made to agree with a new subject) are the reader's code. Where her step on a saying
// says where to ask (askBy), she loads none of it: she writes what she needs as an entry of her own and stops (Pending); the reader's step answers with an entry that rests
// on hers; her step is run again and goes on from the log. The same ask is written once for a saying. Where nobody said where to ask, the reader's kernel is taken from the
// kit she is handed, as before.
//   penelope.to_record { saying, doc, language }      → panini.record { ask, record }
//   penelope.to_say    { saying, record, language }   → panini.words  { ask, text, gaps }
//   penelope.to_agree  { saying, rows, subject, language } → panini.agreed { ask, rows, changed }
// An answer that is a refusal (`refused`) is thrown as the error it names, so the caller's own typed gap is written, as when the kernel itself threw.
export const ASK_KINDS = Object.freeze({ "penelope.to_record": "DEF·Ground", "penelope.to_say": "DEF·Ground", "penelope.to_agree": "DEF·Ground", "penelope.to_word_for": "DEF·Ground", "penelope.to_sense": "DEF·Ground", "penelope.to_look_up": "SIG·Ground" });
const ANSWERS = new Set(["panini.record", "panini.words", "panini.agreed", "panini.word_for", "panini.senses", "tekne.looked_up"]);
export class Pending extends Error { constructor() { super("waiting for the reader's answer on the log"); this.name = "Pending"; this.pending = true; } }
let ASK = null;
/** askBy({ P, h, saying }) says where to ask (her step on a saying); askBy(null) goes back to the kit. → how many asks are waiting, as a function */
export function askBy(where) {
  if (!where) { ASK = null; return () => 0; }
  const { P, h, saying } = where, asks = new Map(), answers = new Map();
  for (const e of P.entries(h)) { if (ASK_KINDS[e.kind] && e.body.saying === saying) asks.set(e.addr, e.id); else if (ANSWERS.has(e.kind)) answers.set(e.body.ask, e.body); }
  ASK = { P, h, saying, asks, answers, waiting: 0 }; const mine = ASK; return () => mine.waiting;
}
function ask(kind, body) {
  const { P, h, saying, asks, answers } = ASK, addr = `ask:${saying}:${createHash("sha256").update(P.canonical([kind, body])).digest("hex").slice(0, 32)}`;
  let id = asks.get(addr);
  if (id) { const a = answers.get(id); if (a) { if (a.refused) throw new Error(String(a.refused)); return structuredClone(a); } }
  else { for (const [k, cell] of Object.entries(ASK_KINDS)) if (!P.hasKind(h, k)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${k}`, body: { name: k, cell } }); id = P.weave(h, { cell: ASK_KINDS[kind], kind, addr, of: [saying], body: { saying, ...body } }).id; asks.set(addr, id); }
  ASK.waiting++; throw new Pending();
}

let K = null;
async function kernel() {
  if (K) return K;
  const [E, Z, PS] = await Promise.all([need("eotRich"), need("eotRealize"), need("priorSource")]);
  K = { E, Z, PS }; return K;
}
const writers = new Map();
/** loadWriter(code) -> { code, order, forms, spaced, giver, sha256 } | { gap: "no_grammar", code, looked } */
export async function loadWriter(code = "eng") {
  if (writers.has(code)) return writers.get(code);
  const dir = ASK ? process.env.KHORA_PRIORS_DIR ?? null : (await kernel()).PS.priorsHome().dir, f = dir ? path.join(dir, `ud-grammar-${code}.json.gz`) : null; // by the log she loads no door to the priors: the folder is the one she is handed
  if (!f || !fs.existsSync(f)) { const g = { gap: "no_grammar", code, looked: f }; writers.set(code, g); return g; }
  const G = JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
  const W = { code, order: G.order ?? {}, pairs: G.pairs ?? null, context: G.context ?? null, constructions: G.constructions ?? null, grammarGaps: G.gaps ?? [], forms: new Map(Object.entries(G.forms ?? {})), spaced: G.spaced !== false, giver: G.giver ?? null, sha256: G.sha256 ?? null, treebank: G.treebank ?? null };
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

const featOf = (row, name) => String(row?.feats ?? "").split("|").map((kv) => kv.split("=")).find((x) => x[0] === name)?.[1] ?? null;
// A WORD OF HERS: one she put into a told clause, or whose marks she changed. Every other word of it stands as the teller wrote it, and is written so; the grammar is asked only for the form of hers
const MADE = "Made=Yes", made = (r) => { r.misc = MADE; return r; }, madeWhere = (rows, was) => { for (const r of rows) { const w = was.get(r.id); if (!w || w.feats !== r.feats || w.lemma !== r.lemma) made(r); } return rows; }, asWas = (rows) => new Map(rows.map((r) => [r.id, { feats: r.feats, lemma: r.lemma }]));
const rowsOfRecord = (rec) => rec.surface.lines.map((l) => l.split("\t")).filter((c) => c.length >= 8 && !c[0].includes("-") && !c[0].includes(".") && c[0][0] !== "#").map((c) => ({ id: +c[0], form: c[1], lemma: c[2], upos: c[3], xpos: c[4], feats: c[5], head: +c[6], deprel: c[7], ...(c[9] === MADE ? { misc: MADE } : {}) }));

/** turned(rows, W) -> rows with the one speaking and the one spoken to changed about ("I am tired", said back by her, is "You are tired"): the reader's own turnPersons */
export async function turned(rows, W) {
  if (!W?.constructions) return { rows: null, gaps: [{ gap: "no_constructions", language: W?.code ?? null }] };
  if (ASK) { const a = ask("penelope.to_agree", { rows, turn: true, language: W.code }); return a.turned ? { rows: a.rows, gaps: [] } : { rows: null, gaps: [{ gap: "whose_i_is_unturned", why: "this reader does not turn persons" }] }; }
  const out = rows.map((r) => ({ ...r })); (await kernel()).Z.turnPersons(out, W.constructions); return { rows: out, gaps: [] };
}
/** standsFor(language, said, held) -> what a saying stands for by the dictionary's explanations, as nameless nodes (panini reader/organs/stands-for.mjs), looked for among what is handed in (stands-against.mjs); null where it is no entry */
/** lookUp(phrase) -> { told, phrase } what stands around it on the pages that hold it | null: where nobody on this log looks things up, or it was refused. ONLY THE PHRASE is on the ask (the owner's yes, 2026-12-30) */
export const lookUp = (phrase) => { if (!ASK || !ASK.P.hasKind(ASK.h, "tekne.looked_up")) return null; try { const a = ask("penelope.to_look_up", { phrase }); return a.told ? { told: a.told, phrase: a.phrase } : null; } catch (e) { if (e?.pending) throw e; return null; } };
export const standsFor = (language, said, held, { dative = [], wished = [], found = null } = {}) => { if (!ASK || !held.against.length) return null; const { P, h } = ASK; return ask("penelope.to_sense", { language, said, words: [], ...(dative.length ? { dative } : {}), ...(wished.length ? { wished } : {}), ...(found ? { told: found.told, phrase: found.phrase } : {}), stands: P.putBlob(h, Buffer.from(JSON.stringify(held))) }).stands ?? null; };
/** sensesOf(language, words) -> { senses } the dictionary's of each, by the reader's answer on the log */
export const sensesOf = (language, words) => { if (!ASK) return null; const { P, h } = ASK, a = ask("penelope.to_sense", { language, words, meaning: true }); return a.senses ? JSON.parse(P.getBlob(h, a.senses).toString("utf8")) : null; };
/** wordFor(language, said) -> what the reader's dictionary says the saying is, and the words this language has for a move of hers. Off the log only */
export const wordFor = (language, said) => (ASK ? ask("penelope.to_word_for", { language, said }) : { gap: "no_reply_words", language });

/** deny(rows, C, code) -> gaps: the clause is denied the way this language usually denies one (its measured constructions). Rows are added in place */
export function deny(rows, C, code = null) {
  const D = C?.deny, base = (r) => String(r.deprel).split(":")[0], Pn = rows.find((r) => r.deprel === "root" || r.head === 0), kids = rows.filter((r) => r.head === Pn.id); if (!D) return [{ gap: "no_denial_measured", language: code }];
  const carried = kids.some((k) => ["aux", "cop"].includes(base(k)));
  if (Pn.upos === "VERB" && !carried && D.support && featOf(Pn, "VerbForm") === "Fin") { rows.push(made({ id: rows.length + 1, form: D.support.lemma, lemma: D.support.lemma, upos: "AUX", xpos: "_", feats: Pn.feats, head: Pn.id, deprel: "aux" })); Pn.feats = D.support.verbFeats || "_"; made(Pn); }
  // what the clause already carries of the denial is not put in again (French "ne" beside a denied subject: only "pas" is missing); a clause that carries all of it is denied already, and a second denial would say another thing
  const there = kids.filter((k) => featOf(k, "Polarity") === "Neg").map((k) => String(k.lemma).toLowerCase()), missing = D.words.filter((w) => !there.includes(String(w.lemma).toLowerCase())); if (!missing.length) return [{ gap: "denied_already", language: code }];
  // a denying word that is an auxiliary (the grammar's `bears`) takes the person and number the clause was told in, and what it denies goes into the form it has there. A tense never met so is not guessed
  const bearer = D.bears && missing.some((w) => w.upos === "AUX") ? [...kids.filter((k) => ["aux", "cop"].includes(base(k))), Pn].find((r) => featOf(r, "VerbForm") === "Fin") ?? null : null, at = (bearer && D.bears[base(bearer) === "cop" ? "cop" : "verb"]) ?? {}, bore = bearer && Object.keys(at).length ? { feats: bearer.feats } : null;
  if (bore) { const own = at[`${featOf(bearer, "Mood") ?? ""}|${featOf(bearer, "Tense") ?? ""}`], under = own ?? at["|"], pass = featOf(bearer, "Voice") === "Pass" && !String(under).includes("Voice=Pass"); if (under === undefined || pass) return [{ gap: "no_form_under_denial", language: code, mood: featOf(bearer, "Mood"), tense: featOf(bearer, "Tense"), voice: featOf(bearer, "Voice") }];
    const as = under.replace("Number=*", `Number=${featOf(bearer, "Number") ?? "Sing"}`); if (as !== bearer.feats) { bearer.feats = as || "_"; made(bearer); } }
  const marks = (w) => (bore && w.upos === "AUX" ? String(w.feats || "_").split("|").map((kv) => { const k = kv.split("=")[0], v = ["Person", "Number"].includes(k) ? featOf(bore, k) : null; return v ? `${k}=${v}` : kv; }).join("|") : w.feats || "_");
  for (const w of missing) rows.push(made({ id: rows.length + 1, form: w.lemma, lemma: w.lemma, upos: w.upos, xpos: "_", feats: marks(w), head: Pn.id, deprel: w.deprel })); return [];
}

/** saidOf(rule, fact, W) -> { rows, gaps }: A RULE'S PREDICATE SAID OF THE ONE A FACT IS ABOUT, as one new clause (every man is mortal + Socrates is a man -> Socrates is mortal).
 *  The rule's subject is taken out and the fact's subject put in its place. What the language then requires is taken from its grammar's MEASURED constructions (the reader's
 *  kernel learnConstructions), never typed here: the words that agree with the new subject are given the features they usually carry beside such a subject; a denial that
 *  stood on the subject taken out (no reptile ...) is said on the clause, the way this language usually denies a clause; and a predicate noun whose number changed gets the
 *  determiner such a noun usually has. A grammar with no constructions is the typed gap `no_constructions`: the clause is still returned, unagreed, and says so. */
export async function saidOf(rule, fact, W) {
  const gaps = [], R = rowsOfRecord(rule), F = rowsOfRecord(fact), base = (r) => String(r.deprel).split(":")[0];
  const rp = R.find((r) => r.head === 0), fp = F.find((r) => r.head === 0), rs = rp && R.find((r) => r.head === rp.id && base(r) === "nsubj"), fs_ = fp && F.find((r) => r.head === fp.id && base(r) === "nsubj");
  if (!rs || !fs_) return { rows: null, gaps: [{ gap: "no_subject_read", in: !rs ? "rule" : "fact" }] };
  const gone = subtree(R, rs.id), goneIds = new Set(gone.map((r) => r.id)), put = subtree(F, fs_.id).sort((a, b) => a.id - b.id), keep = R.filter((r) => !goneIds.has(r.id) && r.upos !== "PUNCT");
  const denied = gone.some((r) => featOf(r, "Polarity") === "Neg" || featOf(r, "PronType") === "Neg"); // a denial carried by the subject taken out: read from the reader's features, not from a word
  const rows = [], idOf = new Map(); for (const r of put) { idOf.set(`f${r.id}`, rows.length + 1); rows.push({ ...r, _k: `f${r.id}` }); } for (const r of keep) { idOf.set(`r${r.id}`, rows.length + 1); rows.push({ ...r, _k: `r${r.id}` }); }
  for (const r of rows) { const fromFact = r._k[0] === "f", old = r.id; r.id = idOf.get(r._k);
    if (fromFact) { if (old === fs_.id) { r.head = idOf.get(`r${rp.id}`); r.deprel = "nsubj"; } else r.head = idOf.get(`f${r.head}`); } else r.head = r.head === 0 ? 0 : idOf.get(`r${r.head}`) ?? idOf.get(`r${rp.id}`);
    delete r._k; }
  const C = W?.constructions, subj = idOf.get(`f${fs_.id}`), pred = idOf.get(`r${rp.id}`);
  if (!C) { gaps.push({ gap: "no_constructions", language: W?.code ?? null }); return { rows, gaps }; }
  // THE TELLER'S OWN AGREEMENT IS THE WITNESS. Where the word that carried the finite marks in the told clause ("is" in "Socrates is a man") shows a value the reader
  // gave the subject differently (an unmet name read by its ending), the told sentence is how the teller wrote it: the subject takes the told value, and it is said.
  { const told = [fp, ...F.filter((r) => r.head === fp.id && ["aux", "cop"].includes(base(r)))].find((r) => featOf(r, "VerbForm") === "Fin"), S = rows.find((r) => r.id === subj);
    if (told && S) { const pairs = String(S.feats || "_").split("|").filter((x) => x.includes("=")).map((x) => x.split("=")), fixed = [];
      for (const kv of pairs) { const v = featOf(told, kv[0]); if (v && v !== kv[1]) { fixed.push({ feature: kv[0], read: kv[1], told: v }); kv[1] = v; } }
      if (fixed.length) { S.feats = pairs.map((kv) => kv.join("=")).join("|"); if (fixed.some((x) => x.feature === "Number" && x.told === "Sing")) S.lemma = S.form; /* one, and told so: the word as it was written is its singular, and the dictionary form read off it as a plural ("sócrate") was part of the same misreading */ gaps.push({ gap: "subject_read_against_told_agreement", word: S.lemma, fixed }); } } }
  const before = new Map(rows.map((r) => [r.id, r.feats])); let changed;
  if (ASK) { const a = ask("penelope.to_agree", { rows, subject: subj, language: W.code }); rows.splice(0, rows.length, ...a.rows); changed = a.changed; } // the reader agrees them by its own measured constructions, and says which it changed
  else changed = (await kernel()).Z.agreeFrom(rows, subj, C);
  // A MARK THE TOLD WORD DID NOT CARRY IS NOT PUT ON IT: "warm" in "Kein Reptil ist warm" was told with no case and no gender, and takes none from a new subject. Agreement changes the value of a mark that is there
  for (const c of changed) { const r = rows.find((x) => x.id === c.id), was = before.get(c.id); if (!r || was === undefined || was === r.feats) continue; const had = new Set(String(was || "_").split("|").map((kv) => kv.split("=")[0])), kept = String(r.feats || "_").split("|").filter((kv) => had.has(kv.split("=")[0])); r.feats = kept.length ? kept.join("|") : was; if (r.feats !== was) made(r); }
  for (const c of changed) if (c.assumed) gaps.push({ gap: "agreement_assumed", word: rows.find((r) => r.id === c.id)?.lemma ?? null, features: c.assumed, why: "the new subject does not carry these; the usual value beside a subject of its class was written (a name ending in ? has no usual value and was left as it stood)" });
  // a predicate noun whose number changed: the determiner such a noun usually has, or none
  const P = rows.find((r) => r.id === pred);
  { const was = featOf({ feats: before.get(pred) }, "Number"), now = featOf(P, "Number"), then = C.caseBy?.[`${P.upos}|${was}`], to = C.caseBy?.[`${P.upos}|${now}`]; if (was !== now && then && to && then !== to && featOf(P, "Case") === then) { P.feats = P.feats.split("|").map((kv) => (kv === `Case=${then}` ? `Case=${to}` : kv)).join("|"); made(P); } } // told in the case several usually stand in; said of one, it goes into the case one usually stands in
  if (P.upos === "NOUN" && featOf(P, "Number") !== featOf({ feats: before.get(pred) }, "Number")) { const own = fp.upos === "NOUN" && featOf(fp, "Number") === featOf(P, "Number") ? { det: F.find((r) => r.head === fp.id && base(r) === "det") ?? null } : null; // how THIS teller says a kind of one ("Sócrates es un hombre") comes before how the language mostly does
    const b = own ? { rate: own.det ? 1 : 0, det: own.det && { lemma: own.det.lemma, upos: own.det.upos, feats: featOf(P, "Gender") ? String(own.det.feats).replace(/Gender=[^|]+/, `Gender=${featOf(P, "Gender")}`) /* regex-ok: a feature column */ : own.det.feats } } : C.bare?.[featOf(P, "Number") ?? ""], has = rows.find((r) => r.head === pred && base(r) === "det");
    if (b && b.rate > 0.5 && !has && b.det) rows.push(made({ id: rows.length + 1, form: b.det.lemma, lemma: b.det.lemma, upos: b.det.upos, xpos: "_", feats: b.det.feats || "_", head: pred, deprel: "det" }));
    else if (b && b.rate <= 0.5 && has) { const at = rows.indexOf(has); rows.splice(at, 1); const gone2 = has.id; for (const r of rows) { if (r.id > gone2) r.id -= 1; if (r.head > gone2) r.head -= 1; } } }
  if (denied) gaps.push(...deny(rows, C, W.code));
  return { rows, gaps, changed };
}

/** concludeOf({ premises, about, reach, language, W }) -> { text, record, gaps }: THE CONCLUSION OF A CHAIN OF KINDS, SAID AS ONE SENTENCE in the language it was told in.
 *  `premises` are the meaning records an inference rests on (janus names them); `about` is the lemma of the one asked about and `reach` the lemma of what was asked of it
 *  (both read off `asked`, the question's record, when that is handed in instead).
 *  Starting from the premise said of that one, each rule whose kind is what was last said of it is applied in turn (saidOf), until what was asked is reached. The sentence is
 *  written from the last clause's meaning through the grammar (write). If the chain does not reach what was asked, nothing is said: the typed gap `chain_not_walked`.
 *  WHAT WAS ASKED IS THE DOING AND THOSE IN IT. Until 2026-12-31 only the doing and its subject were looked at, so "Paul worked before Hugo" was said in answer to whether he worked before
 *  Nora: one of the two tellings the proof rests on, and not what was proved. Now each one the question names beside the doing has to be in the clause said, or nothing is (`not_what_was_asked`). */
export async function concludeOf({ premises, about = null, reach = null, asked = null, language = "eng", W }) {
  if (asked) { const q = rowsOfRecord(asked), qp = q.find((r) => r.head === 0), qs = qp && q.find((r) => r.head === qp.id && String(r.deprel).split(":")[0] === "nsubj"); reach = reach ?? qp?.lemma ?? null; about = about ?? qs?.lemma ?? null; } // what was asked, and of whom, read off the question's own record
  const IN_IT = new Set(["obj", "iobj", "obl", "nmod"]), OPEN = new Set(["PRON", "DET"]); // the relations that put another in the doing; a pronoun or an asking word names no one to look for
  const low = (x) => String(x ?? "").toLowerCase(), base = (r) => String(r.deprel).split(":")[0], rootOf = (rows) => rows.find((r) => r.head === 0), subjOf = (rows) => { const p = rootOf(rows); return p ? rows.find((r) => r.head === p.id && base(r) === "nsubj") ?? null : null; };
  const all = premises.map((rec) => ({ rec, rows: rowsOfRecord(rec) })).filter((x) => rootOf(x.rows)), gaps = [], subj = (x) => low(subjOf(x.rows)?.lemma);
  // a language that leaves the subject to the verb ("¿Estoy cansado?"): what was told with none written either, and says what was asked, is the one told of it
  let cur = about ? all.find((x) => subj(x) === low(about)) : all.find((x) => !subjOf(x.rows) && low(rootOf(x.rows).lemma) === low(reach)); if (!cur) return { text: null, record: null, gaps: [{ gap: "chain_not_walked", why: "no premise is said of the one asked about" }] };
  const used = new Set([cur]); let rec = cur.rec, said = low(rootOf(cur.rows).lemma), steps = 0;
  while (said !== low(reach)) { const rule = all.find((x) => !used.has(x) && subjOf(x.rows) && subj(x) === said); if (!rule) return { text: null, record: null, gaps: [...gaps, { gap: "chain_not_walked", why: `no rule about ${said}` }] };
    used.add(rule); const made = await saidOf(rule.rec, rec, W); gaps.push(...made.gaps); if (!made.rows) return { text: null, record: null, gaps };
    rec = await recordOf(made.rows, { language }); said = low(rootOf(made.rows).lemma); steps++; }
  if (!steps) {
    // WHAT WAS TOLD UNDER A CONDITION, now told outright: the clause with the clauses hung on it (the condition) taken off. Read from the relation the reader gives
    // (advcl), in any language; with nothing hung on it, what was asked is what was told, and that is what she says,
    // written from its meaning like any other (2026-12-29: a typed frame said it for her until then).
    const root = rootOf(cur.rows), hung = cur.rows.filter((r) => r.head === root.id && base(r) === "advcl");
    const off = new Set(hung.flatMap((h) => subtree(cur.rows, h.id).map((r) => r.id))), kept = cur.rows.filter((r) => !off.has(r.id) && r.upos !== "PUNCT").sort((a, b) => a.id - b.id), no = new Map(kept.map((r, i) => [r.id, i + 1]));
    rec = await recordOf(kept.map((r) => ({ ...r, id: no.get(r.id), head: r.head === 0 ? 0 : no.get(r.head) ?? no.get(root.id) })), { language });
  }
  // HOW THE ASKER WROTE IT IS A WITNESS TOO. "¿Mara es roja?" shows what Mara is taken for, which no telling had shown ("Mara es un reptil"), and "¿Luna es un animal?" shows how one of that kind is said.
  // Where the clause reached says the same thing of the same one, its predicate takes the class and the agreeing marks the question gave it, and the determiner it was asked with.
  if (asked && steps) { const q = rowsOfRecord(asked), qp = rootOf(q), rows = rowsOfRecord(rec), P = rootOf(rows), detOf = (rs, p) => rs.find((r) => r.head === p.id && base(r) === "det") ?? null;
    if (qp && P && low(qp.lemma) === low(P.lemma) && low(subjOf(q)?.lemma) === low(subjOf(rows)?.lemma) && qp.upos !== "VERB" && P.upos !== "VERB") { const was = asWas(rows), d = detOf(q, qp);
      P.upos = qp.upos; P.feats = qp.feats;
      const has = detOf(rows, P), plain = d && !["Int", "Neg"].includes(featOf(d, "PronType")); if (plain && has && (has.lemma !== d.lemma || has.feats !== d.feats)) { has.lemma = d.lemma; has.upos = d.upos; has.feats = d.feats; made(has); } // "una flor", where the word told of several was read as another gender
      if (plain && !has) rows.push(made({ id: rows.length + 1, form: d.lemma, lemma: d.lemma, upos: d.upos, xpos: "_", feats: d.feats, head: P.id, deprel: "det" }));
      if (rows.length > was.size || rows.some((r) => r.feats !== was.get(r.id).feats || r.lemma !== was.get(r.id).lemma)) { if (P.feats !== was.get(P.id).feats) made(P); gaps.push({ gap: "said_as_asked", word: P.lemma }); rec = await recordOf(rows, { language }); } } }
  if (asked) { const there = new Set(rowsOfRecord(rec).map((r) => low(r.lemma))), q = rowsOfRecord(asked), lost = q.filter((r) => IN_IT.has(base(r)) && !OPEN.has(r.upos) && !there.has(low(r.lemma)) && !q.some((k) => k.head === r.id && String(featOf(k, "PronType") ?? "").split(",").includes("Int")));
    if (lost.length) return { text: null, record: null, gaps: [...gaps, { gap: "not_what_was_asked", without: lost.map((r) => r.lemma) }] }; }
  // SAID BACK BY HER, the teller's "I" is "you" and their "you" is "I"
  { const rows = rowsOfRecord(rec); if (rows.some((r) => ["1", "2"].includes(featOf(r, "Person")))) { const was = asWas(rows), t = await turned(rows, W); if (!t.rows) return { text: null, record: null, gaps: [...gaps, ...t.gaps] }; rec = await recordOf(madeWhere(t.rows.map((r) => ({ ...r, misc: rows.find((x) => x.id === r.id)?.misc })), was), { language }); } }
  const closing = [...String(cur.rec.surface?.text ?? "").trim()].at(-1); rec.surface.text = `${rec.surface.text ?? ""}${closing ?? ""}`; // the new sentence closes as the told premise did (a statement's own stop in that script)
  const out = await write(rec, W, { met: true }); return { text: out.text, record: rec, gaps: [...gaps, ...out.gaps.filter((g) => g.gap === "form_unattested")] };
}

/** recordOf(rows, { text, language }) -> an EOTRich@1 meaning record, by khora's own toEot. */
export async function recordOf(rows, { text = null, language = "eng" } = {}) {
  const tokens = rows.map((r) => ({ id: r.id, form: r.form, lemma: r.lemma, upos: r.upos, xpos: r.xpos ?? "_", feats: r.feats ?? "_", head: r.head, deprel: r.deprel, deps: "_", misc: r.misc ?? "_" }));
  const lines = tokens.map((t) => [t.id, t.form, t.lemma, t.upos, t.xpos, t.feats, t.head, t.deprel, t.deps, t.misc].join("\t")); // the clause's own rows go with it, so a clause made here can be built on again
  const doc = { tokens, lines, comments: [], multi: [], empty: [], sentId: null, text: text ?? tokens.map((t) => t.form).join(" ") };
  if (ASK) return ask("penelope.to_record", { doc, language }).record;
  return (await kernel()).E.toEot(doc, { language });
}

/** write(record, W) -> { text, gaps }. Through the grammar's measured order and form table; English adds the kernel's measured irregular table and regular tail. */
export async function write(record, W, { met = false } = {}) { // met: the clause was told, but for the words marked as hers; the told ones keep the form they were told in
  if (!W || W.gap) return { text: null, gaps: [W ?? { gap: "no_grammar" }] };
  const NO_LEMMAS = "not written: this language's grammar was learned from sentences with no dictionary forms, so it cannot tell which word a meaning names";
  if (ASK) { const a = ask("penelope.to_say", { record, language: W.code, ...(met ? { met: true } : {}) }); // the reader writes it through its own grammar file; its gaps begin with the grammar's own, in order
    if (a.text == null && a.gaps.some((g) => g.gap === "treebank_has_no_lemmas")) return { text: null, gaps: a.gaps, by: NO_LEMMAS };
    return { text: a.text, gaps: a.gaps, by: "the reader's kernel/eot-realize.js::realizeRecord: the grammar's measured order, its form table, and the patterns measured from that table for a form it never attested" }; }
  const { Z } = await kernel(), gaps = [...(W.grammarGaps ?? [])];
  if (gaps.some((g) => g.gap === "treebank_has_no_lemmas")) return { text: null, gaps, by: NO_LEMMAS };
  const text = Z.realizeRecord(record, { forms: W.forms, params: W.order, pairs: W.pairs, context: W.context, spaced: W.spaced, gaps, met });
  return { text, gaps, by: "the reader's kernel/eot-realize.js::realizeRecord: the grammar's measured order, its form table, and the patterns measured from that table for a form it never attested" };
}
