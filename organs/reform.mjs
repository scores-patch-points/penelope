// penelope/organs/reform.mjs — WILL IT FORM AGAIN? Pure (no log, no clock, no file). A RANKING, not a chance.
// For each tissue formed on some reading: in how many of `halves` seeded half-readings (half of the texts, dealt by seed) does it form again and get recognised
// (organs/recognise.mjs: each the other's best match by where they fire, beyond a dealt line; here on the strands of its own reading). That share is known at the
// time the tissue forms: it needs no second reading.
// WHAT WAS MEASURED (held out, 2026-12-25, seed 20261225-stack3: tissues of clause features, two readings of 240 texts sharing no work, matched on a third set opened once): ranking tissues by
// this share said which would be recognised in the other reading with an area under the curve of 0.762 (95% interval 0.723 to 0.800); the count of texts a tissue
// rests on gave 0.717 and the count of strands 0.714. Difference from the count of texts +0.045 (0.013 to 0.077); the same rule dealt among tissues gave at most 0.541.
// Fitted on one earlier pair (0.785 against 0.726) and confirmed on a second (0.790 against 0.760) before the test.
// WHAT WAS NOT: it is not calibrated (the share is not the chance); it goes with support (rank correlation 0.78), so most of what it says the counts say too;
// tissues of who-fills-which-role were too few to test. It costs `halves` forming passes. Nothing on main calls it and nothing on main forms tissues yet.
// TYPED, declared (nexus rule 13): 10 half-readings; 5 deals for each recognition line; a reading of fewer than 4 texts gets share 0 throughout.
import { pass, dealer } from "./form.mjs";
import { recognise } from "./recognise.mjs";

const gap = (what) => new TypeError(`typed gap: ${what}`);
const shuffled = (arr, seedStr) => { const r = dealer(seedStr), a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** where a tissue fires among strands indexed by feature: every cut carried, by any of the cut's names */
export function firesAt(inv, tissue) { let cur = null; for (const c of tissue.cuts) { const s = new Set(); for (const n of c.names) for (const u of inv.get(n) ?? []) s.add(u); cur = cur ? cur.filter((u) => s.has(u)) : [...s]; if (!cur.length) break; } return cur.sort((x, y) => x - y); }
export const indexOf = (strands) => { const inv = new Map(); strands.forEach((s, u) => { for (const f of s.features) { let l = inv.get(f); if (!l) inv.set(f, (l = [])); l.push(u); } }); return inv; };
/**
 * reform(strands, tissues, { seed, textOf, slotOf, halves, deals, label }) -> [{ id, share, strands, texts }], in the order of `tissues`
 *   strands: [{ id, features: [string] }], the reading the tissues formed on      textOf: [strand number -> the number of its text]
 *   tissues: [{ id, cuts: [{ names: [feature] }] }]                                slotOf: as handed to the forming pass (organs/form.mjs)
 *   share: of the half-readings, the part in which the tissue is recognised.  strands, texts: how many strands it fires on, in how many texts (the plain counts)
 */
export function reform(strands, tissues, { seed, textOf, slotOf = null, halves = 10, deals = 5, label = "" } = {}) { if (!seed) throw gap("the half-readings are dealt: a seed is needed"); if (!textOf || textOf.length !== strands.length) throw gap("which text each strand is of is needed");
  const inv = indexOf(strands), N = strands.length, at = tissues.map((t) => firesAt(inv, t)), NTx = 1 + textOf.reduce((m, t) => Math.max(m, t), -1), got = new Float64Array(tissues.length), idx = new Map(tissues.map((t, i) => [t.id, i])), full = tissues.map((t, i) => ({ id: t.id, at: at[i] }));
  if (NTx >= 4) for (let hb = 0; hb < halves; hb++) { const keep = new Set(shuffled([...Array(NTx).keys()], `${seed}|half|${label}|${hb}`).slice(0, Math.floor(NTx / 2))), sub = strands.filter((_, u) => keep.has(textOf[u])), out = pass(sub, { seed, label: `half|${hb}`, slotOf });
    const half = out.tissues.map((t) => ({ id: t.id, at: firesAt(inv, { cuts: t.cuts.map((i) => ({ names: out.cuts[i].names })) }) })); for (const x of recognise(full, half, { N, textOf, seed, deals, label: `inner|${label}|${hb}` }).same) got[idx.get(x.a)]++; }
  return tissues.map((t, i) => ({ id: t.id, share: got[i] / halves, strands: at[i].length, texts: new Set(at[i].map((u) => textOf[u])).size })); }
/** ranked(rows) -> the same rows, the likeliest to form again first: by share, then by texts, then by strands; ties by id, so the order is the same each time */
export const ranked = (rows) => rows.slice().sort((a, b) => b.share - a.share || b.texts - a.texts || b.strands - a.strands || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
