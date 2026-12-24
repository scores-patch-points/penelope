import test from "node:test"; import assert from "node:assert"; import { makeTellers } from "./tellers.mjs";
test("chains nest, a later naming replaces an earlier one without erasing it, and what rested on it follows", () => {
  assert.throws(() => makeTellers(), /for-whom/); const t = makeTellers({ forWhom: "Michael" }); t.hear("a", 1); t.open(2, "a quotation"); t.hear("b", 3); t.open(4, "a quotation inside it"); t.hear("c", 5); t.close(6); t.close(7); t.hear("d", 8);
  assert.ok(t.log.every((e) => e.for === "Michael"), "every entry says whose understanding it is"); assert.equal(t.chain("a").length, 1); assert.equal(t.chain("c").length, 3); assert.equal(t.chain("d").length, 1);
  t.name("Marlow", "said Marlow", 9, "f1"); assert.equal(t.chain("b")[1].who, "Marlow"); assert.equal(t.chain("c")[1].who, "Marlow");
  assert.ok(t.holds("c", t.standingIds()));
  const before = t.standingIds(), then = t.log.at(-1).n; t.name("Fresleven", "a correction", 10, "f1");
  const rec = t.log.at(-1); assert.equal(rec.cell, "REC·Figure"); assert.deepEqual([rec.was, rec.who], ["Marlow", "Fresleven"]); assert.deepEqual(rec.reaches, ["b", "c"], "it says which earlier sentences it re-understands");
  assert.equal(t.asOf("c", then)[1].who, "Marlow", "what she thought then is still readable");
  t.reframe("d", t.chain("c").map((x) => x.frame), "the quotation had not closed", 11); assert.equal(t.chain("d").length, 3);
  assert.equal(t.asOf("d", then).length, 1);
  assert.equal(t.chain("c")[1].who, "Fresleven"); assert.ok(t.log.some((e) => e.who === "Marlow"), "the earlier naming stays");
  assert.ok(t.holds("c", t.standingIds()), "she holds it through the new naming");
  assert.ok(t.holds("c", before), "one who keeps the old naming still holds it through that: for whom");
  assert.equal(t.holds("c", [t.standingIds()[0]]), false, "one who takes only the outer teller does not hold what came through two more");
});

test("an I that nothing re-defines stays the same (NUL); a quotation defines another; closing gives the first back", () => {
  const t = makeTellers({ forWhom: "Michael" }); t.name("Elinor", "she is telling", 0); t.hear("a", 1); t.hear("b", 2);
  t.open(3, "a quotation"); t.name("Ben", "said Ben", 3); t.hear("c", 4); t.hear("d", 5); t.close(6); t.hear("e", 7);
  const heard = t.log.filter((x) => x.kind === "heard");
  assert.deepEqual(heard.map((x) => x.cell), ["DEF·Figure", "NUL·Figure", "DEF·Figure", "NUL·Figure", "DEF·Figure"]);
  assert.deepEqual(["a", "b", "c", "d", "e"].map((k) => t.iOf(k).who), ["Elinor", "Elinor", "Ben", "Ben", "Elinor"]);
});
