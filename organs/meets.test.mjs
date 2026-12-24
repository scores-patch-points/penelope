// she can meet what is not words, come to expect, and say what that rests on (the owner, 2026-12-24)
import { test, handed } from "./given.mjs";
import assert from "node:assert/strict"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
const P = await handed("PHAROS_LIB"), { openPenelope, experience } = await import("./beliefs.mjs"), { meets, expects, recognise, takes, makeExpecting } = await import("./meets.mjs");
const fresh = () => openPenelope(mkdtempSync(join(tmpdir(), "met-")), "reading"), ev = (list) => list.map((what, i) => ({ at: `t${i}`, what })), sum = (l) => l.reduce((s, e) => s + e.body.surprisalBits, 0);
const tune = [60, 64, 67, 60, 64, 67, 60, 64, 67, 60, 64, 67], one = { medium: "m", possible: 128, source: "a", events: ev(tune) };
test("a thing met is on her log, event by event, and is part of her experience", () => {
  const h = fresh(), w = meets(h, one); assert.equal(w.length, 12); assert.equal(w[0].body.surprisalBits, 7, "the first of 128 alike"); assert.ok(w.at(-1).body.surprisalBits < 1); assert.ok(w.every((e) => e.body.movedBits >= 0));
  assert.deepEqual(experience(h).map((e) => [e.medium, e.at]), tune.map((_, i) => ["m", `t${i}`]));
});
test("she expects what followed, says what it rests on, and leaves room for what she never met", () => {
  const h = fresh(), w = meets(h, one), e = expects(h, { medium: "m", possible: 128, after: [60, 64] }); assert.equal(e.list[0].what, 67); assert.ok(e.list[0].chance > 0.4 && e.new > 0); assert.deepEqual(e.rests, [w[0].body.of]);
});
test("a tune begun on another note is not new to her", () => {
  const up = { ...one, source: "b", events: ev(tune.map((x) => x + 5)) }, a = fresh(), b = fresh(); meets(a, one); assert.ok(sum(meets(a, up)) < sum(meets(b, up)) * 0.8);
});
test("what comes back when carries from one medium to another, though no mark is shared", () => {
  const words = { medium: "names", possible: 1000, source: "s", events: ev(Array.from({ length: 6 }, () => ["ann", "ben", "cy"]).flat()) }, a = fresh(), b = fresh(); meets(a, words); assert.ok(sum(meets(a, one)) < sum(meets(b, one)));
});
test("a second hearing surprises less, and the same meetings give the same numbers", () => {
  const go = () => { const h = fresh(); return [meets(h, one), meets(h, one)]; }, [a, b] = go(), [c, d] = go(); assert.ok(sum(b) < sum(a)); assert.equal(b[0].body.hearing, 2); const said = (l) => l.map(({ body: { of, awake, ...b } }) => b); assert.deepEqual(said([...a, ...b]), said([...c, ...d]));
});
test("she knows a thing she has met, and no past voice is awake that foretells worse than this hearing does", () => {
  const E = makeExpecting(), m = { medium: "m", possible: 128 }, go = (id, l) => { const H = E.hearing({ ...m, id }); let o; for (const x of l) o = H.meet(x); return { H, o }; };
  go("a", tune); go("b", [70, 71, 73, 70, 75, 71, 73, 70, 71, 73]); go("c", [50, 40, 50, 41, 50, 42, 50, 43]);
  assert.equal(go("again", tune).H.recognises().id, "a");
  const { H } = go("long", Array(12).fill([20, 21]).flat()), t = H.trust(), me = t[0].trust; assert.deepEqual(H.awake().sort(), t.slice(1).filter((x) => x.trust > me).map((x) => x.id).sort());
});
test("the chances add up to one, with and without what came before", () => { const E = makeExpecting(), all = [0, 1, 2, 3, 4], total = (H) => H.chances(all).reduce((s, x) => s + x, 0), a = E.hearing({ medium: "m", possible: 5 }); for (const x of [1, 2, 1, 2, 3]) { assert.ok(Math.abs(total(a) - 1) < 1e-12); a.meet(x); } const b = E.hearing({ medium: "m", possible: 5 }); for (const x of [4, 0, 4]) { assert.ok(Math.abs(total(b) - 1) < 1e-12); b.meet(x); } });
test("more of the same thing is one hearing, with the same numbers as all at once; and she says from her log what she takes it for", () => {
  const a = fresh(), b = fresh(), { events } = one; for (const h of [a, b]) meets(h, { ...one, source: "was" }); meets(a, { ...one, source: "now", events }); meets(b, { ...one, source: "now", events: events.slice(0, 5), goOn: true }); meets(b, { ...one, source: "now", events: events.slice(5), goOn: true });
  const said = (h) => P.entries(h).filter((e) => e.kind === "met").map(({ body: { of, awake, ...x } }) => x).sort((x, y) => (x.source < y.source ? -1 : x.source > y.source ? 1 : x.i - y.i)); assert.deepEqual(said(b), said(a)); assert.equal(recognise(b, { ...one, source: "now" }), null, "with nothing else met she cannot tell");
  const c = fresh(); meets(c, { ...one, source: "was" }); meets(c, { ...one, source: "other", events: events.map((e, i) => ({ at: e.at, what: (i * i) % 7 })) }); meets(c, { ...one, source: "now" }); assert.equal(recognise(c, { ...one, source: "now" }).source, "was");
  assert.equal(recognise(b, { ...one, source: "was" }), null, "it was the first");
});
test("what merely shares a language with the one thing she has met in it is new to her; more of that thing is not", () => {
  // ordinary marks (0 to 9) come in every one of them; the others are its own
  const of = (id, own, from, n) => ({ id, source: id, medium: "said", possible: 1e6, marks: Array.from({ length: n }, (_, k) => { const i = k + from, r = (i * 7919 + own * 31) % 97; return `m${i % 2 ? r % 10 : own + (r % 6)}`; }) }), past = [of("a", 100, 0, 80), of("b", 200, 0, 80), of("c", 300, 0, 80)];
  assert.equal(takes(past, of("more", 200, 80, 80)).id, "b"); assert.equal(takes(past, of("new", 900, 80, 80)), null); assert.equal(takes([], past[0]), null);
});
