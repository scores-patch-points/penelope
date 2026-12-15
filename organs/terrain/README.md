# organs/terrain: kinds induced from what the members share, for someone

A work product of Penelope's: **kinds**, induced from the consequences instances share, against a null, with nothing declared in advance, and always **for someone** with an errand.

- `for-whom.mjs` is the door. `induceFor({ who, errand, relevant }, rows)` refuses without a declared for-whom, refuses a row with no position, hands in only the features the errand depends on, and stamps every kind with the for-whom it is for. Same instances, different errand, different kinds (tested).
- `terrain-induction.mjs` (Kanada, after the Vaisheshika atomists) and its parts are ported unchanged from Zenodotus `native/kernel` at f8ab7876 (cube from Panini `reader/kernel/cube.js` at 66b4371), on 2026-12-15, at the owner's direction. Penelope stands alone (rule 15): this is hers now. Nothing was removed from Zenodotus.

What the tests show on planted data: three sorts of button, told apart only by what pressing them does, are recovered as three kinds for the errand "get it saved", and as two for "see more of the form" (a finisher and a dismisser both close it, so they are one kind); a control that deals the consequences, the order and the witnesses forms no finisher kind.

## Things to know (found by using it, not by reading it)
- A kind is its **signature**, the consequences its members share. The module lists only a capped sample of its members (its neighbour count, 10 to 16), so count a kind's members by matching the signature, not by its member list.
- Features with no `sequencePosition` are silently dropped by the module; `induceFor` refuses them.
- The module also reads where in the sequence an instance came and who witnessed it. If the order tells the sort, kinds form from the order alone. Deal them in a control.
- A kind comes out with the standing `structural_kind_hypothesis` and `admissible: false`: the release rule (hyperlexicon-abstraction) withholds a discovered kind by default. Replacing that rule with Penelope's own test (proposed, tested, landed as a belief for someone who trusts the sources) is not done.
- `npm test` runs only the spine tests; run `node --test organs/terrain/terrain.test.mjs` for these.
