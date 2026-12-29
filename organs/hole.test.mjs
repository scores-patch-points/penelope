import { test, handed } from "./given.mjs"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { holeOf, leanOf, likeness, readHole, sayHole, shareOf, KIND, TABLE } from "./hole.mjs";
const P = await handed("PHAROS_LIB");
const row = (id, form, lemma = form, upos = "NOUN") => ({ id, form, lemma, upos }), A = [row(1, "the", "the", "DET"), row(2, "bank"), row(3, "flooded")], B = [row(1, "a", "a", "DET"), row(2, "Banks", "Bank"), row(3, "lent")];
const near = async (T) => T.map(() => [1, 0]), far = async () => [[1, 0], [0, 1]], never = async () => { throw new Error("asked"); }, eng = TABLE.lines.eng, table = { ...TABLE, lines: { eng: { ...eng, carries: true } } };
test("the hole is the sentence without that one row; a contraction's joint row is not written twice", () => { assert.equal(holeOf([...A, row("1-2", "thebank")], 2), "the flooded"); assert.equal(holeOf(A, 9), null); });
test("the line gives the shares it was fitted to give", () => { assert.ok(Math.abs(shareOf(0.6, eng) - 0.763) < 0.001); assert.ok(Math.abs(shareOf(0.4, eng) - 0.096) < 0.001); assert.equal(likeness([2, 0], [3, 0]), 1); });
test("she leans only while the doubt is no more than the asker can bear", () => { assert.equal(leanOf(0.9, 0.2).lean, "same"); assert.equal(leanOf(0.1, 0.2).lean, "other"); assert.equal(leanOf(0.7, 0.2).lean, "undecided"); assert.equal(leanOf(0.99).lean, "undecided"); assert.throws(() => leanOf(0.9, 0.5)); assert.throws(() => leanOf(0.9, NaN)); });
test("near holes lean same, far holes lean other", async () => { const o = { lang: "eng", bear: 0.1, table }; assert.equal((await readHole({ rows: A, id: 2 }, { rows: B, id: 2 }, { ...o, embed: near })).lean, "same"); assert.equal((await readHole({ rows: A, id: 2 }, { rows: B, id: 2 }, { ...o, embed: far })).lean, "other"); });
test("a line not shown to carry gives its share and does not lean", async () => { const r = await readHole({ rows: A, id: 2 }, { rows: B, id: 2 }, { lang: "eng", bear: 0.4, embed: near }); assert.equal(r.lean, "undecided"); assert.equal(r.gap, "doubt_does_not_carry"); assert.ok(r.share > 0.9); });
test("what it cannot judge is undecided with the gap named, and the embedder is not asked", async () => {
  const go = async (b, lang) => { const r = await readHole({ rows: A, id: 2 }, b, { lang, bear: 0.4, embed: never }); assert.equal(r.lean, "undecided"); assert.equal(r.share, null); return r.gap; };
  for (const l of ["fra", undefined, "toString"]) assert.equal(await go({ rows: B, id: 2 }, l), "no_line_for_language");
  assert.equal(await go({ rows: B, id: 3 }, "eng"), "not_the_same_word"); assert.equal(await go({ rows: [row(1, "bank", "bank", "VERB")], id: 1 }, "eng"), "not_the_same_word");
  assert.equal(await go({ rows: null, id: 2 }, "eng"), "place_not_read"); assert.equal(await go({ rows: [row(1, "bank")], id: 1 }, "eng"), "nothing_around_the_word"); });
test("on the log: one proposed entry resting on both sentences, either order, nothing added when asked again, a new answer rests on the old", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hole-")); try {
    const k = P.open("reading", { dir, writer: "khora" }), at = (s) => `sha256:d0c#s${s}`; P.weave(k, { cell: "DEF·Figure", kind: "kind", addr: "kind:khora.sentence", body: { name: "khora.sentence", cell: "INS·Ground" } });
    const ids = [A, B].map((rows, s) => P.weave(k, { cell: "INS·Ground", kind: "khora.sentence", addr: at(s), body: { parser: "planted", words: rows.length, rows: P.putBlob(k, Buffer.from(JSON.stringify(rows))) } }).id);
    const a = `${at(0)}t2:written`, b = `${at(1)}t2:written`, mine = () => P.entries(P.open("reading", { dir, writer: "penelope" })).filter((e) => e.kind === KIND), ask = { lang: "eng", bear: 0.1, embed: near };
    const one = await sayHole({ P, dir }, { a, b, ...ask }); assert.equal(one.lean, "undecided"); assert.equal(one.gap, "doubt_does_not_carry"); assert.equal(one.standing, "proposed"); await sayHole({ P, dir }, { a: b, b: a, ...ask });
    assert.equal(mine().length, 1); assert.deepEqual([...mine()[0].of].sort(), [...ids].sort());
    await sayHole({ P, dir }, { a, b, ...ask, embed: far }); assert.equal(mine().length, 2); assert.ok(mine()[1].of.includes(mine()[0].id));
    assert.ok(!P.entries(P.open("reading", { dir, writer: "penelope" })).some((e) => e.kind === "same_referent"));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); } });
