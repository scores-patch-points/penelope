# claims-ledger: a ledger of claims and their trials, read from the group's own records

`ledger.jsonl` holds one JSON object per claim: what was claimed, what the authors said would show it wrong, on which
split it was tried, what the record says happened, and where each of those is written (`path:line`). It exists so that a
judging component can learn from real history what a claim that could be judged looked like here, and how often each kind
of claim survived. `calibration.md` holds the counts; `calibrate.mjs` recomputes them; `extract-helpers.mjs` holds the
helpers used to build and check the ledger.

## How it was made, and what that means for trusting it

- **An agent read the records and wrote the rows, on 2026-11-28.** One reader, one pass, no second reader, no model in a
  loop beyond the reader itself.
- **Quoted fields are the files' own words.** `claim`, `falsifier`, `verdict_words`, `numbers` and `deviations` were
  copied by line number (`extract-helpers.mjs`: lines trimmed and joined by one space, cut at 300 characters with an
  ellipsis), or typed by the agent and then checked by the script to be present word for word in the cited lines.
  `numbers` may join two spans of the cited lines with ` … `.
- **Every `reader_*` field is the agent's reading, not a measurement**: `reader_outcome`, `reader_claim_kind`,
  `reader_split_class`, `reader_note`. Where the record gives no verdict the outcome is `unknown`, not a guess.
  `revised_by` is set only where a later record says it corrects, supersedes or undercuts the earlier one.
- **Structure was located by file format only** (headings, `- H1,` markers, `- falsifying control:` field names, table
  pipes). What a sentence claims, and whether it survived, was decided by reading it. No text was matched to decide
  meaning.
- **Commits read** (the checkouts as they stood on disk, branch `ccr-40ad7623-3d1ajm` in each; no `git fetch` was run,
  because the task forbade downloads, so this is NOT origin's default branch): penelope `2fd9f0f`, khora `1c9f8a6`,
  janus `9ab8560`. Paths in the ledger are relative to the directory that holds the sibling checkouts
  (`khora/...`, `penelope/...`, `janus/...`); `extract-helpers.mjs` resolves them under `LEDGER_ROOT` (default `/home/user`).
- The spec files the rows were built from (line ranges and labels) were scratch files and are not kept here; the ledger
  is the record. `node extract-helpers.mjs validate ledger.jsonl` re-checks that every line parses, ids are unique and
  every `path:line` exists.

## Fields

`id`, `repo`, `source` (path:line of the claim), `date`, `round`, `claim` (verbatim), `falsifier` (verbatim, or null),
`falsifier_source`, `claim_stated_before_run` (true when the claim is in a preregistration or the entry cites one stamped
before the run), `falsifier_stated_before_run` (true: in a PREREG or addendum before the result; false: only with or
after the result; null: no falsifier, or unknown), `split` (the source's own label), `reader_split_class`,
`verdict_source`, `verdict_words` (verbatim), `numbers` (verbatim), `reader_outcome` (survived, falsified, inconclusive,
not_run, unknown), `reader_claim_kind`, `revised_by`, `deviations` (verbatim, with its path:line), `reader_note`.

Conventions the reader used:
- When a preregistration gives only a pass criterion ("HOLDS only if the interval lies wholly above 0"), that sentence
  is quoted as the falsifier. When the claim is its own check ("the fold run again writes nothing"), `falsifier` is null.
- `survived` means the registered or stated test was passed, even narrowly; the caveat is in `reader_note`.
  `inconclusive` means it was run and the record gives a mixed result, a figure with no criterion, or a sample the
  authors call too small. `not_run` means the record says it was not run. `unknown` means the record is silent.
- For `negative_recorded` rows the claim is the idea that was tried; `falsified` means it did not work.
- GLAUCA entries are written after their runs. Their `falsifying control` is a test for a future run, so
  `falsifier_stated_before_run` is false for all of them; `claim_stated_before_run` is true where the entry cites a
  preregistration stamped before its run. `verdict_words` is the start of the entry's `status` field, or its heading
  where it has no status. Three rows (`GL-TH-08`, `GL-TH-10`, `GL-TH-12`) take their verdict from the later entry that
  tested them.
- BRIEF rows quote the generated brief line; `numbers` is the fuller result cell of the same row in
  `experiments/zero-overlap/LEDGER.md` and `split` carries that row's label and stamp. No falsifier is quoted (the brief
  gives none). Rows the brief lists under "Tried and refused" are read as falsified.
- Fifteen GLAUCA ids are used by two entries each. The later of two is given the id `GL-XX-NN@<line>` here
  (`GL-EQ-01@2926`, `GL-CB-01@2795`).

## What was covered, and what was not

| record | files or entries | covered | not covered |
|---|---|---|---|
| khora `identity/novels/PREREG-*.md` and `NOVELS-PREREG.md` | 59 markdown files (the 172 counted in the task include the `.sha256` and `.time` sidecars) | 33 read in full: rounds 17 to 36 with their notes and addenda | 26 not read: `NOVELS-PREREG.md`, `PREREG-AMEND-1`, `-2`, `PREREG-PARAPHRASE` and its erratum, rounds 3 to 16 and their notes |
| khora `*RESULTS*.md` | 35 | 22 read in full: rounds 17 to 36 | 13 not read: `NOVELS-RESULTS.md`, rounds 2-3, 4 to 10, 12 to 16 |
| khora `NOTE-*.md` | 6 | 5 read in full | `NOTE-BINDER-LESSONS.md` not read |
| khora `FREEZE*.md` | 31 | none read in full; the freezes of rounds 21 to 36 were searched for lines naming a deviation | 31 |
| khora rounds 37, 38 | notes only (no preregistration exists) | 5 rows | |
| penelope `GLAUCA-EOT.md` | 311 `###` headings, 308 parsed as entries | the 105 most recent, from `GL-UD-11` (line 2398) to the end; each read as a 150 to 250 character extract of its status, law and falsifying control, 18 of them further | 203 earlier entries not read |
| penelope `BRIEF.md` | 39 rows | 39 | for 34 of the 39 the full ledger row behind the brief line was not read by the agent (its result cell is quoted mechanically) |
| khora `eval/reading-baseline/CHANGES.md` | 228 lines | headings skimmed and searched for figures to cross-check; no rows taken | all of it, as a source of rows |
| other preregistrations (`penelope/experiments`, `janus/experiments`, `janus/scripts`, `khora/eval`) | 205 files mention PREREG (132 named PREREG, 73 named RESULT) | 3 result files read in full (`janus/experiments/context-nomination/RESULT-FRESH2.md`, `janus/experiments/parse/RESULT-PARSE-LIBRARIES.md`, `khora/eval/rank0/RESULT-RANK-0.md`) and the hypothesis lines of 3 preregistrations (`khora/eval/rank0/PREREG-RANK-0.md`, and `janus/PREREG-CONTEXT-NOMINATION.md`, `janus/PREREG-PARSE-LIBRARIES.md`, which sit in the janus root outside those paths): 13 rows | 201 of the 205 not read; the janus root holds 22 PREREG files, 20 not read |

Rows: 302. khora 149 (126 from rounds 20 to 38, 3 from the merge note of 2026-11-28, 16 from rounds 17 to 19, 4 from
`eval/rank0`), penelope 144 (105 GLAUCA, 39 BRIEF), janus 9.
Items a preregistration lists as "reported, no hypothesis" were taken only where the results give them a verdict or a
figure worth judging; `F3` of round 22 and `B3` of round 20 note 7 (each registered as "not tested here") were left out.

## The kinds of claim (`reader_claim_kind`), as they emerged from the material

| kind | one-line definition | example |
|---|---|---|
| `dev_gain_transfers` | a gain seen on development data, disclosed before the run, must show on unseen files | `khora:R35:H1` |
| `scores_higher` | this arm will score higher than a named baseline or arm (no dev gain disclosed, or a fit elsewhere) | `khora:R29:E5` |
| `beats_stated_figure` | the score exceeds an absolute figure named before the run | `khora:R34:H2` |
| `generalises` | a result holds in a new language, genre or domain | `GL-SM-02` |
| `control_must_do_worse` | a shuffled, permuted, random, ablated or simpler arm must do worse; if it matches, the claim falls | `khora:R34:H3` |
| `mechanism` | a claim about why it works or what structure is there | `khora:R36:H2` |
| `no_harm` | turning the thing on leaves what should be untouched untouched | `khora:R31:H4` |
| `no_loss_equivalence` | a new route reproduces the old result within an interval | `khora:R33:H1` |
| `identity_reuse` | byte-identical output; a second run writes nothing; an empty log gives nothing; ids stay the same | `khora:R34:A1` |
| `cost` | seconds, bytes or precision paid, against a number named before the run | `khora:R34:A2` |
| `invariant` | a property that must hold in every case, one counterexample falsifies it; mostly rules pinned by unit tests and mutants | `GL-AC-01` |
| `stated_expectation` | the authors wrote down what they expected, often a failure or a null, before the run | `khora:R36:H3` |
| `measurement_reported` | a figure registered or reported with no pass criterion | `khora:R27:C5` |
| `negative_recorded` | something tried that did not work, recorded after the fact, often with a falsifier for any later claim | `khora:R38:corroboration` |
| `rule_ratified` | a ruling of the owner or a house rule put on the record, usually with a gate | `GL-TP-06` |
| `framework_assertion` | a statement of the theory with no run that could have contradicted it | `GL-TH-02` |
| `correction_recorded` | a later record corrects an earlier one (not itself a trial) | `khora:R35:C2` |
| `prereg_amended` | a preregistration changed after its stamp and before the held-out run (not itself a trial) | `khora:R31:ADD2` |

`reader_split_class` values: `held-out`, `fresh`, `fresh+reused`, `held-out+dev`, `fresh+dev`, `reused` (the source
says reused or sighted), `dev+reused`, `dev`, `exploratory`, `test-suite` (unit tests and mutants, no data),
`other` (a named material with none of those labels), `none`.

## What a well-formed claim looked like here

Features the claims that could actually be judged had in common, each with two ledger ids.

1. **A named file and split, chosen by a rule fixed before any run, with what makes it unseen spelled out.**
   `khora:R34:H1` (40 documents "chosen before any run as the first 40 by sha256 of the document id", with the caveat
   that favours the baseline stated); `khora:R35:H1` (which of the two files is clean for which step, and why).
2. **One comparison, one statistic, one decision rule, in a single sentence.** "`trail-full` minus the read's best
   configuration ... HOLDS only if the 95% interval lies wholly above 0. Anything else falsifies it": `khora:R34:H1`,
   `khora:R36:H1`. The second was falsified cleanly because nothing was left to interpret.
3. **A control that could have beaten it, run in the same run on the same mentions or rows.** `khora:R34:H3` (links
   permuted), `khora:R31:K` (the same number of refusals at random). Where the control was only added afterwards, the
   verdict moved: `khora:R30:R2`.
4. **The development figure disclosed beside the claim and called not evidence, with what was tried and not chosen.**
   `khora:R35:H1`, `khora:R36:H1`. This is what lets a reader see a dev gain of +1.15 become +0.32.
5. **A number named before the run, taken from something measured rather than typed.** `khora:R34:H2` (must exceed
   44.74, the best figure on record), `khora:R35:H4` (may be slower by no more than the lexicon's measured one-time
   load, 2.2 s).
6. **A consequence tied to the outcome: what ships, what stays off.** `khora:R25:C1` ("otherwise the ranker is not
   adopted"), `khora:R19:rule` (the test gain had to hold on the development book too; it did not, and the machinery
   shipped dark).
7. **The expected failure written down in advance.** `khora:R33:H2` ("H2 WILL be falsified, because ..."),
   `khora:R24:expected-shortfall`. A prediction of one's own negative is as checkable as a prediction of a gain, and
   these were right more often than the "by construction" predictions (`khora:R32:H4` was wrong).
8. **A binary identity check where one counterexample is enough.** `khora:R34:A1` ("One differing line falsifies
   it"), `khora:R33:H5a` ("A single mention falsifies"). Cheap to state, cheap to judge, and they caught a real
   deviation (`khora:R34:H4`).

### The commonest ways a claim was NOT judgeable (counts are rows of this ledger)

- **A figure with no criterion.** 42 rows are `measurement_reported`; 31 of the 42 are inconclusive. "Reported, no
  hypothesis" cannot fail (`khora:R29:E2`, `khora:R27:C4`).
- **A statement with no run that could contradict it.** 13 rows are `framework_assertion`; none of the 13 reached a
  yes or no (`GL-TH-02`, `GL-NK-02`).
- **A mechanism asserted and left without its test.** 27 of 44 mechanism rows never reached a yes or no
  (`GL-MR-02`, `GL-TH-11`); three that did were falsified by the first control run against them (`GL-TH-10`).
- **A registered hypothesis whose verdict the record never gives, or a round that was never run.** 19 of 150
  claims stated before their run (`khora:R23:G4`, `khora:R28:N3`).
- **A falsifier written only after the result.** It guards the future, not the run on record: 106 rows, of which 55
  reached a yes or no, against 59 of 65 where it was written first (`GL-SH-01`, `khora:R38:corroboration`).
- **A sample too small for a margin, said so by the authors.** `khora:R29:E7` (5 of 8 steps against 0 of 22),
  `khora:R38:whole-names` (26 pairs).
- **A result split across files or sets the registration did not rank.** `khora:R23:G2` (two of three sighted sets),
  `khora:R27:C2` ("HALF MET").
- **A test that only unit tests have tried.** 34 rows; 33 survived and none was falsified, and several entries say
  themselves that the tests pin behaviour and not accuracy (`GL-ED-01`, `GL-TK-01`).
- **Nothing changed, so there was nothing to test.** `khora:R20:H3`, `khora:R20:H4`.

## Places where the records disagree with themselves (found while reading)

Listed with both `path:line`; none was resolved here.
- The split label of UD English GUM test in rounds 34 and 35: the rounds' own files call it REUSED
  (`khora/identity/novels/PREREG-ROUND34-KINDS.md:29`, `khora/identity/novels/NOVELS-RESULTS-ROUND35.md:7`); two later
  records call the same figures held-out (`khora/eval/reading-baseline/CHANGES.md:219`,
  `khora/identity/novels/NOTE-MERGE-MEASURE-2026-11-28.md:12`).
- Round 34's seconds on REUSED for the compact packed log: 5.9 s (`khora/identity/novels/NOVELS-RESULTS-ROUND34.md:83`)
  and 5.3 s (`khora/identity/novels/NOVELS-RESULTS-ROUND35.md:22`); the second is presumably a new timing, not said to be.
- A citation of a file that does not exist: "round 33 addendum 2" (`khora/identity/novels/NOVELS-RESULTS-ROUND34.md:46`),
  corrected at `khora/identity/novels/NOVELS-RESULTS-ROUND35.md:43`.
- Round 30 calls CorefUD dev sets "held-out scored once each" (`khora/identity/novels/NOVELS-RESULTS-ROUND30.md:3`);
  round 24 had already scored the same dev files for the baseline arm (`khora/identity/novels/NOVELS-RESULTS-ROUND24.md:7`).
- The same 17 of 21 cells read two ways in adjacent entries: "17 of 21 measurable 27-cells have a dominant kāraka"
  (`penelope/GLAUCA-EOT.md:2810`) and "17 of 21 measurable cells are NULL cells: they produce no kāraka"
  (`penelope/GLAUCA-EOT.md:2817`).
- Context nomination under one registration stamp (60432a15020910ad): the brief's row 39 reports the paraphrase
  query's gain with "F1 not hit" on a first fresh set (`penelope/BRIEF.md:57`,
  `penelope/experiments/zero-overlap/LEDGER.md:51`); the second fresh set reports F1 HIT
  (`janus/experiments/context-nomination/RESULT-FRESH2.md:19`). Two runs, not one; the brief does not yet carry the second.
- Registered items with no result in the results file: G4 and G5 of round 23
  (`khora/identity/novels/PREREG-ROUND23.md:11` against `khora/identity/novels/NOVELS-RESULTS-ROUND23.md:12`), and the
  EMPTY-system control of round 24 (`khora/identity/novels/PREREG-ROUND24.md:7` against
  `khora/identity/novels/NOVELS-RESULTS-ROUND24.md:3`).
- Fifteen entry ids appear twice in `penelope/GLAUCA-EOT.md` (for example `GL-EQ-01` at lines 2509 and 2926).

## Provenance addendum (2026-11-28, added by the session that commissioned the ledger)
`specs/` holds the line ranges and labels the rows were built from (they had been left in a scratch directory). `owner-words.jsonl` in
this folder is a different file: the owner's messages of the 2026-11-27/28 session, verbatim, with a reader-assigned kind. Spot check
of 13 rows spread across the ledger (khora rounds 20 to 37, a janus experiment, GLAUCA entries, BRIEF rows): the quoted claim was
found at its cited line in all 13. The ledger was read from the checkouts as they stood on branch ccr-40ad7623-3d1ajm, not from origin's
default branch.
