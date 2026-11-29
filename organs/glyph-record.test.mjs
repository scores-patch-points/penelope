// organs/glyph-record.test.mjs — record everything as glyphs and nothing else.
import test from "node:test";
import assert from "node:assert/strict";
import {
  cellGlyph, cellStringToGlyph, glyphToCellString, parseCell,
  encodeRecord, decodeRecord, verdictGlyph, judgementGlyphs, glyphsToJudgement,
  CELLS_27, OPERATOR_GLYPHS, GRAIN_DECALS, SUPERPOSITION,
} from "./glyph-record.mjs";
import { declareQuestioner, judgeLearner } from "./learner-ladder.mjs";

test("the vocabulary is the canonical EO notation: 9 operator glyphs, 3 grain decals, 27 cells", () => {
  assert.deepEqual(OPERATOR_GLYPHS, { NUL: "∅", SIG: "○", INS: "●", SEG: "｜", CON: "⋈", SYN: "△", DEF: "⊢", EVA: "⊨", REC: "◉" });
  assert.deepEqual(GRAIN_DECALS, { Ground: "−", Figure: "+", Pattern: "*" });
  assert.equal(CELLS_27.length, 27);
  assert.equal(SUPERPOSITION, "∥");
});

test("a cell is one operator glyph and one grain decal, and only that", () => {
  assert.equal(cellGlyph("NUL", "Ground"), "∅−");
  assert.equal(cellGlyph("SIG", "Figure"), "○+");
  assert.equal(cellGlyph("EVA", "Pattern"), "⊨*");
  assert.equal(cellStringToGlyph("DEF·Figure"), "⊢+");
  assert.equal(glyphToCellString("⊢+"), "DEF·Figure");
});

test("legacy REC glyphs read back to REC", () => {
  assert.deepEqual(parseCell("⊛*"), { ops: ["REC"], grain: "Pattern" });
  assert.deepEqual(parseCell("↬+"), { ops: ["REC"], grain: "Figure" });
});

test("a record is a run of cells and nothing else; it round-trips", () => {
  const glyphs = encodeRecord([{ op: "DEF", grain: "Figure" }, { op: "EVA", grain: "Figure" }, { op: "REC", grain: "Pattern" }]);
  assert.equal(glyphs, "⊢+⊨+◉*");
  assert.deepEqual(decodeRecord(glyphs).map((c) => `${c.ops[0]}·${c.grain}`), ["DEF·Figure", "EVA·Figure", "REC·Pattern"]);
});

test("superposition: two operators at one grain stack with ∥, and never across grains", () => {
  assert.equal(parseCell("∅−∥○−").ops.join("∥"), "NUL∥SIG");
  assert.equal(parseCell("∅−∥○−").grain, "Ground");
  assert.throws(() => parseCell("∅−∥○+"), /superposition_across_grains/);
});

test("a verdict at a grain is a cell: NUL=∅, SIG=○, gap=∅∥○ (both stand, neither decided)", () => {
  assert.equal(verdictGlyph("NUL", "Ground"), "∅−");
  assert.equal(verdictGlyph("SIG", "Figure"), "○+");
  assert.equal(verdictGlyph("gap", "Pattern"), "∅*∥○*");
});

test("the learner-ladder judgement records as glyphs and nothing else", () => {
  const eq = (x, y) => x === y;
  const q = declareQuestioner({ by: "m", why: "w", frame: "f", tolerance: 0, grains: {
    Ground: { probe: (f) => f.who, same: eq, power: 1 },
    Figure: { probe: (f) => f.register, same: eq, power: 1 },
    Pattern: { probe: (f) => f.role, same: eq, power: 1 },
  } });
  const hist = { who: "napoleon", register: "record", role: "emperor" };
  const wp = { who: "napoleon", register: "fiction", role: "emperor" };
  const j = judgeLearner({ questioner: q, a: hist, b: wp });
  // Ground NUL, Figure SIG, Pattern NUL -> ∅− ○+ ∅*
  assert.equal(j.glyphs, "∅−○+∅*");
  assert.deepEqual(glyphsToJudgement(j.glyphs), { Ground: "NUL", Figure: "SIG", Pattern: "NUL" });
});

test("a gap records as the superposition and reads back as gap", () => {
  const q = declareQuestioner({ by: "m", why: "w", frame: "f", tolerance: 0, grains: {
    Ground: { probe: (f) => f.who, same: () => null, power: 1 }, // silent -> gap
    Figure: { probe: (f) => f.register, same: (x, y) => x === y, power: 1 },
    Pattern: { probe: (f) => f.role, same: (x, y) => x === y, power: 1 },
  } });
  const j = judgeLearner({ questioner: q, a: { who: "a", register: "r", role: "e" }, b: { who: "b", register: "r", role: "e" } });
  assert.equal(j.glyphs, "∅−∥○−∅+∅*"); // Ground gap, Figure NUL, Pattern NUL
  assert.deepEqual(glyphsToJudgement(j.glyphs), { Ground: "gap", Figure: "NUL", Pattern: "NUL" });
});

test("anything with a cell can be recorded as glyphs: a mark's DEF·Figure becomes ⊢+", () => {
  for (const cell of ["DEF·Figure", "EVA·Pattern", "REC·Ground", "SYN·Pattern", "NUL·Ground"]) {
    const g = cellStringToGlyph(cell);
    assert.equal(glyphToCellString(g), cell, `round-trip ${cell}`);
  }
});
