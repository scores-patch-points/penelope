// organs/learner-ladder.test.mjs — identity is a limit over a learner's resolutions.
import test from "node:test";
import assert from "node:assert/strict";
import { project, judgeLearner, verdictAt } from "./learner-ladder.mjs";

// A learner that predicts a category from what it can read. Two folds are the
// same when they map to the same predicted category (within the noise floor).
const predictCategory = (v) => Object.entries(v).map(([k, x]) => `${k}=${x}`).sort().join("|");

// Resolutions: coarse (all the learner can distinguish) -> fine (more).
const R = (name, features, power = 1) => ({ name, features, power });

test("frame-dependent: a difference the coarse resolution cannot see, the fine resolution can", () => {
  const a = { shape: "fictionalized", register: "fiction" };
  const b = { shape: "fictionalized", register: "record" };
  const j = judgeLearner({
    a, b, predict: predictCategory,
    resolutions: [R("coarse", ["shape"]), R("fine", ["shape", "register"])],
  });
  assert.equal(j.rungs[0].verdict, "same", "coarse: shape agrees, the register difference is invisible");
  assert.equal(j.rungs[1].verdict, "different", "fine: register is read, the difference makes a difference");
  assert.equal(j.frameDependent, true);
  assert.equal(j.sameUpTo, "coarse");
  assert.equal(j.differentFrom, "fine");
  assert.deepEqual(j.steps, [{ from: "coarse", to: "fine", was: "same", becomes: "different" }]);
  assert.equal(j.limit.verdict, "different");
  assert.equal(j.limit.from, "fine");
});

test("all-same: identical folds are the same at every resolution, no limit needed", () => {
  const a = { shape: "fictionalized", register: "fiction" };
  const j = judgeLearner({ a: { ...a }, b: { ...a }, predict: predictCategory, resolutions: [R("coarse", ["shape"]), R("fine", ["shape", "register"])] });
  assert.deepEqual(j.rungs.map((r) => r.verdict), ["same", "same"]);
  assert.equal(j.frameDependent, false, "no difference, no frame dependence — the system adds nothing beyond equality here");
  assert.equal(j.limit.verdict, "same");
  assert.equal(j.sameUpTo, "fine");
  assert.deepEqual(j.steps, []);
});

test("different at every resolution: the difference is visible even to the coarsest learner", () => {
  const a = { kind: "uncle", era: "1800s" }, b = { kind: "nephew", era: "1800s" };
  const j = judgeLearner({ a, b, predict: predictCategory, resolutions: [R("coarse", ["kind"]), R("fine", ["kind", "era"])] });
  assert.deepEqual(j.rungs.map((r) => r.verdict), ["different", "different"]);
  assert.equal(j.sameUpTo, null);
  assert.equal(j.differentFrom, "coarse");
  assert.equal(j.limit.verdict, "different");
});

test("powerless: a resolution that never separated non-equivalent pairs cannot support 'same'", () => {
  const a = { shape: "x", register: "fiction" }, b = { shape: "x", register: "record" };
  const j = judgeLearner({
    a, b, predict: predictCategory,
    // coarse has power 0: it cannot have found the difference, so its "same" is not evidence
    resolutions: [R("coarse", ["shape"], 0), R("fine", ["shape", "register"], 1)],
  });
  assert.equal(j.rungs[0].verdict, "undecided", "powerless agreement is a typed hole, never 'same'");
  assert.equal(j.rungs[0].why.startsWith("powerless"), true);
  assert.equal(j.rungs[1].verdict, "different");
  assert.equal(j.range.incompleteOver[0].rung, "coarse", "the powerless rung is named in the range, never filled in");
});

test("powerless still supports 'different': a difference found is evidence whatever the power", () => {
  const a = { shape: "x" }, b = { shape: "y" };
  const j = judgeLearner({ a, b, predict: predictCategory, resolutions: [R("coarse", ["shape"], 0)] });
  assert.equal(j.rungs[0].verdict, "different", "a difference a low-power resolution DID find still stands");
});

test("silent: a feature the resolution needs but a fold lacks is a hole, not 'same'", () => {
  const a = { shape: "x" }, b = { shape: "x", register: "fiction" };
  const j = judgeLearner({ a, b, predict: predictCategory, resolutions: [R("coarse", ["shape"]), R("fine", ["shape", "register"])] });
  assert.equal(j.rungs[0].verdict, "same");
  assert.equal(j.rungs[1].verdict, "undecided", "b has register, a does not: a silent hole");
  assert.equal(j.rungs[1].why.startsWith("silent"), true);
  assert.equal(verdictAt(j, "fine"), "undecided");
});

test("noise floor: a difference below the learner's own threshold makes no difference", () => {
  const a = { year: 1800 }, b = { year: 1801 };
  const res = [R("yearly", ["year"])];
  const seen = judgeLearner({ a, b, predict: (v) => v.year, noiseFloor: 0, resolutions: res });
  assert.equal(seen.rungs[0].verdict, "different", "exact learner: 1 apart is a difference");
  const noise = judgeLearner({ a, b, predict: (v) => v.year, noiseFloor: 2, resolutions: res });
  assert.equal(noise.rungs[0].verdict, "same", "within the noise floor: no difference that makes a difference");
});

test("non-monotone: a friction at one resolution the learner does not register at a stricter one gives no limit", () => {
  const a = { coarse: "x", fine: "same" }, b = { coarse: "y", fine: "same" };
  // a resolution order where the coarse resolution differs but the fine one (reading a
  // different feature) predicts the same — the ladder is not an order for this pair.
  const j = judgeLearner({ a, b, predict: predictCategory, resolutions: [R("coarse", ["coarse"]), R("fine", ["fine"])] });
  assert.deepEqual(j.rungs.map((r) => r.verdict), ["different", "same"]);
  assert.equal(j.monotone, false);
  assert.equal(j.limit.verdict, "undecided");
  assert.equal(verdictAt(j, "fine"), "undecided", "a non-monotone ladder answers nothing bare");
});

test("a resolution the ladder does not hold is refused, not answered", () => {
  const j = judgeLearner({ a: { x: 1 }, b: { x: 1 }, predict: predictCategory, resolutions: [R("coarse", ["x"])] });
  assert.equal(verdictAt(j, "auditor"), "refused");
});

test("the Napoleon case: uncle vs nephew differ at the coarsest resolution; uncle vs fictional kin differ only at the register", () => {
  // Historical Napoleon vs Napoleon III (nephew): the learner at the coarsest
  // resolution already predicts differently — different at every rung.
  const uncle = { person: "napoleon", role: "emperor", register: "record" };
  const nephew = { person: "louis-napoleon", role: "emperor", register: "record" };
  const kin = judgeLearner({ a: uncle, b: nephew, predict: predictCategory, resolutions: [R("coarse", ["person"]), R("fine", ["person", "role", "register"])] });
  assert.deepEqual(kin.rungs.map((r) => r.verdict), ["different", "different"], "different person: different at the coarsest rung");
  // Historical Napoleon vs Tolstoy's Napoleon: same person + role, only the register
  // differs — invisible to a learner without a register feature, visible once it reads one.
  const fict = { person: "napoleon", role: "emperor", register: "fiction" };
  const across = judgeLearner({ a: uncle, b: fict, predict: predictCategory, resolutions: [R("coarse", ["person", "role"]), R("fine", ["person", "role", "register"])] });
  assert.deepEqual(across.rungs.map((r) => r.verdict), ["same", "different"]);
  assert.equal(across.frameDependent, true, "same up to the fictional register, different once the record/fiction split is read");
  assert.equal(across.sameUpTo, "coarse");
  assert.equal(across.differentFrom, "fine");
});
