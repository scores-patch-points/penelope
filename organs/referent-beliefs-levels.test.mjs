// referent-beliefs-levels.test.mjs — a merge is a position of the kernel's cube (CON·<grain>@<level>): held at one level and refused at another, never one flat state. PREREG-17.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as RB from "./referent-beliefs.mjs";
import * as AK from "./asker.mjs";
const P = await import(process.env.PHAROS_LIB ?? "../../pharos/lib/pharos.mjs");
const { makeRespects } = await import(process.env.RESPECTS_LIB ?? "../../Zenodotus/native/kernel/respects.js");

const log = () => P.open("reading", { dir: mkdtempSync(join(tmpdir(), "ref-lv-")), writer: "penelope" });
const kind = (h, k, cell) => { if (!P.hasKind(h, k)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${k}`, body: { name: k, cell } }); };
// a saying carries its level and grain in the address too: a later saying at another level must not supersede an earlier one
const say = (h, a, b, by, polarity = "affirm", level = null, grain = null, extra = {}) => { kind(h, "same_referent", "CON·Figure"); return P.weave(h, { cell: "CON·Figure", kind: "same_referent", addr: `same:${[a, b].sort().join("~")}:${by}:${level ?? "-"}:${grain ?? "-"}`, body: { a, b, by, polarity, ...(level ? { level } : {}), ...(grain ? { grain } : {}), ...extra } }); };
const R = makeRespects({ levels: ["mention", "person", "role"] });
const PERSON = { level: "person", grain: "Figure" }, ROLE = { level: "role", grain: "Pattern" }, CELLS = [PERSON, ROLE];
const PK = "CON·Figure@person", RK = "CON·Pattern@role", NULLS = () => "exact in this test";

test("one source says one person, another says different roles: held at person, refused at role, and only the pooled view calls it contested", () => {
  const h = log(); say(h, "x", "y", "P", "affirm", "person", "Figure"); say(h, "x", "y", "Q", "deny", "role", "Pattern");
  const E = P.entries(h), both = { trusting: ["P", "Q"] };
  assert.equal(RB.sameFor(E, { ...both, level: "person" }).pair("x", "y").state, "held");
  assert.equal(RB.sameFor(E, { ...both, level: "role" }).pair("x", "y").state, "refused");
  assert.equal(RB.sameFor(E, both).pair("x", "y").state, "contested");
  assert.deepEqual(RB.sameFor(E, both).pair("x", "y").levels, ["person", "role"]);
  assert.equal(RB.sameFor(E, { trusting: ["Q"], level: "person" }).pair("x", "y").state, "unsaid");
});
test("grain is a filter inside one level", () => {
  const h = log(); say(h, "x", "y", "P", "affirm", "person", "Figure"); say(h, "x", "y", "Q", "deny", "person", "Pattern");
  const E = P.entries(h), v = (o) => RB.sameFor(E, { trusting: ["P", "Q"], ...o }).pair("x", "y").state;
  assert.equal(v({ level: "person", grain: "Figure" }), "held"); assert.equal(v({ level: "person", grain: "Pattern" }), "refused"); assert.equal(v({ level: "person" }), "contested");
});
test("a saying with no level is never guessed into one: excluded and counted when a level is asked for, pooled as before when not", () => {
  const h = log(); say(h, "x", "y", "P"); const E = P.entries(h);
  const at = RB.sameFor(E, { level: "person" }); assert.equal(at.pair("x", "y").state, "unsaid"); assert.equal(at.unleveled("x", "y"), 1);
  const flat = RB.sameFor(E); assert.equal(flat.pair("x", "y").state, "held"); assert.equal(flat.unleveled("x", "y"), 1); assert.deepEqual(flat.pair("x", "y").levels, ["(none)"]);
});
test("sameness does not chain across levels: premises are read at the saying's own level", () => {
  const h = log(); say(h, "a", "b", "W", "affirm", "person", "Figure"); say(h, "b", "c", "W", "affirm", "role", "Pattern");
  say(h, "a", "c", "penelope", "affirm", "person", "Figure", { premises: ["a~b", "b~c"] });
  const E = P.entries(h);
  assert.equal(RB.sameFor(E).same("a", "c"), true, "pooled: both premises are held, so the saying counts");
  assert.equal(RB.sameFor(E, { level: "person" }).same("a", "c"), false, "at person, b~c is not said, so the saying rests on nothing held");
});
test("two merges at different levels are not even a suggested chain; the pooled view suggests one", () => {
  const h = log(); say(h, "a", "b", "W", "affirm", "person", "Figure"); say(h, "b", "c", "W", "affirm", "role", "Pattern"); const E = P.entries(h);
  assert.equal(RB.suggestions(RB.sameFor(E)).length, 1);
  assert.equal(RB.suggestions(RB.sameFor(E, { level: "person" })).length, 0); assert.equal(RB.suggestions(RB.sameFor(E, { level: "role" })).length, 0);
});
test("the cursor applies to each level on its own", () => {
  const h = log(); say(h, "x", "y", "P", "affirm", "person", "Figure"); const n1 = P.entries(h).length; say(h, "x", "y", "Q", "deny", "role", "Pattern"); const n2 = P.entries(h).length, E = P.entries(h), s = (n, level) => RB.sameFor(E, { trusting: ["P", "Q"], upTo: n, level }).pair("x", "y").state;   // the log holds a kind entry too: cursors are entry counts
  assert.deepEqual([s(n1, "person"), s(n1, "role"), s(n2, "person"), s(n2, "role")], ["held", "unsaid", "held", "refused"]);
});
test("mergeCells: same, other, and gap (contested, unsaid); the warrant says who said it; the null is the caller's", () => {
  const h = log(); say(h, "x", "y", "P", "affirm", "person", "Figure"); say(h, "x", "y", "Q", "deny", "role", "Pattern"); say(h, "x", "y", "Q", "deny", "person", "Figure");
  const E = P.entries(h), cells = (trusting) => RB.mergeCells(E, { a: "x", b: "y", trusting, cells: CELLS, nullFor: NULLS });
  const solo = cells(["P"]); assert.equal(solo[0].outcome, "same"); assert.match(solo[0].warrant, /said by P/); assert.equal(solo[0].null, "exact in this test"); assert.equal(solo[1].outcome, "gap"); assert.match(solo[1].because, /nothing said at role/);
  const both = cells(["P", "Q"]); assert.equal(both[0].outcome, "gap"); assert.match(both[0].because, /disagree at person/); assert.equal(both[1].outcome, "other");
});
test("the kernel's rules apply to the merge: a cell with no null is refused (no_null), and a cell resting on a missing cell below is a gap", () => {
  const h = log(); say(h, "x", "y", "P", "affirm", "person", "Figure"); say(h, "u", "v", "P", "affirm", "person", "Figure");
  const E = P.entries(h), asker = { trusted: ["P"], cares: [PK] }, below = [{ op: "INS", grain: "Figure", level: "mention", outcome: "same", warrant: "cast", null: "exact" }];
  assert.equal(RB.mergeVerdict(R, E, asker, { a: "x", b: "y", cells: [PERSON], nullFor: NULLS, below, rests: { [PK]: ["INS·Figure@mention"] } }).verdict, "same");
  const noNull = RB.mergeVerdict(R, E, asker, { a: "x", b: "y", cells: [PERSON], below }); assert.equal(noNull.verdict, "gap"); assert.equal(noNull.cells[0].refused.type, "no_null");
  const missing = RB.mergeVerdict(R, E, asker, { a: "u", b: "v", cells: [PERSON], nullFor: NULLS, below: [], rests: { [PK]: ["INS·Figure@mention"] } }); assert.equal(missing.verdict, "gap"); assert.match(missing.cells[0].refused.detail, /absent/);
});
test("cares: an asker's perspective is the cells it cares about, read from the log like trusts:", () => {
  const h = log(); AK.say(P, h, "ASK", `cares:${PK}`); AK.say(P, h, "ASK", `cares:${RK}`); AK.say(P, h, "OTHER", `cares:${RK}`); AK.say(P, h, "ASK", "trusts:P"); AK.say(P, h, "ASK", `cares:${PK}`, "deny");
  const E = P.entries(h); assert.deepEqual(AK.personOf(E, "OTHER").cares, [RK]); assert.deepEqual(AK.personOf(E, "NOBODY").cares, []);
  assert.deepEqual(AK.personOf(E, "ASK").cares, [RK], "a later denial retracts the first cell");
});
test("a perspective's verdict is derived from the cells it cares about: person only, role only, both", () => {
  const h = log(); say(h, "x", "y", "P", "affirm", "person", "Figure"); say(h, "x", "y", "Q", "deny", "role", "Pattern");
  for (const n of ["ASK-PERSON", "ASK-ROLE", "ASK-BOTH"]) { AK.say(P, h, n, "trusts:P"); AK.say(P, h, n, "trusts:Q"); }
  AK.say(P, h, "ASK-PERSON", `cares:${PK}`); AK.say(P, h, "ASK-ROLE", `cares:${RK}`); AK.say(P, h, "ASK-BOTH", `cares:${PK}`); AK.say(P, h, "ASK-BOTH", `cares:${RK}`);
  const E = P.entries(h), v = (n) => RB.mergeVerdict(R, E, AK.personOf(E, n), { a: "x", b: "y", cells: CELLS, nullFor: NULLS }).verdict;
  assert.deepEqual([v("ASK-PERSON"), v("ASK-ROLE"), v("ASK-BOTH")], ["same", "other", "other"]);
});
test("no entailment across levels: a person-level same does not make the role-level cell same or fill it", () => {
  const h = log(); say(h, "x", "y", "P", "affirm", "person", "Figure"); const E = P.entries(h), asker = { trusted: ["P"], cares: [PK, RK] };
  const r = RB.mergeVerdict(R, E, asker, { a: "x", b: "y", cells: CELLS, nullFor: NULLS });
  assert.equal(r.cells.find((c) => c.key === RK).outcome, "gap"); assert.equal(r.verdict, "gap");
});
test("the same pair, the other level order: identical verdicts and no cell refused for resting on something not below it", () => {
  const h = log(); say(h, "x", "y", "P", "affirm", "person", "Figure"); say(h, "x", "y", "Q", "deny", "role", "Pattern"); const E = P.entries(h), asker = { trusted: ["P", "Q"], cares: [PK, RK] };
  const R2 = makeRespects({ levels: ["mention", "role", "person"] }), below = [{ op: "INS", grain: "Figure", level: "mention", outcome: "same", warrant: "cast", null: "exact" }], rests = { [PK]: ["INS·Figure@mention"], [RK]: ["INS·Figure@mention"] };
  const a = RB.mergeVerdict(R, E, asker, { a: "x", b: "y", cells: CELLS, nullFor: NULLS, below, rests }), b = RB.mergeVerdict(R2, E, asker, { a: "x", b: "y", cells: CELLS, nullFor: NULLS, below, rests });
  assert.equal(a.verdict, b.verdict); assert.ok([...a.cells, ...b.cells].every((c) => !["rests_not_below", "unknown_level"].includes(c.refused?.type)));
});
