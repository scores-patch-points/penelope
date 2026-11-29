# PRE-REGISTRATION — RF-1: does learned competency decide what reasoning a statement needs, and how it nests?

Written 2026-11-29 BEFORE the fresh run. `STAMP.json` holds the sha256 of this file, `run.mjs`, `gen.mjs`, `organs/reason-route.mjs`, janus
`native/organs/reasoning-flow.js` and janus `priors/reasoning-cues-eng.json`, with the UTC time; `run.mjs` refuses if any no longer hashes. This
file is never edited; a change is an amendment in a later file.

## 0. What is being decided

The owner (2026-11-29): "we can't just have a router for preset reasoning, we need some sort of emergent pathways it flows down, likely by
minimizing surprise", and "surprise is which path makes the issue make the most sense, competency". The mechanism: `reasoning-flow.js` lets
readings compete; a path's surprise is the bits of the cues no reading explains plus the bits of each reading given the organ's measured
competency on that shape (Laplace trails, learned from confirmations, fading). Nothing maps a word to a reasoning; the grammar prior says only
what a word can mean. The question: (a) does competency alone, with nothing learned, find the readings that explain several cues at once; (b) does
learned competency decide the readings a word with several senses needs, by grammatical context, on vocabulary it never saw; (c) is the nesting found.

**A MECHANISM TEST on fixtures this session generates** (`gen.mjs`: 14 families, gold by construction). EXPLORATORY. The author wrote the
organ, the prior, the families and the gold. It is not evidence of open-domain reading: the families are short templates, and a context feature
that separates two senses in a template need not separate them in the wild.

**Disclosed before the stamp.** A dry run (`run.mjs --dry`, dev vocabulary, dev seeds 1 and 2, written outside the experiment) gave: every
prediction below held except Q6 (nesting 35/40). The dry run also measured that pharos refuses about one short statement in seven under
FULL-CAPACITY (the reader skips its vocabulary pass on statements such as "Birds fly."); those reads are retried with `allowDegraded`, which the
pharos log marks, and counted. Two reader limits were seen: the reader misses the expected cue in some KNOW, BELIEVE and GEN statements (counted
`missing`, wrong in every arm). The predictions are written as they were before the dry run's numbers were known to be good, and are not changed.

## 1. Inputs

- Dev: `items("dev", 1, 20)` (280 statements, dev vocabulary). Fresh: `items("fresh", 20261129, 20)` (280 statements, a vocabulary DISJOINT
  from dev: other names, nouns, verbs, adjectives, generic pairs). Neither fresh seed nor fresh vocabulary has been read by this mechanism.
- Every statement is read alone by khora `readDocument` (rows), turned into an EOT record by khora `toEot`, and given to `flow`.
- Trails: one pass over dev; frozen for the fresh scoring. Evaporation 1/100 per statement (the organ's default dial).

## 2. Arms (scored on fresh)

COLD (empty trails); TRAINED (trails from dev confirmations); SHUFFLED (the same dev pass with the gold readings permuted among dev items that share
the cue kind: the marginal mix kept, the context link broken); PRESET (the first sense the prior lists for the cue, the if+would+past rule, and
generic for a bare plural: what a table router does).

## 3. Measures

Per gold item (a cue kind and its right reading): the arm's prediction is the reading the best path uses for that cue, `contested` if the tie
is unbroken, `idle`, or `missing` if the reader gave no such cue. Right = equal to gold. Contested items: the families with a contested cue and
the `aux:might`/`aux:must` items. Single-sense multi-cue items: `mark:if`, `attitude:know|believe|say`, `mark:because`. Paired comparisons by an
exact one-sided McNemar test (declared alpha 0.05, a convention). Wilson 95% intervals.

## 4. Predictions and their falsifiers

- Q1 competency without learning: COLD is right on single-sense multi-cue items as often as TRAINED. Falsifier: COLD lower.
- Q2 cold never decides a one-cue reading: every contested item is `contested` or `missing` under COLD. Falsifier: any other value.
- Q3 learning by context beats the shuffled null on contested items: TRAINED over SHUFFLED, McNemar p < 0.05. Falsifier: p ≥ 0.05.
- Q4 learned competency beats the preset first sense on contested items: TRAINED over PRESET, McNemar p < 0.05. Falsifier: p ≥ 0.05.
- Q5 the contested rate falls from COLD to TRAINED. Falsifier: it does not.
- Q6 nesting is found: in every BELIEVE and SAYBEC statement the attitude reading takes the clause the inner reading lives in. Falsifier: any miss.

A prediction that fails is reported failed, with its falsifier; nothing is re-run, re-seeded or re-dialed.
