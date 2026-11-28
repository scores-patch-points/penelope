// anaphor-reason.test.mjs — her pronoun reasoning on janus's exact reasoners, through the one door. Skips with the typed `janus-absent` when janus lacks the organs.
// EXPLORATORY: worked examples with exact fractions; nothing held out. Run (with janus's reasoners branch): JANUS_HOME=<checkout> node --test organs/anaphor-reason.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { janusReasoners, weighLayers, haveReasoners } from "./janus-reasoners.mjs";
import { weighExact, askOrAnswer, standingDefinitions, withDoor } from "./anaphor-reason.mjs";
const T = (name, fn) => test(name, { skip: haveReasoners() ? false : "janus-absent" }, fn);
const giver = (says, right = 8, of = 10) => ({ kind: "giver", right, of, says });
const setup = async () => { const R0 = await janusReasoners(), R = withDoor(R0, weighLayers); return { R, B: R0.bayes }; };
T("weigh: exact shares; a giver's no lowers and never removes; a failed trial is a hard zero", async () => {
  const { R, B } = await setup(), half = B.frac(1, 2);
  const w = weighExact(R, { prior: half, candidates: [{ ref: "anna", layers: [giver("yes")] }, { ref: "boris", layers: [giver("no")] }] });
  assert.deepEqual(w.standing.map((s) => [s.ref, B.show(s.posterior), B.show(s.share)]), [["anna", "3/4", "3/4"], ["boris", "1/4", "1/4"]], "8 of 10 gives r = 9/12 = 3/4");
  const t = weighExact(R, { prior: half, candidates: [{ ref: "anna", layers: [giver("yes")] }, { ref: "boris", layers: [giver("yes"), { kind: "trial", holds: false }, giver("yes")] }] });
  assert.deepEqual(t.fallen, [{ ref: "boris" }], "nothing brings back a candidate a trial knocked out"); assert.equal(B.show(t.standing[0].share), "1", "the only one left standing");
  const none = weighExact(R, { prior: half, candidates: [{ ref: "a", layers: [{ kind: "trial", holds: false }] }] }); assert.equal(none.standing.length, 0);
});
T("ask or answer: the costs are the caller's; a clear top is answered, a close call is asked, with no default costs", async () => {
  const { R, B } = await setup(), half = B.frac(1, 2), one = B.frac(1), w = weighExact(R, { prior: half, candidates: [{ ref: "anna", layers: [giver("yes")] }, { ref: "boris", layers: [giver("no")] }] });
  const dear = askOrAnswer(R, w, { gain: one, lossWrong: one, costAsk: B.frac(1, 4) });   // answer anna: 3/4 - 1/4 = 1/2; ask: 1 - 1/4 = 3/4
  assert.equal(dear.act, "ask"); assert.equal(B.show(dear.eu.ask), "3/4"); assert.equal(B.show(dear.eu["answer:anna"]), "1/2");
  const cheap = askOrAnswer(R, w, { gain: one, lossWrong: one, costAsk: B.frac(3, 4) });   // ask: 1/4 < 1/2
  assert.equal(cheap.act, "answer"); assert.equal(cheap.ref, "anna");
  assert.equal(askOrAnswer(R, w, {}).why, "no_costs", "no hand-set costs");
  const alone = weighExact(R, { prior: half, candidates: [{ ref: "anna", layers: [giver("yes")] }, { ref: "boris", layers: [{ kind: "trial", holds: false }] }] });
  assert.equal(askOrAnswer(R, alone, { gain: one, lossWrong: one, costAsk: B.frac(1, 4) }).act, "answer", "the only one left standing is answered at these costs");
});
T("revise: a later judgement that stands takes a definition down; one that is itself answered brings it back", async () => {
  const { R } = await setup();
  assert.deepEqual(standingDefinitions(R, { definitions: ["d1"], judgements: ["j2"], attacks: [["j2", "d1"]] }).fallen, ["d1"]);
  const back = standingDefinitions(R, { definitions: ["d1"], judgements: ["j2", "j3"], attacks: [["j2", "d1"], ["j3", "j2"]] }); assert.deepEqual(back.standing, ["d1"]);
  assert.equal(standingDefinitions(R, { definitions: Array.from({ length: 15 }, (_, i) => `d${i}`) }).why, "too_many_arguments");
});
