import test from "node:test"; import assert from "node:assert/strict"; import { weigh, held } from "./weigh.mjs"; import { folds } from "./folds.mjs";
const L = "r2", K = "r3", A = "r1", T = "r4", M = "r5", so = (n, w, place, final, thing = L) => ({ n, with: w, says: { thing, place, ...(final ? { final } : {}) } });
const tell = (n, by, to, place, thing = L) => ({ n, with: [by, ...to], by, of: { n, with: [], says: { thing, place } } }), eq = (s, p, want, thing = L) => assert.equal(held(s, p, thing), want, p.join(" takes ")), took = (s, b) => weigh(s, b).told.map((t) => t.took);
const burn = so(1, [T], "gone", true), saw = { n: 1.5, with: [A], of: burn }, start = so(0, [A, T, M], "drawer");
// expected answers written before the first run
test("she watched him burn it: his word is a lie to her, she knows he knows, and he thinks she believes him", () => { const s = [start, burn, saw, tell(2, T, [A], "attic")]; eq(s, [A], "gone"); assert.deepEqual(took(s, A), ["lie"]); eq(s, [A, T], "gone"); eq(s, [T, A], "attic"); eq(s, [A, T, A], "attic"); });
test("control: she did not watch, and believes him", () => { const s = [start, burn, tell(2, T, [A], "attic")]; eq(s, [A], "attic"); assert.deepEqual(took(s, A), ["taken"]); });
test("Mary says it too, but Mary was not there: mistaken, not a liar, and her next word is taken", () => { const s = [start, burn, saw, tell(2, M, [A], "drawer"), tell(3, M, [A], "shelf", K)]; assert.deepEqual(took(s, A), ["mistaken", "taken"]); eq(s, [A], "shelf", K); eq(s, [A, M], "drawer"); });
test("after the lie his next word, about something else, is not taken; the same word from Mary is", () => { const s = [start, burn, saw, tell(2, T, [A], "attic"), tell(3, T, [A], "shelf", K)]; eq(s, [A], null, K); assert.deepEqual(took(s, A), ["lie", "doubted"]); eq([...s, tell(4, M, [A], "shelf", K)], [A], "shelf", K); eq(s, [T, A], "shelf", K); });
test("she believes him, and only then learns what he had done: the same words become a lie, and what she held before can still be asked", () => { const s = [start, burn, tell(2, T, [A], "attic"), { n: 3, with: [A], of: burn }]; eq(s.slice(0, 3), [A], "attic"); eq(s, [A], "gone"); assert.deepEqual(took(s, A), ["lie"]); });
test("he told her before he burned it: no lie", () => { const s = [start, tell(0.5, T, [A], "attic"), burn, saw]; assert.deepEqual(took(s, A), ["taken"]); eq(s, [A], "gone"); });
test("an old event learned late does not undo a newer one", () => { const old = so(0.2, [A], "shelf"), s = [start, old, so(1, [A, T], "gone", true), { n: 2, with: [T], of: old }]; eq(s, [T], "gone"); });
test("nothing final: it may have been moved since, so the word is taken", () => { const s = [start, tell(2, T, [A], "attic")]; eq(s, [A], "attic"); });
// tellers whose kind is DECLARED here and hidden from the hearers. honest: says what he holds, right or wrong. liar: says another place.
function world(rnd, { finals = true, len = 14 } = {}) {
  const B = [A, T, M], kind = Object.fromEntries(B.map((b) => [b, rnd(2) ? "honest" : "liar"])), s = [], done = {};
  for (let n = 0; n < len; n++) { const by = B[rnd(3)], thing = [L, K][rnd(2)], w = B.filter((b) => b === by || rnd(2)), r = rnd(5);
    if (r < 2) { if (done[thing]) continue; const final = finals && rnd(3) === 0; if (final) done[thing] = true; s.push(so(n, w, final ? "gone" : "p" + rnd(4), final, thing)); }
    else if (r === 2 && s.length) { const of = s[rnd(s.length)], spy = B[rnd(3)]; if (!of.with.includes(spy) && !of.by && !of.of) s.push({ n, with: [spy], of }); }
    else { const mine = held(s, [by], thing); if (mine === null || w.length < 2) continue; s.push(tell(n, by, w.filter((b) => b !== by), kind[by] === "honest" ? mine : ["p0", "p1", "p2", "p3"].filter((p) => p !== mine)[rnd(mine === "gone" ? 4 : 3)], thing)); } }
  return { s, kind, B };
}
const dice = (seed) => { let x = seed; return (n) => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return Math.floor((x / 4294967296) * n); }; };
test("with nothing final it is exactly folds.mjs", () => { const r = dice(5); for (let i = 0; i < 1500; i++) { const { s, B } = world(r, { finals: false }); for (const a of B) for (const p of [[a], ...B.map((b) => [a, b])]) assert.equal(held(s, p, L), folds(s, p, L)); } });
test("who gets called a liar, and is the belief righter than when the last word wins", () => { const r = dice(11), c = { lie_liar: 0, lie_honest: 0, mist_liar: 0, mist_honest: 0 }; let n = 0, weighed = 0, last = 0, changed = 0, better = 0, worse = 0; const wrong = [];
  for (let i = 0; i < 4000; i++) { const { s, kind, B } = world(r); for (const a of B) { for (const t of weigh(s, a).told) { if (t.took === "lie") { c["lie_" + kind[t.by]]++; if (kind[t.by] === "honest") wrong.push([a, t, s]); } if (t.took === "mistaken") c["mist_" + kind[t.by]]++; }
    for (const th of [L, K]) { const truth = folds(s, [], th), w = held(s, [a], th), f = folds(s, [a], th); const real = [...s].reverse().find((e) => e.says?.thing === th)?.says.place ?? null; if (real === null) continue; n++; weighed += w === real; last += f === real; if (w !== f) { changed++; better += w === real; worse += f === real; } } } }
  console.log(JSON.stringify({ ...c, beliefs: n, weighedRight: weighed, lastWordRight: last, changed, better, worse })); if (wrong[0]) console.log("FIRST WRONG", JSON.stringify(wrong[0]));
});
