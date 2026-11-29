// organs/glyph-record.test.mjs — record everything as glyphs and nothing else.
import test from "node:test";
import assert from "node:assert/strict";
import {
  cellGlyph, cellStringToGlyph, glyphToCellString, parseCell,
  encodeRecord, decodeRecord, verdictGlyph, judgementGlyphs, glyphsToJudgement,
  renderCellGlyph, renderRecord, parseRecord, describeRecord,
  CELLS_27, OPERATOR_GLYPHS, GRAIN_DECALS, LANGUAGES,
} from "./glyph-record.mjs";
import * as G from "./glyph-record.mjs";
import { declareQuestioner, judgeLearner } from "./learner-ladder.mjs";

test("the vocabulary is the canonical EO notation: 9 operator glyphs, 3 grain decals, 27 cells, no superposition", () => {
  assert.deepEqual(OPERATOR_GLYPHS, { NUL: "∅", SIG: "○", INS: "●", SEG: "｜", CON: "⋈", SYN: "△", DEF: "⊢", EVA: "⊨", REC: "◉" });
  assert.deepEqual(GRAIN_DECALS, { Ground: "−", Figure: "+", Pattern: "*" });
  assert.equal(CELLS_27.length, 27);
  assert.equal("SUPERPOSITION" in G, false, "superposition is retired: no ∥ export");
});

test("a cell is one operator glyph and one grain decal, and only that", () => {
  assert.equal(cellGlyph("NUL", "Ground"), "∅−");
  assert.equal(cellGlyph("SIG", "Figure"), "○+");
  assert.equal(cellStringToGlyph("DEF·Figure"), "⊢+");
  assert.equal(glyphToCellString("⊢+"), "DEF·Figure");
  assert.deepEqual(parseCell("∅−"), { op: "NUL", grain: "Ground" });
});

test("superposition is retired: a cell may not stack two operators, and ∥ is not a glyph", () => {
  assert.throws(() => encodeRecord([{ ops: ["NUL", "SIG"], grain: "Ground" }]), /superposition_retired/);
  assert.throws(() => parseCell("∅∥○"), /not_one_cell/);
});

test("legacy REC glyphs still read as REC", () => {
  assert.deepEqual(parseCell("⊛*"), { op: "REC", grain: "Pattern" });
  assert.deepEqual(parseCell("↬+"), { op: "REC", grain: "Figure" });
});

test("a record is a run of two-glyph cells and nothing else; it round-trips", () => {
  const glyphs = encodeRecord([{ op: "DEF", grain: "Figure" }, { op: "EVA", grain: "Figure" }, { op: "REC", grain: "Pattern" }]);
  assert.equal(glyphs, "⊢+⊨+◉*");
  assert.deepEqual(decodeRecord(glyphs).map((c) => `${c.op}·${c.grain}`), ["DEF·Figure", "EVA·Figure", "REC·Pattern"]);
});

test("a verdict at a grain is a cell; a gap is the ABSENT cell (the decal names the grain)", () => {
  assert.equal(verdictGlyph("NUL", "Ground"), "∅−");
  assert.equal(verdictGlyph("SIG", "Figure"), "○+");
  assert.equal(verdictGlyph("gap", "Pattern"), "", "no glyph: the gap is the hole");
});

test("the learner-ladder judgement records as glyphs and nothing else", () => {
  const eq = (x, y) => x === y;
  const q = declareQuestioner({ by: "m", why: "w", frame: "f", tolerance: 0, grains: {
    Ground: { probe: (f) => f.who, same: eq, power: 1 }, Figure: { probe: (f) => f.register, same: eq, power: 1 }, Pattern: { probe: (f) => f.role, same: eq, power: 1 } } });
  const j = judgeLearner({ questioner: q, a: { who: "napoleon", register: "record", role: "emperor" }, b: { who: "napoleon", register: "fiction", role: "emperor" } });
  assert.equal(j.glyphs, "∅−○+∅*"); // Ground NUL, Figure SIG, Pattern NUL
  assert.deepEqual(glyphsToJudgement(j.glyphs), { Ground: "NUL", Figure: "SIG", Pattern: "NUL" });
});

test("a gap is absent from the record and reads back as gap", () => {
  const q = declareQuestioner({ by: "m", why: "w", frame: "f", tolerance: 0, grains: {
    Ground: { probe: (f) => f.who, same: () => null, power: 1 }, Figure: { probe: (f) => f.register, same: (x, y) => x === y, power: 1 }, Pattern: { probe: (f) => f.role, same: (x, y) => x === y, power: 1 } } });
  const j = judgeLearner({ questioner: q, a: { who: "a", register: "r", role: "e" }, b: { who: "b", register: "r", role: "e" } });
  assert.equal(j.glyphs, "∅+∅*", "Ground is a gap: it is simply not in the record");
  assert.deepEqual(glyphsToJudgement(j.glyphs), { Ground: "gap", Figure: "NUL", Pattern: "NUL" });
});

test("the same record reads in every language (aliases), and code/greek parse back", () => {
  const g = "∅−○+∅*";
  assert.equal(renderRecord(g, "code"), "NUL·Ground SIG·Figure NUL·Pattern");
  assert.equal(renderRecord(g, "greek"), "ν− σ+ ν*");
  assert.match(renderRecord(g, "english"), /withdraw determination at the reference; register signal at a particular; withdraw determination at a recurring regularity/);
  assert.equal(parseRecord(renderRecord(g, "code"), "code"), g);
  assert.equal(parseRecord(renderRecord(g, "greek"), "greek"), g);
  assert.deepEqual(LANGUAGES, ["glyph", "code", "greek", "english"]);
});

test("a gap renders as undecided in the reading, and does not re-enter the record", () => {
  const g = "∅+∅*"; // Ground absent (gap)
  assert.match(renderRecord(g, "english"), /^undecided at the reference/);
  assert.equal(parseRecord(renderRecord(g, "code"), "code"), g, "the placeholder is not a cell");
});

test("anything with a cell records as glyphs: every 27-cell mark maps and round-trips", () => {
  const { CELLS_27: cells } = describeRecord("");
  for (const cell of CELLS_27) { const glyph = cellStringToGlyph(cell); assert.equal(glyphToCellString(glyph), cell); }
  assert.equal(describeRecord("⊢+").code, "— DEF·Figure —");
});
