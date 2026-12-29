// what a word is, she believes only where no one voice and no one text makes it so; and she writes down only where place changes it
import test from "node:test"; import assert from "node:assert/strict"; import { laySenses, openSenses, weighPlaces, holdPlaces, meaningOf, nameClue } from "./places-held.mjs"; import { stands, unlikely } from "./believe.mjs"; import { mkdtempSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const M = (o) => new Map(Object.entries(o).map(([k, v]) => [k, new Map(Object.entries(v))])), rows = (o) => Object.entries(o).flatMap(([k, n]) => { const [w, is, by] = k.split(" "); return Array.from({ length: n }, () => ({ w, is, at: String(++z).padStart(6, "0"), by: by ? by.split("+") : [] })); }); let z = 0;
test("one text cannot make it, nor a draw", () => { assert.equal(stands(M({ a: { x: 3 }, b: { x: 2, y: 1 } })), "x"); assert.equal(stands(M({ a: { x: 9 }, b: { x: 1, y: 2 } })), null); assert.equal(stands(M({ a: { x: 5 } })), null); assert.equal(stands(M({ a: { x: 1, y: 1 } })), null); });
const both = (o, voices = ["one", "two"]) => voices.flatMap((voice) => ["a", "b"].map((text) => ({ voice, text, rows: rows(o) })));
const named = (w) => ({ beliefs: w.beliefs.map(([s, ...b]) => [w.signs[s], ...b]), contested: w.contested.map(([s, ...b]) => [w.signs[s], ...b]) });
test("held by two voices; the clue that changes it is written, with how sure, and the one that does not is only counted; one voice twice waits; voices that part are kept", () => {
  const w = weighPlaces(both({ "k x p": 25, "k y q": 13, "k x": 24 })), b = named(w).beliefs; assert.deepEqual(b.map((b) => b.slice(0, 5)), [["k", null, "x", 196, 0.79], ["k", "q", "y", 52, 1]]); assert.ok(b[1][5] > 10); assert.ok(Object.keys(w.signs).every((s) => s.startsWith("sign:"))); assert.deepEqual([w.held, w.elsewhere, w.same], [1, 1, 1]);
  assert.deepEqual(weighPlaces(both({ "k x": 5 }, ["one"])).beliefs, []); assert.deepEqual(named(weighPlaces([...both({ "k x": 5 }, ["one"]), ...both({ "k y": 5 }, ["two"])])).contested, [["k", null, ["x", "y"]]]);
});
test("a snapshot can be asked as she can: two clues of the same places are one, and company goes by what it is", () => {
  const w = weighPlaces(both({ "k x": 30, "k y q+n:lord": 13, "lord L": 20 })); assert.deepEqual([w.elsewhere, w.folded], [1, 1]); assert.equal(w.beliefs.find((x) => x[1])[1], "n:L"); assert.equal(nameClue("f:nmod:poss:lord", new Map([["lord", "L"]])), "f:nmod:poss:L");
  const say = meaningOf(w.beliefs, w.signs); assert.equal(say("k", ["n:lord"]).ref, "y"); assert.equal(say("k", ["n:ox"]).ref, "x"); assert.equal(say("never"), null);
});
test("where the clues say nothing, chance makes beliefs and the bar keeps them out", () => {
  let s = 5; const die = (n) => (s = (s * 48271) % 2147483647) % n, noise = both({}).map((f) => ({ ...f, rows: Array.from({ length: 1500 }, (_, i) => ({ w: `w${i % 6}`, is: die(40) < 21 ? "x" : "y", at: `${f.text}${i}`, p: `${f.voice}${f.text}${i}`, by: Array.from({ length: 6 }, () => `c${die(400)}`) })) })), w = weighPlaces(noise); assert.ok(w.chance > 20, String(w.chance)); assert.ok(w.elsewhere <= 2, String(w.elsewhere)); assert.ok(Math.abs(unlikely(5, 5, 0.1) - 5) < 1e-9);
});
test("on the log: used only where every source of both voices may be, and a text taken back asks for a new count", needs, () => {
  const dir = mkdtempSync(path.join(tmpdir(), "ph-")); try { const h = P.open("reading", { dir, writer: "panini", members: false }), kinds = { "panini.marks_source": "INS·Figure", "panini.word_places": "SIG·Ground", "janus.place_totals": "CON·Pattern", "penelope.referents_held": "EVA·Pattern" }; for (const [name, cell] of Object.entries(kinds)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
    const put = (kind, addr, body, of) => P.weave(h, { cell: kinds[kind], kind, addr, body, ...(of ? { of } : {}) }).id; for (const [id, status] of [["s", "open"], ["one", "open"], ["two", "noncommercial"]]) put("panini.marks_source", `s:${id}`, { id, status });
    const ids = both({ "k x p": 25, "k y q": 13, "k x": 24 }).map((f, i) => put("panini.word_places", `p:${i}`, { voice: f.voice, text: f.text, sources: ["s", f.voice], rows: P.putBlob(h, Buffer.from(JSON.stringify(f.rows))) })); put("janus.place_totals", "t", {}, ids); assert.throws(() => holdPlaces({ P, dir }), /form them first/); const g = P.open("reading", { dir, writer: "penelope", members: false }); P.weave(g, { cell: "EVA·Pattern", kind: "penelope.referents_held", addr: "g", body: { referents: P.putBlob(g, Buffer.from(JSON.stringify([{ id: "ref:1", original: "x", names: { k: 1 } }, { id: "ref:2", original: "y", names: { k: 1 } }]))) } });
    const out = holdPlaces({ P, dir }); assert.deepEqual([out.held, out.elsewhere], [1, 1]); assert.equal(out.modes.noncommercial.held, 1); assert.deepEqual([out.modes.commercial.voices, out.modes.commercial.held], [["one"], 0]); assert.equal(holdPlaces({ P, dir }).added, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("beliefs lie on what they were made from: take out the Declaration and there are none", { skip: process.env.PHAROS_LIB ? false : "PHAROS_LIB was not given" }, async () => {
  const P = await import(process.env.PHAROS_LIB), G0 = await import(new URL("./ground.mjs", process.env.PHAROS_LIB).href).catch(() => null); if (!G0) return; const dir = mkdtempSync(path.join(tmpdir(), "laid-")); try {
    const h = P.open("reading", { dir, writer: "penelope" }), G = G0.groundOf(P, h), s = weighPlaces(both({ "k x": 30, "k y q": 13 })); assert.throws(() => laySenses(G, "one", s), /nothing is laid before/); const d = G.lay("udhr", G0.FIRST.bytes()); laySenses(G, "one", s);
    assert.equal(openSenses(G0.groundOf(P, h), "one").meaning("k", ["q"]).ref, "y"); P.weave(h, { cell: "NUL·Figure", kind: "retract", addr: `retract:${d.id}`, body: { why: "a test" }, of: [d.id] }); assert.throws(() => openSenses(G0.groundOf(P, h), "one"), /something under it is missing/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
