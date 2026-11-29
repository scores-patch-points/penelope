// organs/janus-reasoners.test.mjs — the door reaches all five janus reasoners, each answers one worked example, and weighLayers keeps its contract.
// Sibling checkouts are reached only through kernel-reach: with janus absent, or from before the organs landed there, every test SKIPS with the typed reason.
// EXPLORATORY: worked examples and seeded layers, nothing held out. Run: node --test organs/janus-reasoners.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { janusReasoners, weighLayers, haveReasoners, REASONER_FILES } from "./janus-reasoners.mjs";
import { KernelAbsentError, kernelImport } from "./kernel-reach.mjs";

const skip = haveReasoners() ? false : "janus-absent";
const T = (name, fn) => test(name, { skip }, fn);
const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

T("the door returns all five reasoners, each a module of functions", async () => {
  const R = await janusReasoners();
  assert.deepEqual(Object.keys(R).sort(), Object.keys(REASONER_FILES).sort());
  assert.equal(typeof R.argumentation.grounded, "function"); assert.equal(typeof R.manyValued.entails, "function"); assert.equal(typeof R.bayes.posterior, "function");
  assert.equal(typeof R.decision.expectedUtilities, "function"); assert.equal(typeof R.announcement.holds, "function");
});
T("one worked example per reasoner, through the door", async () => {
  const R = await janusReasoners(), { bayes: B, manyValued: M, argumentation: A } = R;
  assert.deepEqual(A.grounded({ args: ["d1", "j2", "j3"], attacks: [["j2", "d1"], ["j3", "j2"]] }), ["d1", "j3"], "a rejudgement that is itself rejudged leaves the definition standing");
  assert.deepEqual(A.grounded({ args: ["d1", "j2"], attacks: [["j2", "d1"]] }), ["j2"], "a rejudgement that stands takes the definition down");
  assert.equal(M.meet("T", "B"), "B"); assert.equal(M.join("N", "B"), "T"); assert.equal(M.leq("N", "B"), false, "neither and both are incomparable");
  assert.equal(M.entails("FDE", [M.and(M.p("p"), M.not(M.p("p")))], M.p("q")).valid, false, "no explosion");
  assert.equal(B.show(B.posterior({ prior: B.frac(1, 2), likelihood: B.frac(3, 4), likelihoodNot: B.frac(1, 4) })), "3/4");
  assert.deepEqual(R.decision.expectedUtilities({ states: [{ id: "s", p: B.frac(1) }], actions: [{ id: "a", u: { s: B.frac(2) } }, { id: "b", u: { s: B.frac(1) } }] }).maximal, ["a"]);
  const Mod = { worlds: ["w1", "w2"], val: { w1: ["p"], w2: [] }, acc: { a: [["w1", "w1"], ["w1", "w2"], ["w2", "w1"], ["w2", "w2"]] } };
  assert.equal(R.announcement.holds(Mod, "w1", R.announcement.ann(R.announcement.atom("p"), R.announcement.K("a", R.announcement.atom("p")))), true);
});
T("weighLayers: a giver's yes raises, its no lowers and never removes, a failed trial is a hard zero that nothing brings back (1,000 seeded layer stacks)", async () => {
  const R = await janusReasoners(), B = R.bayes, r = lcg(61); let lowered = 0, knocked = 0;
  const half = B.frac(1, 2);
  assert.equal(B.show(weighLayers(R, { prior: half, layers: [{ kind: "giver", right: 8, of: 10, says: "yes" }] }).posterior), "3/4");
  assert.equal(B.show(weighLayers(R, { prior: half, layers: [{ kind: "giver", right: 8, of: 10, says: "no" }] }).posterior), "1/4");
  assert.equal(B.show(weighLayers(R, { prior: half, layers: [{ kind: "giver", right: 8, of: 10, says: "yes" }, { kind: "giver", right: 8, of: 10, says: "no" }] }).posterior), "1/2");
  for (let i = 0; i < 1000; i += 1) {
    const prior = B.frac(1 + Math.floor(r() * 9), 10), n = 1 + Math.floor(r() * 4);
    const layers = Array.from({ length: n }, () => { const of = Math.floor(r() * 20); return { kind: "giver", right: Math.floor(r() * (of + 1)), of, says: r() < 0.5 ? "yes" : "no" }; });
    const base = weighLayers(R, { prior, layers });
    assert.ok(!base.out && B.cmp(base.posterior, B.ZERO) > 0 && B.cmp(base.posterior, B.ONE) < 0, "a giver alone never removes or certifies a candidate");
    const shuffled = [...layers].reverse(); assert.ok(B.eq(weighLayers(R, { prior, layers: shuffled }).posterior, base.posterior), "givers commute");
    const noOnly = weighLayers(R, { prior, layers: [{ kind: "giver", right: layers[0].right, of: layers[0].of, says: "no" }] });
    assert.ok(B.cmp(noOnly.posterior, B.ZERO) > 0); lowered += 1;
    const trial = weighLayers(R, { prior, layers: [...layers.slice(0, 1), { kind: "trial", holds: false }, ...layers.slice(1)] });
    assert.ok(trial.out && B.eq(trial.posterior, B.ZERO), "a failed trial is a hard zero wherever it sits in the stack"); knocked += 1;
    assert.ok(B.eq(weighLayers(R, { prior, layers: [{ kind: "trial", holds: true }, ...layers] }).posterior, base.posterior), "a trial that holds changes nothing");
  }
  assert.equal(lowered + knocked, 2000);
});
T("typed refusals: a malformed layer is a TypeError", async () => {
  const R = await janusReasoners();
  assert.throws(() => weighLayers(R, { prior: R.bayes.frac(1, 2), layers: [{ kind: "giver", right: 5, of: 3, says: "yes" }] }), TypeError);
  assert.throws(() => weighLayers(R, { prior: R.bayes.frac(1, 2), layers: [{ kind: "trial", holds: "maybe" }] }), TypeError);
  assert.throws(() => weighLayers(R, { prior: R.bayes.frac(1, 2), layers: [{ kind: "oracle" }] }), TypeError);
});
test("with a file janus does not carry, the reach is the TYPED janus-absent, never a bare module-not-found", async () => {
  await assert.rejects(() => kernelImport("janus", "native/organs/this-organ-does-not-exist.js"), (e) => e instanceof KernelAbsentError && e.code === "janus-absent");
});
