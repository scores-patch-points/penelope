// penelope/organs/entity.test.mjs — every mention on a nameless referent: formed from places, lent with its basis, a pointing word held or left open with its rivals,
// moved by a named source without erasing, two referents never silently one, and all of it rebuilt from the log alone. A PLANTED layer: places only, no word anywhere.
// The weights are planted where the reader writes them: an entry of the reader's on the log (panini.word_links), resting on the read khôra's text was held from.
// Nothing is handed to her fold but the log. Needs PHAROS_LIB (the log library); skipped with the need named without it.
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { holdEntities, tellEntity, entitiesIn, entitiesOf, layerIn, offeredIn, sharesFor, joinsFor, unitsOf, idOf, TYPE, KINDS, OFFERED } from "./entity.mjs";
import { wire, TypeMismatch } from "./typed-neurons.mjs";

const P = await handed("PHAROS_LIB");
const DOC = "d0c", at = (s, t, kind = "written") => `sha256:${DOC}#s${s}t${t}:${kind}`;
const A1 = at(0, 1), B1 = at(0, 3), W1 = at(1, 1), A2 = at(1, 4), W2 = at(2, 1), W3 = at(2, 5, "unwritten");
/** what khora and janus would have written for six mentions: a noun, another, a pointing word, the first noun's word again, two more pointing words (one carried by its verb) */
const planted = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "entity-")), k = P.open("reading", { dir, writer: "khora" }), id = new Map();
  P.weave(k, { cell: "DEF·Figure", kind: "kind", addr: "kind:khora.mention", body: { name: "khora.mention", cell: "INS·Figure" } });
  for (const p of [A1, B1, W1, A2, W2, W3]) id.set(p, P.weave(k, { cell: "INS·Figure", kind: "khora.mention", addr: p, body: { standing: "possible", kind: p.endsWith("unwritten") ? "unwritten" : "written", relation: "nsubj", person: null, number: "Sing", gender: null } }).id);
  const j = P.open("reading", { dir, writer: "janus" });
  for (const [name, cell] of [["janus.mention_link", "CON·Figure"], ["janus.possibilities", "CON·Ground"]]) P.weave(j, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  P.weave(j, { cell: "CON·Figure", kind: "janus.mention_link", addr: `link:${id.get(A2)}~${id.get(A1)}`, of: [id.get(A2), id.get(A1)], body: { doc: DOC, standing: "proposed", from: id.get(A2), to: id.get(A1), type: "same-lemma" } });
  for (const [w, cands] of [[W1, [B1, A1]], [W2, [A2, W1, B1, A1]], [W3, [W2, A2, W1, B1, A1]]]) P.weave(j, { cell: "CON·Ground", kind: "janus.possibilities", addr: `possible:${id.get(w)}`, of: [id.get(w)], body: { doc: DOC, hash: "h", who: "third", candidates: cands.map((c) => ({ to: id.get(c) })) } });
  // the read khôra's text was held from, as the reader and khôra leave it: the reader's read, the text held resting on it, the observation naming the text held
  const r = P.open("reading", { dir, writer: "panini" }); for (const [name, cell] of [["panini.read", "INS·Figure"], [OFFERED, "SIG·Ground"]]) P.weave(r, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const read = P.weave(r, { cell: "INS·Figure", kind: "panini.read", addr: "read:planted", body: { source: "a planted text", sentences: 3 } }).id;
  for (const [name, cell] of [["held_text", "NUL·Ground"], ["observation", "INS·Figure"]]) P.weave(k, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const held = P.weave(k, { cell: "NUL·Ground", kind: "held_text", addr: "held:planted", of: [read], body: { source: "a planted text" } }).id;
  P.weave(k, { cell: "INS·Figure", kind: "observation", addr: "obs:planted", of: [held], body: { source: "a planted text", held, doc: DOC } });
  return { P, dir, doc: DOC, read };
};
/** the reader's own entry, as the reader writes it: each pointing word by sentence and row, the weight on each earlier row and on nothing. A later one is a fresh read. */
let turn = 0;
const offer = (w, links = WEIGHTS, table = "t", reader = "planted") => { const r = w.P.open("reading", { dir: w.dir, writer: "panini" });
  w.P.weave(r, { cell: "SIG·Ground", kind: OFFERED, addr: `links:planted:${turn++}`, of: [w.read], body: { source: "a planted text", table, reader, words: links.length, links: w.P.putBlob(r, Buffer.from(JSON.stringify(links))) } }); return w; };
const WEIGHTS = [{ s: 1, row: 1, nothing: 0.2, possible: [{ s: 0, row: 1, belief: 0.7 }, { s: 0, row: 3, belief: 0.1 }] }, { s: 2, row: 1, nothing: 0.4, possible: [{ s: 1, row: 1, belief: 0.5 }, { s: 0, row: 3, belief: 0.1 }] }];
const view = (w) => { const h = w.P.open("reading", { dir: w.dir, writer: "penelope" }); return { h, ...entitiesIn(w.P, h, w.doc) }; };
const steps = (w) => w.P.entries(w.P.open("reading", { dir: w.dir, writer: "penelope" })).filter((e) => KINDS[e.kind]).map((e) => w.P.canonical({ cell: e.cell, kind: e.kind, addr: e.addr, body: e.body })).sort();

test("referents are formed from places; every mention is lent to one; a pointing word is held, or open on a referent of its own", () => {
  const w = offer(planted()), said = holdEntities(w, { seed: "s" });
  assert.deepEqual([said.referents, said.mentions, said.pointing, said.held, said.open], [4, 6, 3, 1, 2]);
  const v = view(w), A = idOf(A1);
  assert.deepEqual(v.referents.map((r) => [r.id, r.open, r.mentions]), [[A, false, [A1, W1, A2]], [idOf(B1), false, [B1]], [idOf(W2), true, [W2]], [idOf(W3), true, [W3]]]);
  assert.deepEqual([A1, A2, W1, W2, W3].map((p) => v.loans.get(p).basis), ["anchor", "same-word", "held", "open", "open"]);
  assert.equal(v.loans.get(A2).janus, "proposed", "a word line is janus's proposal, never a given");
  // the first word is held where its first referent has more than half; the second's belief on the first goes to the referent the first stands on, and is exactly half: open
  const b1 = v.beliefs.get(W1), b2 = v.beliefs.get(W2);
  assert.deepEqual([b1.standing, b1.to, b1.possible[0].referent], ["held", A, A]);
  assert.deepEqual([b2.standing, b2.to], ["open", idOf(W2)]); assert.ok(Math.abs(b2.possible.find((x) => x.referent === A).share - 0.5) < 1e-12 && Math.abs(b2.nothing - 0.4) < 1e-12);
  for (const b of [b1, b2]) assert.ok(Math.abs(b.possible.reduce((s, x) => s + x.share, 0) + b.nothing + b.unplaced - 1) < 1e-9, "shares, nothing and unplaced are everything");
  assert.equal(v.beliefs.get(W3).nothing, null, "a subject its verb carries was not weighed: open, and said so");
  const keys = (x, out = new Set()) => { if (x && typeof x === "object") for (const [k, y] of Object.entries(x)) { if (!Array.isArray(x)) out.add(k); keys(y, out); } return out; };
  const carried = keys(w.P.entries(v.h).filter((e) => KINDS[e.kind]).map((e) => e.body)); for (const k of ["form", "lemma", "word", "name", "text"]) assert.ok(!carried.has(k), `no entry carries a ${k}`);
});

test("the log alone: a second fold adds nothing, the pure fold says the same, and two fresh logs hold the same bytes", () => {
  const w = offer(planted()); holdEntities(w, { seed: "s" });
  const again = holdEntities(w); assert.deepEqual(again.added, { beliefs: 0, entities: 0, loans: 0 });
  const v = view(w), L = layerIn(w.P, v.h, w.doc), F = entitiesOf(L, new Map([...L.beliefs].filter(([, e]) => e.body.offeredNothing !== null).map(([p, e]) => [p, { offered: e.body.offered, nothing: e.body.offeredNothing }])));
  assert.deepEqual(F.referents.map((r) => [r.id, r.members]).sort(), v.referents.map((r) => [r.id, r.mentions]).sort());
  const w2 = offer(planted()); holdEntities(w2, { seed: "s" }); assert.deepEqual(steps(w2), steps(w));
});

test("typed: a referent is a Mention → Entity cell that feeds an Entity → Kind neuron and refuses to be fed by one", () => {
  const w = offer(planted()); holdEntities(w); const v = view(w), u = unitsOf(w.P, v.h, w.doc)[0], kind = { id: "kind:planted", type: { in: "Entity", out: "Kind" } };
  assert.deepEqual([u.terrain, u.type, v.referents[0].body.operator], ["Entity", TYPE, "INS"]); assert.deepEqual(wire(u, kind), { from: u.id, to: kind.id }); assert.throws(() => wire(kind, u), TypeMismatch);
  assert.deepEqual([...sharesFor(w.P, v.h, w.doc).keys()].sort(), [W1, W2, W3].sort());
  const all = joinsFor(w.P, v.h, w.doc), firm = joinsFor(w.P, v.h, w.doc, { sameWord: false }); assert.deepEqual([all.size, firm.size], [2, 1], "a step that must not lean on a word can leave the word lines out");
});

test("a telling names who told it, moves that one word, stands against a fresh read, and erases nothing; two referents made one leave both entries", () => {
  const w = offer(planted()); holdEntities(w); const A = idOf(A1), own = idOf(W2);
  assert.throws(() => tellEntity(w, { mention: W2, referent: A }), /who told/); assert.throws(() => tellEntity(w, { mention: W2, referent: "ent:none-such", by: "a reader" }), /no such referent/);
  tellEntity(w, { mention: W2, referent: A, by: "a reader" });
  let v = view(w); assert.deepEqual([v.beliefs.get(W2).standing, v.beliefs.get(W2).to, v.beliefs.get(W2).by, v.loans.get(W2).basis, v.loans.get(W2).referent], ["told", A, "a reader", "told", A]);
  assert.ok(v.beliefs.get(W2).possible.length >= 2, "its rivals stay on it");
  const ents = w.P.entries(v.h).filter((e) => e.kind === "penelope.entity"), ended = ents.filter((e) => e.body.id === own).at(-1), stays = ents.filter((e) => e.body.id === A).at(-1), formedBefore = ents.find((e) => e.body.id === own);
  assert.deepEqual([ended.body.standing, ended.body.into], ["ended", A]); assert.deepEqual(stays.body.absorbed, [own]); assert.ok(stays.of.includes(formedBefore.id), "the one that stays rests on the one that ended");
  assert.equal(w.P.entries(v.h).filter((e) => e.addr === `belief:${W2}`).length, 2, "the call before it is still on the log");
  const fresh = holdEntities(offer(w, [{ s: 2, row: 1, nothing: 0.1, possible: [{ s: 0, row: 3, belief: 0.9 }] }])); assert.equal(fresh.told, 1); assert.equal(view(w).beliefs.get(W2).to, A, "a fresh read does not move what was told");
});

test("a word line can be split by a telling: the noun stands on a referent of its own, which says where it came from", () => {
  const w = offer(planted()); holdEntities(w); const A = idOf(A1), own = idOf(A2);
  tellEntity(w, { mention: A2, referent: null, by: "a reader" });
  const v = view(w), split = v.referents.find((r) => r.id === own), was = v.referents.find((r) => r.id === A);
  assert.deepEqual([split.mentions, split.body.from, was.body.released, was.mentions], [[A2], A, [own], [A1, W1]]); assert.equal(v.loans.get(A2).basis, "told");
});

test("the weights reach her only by the log: no reader's entry, every pointing word open and unweighed; with one, the call rests on it and carries its table", () => {
  const bare = planted(); assert.equal(offeredIn(bare.P, bare.P.open("reading", { dir: bare.dir, writer: "penelope" }), bare.doc), null);
  const none = holdEntities(bare); assert.deepEqual([none.held, none.open, none.offered], [0, 3, null]); for (const b of view(bare).beliefs.values()) assert.deepEqual([b.nothing, b.weights], [null, { table: null, reader: null }]);
  const w = offer(planted(), WEIGHTS, "a-table-hash", "a reader"), said = holdEntities(w), h = w.P.open("reading", { dir: w.dir, writer: "penelope" }), mine = w.P.entries(h).find((e) => e.addr === `belief:${W1}`);
  assert.ok(said.offered && mine.of.includes(said.offered), "the call rests on the reader's entry"); assert.deepEqual(mine.body.weights, { table: "a-table-hash", reader: "a reader" }); assert.equal(mine.by, "penelope");
  assert.equal(w.P.entries(h).find((e) => e.id === said.offered).by, "panini", "the weights were written by the reader, not by her");
  // the reader's entry came after an open, unweighed fold: the same log is folded again and the word is now weighed
  holdEntities(offer(bare)); assert.equal(view(bare).beliefs.get(W1).standing, "held");
});
