import test from "node:test";
import assert from "node:assert/strict";
import { floorsOf, partyOf, accessOf } from "./floors.mjs";

const m = (entry, order, row, person = "3", gov = null) => ({ entry, order, row, person, gov });

test("a frame lasts until another opens, and a reply changes the sides", () => {
  const anna = m("anna", 0, 1), ben = m("ben", 0, 3), he = m("he", 2, 1);
  const first = { n: 0, order: 0, row: 2, verb: "say", kartr: anna, to: ben, parent: null }, reply = { n: 1, order: 2, row: 2, verb: "say", kartr: he, to: null, parent: null };
  const { of } = floorsOf({ mentions: [anna, ben, m("i", 0, 5, "1", first), m("you", 1, 1, "2"), he, m("i2", 2, 4, "1", reply)], frames: [first, reply], opens: () => true });
  assert.equal(of.get("i").speaker.entry, "anna");
  assert.equal(of.get("you").listener.entry, "ben", "the frame is still open in the next sentence");
  assert.equal(of.get("i2").speaker.entry, "he");
  assert.equal(of.get("i2").listener.entry, "anna", "with no recipient named, the reply goes to the one who spoke");
  assert.equal(of.get("anna"), null, "the speaker of the opening stands outside it");
  assert.equal(of.get("he").speaker.entry, "anna", "and the replier is read from within what came before");
});

test("a speaker quoting another is a frame inside a frame; a first-person framer is the one already speaking", () => {
  const anna = m("anna", 0, 1);
  const first = { n: 0, order: 0, row: 2, verb: "say", kartr: anna, to: null, parent: null };
  const cleo = m("cleo", 1, 1, "3", first), inner = { n: 1, order: 1, row: 2, verb: "say", kartr: cleo, to: null, parent: first };
  const mine = m("i", 1, 5, "1", inner), told = { n: 2, order: 2, row: 2, verb: "tell", kartr: m("ime", 2, 1, "1"), to: null, parent: null };
  const { of, floors } = floorsOf({ mentions: [anna, cleo, mine, told.kartr, m("i3", 2, 4, "1", told)], frames: [first, inner, told], opens: () => true });
  assert.equal(of.get("i").speaker.entry, "cleo");
  assert.equal(of.get("i").outer.speaker.entry, "anna");
  assert.equal(of.get("i").depth, 2);
  assert.equal(of.get("i3").speaker.entry, "cleo", "'I tell you' keeps the same speaker");
  assert.equal(floors.length, 3);
});

test("a predication that does not open leaves the floor alone", () => {
  const a = m("a", 0, 1), f = { n: 0, order: 0, row: 2, verb: "see", kartr: a, to: null, parent: null };
  assert.equal(floorsOf({ mentions: [a, m("x", 0, 4)], frames: [f], opens: () => false }).of.get("x"), null);
});

test("a party has only what reached it: said, heard, taken part; the rest is the reader's", () => {
  const anna = { entry: "anna", order: 0, predicateAt: 2 }, ben = { entry: "ben", order: 0, predicateAt: 2 }, F = { speaker: anna, listener: ben };
  const dog = { entry: "dog", order: 1, predicateAt: 3, floor: F }, key = { entry: "key", order: 5, predicateAt: 1, floor: null };
  assert.deepEqual(accessOf(partyOf([anna]), [dog]), { said: true, heard: false, took: false });
  assert.deepEqual(accessOf(partyOf([ben]), [dog]), { said: false, heard: true, took: false });
  assert.deepEqual(accessOf(partyOf([anna]), [ben]), { said: false, heard: false, took: true });
  assert.deepEqual(accessOf(partyOf([ben]), [key]), { said: false, heard: false, took: false });
});
