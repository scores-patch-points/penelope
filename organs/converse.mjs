// organs/converse.mjs — PENELOPE CONVERSES WITHOUT A MODEL: each turn is read by the full reader, related by janus's floor, and answered by her own DEF, EVA and REC.
// Handle: Penelope — she keeps the record of what was said and unweaves what is taken back.
//
// ONE TURN, THE WHOLE SPINE (each step is an existing organ, reached through kernel-reach; nothing here reads text itself):
//   READ  khora native/reading.js::readDocument, THE canonical door (pharos-gated: every read leaves one entry in the pharos log). A turn is short, so the caller DECLARES the
//         reader's floor (`minCharacters`, the reader's own parameter; its default 200 skips a turn as "too_short").
//   MOOD  khora adapters/text/question-grammar.en.js::readQuestion on each sentence: statement, polar, wh. MEASURED (2026-11-28): the canonical reader admits a POLAR question as an
//         assertion edge ("Did A succeed B?" -> edge A succeed B, polarity +). Here an edge whose sentence is a question is the question's CONTENT, never a premise; the count is kept
//         on the conversation (`findings.questionEdges`) so the reader's defect stays visible. It belongs in khora's reader; it is not patched there from here.
//   HEAR  statement edges with polarity + land on the ledger (khora hyperlexicon) as premises, each with its addressed span and one witness per sentence; polarity - (a denial) TAKES
//         BACK a premise that stands (derivation.concedePremise: every product resting on it is withdrawn, transitively) or, if none stands, is kept as a denial.
//   DEF   (DEF·Pattern) the asker's declared standard: which relation composes and its shape ("adjacency" or "transitive"), with a GIVER. Declared as an act of the turn; a definition
//         written in prose is a typed gap here, not guessed. Without a DEF for a relation, nothing composes over it (a candidate yields nothing).
//   SYN   janus's derivation floor (khora native/organs/derivation.js) closes the live premises under the declared relations, with provenance to the spans.
//   EVA   (EVA·Figure) each question judged against the record: stated (a live premise), follows (a live product), denied (taken back or denied), none (nothing said supports it).
//         The world is OPEN: "none" is never "no".
//   REC   (REC·Figure) when a later turn changes an earlier question's verdict, the change is written with what caused it; the earlier answer stays on the record as what was said.
//   SAY   frames from a CLOSED table (FRAMES, the function words only); every content word is copied from a span of the record or realized by the grammar from a lemma
//         (khora kernel/eot-realize.js through derive-say.mjs::tenseClassOf). No model. A sentence the frames cannot build is a typed gap, never improvised.
import { kernelImport } from "./kernel-reach.mjs";
import { loadKhora, tenseClassOf } from "./derive-say.mjs";

export const CONVERSE_SCHEMA = "Converse@1";
export const KINDS = Object.freeze({
  "conv-def": { cell: "DEF·Pattern", why: "the standard a conversation reasons under: which relation the asker declares composable and its shape, with the asker as giver" },
  "conv-eva": { cell: "EVA·Figure", why: "a question judged against the record: stated, follows, denied, both (it follows and was denied: the record is inconsistent) or none, with its grounds; open world, so none is never no" },
  "conv-rec": { cell: "REC·Figure", why: "an earlier verdict revised by a later turn, with what caused it; the earlier verdict stays on the record" },
});
// The frames: function words only, a closed table with a giver. Content arrives as already-built segments.
export const FRAMES_GIVER = "penelope converse frames v1 (author, 2026-11-28)";
const list = (xs) => (xs.length <= 1 ? xs.join("") : xs.length === 2 ? `${xs[0]} and ${xs[1]}` : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const quote = (s) => `“${s}”`;
const TERMINAL = new Set([".", "?", "!"]);
const ends = (x) => TERMINAL.has(String(x).slice(-1)); // the last character, to avoid a second full stop after a quoted sentence that has its own
const stop = (body, last) => (ends(last) ? `${body}”` : `${body}”.`);
const grounded = (lead, grounds) => { const q = grounds.map((g) => `“${g}`); const body = `${lead} ${list(q.map((x, i) => (i < q.length - 1 ? `${x}”` : x)))}`; return stop(body, grounds.at(-1)); };
export const FRAMES = Object.freeze({
  stated: ({ said }) => `Yes. It was said: ${quote(said)}`,
  follows: ({ sentence, grounds }) => `Yes. ${sentence} ${grounded("That follows from", grounds)}`,
  denied: ({ said }) => `No. It was said: ${quote(said)}`,
  none: () => "Nothing said so far supports that.",
  whAnswer: ({ sentence, grounds }) => `${sentence} ${grounded("That rests on", grounds)}`,
  whNone: () => "Nothing said so far answers that.",
  revised: ({ question, was, now }) => `Revised: to ${quote(question)} I had answered ${was}; now ${now}.`,
  both: ({ sentence, grounds, said }) => `Both. ${sentence} ${grounded("That follows from", grounds)} But it was also said: ${quote(said)}`,
});
const VERDICT_WORD = { stated: "yes", follows: "yes", denied: "no", both: "both yes and no", none: "that nothing supported it" };
const nowWord = (v) => (v === "none" ? "nothing said supports it" : VERDICT_WORD[v]);
/** what a verdict says, for a revision: a polar verdict word, or a wh question's answers by their faces in the record */
const answerWords = (verdict, answers, faceOf, isNow) => (answers?.length ? list(answers.map((a) => faceOf(a) ?? a)) : isNow ? nowWord(verdict) : VERDICT_WORD[verdict]);

async function loadDeps() {
  const K = await loadKhora();
  const [RD, QG] = await Promise.all([kernelImport("khora", "native/reading.js"), kernelImport("khora", "native/adapters/text/question-grammar.en.js")]);
  return { K, RD, QG };
}
const featsHas = (row, kv) => String(row?.feats ?? "").split("|").includes(kv); // a UD feature, read as the reader wrote it

/** openConversation({ minCharacters, floor, maxSteps }) -> { turn(text, { acts }), state } */
export async function openConversation({ minCharacters = 1, floor = { sources: 1, instruments: 0 }, maxSteps = 24 } = {}) {
  const D = await loadDeps(), { K } = D;
  const st = { turn: 0, transcript: "", turns: [], log: K.hl.createHyperlexicon(), decl: K.DECL.createDeclarationLog(), defs: [], premises: new Map(), denied: new Map(), questions: [], entries: [], findings: { questionEdges: 0 }, reads: 0 };
  return { state: st, turn: (text, opts = {}) => turn(D, st, text, { minCharacters, floor, maxSteps, ...opts }) };
}

async function turn(D, st, text, { acts = [], minCharacters, floor, maxSteps }) {
  const { K } = D; st.turn += 1; const k = st.turn, base = `turn:${k}`, refused = [], entries = [], said = [];
  // DEF — the asker's acts first, so a definition and the premises it governs can arrive in one turn
  for (const a of acts) {
    if (a?.act !== "define") { refused.push({ type: "unknown_act", act: a?.act ?? null }); continue; }
    if (!a.relation || !a.giver || !["adjacency", "transitive"].includes(a.shape)) { refused.push({ type: "bad_definition", why: "a definition names a relation lemma, a shape (adjacency or transitive) and a giver" }); continue; }
    const cand = K.DECL.proposeCandidate(st.decl, a.shape === "adjacency"
      ? { kind: "composes", rel: a.relation, yields: a.relation, acquisition: `declared in ${base}`, source: base }
      : { kind: "transitive", rel: a.relation, acquisition: `declared in ${base}`, source: base });
    st.decl = K.DECL.promote(cand.log, cand.id, { giver: a.giver }).log;
    const e = { kind: "conv-def", cell: KINDS["conv-def"].cell, addr: `${base}#def:${a.relation}`, body: { relation: a.relation, shape: a.shape, giver: a.giver } };
    st.defs.push(e); entries.push(e);
  }
  // READ — the conversation IS a document: the canonical door reads the whole transcript so far, so a name the asker used mid-sentence in an earlier turn is admitted
  // in a later one, and pronouns can bind across turns. Offsets are into the transcript and only grow (it is append-only), so an address never moves.
  const start = st.transcript.length ? st.transcript.length + 1 : 0;
  st.transcript = st.transcript.length ? `${st.transcript}\n${text}` : String(text);
  st.turns.push({ turn: k, start, end: st.transcript.length });
  const w = await D.RD.readDocument(st.transcript, { language: "en", rows: true, minCharacters }); st.reads += 1;
  if (w.skipped) refused.push({ type: "read_skipped", why: w.skipped });
  const gaps = []; if (w.aliasReport?.gap) gaps.push({ gap: "hyperlexicon", detail: w.aliasReport.gap }); for (const g of w.gaps ?? []) gaps.push(g); // the read's own typed gaps, carried forward
  const moods = (w.sentences ?? []).map((x) => D.QG.readQuestion(x.text, { model: K.model }));
  const mine = (si) => (w.sentences?.[si]?.offset ?? -1) >= start; // a sentence of THIS turn
  const clauseOf = new Map((w.clauses ?? []).map((c) => [c.id, c]));
  const sentenceOf = (clauseId) => Number(String(clauseId).slice(1, String(clauseId).indexOf(".")));
  const polarContent = new Map(), sentencesWithEdge = new Set();
  // HEAR — every edge of the transcript; hearing is idempotent (the same span and witness add nothing), so earlier turns are re-heard at no cost and a late-admitted name lands now
  for (const e of w.edges ?? []) {
    const si = sentenceOf(e.clause), mood = moods[si]?.form ?? "statement", c = clauseOf.get(e.clause), lemma = c?.predicate?.lemma;
    sentencesWithEdge.add(si);
    if (mood !== "statement") { if (mine(si)) { st.findings.questionEdges += 1; if (mood === "polar" && lemma) polarContent.set(si, { s: e.end1, o: e.end2, sFace: e.end1Face, oFace: e.end2Face, lemma }); } continue; }
    if (!lemma) { if (mine(si)) refused.push({ type: "no_predicate_lemma", clause: e.clause }); continue; }
    const sp = e.spans?.[0] ?? null, addr = sp ? `conv#${sp.start}-${sp.end}` : `conv#${e.clause}`, id = `${e.end1}|${lemma}|${e.end2}`;
    if (e.polarity === "-") {
      if (!st.denied.has(id)) st.denied.set(id, { addr, text: sp?.text ?? null, turn: k });
      const p = st.premises.get(id);
      if (p && !p.conceded) {
        const res = K.deriv.concedePremise(st.log, id, { trigger: `${addr}: ${sp?.text ?? "denied"}` });
        if (!res.refused) { st.log = res.log; p.conceded = { by: addr, text: sp?.text ?? null, withdrew: res.withdrawn.map((x) => x.id), turn: k }; }
      }
      continue;
    }
    if (st.denied.has(id)) { if (mine(si)) refused.push({ type: "contradicts_a_denial", addr, why: `taken back earlier at ${st.denied.get(id).addr}; a conceded note stays conceded` }); continue; }
    st.log = K.hl.hear(st.log, { subject: e.end1Face, verb: lemma, object: e.end2Face, subjectFace: e.end1, objectFace: e.end2, spans: [{ at: addr, text: sp?.text ?? "" }], witness: `conv#s${si}` });
    if (!st.premises.has(id)) st.premises.set(id, { id, addr, text: sp?.text ?? null, lemma, verbForm: c.predicate.head, s: e.end1, o: e.end2, sFace: e.end1Face, oFace: e.end2Face, conceded: null, turn: k });
  }
  for (const [si, m] of moods.entries()) if (mine(si) && m.form === "statement" && !sentencesWithEdge.has(si) && !acts.length)
    refused.push({ type: "not_read_as_a_relation", sentence: w.sentences[si].text, why: "the reader found no relation between two admitted referents here (a name used only to start a sentence is not yet admitted)" });
  // SYN
  const run = K.deriv.derive(st.log, { declarations: st.decl, floor, carry: true, maxSteps });
  st.log = run.log;
  for (const v of run.vetoed ?? []) refused.push({ type: "vetoed", relation: v.left, why: (v.reasons ?? []).join(" + ") });
  // the questions of this turn, read off the parse and khora's closed class of interrogatives (a received class with a giver, not a pattern)
  for (const [si, m] of moods.entries()) {
    if (!mine(si) || m.form === "statement") continue;
    const sent = w.sentences[si], addr = `conv#q${sent.offset}`;
    if (m.form === "polar") { const q = polarContent.get(si); if (!q) { refused.push({ type: "question_unread", addr, sentence: sent.text, why: "the reader found no relation in the polar question (an end may not be admitted yet)" }); continue; } st.questions.push({ addr, text: sent.text, ask: { form: "polar", ...q }, last: null }); continue; }
    if (m.form === "wh") {
      const rows = w.parse?.[si]?.rows ?? [], root = rows.find((r) => r.deprel === "root");
      const wh = rows.find((r) => Object.prototype.hasOwnProperty.call(D.QG.INTERROGATIVES, String(r.lemma ?? r.form).toLowerCase()));
      const obj = rows.find((r) => r !== wh && r.deprel === "obj"), subj = rows.find((r) => r !== wh && r.deprel.startsWith("nsubj"));
      const doSupport = rows.some((r) => r.deprel === "aux" && r.head === root?.id);
      const slot = !wh ? null : obj ? "subject" : subj && doSupport ? "object" : null; // "Who succeeded X?" asks the subject; "Who did X succeed?" (do-support, X the subject) asks the object
      const known = slot === "subject" ? obj : slot === "object" ? subj : null;
      // DO-SUPPORT MISPARSED: the parser sometimes makes the auxiliary "do" the main verb of "Who did X succeed?" and hangs the real verb on it as xcomp. "do" is a closed-class English
      // function word (giver: CGEL ch. 10, do-support in interrogatives). The question is then NOT read, and said so: answering a question about "do" would be a confident wrong answer.
      if (root && String(root.lemma).toLowerCase() === "do" && rows.some((r) => r.head === root.id && r.deprel === "xcomp" && r.upos === "VERB")) { refused.push({ type: "wh_misparse", addr, sentence: sent.text, why: "the parser made the auxiliary 'do' the main verb; the question is not answered rather than answered about the wrong verb" }); continue; }
      if (!root || !slot || !known) { refused.push({ type: "wh_unread", addr, sentence: sent.text, why: "the question's asked slot or its known argument is not in the parse" }); continue; }
      st.questions.push({ addr, text: sent.text, ask: { form: "wh", slot, lemma: root.lemma, known: known.form.toLowerCase(), knownFace: known.form }, last: null });
      continue;
    }
    refused.push({ type: "question_form_unsupported", addr, form: m.form });
  }
  // EVA for every question so far; REC where an earlier verdict changed
  const live = new Map(K.hl.foldNotes(st.log).map((n) => [n.id, n]));
  const products = new Map(K.deriv.foldDerived(st.log).map((d) => [d.id.slice(K.DV.DERIVED_PREFIX.length), d]));
  const groundsOf = (id) => (products.get(id)?.grounds ?? []).map((g) => st.premises.get(g)?.text).filter(Boolean);
  for (const q of st.questions) {
    const v = judge(q.ask, { live, products, denied: st.denied, premises: st.premises });
    const key = JSON.stringify([v.verdict, v.answers?.map((x) => x.answer) ?? null]);
    const eva = { kind: "conv-eva", cell: KINDS["conv-eva"].cell, addr: q.addr, body: { question: q.text, verdict: v.verdict, answers: v.answers ?? null, grounds: v.grounds ?? [], turn: k } };
    const changed = q.last !== null && q.last.key !== key;
    if (q.last === null || changed) { entries.push(eva); }
    if (changed) {
      entries.push({ kind: "conv-rec", cell: KINDS["conv-rec"].cell, addr: q.addr, body: { question: q.text, was: q.last.verdict, wasAnswers: q.last.answers, now: v.verdict, nowAnswers: v.answers?.map((x) => x.answer) ?? null, because: base, wasTurn: q.last.turn } });
      const faceOf = (ident) => { for (const p of st.premises.values()) { if (p.s === ident) return p.sFace; if (p.o === ident) return p.oFace; } return null; };
      const nowA = v.answers?.map((x) => x.answer) ?? null;
      said.push({ addr: q.addr, kind: "revised", text: FRAMES.revised({ question: q.text, was: answerWords(q.last.verdict, q.last.answers, faceOf, false), now: q.ask.form === "wh" && !nowA?.length ? "nothing said answers it" : answerWords(v.verdict, nowA, faceOf, true) }) });
    }
    if (q.last === null || changed) said.push({ addr: q.addr, kind: v.verdict, text: say(D, q, v, { premises: st.premises, denied: st.denied, groundsOf, refused }) });
    q.last = { verdict: v.verdict, answers: v.answers?.map((x) => x.answer) ?? null, key, turn: k };
  }
  st.entries.push(...entries);
  return { turn: k, read: { door: "native/reading.js#readDocument", transcriptChars: st.transcript.length, sentences: (w.sentences ?? []).filter((_, i) => mine(i)).map((x) => ({ text: x.text, mood: moods[w.sentences.indexOf(x)].form })), edges: (w.edges ?? []).length, parseBy: w.parseBy ?? null },
    premises: [...st.premises.values()].filter((p) => !p.conceded).map((p) => p.text), products: [...products.keys()], said, entries, refused, gaps, findings: { ...st.findings } };
}

function judge(ask, { live, products, denied, premises }) {
  if (ask.form === "polar") {
    const id = `${ask.s}|${ask.lemma}|${ask.o}`;
    if (live.has(id)) return { verdict: "stated", grounds: [premises.get(id)?.addr].filter(Boolean) };
    if (products.has(id) && denied.has(id)) return { verdict: "both", grounds: products.get(id).grounds, denied: denied.get(id).addr }; // it follows AND it was denied: the record is inconsistent, said as such (FDE's B), never resolved silently
    if (products.has(id)) return { verdict: "follows", grounds: products.get(id).grounds };
    if (denied.has(id)) return { verdict: "denied", grounds: [denied.get(id).addr] };
    return { verdict: "none", grounds: [] };
  }
  const hits = [];
  const consider = (id, how) => { const [s, l, o] = id.split("|"); if (l !== ask.lemma) return; if (ask.slot === "object" && s === ask.known) hits.push({ face: o, id, how }); if (ask.slot === "subject" && o === ask.known) hits.push({ face: s, id, how }); };
  for (const id of live.keys()) consider(id, "stated");
  for (const id of products.keys()) consider(id, "follows");
  const seen = new Set(), answers = hits.filter((h) => (seen.has(h.face) ? false : seen.add(h.face))).sort((a, b) => a.face.localeCompare(b.face));
  return { verdict: answers.length ? (answers.every((a) => a.how === "stated") ? "stated" : "follows") : "none", answers: answers.map((a) => ({ answer: a.face, how: a.how, id: a.id })), grounds: answers.map((a) => a.id) };
}

/** SAY: the frame for the verdict, with content copied from premise spans or realized from the lemma. Returns null (and a typed refusal) when it cannot build the sentence. */
function say(D, q, v, { premises, denied, groundsOf, refused }) {
  const { K } = D, a = q.ask, all = [...premises.values()];
  const faceOf = (ident) => { for (const p of all) { if (p.s === ident) return p.sFace; if (p.o === ident) return p.oFace; } return null; }; // a face is copied from a span the asker wrote
  const template = all.find((p) => p.lemma === a.lemma && !p.conceded) ?? all.find((p) => p.lemma === a.lemma) ?? null; // a premise whose own verb form gives the tense
  const verbOf = () => { const cls = template ? tenseClassOf(K, a.lemma, template.verbForm) : null; return cls ? K.RZ.realizeToken({ upos: "VERB", lemma: a.lemma, feats: cls.feats }, K.forms) : null; };
  if (a.form === "polar") {
    const id = `${a.s}|${a.lemma}|${a.o}`;
    if (v.verdict === "stated") return FRAMES.stated({ said: premises.get(id)?.text ?? "" });
    if (v.verdict === "denied") return FRAMES.denied({ said: denied.get(id)?.text ?? "" });
    if (v.verdict === "none") return FRAMES.none();
    const verb = verbOf(), sF = faceOf(a.s), oF = faceOf(a.o);
    if (!verb || !sF || !oF) { refused.push({ type: "cannot_say", addr: q.addr, why: !verb ? "the grammar cannot regenerate the verb from a premise's form" : "an end has no face in the record" }); return null; }
    if (v.verdict === "both") return FRAMES.both({ sentence: `${sF} ${verb} ${oF}.`, grounds: groundsOf(id), said: denied.get(id)?.text ?? "" });
    return FRAMES.follows({ sentence: `${sF} ${verb} ${oF}.`, grounds: groundsOf(id) });
  }
  if (!v.answers?.length) return FRAMES.whNone();
  const verb = verbOf(), knownF = faceOf(a.known) ?? null, faces = v.answers.map((x) => faceOf(x.answer));
  if (!verb || !knownF || faces.some((f) => !f)) { refused.push({ type: "cannot_say", addr: q.addr, why: "the verb or a face is not in the record" }); return null; }
  const sentence = a.slot === "object" ? `${knownF} ${verb} ${list(faces)}.` : `${list(faces)} ${verb} ${knownF}.`;
  const grounds = [...new Set(v.answers.flatMap((x) => (x.how === "stated" ? [premises.get(x.id)?.text] : groundsOf(x.id))).filter(Boolean))];
  return FRAMES.whAnswer({ sentence, grounds });
}
