// The three measures penelope works with herself, pinned to the numbers the library's copies gave on 2026-12-25, so a belief or a judgement made before comes out the same.
import test from "node:test";
import assert from "node:assert/strict";
import { klDirichlet } from "./belief-movement.mjs";
import { projectPerspectives, STANCE, BASIS } from "./perspective.mjs";
import { lcg, shuffled } from "./rng.mjs";

test("a belief moves by the divergence of after from before, and not at all when nothing came", () => {
  assert.equal(klDirichlet([2, 1], [1, 1]), 0.1931471805599454);
  assert.equal(klDirichlet([3, 2], [2, 2]), 0.10981384722660947);
  assert.ok(klDirichlet([1, 1], [1, 1]) < 1e-9);
});

test("each holder is kept apart, and a view taken back is kept as conceded", () => {
  const lens = (operator, holder, stance, basis) => ({ schema: "EOOperation@1", operator, terrain: "Lens", payload: { holder, claim: "c", stance, basis } });
  const v = projectPerspectives([lens("EVA", "a", STANCE.HOLDS, BASIS.ASSERTED), lens("EVA", "b", STANCE.REFUSES, BASIS.ASSERTED), lens("REC", "a", STANCE.CONCEDED)]);
  assert.deepEqual(v.holders, ["a", "b"]);
  assert.deepEqual([v.perspectives.a.beliefs[0].stance, v.perspectives.a.beliefs[0].supersedes.stance, v.perspectives.b.beliefs[0].stance], ["conceded", "holds", "refuses"]);
});

test("the seeded deal is the same deal for the same seed, and leaves what it was given alone", () => {
  const given = [1, 2, 3, 4, 5, 6, 7, 8];
  assert.deepEqual(shuffled(given, lcg(5)), [4, 1, 7, 3, 5, 8, 6, 2]);
  assert.deepEqual(given, [1, 2, 3, 4, 5, 6, 7, 8]);
});
