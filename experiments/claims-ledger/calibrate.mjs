#!/usr/bin/env node
// calibrate.mjs: counts computed FROM ledger.jsonl. Re-run:  node calibrate.mjs          (prints the tables)
//                                                            node calibrate.mjs --write  (rewrites the block between the
//                                                            two markers in calibration.md; the prose is left alone)
// Every figure is a count of ledger rows. The reader_* fields were assigned by an agent reading; nothing here is a measurement
// of the research itself. No percentages are printed: "x of N" only.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const rows = fs.readFileSync(path.join(here, 'ledger.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const OUT = ['survived', 'falsified', 'inconclusive', 'not_run', 'unknown'];
// Kinds that are not a claim put to a trial: corrections, amendments, and framework statements. Kept out of the trial tables.
const NOT_A_TRIAL = new Set(['correction_recorded', 'prereg_amended']);
const trials = rows.filter((r) => !NOT_A_TRIAL.has(r.reader_claim_kind));

function table(title, list, keyOf, order) {
  const g = new Map();
  for (const r of list) { const k = keyOf(r); if (!g.has(k)) g.set(k, []); g.get(k).push(r); }
  const keys = order ? order.filter((k) => g.has(k)).concat([...g.keys()].filter((k) => !order.includes(k)).sort()) : [...g.keys()].sort((a, b) => g.get(b).length - g.get(a).length || String(a).localeCompare(String(b)));
  const L = [`### ${title}`, '', `| | claims | ${OUT.join(' | ')} |`, `|---|---|${OUT.map(() => '---').join('|')}|`];
  for (const k of keys) { const v = g.get(k); L.push(`| ${k} | ${v.length} | ${OUT.map((o) => v.filter((r) => r.reader_outcome === o).length).join(' | ')} |`); }
  L.push(`| all | ${list.length} | ${OUT.map((o) => list.filter((r) => r.reader_outcome === o).length).join(' | ')} |`, '');
  return L.join('\n');
}
const n = (f) => rows.filter(f).length;
const of = (list, f) => `${list.filter(f).length} of ${list.length}`;
const byId = new Map(rows.map((r) => [r.id, r]));

const falsifierGroup = (r) => (r.falsifier == null ? 'no falsifier stated' : r.falsifier_stated_before_run === true ? 'falsifier stated before the run' : r.falsifier_stated_before_run === false ? 'falsifier stated only with or after the result' : 'falsifier stated, timing unknown');
const preregGroup = (r) => (r.claim_stated_before_run === true ? 'claim stated before the run' : r.claim_stated_before_run === false ? 'claim stated with or after the result' : 'unknown');
const HELD = new Set(['held-out', 'fresh', 'fresh+reused']);
const splitFamily = (r) => { const s = r.reader_split_class;
  if (HELD.has(s)) return 'held-out or fresh (incl. fresh+reused)';
  if (s === 'dev') return 'dev only';
  if (s === 'reused' || s === 'dev+reused') return 'reused or sighted (incl. dev+reused)';
  if (s === 'held-out+dev' || s === 'fresh+dev') return 'held-out or fresh, with dev';
  if (s === 'exploratory') return 'exploratory';
  if (s === 'test-suite') return 'unit tests and mutants';
  return 'other or none'; };

const judged = (l) => l.filter((r) => r.reader_outcome === 'survived' || r.reader_outcome === 'falsified');
const kindRows = (k) => trials.filter((r) => r.reader_claim_kind === k);
const scoreKinds = new Set(['dev_gain_transfers', 'scores_higher', 'beats_stated_figure', 'generalises']);
const heldTrials = trials.filter((r) => HELD.has(r.reader_split_class));
const revised = rows.filter((r) => r.revised_by);
const facts = [
  ['rows in the ledger', `${rows.length}`],
  ['rows by repo', [...new Set(rows.map((r) => r.repo))].map((x) => `${x} ${n((r) => r.repo === x)}`).join(', ')],
  ['rows that are a claim put to a trial (all kinds but correction_recorded, prereg_amended)', `${trials.length} of ${rows.length}`],
  ['dev_gain_transfers: survived', of(kindRows('dev_gain_transfers'), (r) => r.reader_outcome === 'survived')],
  ['dev_gain_transfers: falsified', of(kindRows('dev_gain_transfers'), (r) => r.reader_outcome === 'falsified')],
  ['dev_gain_transfers: inconclusive', of(kindRows('dev_gain_transfers'), (r) => r.reader_outcome === 'inconclusive')],
  ['"this will score higher" family (dev_gain_transfers, scores_higher, beats_stated_figure, generalises): survived, among those judged survived or falsified', of(judged(trials.filter((r) => scoreKinds.has(r.reader_claim_kind))), (r) => r.reader_outcome === 'survived')],
  ['mechanism: survived, among those judged survived or falsified', of(judged(kindRows('mechanism')), (r) => r.reader_outcome === 'survived')],
  ['mechanism: neither survived nor falsified (inconclusive, not run, unknown)', of(kindRows('mechanism'), (r) => !['survived', 'falsified'].includes(r.reader_outcome))],
  ['control_must_do_worse: survived, among those judged', of(judged(kindRows('control_must_do_worse')), (r) => r.reader_outcome === 'survived')],
  ['identity_reuse: survived, among those judged', of(judged(kindRows('identity_reuse')), (r) => r.reader_outcome === 'survived')],
  ['cost: survived, among those judged', of(judged(kindRows('cost')), (r) => r.reader_outcome === 'survived')],
  ['no_harm and no_loss_equivalence: survived, among those judged', of(judged(trials.filter((r) => ['no_harm', 'no_loss_equivalence'].includes(r.reader_claim_kind))), (r) => r.reader_outcome === 'survived')],
  ['invariant on unit tests and mutants: survived', of(trials.filter((r) => r.reader_claim_kind === 'invariant' && r.reader_split_class === 'test-suite'), (r) => r.reader_outcome === 'survived')],
  ['invariant on data (any other split): survived', of(trials.filter((r) => r.reader_claim_kind === 'invariant' && r.reader_split_class !== 'test-suite'), (r) => r.reader_outcome === 'survived')],
  ['held-out or fresh trials: survived / falsified / other', `${heldTrials.filter((r) => r.reader_outcome === 'survived').length} / ${heldTrials.filter((r) => r.reader_outcome === 'falsified').length} / ${heldTrials.filter((r) => !['survived', 'falsified'].includes(r.reader_outcome)).length} of ${heldTrials.length}`],
  ['khora rows with a falsifier stated before the run: survived / falsified / other', (() => { const l = trials.filter((r) => r.repo === 'khora' && r.falsifier && r.falsifier_stated_before_run === true); return `${l.filter((r) => r.reader_outcome === 'survived').length} / ${l.filter((r) => r.reader_outcome === 'falsified').length} / ${l.filter((r) => !['survived', 'falsified'].includes(r.reader_outcome)).length} of ${l.length}`; })()],
  ['claims stated before the run whose verdict the record does not give (unknown) or that were never run (not_run)', of(trials.filter((r) => r.claim_stated_before_run === true), (r) => r.reader_outcome === 'unknown' || r.reader_outcome === 'not_run')],
  ['rows with a revised_by pointer', `${revised.length} of ${rows.length}`],
  ['...of which the revised row had survived (a positive later corrected, narrowed or reversed)', of(revised, (r) => r.reader_outcome === 'survived')],
  ['...of which the revised row was falsified', of(revised, (r) => r.reader_outcome === 'falsified')],
  ['negatives (negative_recorded, or any falsified row) with a revised_by pointer to a later row that survived', of(rows.filter((r) => r.reader_outcome === 'falsified'), (r) => r.revised_by && byId.get(r.revised_by)?.reader_outcome === 'survived')],
  ['rows that log a deviation', `${n((r) => r.deviations)} of ${rows.length}`],
  ['correction_recorded rows', `${n((r) => r.reader_claim_kind === 'correction_recorded')} of ${rows.length}`],
  ['prereg_amended rows (a preregistration changed before its held-out run)', `${n((r) => r.reader_claim_kind === 'prereg_amended')} of ${rows.length}`],
  ['negative_recorded rows', `${n((r) => r.reader_claim_kind === 'negative_recorded')} of ${rows.length}`],
  ['survived rows that carry a reader_note (a caveat the reader thought the verdict needs)', of(trials.filter((r) => r.reader_outcome === 'survived'), (r) => r.reader_note)],
];

const block = [
  `Computed by \`node calibrate.mjs\` from \`ledger.jsonl\` (${rows.length} rows). Outcome and kind are the reading agent's labels (reader_outcome, reader_claim_kind), not measurements.`,
  '',
  table('By kind of claim (reader_claim_kind), all rows', rows, (r) => r.reader_claim_kind),
  table('By when the falsifier was stated (claims put to a trial)', trials, falsifierGroup, ['falsifier stated before the run', 'falsifier stated only with or after the result', 'falsifier stated, timing unknown', 'no falsifier stated']),
  table('By whether the claim itself was stated before the run (claims put to a trial)', trials, preregGroup, ['claim stated before the run', 'claim stated with or after the result', 'unknown']),
  table('By split family (claims put to a trial)', trials, splitFamily, ['held-out or fresh (incl. fresh+reused)', 'held-out or fresh, with dev', 'reused or sighted (incl. dev+reused)', 'dev only', 'exploratory', 'unit tests and mutants', 'other or none']),
  table('By split class as labelled (reader_split_class), claims put to a trial', trials, (r) => r.reader_split_class),
  table('By repo, all rows', rows, (r) => r.repo),
  '### Counts behind the findings', '', '| count | value |', '|---|---|', ...facts.map(([a, b]) => `| ${a} | ${b} |`), '',
].join('\n');

if (process.argv.includes('--write')) {
  const f = path.join(here, 'calibration.md'); const A = '<!-- tables:start -->', B = '<!-- tables:end -->';
  let t = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : `# Calibration\n\n${A}\n${B}\n`;
  const a = t.indexOf(A), b = t.indexOf(B);
  if (a < 0 || b < 0) { console.error('markers not found in calibration.md'); process.exit(1); }
  fs.writeFileSync(f, t.slice(0, a + A.length) + '\n' + block + '\n' + t.slice(b));
  console.log('calibration.md tables rewritten');
} else console.log(block);
