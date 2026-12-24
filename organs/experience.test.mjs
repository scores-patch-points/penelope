// her experience is meeting data and coming to believe something about it, never what a book tells of (the owner, 2026-12-24)
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
const P = await handed("PHAROS_LIB"), { openPenelope, consider, belief, experience, judge, testimony } = await import("./beliefs.mjs");
const c = (source, polarity, how) => ({ id: source + polarity, body: { source, polarity, how, observation: source } });
test("a saying marked as lived is still only told: no mark makes it hers, or settles it", () => {
  for (const how of ["mine", "theirs"]) { const j = judge(testimony([c("a novel", "affirm", how)])); assert.equal(j.state, "waiting"); assert.deepEqual(j, judge(testimony([c("a novel", "affirm")]))); }
});
test("what happened to her is what she met, in order, and what it did to what she believed", () => {
  const h = openPenelope(mkdtempSync(join(tmpdir(), "exp-")), "reading"); for (const [name, cell] of [["clause", "SEG·Figure"], ["observation", "INS·Figure"]]) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const tell = (source, i, key, polarity = "affirm") => P.weave(h, { cell: "SEG·Figure", kind: "clause", addr: `clause:o${i}:0:0`, of: [], body: { source, observation: `o${i}`, record: 0, polarity, asserted: true, key } });
  const met = [tell("a novel", 1, "k"), tell("a diary", 2, "k"), tell("a diary", 3, "other"), tell("a letter", 4, "k", "deny")]; consider(h);
  const E = experience(h, { key: "k" }); assert.deepEqual(E.map((e) => e.source), ["a novel", "a diary", "a letter"]); assert.deepEqual(E.map((e) => e.met), [met[0], met[1], met[3]].map((e) => e.id));
  assert.deepEqual(E.map((e) => [e.before, e.after]), [["unheard", "waiting"], ["waiting", "held"], ["held", "contested"]]);
  assert.ok(E.every((e) => e.movedBits > 0)); assert.ok(E[2].surprisalBits > E[1].surprisalBits, "a no after two yeses is the greater surprise");
  assert.equal(experience(h).length, 4); assert.equal(E.at(-1).after, belief(h, "k").state);
});
