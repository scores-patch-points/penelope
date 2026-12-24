// What Penelope may not do: let chance fire, keep a neuron or a belief whose ground was taken back, count a saying nobody said, or count one book twice.
// Needs PHAROS_LIB and PENELOPE_KIT; skipped with the need named without them.
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openPenelope, consider, belief, answer } from "./beliefs.mjs";
import { considerWhatChanged } from "./salient.mjs";
import { recordEvidence, induce, evidenceIn } from "./terrain-work.mjs";
import { neuronsIn, unitsIn, fires } from "./typed-neurons.mjs";
import { rng } from "./terrain-planted.mjs";
const P = await handed("PHAROS_LIB");
await handed("PENELOPE_KIT");
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "nine-laws-")), KEY = "claim-A";
const kind = (h, name, cell) => P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
const back = (h, of) => P.weave(h, { cell: "NUL·Figure", kind: "retract", addr: "retract", body: null, of });
function world() {
  const dir = tmp(), janus = P.open("beliefs", { dir, writer: "janus" }), pen = openPenelope(dir); let n = 0;
  kind(janus, "clause", "SEG·Figure"); kind(janus, "same_work", "SYN·Figure");
  return { janus, pen, one: (sources) => P.weave(janus, { cell: "SYN·Figure", kind: "same_work", addr: `same_work:${sources.join("=")}`, body: { sources } }),
    say: (source, polarity = "affirm") => P.weave(janus, { cell: "SEG·Figure", kind: "clause", addr: `clause:${n}`, body: { ...(source === undefined ? {} : { source }), polarity, key: KEY, asserted: true, observation: `obs:${n++}`, language: "eng", meaning: {} } }) };
}
const FOR = { who: "a reader", errand: "sort", relevant: ["p", "q", "r"] };
function minds(value) {
  const h = P.open("penelope", { dir: tmp(), writer: "penelope" });
  recordEvidence(h, Array.from({ length: 90 }, (_, i) => FOR.relevant.map((featureKey, j) => ({ entityRef: `u${i}`, sequencePosition: i + 1, witness: `w${i % 5}`, featureKey, featureValue: value(i, j) }))).flat());
  induce(h, FOR); return h;
}
const firing = (h) => { const units = unitsIn(h); return neuronsIn(h).filter((n) => units.some((u) => fires(n, u).fires)); };
const real = () => minds((i, j) => String((i % 3) === j));

test("a saying with no teller holds nothing up, and is counted aloud", () => {
  const w = world(); w.say(undefined); consider(w.pen); w.say("x"); consider(w.pen);
  const b = belief(w.pen, KEY); assert.equal(b.state, "waiting"); assert.equal(b.unattributed, 1);
  assert.ok(answer(w.pen, KEY, { write: () => "S." }).gaps.some((g) => g.gap === "sayings_with_no_teller"));
});
test("two copies of one book are one teller, whether she is told before or after; a third, separate, teller still counts", () => {
  const before = world(); before.one(["gutenberg/16", "gitenberg/pg16"]); before.say("gutenberg/16"); before.say("gitenberg/pg16"); consider(before.pen); assert.equal(belief(before.pen, KEY).state, "waiting");
  const after = world(); after.say("gutenberg/16"); after.say("gitenberg/pg16"); consider(after.pen); assert.equal(belief(after.pen, KEY).state, "held");
  assert.ok(answer(after.pen, KEY, { write: () => "S." }).gaps.some((g) => g.gap === "tellers_distinct_by_name_only"), "until told, she says she knows them apart by name only");
  after.one(["gutenberg/16", "gitenberg/pg16"]); consider(after.pen);
  assert.deepEqual(belief(after.pen, KEY).history, ["waiting", "held", "waiting"]);
  after.say("someone else"); consider(after.pen); assert.equal(belief(after.pen, KEY).state, "held");
});
test("one text word for word under two names is one teller; one sentence said alike by two people is two", () => {
  for (const [sentences, state] of [[900, "waiting"], [1, "held"]]) { const w = world(); for (const source of ["gutenberg/16", "gitenberg/pg16"]) P.weave(w.janus, { cell: "SEG·Figure", kind: "clause", addr: `clause:${source}`, body: { source, polarity: "affirm", key: KEY, asserted: true, observation: source, doc: "ab", sentences, language: "eng", meaning: {} } });
    consider(w.pen); assert.equal(belief(w.pen, KEY).state, state); }
});
test("a belief falls when the saying under its clause is taken back, though the clause itself was not", () => {
  const w = world(); kind(w.janus, "observation", "INS·Figure"); const o = P.weave(w.janus, { cell: "INS·Figure", kind: "observation", addr: "obs", body: { source: "x" } });
  P.weave(w.janus, { cell: "SEG·Figure", kind: "clause", addr: "clause:x", of: [o.id], body: { source: "x", polarity: "affirm", key: KEY, asserted: true, observation: o.id, language: "eng", meaning: {} } }); w.say("y");
  consider(w.pen); assert.equal(belief(w.pen, KEY).state, "held"); back(w.janus, [o.id]); consider(w.pen); assert.deepEqual(belief(w.pen, KEY).history, ["waiting", "held", "waiting"]);
});
test("a belief falls when the log takes back what it rests on, by the whole read and by the short one", () => {
  for (const think of [consider, considerWhatChanged]) { const w = world(), s = w.say("x"); w.say("y"); think(w.pen); assert.equal(belief(w.pen, KEY).state, "held");
    back(w.janus, [s.id]); think(w.pen); assert.deepEqual(belief(w.pen, KEY).history, ["waiting", "held", "waiting"]); }
});
test("a neuron falls with its evidence, and stands on what is left of it", () => {
  const h = real(), ev = evidenceIn(h), n = neuronsIn(h).length; assert.ok(n > 0);
  back(h, ev.filter((e) => e.body.sequencePosition <= 9).map((e) => e.id)); assert.equal(neuronsIn(h).length, n); assert.ok(neuronsIn(h).every((x) => x.restsOn.stands < x.restsOn.cited)); assert.ok(firing(h).length > 0);
  back(h, evidenceIn(h).map((e) => e.id)); assert.equal(neuronsIn(h).length, 0);
});
test("what chance could make does not fire; what it could not make does", () => {
  assert.ok(firing(real()).length >= 3);
  let made = 0, fired = 0; for (let s = 1; s <= 20; s++) { const r = rng(s), h = minds(() => (r() < 0.5 ? "1" : "0")); made += neuronsIn(h).length; fired += firing(h).length; }
  assert.ok(made > 50, `${made} formed from coin flips`); assert.ok(fired <= made / 50, `${fired} of ${made} fired`);
});
test("an untested neuron does not fire", () => { const r = fires({ type: { in: "Entity", out: "Kind" }, defines: ["a=1"] }, { entityRef: "z", terrain: "Entity", signatures: ["a=1"] }); assert.equal(r.fires, false); assert.match(r.why, /untested/); });
