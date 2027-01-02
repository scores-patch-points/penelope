// Her step on the log for a saying, with what the other parts write planted by hand. Each check runs her code in a process handed the log library and nothing else
// (no kit with a reader, no JANUS_ALIASES), which is how the instance starts her.
//   before   what each sentence is for, and what a word never met is taken for, from the reader's reads on the log: one penelope.before for each sentence; run again it adds nothing
//   worded   a clause janus wrote as referents and roles is read with the key and meaning of janus's own janus.worded entry; with none beside it, it is refused
//   asks     her way back asks the reader on the log and stops (one ask for the same need); with the reader's answer there it goes on; a refusal is thrown as what it says
// The records are made by hand, so nothing here says how well anything is read. Needs PHAROS_LIB (the log library); skipped without it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const HERE = path.dirname(fileURLToPath(import.meta.url)), env = { PATH: process.env.PATH, PHAROS_LIB: process.env.PHAROS_LIB }, tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "penelope-saying-"));
/** run a few lines of her code in a process of its own, handed only the log library; → what it printed, as JSON */
const alone = (code) => JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", code], { cwd: HERE, encoding: "utf8", env, stdio: ["ignore", "pipe", "inherit"] }).trim().split("\n").at(-1));
const kind = (h, name, cell) => { if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } }); };
const rec = (text, last, extra = {}) => ({ language: "eng", surface: { text: `${text}${last}`, keyOfId: { 1: "n1", 2: "n2" }, lines: ["1\tdogs", "2\tsleep"] }, meaning: { nodes: [{ key: "n2", lemma: "sleep", upos: "VERB", markers: [], feats: [{ name: "VerbForm", value: "Fin" }] }, { key: "n1", lemma: "dog", upos: "NOUN", markers: [], feats: [] }], markers: [], arcs: [{ from: null, to: "n2", rel: "root" }, { from: "n2", to: "n1", rel: "nsubj", karaka: "kartṛ" }] }, ...extra });

test("before: one entry for each sentence, with what it is for and what a word never met is taken for; a second fold adds nothing", needs, () => {
  const dir = tmp(), I = P.open("khora", { dir, writer: "elinor" }), R = P.open("khora", { dir, writer: "panini" }); kind(I, "instance.saying", "INS·Figure"); kind(R, "panini.sentence_read", "INS·Figure"); kind(R, "panini.saying_read", "INS·Figure");
  const second = { guess: true, changes: [{ from: "dogz", to: "dogs", at: 0, near: true, tried: [{ form: "dogs", listed: true }] }], text: "dogs sleep.", meaning: rec("dogs sleep", ".").meaning };
  const records = [rec("dogz sleep", ".", { second }), rec("dogs sleep", "?")], saying = P.weave(I, { cell: "INS·Figure", kind: "instance.saying", addr: "saying:0", body: { source: "asker:test", who: "test", text: "dogz sleep. dogs sleep?", language: "eng" } }).id;
  const reads = records.map((r, n) => P.weave(R, { cell: "INS·Figure", kind: "panini.sentence_read", addr: `sentence_read:${saying}:${n}`, of: [saying], body: { source: "asker:test", language: "eng", text: r.surface.text, records: P.putBlob(R, Buffer.from(JSON.stringify([r]))), sentences: 1, gaps: [], detail: [], codec: "by hand", saying, n } }).id);
  P.weave(R, { cell: "INS·Figure", kind: "panini.saying_read", addr: `saying_read:${saying}`, of: [saying, ...reads], body: { saying, source: "asker:test", language: "eng", records: P.putBlob(R, Buffer.from(JSON.stringify(records))), sentences: 2, gaps: [] } });
  const step = path.join(HERE, "saying-step.mjs"), run = () => JSON.parse(execFileSync(process.execPath, [step, dir, "before", saying], { encoding: "utf8", env, stdio: ["ignore", "pipe", "inherit"] }).trim().split("\n").at(-1));
  assert.deepEqual(run(), { done: true }); const all = () => P.entries(P.open("khora", { dir, writer: "look" })), B = all().filter((e) => e.kind === "penelope.before");
  assert.deepEqual(B.map((b) => [b.body.n, b.body.act, b.body.intent.intent, b.body.read, b.of]), [[0, "statement", "tells", reads[0], [reads[0]]], [1, "question", "asks", reads[1], [reads[1]]]]);
  assert.deepEqual(B[0].body.taken[0].took.map((t) => [t.from, t.to, t.state]), [["dogz", "dogs", "held"]], "listed and near: two signs, held"); assert.deepEqual(B[1].body.taken, [null]);
  const n = all().length; assert.deepEqual(run(), { done: true }); assert.equal(all().length, n, "nothing is written twice");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("worded: a split clause is read from janus's own entry beside it, and refused without one", needs, () => {
  const out = alone(`import { worded } from "./worded.mjs";
    const clause = { id: "c1", kind: "clause", addr: "clause:o:0:0", body: { split: 1, key: "filed-under", meaning: { nodes: [{ key: "n1", referent: "r1" }] }, observation: "o" } }, whole = { id: "c0", kind: "clause", addr: "clause:x", body: { key: "k", meaning: {} } };
    const w = worded([clause, whole, { id: "w1", kind: "janus.worded", body: { clause: "c1", key: "ref:abc", meaning: { nodes: [{ key: "n1", lemma: "dog" }] } } }]); let refused = null; try { worded([clause]); } catch (e) { refused = e.message; }
    console.log(JSON.stringify({ body: w[0].body, same: w[1] === whole, refused }));`);
  assert.deepEqual(out.body, { observation: "o", key: "ref:abc", filed: "filed-under", claim: { nodes: [{ key: "n1", referent: "r1" }] }, meaning: { nodes: [{ key: "n1", lemma: "dog" }] } });
  assert.equal(out.same, true, "a clause written whole passes through"); assert.match(out.refused, /no_worded_for_clause/);
});

test("asks: she writes what she needs of the reader once and stops; with the answer on the log she goes on; a refusal is thrown as what it says", needs, () => {
  const dir = tmp(), I = P.open("khora", { dir, writer: "elinor" }); kind(I, "instance.saying", "INS·Figure"); const saying = P.weave(I, { cell: "INS·Figure", kind: "instance.saying", addr: "saying:0", body: { source: "asker:test", text: "x", language: "eng" } }).id;
  const rows = [{ id: 1, form: "dogs", lemma: "dog", upos: "NOUN", feats: "Number=Plur", head: 2, deprel: "nsubj" }, { id: 2, form: "sleep", lemma: "sleep", upos: "VERB", feats: "VerbForm=Fin", head: 0, deprel: "root" }];
  const ask = (what) => alone(`import { pharos as P } from "./outside.mjs"; import * as SAY from "./say-eot.mjs";
    const h = P.open("khora", { dir: ${JSON.stringify(dir)}, writer: "penelope" }), waiting = SAY.askBy({ P, h, saying: ${JSON.stringify(saying)} }), rows = ${JSON.stringify(rows)}; let out;
    try { ${what} } catch (e) { out = { pending: !!e.pending, error: e.pending ? null : e.message }; } console.log(JSON.stringify({ ...out, waiting: waiting() }));`);
  const first = ask(`try { await SAY.recordOf(rows, { language: "eng" }); } catch (e) { if (!e.pending) throw e; } out = { record: await SAY.recordOf(rows, { language: "eng" }) };`); assert.deepEqual([first.pending, first.waiting], [true, 2]);
  const all = () => P.entries(P.open("khora", { dir, writer: "look" })), asks = all().filter((e) => e.kind === "penelope.to_record"); assert.equal(asks.length, 1, "the same need is asked once"); assert.deepEqual([asks[0].body.saying, asks[0].body.language, asks[0].body.doc.tokens.length, asks[0].of], [saying, "eng", 2, [saying]]);
  const R = P.open("khora", { dir, writer: "panini" }); kind(R, "panini.record", "INS·Figure"); const record = { surface: { text: "dogs sleep", lines: [] }, meaning: { nodes: [] } }; P.weave(R, { cell: "INS·Figure", kind: "panini.record", addr: `answer:${asks[0].id}`, of: [asks[0].id], body: { ask: asks[0].id, record } });
  const second = ask(`out = { record: await SAY.recordOf(rows, { language: "eng" }) };`); assert.deepEqual([second.record, second.waiting], [record, 0]); assert.equal(all().filter((e) => e.kind === "penelope.to_record").length, 1);
  const third = ask(`out = await SAY.write(${JSON.stringify(record)}, { code: "eng" });`); assert.equal(third.pending, true); const say = all().find((e) => e.kind === "penelope.to_say"); assert.deepEqual([say.body.language, say.body.record], ["eng", record]);
  kind(R, "panini.words", "INS·Figure"); P.weave(R, { cell: "INS·Figure", kind: "panini.words", addr: `answer:${say.id}`, of: [say.id], body: { ask: say.id, text: "Dogs sleep", gaps: [{ gap: "form_unattested", lemma: "dog" }] } });
  const fourth = ask(`out = await SAY.write(${JSON.stringify(record)}, { code: "eng" });`); assert.deepEqual([fourth.text, fourth.gaps], ["Dogs sleep", [{ gap: "form_unattested", lemma: "dog" }]]);
  const other = rows.map((r) => ({ ...r, lemma: r.lemma + "x" })), fifth = ask(`rows.forEach((r) => (r.lemma += "x")); out = { record: await SAY.recordOf(rows, { language: "eng" }) };`); assert.equal(fifth.pending, true);
  const a2 = all().filter((e) => e.kind === "penelope.to_record").find((e) => e.body.doc.tokens[0].lemma === other[0].lemma); P.weave(R, { cell: "INS·Figure", kind: "panini.record", addr: `answer:${a2.id}`, of: [a2.id], body: { ask: a2.id, refused: "the reader could not make a record of these rows" } });
  const sixth = ask(`rows.forEach((r) => (r.lemma += "x")); out = { record: await SAY.recordOf(rows, { language: "eng" }) };`); assert.equal(sixth.error, "the reader could not make a record of these rows");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("said back by her the persons change about, and a claim with its subject left to the verb is said back too; a reader that does not turn them gives nothing", needs, () => {
  const go = (turns, premise = "cansado") => { const dir = tmp(), I = P.open("khora", { dir, writer: "elinor" }), R = P.open("khora", { dir, writer: "panini" }); kind(I, "instance.saying", "INS·Figure"); for (const k of ["panini.record", "panini.words", "panini.agreed"]) kind(R, k, "INS·Figure");
    const saying = P.weave(I, { cell: "INS·Figure", kind: "instance.saying", addr: "saying:0", body: { source: "asker:test", text: "x", language: "spa" } }).id, L = (lemma) => ({ language: "spa", meaning: { nodes: [] }, surface: { text: `Estoy ${lemma}.`, lines: [`1\tEstoy\testar\tAUX\t_\tPerson=1\t2\tcop\t_\t_`, `2\t${lemma}\t${lemma}\tADJ\t_\t_\t0\troot\t_\t_`] } });
    for (let i = 0; i < 9; i++) { const out = alone(`import { pharos as P } from "./outside.mjs"; import * as SAY from "./say-eot.mjs"; const h = P.open("khora", { dir: ${JSON.stringify(dir)}, writer: "penelope" }); SAY.askBy({ P, h, saying: ${JSON.stringify(saying)} }); let out;
        try { out = await SAY.concludeOf({ premises: [${JSON.stringify(L(premise))}], asked: ${JSON.stringify(L("cansado"))}, language: "spa", W: { code: "spa", constructions: {} } }); } catch (e) { if (!e.pending) throw e; out = { pending: true }; } console.log(JSON.stringify(out));`);
      if (!out.pending) { fs.rmSync(dir, { recursive: true, force: true }); return out; }
      const all = P.entries(P.open("khora", { dir, writer: "look" })), done = new Set(all.map((e) => e.body?.ask)); // the reader's answers, planted by hand
      for (const e of all.filter((x) => x.kind.startsWith("penelope.to_") && !done.has(x.id))) { const [k, body] = e.kind === "penelope.to_record" ? ["panini.record", { record: { meaning: {}, surface: { text: "", lines: e.body.doc.lines } } }] : e.kind === "penelope.to_agree" ? ["panini.agreed", { rows: e.body.rows.map((r) => ({ ...r, feats: String(r.feats).replace("Person=1", "Person=2") })), changed: [], ...(turns ? { turned: true } : {}) }] : ["panini.words", { text: `${e.body.record.surface.lines.join(" ").includes("Person=2") ? "Estás" : "Estoy"} cansado.`, gaps: [] }];
        P.weave(R, { cell: "INS·Figure", kind: k, addr: `answer:${e.id}`, of: [e.id], body: { ask: e.id, ...body } }); } } };
  const yes = go(true); assert.equal(yes.text, "Estás cansado.", JSON.stringify(yes)); const not = go(false); assert.deepEqual([not.text, not.gaps.at(-1).gap], [null, "whose_i_is_unturned"]); assert.equal(go(true, "feliz").gaps[0].gap, "chain_not_walked", "something else was told");
});

test("what was told is said for an answer only where it says what was asked: another in the same doing is not it, in whatever words", needs, () => {
  // made-up words: whoever reads this cannot lean on a language. "Mia woto pru Leo" is told; what is asked names Leo, or another, or asks which
  const L = (who, whom, more = []) => { const rows = [[who, "PROPN", 2, "nsubj", "_"], ["woto", "VERB", 0, "root", "_"], ["pru", "ADP", 4, "case", "_"], [whom, "PROPN", 2, "obl", "_"], ...more]; return { language: "spa", meaning: { nodes: [] }, surface: { text: `${rows.map((r) => r[0]).join(" ")}.`, lines: rows.map(([w, u, h, d, f], i) => [i + 1, w, w, u, "_", f, h, d, "_", "_"].join("\t")) } }; };
  const go = (premises, asked) => { const dir = tmp(), I = P.open("khora", { dir, writer: "elinor" }), R = P.open("khora", { dir, writer: "panini" }); kind(I, "instance.saying", "INS·Figure"); for (const k of ["panini.record", "panini.words"]) kind(R, k, "INS·Figure");
    const saying = P.weave(I, { cell: "INS·Figure", kind: "instance.saying", addr: "saying:0", body: { source: "asker:test", text: "x", language: "spa" } }).id;
    for (let i = 0; i < 9; i++) { const out = alone(`import { pharos as P } from "./outside.mjs"; import * as SAY from "./say-eot.mjs"; const h = P.open("khora", { dir: ${JSON.stringify(dir)}, writer: "penelope" }); SAY.askBy({ P, h, saying: ${JSON.stringify(saying)} }); let out;
        try { out = await SAY.concludeOf({ premises: ${JSON.stringify(premises)}, asked: ${JSON.stringify(asked)}, language: "spa", W: { code: "spa", constructions: {} } }); } catch (e) { if (!e.pending) throw e; out = { pending: true }; } console.log(JSON.stringify(out));`);
      if (!out.pending) { fs.rmSync(dir, { recursive: true, force: true }); return out; }
      const all = P.entries(P.open("khora", { dir, writer: "look" })), done = new Set(all.map((e) => e.body?.ask));
      for (const e of all.filter((x) => x.kind.startsWith("penelope.to_") && !done.has(x.id))) { const [k, body] = e.kind === "penelope.to_record" ? ["panini.record", { record: { meaning: {}, surface: { text: "", lines: e.body.doc.lines } } }] : ["panini.words", { text: e.body.record.surface.lines.map((l) => l.split("\t")[1]).join(" "), gaps: [] }];
        P.weave(R, { cell: "INS·Figure", kind: k, addr: `answer:${e.id}`, of: [e.id], body: { ask: e.id, ...body } }); } } };
  const told = [L("Mia", "Leo"), L("Ana", "Leo")];
  assert.equal(go(told, L("Mia", "Leo")).text, "Mia woto pru Leo");
  const other = go(told, L("Mia", "Ana")); assert.deepEqual([other.text, other.gaps.at(-1)], [null, { gap: "not_what_was_asked", without: ["Ana"] }]);
  assert.equal(go(told, L("Mia", "city", [["whi", "DET", 4, "det", "PronType=Int"]])).text, "Mia woto pru Leo", "what is asked for is not looked for");
});

test("the conclusion is said as the question said it: the article and the gender the asker gave, where the telling gave another or none", needs, () => {
  // made-up words again. "Every dax is fep", "Lun is a dax"; asked "Lun is una fep?" with the article and a gender no telling showed
  const R_ = (rows) => ({ language: "spa", meaning: { nodes: [] }, surface: { text: `${rows.map((r) => r[0]).join(" ")}.`, lines: rows.map(([w, l, u, f, h, d], i) => [i + 1, w, l, u, "_", f, h, d, "_", "_"].join("\t")) } });
  const cop = ["bi", "bi", "AUX", "VerbForm=Fin", 0, "cop"], at = (r, h) => [...r.slice(0, 4), h, r[5]], src = fs.readFileSync(path.join(HERE, "say-eot.mjs"), "utf8"); assert.ok(src.includes("said_as_asked"));
  const rule = R_([["tot", "tot", "DET", "PronType=Tot", 2, "det"], ["dax", "dax", "NOUN", "_", 4, "nsubj"], at(cop, 4), ["fep", "fep", "ADJ", "Gender=Masc", 0, "root"]]), fact = R_([["Lun", "Lun", "PROPN", "_", 4, "nsubj"], at(cop, 4), ["un", "un", "DET", "Gender=Masc", 4, "det"], ["dax", "dax", "NOUN", "_", 0, "root"]]);
  const asked = R_([["Lun", "Lun", "PROPN", "_", 4, "nsubj"], at(cop, 4), ["una", "un", "DET", "Gender=Fem", 4, "det"], ["fep", "fep", "NOUN", "Gender=Fem", 0, "root"]]);
  const dir = tmp(), I = P.open("khora", { dir, writer: "elinor" }), R = P.open("khora", { dir, writer: "panini" }); kind(I, "instance.saying", "INS·Figure"); for (const k of ["panini.record", "panini.words"]) kind(R, k, "INS·Figure");
  const saying = P.weave(I, { cell: "INS·Figure", kind: "instance.saying", addr: "saying:0", body: { source: "asker:test", text: "x", language: "spa" } }).id; let out = null;
  for (let i = 0; i < 9 && !out?.gaps; i++) { out = alone(`import { pharos as P } from "./outside.mjs"; import * as SAY from "./say-eot.mjs"; const h = P.open("khora", { dir: ${JSON.stringify(dir)}, writer: "penelope" }); SAY.askBy({ P, h, saying: ${JSON.stringify(saying)} }); let out;
      try { out = await SAY.concludeOf({ premises: ${JSON.stringify([rule, fact])}, asked: ${JSON.stringify(asked)}, language: "spa", W: { code: "spa" } }); } catch (e) { if (!e.pending) throw e; out = { pending: true }; } console.log(JSON.stringify(out));`);
    const all = P.entries(P.open("khora", { dir, writer: "look" })), done = new Set(all.map((e) => e.body?.ask));
    for (const e of all.filter((x) => x.kind.startsWith("penelope.to_") && !done.has(x.id))) { const [k, body] = e.kind === "penelope.to_record" ? ["panini.record", { record: { meaning: {}, surface: { text: "", lines: e.body.doc.lines } } }] : ["panini.words", { text: e.body.record.surface.lines.map((l) => l.split("\t")[1]).join(" "), gaps: [] }]; P.weave(R, { cell: "INS·Figure", kind: k, addr: `answer:${e.id}`, of: [e.id], body: { ask: e.id, ...body } }); } }
  fs.rmSync(dir, { recursive: true, force: true }); const rows = out.record.surface.lines.map((l) => l.split("\t")), pred = rows.find((r) => r[6] === "0"), det = rows.find((r) => r[7] === "det");
  assert.ok(out.gaps.some((g) => g.gap === "said_as_asked"), JSON.stringify(out.gaps)); assert.deepEqual([pred[3], pred[5], det?.[2], det?.[5]], ["NOUN", "Gender=Fem", "un", "Gender=Fem"]);
});

test("earlier: which earlier talk of the same person this one is taken for stands on the log as her entry, with the talks janus may ask; nobody named, none; a second fold adds nothing", needs, () => {
  const dir = tmp(), I = P.open("khora", { dir, writer: "elinor" }), R = P.open("khora", { dir, writer: "panini" }), K = P.open("khora", { dir, writer: "khora" }), J = P.open("khora", { dir, writer: "janus" });
  kind(I, "instance.saying", "INS·Figure"); kind(R, "panini.sentence_read", "INS·Figure"); kind(R, "panini.saying_read", "INS·Figure"); kind(K, "observation", "INS·Figure"); kind(J, "clause", "SEG·Figure"); kind(J, "janus.worded", "SIG·Figure");
  const M = (doing, doer, done) => ({ nodes: [[doing, "VERB"], [doer, "NOUN"], [done, "NOUN"]].map(([lemma, upos], i) => ({ key: `n${i}`, lemma, upos, markers: [], feats: [] })), markers: [], arcs: [{ from: null, to: "n0", rel: "root" }, { from: "n0", to: "n1", rel: "nsubj", karaka: "kartṛ" }, { from: "n0", to: "n2", rel: "obj", karaka: "karman" }] });
  // one saying of a talk, as the instance, the reader, khôra and janus leave it on the log (planted by hand; no code of theirs is run)
  const said = (who, whose, list) => { const source = `asker:${who}`, records = list.map((m) => ({ language: "eng", surface: { text: m.nodes.map((n) => n.lemma).join(" ") }, meaning: m }));
    const saying = P.weave(I, { cell: "INS·Figure", kind: "instance.saying", addr: `saying:${source}:${P.entries(I).length}`, body: { source, who, text: "by hand", language: "eng", ...(whose ? { whose } : {}) } }).id;
    const reads = records.map((r, n) => P.weave(R, { cell: "INS·Figure", kind: "panini.sentence_read", addr: `sentence_read:${saying}:${n}`, of: [saying], body: { source, language: "eng", text: r.surface.text, records: P.putBlob(R, Buffer.from(JSON.stringify([r]))), sentences: 1, gaps: [], detail: [], codec: "by hand", saying, n } }).id);
    P.weave(R, { cell: "INS·Figure", kind: "panini.saying_read", addr: `saying_read:${saying}`, of: [saying, ...reads], body: { saying, source, language: "eng", records: P.putBlob(R, Buffer.from(JSON.stringify(records))), sentences: records.length, gaps: [] } });
    records.forEach((r, n) => { const o = P.weave(K, { cell: "INS·Figure", kind: "observation", addr: `obs:${saying}:${n}`, of: [reads[n]], body: { source, act: "statement", language: "eng", records: [r], gaps: [] } });
      const c = P.weave(J, { cell: "SEG·Figure", kind: "clause", addr: `clause:${o.id}:0:0`, of: [o.id], body: { source, observation: o.id, record: 0, polarity: "affirm", asserted: true, relation: "root", key: `ref:${n}`, split: true, meaning: { ...r.meaning, nodes: r.meaning.nodes.map(({ lemma, ...x }) => x) } } });
      P.weave(J, { cell: "SIG·Figure", kind: "janus.worded", addr: `worded:${c.id}`, of: [c.id], body: { clause: c.id, key: r.surface.text, meaning: r.meaning } }); });
    return saying; };
  const step = path.join(HERE, "saying-step.mjs"), fold = (saying) => JSON.parse(execFileSync(process.execPath, [step, dir, "earlier", saying], { encoding: "utf8", env, stdio: ["ignore", "pipe", "inherit"] }).trim().split("\n").at(-1));
  const all = () => P.entries(P.open("khora", { dir, writer: "look" })), mine = (saying) => all().filter((e) => e.kind === "penelope.same_talk" && e.body.saying === saying);
  const story = [M("sow", "farmer", "corn"), M("sell", "farmer", "corn")], other = [M("open", "doctor", "letter"), M("pay", "doctor", "bank")];
  const a = said("t1", "ann", story), b = said("t2", "ann", other); assert.deepEqual(fold(a), { done: true }); assert.deepEqual(fold(b), { done: true });
  assert.deepEqual(mine(a).map((e) => [e.by, e.body.source, e.body.whose, e.body.takes, e.body.also]), [["penelope", "asker:t1", "ann", null, []]], "the first talk is taken for nothing");
  const c = said("t3", "ann", story); fold(c); const got = mine(c)[0]; assert.ok(got.body.takes, "the same things said again are known"); assert.deepEqual(got.body.also, ["asker:t1"]); assert.ok(got.of.includes(c));
  const bo = said("u1", "bo", story); fold(bo); assert.equal(mine(bo)[0].body.takes, null, "another person's talk is not known by it"); assert.deepEqual(mine(bo)[0].body.also, []);
  const nobody = said("x1", null, story); fold(nobody); assert.deepEqual([mine(nobody)[0].body.whose, mine(nobody)[0].body.takes, mine(nobody)[0].body.also], [null, null, []], "with nobody named a talk is compared with none");
  const n = all().length; fold(c); fold(a); assert.equal(all().length, n, "nothing is written twice");
  fs.rmSync(dir, { recursive: true, force: true });
});
