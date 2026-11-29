// organs/derive-say.mjs — THE MOUTH WITHOUT A MODEL: say what follows, in words the record never wrote.
//
// The three bodies, as one pass (the Isthmus, THE-ISTHMUS.md, joined at last for this one path):
//
//   khora   DIFFERENTIATES  reads each premise sentence through its UD parser (claim-realize.js claimFromSentence)
//                           into a claim whose arguments are BYTE SPANS of the sentence; lands them on the ledger
//                           (hyperlexicon.hear) with their addresses and one witness per sentence.
//   janus   RELATES         the derivation floor (derivation.js, floor 6) closes the premises under a relation a GIVER
//                           declared composable, with provenance to bytes. It is a FILTER, not a generator: it can
//                           only reach what the declared closure reaches, and a candidate declaration yields nothing.
//   penelope GENERATES      this file. It turns a derived note into a clause: the subject and object are COPIED spans
//                           (each addressed), the verb form is REALIZED by the grammar (eot-realize.realizeToken over
//                           the parser's own attested forms), the ORDER is read off the premise's own arcs. Then it
//                           holds the sentence to six gates; a sentence that fails one is refused with its type, never shown.
//
// WHAT IT CLAIMS, AND WHAT IT DOES NOT. It says a PROPOSITION the source never stated ("A succeeded C" from "A succeeded B"
// and "B succeeded C") in a SENTENCE the source never wrote. It does not originate a fact: the closure is licensed by a named
// giver and is a subset of the plain transitive closure. It does not generate free prose: the clause is the core of a parsed
// premise (subject, predicate, object) with its other material (obliques, adjuncts) NOT carried, disclosed as `omitted`.
// Identity of the ends is the ledger's face (the head token's form): a string stand-in for a referent, so a mention that
// needs a bridge (a pronoun, a nickname) is a typed gap `no_referent_bridge`, never joined. English only: another language
// is a typed gap `no_codec` (no parser, no attested forms), never English by default (THE LAW OF TEXT).
//
// NO MODEL: nothing here makes a network request. A test counts every door's requests with a stub and asserts zero.
//
// THE GATES (each a refusal type when it fails):
//   relation_unheard no premise states the declared relation (the reader may have lemmatized it differently)
//   vetoed           the premises REFUTE the declared closure (a cycle, a uniqueness break): nothing is composed over it
//   no_licence       no GIVEN declaration for the relation → the closure is a measured zero (candidates yield nothing)
//   not_in_closure   the product is not in the plain transitive closure (naiveJoin): the circuit claimed a power it lacks
//   not_net_new      the product's triple, or the sentence, is one a premise already holds
//   tense_mismatch   the premises' verb forms differ: no time frame is on the record to compose across
//   form_unattested  the grammar cannot regenerate the premises' own verb form from lemma + a tense bundle
//   not_recovered    the sentence, read back by the same parser, does not recover the product's predicate and ends
//   not_addressed    a copied span does not slice back to its bytes in its source sentence
//   wall_leak        a premise's witnesses changed, or the product carries witnesses (it must stand on its premises alone)
//
// Pure of side effects but for reading priors from the khora checkout (kernel-reach). Selftest in the .test.mjs.
import fs from "node:fs";
import { kernelImport, kernelPath } from "../../pharos/lib/reach.mjs";

export const DERIVE_SAY_SCHEMA = "DeriveSay@1";

const ENC = new TextEncoder();
const bytesBefore = (text, utf16Index) => ENC.encode(text.slice(0, utf16Index)).length;
const sliceBytes = (text, from, to) => new TextDecoder().decode(ENC.encode(text).subarray(from, to));
const addr = (src, from, to) => `${src}#b${from}-${to}`;
// The address grammar is `<source>#b<from>-<to>`; reading it back is parsing an id, not language.
function parseAddress(a) {
  const h = String(a).lastIndexOf("#b");
  if (h < 0) return null;
  const rest = String(a).slice(h + 2), dash = rest.indexOf("-");
  const from = Number(rest.slice(0, dash)), to = Number(rest.slice(dash + 1));
  return Number.isInteger(from) && Number.isInteger(to) ? { src: String(a).slice(0, h), from, to } : null;
}

let LOADED = null;
/** Load the khora organs through the one reach; absence is typed (KernelAbsentError, code khora-absent). */
export async function loadKhora() {
  if (LOADED) return LOADED;
  const [CR, P, TL, HLM, DV, DECL, RZ] = await Promise.all([
    kernelImport("zenodotus", "native/organs/claim-realize.js"),
    kernelImport("zenodotus", "native/adapters/text/english-parser.js"),
    kernelImport("zenodotus", "native/kernel/task-log.js"),
    kernelImport("zenodotus", "native/organs/hyperlexicon.js"),
    kernelImport("zenodotus", "native/organs/derivation.js"),
    kernelImport("zenodotus", "native/interpretation/declarations.js"),
    kernelImport("zenodotus", "native/kernel/eot-realize.js"),
  ]);
  const priorPath = kernelPath("janus", "priors/parser-eng-ewt.json");
  const priorJson = JSON.parse(fs.readFileSync(priorPath, "utf8"));
  const model = P.loadModel(priorJson);
  const hl = HLM.makeHyperlexicon(TL);
  const deriv = DV.makeDerivation({ hl, taskLog: TL });
  LOADED = { CR, P, TL, hl, deriv, DV, DECL, RZ, model, forms: CR.formsFromParserLexicon(model), priorJson, priorPath };
  return LOADED;
}

/** Has the reader's prior ever seen this token? (lexicon keys are "form|UPOS"; both cases are checked.) */
export function seenByReader(K, token) {
  const keys = Object.keys(K.priorJson?.lexicon?.form ?? {});
  const lo = String(token).toLowerCase();
  return keys.some((k) => { const f = k.slice(0, k.lastIndexOf("|")); return f === token || f.toLowerCase() === lo; });
}

// TENSE IS READ OFF THE SURFACE FORM, never off the tagger's features (khora's claim-realize says the same: its tagger gives "_" for
// "followed" and a passive participle for "led"). The grammar must REGENERATE the premise's own attested verb form from the lemma and
// one bundle of a closed set; the first bundle that does is the clause's tense class. None does → `form_unattested`, never a guess.
const TENSE_BUNDLES = ["Tense=Past|VerbForm=Fin", "Number=Sing|Person=3|Tense=Pres|VerbForm=Fin", "Tense=Pres|VerbForm=Fin", "Tense=Past|VerbForm=Part", "Tense=Past|VerbForm=Part|Voice=Pass", "VerbForm=Ger"];
export function tenseClassOf(K, lemma, form) {
  for (const b of TENSE_BUNDLES) {
    const feats = K.RZ.normFeats(b);
    if (K.RZ.realizeToken({ upos: "VERB", lemma, feats }, K.forms) === form) return { bundle: b, feats };
  }
  return null;
}

const headOf = (rows, spanFrom, spanTo, text, deprelName, rootId) =>
  rows.find((r) => r.head === rootId && r.deprel.split(":")[0] === deprelName && r.at >= spanFrom && r.at < spanTo) ?? null;

/** READ: one sentence → one premise, or a typed refusal. Nothing is guessed: a clause the parser does not trust is refused. */
export function readPremise(K, text, index) {
  const src = `sent:${index}`;
  const claim = K.CR.claimFromSentence(text, addr(src, 0, ENC.encode(text).length), { model: K.model });
  if (!claim) return { refused: { type: "unreadable", index, why: "no verbal root: the parser found no predicate" } };
  if (claim.untrusted) return { refused: { type: "unreadable", index, why: claim.why } };
  if (claim.voice !== "active") return { refused: { type: "passive_not_composed", index, why: "a passive clause is not read as the relation's own direction here" } };
  if (!claim.subj || !claim.obj) return { refused: { type: "not_binary", index, why: "the clause has no subject and object pair" } };
  const root = claim.rows.find((r) => r.at === claim.pred.at && r.lemma === claim.pred.lemma);
  const sRow = headOf(claim.rows, claim.subj.from, claim.subj.to, text, "nsubj", root.id);
  const oRow = headOf(claim.rows, claim.obj.from, claim.obj.to, text, "obj", root.id);
  if (!sRow || !oRow) return { refused: { type: "not_binary", index, why: "the argument heads were not found in the clause's own arcs" } };
  const sb = [bytesBefore(text, claim.subj.from), bytesBefore(text, claim.subj.to)];
  const ob = [bytesBefore(text, claim.obj.from), bytesBefore(text, claim.obj.to)];
  const lastPunct = [...claim.rows].reverse().find((r) => r.upos === "PUNCT");
  return {
    premise: {
      index, text, src, claim, root,
      verb: claim.pred.lemma, verbForm: claim.pred.form, verbFeats: root.feats ?? "",
      subjText: claim.subj.text, objText: claim.obj.text,
      subjFace: sRow.form.toLowerCase(), objFace: oRow.form.toLowerCase(),
      subjSpan: { at: addr(src, sb[0], sb[1]), text: claim.subj.text, role: "end1", from: sb[0], to: sb[1] },
      objSpan: { at: addr(src, ob[0], ob[1]), text: claim.obj.text, role: "end2", from: ob[0], to: ob[1] },
      // ORDER is read off this clause's own arcs: which of subject, predicate, object comes first in the source clause.
      order: [["S", claim.subj.from], ["V", claim.pred.at], ["O", claim.obj.from]].sort((a, b) => a[1] - b[1]).map((x) => x[0]),
      punct: lastPunct ? lastPunct.form : ".",
      omittedForms: claim.rows.filter((r) => r.at < claim.subj.from || (r.at >= claim.subj.to && r.at < claim.pred.at) || (r.at > claim.pred.at && (r.at < claim.obj.from || r.at >= claim.obj.to)))
        .filter((r) => r.upos !== "PUNCT").map((r) => r.form),
    },
  };
}

const sourceSet = (log, hl) => hl.foldNotes(log).map((n) => ({ id: n.id, witnesses: [...(n.witnesses ?? [])].sort(), spans: (n.spans ?? []).map((s) => s.at).sort() }));

/**
 * deriveSay({ sentences, relation, giver, floor, maxSteps }) → { said, refused, withheld, vetoed, premises, ... }
 *   sentences  the premise sentences, each read on its own (one source each)
 *   relation   the verb LEMMA the giver declares composable ("succeed"); other relations are heard and never composed
 *   giver      who vouches the closure; null is the measured-zero control (a candidate yields nothing)
 *   shape      WHAT THE GIVER CLAIMS the relation is: "adjacency" (default; the closure of an ordered, 1:1 succession, so the kernel
 *              also refutes it where the premises break uniqueness or loop) or "transitive" (a bare transitive relation: only a loop
 *              refutes it). The default is the one DS-1 ran; the giver chooses, never this file.
 */
export async function deriveSay({ sentences, relation, giver = null, shape = "adjacency", floor = { sources: 1, instruments: 0 }, maxSteps = 24, lang = "en", K = null } = {}) {
  if (lang !== "en") return { schema: DERIVE_SAY_SCHEMA, said: [], refused: [{ type: "no_codec", lang, why: `no parser and no attested forms for "${lang}": a language with no codec is a typed gap, never English by default` }], withheld: [], vetoed: [], premises: [] };
  K = K ?? await loadKhora();
  const refused = [], premises = [];
  (sentences ?? []).forEach((t, i) => { const r = readPremise(K, t, i); if (r.refused) refused.push(r.refused); else premises.push(r.premise); });

  // A declared relation no premise states is a hole to NAME, not a quiet zero (the reader may have lemmatized it differently).
  if (premises.length && !premises.some((p) => p.verb === relation)) refused.push({ type: "relation_unheard", relation, why: `no premise states "${relation}"; the premises' predicates are: ${[...new Set(premises.map((p) => p.verb))].join(", ")}` });

  // LAND — each premise is a hearing with one witness (its sentence) and two addressed spans.
  let log = K.hl.createHyperlexicon();
  for (const p of premises) {
    log = K.hl.hear(log, {
      subject: p.subjText, verb: p.verb, object: p.objText, subjectFace: p.subjFace, objectFace: p.objFace,
      spans: [{ at: p.subjSpan.at, text: p.subjSpan.text, role: "end1" }, { at: p.objSpan.at, text: p.objSpan.text, role: "end2" }],
      witness: p.src,
    });
  }
  const before = sourceSet(log, K.hl);

  // RELATE — the declaration is the giver's, and only a GIVEN one licenses a composition.
  let decl = K.DECL.createDeclarationLog();
  if (shape !== "adjacency" && shape !== "transitive") throw new TypeError(`deriveSay: shape is "adjacency" or "transitive", the giver's claim about the relation (got ${shape})`);
  const cand = K.DECL.proposeCandidate(decl, shape === "adjacency"
    ? { kind: "composes", rel: relation, yields: relation, acquisition: `declared composable (ordered adjacency) for this pass: ${relation}`, source: "derive-say" }
    : { kind: "transitive", rel: relation, acquisition: `declared transitive for this pass: ${relation}`, source: "derive-say" });
  decl = cand.log;
  if (giver) { const pr = K.DECL.promote(decl, cand.id, { giver }); decl = pr.log; }
  const run = K.deriv.derive(log, { declarations: decl, floor, carry: true, maxSteps });
  const after = sourceSet(log, K.hl);
  const walled = JSON.stringify(before) === JSON.stringify(after);
  // A veto is the kernel REFUTING the giver's claim from the premises (a cycle in an ordered relation): say so, never stay silent.
  for (const v of run.vetoed) refused.push({ type: "vetoed", relation: v.left, why: `the premises refute the declared closure: ${(v.reasons ?? []).join(" + ")} (${v.chains} chain${v.chains === 1 ? "" : "s"}); nothing is composed over this relation` });
  if (!giver) refused.push({ type: "no_licence", why: `no giver declared "${relation}" composable: a candidate yields nothing, the closure is a measured zero` });

  // The independent instrument: the plain transitive closure, with no ledger, no giver and no veto.
  const notes = K.hl.foldNotes(log);
  const plain = K.DV.naiveJoin(notes, { base: relation, yields: relation });
  const stated = new Set(notes.map((n) => `${K.DV.identityEnds(n).end1}|${n.verb}|${K.DV.identityEnds(n).end2}`));
  const byFaceSubj = new Map(), byFaceObj = new Map();
  for (const p of premises) { if (!byFaceSubj.has(p.subjFace)) byFaceSubj.set(p.subjFace, p); if (!byFaceObj.has(p.objFace)) byFaceObj.set(p.objFace, p); }

  const said = [];
  const inputs = new Set(sentences);
  for (const d of K.deriv.foldDerived(run.log)) {
    const { end1: e1, end2: e2 } = K.DV.identityEnds({ id: d.id.slice(K.DV.DERIVED_PREFIX.length) });
    const rec = { id: d.id, triple: { subject: e1, verb: d.verb, object: e2 }, premises: d.premises, provenance: d.provenance, giver: d.giver, restsOn: d.restsOn, depth: d.depth };
    const fail = (type, why) => refused.push({ type, id: d.id, why });
    // the gates that need no sentence
    if (!plain.has(`${e1}|${d.verb}|${e2}`)) { fail("not_in_closure", "the plain transitive closure does not reach it"); continue; }
    if (stated.has(`${e1}|${d.verb}|${e2}`)) { fail("not_net_new", "a premise already states this triple"); continue; }
    if (!walled || (d.witnesses ?? []).length) { fail("wall_leak", "a premise's witnesses changed, or the product carries witnesses"); continue; }
    const subjP = byFaceSubj.get(e1), objP = byFaceObj.get(e2);
    if (!subjP || !objP) { fail("no_referent_bridge", "an end of the product is not an end any premise states in that role"); continue; }
    // the chain's verb forms must agree: no time frame is on the record to compose across tenses
    const noteIdOf = (p) => `${p.subjFace}|${p.verb}|${p.objFace}`;
    const chain = premises.filter((p) => d.grounds.includes(noteIdOf(p)));
    const classes = chain.map((p) => ({ p, c: tenseClassOf(K, p.verb, p.verbForm) }));
    const bad = classes.find((x) => !x.c);
    if (bad) { fail("form_unattested", `the grammar cannot regenerate "${bad.p.verbForm}" from lemma "${bad.p.verb}" with any tense bundle: it will not guess an inflection`); continue; }
    const bundles = new Set(classes.map((x) => x.c.bundle));
    if (bundles.size > 1) { fail("tense_mismatch", `the premises carry ${bundles.size} different tense classes: ${[...bundles].join(" ; ")}; no time frame is on the record`); continue; }
    const template = subjP;
    // FORM — the grammar realizes the verb from lemma + the tense class the premises share.
    const cls = classes[0].c;
    const verbToken = K.RZ.realizeToken({ upos: "VERB", lemma: template.verb, feats: cls.feats }, K.forms);
    // ORDER — the template premise's own arc order; WORDS — copied spans and the realized verb.
    const segs = template.order.map((slot) => slot === "S" ? { kind: "source", text: subjP.subjSpan.text, address: subjP.subjSpan.at }
      : slot === "O" ? { kind: "source", text: objP.objSpan.text, address: objP.objSpan.at }
        : { kind: "grammar", text: verbToken, lemma: template.verb, feats: cls.feats });
    let text = segs.map((s) => s.text).join(" ");
    text = text[0].toUpperCase() + text.slice(1) + template.punct;
    rec.text = text; rec.segs = segs;
    rec.omitted = [...new Set([...subjP.omittedForms])];
    // GATE: addressed — each copied span slices back to its bytes in its own sentence.
    const sentenceOf = (src) => premises.find((p) => p.src === src)?.text;
    const addressedOk = segs.filter((s) => s.kind === "source").every((s) => { const a = parseAddress(s.address); const t = a ? sentenceOf(a.src) : null; return t != null && sliceBytes(t, a.from, a.to) === s.text; });
    if (!addressedOk) { fail("not_addressed", "a copied span does not slice back to its source bytes"); continue; }
    // GATE: net new — the sentence is not one a premise wrote.
    if (inputs.has(text)) { fail("not_net_new", "the sentence is one the source wrote"); continue; }
    // GATE: reverse equate — read it back with the same parser; it must recover the predicate and both ends.
    const back = K.CR.claimFromSentence(text, null, { model: K.model });
    const bRoot = back && !back.untrusted ? back.rows.find((r) => r.at === back.pred.at) : null;
    const bS = back?.subj ? headOf(back.rows, back.subj.from, back.subj.to, text, "nsubj", bRoot.id) : null;
    const bO = back?.obj ? headOf(back.rows, back.obj.from, back.obj.to, text, "obj", bRoot.id) : null;
    const recovered = bRoot && bS && bO ? { verb: back.pred.lemma, subject: bS.form.toLowerCase(), object: bO.form.toLowerCase() } : null;
    rec.recovered = recovered;
    if (!recovered || recovered.verb !== d.verb || recovered.subject !== e1 || recovered.object !== e2) { fail("not_recovered", `read back as ${JSON.stringify(recovered)}`); continue; }
    said.push(rec);
  }
  return {
    schema: DERIVE_SAY_SCHEMA, said, refused,
    withheld: run.withheld, vetoed: run.vetoed, quiescent: run.quiescent,
    premises: premises.map((p) => ({ index: p.index, text: p.text, triple: [p.subjFace, p.verb, p.objFace] })),
    plain: [...plain], walled,
    // handles for the caller's own controls (concession, exposure): the ledger after the pass and the bundle that wrote it
    ledger: { log: run.log, deriv: K.deriv, hl: K.hl },
  };
}

/** After a premise is conceded, which products still stand (and may be said)? A withdrawn product is never said. */
export function liveProducts(result, K) {
  return K.deriv.foldDerived(result.ledger.log).map((d) => d.id);
}
