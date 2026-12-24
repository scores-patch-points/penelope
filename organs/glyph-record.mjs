// organs/glyph-record.mjs — RECORD EVERYTHING AS GLYPHS AND NOTHING ELSE;
// READ IT BACK IN WHATEVER LANGUAGE.
//
// The record is the canonical EO notation: an OPERATOR GLYPH followed by a GRAIN
// DECAL, one cell per token, concatenated with no separators and no other
// characters. Provenance: EO Notation §10 + decal notation (khora's
// grounding-glyphs.mjs renders the same tables).
//
//   operators   ∅ ○ ●  ｜ ⋈ △  ⊢ ⊨ ◉      (NUL SIG INS  SEG CON SYN  DEF EVA REC)
//   grains      − + *                     (Ground Figure Pattern)
//   a cell      <op glyph><decal>         ∅−  ○+  ⊨*
//   legacy      ⊛ ↬  read as REC
//
// SUPERPOSITION IS RETIRED. There is no ∥, no SUP, no ALT. A cell is exactly one
// operator at exactly one grain. An UNDETERMINED grain is simply ABSENT from the
// record — the grain's decal names where every present cell sits, so a missing
// decal at a known grain IS the gap, and needs no retired operator to say so.
//
// The glyph is the RECORD. Three-letter codes, Greek, English are ALIASES — the
// same cell said in another tongue, carrying no new information. The glyph is the
// source of truth; the aliases are how anything reads it.
//
// PURE. No I/O, no model, no clock.

export const OPERATOR_GLYPHS = Object.freeze({ NUL: "∅", SIG: "○", INS: "●", SEG: "｜", CON: "⋈", SYN: "△", DEF: "⊢", EVA: "⊨", REC: "◉" });
export const GRAIN_DECALS = Object.freeze({ Ground: "−", Figure: "+", Pattern: "*" });
export const LEGACY_GLYPHS = Object.freeze({ "⊛": "REC", "↬": "REC" }); // retired marks that still read as REC

const GLYPH_TO_OP = Object.freeze({ ...Object.fromEntries(Object.entries(OPERATOR_GLYPHS).map(([o, g]) => [g, o])), ...LEGACY_GLYPHS });
const DECAL_TO_GRAIN = Object.freeze({ "−": "Ground", "-": "Ground", "+": "Figure", "*": "Pattern" });
const GRAIN_TO_DECAL = Object.freeze({ Ground: "−", Figure: "+", Pattern: "*" });

export const OPERATORS = Object.freeze(Object.keys(OPERATOR_GLYPHS));
export const GRAINS = Object.freeze(Object.keys(GRAIN_DECALS));
export const CELLS_27 = Object.freeze(OPERATORS.flatMap((op) => GRAINS.map((g) => `${op}·${g}`)));

const err = (reason, detail) => { const e = new Error(reason + (detail ? `: ${detail}` : "")); e.reason = reason; e.detail = detail ?? null; return e; };

/** cellGlyph(op, grain) -> "∅−"; throws on an unknown op/grain. */
export function cellGlyph(op, grain) {
  if (!OPERATOR_GLYPHS[op]) throw err("unknown_operator", op);
  if (!GRAIN_TO_DECAL[grain]) throw err("unknown_grain", grain);
  return OPERATOR_GLYPHS[op] + GRAIN_TO_DECAL[grain];
}
export const cellStringToGlyph = (cell) => { const [op, grain] = String(cell ?? "").split("·"); return cellGlyph(op, grain); };

/** parseCell("∅−") -> { op: "NUL", grain: "Ground" }. Exactly one operator, exactly one grain. */
export function parseCell(token) {
  const s = String(token ?? "");
  if (s.length !== 2) throw err("not_one_cell", s);
  const op = GLYPH_TO_OP[s[0]];
  if (!op) throw err("not_an_operator_glyph", s[0]);
  if (!DECAL_TO_GRAIN[s[1]]) throw err("not_a_grain_decal", s[1]);
  return { op, grain: DECAL_TO_GRAIN[s[1]] };
}
export const glyphToCellString = (g) => { const { op, grain } = parseCell(g); return `${op}·${grain}`; };

/** encodeRecord(cells) -> glyph-only string. cells: [{op,grain}] | ["DEF·Figure", ...] | {op,grain}. */
export function encodeRecord(cells = []) {
  const list = Array.isArray(cells) ? cells : [cells];
  let out = "";
  for (const c of list) {
    if (c && Array.isArray(c.ops) && c.ops.length > 1) throw err("superposition_retired", "a cell is one operator at one grain");
    const op = typeof c === "string" ? c.split("·")[0] : c.op;
    const grain = typeof c === "string" ? c.split("·")[1] : c.grain;
    out += cellGlyph(op, grain);
  }
  return out;
}

/** decodeRecord(glyphs) -> [{ op, grain }]. Round-trips encodeRecord; two glyphs per cell. */
export function decodeRecord(glyphs = "") {
  const s = String(glyphs);
  if (s.length % 2 !== 0) throw err("odd_glyph_count", `"${s}" is not whole cells (2 glyphs each)`);
  const cells = [];
  for (let i = 0; i < s.length; i += 2) cells.push(parseCell(s.slice(i, i + 2)));
  return cells;
}

// ── THE LADDER'S VERDICTS, AS GLYPHS ─────────────────────────────────────────
// NUL (no difference that makes a difference) = ∅; SIG (a difference that makes a
// difference) = ○; a gap (undecided: silent or powerless) is the ABSENT cell — the
// grain is simply not in the record, and its absence at a known grain IS the gap.
export function verdictGlyph(verdict, grain) {
  if (verdict === "NUL") return cellGlyph("NUL", grain);
  if (verdict === "SIG") return cellGlyph("SIG", grain);
  if (verdict === "gap") return ""; // absent: the gap is the hole
  throw err("unknown_verdict", String(verdict));
}
export function judgementGlyphs(j) { return (j?.rungs ?? []).map((r) => verdictGlyph(r.verdict, r.grain)).join(""); }
/** glyphsToJudgement(glyphs) -> { Ground, Figure, Pattern } each NUL|SIG|gap (a missing grain is a gap). */
export function glyphsToJudgement(glyphs) {
  const present = {};
  for (const c of decodeRecord(glyphs)) present[c.grain] = c.op;
  const out = {};
  for (const g of GRAINS) out[g] = present[g] ?? "gap";
  return out;
}

// ── ALIASES: ONE RECORD, READABLE IN ANY LANGUAGE ───────────────────────────
// (operator names/greek follow khora's grounding-glyphs.mjs canonical tables)
export const OPERATOR_ALIASES = Object.freeze({
  NUL: { glyph: "∅", code: "NUL", greek: "ν", english: "withdraw determination" },
  SIG: { glyph: "○", code: "SIG", greek: "σ", english: "register signal" },
  INS: { glyph: "●", code: "INS", greek: "α", english: "instantiate a particular" },
  SEG: { glyph: "｜", code: "SEG", greek: "κ", english: "partition" },
  CON: { glyph: "⋈", code: "CON", greek: "ε", english: "establish connection" },
  SYN: { glyph: "△", code: "SYN", greek: "η", english: "synthesize into whole" },
  DEF: { glyph: "⊢", code: "DEF", greek: "δ", english: "assert what holds" },
  EVA: { glyph: "⊨", code: "EVA", greek: "ψ", english: "render judgment" },
  REC: { glyph: "◉", code: "REC", greek: "Ω", english: "recursive revision" },
});
export const GRAIN_ALIASES = Object.freeze({
  Ground: { decal: "−", code: "Ground", english: "the reference" },
  Figure: { decal: "+", code: "Figure", english: "a particular" },
  Pattern: { decal: "*", code: "Pattern", english: "a recurring regularity" },
});
export const LANGUAGES = Object.freeze(["glyph", "code", "greek", "english"]);
const GAP = Object.freeze({ code: "—", greek: "—", english: "undecided" });

/** renderCellGlyph("∅−", lang) -> the cell said in that language (single cell). */
export function renderCellGlyph(token, lang = "glyph") {
  if (lang === "glyph") return String(token);
  const { op, grain } = parseCell(token);
  if (lang === "code") return `${OPERATOR_ALIASES[op].code}·${grain}`;
  if (lang === "greek") return `${OPERATOR_ALIASES[op].greek}${GRAIN_ALIASES[grain].decal}`;
  if (lang === "english") return `${OPERATOR_ALIASES[op].english} at ${GRAIN_ALIASES[grain].english}`;
  throw err("unknown_language", String(lang));
}

/** renderRecord(glyphs, lang) -> the whole record in one language, gaps included (a known grain that is absent). */
export function renderRecord(glyphs = "", lang = "glyph") {
  if (lang === "glyph") return String(glyphs);
  const present = {};
  for (const c of decodeRecord(glyphs)) present[c.grain] = `${OPERATOR_GLYPHS[c.op]}${GRAIN_ALIASES[c.grain].decal}`;
  const parts = GRAINS.map((g) => (present[g] ? renderCellGlyph(present[g], lang) : (lang === "english" ? `${GAP.english} at ${GRAIN_ALIASES[g].english}` : GAP[lang])));
  return parts.join(lang === "english" ? "; " : " ");
}

/** parseRecord(str, lang) -> canonical glyphs (gaps read as the placeholder are absent). */
export function parseRecord(str = "", lang = "glyph") {
  if (lang === "glyph") return String(str);
  if (lang === "english") throw err("cannot_parse_language", "english is a display alias, not a record");
  if (lang !== "code" && lang !== "greek") throw err("unknown_language", String(lang));
  const toGlyph = Object.fromEntries(Object.values(OPERATOR_ALIASES).map((a) => [lang === "code" ? a.code : a.greek, a.glyph]));
  let out = "";
  for (const tok of String(str).trim().split(/\s+/).filter(Boolean)) {
    if (tok === GAP[lang]) continue; // an undecided grain is an absent cell
    if (lang === "code") { const m = /^([A-Z]{3})·(Ground|Figure|Pattern)$/.exec(tok); if (!m) throw err("bad_code_cell", tok); out += toGlyph[m[1]] + GRAIN_ALIASES[m[2]].decal; }
    else { const m = /^(.)([−+\-*])$/u.exec(tok); if (!m) throw err("bad_greek_cell", tok); out += toGlyph[m[1]] + m[2]; }
  }
  return out;
}

/** describeRecord(glyphs) -> the record in every language, plus the decoded cells. */
export function describeRecord(glyphs = "") {
  const out = { glyph: String(glyphs), cells: decodeRecord(glyphs) };
  for (const lang of LANGUAGES) if (lang !== "glyph") out[lang] = renderRecord(glyphs, lang);
  return out;
}

// ── WIRING HELPERS: any mark / cell record becomes glyph + aliases ───────────
/** normalizeCell("DEF·Figure" | "⊢+") -> { cell: "DEF·Figure", glyph: "⊢+" }. Accepts either form. */
export function normalizeCell(cell) {
  const s = String(cell ?? "");
  if (/^[A-Z]{3}·(Ground|Figure|Pattern)$/.test(s)) return { cell: s, glyph: cellStringToGlyph(s) };
  if (s.length === 2) { const { op, grain } = parseCell(s); return { cell: `${op}·${grain}`, glyph: s }; }
  throw err("not_a_cell", s);
}
/** describeCell("⊢+") -> the one cell in every language. */
export function describeCell(glyph) {
  const out = { glyph: String(glyph) };
  for (const lang of LANGUAGES) if (lang !== "glyph") out[lang] = renderCellGlyph(glyph, lang);
  return out;
}
/** glyphizeMark(mark) -> { ...mark, cell, glyph, symbols }; the mark records its cell as a glyph and aliases. */
export function glyphizeMark(mark) {
  if (!mark || typeof mark !== "object") throw err("not_a_mark");
  const { cell, glyph } = normalizeCell(mark.cell);
  return { ...mark, cell, glyph, symbols: describeCell(glyph) };
}
