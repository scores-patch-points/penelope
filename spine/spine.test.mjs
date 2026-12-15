import { test } from "../organs/given.mjs";
import assert from "node:assert/strict";
import { defineStandard } from "./def.mjs";
import { judgeQuestion } from "./eva.mjs";
import { generateConsequence } from "./rec.mjs";

test("DEF: the standard is declared (relation, shape, giver) or a typed gap", () => {
  const d = defineStandard({ relation: "succeed", shape: "adjacency", giver: "owner:spine" });
  assert.equal(d.relation, "succeed");
  assert.equal(defineStandard({ shape: "adjacency", giver: "g" }).gap.gap, "no_relation");
  assert.equal(defineStandard({ relation: "succeed", shape: "sideways", giver: "g" }).gap.gap, "bad_shape");
  assert.equal(defineStandard({ relation: "succeed" }).gap.gap, "no_giver");
});

test("EVA: polar stated/none judged from the record's maps (grounds are addresses)", () => {
  const live = new Map([["a|succeed|b", {}]]), premises = new Map([["a|succeed|b", { addr: "doc:x" }]]);
  const empty = new Map();
  const s = judgeQuestion({ form: "polar", s: "a", lemma: "succeed", o: "b" }, { live, products: empty, denied: empty, premises });
  assert.equal(s.verdict, "stated");
  assert.deepEqual(s.grounds, ["doc:x"]);
  const n = judgeQuestion({ form: "polar", s: "x", lemma: "succeed", o: "y" }, { live, products: empty, denied: empty, premises });
  assert.equal(n.verdict, "none");
});

test("REC: consequences generated from a declared relation (or refused with reason)", async () => {
  const r = await generateConsequence({ sentences: ["Zorblat succeeded Quenlo.", "Quenlo succeeded Marivel."], relation: "succeed", giver: "owner:spine" });
  assert.ok(Array.isArray(r.said) && Array.isArray(r.refused), "said + refused, never a bare string");
  assert.equal(r.said.length, 1, "the Marivel follows-consequence is written");
}, { timeout: 120000 });

test("the spine runs DEF -> EVA -> REC in order (Generate as Interpretation)", async () => {
  const d = defineStandard({ relation: "succeed", shape: "adjacency", giver: "owner:spine" });
  assert.ok(!d.gap, "a standard is declared first");
  const live = new Map([["a|succeed|b", {}]]), premises = new Map([["a|succeed|b", { addr: "doc:x" }]]);
  const v = judgeQuestion({ form: "polar", s: "a", lemma: d.relation, o: "b" }, { live, products: new Map(), denied: new Map(), premises });
  assert.equal(v.verdict, "stated", "judgment before generation");
  const r = await generateConsequence({ sentences: ["Zorblat succeeded Quenlo.", "Quenlo succeeded Marivel."], relation: d.relation, giver: d.giver });
  assert.equal(r.said.length, 1, "generation from the judged standard");
}, { timeout: 120000 });
