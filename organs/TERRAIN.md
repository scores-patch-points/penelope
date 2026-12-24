# Terrain induction: kinds for someone, written to the log

A work product of penelope's. Units fall into **kinds** by what they share, against a null, with nothing declared in advance, and always **for someone with an errand**. What is generated is written to the pharos log of the instance that ran it and read back from there; nothing is handed back by a function.

## Where it came from
- `terrain-induction.mjs`, `kind-graph-structure.mjs`: moved from Zenodotus `native/kernel` at 78842f03, bodies unchanged (the same inputs give identical candidates, diagnostics and snapshots). The owner's direction, 2026-12-15.
- `for-whom.mjs`, `judge.mjs` and the planted-data tests: ported from two other local worktrees of the same move (28c66e2, 20ab667), then merged here. The two pieces penelope does not own, the inner inducer (`entity-kind-induction`, `hyperlexicon-abstraction`) and the seeded generator (`rng`), are **handed in** (`PENELOPE_KIT`, named in `outside.mjs`), not copied. Without them a call that needs one refuses and names it, and its test is skipped with the need named.

## What it writes (each entry cites what it came from, and carries its for-whom)
| kind | cell | holds |
|---|---|---|
| `terrain_evidence` | SIG·Figure | one witnessed feature of one unit, at one position; cites the entry it was read from (a being, a press, a document) |
| `terrain_candidate` | SIG·Pattern | one induced kind: its signature, how many units match it, its cohesion against the module's null; cites the evidence of every unit that matches. A hypothesis: `released: false`, `admissible: false` |
| `terrain-judgement` | DEF·Pattern | the kinds, the for-whom, the evidence (units, sha256, split, stamp), typed gaps; cites the candidates it judges |
| `terrain-null` | EVA·Pattern | the same induction on evidence dealt across the units; cites the judgement |

`typed-neurons.mjs` reads a candidate as a **typed neuron**: Entity in, Kind out. It fires on a unit that carries its signature, refuses a unit of another terrain, and feeds another neuron only when its out is that neuron's in.

## Found by using it
- A kind **is its signature**. The module lists only a capped sample of members, so a kind's units are counted by matching the signature (`matching`).
- Evidence with no `sequencePosition` is silently dropped by the module (24 units: 3 kinds with positions, 0 without). `recordEvidence` and `induceFor` refuse it.
- The whole-vector control (`control`) keeps every signature **by construction**: it tests whether position and witness tell the sort. The column control (`controlColumns`, each feature dealt on its own) is the null for "beyond chance", and the module **re-forms the same kind there at the same cohesion**, because a conjunction of common features is supplied by chance. Read `matching` beside `controlColumns.matchingThere`, not whether a kind formed.
- On the planted buttons (exploratory): the finisher and the opener are carried by more units than chance supplies (28 against 17 to 19, 27 against 17 to 20); the dismisser is not (27 against 35 to 39). Recorded, not decided: no line is typed.
- Every kind has the standing `structural_kind_hypothesis`. The release rule withholds by default; replacing it with penelope's own test (proposed, tested, landed as a belief for someone who trusts the sources) is not done.

## Run
`PHAROS_LIB=<pharos lib/pharos.mjs> PENELOPE_KIT=<a module exporting entityKindInduction, abstractionRegistry, rng> npm test`. With neither, the terrain tests are skipped with the need named; the gate still passes.

## The run on the Prentice data
`eval/terrain-prentice*` is a stamped run (REUSED data) scored on 2026-12-15 by the copy of this work that #43 landed under `organs/terrain/`, since removed so there is one home. Its preregistration names that path and is left as stamped. The script now imports the judge and for-whom door above; it has not been re-run on them, so the committed results are the earlier copy's.
