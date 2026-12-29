// what a word is, she believes only where no one voice and no one text makes it so; and she writes down only where place changes it
import test from "node:test"; import assert from "node:assert/strict"; import { stands, weighPlaces, holdPlaces } from "./places-held.mjs"; import { mkdtempSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const M = (o) => new Map(Object.entries(o).map(([k, v]) => [k, new Map(Object.entries(v))])), rows = (o) => Object.entries(o).flatMap(([k, n]) => { const [w, is, by] = k.split(" "); return Array.from({ length: n }, () => ({ w, is, by: by ? [by] : [] })); });
test("one text cannot make it, nor a draw", () => { assert.equal(stands(M({ a: { x: 3 }, b: { x: 2, y: 1 } })), "x"); assert.equal(stands(M({ a: { x: 9 }, b: { x: 1, y: 2 } })), null); assert.equal(stands(M({ a: { x: 5 } })), null); assert.equal(stands(M({ a: { x: 1, y: 1 } })), null); });
const both = (o, voices = ["one", "two"]) => voices.flatMap((voice) => ["a", "b"].map((text) => ({ voice, text, rows: rows(o) })));
test("held by two voices; the clue that changes it is written and the one that does not is only counted; one voice twice waits; voices that part are kept", () => {
  const w = weighPlaces(both({ "k x p": 5, "k y q": 3, "k x": 4 })); assert.deepEqual(w.beliefs, [["k", null, "x", 36], ["k", "q", "y", 12]]); assert.deepEqual([w.held, w.elsewhere, w.same, w.waiting], [1, 1, 1, 0]);
  assert.deepEqual(weighPlaces(both({ "k x": 5 }, ["one"])).beliefs, []); assert.deepEqual(weighPlaces([...both({ "k x": 5 }, ["one"]), ...both({ "k y": 5 }, ["two"])]).contested, [["k", null, ["x", "y"]]]);
});
test("on the log: used only where every source of both voices may be, and a text taken back asks for a new count", needs, () => {
  const dir = mkdtempSync(path.join(tmpdir(), "ph-")); try { const h = P.open("reading", { dir, writer: "panini", members: false }), kinds = { "panini.marks_source": "INS·Figure", "panini.word_places": "SIG·Ground", "janus.place_totals": "CON·Pattern" }; for (const [name, cell] of Object.entries(kinds)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
    const put = (kind, addr, body, of) => P.weave(h, { cell: kinds[kind], kind, addr, body, ...(of ? { of } : {}) }).id; for (const [id, status] of [["s", "open"], ["one", "open"], ["two", "noncommercial"]]) put("panini.marks_source", `s:${id}`, { id, status });
    const ids = both({ "k x p": 5, "k y q": 3, "k x": 4 }).map((f, i) => put("panini.word_places", `p:${i}`, { voice: f.voice, text: f.text, sources: ["s", f.voice], rows: P.putBlob(h, Buffer.from(JSON.stringify(f.rows))) })); put("janus.place_totals", "t", {}, ids);
    const out = holdPlaces({ P, dir }); assert.deepEqual([out.held, out.elsewhere], [1, 1]); assert.equal(out.modes.noncommercial.held, 1); assert.deepEqual([out.modes.commercial.voices, out.modes.commercial.held], [["one"], 0]); assert.equal(holdPlaces({ P, dir }).added, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
