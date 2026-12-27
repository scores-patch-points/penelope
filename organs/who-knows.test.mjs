import test from "node:test"; import assert from "node:assert/strict"; import { recordOf, READER } from "./who-knows.mjs";
const story = [{ n: 0, kind: "move", being: "sally", place: "kitchen" }, { n: 1, kind: "move", being: "anne", place: "kitchen" }, { n: 2, kind: "at", thing: "ball", place: "basket" },
  { n: 3, kind: "move", being: "sally", place: "kitchen" }, { n: 4, kind: "at", thing: "ball", place: "box", by: "anne" }];
test("the one who was out holds what she last saw; the reader and the mover hold what is so", () => {
  const r = recordOf(story); assert.equal(r.holds("sally", "ball").place, "basket"); assert.equal(r.holds("anne", "ball").place, "box"); assert.equal(r.holds(READER, "ball").place, "box"); assert.equal(r.where("sally"), null);
});
test("the control: nobody leaves, so nobody is wrong", () => { const r = recordOf(story.filter((e) => e.n !== 3)); assert.equal(r.holds("sally", "ball").place, "box"); assert.deepEqual(r.outOfLoop("sally"), []); });
test("second order: anne knows that sally did not see it", () => { const r = recordOf(story); assert.equal(r.thinks("anne", "sally", "ball").place, "basket"); assert.equal(r.thinks("sally", "anne", "ball").place, "basket"); });
test("told, she holds it from the teller; told wrongly, she is wrong and the reader is not", () => {
  const r = recordOf([...story, { n: 5, kind: "claim", by: "anne", to: ["sally"], thing: "ball", place: "cupboard" }]); const h = r.holds("sally", "ball");
  assert.equal(h.place, "cupboard"); assert.deepEqual(h.via, ["anne"]); assert.equal(r.holds(READER, "ball").place, "box"); assert.equal(r.holds("anne", "ball").place, "box");
  assert.equal(r.thinks("anne", "sally", "ball").place, "cupboard");
});
test("what someone is said to think is theirs and never the text's", () => { const r = recordOf([...story, { n: 5, kind: "claim", by: "tom", to: [], thing: "ball", place: "attic" }]); assert.equal(r.holds("tom", "ball").place, "attic"); assert.equal(r.holds(READER, "ball").place, "box"); assert.equal(r.holds("sally", "ball").place, "basket"); });
test("nothing is overwritten: what she held earlier can still be asked", () => { const r = recordOf([...story, { n: 5, kind: "claim", by: "anne", to: ["sally"], thing: "ball", place: "box" }]); assert.equal(r.holds("sally", "ball", 4).place, "basket"); assert.equal(r.holds("sally", "ball").place, "box"); assert.throws(() => { r.entries[0].place = "x"; }); });
test("out of the loop: what the reader has and she has not", () => { const r = recordOf([...story, { n: 6, kind: "at", thing: "key", place: "box", by: "anne" }]); assert.deepEqual(r.outOfLoop("sally").map((d) => [d.thing, d.kind]), [["ball", "otherwise"], ["key", "never had"]]); });
test("an event it does not know is refused", () => { assert.throws(() => recordOf([{ n: 0, kind: "feels" }]), /typed gap/); });
