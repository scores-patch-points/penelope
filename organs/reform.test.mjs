// reform.test.mjs: the forming pass is pure, seeded and nameless; a tissue spread over many texts ranks above one that lives in a single text.
import test from "node:test"; import assert from "node:assert/strict";
import { pass, dealer } from "./form.mjs"; import { recognise } from "./recognise.mjs"; import { reform, ranked, firesAt, indexOf } from "./reform.mjs";

const slotOf = (f) => f.slice(0, f.indexOf("|"));
/** a planted reading: 40 texts of 12 strands. `a|x` and `b|y` go together in 30 texts (spread); `c|p` and `d|q` go together 10 times, all in text 0 (local). The rest is seeded noise. */
function planted(rename = (v) => v) { const r = dealer("planted"), strands = [], textOf = []; for (let t = 0; t < 40; t++) for (let k = 0; k < 12; k++) { const f = new Set([`a|v=${rename("n" + Math.floor(r() * 30))}`, `b|v=${rename("m" + Math.floor(r() * 30))}`, `c|v=${rename("k" + Math.floor(r() * 30))}`, `d|v=${rename("j" + Math.floor(r() * 30))}`]);
      if (t < 30 && k < 2) { for (const x of [...f]) if (x.startsWith("a|") || x.startsWith("b|")) f.delete(x); f.add(`a|v=${rename("x")}`); f.add(`b|v=${rename("y")}`); }
      if (t === 0 && k >= 2) { for (const x of [...f]) if (x.startsWith("c|") || x.startsWith("d|")) f.delete(x); f.add(`c|v=${rename("p")}`); f.add(`d|v=${rename("q")}`); }
      strands.push({ id: `t${t}:${k}`, features: [...f].sort() }); textOf.push(t); } return { strands, textOf }; }
const tissuesOf = (out) => out.tissues.map((t) => ({ id: t.id, members: t.members.length, cuts: t.cuts.map((i) => ({ names: out.cuts[i].names })) }));

test("the pass is pure and seeded: the same strands and seed give the same tissues; no seed is a typed gap", () => { const { strands } = planted(), a = pass(strands, { seed: "s", slotOf }), b = pass(strands, { seed: "s", slotOf });
  assert.deepEqual(a, b); assert.ok(a.tissues.length >= 2); assert.throws(() => pass(strands, { slotOf }), /typed gap/); });
test("no id holds a word: every value renamed, the same ids", () => { const a = pass(planted().strands, { seed: "s", slotOf }), b = pass(planted((v) => `other-${v}-name`).strands, { seed: "s", slotOf });
  assert.deepEqual(a.tissues.map((t) => t.id), b.tissues.map((t) => t.id)); assert.deepEqual(a.cuts.map((c) => c.id), b.cuts.map((c) => c.id)); });
test("two cuts read from one slot are never joined", () => { const out = pass(planted().strands, { seed: "s", slotOf }); for (const t of out.tissues) { const one = t.cuts.map((i) => new Set(out.cuts[i].names.map(slotOf))).filter((s) => s.size === 1).map((s) => [...s][0]); assert.equal(new Set(one).size, one.length); } });
test("a tissue spread over many texts is ranked above one that lives in a single text", () => { const { strands, textOf } = planted(), out = pass(strands, { seed: "s", slotOf }), ts = tissuesOf(out), rows = reform(strands, ts, { seed: "s", textOf, slotOf });
  const named = (n) => rows[ts.findIndex((t) => t.cuts.some((c) => c.names.includes(n)))], spread = named("a|v=x"), local = named("c|v=p");
  assert.ok(spread && local, "both planted joins form"); assert.equal(spread.texts, 30); assert.equal(local.texts, 1); assert.ok(spread.share >= 0.8, `spread ${spread.share}`); assert.ok(local.share < spread.share, `local ${local.share}`);
  assert.equal(ranked(rows)[0].id, spread.id); assert.deepEqual(rows.map((r) => r.id), ts.map((t) => t.id), "rows keep the order of the tissues"); });
test("the same call twice gives the same rows; a seed and the texts are needed", () => { const { strands, textOf } = planted(), ts = tissuesOf(pass(strands, { seed: "s", slotOf }));
  assert.deepEqual(reform(strands, ts, { seed: "s", textOf, slotOf }), reform(strands, ts, { seed: "s", textOf, slotOf })); assert.throws(() => reform(strands, ts, { textOf }), /typed gap/); assert.throws(() => reform(strands, ts, { seed: "s" }), /typed gap/); });
test("recognition: the spread tissue formed on two halves that share no text is the same; with fewer than four texts every share is 0", () => { const { strands, textOf } = planted(), half = (keep) => { const S = strands.filter((_, u) => keep(textOf[u])); return tissuesOf(pass(S, { seed: "s", slotOf })); }, A = half((t) => t % 2 === 0), B = half((t) => t % 2 === 1), inv = indexOf(strands);
  const fire = (ts) => ts.map((t) => ({ id: t.id, at: firesAt(inv, t) })), rec = recognise(fire(A), fire(B), { N: strands.length, textOf, seed: "s" }), a = A.find((t) => t.cuts.some((c) => c.names.includes("a|v=x")));
  assert.ok(a && rec.same.some((x) => x.a === a.id)); const few = strands.slice(0, 36), rows = reform(few, tissuesOf(pass(few, { seed: "s", slotOf })), { seed: "s", textOf: textOf.slice(0, 36), slotOf }); assert.ok(rows.every((r) => r.share === 0)); });
