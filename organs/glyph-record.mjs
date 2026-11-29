// organs/glyph-record.mjs — RECORD EVERYTHING AS GLYPHS AND NOTHING ELSE.
//
// The record is not JSON, not English, not "DEF·Figure". It is the canonical EO
// notation: an OPERATOR GLYPH followed by a GRAIN DECAL, one cell per token,
// concatenated with no separators and no other characters. Provenance: EO
// Notation §10 (the nine operators) + decal notation, the same vocabulary
// khora's grounding-glyphs.mjs renders — so a glyph can never drift from its
// operator.
//
//   operators   ∅ ○ ●  ｜ ⋈ △  ⊢ ⊨ ◉      (NUL SIG INS  SEG CON SYN  DEF EVA REC)
//   grains      − + *                     (Ground Figure Pattern)
//   a cell      <op glyph><decal>         e.g. ∅−  ○+  ⊨*
//   superposition <cell>∥<cell>           e.g. ∅−∥○−  (both standpoints at that grain)
//   legacy      ⊛ ↬  read as REC
//
// A RECORD is a run of cells, in order, and nothing else. Values are not glyphs;
// they ride as the notation's identifiers, which is a separate, disclosed channel
// — the glyph record carries the STRUCTURE of the record (its op/grain cells),
// which is what the cube names, and that is identical in every language.
//
// PURE. No I/O, no model, no clock.

export const OPERATOR_GLYPHS = Object.freeze({ NUL: "∅", SIG: "○", INS: "●", SEG: "｜", CON: "⋈", SYN: "△", DEF: "⊢", EVA: "⊨", REC: "◉" });
export const GRAIN_DECALS = Object.freeze({ Ground: "−", Figure: "+", Pattern: "*" });
export const SUPERPOSITION = "∥";
export const LEGACY_GLYPHS = Object.freeze({ "⊛": "REC", "↬": "REC" });

const OP_TO_GLYPH = OPERATOR_GLYPHS;
const GLYPH_TO_OP = Object.freeze({ ...Object.fromEntries(Object.entries(OPERATOR_GLYPHS).map(([o, g]) => [g, o])), ...LEGACY_GLYPHS });
const DECAL_TO_GRAIN = Object.freeze({ "−": "Ground", "-": "Ground", "+": "Figure", "*": "Pattern" });
const GRAIN_TO_DECAL = Object.freeze({ Ground: "−", Figure: "+", Pattern: "*" });

export const OPERATORS = Object.freeze(Object.keys(OPERATOR_GLYPHS));
export const GRAINS = Object.freeze(Object.keys(GRAIN_DECALS));
export const CELLS_27 = Object.freeze(OPERATORS.flatMap((op) => GRAINS.map((g) => `${op}·${g}`)));

const err = (reason, detail) => { const e = new Error(reason + (detail ? `: ${detail}` : "")); e.reason = reason; e.detail = detail ?? null; return e; };

/** cellGlyph(op, grain) -> "∅−" | throws on an unknown op/grain. */
export function cellGlyph(op, grain) {
  if (!OP_TO_GLYPH[op]) throw err("unknown_operator", op);
  if (!GRAIN_TO_DECAL[grain]) throw err("unknown_grain", grain);
  return OP_TO_GLYPH[op] + GRAIN_TO_DECAL[grain];
}

/** glyphCell(op, grain) — alias kept for read-back symmetry. */
export const glyphCell = cellGlyph;

/** cellStringToGlyph("DEF·Figure") -> "⊢+"; the bridge from the dot-form marks to glyphs. */
export function cellStringToGlyph(cell) {
  const [op, grain] = String(cell ?? "").split("·");
  return cellGlyph(op, grain);
}

/** glyphToCellString("⊢+") -> "DEF·Figure"; refuses a superposition (it is more than one cell). */
export function glyphToCellString(g) {
  const c = parseCell(g);
  if (c.ops.length !== 1) throw err("superposition_is_not_a_cell", g);
  return `${c.ops[0]}·${c.grain}`;
}

/** parseCell("∅−∥○−") -> { ops: ["NUL","SIG"], grain: "Ground" }. A single cell is ops.length 1. */
export function parseCell(token) {
  const s = String(token ?? "");
  if (s.length < 2) throw err("too_short", s);
  const op1 = GLYPH_TO_OP[s[0]], decal = s[1];
  if (!op1) throw err("not_an_operator_glyph", s[0]);
  if (!DECAL_TO_GRAIN[decal]) throw err("not_a_grain_decal", decal);
  let i = 2;
  const ops = [op1];
  while (i < s.length) {
    if (s[i] !== SUPERPOSITION) throw err("trailing_characters", s.slice(i));
    i += 1;
    const op = GLYPH_TO_OP[s[i]];
    const d = s[i + 1];
    if (!op) throw err("not_an_operator_glyph", s[i] ?? "");
    if (d !== decal) throw err("superposition_across_grains", `${decal} vs ${d}`);
    ops.push(op);
    i += 2;
  }
  return { ops, grain: DECAL_TO_GRAIN[decal] };
}

/**
 * encodeRecord(cells) -> a glyph-only string.
 *   cells: [{ op, grain }] or ["DEF·Figure", ...] or a single [{op,grain}].
 * Operators of the same grain that stack become a superposition (`∥`).
 */
export function encodeRecord(cells = []) {
  const list = Array.isArray(cells) ? cells : [cells];
  let out = "";
  for (const c of list) {
    if (typeof c === "string") { out += cellGlyph(c.split("·")[0], c.split("·")[1]); continue; }
    const grain = c.grain;
    const ops = c.ops ?? [c.op]; // a superposition is ops.length > 1 at one grain
    out += cellGlyph(ops[0], grain);
    for (let k = 1; k < ops.length; k++) out += SUPERPOSITION + cellGlyph(ops[k], grain).slice(0, 1);
  }
  return out;
}

/** decodeRecord(glyphs) -> [{ ops: [..], grain }]. Round-trips encodeRecord. */
export function decodeRecord(glyphs = "") {
  const s = String(glyphs);
  const cells = [];
  let i = 0;
  while (i < s.length) {
    const op1 = GLYPH_TO_OP[s[i]], decal = s[i + 1];
    if (!op1) throw err("not_an_operator_glyph", s[i] ?? "");
    if (!DECAL_TO_GRAIN[decal]) throw err("not_a_grain_decal", decal ?? "");
    i += 2;
    const ops = [op1];
    while (s[i] === SUPERPOSITION) { i += 1; const op = GLYPH_TO_OP[s[i]]; const d = s[i + 1]; if (!op) throw err("not_an_operator_glyph", s[i] ?? ""); if (d !== decal) throw err("superposition_across_grains", `${decal} vs ${d}`); ops.push(op); i += 2; }
    cells.push({ ops, grain: DECAL_TO_GRAIN[decal] });
  }
  return cells;
}

// ── THE LADDER'S VERDICTS, AS GLYPHS ─────────────────────────────────────────
// A verdict at a grain is a cell: NUL (no difference that makes a difference) is
// ∅, SIG (a difference that makes a difference) is ○; a gap (undecided: silent or
// powerless) is the SUPERPOSITION ∅∥○ at that grain — both standpoints stand, the
// record says so and decides neither.
export function verdictGlyph(verdict, grain) {
  if (verdict === "NUL") return cellGlyph("NUL", grain);
  if (verdict === "SIG") return cellGlyph("SIG", grain);
  if (verdict === "gap") return cellGlyph("NUL", grain) + SUPERPOSITION + cellGlyph("SIG", grain);
  throw err("unknown_verdict", String(verdict));
}

/** judgementGlyphs(judgement) -> the three-grain record as glyphs (Ground Figure Pattern, in order). */
export function judgementGlyphs(j) {
  return (j?.rungs ?? []).map((r) => verdictGlyph(r.verdict, r.grain)).join("");
}

/** glyphsToJudgement(glyphs) -> { <grain>: "NUL" | "SIG" | "gap" } — read a record back to verdicts. */
export function glyphsToJudgement(glyphs) {
  const out = {};
  for (const c of decodeRecord(glyphs)) {
    if (c.ops.length === 1) out[c.grain] = c.ops[0] === "NUL" ? "NUL" : c.ops[0] === "SIG" ? "SIG" : c.ops[0];
    else if (c.ops.includes("NUL") && c.ops.includes("SIG")) out[c.grain] = "gap";
    else out[c.grain] = c.ops.join("∥");
  }
  return out;
}
