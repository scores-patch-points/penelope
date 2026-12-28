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
const here = (n, being) => ({ n, kind: "present", being, place: "here", by: "nsubj" });
const scene = [here(0, "sally"), { n: 0, kind: "at", thing: "ball", place: "basket", by: "sally" }];
const moved = (n) => [here(n, "anne"), { n, kind: "at", thing: "ball", place: "box", by: "anne" }];
test("a new frame carries nobody over, writes no absence, and leaves what each holds", () => {
  const r = recordOf([...scene, { n: 1, kind: "frame" }, ...moved(1)]); assert.equal(r.holds("sally", "ball").place, "basket"); assert.equal(r.sensed("sally"), false); assert.deepEqual(r.recognised(), ["sally", "anne"]);
  assert.ok(r.trail.every((m) => m.cell === "NUL·Figure")); assert.equal(recordOf([...scene, ...moved(1)]).holds("sally", "ball").place, "box");
});
test("shown again in the new frame, she is a witness again", () => assert.equal(recordOf([...scene, { n: 1, kind: "frame" }, here(1, "sally"), ...moved(1)]).holds("sally", "ball").place, "box"));
test("a silence longer than any this log has seen ended is faded out; a silence within it is not", () => {
  const busy = (to) => Array.from({ length: to - 1 }, (_, i) => here(i + 1, "anne"));
  assert.equal(recordOf([...scene, ...busy(5), ...moved(5)]).holds("sally", "ball").place, "basket");
  assert.equal(recordOf([...scene, ...busy(2), ...moved(2)]).holds("sally", "ball").place, "box"); // nothing has yet been seen to come back: nothing fades
  assert.equal(recordOf([...scene, here(1, "anne"), here(5, "sally"), here(9, "anne"), ...moved(10)]).holds("sally", "ball").place, "box"); // silences of that length have ended before
});
test("a corrected telling weighs less, is not forbidden, and a later telling can outweigh the mark", () => {
  const two = [...scene, ...moved(1), { n: 2, kind: "refute", of: 1 }];
  const r = recordOf([...scene, here(1, "anne"), ...moved(1), { n: 2, kind: "refute", of: 1 }]); assert.equal(r.holds("sally", "ball").place, "basket"); assert.deepEqual(r.holds("sally", "ball").averted, ["box"]); assert.equal(r.holds("anne", "ball").place, "box"); // the only place that ever reached her
  assert.equal(recordOf([here(1, "anne"), { n: 1, kind: "at", thing: "ball", place: "box", by: "anne" }, { n: 2, kind: "refute", of: 1 }]).holds("anne", "ball").place, "box");
  assert.equal(recordOf(two).holds("sally", "ball", 1).place, "box"); // before the correction nothing is marked
  assert.equal(recordOf([...two, here(3, "sally"), ...moved(4)]).holds("sally", "ball").place, "box");
});
