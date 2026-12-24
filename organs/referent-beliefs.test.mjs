// referent-beliefs.test.mjs — merges held for someone, chains only on a direct test, claims compared with no word read, and names from a source's own sayings.
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sameFor, suggestions, concludeChains, sameClaim } from "./referent-beliefs.mjs";
import { guessName, reveal } from "./names.mjs";
const P = await handed("PHAROS_LIB");

const log = () => P.open("reading", { dir: mkdtempSync(join(tmpdir(), "ref-")), writer: "penelope" });
const kind = (h, k, cell) => { if (!P.hasKind(h, k)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${k}`, body: { name: k, cell } }); };
const say = (h, a, b, by, polarity = "affirm") => { kind(h, "same_referent", "CON·Figure"); P.weave(h, { cell: "CON·Figure", kind: "same_referent", addr: `same:${[a, b].sort().join("~")}:${by}`, body: { a, b, by, polarity } }); };

test("a pair is held for those who trust who said it; both ways is contested; the log before reads as before", () => {
  const h = log(); say(h, "a", "b", "W"); const n = P.entries(h).length;
  assert.equal(sameFor(P.entries(h)).same("b", "a"), true); assert.equal(sameFor(P.entries(h), { trusting: ["V"] }).same("a", "b"), false);
  say(h, "a", "b", "R", "deny"); assert.equal(sameFor(P.entries(h)).pair("a", "b").state, "contested"); assert.equal(sameFor(P.entries(h), { upTo: n }).same("a", "b"), true);
});
test("two steps only suggest; a passed direct test is her saying, and it falls with what it rests on", () => {
  const h = log(); say(h, "a", "b", "W"); say(h, "b", "c", "W");
  assert.equal(sameFor(P.entries(h)).same("a", "c"), false); assert.equal(suggestions(sameFor(P.entries(h))).length, 1);
  assert.equal(concludeChains(P, h, { test: () => ({ passes: true, why: "by hand" }) })[0].passes, true);
  assert.equal(sameFor(P.entries(h)).same("a", "c"), true); assert.equal(sameFor(P.entries(h), { trusting: ["W"] }).same("a", "c"), false, "her conclusion is hers");
  assert.deepEqual(concludeChains(P, h, { test: () => ({ passes: true }) }), [], "not tried twice on the same ground");
  say(h, "b", "c", "W", "deny"); assert.equal(sameFor(P.entries(h)).same("a", "c"), false);
});
test("a failed test leaves it unsaid", () => { const h = log(); say(h, "a", "b", "W"); say(h, "b", "c", "W"); concludeChains(P, h, { test: () => ({ passes: false }) }); assert.equal(sameFor(P.entries(h)).pair("a", "c").state, "unsaid"); });

const claim = (r, neg = false) => ({ nodes: [{ key: "v", upos: "VERB", referent: r[0], feats: neg ? [{ name: "Polarity", value: "Neg" }] : [] }, { key: "d", upos: "NOUN", referent: r[1] }, { key: "t", upos: "NOUN", referent: r[2] }], arcs: [{ from: null, to: "v", rel: "root" }, { from: "v", to: "d", rel: "nsubj", karaka: "kartṛ" }, { from: "v", to: "t", rel: "obj", karaka: "karman" }] });
test("two claims are the same when roles meet on referents held one; a swap or a denial is not", () => {
  const h = log(); for (const [a, b] of [["e1", "e2"], ["p1", "p2"], ["c1", "c2"]]) say(h, a, b, "W");
  const { same } = sameFor(P.entries(h));
  assert.equal(sameClaim(claim(["e1", "p1", "c1"]), claim(["e2", "p2", "c2"]), same), true);
  assert.equal(sameClaim(claim(["e1", "p1", "c1"]), claim(["e2", "c2", "p2"]), same), false);
  assert.equal(sameClaim(claim(["e1", "p1", "c1"]), claim(["e2", "p2", "c2"], true), same), false);
});
test("a name comes only from that source's own sayings, is written before it is heard, and is a gap otherwise", () => {
  const h = log(); kind(h, "aliases", "SIG·Figure");
  const heard = (source, address, lemma, i) => P.weave(h, { cell: "SIG·Figure", kind: "aliases", addr: `aliases:${source}:${i}`, body: { at: `${i}`, source, aliases: [{ item: "node", address, lemma }] } });
  heard("pair1", "m1", "guy", 1); heard("pair1", "m2", "skater", 2); heard("pair1", "m3", "skater", 3); heard("pair2", "m4", "bunny", 4);
  for (const m of ["m1", "m2", "m3", "m4"]) say(h, m, "shape", "game");
  const { same } = sameFor(P.entries(h)), g = guessName(P, h, { source: "pair1", address: "shape", same });
  assert.equal(g.alias, "skater"); reveal(P, h, g, ["skater"]);
  assert.deepEqual(P.entries(h).filter((e) => e.kind.startsWith("name_")).map((e) => e.kind), ["name_guess", "name_reveal"]);
  assert.deepEqual(guessName(P, h, { source: "pair3", address: "shape", same }), { gap: "no_name_from_them" });
});

test("beliefs: two sources saying a split claim meet only when their referents are held one, and a merge told later reaches back", async () => {
  const { openPenelope, consider, belief } = await import("./beliefs.mjs"), J = await handed("JANUS_ALIASES");
  const dir = mkdtempSync(join(tmpdir(), "ref-")), h = openPenelope(dir, "reading"); kind(h, "clause", "SEG·Figure"); kind(h, "observation", "INS·Figure");
  const M = (v, d, t) => ({ nodes: [{ key: "v", lemma: v, upos: "VERB", markers: [], feats: [] }, { key: "d", lemma: d, upos: "NOUN", markers: [] }, { key: "t", lemma: t, upos: "NOUN", markers: [] }], markers: [], arcs: [{ from: null, to: "v", rel: "root" }, { from: "v", to: "d", rel: "nsubj", karaka: "kartṛ" }, { from: "v", to: "t", rel: "obj", karaka: "karman" }] });
  const tell = (source, i, m) => J.writeClause(P, h, { source, observation: `o${i}`, record: 0, polarity: "affirm", asserted: true, key: m.nodes.map((n) => n.lemma).join(" "), meaning: m }, { cell: "SEG·Figure", kind: "clause", addr: `clause:o${i}:0:0`, of: [] });
  const one = tell("clerk", 1, M("buy", "physician", "car")), two = tell("neighbour", 2, M("buy", "physician", "car"));
  kind(h, "cannot_be_heard", "NUL·Figure"); for (const by of ["nurse", "baker"]) for (const r of [one.body.claim.nodes.find((n) => n.key === "t").referent]) P.weave(h, { cell: "NUL·Figure", kind: "cannot_be_heard", addr: `cannot:${r}:${by}`, body: { referent: r, polarity: "affirm", told_by: by } }); // a car: we cannot hear it, say two with no part in this (law 8)
  consider(h);
  assert.notEqual(one.body.key, two.body.key, "the same words are not yet the same claim");
  assert.equal(belief(h, one.body.key).state, "waiting");
  for (const k of ["v", "d", "t"]) J.sameReferent(P, h, { a: one.body.claim.nodes.find((n) => n.key === k).referent, b: two.body.claim.nodes.find((n) => n.key === k).referent, by: "W" });
  const before = belief(h, one.body.key); assert.equal(before.state, "held"); assert.equal(before.sources.length, 2);
  consider(h); assert.equal(P.entries(h).filter((e) => e.kind === "belief_state" && e.body.key === one.body.key).at(-1).body.to, "held", "her standing is written when only a merge changed");
  assert.deepEqual(consider(h), [], "and written once");
});
