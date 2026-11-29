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
//   SAY   GENERATED, never prewritten (the owner, 2026-11-29: "7 can't be prewritten like this"). Each answer is a MEANING RECORD built from the canonical read's own rows (organs/say-eot.mjs:
//         a premise's clause core, or a new proposition composed from the nodes the reader gave the referents) and written through the language's grammar by khora's kernel. A
//         stated answer re-writes the premise's proposition; follows writes the derived proposition; denied writes the denial; both writes the two; none is a VOID: there is no proposition
//         to assert, so nothing is written (NUL), never a stock sentence. A revision is its REC entry and the new answer's record, never prose about a revision. Grounds are addresses.
//   WEAVE when the caller hands a pharos pointer, every DEF, EVA, REC and SAY is a mark through penelope's own door (organs/weave-mark.mjs), chained by `of`.
import { kernelImport } from "../../pharos/lib/reach.mjs";
import { loadKhora } from "./derive-say.mjs";
import { loadWriter, coreOf, compose, recordOf, write } from "./say-eot.mjs";
import { openLoom, weaveMark } from "./weave-mark.mjs";
import { flowOfRead } from "./reason-route.mjs";
import * as RW from "./reason-weave.mjs";
import { kernelImport as kImp } from "../../pharos/lib/reach.mjs";
const ledgerKit = (() => { let m = null; return async () => (m ??= await kImp("janus", "native/organs/reason-ledger.mjs")); })();

export const CONVERSE_SCHEMA = "Converse@1";
export const KINDS = Object.freeze({
  "conv-def": { cell: "DEF·Pattern", why: "the standard a conversation reasons under: which relation the asker declares composable and its shape, with the asker as giver" },
  "conv-eva": { cell: "EVA·Figure", why: "a question judged against the record: stated, follows, denied, both (it follows and was denied: the record is inconsistent) or none, with its grounds; open world, so none is never no" },
  "conv-rec": { cell: "REC·Figure", why: "an earlier verdict revised by a later turn, with what caused it; the earlier verdict stays on the record" },
  "conv-say": { cell: "REC·Pattern", why: "an answer brought into being from a meaning record and written through the language's grammar; its cell is REC·Pattern: SAYING is the Generate mode of the Interpretation domain, which Penelope writes (the owner, 2026-11-29); it was INS·Figure, a proposal, an Existence cell" },
});
async function loadDeps() {
  const K = await loadKhora();
  const [RD, QG] = await Promise.all([kernelImport("zenodotus", "native/reading.js"), kernelImport("zenodotus", "native/adapters/text/question-grammar.en.js")]);
  return { K, RD, QG };
}
const featsHas = (row, kv) => String(row?.feats ?? "").split("|").includes(kv); // a UD feature, read as the reader wrote it

/** openConversation({ minCharacters, floor, maxSteps }) -> { turn(text, { acts }), state } */
export async function openConversation({ minCharacters = 1, floor = { sources: 1, instruments: 0 }, maxSteps = 24, weave = null } = {}) {
  const D = await loadDeps(), { K } = D;
  const st = { reasonWoven: [], turn: 0, transcript: "", turns: [], log: K.hl.createHyperlexicon(), decl: K.DECL.createDeclarationLog(), defs: [], premises: new Map(), denied: new Map(), questions: [], entries: [], findings: { questionEdges: 0 }, reads: 0 };
  D.W = await loadWriter("eng");
  if (weave) { st.loom = await openLoom({ pointer: weave.pointer ?? null, dir: weave.dir ?? null }); st.weaveLog = weave.log ?? "converse"; st.woven = { def: new Map(), eva: new Map() };
    st.ledger = await (await ledgerKit()).openLedger({ pointer: weave.ledgerPointer ?? weave.pointer ?? null, dir: weave.dir ?? null }); }   // janus's own door onto the same log directory
  return { state: st, turn: (text, opts = {}) => turn(D, st, text, { minCharacters, floor, maxSteps, ...opts }) };
}

async function turn(D, st, text, { acts = [], minCharacters, floor, maxSteps }) {
  const { K } = D; st.turn += 1; const k = st.turn, base = `turn:${k}`, refused = [], entries = [], said = [];
  // DEF — the asker's acts first, so a definition and the premises it governs can arrive in one turn
  for (const a of acts) {
    // CONFIRM / DENY a reading the flow held open (organs/reason-weave.mjs): the slot is found IN THE PHAROS, decided for the asker, and the credits it earns are
    // written there; this turn's read already uses them, because the flow's trails are folded from the log
    if (a?.act === "confirm" || a?.act === "deny") {
      if (!st.loom) { refused.push({ type: "no_pharos", act: a.act, why: "a held reading lives in the pharos; with no pointer there is no slot to decide and nothing is learned" }); continue; }
      const slot = RW.openSlots().filter((e) => e.body?.cueKind === a.cue && (!a.statement || e.body?.statement === a.statement)).pop();
      if (!slot) { refused.push({ type: "no_open_slot", cue: a.cue ?? null }); continue; }
      const out = await RW.decide(slot, { reading: a.act === "confirm" ? a.reading : null, forWhom: a.by ?? "asker", rule: a.act === "confirm" ? "the asker said which reading they meant" : "the asker denied every reading" });
      if (out.some((x) => !x.ok)) refused.push(...out.filter((x) => !x.ok).map((x) => ({ type: "reason_write_refused", kind: x.kind, why: x.refused, candidates: x.candidates ?? null })));
      st.reasonWoven.push(...out, ...await RW.standings()); continue;
    }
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
  // FLOW — which reasoning each sentence of this turn needs, over THIS read (no second read), with the competency folded from the pharos; every path and every
  // held reading is written back to it (organs/reason-weave.mjs)
  // janus folds the competency from the log (Penelope's credits, admitted by her standings), the read runs under it, janus lays the paths and open slots,
  // and Penelope takes the reading: each reads the other only from the log
  const RL = await ledgerKit(), comp = RL.competencyFromLog(st.ledger ?? null), trails = comp.trails;
  const reasoning = [];
  for (const f of await flowOfRead(w, { language: "en", trails, admit: comp.fromLog ? comp.admit : null, only: mine })) {
    const addr = `conv#s${f.offset ?? f.index}`;
    let woven = null;
    if (st.ledger?.on) { const laid = RL.layPaths(st.ledger, f, { addr }); woven = [...laid]; if (st.loom) woven.push(await RW.takeReading(laid[0]?.id ?? null, f, { addr })); st.reasonWoven.push(...woven); }
    reasoning.push({ addr, sentence: f.text, reading: f.reading, status: f.status?.cell ?? null, surprise: f.surprise, margin: f.margin, tied: (f.tied ?? []).map((c) => ({ cue: c.kind, status: c.status?.cell, readings: c.readings })), unclaimed: (f.unclaimed ?? []).map((u) => u.kind), gaps: f.gaps.map((g) => g.gap), woven });
  }
  const clauseOf = new Map((w.clauses ?? []).map((c) => [c.id, c]));
  const sentenceOf = (clauseId) => Number(String(clauseId).slice(1, String(clauseId).indexOf(".")));
  // an edge carries spans + end1/end2 + label, NOT a clause id; find its sentence by the
  // span's start, and its lemma from that sentence's own parse rows (the reader lemmatized
  // the verb there). This is the contract khora's read actually provides.
  const sentenceBySpan = (edge) => { const at = edge.spans?.[0]?.start ?? -1; if (at < 0) return -1; const S = w.sentences ?? []; for (let i = 0; i < S.length; i++) { const a = S[i].offset ?? 0, b = S[i + 1]?.offset ?? Infinity; if (at >= a && at < b) return i; } return -1; };
  // the edge label is the relation the reader extracted (right even when the parse mis-tags the
  // verb); lemmatize it via the parse row of the same surface form, any upos.
  const rowByForm = (edge, rows) => { const lab = String(edge.label ?? "").toLowerCase(); return (rows ?? []).find((r) => String(r.form ?? r.surface ?? "").toLowerCase() === lab) ?? null; };
  const lemmaFromRows = (edge, rows) => { const r = rowByForm(edge, rows); return r?.lemma ?? (edge.label ? String(edge.label).toLowerCase() : null); };
  const polarContent = new Map(), sentencesWithEdge = new Set();
  // HEAR — every edge of the transcript; hearing is idempotent (the same span and witness add nothing), so earlier turns are re-heard at no cost and a late-admitted name lands now
  for (const e of w.edges ?? []) {
    const si = sentenceBySpan(e), rowsE = w.parse?.[si]?.rows ?? [], lemma = lemmaFromRows(e, rowsE), mood = moods[si]?.form ?? "statement";
    sentencesWithEdge.add(si);
    if (mood !== "statement") { if (mine(si)) { st.findings.questionEdges += 1; if (mood === "polar" && lemma) polarContent.set(si, { s: e.end1, o: e.end2, sFace: e.end1Face, oFace: e.end2Face, lemma }); } continue; }
    if (!lemma) { if (mine(si)) refused.push({ type: "no_predicate_lemma", clause: e.label ?? null }); continue; }
    const sp = e.spans?.[0] ?? null, addr = sp ? `conv#${sp.start}-${sp.end}` : `conv#s${si}`, id = `${e.end1}|${lemma}|${e.end2}`;
    if (e.polarity === "-") {
      if (!st.denied.has(id)) st.denied.set(id, { addr, text: sp?.text ?? null, turn: k, rows: w.parse?.[si]?.rows ?? [], predId: rowByForm(e, rowsE)?.id ?? null });
      const p = st.premises.get(id);
      if (p && !p.conceded) {
        const res = K.deriv.concedePremise(st.log, id, { trigger: `${addr}: ${sp?.text ?? "denied"}` });
        if (!res.refused) { st.log = res.log; p.conceded = { by: addr, text: sp?.text ?? null, withdrew: res.withdrawn.map((x) => x.id), turn: k }; }
      }
      continue;
    }
    if (st.denied.has(id)) { if (mine(si)) refused.push({ type: "contradicts_a_denial", addr, why: `taken back earlier at ${st.denied.get(id).addr}; a conceded note stays conceded` }); continue; }
    st.log = K.hl.hear(st.log, { subject: e.end1Face, verb: lemma, object: e.end2Face, subjectFace: e.end1, objectFace: e.end2, spans: [{ at: addr, text: sp?.text ?? "" }], witness: `conv#s${si}` });
    if (!st.premises.has(id)) st.premises.set(id, { id, addr, text: sp?.text ?? null, lemma, verbForm: e.label, s: e.end1, o: e.end2, sFace: e.end1Face, oFace: e.end2Face, conceded: null, turn: k, rows: w.parse?.[si]?.rows ?? [], predId: rowByForm(e, rowsE)?.id ?? null });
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
    const changed = q.last !== null && q.last.key !== key;
    if (q.last === null || changed) {
      const eva = { kind: "conv-eva", cell: KINDS["conv-eva"].cell, addr: q.addr, body: { question: q.text, verdict: v.verdict, answers: v.answers ?? null, grounds: v.grounds ?? [], turn: k }, relation: q.ask.lemma };
      entries.push(eva);
      if (changed) entries.push({ kind: "conv-rec", cell: KINDS["conv-rec"].cell, addr: q.addr, body: { question: q.text, was: q.last.verdict, wasAnswers: q.last.answers, now: v.verdict, nowAnswers: v.answers?.map((x) => x.answer) ?? null, because: base, wasTurn: q.last.turn } });
      const answer = await say(D, q, v, { premises: st.premises, denied: st.denied, products, refused });
      said.push({ addr: q.addr, kind: v.verdict, revised: changed, ...answer });
      entries.push({ kind: "conv-say", cell: KINDS["conv-say"].cell, addr: q.addr, body: { question: q.text, verdict: v.verdict, void: answer.void, text: answer.text, grounds: answer.grounds, gaps: answer.gaps, by: answer.by ?? null } });
    }
    q.last = { verdict: v.verdict, answers: v.answers?.map((x) => x.answer) ?? null, key, turn: k };
  }
  const woven = st.loom ? weaveEntries(st, entries) : null;
  st.entries.push(...entries);
  return { turn: k, read: { door: "native/reading.js#readDocument", transcriptChars: st.transcript.length, sentences: (w.sentences ?? []).filter((_, i) => mine(i)).map((x) => ({ text: x.text, mood: moods[w.sentences.indexOf(x)].form })), edges: (w.edges ?? []).length, parseBy: w.parseBy ?? null },
    premises: [...st.premises.values()].filter((p) => !p.conceded).map((p) => p.text), products: [...products.keys()], said, entries, woven, refused, gaps, findings: { ...st.findings },
    reasoning, trails: { fromLog: comp.fromLog, credits: comp.credits, admitted: comp.admitted } };
}

/** judge(ask, { live, products, denied, premises }) — EVA, exported for penelope/spine (the spine calls the verdict, never a copy). Pure: verdict + grounds from the record's maps. */
export function judge(ask, { live, products, denied, premises }) {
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

/** SAY: a meaning record per proposition the verdict asserts, written by the grammar. Returns { void, text: [..], records: [..], grounds: [addresses], gaps }. */
async function say(D, q, v, { premises, denied, products, refused }) {
  const a = q.ask, all = [...premises.values()], gaps = [];
  if (v.verdict === "none") return { void: true, text: [], records: [], grounds: [], gaps: [{ gap: "nothing_to_assert", why: "open world: nothing said supports it, and no proposition is written in its place" }] };
  // the rows the reader gave a referent, in a role it plays somewhere in the record
  const partFor = (ident) => { for (const p of [...all.filter((x) => !x.conceded), ...all.filter((x) => x.conceded)]) { const c = coreOf(p.rows, p.predId); if (!c) continue; if (p.s === ident && c.subj.length) return c.subj; if (p.o === ident && c.obj.length) return c.obj; } return null; };
  const predOf = (lemma) => { for (const p of all.filter((x) => !x.conceded && x.lemma === lemma)) { const c = coreOf(p.rows, p.predId); if (c && !c.aux.length && !c.neg.length) return c.pred; } return null; };
  const clauseOf = (p) => { const c = coreOf(p.rows, p.predId); return c ? compose({ subj: c.subj, pred: c.pred, obj: c.obj, aux: c.aux, neg: c.neg }) : null; };
  const proposition = (s, lemma, o) => { const subj = partFor(s), obj = partFor(o), pred = predOf(lemma); return subj && obj && pred ? compose({ subj, pred, obj }) : null; };
  const clauses = [];
  if (a.form === "polar") {
    const id = `${a.s}|${a.lemma}|${a.o}`;
    if (v.verdict === "stated") clauses.push(clauseOf(premises.get(id)));
    if (v.verdict === "follows" || v.verdict === "both") clauses.push(proposition(a.s, a.lemma, a.o));
    if (v.verdict === "denied" || v.verdict === "both") clauses.push(clauseOf(denied.get(id)));
  } else for (const x of v.answers ?? []) clauses.push(a.slot === "object" ? proposition(a.known, a.lemma, x.answer) : proposition(x.answer, a.lemma, a.known));
  if (clauses.some((c) => !c)) { refused.push({ type: "cannot_say", addr: q.addr, why: "a referent or the predicate has no rows in the record to build the proposition from" }); }
  const records = [], text = [];
  for (const rows of clauses.filter(Boolean)) { const rec = await recordOf(rows, { language: D.W.code ?? "eng" }); const out = await write(rec, D.W); records.push(rec); text.push(out.text); gaps.push(...(out.gaps ?? []), ...(rec.gaps ?? []).map((g) => ({ gap: "eot", ...g }))); }
  const grounds = a.form === "polar" ? (v.verdict === "stated" ? [premises.get(`${a.s}|${a.lemma}|${a.o}`)?.addr] : v.verdict === "denied" ? [denied.get(`${a.s}|${a.lemma}|${a.o}`)?.addr] : [...(products.get(`${a.s}|${a.lemma}|${a.o}`)?.grounds ?? []).map((g) => premises.get(g)?.addr), ...(v.verdict === "both" ? [denied.get(`${a.s}|${a.lemma}|${a.o}`)?.addr] : [])])
    : [...new Set((v.answers ?? []).flatMap((x) => (x.how === "stated" ? [premises.get(x.id)?.addr] : (products.get(x.id)?.grounds ?? []).map((g) => premises.get(g)?.addr))))];
  return { void: false, text, records, grounds: grounds.filter(Boolean), gaps, by: D.W.gap ? null : "organs/say-eot.mjs over khora's kernel, grammar " + (D.W.treebank ?? D.W.code) };
}

/** WEAVE: each entry of the turn as a mark through penelope's own door, chained by `of`. A kind is declared with its cell and why the first time. */
function weaveEntries(st, entries) {
  const out = [];
  for (const e of entries) {
    const of = e.kind === "conv-eva" ? [st.woven.def.get(e.relation)].filter(Boolean) : e.kind === "conv-rec" || e.kind === "conv-say" ? [st.woven.eva.get(e.addr)].filter(Boolean) : [];
    const r = weaveMark({ by: "penelope.converse", log: st.weaveLog, kind: e.kind, cell: e.cell, addr: e.addr, body: e.body, of,
      witness: { how: e.kind === "conv-def" ? "the asker declared it, naming a giver" : "read through khora readDocument, related by janus's derivation floor, judged under the conversation's rules" }, declare: { why: KINDS[e.kind].why } });
    if (r.ok) { if (e.kind === "conv-def") st.woven.def.set(e.body.relation, r.id); if (e.kind === "conv-eva") st.woven.eva.set(e.addr, r.id); }
    out.push({ kind: e.kind, addr: e.addr, ok: !!r.ok, id: r.id ?? null, refused: r.ok ? null : (r.reason ?? r.code ?? r.error ?? r) });
  }
  return out;
}
