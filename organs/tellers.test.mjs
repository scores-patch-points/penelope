import test from "node:test"; import assert from "node:assert"; import { makeTellers } from "./tellers.mjs";
test("chains nest, a later naming replaces an earlier one without erasing it, and what rested on it follows", () => {
  const t = makeTellers(); t.hear("a", 1); t.open(2, "a quotation"); t.hear("b", 3); t.open(4, "a quotation inside it"); t.hear("c", 5); t.close(6); t.close(7); t.hear("d", 8);
  assert.equal(t.chain("a").length, 1); assert.equal(t.chain("c").length, 3); assert.equal(t.chain("d").length, 1);
  t.name("Marlow", "said Marlow", 9, "f1"); assert.equal(t.chain("b")[1].who, "Marlow"); assert.equal(t.chain("c")[1].who, "Marlow");
  assert.ok(t.holds("c", t.standingIds()));
  const before = t.standingIds(); t.name("Fresleven", "a correction", 10, "f1");
  assert.equal(t.chain("c")[1].who, "Fresleven"); assert.ok(t.log.some((e) => e.who === "Marlow"), "the earlier naming stays");
  assert.ok(t.holds("c", t.standingIds()), "she holds it through the new naming");
  assert.ok(t.holds("c", before), "one who keeps the old naming still holds it through that: for whom");
  assert.equal(t.holds("c", [t.standingIds()[0]]), false, "one who takes only the outer teller does not hold what came through two more");
});
