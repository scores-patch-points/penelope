// organs/converse.test.mjs — penelope's conversation, through the FULL reader, falsified. Declared before the first run.
//   V1 GOLD        over 60 seeded multi-turn conversations, after every turn, every question's verdict (stated, follows, denied, both, none) and every wh answer set equals an
//                  INDEPENDENT recomputation: Warshall's closure over the premises the reader actually admitted, minus what was taken back, under the asker's definition.
//   V2 RECORD      a REC entry is written exactly when a question's verdict or answers changed, and an EVA entry only when a question is new or changed.
//   V3 MOOD        a question is never a premise: a turn that only asks leaves the premise set unchanged, though the reader turns a polar question into an edge (counted).
//   V4 LICENCE     with no definition, no verdict is ever "follows" or "both".
//   V5 READ-BACK   every "follows" sentence, appended to the transcript and read by the same canonical door, yields the asked relation between the asked ends.
//   V6 WORDS       every word of a generated answer sentence is a face from a premise span, the realized verb, or a frame word.
//   V7 THE DOOR    every turn is one read through native/reading.js#readDocument: the pharos log gains exactly one khora entry per turn.
//   V8 HONEST      a statement the reader did not read as a relation is reported (not_read_as_a_relation), never dropped; a definition with no giver is refused; no request is made.
//                  RESULT, FIRST RUN: "no request is made" is FALSIFIED (713 requests over the file). The canonical reader asks the HYPERLEXICON door (http://127.0.0.1:11450/v1/batch,
//                  a local lexicon service, not a model; not running in this container, and the read says so in aliasReport.gap) three times per read, and fetches one file: URL.
//                  Kept as a finding. The claim tested now is the narrower one that is true and stated precisely: no request goes anywhere but that lexicon door and local files.
//   V1 RESULT, FIRST RUN: 1 mismatch in 827, traced to TWO bugs: the gold hard-coded the relation "succeed" (fixed: it reads the asked lemma), and the organ answered a question the
//                  parser had misparsed (root "do", the verb as xcomp) as if it were about "do" (fixed: a typed wh_misparse refusal, never a confident wrong answer).
// EXPLORATORY: seeded conversations with invented names, nothing held out. Run: node --test organs/converse.test.mjs
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import https from "node:https";
import { openConversation, FRAMES } from "./converse.mjs";
import { loadKhora, seenByReader } from "./derive-say.mjs";
import { kernelHas, kernelImport } from "./kernel-reach.mjs";

const skip = kernelHas("khora", "native/reading.js") && kernelHas("khora", "native/organs/derivation.js") ? false : "khora-absent";
const T = (name, fn) => test(name, { skip }, fn);
let requests = 0; const targets = []; const orig = { fetch: globalThis.fetch, hreq: http.request, sreq: https.request };
const where = (x) => (typeof x === "string" ? x : x?.href ?? `${x?.hostname ?? x?.host}:${x?.port}${x?.path ?? ""}`);
globalThis.fetch = (...a) => { requests += 1; targets.push(where(a[0])); return orig.fetch(...a); }; http.request = (...a) => { requests += 1; targets.push(where(a[0])); return orig.hreq(...a); }; https.request = (...a) => { requests += 1; targets.push(where(a[0])); return orig.sreq(...a); };
after(() => { globalThis.fetch = orig.fetch; http.request = orig.hreq; https.request = orig.sreq; });
const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const SYL = ["zor", "bla", "quen", "lo", "mar", "vel", "pel", "tra", "dun", "ska", "mo", "ri", "kel", "fa", "nu", "gor", "thi", "wen", "sul"];
async function names(r, n) { const K = await loadKhora(), out = []; while (out.length < n) { let w = ""; for (let i = 0, k = 2 + Math.floor(r() * 2); i < k; i += 1) w += SYL[Math.floor(r() * SYL.length)]; const nm = w[0].toUpperCase() + w.slice(1); if (!out.includes(nm) && !seenByReader(K, nm)) out.push(nm); } return out; }
const DEF = { act: "define", relation: "succeed", shape: "transitive", giver: "the asker" };

/** The independent gold: what each question should be, from the premises the reader admitted (state.premises, live), the denials, and whether a definition exists. */
function gold(st, ask, defined) {
  const live = [...st.premises.values()].filter((p) => !p.conceded && p.lemma === ask.lemma); // the ASKED relation (a first draft hard-coded "succeed": a bug in the gold, found by its one mismatch)
  const ends = [...new Set(live.flatMap((p) => [p.s, p.o]))], reach = new Map(ends.map((e) => [e, new Set()]));
  for (const p of live) reach.get(p.s).add(p.o);
  if (defined) for (const k of ends) for (const i of ends) if (reach.get(i).has(k)) for (const j of reach.get(k)) reach.get(i).add(j);
  const stated = new Set(live.map((p) => `${p.s}|${p.o}`)), closed = (a, b) => reach.get(a)?.has(b) ?? false;
  const follows = (a, b) => defined && closed(a, b) && !stated.has(`${a}|${b}`) && a !== b;
  if (ask.form === "polar") {
    const id = `${ask.s}|${ask.lemma}|${ask.o}`;
    if (stated.has(`${ask.s}|${ask.o}`)) return { verdict: "stated" };
    if (follows(ask.s, ask.o)) return { verdict: st.denied.has(id) ? "both" : "follows" };
    if (st.denied.has(id)) return { verdict: "denied" };
    return { verdict: "none" };
  }
  const answers = ends.filter((x) => (ask.slot === "object" ? stated.has(`${ask.known}|${x}`) || follows(ask.known, x) : stated.has(`${x}|${ask.known}`) || follows(x, ask.known))).sort();
  return { verdict: answers.length ? (answers.every((x) => (ask.slot === "object" ? stated.has(`${ask.known}|${x}`) : stated.has(`${x}|${ask.known}`))) ? "stated" : "follows") : "none", answers };
}
async function conversation(r) {
  const n = 4 + Math.floor(r() * 3), nm = await names(r, n), edges = [];
  for (let a = 0; a < n; a += 1) for (let b = a + 1; b < n; b += 1) if (r() < 0.4) edges.push([a, b]);
  const defineAt = r() < 0.8 ? 1 + Math.floor(r() * 2) : null, turns = [];
  const say = ([a, b]) => (r() < 0.5 ? `Then ${nm[a]} succeeded ${nm[b]}.` : `${nm[a]} succeeded ${nm[b]}.`);
  const shuffled = edges.map((e) => [r(), e]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  const nT = 3 + Math.floor(r() * 3);
  for (let t = 1; t <= nT; t += 1) {
    const stmts = shuffled.filter((_, i) => i % nT === t - 1).map(say);
    const qs = Array.from({ length: 1 + Math.floor(r() * 2) }, () => { const a = Math.floor(r() * n), b = Math.floor(r() * n), k = r(); return k < 0.5 ? `Did ${nm[a]} succeed ${nm[b]}?` : k < 0.75 ? `Who did ${nm[a]} succeed?` : `Who succeeded ${nm[b]}?`; });
    const deny = t > 2 && edges.length && r() < 0.5 ? [(() => { const [a, b] = edges[Math.floor(r() * edges.length)]; return `Then ${nm[a]} did not succeed ${nm[b]}.`; })()] : [];
    turns.push({ text: [...stmts, ...deny, ...qs].join(" ") || `Who succeeded ${nm[0]}?`, acts: defineAt === t ? [DEF] : [] });
  }
  return { turns, defineAt };
}
let RUN = null;
async function runAll() {
  if (RUN) return RUN;
  const r = lcg(91), out = { checked: 0, verdicts: {}, recs: 0, evas: 0, refusals: {}, mismatches: [], unread: 0, statements: 0, convs: [] };
  for (let c = 0; c < 60; c += 1) {
    const plan = await conversation(r), conv = await openConversation();
    let defined = false; const lastSeen = new Map();
    for (const [ti, t] of plan.turns.entries()) {
      if (t.acts.length) defined = true;
      const res = await conv.turn(t.text, { acts: t.acts });
      for (const x of res.refused) out.refusals[x.type] = (out.refusals[x.type] ?? 0) + 1;
      out.statements += res.read.sentences.filter((s) => s.mood === "statement").length;
      out.unread += res.refused.filter((x) => x.type === "not_read_as_a_relation").length;
      for (const q of conv.state.questions) {
        const g = gold(conv.state, q.ask, defined); out.checked += 1; out.verdicts[q.last.verdict] = (out.verdicts[q.last.verdict] ?? 0) + 1;
        if (g.verdict !== q.last.verdict || (q.ask.form === "wh" && JSON.stringify(g.answers) !== JSON.stringify(q.last.answers ?? []))) {
          const K = await loadKhora(), k = q.ask.known ?? q.ask.s;
          out.mismatches.push({ c, turn: ti + 1, q: q.text, got: q.last, want: g, premises: [...conv.state.premises.values()].filter((p) => p.s === k || p.o === k).map((p) => ({ id: p.id, conceded: !!p.conceded, text: p.text })), ledger: K.hl.foldNotes(conv.state.log).map((n) => n.id).filter((id) => id.includes(k)), denied: [...conv.state.denied.keys()].filter((x) => x.includes(k)), transcript: conv.state.transcript.slice(-400) });
        }
        // V2: REC exactly when changed
        const prev = lastSeen.get(q.addr), now = JSON.stringify([q.last.verdict, q.last.answers]);
        const recHere = res.entries.some((e) => e.kind === "conv-rec" && e.addr === q.addr), evaHere = res.entries.some((e) => e.kind === "conv-eva" && e.addr === q.addr);
        if (prev !== undefined && (prev !== now) !== recHere) out.mismatches.push({ c, turn: ti + 1, q: q.text, rec: recHere, changed: prev !== now });
        if (evaHere !== (prev === undefined || prev !== now)) out.mismatches.push({ c, turn: ti + 1, q: q.text, eva: evaHere });
        if (recHere) out.recs += 1; if (evaHere) out.evas += 1;
        lastSeen.set(q.addr, now);
      }
    }
    out.convs.push({ conv, plan });
  }
  RUN = out; return out;
}

T("V1 GOLD and V2 RECORD: every verdict and answer set, after every turn of 60 seeded conversations, equals the independent recomputation; REC exactly when something changed", async (t) => {
  const o = await runAll();
  t.diagnostic(`checked ${o.checked} question-states; verdicts ${JSON.stringify(o.verdicts)}; EVA ${o.evas}, REC ${o.recs}; statements ${o.statements}, not read as a relation ${o.unread}; refusals ${JSON.stringify(o.refusals)}`);
  for (const m of o.mismatches.slice(0, 3)) t.diagnostic("MISMATCH " + JSON.stringify(m));
  assert.deepEqual(o.mismatches.slice(0, 5), [], `${o.mismatches.length} mismatches`);
  assert.ok(o.checked > 300 && o.recs > 0 && (o.verdicts.follows ?? 0) > 0 && (o.verdicts.none ?? 0) > 0 && (o.verdicts.stated ?? 0) > 0, "the verdict kinds and revisions were exercised");
});
T("V3 MOOD: a turn that only asks leaves the premises unchanged, though the reader made an edge of the polar question", async () => {
  const c = await openConversation();
  const r1 = await c.turn("Did Zorblat succeed Marivel?");
  assert.deepEqual(r1.premises, []); assert.ok(r1.findings.questionEdges >= 1, "the reader's polar question edge is counted"); assert.equal(r1.said[0].text, FRAMES.none());
});
T("V4 LICENCE: with no definition no verdict is ever follows or both", async () => {
  const o = await runAll(); let checked = 0;
  for (const { conv, plan } of o.convs) if (plan.defineAt === null) for (const q of conv.state.questions) { assert.ok(!["follows", "both"].includes(q.last.verdict), q.text); checked += 1; }
  assert.ok(checked > 0, "conversations without a definition were exercised");
});
T("V5 READ-BACK and V6 WORDS: every follows sentence, read back in its transcript by the canonical door, gives the asked relation, and every word is a premise face, the realized verb or a frame word", async (t) => {
  const o = await runAll(), R = await kernelImport("khora", "native/reading.js"); let readBack = 0;
  const FRAME_WORDS = new Set(["Yes.", "That", "follows", "from", "and", "rests", "on", "Both.", "But", "it", "was", "also", "said:"]);
  for (const { conv } of o.convs) {
    const faces = new Set([...conv.state.premises.values()].flatMap((p) => [p.sFace, p.oFace]));
    for (const q of conv.state.questions) if (q.ask.form === "polar" && q.last.verdict === "follows") {
      const facesOf = (ident) => [...conv.state.premises.values()].map((p) => (p.s === ident ? p.sFace : p.o === ident ? p.oFace : null)).find(Boolean);
      const verb = [...conv.state.premises.values()].find((p) => p.lemma === "succeed")?.verbForm;
      const sentence = `${facesOf(q.ask.s)} ${verb} ${facesOf(q.ask.o)}.`;
      for (const word of sentence.split(" ")) { const bare = word.endsWith(".") ? word.slice(0, -1) : word; assert.ok(faces.has(bare) || bare === verb || FRAME_WORDS.has(word), "a word not from the record: " + word); }
      const w = await R.readDocument(`${conv.state.transcript}\n${sentence}`, { language: "en", rows: true, minCharacters: 1 });
      const last = w.sentences.length - 1, edge = w.edges.find((x) => Number(String(x.clause).slice(1, String(x.clause).indexOf("."))) === last);
      assert.ok(edge, "the read-back found no relation in: " + sentence);
      assert.deepEqual([edge.end1, edge.end2], [q.ask.s, q.ask.o], "the read-back is a different relation: " + sentence);
      readBack += 1;
    }
  }
  t.diagnostic(`read back ${readBack} generated sentences through the canonical door`);
  assert.ok(readBack > 0);
});
T("V7 THE DOOR: each turn is one read through readDocument, so the pharos log gains exactly one khora entry per turn", async () => {
  const dir = path.join(os.tmpdir(), "khora-test-pharos");
  const count = () => { let n = 0; if (!fs.existsSync(dir)) return 0; for (const f of fs.readdirSync(dir)) if (f.endsWith(".jsonl")) n += fs.readFileSync(path.join(dir, f), "utf8").split("\n").filter((l) => l.includes("readDocument")).length; return n; };
  const before = count(), c = await openConversation();
  await c.turn("Then Zorblat succeeded Quenlo."); await c.turn("Then Quenlo succeeded Marivel. Did Zorblat succeed Marivel?", { acts: [DEF] }); await c.turn("Who did Zorblat succeed?");
  assert.equal(c.state.reads, 3); assert.equal(count() - before, 3, "the pharos log did not gain one readDocument entry per turn");
});
T("V8 HONEST: an unread statement is reported, a definition without a giver is refused, a denial is not overridden, the lexicon gap is carried, and no request goes anywhere but the lexicon door or a file", async (t) => {
  const c = await openConversation();
  const r1 = await c.turn("Zorblat succeeded Quenlo.");
  assert.ok(r1.refused.some((x) => x.type === "not_read_as_a_relation"), "a sentence-initial-only name leaves the statement unread, and it is said so: " + JSON.stringify(r1.refused));
  assert.ok(Array.isArray(r1.gaps), "the read's gaps are carried on the turn");
  const r2 = await c.turn("Then Pell succeeded Marivel.", { acts: [{ act: "define", relation: "succeed", shape: "transitive" }] });
  assert.ok(r2.refused.some((x) => x.type === "bad_definition"));
  const c2 = await openConversation();
  await c2.turn("Then Quenlo did not succeed Marivel.");
  const r3 = await c2.turn("Then Quenlo succeeded Marivel.");
  assert.ok(r3.refused.some((x) => x.type === "contradicts_a_denial"), JSON.stringify(r3.refused)); assert.deepEqual(r3.premises, []);
  await runAll();
  const off = targets.filter((x) => !(x.startsWith("file:") || x.includes("127.0.0.1:11450/v1/batch")));
  t.diagnostic(`requests over the file: ${requests} (hyperlexicon door ${targets.filter((x) => x.includes("11450")).length}, files ${targets.filter((x) => x.startsWith("file:")).length}, anything else ${off.length})`);
  assert.deepEqual(off, [], "a request went somewhere other than the lexicon door or a local file");
});
T("the do-support misparse is a typed refusal, never an answer about 'do'", async () => {
  const c = await openConversation();
  await c.turn("Bladunzor succeeded Mogor. Then Mogor succeeded Nublagor.", { acts: [DEF] });
  const r = await c.turn("Who did Mogor succeed?");
  const refusedHere = r.refused.some((x) => x.type === "wh_misparse"), answered = c.state.questions.some((q) => q.text === "Who did Mogor succeed?");
  assert.ok(refusedHere !== answered, "either it is read and answered, or it is refused as misparsed, never both and never neither");
  if (answered) assert.deepEqual(c.state.questions.find((q) => q.text === "Who did Mogor succeed?").last.answers, ["nublagor"]);
});
T("BOTH: denying what follows from what was said is reported as an inconsistency (both), with both grounds, never resolved silently", async () => {
  const c = await openConversation();
  await c.turn("Then Zorblat succeeded Quenlo. Then Quenlo succeeded Marivel.", { acts: [DEF] });
  const r = await c.turn("Then Zorblat did not succeed Marivel. Did Zorblat succeed Marivel?");
  const q = c.state.questions.find((x) => x.text === "Did Zorblat succeed Marivel?");
  assert.equal(q.last.verdict, "both");
  const said = r.said.find((s) => s.kind === "both").text;
  assert.ok(said.startsWith("Both. Zorblat succeeded Marivel."), said);
  assert.ok(said.includes("“Then Zorblat succeeded Quenlo.”") && said.includes("“Then Quenlo succeeded Marivel.”") && said.includes("“Then Zorblat did not succeed Marivel.”"), "grounds are quoted VERBATIM from the asker's spans: " + said);
});
