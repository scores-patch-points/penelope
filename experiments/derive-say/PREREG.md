# PRE-REGISTRATION — DS-1, derive-say: can the fold say what follows, in a sentence nobody wrote, with no model?

Written 2026-11-28 BEFORE `experiments/derive-say/run.mjs` has produced a number. The sha256 of this file, of `organs/derive-say.mjs` and of
`run.mjs` is written to `STAMP.json` (with the UTC time) and `run.mjs` REFUSES to run if any of the three no longer hashes to its stamp.
Anything that changes after the stamp is an AMENDMENT, appended in a later file with its reason. This file is never edited.

## 0. What is being decided

The question (the owner, 2026-11-28): how does the fold drive reasoning with no model, and how does it generate what it has never seen?
The mechanism under test is `organs/derive-say.mjs`: khora reads premise sentences into addressed claims, janus's derivation floor
(floor 6, `khora/native/organs/derivation.js`, the Relate home) closes them under a relation a GIVER declared composable, and penelope
realizes each product as a clause whose names are copied spans and whose verb form is realized by the grammar, then holds it to the
gates listed in the organ's header.

**What this measures, said first.** A MECHANISM TEST on fixtures THIS SESSION GENERATES from a declared seed. It is EXPLORATORY: nothing
is held out, the author wrote both organ and fixtures, and the gold is the plain transitive closure of the generator's own edge list,
computed here by Warshall's algorithm, an instrument independent of khora's `naiveJoin`. It is NOT evidence of open-domain reasoning or
of fluent generation: the proposition is the transitive closure of one declared relation and the sentence is a parsed premise's core
(subject, verb, object) with its other material not carried.

## 1. Inputs

- Seed `20261128`; a linear congruential generator (a = 1664525, c = 1013904223, mod 2^32), the one `derivation.js::redeal` uses.
- 400 fixtures: STRATUM CHAIN (200: a path n0→n1→…→nk, k edges, 2 ≤ k ≤ 6) and STRATUM BRANCH (200: a DAG over 4–7 names, edges i<j,
  at least one name with two successors). Relation alternates by fixture index: `succeed` (premise form "succeeded") and `follow` ("followed").
- Names: 2–3 syllables drawn uniformly from `zor bla quen lo mar i vel pel tra dun ska mo ri kel fa nu gor thi wen sul`, capitalised, kept only if
  the reader's prior (`parser-eng-ewt.json` lexicon, either case) has NEVER seen the token and the name is distinct within the fixture.
  The generator is fixed before the run; names the parser then misreads are REPORTED as unreadable, never regenerated.
- Premise sentences: "A succeeded B." in a seeded shuffle. Giver: `owner:ds1-fixture`. Floor `{sources:1, instruments:0}`, `carry:true`.

## 2. Arms (every fixture runs all four; each is the same code with one thing changed)

- REAL: `deriveSay`.
- NO-GIVER: the same premises with `giver: null`.
- PERMUTED: the same premises with the objects permuted among the sentences (seeded; identity permutations redrawn; self-edges and cycles
  allowed to occur and reported). Scored against its OWN closure and against the original's.
- COUNT: every request through `fetch`, `http.request`, `https.request` is counted over the whole run, with the mouth, ollama and
  heimdall URLs pointed at a counting stub (the counter is shown to count, in `organs/derive-say.test.mjs`).

## 3. Measures (each quoted with its split, EXPLORATORY, and the stamp)

For each fixture, `C` = the gold closure minus the premises' own triples (Warshall), `S` = the triples of the sentences REAL said (the
triples are READ BACK from the sentence by the parser, not taken from the ledger).

- SOUND(f) = [S ⊆ C]. COMPLETE(f) = [S = C]. Reported per stratum with the count of fixtures, and with a Wilson 95% interval.
- READABLE(f) = every premise sentence was read to a trusted active clause. COMPLETE is also reported on READABLE fixtures alone.
- REFUSALS by type (`unreadable`, `vetoed`, `not_recovered`, `form_unattested`, …), counted, never hidden.
- SAID sentences: the count, the fraction that are byte-identical to any premise sentence (net-new), the mean depth.

## 4. Predictions and their falsifiers (declared before the run; no hand-set thresholds)

- **P1 SOUNDNESS.** REAL says nothing outside the closure: SOUND = 1.000 over all 400 fixtures. FALSIFIER: any single fixture with S ⊄ C.
- **P2 NET-NEW.** No said sentence is byte-identical to a premise sentence and no said triple is a premise's triple. FALSIFIER: one.
- **P3 NO-GIVER.** NO-GIVER says nothing: 0 sentences over 400 fixtures. FALSIFIER: one.
- **P4 PREMISES ARE READ.** On every CHAIN fixture where the PERMUTED closure differs from the original's, the PERMUTED said set differs from REAL's.
  FALSIFIER: one such fixture where it does not (the derivation would not have read its premises). Scoped to CHAIN because in BRANCH both arms are
  expected to be vetoed to empty (P7), so "the said set moves" cannot hold there for a reason that has nothing to do with reading; BRANCH is reported.
- **P5 NO MODEL.** The request counter reads 0 over the whole run. FALSIFIER: any request.
- **P6 COMPLETENESS, CHAIN.** On READABLE fixtures of the CHAIN stratum, COMPLETE = 1.000. FALSIFIER: any READABLE chain with S ≠ C.
  This is a prediction about the circuit and the realization gates together; a failure names which gate refused (see REFUSALS).
- **P7 BRANCHING IS VETOED, NOT SAID WRONG.** On the BRANCH stratum the relation is declared adjacency, so a name with two successors breaks
  uniqueness and the kernel's veto fires: the prediction is that the veto is the ONLY reason a branching fixture says less than its closure
  (every shortfall in the BRANCH stratum carries a `vetoed` refusal, or an `unreadable`). FALSIFIER: a BRANCH fixture, readable, with S ≠ C and
  no `vetoed` refusal. P7 is a prediction about where the circuit stops, not that it does well there; COMPLETE on BRANCH is REPORTED, with no bar.

## 5. What a failure is worth

Per the house law, a failed prediction is a finding and is written to `RESULTS.md` verbatim with its falsifier. A slip in the run is a
DEVIATION appended below, never hidden. One run: the script writes `RESULTS.md` once and refuses to overwrite it.

## 5b. Pre-stamp development (disclosed; a smoke run on a DIFFERENT seed, before this file was stamped)

A smoke run of a patched copy of `run.mjs` (seed 7, 3 fixtures per stratum, stamp check bypassed, in the session scratchpad; the real fixtures
(seed 20261128) were NOT generated or scored) found two things, both fixed BEFORE the stamp:
1. A realization bug: the tagger's features are not a tense ("followed" gets `_`, "led" a passive participle), so the grammar realized "follow"
   where the premises attest "followed". Fixed the way khora's `claim-realize` already does it: tense is read off the surface form; the grammar
   must regenerate the premise's own attested form from the lemma and one bundle of a closed set (`tenseClassOf`), else `form_unattested`.
2. P4 as first drafted (all fixtures) was mis-specified for the stratum where the veto empties both arms; it is scoped to CHAIN above.
Also added the typed refusal `relation_unheard` (a declared relation no premise states was a silent zero). The smoke run's numbers are not
reported anywhere: they came from other fixtures and from code since changed.

## 6. What this does NOT test (typed gaps, stated now)

- A relation that is not a declared transitive closure; a sentence beyond subject–verb–object; a language other than English (`no_codec`).
- Coreference: two mentions of one being by different faces are not joined (`no_referent_bridge`); a pronoun is not a premise.
- Fluency, or any claim that a person finds the sentences natural. Penelope's weave to the pharos log of the said product is NOT done here.
