// she can meet what is not words, come to expect, and say what that rests on (the owner, 2026-12-24)
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
const P = await handed("PHAROS_LIB"), { openPenelope, experience } = await import("./beliefs.mjs"), { meets, expects, makeExpecting } = await import("./meets.mjs");
const fresh = () => openPenelope(mkdtempSync(join(tmpdir(), "met-")), "reading"), ev = (list) => list.map((what, i) => ({ at: `t${i}`, what })), sum = (l) => l.reduce((s, e) => s + e.body.surprisalBits, 0);
const tune = [60, 64, 67, 60, 64, 67, 60, 64, 67, 60, 64, 67], one = { medium: "m", possible: 128, source: "a", events: ev(tune) };
test("a thing met is on her log, event by event, and is part of her experience", () => {
  const h = fresh(), w = meets(h, one); assert.equal(w.length, 12); assert.equal(w[0].body.surprisalBits, 7, "the first of 128 alike"); assert.ok(w.at(-1).body.surprisalBits < 1); assert.ok(w.every((e) => e.body.movedBits >= 0));
  assert.deepEqual(experience(h).map((e) => [e.medium, e.at]), tune.map((_, i) => ["m", `t${i}`]));
});
test("she expects what followed, says what it rests on, and leaves room for what she never met", () => {
  const h = fresh(), w = meets(h, one), e = expects(h, { medium: "m", possible: 128, after: [60, 64] }); assert.equal(e.list[0].what, 67); assert.ok(e.list[0].chance > 0.8 && e.new > 0); assert.equal(e.back, 2); assert.deepEqual(e.rests, [2, 5, 8, 11].map((i) => w[i].id), "each time it was met");
  assert.equal(expects(h, { medium: "another", possible: 128 }).list.length, 0, "another medium is another thing");
});
test("a second hearing surprises less, and the same meetings give the same numbers", () => {
  const go = () => { const h = fresh(); return [meets(h, one), meets(h, one)]; }, [a, b] = go(), [c, d] = go(); assert.ok(sum(b) < sum(a)); assert.equal(b[0].body.hearing, 2); assert.deepEqual([...a, ...b].map((e) => e.body), [...c, ...d].map((e) => e.body));
});
test("the chances add up to one", () => { const E = makeExpecting({ possible: 5 }); [1, 2, 1, 2, 3].forEach((x, i, l) => E.meet(l.slice(0, i), x)); assert.ok(Math.abs([1, 2, 3, 4, 5].reduce((s, x) => s + E.chance([1, 2], x), 0) - 1) < 1e-12); });
