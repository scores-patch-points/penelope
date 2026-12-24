// beliefs-levels.test.mjs — the belief path reads a merge FLAT, at the person level (referent-beliefs.mjs FLAT_LEVEL): a saying at another level (a role, a mention) neither pools two
// people's claims nor contests a person's merge; a saying with no level counts as it always did; and a chain does not form across levels. Measured: dmd-at-forwhom Rounds 20 to 22.
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sameFor, suggestions, concludeChains, FLAT_LEVEL } from "./referent-beliefs.mjs";
const P = await handed("PHAROS_LIB");
const { openPenelope, consider, belief } = await import("./beliefs.mjs");

const kind = (h, k, cell) => { if (!P.hasKind(h, k)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${k}`, body: { name: k, cell } }); };
const fresh = () => { const h = openPenelope(mkdtempSync(join(tmpdir(), "bl-")), "reading"); for (const [k, c] of [["clause", "SEG·Figure"], ["observation", "INS·Figure"], ["same_referent", "CON·Figure"]]) kind(h, k, c); return h; };
const claim = (r) => ({ nodes: [{ key: "v", lemma: "hire", upos: "VERB", referent: r[0], markers: [], feats: [] }, { key: "d", lemma: "x", upos: "NOUN", referent: r[1], markers: [] }, { key: "t", lemma: "y", upos: "NOUN", referent: r[2], markers: [] }], markers: [], arcs: [{ from: null, to: "v", rel: "root" }, { from: "v", to: "d", rel: "nsubj", karaka: "kartṛ" }, { from: "v", to: "t", rel: "obj", karaka: "karman" }] });
const tell = (h, source, i, refs) => P.weave(h, { cell: "SEG·Figure", kind: "clause", addr: `clause:o${i}:0:0`, of: [], body: { source, observation: `o${i}`, record: 0, polarity: "affirm", asserted: true, key: `claim-${i}`, meaning: claim(refs), claim: claim(refs) } });
/** a merge saying; a writer of leveled sayings puts the level in the address, so sayings at two levels do not supersede each other */
const merge = (h, a, b, by, { level = null, polarity = "affirm" } = {}) => P.weave(h, { cell: "CON·Figure", kind: "same_referent", addr: `same:${[a, b].sort().join("~")}:${by}${level ? `:${level}` : ""}`, body: { a, b, by, polarity, ...(level ? { level, grain: "Figure" } : {}) } });
/** what it is said of is a thing: two with no part in the claim say that we cannot hear it, so the claim need not wait for its word (law 8) */
const thing = (h, r) => { kind(h, "cannot_be_heard", "NUL·Figure"); for (const by of ["nurse", "baker"]) P.weave(h, { cell: "NUL·Figure", kind: "cannot_be_heard", addr: `cannot:${r}:${by}`, body: { referent: r, polarity: "affirm", told_by: by } }); };
/** two sources tell the same thing about two sets of referents: the claims meet only if every pair of referents is held one */
const scene = (h) => { const one = tell(h, "clerk", 1, ["a1", "b1", "c1"]), two = tell(h, "neighbour", 2, ["a2", "b2", "c2"]); return { one, two }; };
const personAll = (h, by = "W") => { for (const k of ["a", "b", "c"]) merge(h, `${k}1`, `${k}2`, by, { level: FLAT_LEVEL }); };

test("the flat level is the person level", () => assert.equal(FLAT_LEVEL, "person"));

test("a role-level denial does not contest a person's merge: the two claims still meet and are held on two sources", () => {
  const h = fresh(), { one } = scene(h); thing(h, "c1"); personAll(h); merge(h, "a1", "a2", "R", { level: "role", polarity: "deny" });
  assert.equal(sameFor(P.entries(h)).pair("a1", "a2").state, "contested", "read pooled it is a conflict (the old reading)");
  consider(h);
  const b = belief(h, one.body.key); assert.equal(b.state, "held"); assert.equal(b.sources.length, 2);
});

test("a role-level saying does not pool two people's claims", () => {
  const h = fresh(), { one } = scene(h); for (const k of ["a", "b", "c"]) merge(h, `${k}1`, `${k}2`, "W", { level: "role" });
  assert.equal(sameFor(P.entries(h)).same("a1", "a2"), true, "read pooled it would merge them (the old reading)");
  consider(h);
  const b = belief(h, one.body.key); assert.equal(b.state, "waiting", "one source: nothing said at the person level"); assert.equal(b.sources.length, 1);
});

test("a log with no leveled saying reads exactly as before: an unleveled saying counts as a flat one", () => {
  const h = fresh(), { one } = scene(h); thing(h, "c1"); for (const k of ["a", "b", "c"]) merge(h, `${k}1`, `${k}2`, "W");
  consider(h);
  const b = belief(h, one.body.key); assert.equal(b.state, "held"); assert.equal(b.sources.length, 2);
  const flat = sameFor(P.entries(h), { level: FLAT_LEVEL, flat: true });
  assert.equal(flat.same("a1", "a2"), true); assert.equal(flat.unleveled("a1", "a2"), 1, "and it is still counted as unleveled, never guessed into a level");
  assert.equal(sameFor(P.entries(h), { level: FLAT_LEVEL }).same("a1", "a2"), false, "read strictly at a level, an unleveled saying is left out, as in the levels organ");
});

test("a chain does not form across levels: a person-level pair and a role-level pair suggest nothing, two person-level pairs suggest one", () => {
  const h = fresh(); merge(h, "a", "b", "W", { level: FLAT_LEVEL }); merge(h, "b", "c", "W", { level: "role" });
  assert.equal(suggestions(sameFor(P.entries(h), { level: FLAT_LEVEL, flat: true })).length, 0);
  assert.deepEqual(concludeChains(P, h, { test: () => ({ passes: true }) }), [], "nothing to test across levels");
  merge(h, "b", "c", "W", { level: FLAT_LEVEL });
  assert.equal(concludeChains(P, h, { test: () => ({ passes: true, why: "by hand" }) }).length, 1);
});
