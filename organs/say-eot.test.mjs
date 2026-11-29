// organs/say-eot.test.mjs — penelope's way back, falsified. Run: node --test organs/say-eot.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadWriter, coreOf, compose, recordOf, write } from "./say-eot.mjs";
import { kernelHas, kernelImport } from "./kernel-reach.mjs";

const skip = kernelHas("khora", "native/kernel/eot-realize.js") ? false : "khora-absent";
const T = (name, fn) => test(name, { skip }, fn);
const row = (id, form, lemma, upos, head, deprel, feats = "_") => ({ id, form, lemma, upos, head, deprel, feats });

T("a language with no grammar is the typed gap no_grammar, and writing with it says so", async () => {
  const W = await loadWriter("zzz");
  assert.equal(W.gap, "no_grammar");
  const out = await write({ meaning: { nodes: [], arcs: [], markers: [] } }, W);
  assert.equal(out.text, null); assert.equal(out.gaps[0].gap, "no_grammar");
});
T("negation is chosen by the UD feature Polarity=Neg, never by the word: a 'not' with no such feature is not taken, and one with it is", async () => {
  const rows = [row(1, "Quenlo", "Quenlo", "PROPN", 4, "nsubj"), row(2, "did", "do", "AUX", 4, "aux"), row(3, "not", "not", "PART", 4, "advmod"), row(4, "succeed", "succeed", "VERB", 0, "root"), row(5, "Marivel", "Marivel", "PROPN", 4, "obj")];
  assert.equal(coreOf(rows, 4).neg.length, 0, "the bare word is not read as negation");
  rows[2].feats = "Polarity=Neg";
  assert.equal(coreOf(rows, 4).neg.length, 1);
  assert.deepEqual(coreOf(rows, 4).subj.map((r) => r.form), ["Quenlo"]); assert.deepEqual(coreOf(rows, 4).aux.map((r) => r.form), ["did"]);
});
T("compose re-heads parts into one clause: the predicate is root, the subject and object subtrees hang on it, internal heads survive", async () => {
  const det = row(7, "the", "the", "DET", 8, "det"), war = row(8, "Warden", "Warden", "PROPN", 2, "obj"), pred = row(2, "succeeded", "succeed", "VERB", 0, "root"), z = row(5, "Zorblat", "Zorblat", "PROPN", 9, "obj");
  const out = compose({ subj: [z], pred, obj: [war, det] });
  const by = (f) => out.find((r) => r.form === f);
  assert.equal(by("succeeded").head, 0); assert.equal(by("Zorblat").deprel, "nsubj", "a referent takes the role of the new event"); assert.equal(by("Zorblat").head, by("succeeded").id);
  assert.equal(by("Warden").head, by("succeeded").id); assert.equal(by("the").head, by("Warden").id, "a part's internal head is kept");
  assert.deepEqual(out.map((r) => r.id), [1, 2, 3, 4]);
});
T("the canonical reader's own rows, cored, recorded and written, give the clause back through the grammar (60 seeded clauses), and the discourse adverb is not part of the core", async () => {
  const R = await kernelImport("zenodotus", "native/reading.js"), W = await loadWriter("eng");
  const N = ["Zorblat", "Quenlo", "Marivel", "Pell", "Bladunzor", "Nublagor"]; let s = 7, n = 0; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 60; i += 1) {
    const a = N[Math.floor(r() * N.length)], b = N[Math.floor(r() * N.length)], neg = r() < 0.3;
    const text = neg ? `Then ${a} did not succeed ${b}.` : `Then ${a} succeeded ${b}.`;
    const w = await R.readDocument(`Did ${a} meet ${b}? ${text}`, { language: "en", rows: true, minCharacters: 1 });
    const sent = w.parse[1], root = sent.rows.find((x) => x.deprel === "root"), c = coreOf(sent.rows, root.id);
    if (!c.subj.length || !c.obj.length) continue;
    const out = await write(await recordOf(compose({ subj: c.subj, pred: c.pred, obj: c.obj, aux: c.aux, neg: c.neg }), { language: "eng" }), W);
    assert.equal(out.text, neg ? `${a} did not succeed ${b}.` : `${a} succeeded ${b}.`, "from: " + text); n += 1;
  }
  assert.ok(n > 40, "enough clauses were read with both arguments: " + n);
});
T("another language writes from its own form table only: a lemma it never attested is written as the lemma with form_unattested, never with English morphology", async () => {
  const W = await loadWriter("fra"); if (W.gap) return;
  const rows = [row(1, "Zorblat", "Zorblat", "PROPN", 2, "nsubj"), row(2, "succéda", "succéder", "VERB", 0, "root", "Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin"), row(3, "Quenlo", "Quenlo", "PROPN", 2, "obj")];
  const out = await write(await recordOf(rows, { language: "fra" }), W);
  assert.ok(out.text.split(" ").includes("Zorblat") && out.text.split(" ").includes("Quenlo"));
  assert.ok(out.gaps.some((g) => g.gap === "form_unattested" && g.lemma === "Zorblat"), JSON.stringify(out.gaps));
  assert.ok(!out.text.split(" ").some((t) => t.endsWith("ed")), "no English past tense: " + out.text);
});
