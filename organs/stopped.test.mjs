// stopped.test.mjs — what stood in the way of an answer is given back in the asker's own words, and only that. The words here are made up, so nothing leans on a language.
import test from "node:test"; import assert from "node:assert/strict";
import { stoppedBy } from "./said.mjs"; import { notKnown } from "./meant.mjs"; import { words } from "../instance/words.mjs";
const T = { a: "Ana miru Leo woto.", b: "Leo woto.", c: "Leo nix woto." }, of = (id) => T[id] ?? null;
const ask = (laid) => { const stopped = stoppedBy(laid, of); return words({ said: [{ act: "question", text: "q", own: { text: "Mi nix woto." }, unanswered: { clash: [], ...(stopped ? { stopped } : {}) } }] }); };
test("a telling that came near is given back, as told", () => assert.equal(ask({ verdict: "open", gap: "said_by_someone", near: ["a"] }), "Mi nix woto.\n≈ «Ana miru Leo woto.»"));
test("where it is open which one is meant, the ones it may be are named, as a guess is", () => assert.equal(ask({ verdict: "open", gap: "whom_is_open", near: ["b"], rivals: ["Leo", "Mia", "Leo"] }), "Mi nix woto.\n≈ «Leo woto.»\n? Leo / Mia"));
test("told both ways: the two stand against one another", () => assert.equal(ask({ verdict: "open", gap: "told_both_ways", near: ["b", "c", "b"] }), "Mi nix woto.\n≠ «Leo woto.» «Leo nix woto.»"));
test("nothing near, or near only because it was said of another: nothing is added", () => { for (const laid of [undefined, null, { gap: "nothing_told" }, { gap: "no_such_doing_told", near: [] }, { gap: "not_shown_to_be_one", near: ["b"] }, { gap: "a_place_with_no_fellow", near: ["b"] }, { gap: "said_by_someone", near: ["gone"] }]) { assert.equal(stoppedBy(laid, of), null); assert.equal(ask(laid), "Mi nix woto."); } });
test("FALSIFIER: what is near is never put as the answer: her own words come first, and no line of it is unmarked", () => { const L = ask({ gap: "whom_is_open", near: ["a", "b"], rivals: ["Leo", "Mia"] }).split("\n"); assert.equal(L[0], "Mi nix woto."); assert.ok(L.slice(1).every((l) => /^[≈≠?] /u.test(l))); });
test("a question left open is said to be so by the language's own phrase, begun as the asker began; nothing else is said by it, and with no phrase nothing is", () => {
  const W = { says: { unknown: { word: "nix woto", gloss: "I don't know" } } }, x = (text, meant = { open: "v" }) => ({ act: "question", text, own: { meant, text: null } });
  assert.equal(notKnown(x("Miru sa?"), W).text, "Nix woto"); assert.equal(notKnown(x("¿miru sa?"), W).text, "nix woto"); assert.equal(notKnown(x("Miru sa.", { met: "m", void: "v" }), W), null); assert.equal(notKnown(x("Miru sa.", { stood: "c" }), W), null);
  assert.equal(notKnown(x("Miru sa?"), { says: {} }), null); assert.equal(notKnown(x("Miru sa?"), { gap: "no_reply_words" }), null); assert.equal(notKnown(x("Miru sa?"), null), null); });
test("an answer that hangs on a guess of whom a word is on is given with the telling it was read from; one that hangs on none is given alone", () => {
  const x = (whom) => words({ said: [{ act: "question", text: "q", whom, filled: [{ who: "leo", words: "Leo", rests: ["He took the key."], said: null }] }] });
  assert.equal(x([{ word: "He", said: "Leo", standing: "leaning" }]), "He = Leo ?\nLeo\n  - He took the key."); assert.equal(x([{ word: "He", said: "Leo", standing: "held" }]), "He = Leo\nLeo"); assert.equal(x(null), "Leo"); });
