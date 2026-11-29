// organs/learner-ladder.test.mjs — the questioner defines same/other; the organ only applies it.
import test from "node:test";
import assert from "node:assert/strict";
import { declareQuestioner, judgeLearner, verdictAt, GRAINS } from "./learner-ladder.mjs";

const eq = (x, y) => x === y;

// A questioner who defines sameness by identity-of-who (Ground), register-match
// (Figure), role-match (Pattern). IT defines same/other; the organ does not.
const byWhoRegisterRole = declareQuestioner({
  name: "who+register+role", by: "michael", why: "these are what I mean by the same", frame: "identity-of-person", tolerance: 0,
  grains: {
    Ground: { probe: (f) => f.who, same: eq, power: 1 },
    Figure: { probe: (f) => f.register, same: eq, power: 1 },
    Pattern: { probe: (f) => f.role, same: eq, power: 1 },
  },
});

const hist = { who: "napoleon", register: "record", role: "emperor" };
const wp = { who: "napoleon", register: "fiction", role: "emperor" };
const nephew = { who: "louis-napoleon", register: "record", role: "emperor" };

test("the questioner defines same/other: a criterion it declares decides, the organ holds none of its own", () => {
  const q = declareQuestioner({ by: "m", why: "w", frame: "f", tolerance: 0, grains: { Ground: { probe: (f) => f.who, same: eq, power: 1 } } });
  assert.equal(q.ok, true);
  const j = judgeLearner({ questioner: q, a: hist, b: hist });
  assert.equal(j.byGrain.Ground, "NUL");
  assert.equal(j.standing, "same");
});

test("no questioner: the organ refuses to hold a definition of sameness of its own", () => {
  assert.equal(judgeLearner({ a: hist, b: wp }).reason, "no_questioner");
});

test("an unbylined or tolerance-less questioner is refused", () => {
  assert.equal(declareQuestioner({ why: "w", frame: "f", tolerance: 0 }).reason, "unbylined");
  assert.equal(declareQuestioner({ by: "m", why: "w", frame: "f" }).reason, "no_tolerance");
});

test("Napoleon: historical vs War and Peace — the questioner's criteria disagree across grains", () => {
  const j = judgeLearner({ questioner: byWhoRegisterRole, a: hist, b: wp });
  assert.equal(j.byGrain.Ground, "NUL", "who agrees: no difference that makes a difference about WHO");
  assert.equal(j.byGrain.Figure, "SIG", "register differs: a difference that makes a difference about the register");
  assert.equal(j.byGrain.Pattern, "NUL", "role agrees");
  assert.equal(j.frameDependent, true, "the questioner's own criteria give same at one grain, other at another");
  assert.equal(j.standing, "mixed", "never a bare 'same' or 'other' when the grains disagree");
  assert.deepEqual(j.same, ["Ground", "Pattern"]);
  assert.deepEqual(j.other, ["Figure"]);
});

test("Napoleon: historical vs the nephew — WHO differs, so the Ground grain says other", () => {
  const j = judgeLearner({ questioner: byWhoRegisterRole, a: hist, b: nephew });
  assert.equal(j.byGrain.Ground, "SIG", "different person: different at Ground");
  assert.equal(verdictAt(j, "Ground"), "SIG");
});

test("the questioner defines it: a different questioner gives a different verdict for the same pair", () => {
  // A questioner who only cares about ROLE — then historical and War-and-Peace
  // Napoleon are simply the same (the register it does not read).
  const byRoleOnly = declareQuestioner({ by: "m", why: "only role matters to me", frame: "role", tolerance: 0, grains: { Pattern: { probe: (f) => f.role, same: eq, power: 1 } } });
  const j = judgeLearner({ questioner: byRoleOnly, a: hist, b: wp });
  assert.equal(j.standing, "same", "for this questioner, they are the same — because IT defined sameness as role");
  assert.equal(j.frameDependent, false);
  // The first questioner said mixed for the same pair. Same pair, different definer, different limit.
  assert.equal(judgeLearner({ questioner: byWhoRegisterRole, a: hist, b: wp }).standing, "mixed");
});

test("silent criterion: a value the questioner cannot read is a gap, never 'same'", () => {
  const q = declareQuestioner({ by: "m", why: "w", frame: "f", tolerance: 0, grains: { Ground: { probe: (f) => f.who, same: () => null, power: 1 } } });
  const j = judgeLearner({ questioner: q, a: hist, b: wp });
  assert.equal(j.byGrain.Ground, "gap");
  assert.match(j.gaps[0].why, /silent/);
});

test("powerless criterion cannot support 'same', but still supports 'other'", () => {
  const powerlessSame = declareQuestioner({ by: "m", why: "w", frame: "f", tolerance: 0, grains: { Ground: { probe: (f) => f.who, same: eq, power: 0 } } });
  assert.equal(judgeLearner({ questioner: powerlessSame, a: hist, b: hist }).byGrain.Ground, "gap", "same from a powerless criterion is a hole");
  assert.equal(judgeLearner({ questioner: powerlessSame, a: hist, b: nephew }).byGrain.Ground, "SIG", "a difference it DID find still stands");
});

test("an absent grain is a gap, named, not filled", () => {
  const q = declareQuestioner({ by: "m", why: "w", frame: "f", tolerance: 0, grains: { Ground: { probe: (f) => f.who, same: eq, power: 1 } } });
  const j = judgeLearner({ questioner: q, a: hist, b: wp });
  assert.equal(j.byGrain.Figure, "gap");
  assert.equal(j.byGrain.Pattern, "gap");
  assert.equal(j.standing, "same", "the one declared grain decides");
});

test("the questioner is carried on the result with its frame and tolerance, so the answer names whose limit it is", () => {
  const j = judgeLearner({ questioner: byWhoRegisterRole, a: hist, b: wp });
  assert.equal(j.questioner.by, "michael");
  assert.equal(j.questioner.frame, "identity-of-person");
  assert.equal(j.questioner.tolerance, 0);
  assert.deepEqual(GRAINS, ["Ground", "Figure", "Pattern"]);
});
