import test from "node:test";
import assert from "node:assert/strict";
import { weighLinks, weighPossibilities } from "./identity-beliefs.mjs";

const row = (id, upos, feats, head, deprel, lemma) => ({ id, upos, feats, head, deprel, lemma, form: lemma });
const layer = (rowsBySentence, picks) => ({ sentences: rowsBySentence.map((rows, order) => ({ order, rows })), mentions: picks.map(([entry, order, id, kind = "written"]) => { const r = rowsBySentence[order].find((x) => x.id === id), F = Object.fromEntries(String(r.feats).split("|").filter((x) => x.includes("=")).map((x) => x.split("="))); return { entry, order, row: String(id), kind, number: F.Number ?? null, gender: F.Gender ?? null }; }) });
const state = (out, a, b) => out.beliefs.get(`same:${a}~${b}`).state;

test("a witnessed difference refuses: number, or two participants in one predication", () => {
  const L = layer([[row(1, "NOUN", "Number=Plur", 3, "nsubj", "men"), row(2, "NOUN", "Number=Sing", 3, "obj", "house"), row(3, "VERB", "", 0, "root", "see")], [row(1, "PRON", "Number=Sing", 2, "nsubj", "he"), row(2, "VERB", "", 0, "root", "go")]], [["men", 0, 1], ["house", 0, 2], ["he", 1, 1]]);
  const out = weighLinks(L, [{ from: "he", to: "men", type: "presence" }, { from: "house", to: "men", type: "presence" }]);
  assert.equal(state(out, "he", "men"), "refused");
  assert.equal(state(out, "house", "men"), "refused");
});

test("the channel a link was proposed on gives it no support (a source never seconds itself)", () => {
  const L = layer([[row(1, "NOUN", "", 2, "nsubj", "dog"), row(2, "VERB", "", 0, "root", "run")], [row(1, "NOUN", "", 2, "obj", "dog"), row(2, "VERB", "", 0, "root", "feed")]], [["d1", 0, 1], ["d2", 1, 1]]);
  const link = [{ from: "d2", to: "d1", type: "same-lemma" }];
  assert.equal(state(weighLinks(L, link), "d2", "d1"), "waiting");
  assert.equal(state(weighLinks(L, link, { selfSupport: true }), "d2", "d1"), "held", "without the guard it confirms itself");
});

test("support beyond every rival holds; a tie waits", () => {
  const two = [[row(1, "PROPN", "Gender=Fem|Number=Sing", 2, "nsubj", "Mina"), row(2, "VERB", "", 0, "root", "sing")], [row(1, "PRON", "Gender=Fem|Number=Sing", 2, "nsubj", "she"), row(2, "VERB", "", 0, "root", "sing")]];
  assert.equal(state(weighLinks(layer(two, [["m", 0, 1], ["s", 1, 1]]), [{ from: "s", to: "m", type: "presence" }]), "s", "m"), "held");
  const tie = [[row(1, "PROPN", "Gender=Fem|Number=Sing", 2, "nsubj", "Mina"), row(2, "VERB", "", 0, "root", "sing")], [row(1, "PROPN", "Gender=Fem|Number=Sing", 2, "nsubj", "Sara"), row(2, "VERB", "", 0, "root", "sing")], two[1]];
  assert.equal(state(weighLinks(layer(tie, [["m", 0, 1], ["a", 1, 1], ["s", 2, 1]]), [{ from: "s", to: "m", type: "presence" }]), "s", "m"), "waiting");
});

test("what a belief supplies may refute and reopen, never support", () => {
  const L = layer([[row(1, "PROPN", "Number=Sing", 2, "nsubj", "Kim"), row(2, "VERB", "", 0, "root", "sing")], [row(1, "PRON", "Gender=Fem|Number=Sing", 2, "nsubj", "she"), row(2, "VERB", "", 0, "root", "sing")], [row(1, "PRON", "Gender=Masc|Number=Sing", 2, "nsubj", "he"), row(2, "VERB", "", 0, "root", "sing")]], [["k", 0, 1], ["she", 1, 1], ["he", 2, 1]]);
  const out = weighLinks(L, [{ from: "she", to: "k", type: "presence" }, { from: "he", to: "k", type: "presence" }]);
  assert.equal(state(out, "she", "k"), "waiting", "reopened");
  assert.equal(state(out, "he", "k"), "waiting");
  assert.deepEqual(out.beliefs.get("same:she~k").history.map((h) => h.to), ["held", "waiting"], "the old state stays in the history");
  assert.ok(!out.beliefs.get("same:he~k").channels.some((c) => c.channel === "gender"), "no support from what she supplied");
});

test("later sentences pile up: a waiting pair is held, then overtaken and reopened", () => {
  const n = (lemma, verb) => [row(1, "PROPN", "Number=Sing", 2, "nsubj", lemma), row(2, "VERB", "", 0, "root", verb)];
  const she = [row(1, "PRON", "Number=Sing", 2, "nsubj", "she"), row(2, "VERB", "", 0, "root", "paint")];
  const base = [n("Mina", "arrive"), n("Sara", "arrive"), she];
  const link = [{ from: "s", to: "m", type: "presence" }], picks = [["m", 0, 1], ["a", 1, 1], ["s", 2, 1]];
  assert.equal(state(weighLinks(layer(base, picks), link, { accumulate: true }), "s", "m"), "waiting");
  const held = weighLinks(layer([...base, n("Mina", "paint")], [...picks, ["m2", 3, 1]]), link, { accumulate: true });
  assert.equal(state(held, "s", "m"), "held");
  const over = weighLinks(layer([...base, n("Mina", "paint"), n("Sara", "paint"), n("Sara", "paint")], [...picks, ["m2", 3, 1], ["a2", 4, 1], ["a3", 5, 1]]), link, { accumulate: true });
  assert.equal(state(over, "s", "m"), "waiting");
  assert.deepEqual(over.beliefs.get("same:s~m").history.map((h) => h.to), ["waiting", "held", "waiting"]);
});

test("low is possibility, high is probability: nothing is deleted, and feedback only weighs", () => {
  const n = (lemma, feats, verb) => [row(1, "PROPN", feats, 2, "nsubj", lemma), row(2, "VERB", "", 0, "root", verb)];
  const pr = (g) => [row(1, "PRON", `Gender=${g}|Number=Sing`, 2, "nsubj", "x"), row(2, "VERB", "", 0, "root", "go")];
  const L = layer([n("Kim", "Number=Sing", "sit"), n("Lee", "Number=Sing", "sit"), pr("Fem"), pr("Masc")], [["k", 0, 1], ["l", 1, 1], ["she", 2, 1], ["he", 3, 1]]);
  const possible = [{ from: "she", candidates: [{ to: "k", activation: 3, agrees: true }, { to: "l", activation: 1, agrees: true }] }, { from: "he", candidates: [{ to: "k", activation: 1, agrees: true }, { to: "l", activation: 1, agrees: true }] }];
  const off = weighPossibilities(L, possible), on = weighPossibilities(L, possible, { feedback: true });
  const share = (out, to) => out.get("he").find((c) => c.to === to).p;
  assert.equal(on.get("he").length, 3, "both stay possible, beside none of these");
  assert.ok(Math.abs(share(off, "k") - share(off, "l")) < 1e-9);
  assert.ok(share(on, "l") > share(on, "k"), "Kim was probably a she, so Lee is the likelier he");
  assert.ok(share(on, "k") > 0, "doubted, never deleted");
});

test("none of these is her default: candidates take share from it only by evidence", () => {
  const L = layer([[row(1, "NOUN", "", 2, "obj", "stone"), row(2, "VERB", "", 0, "root", "lift")], [row(1, "PRON", "Gender=Fem", 2, "nsubj", "she"), row(2, "VERB", "", 0, "root", "go")]], [["s", 0, 1], ["p", 1, 1]]);
  const none = weighPossibilities(L, [{ from: "p", candidates: [{ to: "s", activation: 5, agrees: true }] }]).get("p");
  assert.deepEqual(none.map((c) => [c.to, c.p]), [["none", 1], ["s", 0]], "recency alone gives no probability; the possibility is kept");
  const M = layer([[row(1, "PROPN", "Gender=Fem|Number=Sing", 2, "nsubj", "Mina"), row(2, "VERB", "", 0, "root", "sing")], [row(1, "PRON", "Gender=Fem|Number=Sing", 2, "nsubj", "she"), row(2, "VERB", "", 0, "root", "sing")]], [["m", 0, 1], ["p", 1, 1]]);
  const some = weighPossibilities(M, [{ from: "p", candidates: [{ to: "m", activation: 5, agrees: true }] }]).get("p");
  assert.ok(some.find((c) => c.to === "m").p > 0 && some.find((c) => c.to === "none").p < 1);
  assert.ok(Math.abs(some.reduce((s, c) => s + c.p, 0) - 1) < 1e-9);
});
