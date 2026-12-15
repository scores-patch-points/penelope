// for-whom.mjs: a kind is a kind FOR someone. terrain-induction.mjs takes whatever witnessed evidence it is handed and has no for-whom of
// its own (found 2026-12-15 reading it): the for-whom is only which evidence was chosen. This is the door that makes it explicit. There is
// no induction without a declared for-whom, the for-whom names the features its errand depends on and only those are handed in, and every
// kind that comes out carries the for-whom it was induced for. A row with no position is refused: the induction would silently drop it.
import { terrainEvidence, createTerrainInductionIndex, terrainInductionCandidates, terrainInductionDiagnostics } from "./terrain-induction.mjs";

const gap = (what) => new TypeError(`typed gap: ${what}`);

/**
 * @param {{ who: string, errand: string, relevant: string[] }} forWhom  who is trying to do what, and which features that errand depends on
 * @param {Array<{ entity: string, at: number, witness?: string, features: Record<string, string|number|boolean> }>} rows  one per instance
 * @param {object} [options]  terrain-induction's own options (none are tuned here)
 * @returns {{ forWhom, kinds: Array<{ id, members: string[], signatures: string[], cohesion, threshold, standing, admissible }>, diagnostics, handedIn: number }}
 */
export function induceFor(forWhom, rows, options = {}) {
  if (!forWhom?.who || !forWhom?.errand || !Array.isArray(forWhom.relevant) || !forWhom.relevant.length) throw gap("a kind is for someone: forWhom needs { who, errand, relevant: [the feature keys this errand depends on] }");
  const relevant = new Set(forWhom.relevant), entries = [];
  for (const row of rows) {
    if (!row?.entity || !Number.isFinite(row.at)) throw gap(`row ${row?.entity ?? "?"} has no entity or no position (at); the induction would silently drop it`);
    for (const [key, value] of Object.entries(row.features ?? {})) if (relevant.has(key)) entries.push(terrainEvidence({ id: `${row.entity}:${key}`, entityRef: row.entity, featureKey: key, featureValue: value, witness: row.witness ?? null, sequencePosition: row.at }));
  }
  const index = createTerrainInductionIndex(entries, options);
  const stamp = Object.freeze({ who: forWhom.who, errand: forWhom.errand, relevant: Object.freeze([...forWhom.relevant]) });
  const kinds = terrainInductionCandidates(index).map((c) => Object.freeze({ id: c.kindKey, forWhom: stamp, members: Object.freeze([...c.memberRefs]), signatures: Object.freeze([...c.structuralSignatures]), cohesion: c.cohesionNull?.observed ?? null, threshold: c.cohesionNull?.threshold ?? null, standing: c.standing, admissible: c.admissible }));
  return Object.freeze({ forWhom: stamp, kinds: Object.freeze(kinds), diagnostics: terrainInductionDiagnostics(index).populationKinds, handedIn: entries.length });
}
