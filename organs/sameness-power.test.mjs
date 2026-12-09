// sameness-power.test.mjs — the silent-probe and power rule (PREREG-15 T2a): answered and silent probes, measured power, and the two arms for a slot on one side only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeSameness } from "./sameness.mjs";
import { personOf, say } from "./asker.mjs";
const P = await import(process.env.PHAROS_LIB ?? "../../pharos/lib/pharos.mjs");

const claim = (roles, when = [], polarity = "affirm", pred = "treat") => ({ pred, polarity, when, roles: new Map(Object.entries(roles).map(([r, [word, which = ""]]) => [r, { word, name: false, which }])) });
const base = (extra = {}) => ({ kartṛ: ["doctor"], karman: ["patient"], ...extra });
const slot = (a, b) => (a === b ? { v: "SAME" } : { v: "OPEN" });
const POWER = { pred: 0.9, kartṛ: 0.8, karman: 0.8, kāla: 0.1, rest: 0.2, polarity: 0.05, when: 0, participants: 0.7 };
const S = makeSameness({ slot, power: POWER }), S0 = makeSameness({ slot, power: { ...POWER, pred: 0, kartṛ: 0, karman: 0, polarity: 0, participants: 0 } });
const h = P.open("reading", { dir: mkdtempSync(join(tmpdir(), "same-power-")), writer: "penelope" });
const mk = (name, slots, extra = []) => { for (const s of slots) say(P, h, name, `counts:${s}`); say(P, h, name, "stance:untied-differs"); for (const e of extra) say(P, h, name, e); };
mk("A-HOLE", ["pred", "kartṛ", "karman", "kāla", "when"], ["stance:needs-power", "stance:silent-is-hole"]);
mk("A-DIFF", ["pred", "kartṛ", "karman", "kāla", "when"], ["stance:needs-power"]);
mk("A-OLD", ["pred", "kartṛ", "karman", "kāla", "when"]);
mk("A-WHEN", ["when"], ["stance:needs-power", "stance:silent-is-hole"]);
const who = (n) => personOf(P.entries(h), n);

test("an asker without the stance is as before, power map or not", () => {
  assert.equal(who("A-OLD").needsPower, false);
  assert.equal(S.judge([claim(base())], [claim(base())], who("A-OLD")).v, "same");
});
test("same needs an answered probe with measured power: powerless answers give cannot tell", () => {
  const r = S0.judge([claim(base())], [claim(base())], who("A-HOLE"));
  assert.equal(r.v, "cannot tell"); assert.match(r.why, /no measured power/);
  assert.equal(S.judge([claim(base())], [claim(base())], who("A-HOLE")).v, "same");
});
test("a probe nobody could answer is silent, never agreement: only a silent probe gives cannot tell, not same", () => {
  const r = S.judge([claim({ kartṛ: ["x"] })], [claim({ kartṛ: ["x"] })], who("A-WHEN"));
  assert.equal(r.v, "cannot tell"); assert.deepEqual(r.probes.silent, ["when"]);
});
test("a difference in an answered probe is not same, whatever the power", () => {
  assert.equal(S0.judge([claim(base())], [claim(base({ kartṛ: ["nurse"] }))], who("A-HOLE")).v, "not same");
  assert.equal(S.judge([claim(base(), ["1955"])], [claim(base(), ["1944"])], who("A-HOLE")).v, "not same");
});
test("a slot on one side only: silent in the prior art's arm, a difference in the current rule's arm", () => {
  const a = claim(base({ kāla: ["monday"] })), b = claim(base());
  assert.equal(S.judge([a], [b], who("A-HOLE")).v, "same");      // the hole is ignored; pred, kartṛ, karman agree and have power
  assert.equal(S.judge([a], [b], who("A-DIFF")).v, "not same");  // one side only is a difference, as in Round 2
});
test("the dates are answered only when both sides have them; a date on one side only follows the arm", () => {
  assert.equal(S.judge([claim(base(), ["1955"])], [claim(base())], who("A-HOLE")).v, "same");
  assert.equal(S.judge([claim(base(), ["1955"])], [claim(base())], who("A-DIFF")).v, "not same");
});
test("the probes answered and silent are reported on the verdict", () => {
  const r = S.judge([claim(base())], [claim(base())], who("A-HOLE"));
  assert.deepEqual([...r.probes.answered].sort(), ["karman", "kartṛ", "pred"]); assert.deepEqual([...r.probes.silent].sort(), ["when"]);
});

test("participants: both sides lacking the same role is silent in both arms; a role on one side only follows the arm", () => {
  mk("A-LIB-HOLE", ["participants"], ["stance:needs-power", "stance:silent-is-hole"]); mk("A-LIB-DIFF", ["participants"], ["stance:needs-power"]);
  const onlyDoer = claim({ kartṛ: ["doctor"] }), both = claim({ kartṛ: ["doctor"], karman: ["patient"] });
  for (const n of ["A-LIB-HOLE", "A-LIB-DIFF"]) { const r = S.judge([onlyDoer], [claim({ kartṛ: ["doctor"] })], who(n)); assert.equal(r.v, "cannot tell", n); assert.deepEqual(r.probes.silent, ["participants"], n); }
  assert.equal(S.judge([onlyDoer], [both], who("A-LIB-DIFF")).v, "not same");
  assert.equal(S.judge([onlyDoer], [both], who("A-LIB-HOLE")).v, "cannot tell");
});
