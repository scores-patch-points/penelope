// what other people marked is told, not so: she holds what survives removing any one giver, and writes down only where they part
import test from "node:test"; import assert from "node:assert/strict"; import { standing, weighMarks, holdMarks } from "./marks-held.mjs"; import { mkdtempSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
test("a tie stands only if it is each one's best with any stretch taken away, and not where the other is mostly silent", () => {
  assert.deepEqual([...standing([[0, 0, 5, 5, 5], [0, 1, 1, 0, 0], [1, 1, 4, 4, 4]])], [[0, [0, 15]], [1, [1, 12]]]);
  assert.equal(standing([[0, 0, 9, 0, 0], [0, 1, 1, 1, 1], [1, 1, 0, 1, 0]]).has(0), false);   // one stretch made it
  assert.equal(standing([[0, 0, 5, 5, 5], [-1, 0, 50, 50, 50]]).size, 0);                     // the other says nothing where it mostly falls
  assert.equal(standing([[0, 0, 2, 2, 2], [0, 1, 2, 2, 2]]).size, 0);                         // a draw is nobody's best
});
const a = [0, 0, 1, 1, 2, -1], b = [0, 0, 1, 0, 1, 1], places = a.map((_, i) => [i, i]), values = [[[0, 0, 5, 5], [1, 1, 5, 5]]], meet = { fields: [{ a: "x", b: "y" }] }, by = (ref, at, who) => new Map([[ref, { at, by: at.map(() => who) }]]);
test("both say it: held; they part: contested, both kept; no tie: waiting; one voice through two files: nothing held", () => {
  const w = weighMarks({ meet, A: by("x", a, "one"), B: by("y", b, "two"), values, places }); assert.deepEqual(w.fields, [{ a: "x", b: "y", held: 3, contested: 1, waiting: 1, one_voice: 0 }]); assert.deepEqual(w.differ, [[3, 3, 0, 1, 0]]);
  assert.equal(weighMarks({ meet, A: by("x", a, "one"), B: by("y", b, "one"), values, places }).fields[0].held, 0);
  const part = weighMarks({ meet, A: by("x", a, "one"), B: new Map([["y", { at: b, by: ["one", "one", "two", "two", "two", "two"] }]]), values, places }).fields[0]; assert.deepEqual([part.held, part.contested, part.one_voice], [1, 1, 2]);   // one hand gave the first two words of both files
});
test("a belief may be used only where all it rests on may be", needs, () => {
  const dir = mkdtempSync(path.join(tmpdir(), "held-")); try { const h = P.open("reading", { dir, writer: "panini", members: false }), kinds = { "panini.marks_source": "INS·Figure", "panini.marked_file": "INS·Figure", "panini.marked_schema": "SIG·Ground", "janus.marks_meet": "CON·Pattern" }, blob = (x) => P.putBlob(h, Buffer.from(JSON.stringify(x)));
    for (const [name, cell] of Object.entries(kinds)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } }); const put = (kind, addr, body, of) => P.weave(h, { cell: kinds[kind], kind, addr, body, ...(of ? { of } : {}) }).id;
    const S = [["one", "open", "x", a], ["two", "noncommercial", "y", b]].map(([id, status, ref, at]) => { const s = put("panini.marks_source", `s:${id}`, { id, status }), f = put("panini.marked_file", `f:${id}`, { source: id, size: 1000 }, [s]); return put("panini.marked_schema", `c:${id}`, { file: f, source: id, rows: blob({ columns: [{ ref, values: [], at }] }) }, [f]); });
    const meeting = put("janus.marks_meet", "m", { a: S[0], b: S[1], ...meet, values: blob(values), places: blob(places) }, S), out = holdMarks({ P, dir, meeting }); assert.deepEqual([out.held, out.contested, out.waiting, out.full], [3, 1, 1, 2000]); assert.equal(out.modes.noncommercial.held, 3); assert.deepEqual(out.modes.commercial, { sources: ["one"], held: 0, contested: 0, waiting: 5, one_voice: 0 }); assert.equal(holdMarks({ P, dir, meeting }).added, 0);
    const own = put("panini.marked_schema", "c:three", { file: P.entries(h).find((e) => e.addr === "f:one").id, source: "one", fields: [{ ref: "x", status: "check" }], rows: blob({ columns: [{ ref: "x", values: [], at: a }] }) }, [S[0]]), m2 = put("janus.marks_meet", "m2", { a: own, b: S[1], ...meet, values: blob(values), places: blob(places) }, [own, S[1]]), two = holdMarks({ P, dir, meeting: m2 }); assert.equal(two.held, 3); assert.deepEqual([two.modes.noncommercial.held, two.modes.noncommercial.waiting], [0, 5]);   // an open file, a field in it that nobody gave leave for
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
