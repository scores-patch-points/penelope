import test from "node:test"; import assert from "node:assert/strict"; import { metOf } from "./met-step.mjs";
const rec = (nodes, arcs) => ({ meaning: { nodes, arcs } });
test("a place asked is filled when a word holds it", () => assert.equal(metOf([{ place: "adhikaraṇa" }], [rec([], [{ from: "a", to: "b", panini: "adhikaraṇa" }])])[0].met, "filled"));
test("a place nobody is read to hold is unseen", () => assert.equal(metOf([{ place: "adhikaraṇa" }], [rec([{ key: "a" }], [{ from: null, to: "a", panini: "kriyā" }])])[0].met, "unseen"));
test("whether is filled by an interjection or a polarity, read from features", () => assert.equal(metOf([{ place: "whether" }], [rec([{ upos: "INTJ" }], [])])[0].met, "filled"));
