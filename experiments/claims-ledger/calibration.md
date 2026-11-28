# Calibration: how the claims in the ledger fared

Read this with `README.md`. Every count below is a count of rows of `ledger.jsonl`. The outcome and the kind of each row
(`reader_outcome`, `reader_claim_kind`) were assigned by an agent reading the records on 2026-11-28; they are a reading,
not a measurement, and one reader made them with no second reader. The ledger covers part of the record (README, "What was
covered"), so these counts describe the rows taken, not the whole history. No percentages are given: "x of N" throughout.

Re-run: `node calibrate.mjs --write` rewrites the block between the two markers; the findings below it are prose and
must be re-checked by hand against "Counts behind the findings" when the ledger changes.

<!-- tables:start -->
Computed by `node calibrate.mjs` from `ledger.jsonl` (302 rows). Outcome and kind are the reading agent's labels (reader_outcome, reader_claim_kind), not measurements.

### By kind of claim (reader_claim_kind), all rows

| | claims | survived | falsified | inconclusive | not_run | unknown |
|---|---|---|---|---|---|---|
| control_must_do_worse | 45 | 28 | 7 | 5 | 1 | 4 |
| mechanism | 44 | 6 | 11 | 14 | 2 | 11 |
| measurement_reported | 42 | 3 | 1 | 31 | 3 | 4 |
| invariant | 37 | 32 | 1 | 3 | 0 | 1 |
| scores_higher | 28 | 10 | 12 | 2 | 3 | 1 |
| negative_recorded | 27 | 0 | 23 | 4 | 0 | 0 |
| framework_assertion | 13 | 0 | 0 | 3 | 8 | 2 |
| no_harm | 12 | 5 | 7 | 0 | 0 | 0 |
| cost | 8 | 7 | 1 | 0 | 0 | 0 |
| dev_gain_transfers | 8 | 5 | 2 | 1 | 0 | 0 |
| correction_recorded | 7 | 0 | 0 | 0 | 0 | 7 |
| identity_reuse | 7 | 5 | 1 | 1 | 0 | 0 |
| rule_ratified | 7 | 5 | 0 | 0 | 2 | 0 |
| generalises | 5 | 1 | 1 | 3 | 0 | 0 |
| prereg_amended | 4 | 0 | 0 | 0 | 0 | 4 |
| stated_expectation | 4 | 3 | 1 | 0 | 0 | 0 |
| no_loss_equivalence | 3 | 1 | 2 | 0 | 0 | 0 |
| beats_stated_figure | 1 | 1 | 0 | 0 | 0 | 0 |
| all | 302 | 112 | 70 | 67 | 19 | 34 |

### By when the falsifier was stated (claims put to a trial)

| | claims | survived | falsified | inconclusive | not_run | unknown |
|---|---|---|---|---|---|---|
| falsifier stated before the run | 65 | 41 | 18 | 3 | 1 | 2 |
| falsifier stated only with or after the result | 106 | 41 | 14 | 28 | 10 | 13 |
| no falsifier stated | 120 | 30 | 38 | 36 | 8 | 8 |
| all | 291 | 112 | 70 | 67 | 19 | 23 |

### By whether the claim itself was stated before the run (claims put to a trial)

| | claims | survived | falsified | inconclusive | not_run | unknown |
|---|---|---|---|---|---|---|
| claim stated before the run | 150 | 71 | 28 | 32 | 9 | 10 |
| claim stated with or after the result | 102 | 36 | 23 | 20 | 10 | 13 |
| unknown | 39 | 5 | 19 | 15 | 0 | 0 |
| all | 291 | 112 | 70 | 67 | 19 | 23 |

### By split family (claims put to a trial)

| | claims | survived | falsified | inconclusive | not_run | unknown |
|---|---|---|---|---|---|---|
| held-out or fresh (incl. fresh+reused) | 97 | 55 | 17 | 17 | 7 | 1 |
| held-out or fresh, with dev | 6 | 1 | 5 | 0 | 0 | 0 |
| reused or sighted (incl. dev+reused) | 46 | 10 | 12 | 16 | 0 | 8 |
| dev only | 20 | 3 | 14 | 3 | 0 | 0 |
| exploratory | 30 | 4 | 10 | 16 | 0 | 0 |
| unit tests and mutants | 34 | 33 | 0 | 1 | 0 | 0 |
| other or none | 58 | 6 | 12 | 14 | 12 | 14 |
| all | 291 | 112 | 70 | 67 | 19 | 23 |

### By split class as labelled (reader_split_class), claims put to a trial

| | claims | survived | falsified | inconclusive | not_run | unknown |
|---|---|---|---|---|---|---|
| held-out | 54 | 29 | 7 | 11 | 7 | 0 |
| other | 34 | 5 | 12 | 14 | 2 | 1 |
| test-suite | 34 | 33 | 0 | 1 | 0 | 0 |
| reused | 31 | 3 | 8 | 12 | 0 | 8 |
| exploratory | 30 | 4 | 10 | 16 | 0 | 0 |
| none | 24 | 1 | 0 | 0 | 10 | 13 |
| fresh | 22 | 9 | 7 | 6 | 0 | 0 |
| fresh+reused | 21 | 17 | 3 | 0 | 0 | 1 |
| dev | 20 | 3 | 14 | 3 | 0 | 0 |
| dev+reused | 15 | 7 | 4 | 4 | 0 | 0 |
| fresh+dev | 4 | 1 | 3 | 0 | 0 | 0 |
| held-out+dev | 2 | 0 | 2 | 0 | 0 | 0 |
| all | 291 | 112 | 70 | 67 | 19 | 23 |

### By repo, all rows

| | claims | survived | falsified | inconclusive | not_run | unknown |
|---|---|---|---|---|---|---|
| khora | 149 | 61 | 34 | 27 | 9 | 18 |
| penelope | 144 | 46 | 32 | 40 | 10 | 16 |
| janus | 9 | 5 | 4 | 0 | 0 | 0 |
| all | 302 | 112 | 70 | 67 | 19 | 34 |

### Counts behind the findings

| count | value |
|---|---|
| rows in the ledger | 302 |
| rows by repo | khora 149, janus 9, penelope 144 |
| rows that are a claim put to a trial (all kinds but correction_recorded, prereg_amended) | 291 of 302 |
| dev_gain_transfers: survived | 5 of 8 |
| dev_gain_transfers: falsified | 2 of 8 |
| dev_gain_transfers: inconclusive | 1 of 8 |
| "this will score higher" family (dev_gain_transfers, scores_higher, beats_stated_figure, generalises): survived, among those judged survived or falsified | 17 of 32 |
| mechanism: survived, among those judged survived or falsified | 6 of 17 |
| mechanism: neither survived nor falsified (inconclusive, not run, unknown) | 27 of 44 |
| control_must_do_worse: survived, among those judged | 28 of 35 |
| identity_reuse: survived, among those judged | 5 of 6 |
| cost: survived, among those judged | 7 of 8 |
| no_harm and no_loss_equivalence: survived, among those judged | 6 of 15 |
| invariant on unit tests and mutants: survived | 28 of 29 |
| invariant on data (any other split): survived | 4 of 8 |
| held-out or fresh trials: survived / falsified / other | 55 / 17 / 25 of 97 |
| khora rows with a falsifier stated before the run: survived / falsified / other | 36 / 14 / 6 of 56 |
| claims stated before the run whose verdict the record does not give (unknown) or that were never run (not_run) | 19 of 150 |
| rows with a revised_by pointer | 18 of 302 |
| ...of which the revised row had survived (a positive later corrected, narrowed or reversed) | 8 of 18 |
| ...of which the revised row was falsified | 6 of 18 |
| negatives (negative_recorded, or any falsified row) with a revised_by pointer to a later row that survived | 1 of 70 |
| rows that log a deviation | 8 of 302 |
| correction_recorded rows | 7 of 302 |
| prereg_amended rows (a preregistration changed before its held-out run) | 4 of 302 |
| negative_recorded rows | 27 of 302 |
| survived rows that carry a reader_note (a caveat the reader thought the verdict needs) | 48 of 112 |

<!-- tables:end -->

## Findings (each is a count from the tables above)

1. **A gain seen on development data survived its unseen run in 5 of 8 claims; 2 of 8 were falsified and 1 of 8 was
   mixed.** Survived: `khora:R23:G1`, `khora:R30:R1`, `khora:R31:H2`, `khora:R34:H1`, `khora:R35:H1`. Falsified:
   `khora:R36:H1` (dev +1.15, unseen +0.32 and +0.18 with both intervals including 0) and `khora:R25:C1` (the interval's
   lower end touched zero). Mixed: `khora:R23:G2` (held on two of three sighted sets).
2. **A claim of the form "this will score higher" survived in 17 of the 32 that reached a yes or no; a mechanism claim
   (why it works, or what structure is there) survived in 6 of 17.** And 27 of 44 mechanism claims never reached a yes or
   no at all (inconclusive, not run, or no verdict in the record), against 10 of 42 for the score family.
3. **A control that had to do worse (shuffled, permuted, random or a simpler baseline) did do worse in 28 of the 35 that
   were judged.** The 7 where it did not are among the most informative rows: `khora:R33:H5b` (removing a step changed
   nothing), `BRIEF:5`, `BRIEF:7`, `BRIEF:26`, `BRIEF:27` (an informed impostor passed), `GL-GN-02`,
   `janus:CTXNOM-FRESH2:F2` (the target-swap control scored as well for five arms).
4. **"No harm" and "reproduces the old result" were the hardest kind: 6 of 15 survived.** Turning a new rung on changed
   something it was predicted not to touch in `khora:R31:H4`, `khora:R32:H1`, `khora:R32:H4`, `khora:R20:N2:W1`,
   `khora:R20:N4:N2`; one of these (`khora:R32:H4`) had been predicted "by construction".
5. **Identity and reuse claims (byte-identical output, a second run writes nothing, an empty log gives nothing) survived
   in 5 of 6 judged; cost claims in 7 of 8.** Two of the seven cost passes hold only because of how the falsifier was
   drawn (`khora:R35:H4`: slower and bigger, inside a declared allowance; `khora:R34:H5`: the falsifier covered the
   in-memory arm only). The one identity failure is `BRIEF:34` (0 of 850 referent ids stable across a fresh read).
6. **A falsifier written before the run led to a yes or no in 59 of 65 claims (41 survived, 18 falsified). Written only
   with or after the result: 55 of 106. No falsifier stated: 68 of 120**, and of those 68, 14 are negatives recorded
   after the fact (`negative_recorded`), where the "claim" is the finding itself.
7. **By split: of 97 claims run on held-out or fresh data, 55 survived and 17 were falsified. Of 20 claims with dev-only
   evidence, 3 survived and 14 were falsified.** The dev-only rows are mostly things tried and dropped before any
   unseen run, so this is a record of honest pruning, not a rate at which dev claims fail. Of 34 claims whose only trial
   is unit tests and mutants, 33 survived and none was falsified: as recorded, a test-suite trial has never said no, so
   it tells a judge little about whether a rule is right (several such entries say so: "the rules pin behaviour, not
   accuracy").
8. **A negative was later reversed once: 1 of 70 falsified rows points to a later row that survived** (`khora:R33:H6`,
   the trail was not cheaper than the read; `khora:R34:A2`, after the log was packed, it was). In the other direction, 8
   of the 18 rows that carry a `revised_by` pointer had survived and were later corrected, narrowed or undercut
   (`khora:R30:R2` by a post hoc simpler arm, `khora:R18:B1` by its failed sanity controls, `GL-UD-11` by an audit of its
   labels, `GL-GN-01` by a fresh-set negative, `khora:R34:H1` and `khora:R34:H2` by a data-cleanliness correction).
9. **Corrections and amendments: 7 of 302 rows are corrections to an earlier record, 4 of 302 are preregistrations
   amended before their held-out run, and 8 of 302 rows log a deviation.** In one case the amendment changed the test
   after a dev run showed the stamped one would fail (`khora:R31:ADD2`), disclosed as such.
10. **Of 150 claims stated before their run, 19 have no verdict in the record or were never run** (`khora:R28:N1` to
    `N6`: the round was abandoned; the round 20 notes' ledger and giver arms; `khora:R23:G4`, a registered falsifier whose
    result the results file does not give). And of the 112 rows read as survived, 48 carry a reader note: a caveat the
    verdict needs (no interval, a small sample, a sighted set, gold and judge built from the same source).
