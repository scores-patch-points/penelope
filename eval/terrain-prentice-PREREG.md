# Penelope's terrain judgement on the Prentice consequence data (2026-12-15), written before scoring

**What runs.** `eval/terrain-prentice.mjs` reads the Prentice consequence probe's occurrences (146 presses, two phases, seeds 2101-2124; handed in by `PRENTICE_CONSEQUENCES`, a path with no default; read only, not copied here), turns each press into one row (`entity` = `label@phase#seed`, `at` = the press's order, `witness` = `probe:phase:seed`, `features` = its consequences; the label is a name and never a feature), and has Penelope judge it: `writeJudgement` (organs/terrain/judge.mjs) for each of two for-whoms, onto the log handed in by `PHAROS_LIB` and `PHAROS_DIR`-style `dir` argument (`PRENTICE_LOG_DIR`, no default).
- A, "get this event saved": stored, window, error, buttons, afterbuttons.  B, "see more of the form": window, buttons, afterbuttons.
- Instrument: the module's own defaults, nothing tuned (its neighbour count of 16 caps a listed kind at 17 members; reported).
- Null: 5 dealt re-runs per for-whom (declared here, `controls: 5`), first seed 5; each deals features, order and witness on their own seeds (judge.mjs `dealt`).

**Split.** REUSED. The same 146 presses were scored earlier today by foldbase-commons `terrain-run.mjs` under its own PREREG; this is the same data through a different door (and a different shuffle generator), so it is neither fresh nor held-out. Quoted as `REUSED`, with this file's sha as the stamp. The transfer test below is held out within the data (every second label), which is a declared rule, not a fresh set.

**Scored (roles come from the probe's own marker, scoring only; never handed to the induction):** for A and B, real and each dealt control:
1. kinds, sizes, cohesion against each kind's own null threshold; 2. role purity of listed members, and presses in no kind; 3. rename (share of post-swap savers in the kind holding most pre-swap savers; none formed means none in it); 4. collision (post-swap saving-labelled dismissers in that kind); 5. relativity (share of same-phase (saver, dismisser) pairs in one kind, A vs B); 6. transfer (every second label sorted is held out; kinds induced on the rest; a held-out press goes to the kind whose signatures it matches best, ties across roles undecided) against the commonest-role guess.
The name rule scores by construction (rename 0, collision 100%).

**Expected from the earlier run (the shape to reproduce, not to match to the digit):** A real purity ~98%, rename well above collision, transfer right above the guess; A controls lower purity, rename 0. **Falsifiers:** (1) a dealt control is as pure as the real run under A; (2) A rename not above collision; (3) A and B put saver/dismisser pairs together equally; (4) transfer right not above the guess, or not above the control's. Any of these holding is reported as a finding and kept.

**Limits.** One page family, 24 pages a phase; kinds are hypotheses (`structural_kind_hypothesis`, not admitted) and are not promoted; the listed members are capped, so purity and placement count only the listed ones; the placement rule is mine; one machine; control count 5 is a declared count, not a measured one (typed gap: how many controls are enough is not derived).

Logged: each judgement is a `terrain-judgement` (DEF·Pattern) with its `terrain-null` (EVA·Pattern); each scored result is a `terrain-scored` (EVA·Pattern) `of` the judgement, with the split and stamp.

## Erratum 1 (2026-12-15, after the run; the measures and falsifiers above are unchanged)
The probe has 252 presses, not 146: 146 is the held-out half used by the transfer test. Everything else stands as written. Found by reading the run's output; the stamp in `terrain-prentice-STAMP.txt` is the sha of the file before this erratum, and `terrain-prentice-STAMP-erratum1.txt` the sha after it.
