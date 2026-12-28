import test from "node:test"; import assert from "node:assert/strict"; import { standingOf } from "./standing.mjs"; import { dealer } from "../../organs/form.mjs";
/** two made-up works of `per` referents, five slots each drawn by lot out of many; `same` of them do the same five things in both */
const world = ({ per = 30, same = 0, twin = false, rename = (k) => k } = {}) => { const r = dealer("standing-world"), L = [], put = (doc, referent, k) => L.push({ body: { doc, doing: { alias_key: rename(k) }, slots: [{ karaka: "kartṛ", referent, open: false }] } });
  for (const w of ["w0", "w1"]) for (let i = 0; i < per; i++) for (let j = 0; j < 5; j++) put(w, `${w}:${i}`, i < same ? `P${i}.${j}` : `d${Math.floor(r() * 60)}`);
  if (twin) for (let j = 0; j < 5; j++) put("w1", "w1:twin", `P0.${j}`); return L; };
const said = (L) => standingOf(L, { seed: "t" }).map((x) => x.referents.join(" "));
test("what does the same rare things in both works is one; the rest are left alone", () => { const s = said(world({ same: 3 })); for (const i of [0, 1, 2]) assert.ok(s.includes(`w0:${i} w1:${i}`)); assert.equal(s.length, 3); });
test("a rival that keeps the same company is silence, never a guess", () => { assert.ok(!said(world({ same: 1, twin: true })).some((x) => x.includes("w0:0 "))); });
test("two works with nothing in common say nothing", () => assert.deepEqual(said(world()), []));
test("no word is in an identity: other keys one for one, the same calls and ids", () => { const ids = (o) => standingOf(world({ same: 3, ...o }), { seed: "t" }).map((x) => x.one).sort(); assert.deepEqual(ids({}), ids({ rename: (k) => `z${k}` })); });
test("no seed, no deal", () => assert.throws(() => standingOf([], {}), /seed/));
