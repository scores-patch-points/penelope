// laid-out.test.mjs — one tree, any format. The rows are made by hand and of no language. Run: node --test organs/laid-out.test.mjs
import { test } from "node:test"; import assert from "node:assert/strict"; import { DOING, FORMATS, layOut, treeOf } from "./laid-out.mjs";
const r = (id, form, upos, head, deprel, feats = "_") => ({ id, form, lemma: form.toLowerCase(), upos, feats, head, deprel }), text = (rows) => rows.map((x) => x.form).join(" ");
const rows = [r(1, "Mi", "DET", 2, "det"), r(2, "bo", "NOUN", 5, "nsubj"), r(3, "nu", "PART", 5, "advmod", "Polarity=Neg"), r(4, "ha", "AUX", 5, "aux"), r(5, "teg", "VERB", 0, "root"), r(6, "a", "ADP", 7, "case"), r(7, "lum", "NOUN", 5, "obl"), r(8, "i", "ADP", 9, "case"), r(9, "sev", "NOUN", 5, "obl"), r(10, ".", "PUNCT", 5, "punct")];
test("a clause is a doing, with its denial and helpers, and what stands in each place, each a clause of its own", () => {
  const t = treeOf(rows, new Map([[2, "kartṛ"]])); assert.equal(text(t.doing), "nu ha teg"); assert.deepEqual(t.places.map((p) => [p.place, text(p.rows), p.opens]), [["kartṛ", "Mi bo", true], ["obl", "a lum", false], ["obl.2", "i sev", false]]); assert.equal(t.opens, false);
  assert.deepEqual(t.places[1].rows.map((x) => [x.id, x.head, x.deprel]), [[1, 2, "case"], [2, 0, "root"]]); assert.equal(treeOf([r(1, ".", "PUNCT", 0, "root")]), null); });
const hard = "a|b \\ \"c\", <d> & e", claims = [[{ place: DOING, text: "teg" }, { place: "kartṛ", text: hard }], [{ place: DOING, text: "lum" }, { place: "karman", text: "x" }]];
test("words that hold a format's own marks come back as they were; a place a claim leaves empty stays empty in a table and is not named in JSON", () => {
  assert.deepEqual(JSON.parse(layOut(claims, FORMATS.json)), [{ [DOING]: "teg", kartṛ: hard }, { [DOING]: "lum", karman: "x" }]);
  const lines = layOut(claims, FORMATS.table).trim().split("\n"), cells = (l) => l.slice(2, -2).split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\(.)/g, "$1")); assert.equal(lines.length, 4); assert.deepEqual(cells(lines[0]), [DOING, "kartṛ", "karman"]); assert.deepEqual(cells(lines[2]), ["teg", hard, ""]); assert.deepEqual(cells(lines[3]), ["lum", "", "x"]);
  assert.match(layOut(claims, FORMATS.xml), /a\|b \\ &quot;c&quot;, &lt;d&gt; &amp; e/); assert.match(layOut(claims, FORMATS.csv), /"a\|b \\ ""c"", <d> & e",""/); });
test("a format nobody here thought of is one row of marks", () => {
  const mine = { all: ["", "\n--\n", ""], one: ["", "\n", ""], place: ["", ""], named: ": ", says: [] }; assert.equal(layOut([claims[1]], mine), `${DOING}: lum\nkarman: x`); });
