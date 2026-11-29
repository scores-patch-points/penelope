# RF-1 ANALYSIS — learned competency decides what a statement needs; where it does not, it says so

Split: FRESH (seed 20261129, a vocabulary disjoint from dev), one run, EXPLORATORY fixtures; stamp 2026-11-29T05:26:54.681Z (STAMP.json). 280
statements, 340 gold items, every statement read by khora `readDocument` (rows) -> `toEot` -> janus `reasoning-flow.js`. 36 fresh reads (38 in
the dry run) were refused by pharos under FULL-CAPACITY and re-read with `allowDegraded` (marked in the pharos log). Numbers from RESULTS.md.

## What held
- **Q1. Competency with nothing learned:** a reading that explains several cues at once wins cold. The counterfactual takes *if*, the arc and
  *would*; *knows*, *believes* and *said* take their clause. COLD 107/120 = TRAINED 107/120 on those items.
- **Q2. Cold, nothing is decided by a table:** every one-cue reading is a tie, reported contested (0/220 right, 208 contested, the rest missing).
- **Q3. Learning by grammatical context, on words never seen:** TRAINED 167/220 contested items right (0.698–0.811) against SHUFFLED 131/220.
  Where they differ, TRAINED is right 36 times and SHUFFLED 0 (p ≈ 1.5e-11). Examples:
  - *must* + copula reads as necessity (MUST_E 20/20 against 0/20 shuffled);
  - *may* with a third-person expletive subject reads as possibility (12/20 against 0/20);
  - *since* under a perfect reads as temporal (4/20 against 0/20).
- **Q4. It beats the table router's first sense:** 167 against 104; 84 to 21 where they differ (p ≈ 2.1e-10). The table is right where the first
  sense happens to be the right one (WHILE_T, MAY_E), and wrong everywhere else.
- **Q5. Ties are broken by learning, not removed by fiat:** contested items fall from 208 to 41.

## What failed (Q6 FALSIFIED: nesting 32/40)
Falsifier: 8 SAYBEC statements where the attitude reading did not take the clause holding the *because*. The reader attached the *because*-clause
to *said* (the high attachment: "X said, because B, that A"), which English allows. My gold assumed only the low attachment. The flow then reports
`attitude:say` and `mark:because` CONTESTED in 5 statements, where the table router guesses (SAYBEC: flow 27/40, preset 37/40). The finding is in
the gold and the reader, not hidden in the score: a statement whose structure is ambiguous is reported ambiguous.

## What learning did not carry (a limit, named)
On fresh vocabulary these remain contested: SINCE_T 10 of 20, WHILE_T 13 of 20, MAY_E 8 of 20. The trails key on the EXACT grammatical shape
(tense, aspect, copula, person of both clauses). Fresh verbs make shapes never seen on dev; irregular forms such as *sank*/*sunk* get different
features, and an unseen shape costs one bit, a tie. The fix is a backoff from the exact shape to coarser shapes (a hierarchical Laplace). It is
not built; what this run measured is what exact shapes carry.

## Reader findings (khora's)
- **GEN:** the reader gives no bare-plural cue in 16/20 fresh generic statements. Every arm counts these wrong. Why is not checked.
- **Pharos refusals:** about one short statement in eight is refused under FULL-CAPACITY, because the vocabulary pass did not run.
- **KNOW / BELIEVE cues:** absent in the dry run in some statements; none missing on fresh.

## What this is not
Fixture templates written by the author, with gold by construction: a mechanism test. It shows that the competency criterion picks multi-cue
readings with nothing learned, and that learned trails pick senses by grammatical context across a vocabulary change. It does not show open-domain
reading. Formalising each clause into its organ's input (`content_not_formalised`) is the next step.
