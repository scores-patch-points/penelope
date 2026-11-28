# PRE-REGISTRATION — DS-2, derive-say on branching premises, declared `transitive`

Written 2026-11-28 BEFORE `ds2/run.mjs` has produced a number. `STAMP.json` records the sha256 of this file, of `organs/derive-say.mjs`
(now with the `shape` option) and of `ds2/run.mjs`; the run refuses if any differs, and refuses to overwrite `RESULTS.md`. One run.

## 0. Why this exists
DS-1 (`../RESULTS.md`, EXPLORATORY) ran the organ with the relation declared `adjacency` (the closure of an ordered, 1:1 succession). It said
nothing on any branching premise set that had something to say: 110 of 110 readable BRANCH fixtures with a non-empty closure were vetoed
(uniqueness), and its "S = C" figure on BRANCH was 76/186 only because 76 closures were empty. A post-hoc probe on hand-made premises
(`../ANALYSIS-1.md`, seed none) showed the veto is the kernel refuting a claim that is too strong for branching data: declared `transitive`
(a bare transitive relation, only a loop refutes it), a tree and a diamond each yield their one correct product. DS-2 tests that on fresh data.

**What this measures, said first.** A MECHANISM TEST, EXPLORATORY, fixtures generated from a declared seed, nothing held out; the gold is the
plain closure by Warshall on the generator's own edge list (independent of khora's `naiveJoin`). Same limits as DS-1 §0 and §6.

## 1. Inputs
- Seed `20261129`, the same LCG as DS-1. 300 fixtures, all BRANCH: a DAG over 4–7 invented names (the same syllable inventory; names the reader's
  prior has seen are rejected), edges i<j with probability 0.35, at least one name with two successors (edges added if none). Acyclic by
  construction. Relation alternates `succeed` / `follow`. `shape: "transitive"`, giver `owner:ds2-fixture`.
- Arms: REAL (giver, transitive); NO-GIVER; PERMUTED (objects permuted among the sentences, identity redrawn); a request COUNT, as DS-1.

## 2. Measures
Per fixture, `C` = the gold closure minus the premises' own pairs; `S` = the pairs the said sentences READ BACK to. READABLE(f) = every premise
sentence was read to a trusted active clause (the reader's limit on unseen names is reported, never regenerated). Rates carry a Wilson 95% interval.

## 3. Predictions and falsifiers (no hand-set thresholds)
- **Q1 SOUNDNESS.** S ⊆ C on all 300 fixtures. FALSIFIER: one.
- **Q2 COMPLETENESS ON WHAT WAS READ.** On READABLE fixtures, S = C. FALSIFIER: one READABLE fixture with S ≠ C; the refusal types name which gate.
- **Q3 NO VETO.** No READABLE fixture is vetoed (acyclic by construction, `transitive` makes no uniqueness claim). FALSIFIER: one.
- **Q4 NET NEW.** No said sentence is byte-identical to a premise sentence. FALSIFIER: one.
- **Q5 NO-GIVER** says nothing: 0 sentences over 300. FALSIFIER: one.
- **Q6 NO MODEL.** The request counter reads 0. FALSIFIER: one request.
- **Q7 PREMISES ARE READ.** On fixtures where BOTH the REAL and the PERMUTED premises were fully read and the PERMUTED closure differs from
  the original's, the PERMUTED said set differs from REAL's. FALSIFIER: one such fixture where it does not.
- **Q8 MULTI-PATH IS ONE PRODUCT.** Where a pair is reachable by two or more distinct paths in the gold closure, it is said once, not twice.
  FALSIFIER: one duplicated sentence in a fixture's said list.

## 4. Reported with no bar
The share of fixtures with a non-empty closure; mean sentences said; deepest product; the count of fixtures with a multi-path pair; refusals by
type; the unreadable rate, with the reader's tag for the failing name where it can be read.

## 5. Pre-stamp development (disclosed)
The `shape` parameter and its tests were written after DS-1 and before this stamp, informed by DS-1's result and the hand-made probe above
(five premise shapes, not fixtures from this seed). No DS-2 fixture has been generated or scored.
