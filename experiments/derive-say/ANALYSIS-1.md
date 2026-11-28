# ANALYSIS-1 — what DS-1 and DS-2 found beyond their predictions (POST-HOC, EXPLORATORY)

Written 2026-11-28 after both runs. Nothing here changes a stamped verdict; `RESULTS.md` and `ds2/RESULTS.md` are as the scripts wrote them.
Everything below was computed from `results.json` or by replaying the run's own seeded stream to recover the premises of the one fixture named.

## 1. The two falsified predictions are both explained, and neither is the derivation ignoring its premises

| | what failed | the one fixture | cause | what it does NOT mean |
|---|---|---|---|---|
| DS-1 P4 (199/200) | the permuted premises did not move the said set | #116: `Sullo succeeded Marquen.` / `Marquen succeeded Nunu.` | the reader tagged the unseen sentence-initial name "Sullo" as `INTJ/discourse`, so the clause had no subject (`not_binary`) and BOTH arms said nothing | not that the derivation ignored its premises: restricted to chains where every premise was read, the said set moved in 192/192 (post-hoc restriction) |
| DS-2 Q7 (171/172) | same | #156: ten premises that already state their whole closure; the permutation made a cycle (`Marzorsul`→`Thidunpel`→`Marzorsul`) | the original closure is empty (nothing follows that is not already said), and the kernel VETOED the cyclic permutation; both arms said nothing | my gold counted the cyclic pairs as "the closure moved"; a correct system refuses to say them. A preregistration flaw, kept as FALSIFIED |

The lesson is the one the house already carries: a gold must be stated for the CASES THE SYSTEM IS DESIGNED TO REFUSE, not only those it answers.

## 2. DS-1's BRANCH "completeness" was hollow, and the veto was the whole story

DS-1 reported "S = C over readable BRANCH: 76/186". All 76 are fixtures whose closure is EMPTY (equality of two empty sets). Over the 110 readable
BRANCH fixtures with something to say, the organ said it in **0** (0/110): all 110 vetoed, reason `uniqueness`. The declared relation was
`adjacency` (an ordered 1:1 succession), and a branching premise set refutes that claim. P7 held (every shortfall carried a veto), which is a
prediction about WHERE the circuit stops, not that it does well there.

## 3. The shape of the claim decides what can be said (hand-made probes, no seed, not fixtures)

`deriveSay(..., relation: "succeed", giver, shape)` on five premise shapes (probe script in the session scratchpad; the same cases are pinned in
`organs/derive-say.test.mjs`, "SHAPE is the giver's claim"):

| premises | `adjacency` (DS-1's) | `transitive` |
|---|---|---|
| fan-out, A→B, A→C | nothing (no closure) | nothing (no closure) |
| fan-in, A→C, B→C | nothing (no closure) | nothing (no closure) |
| tree, A→B, A→C, B→D | VETOED (uniqueness) | "A succeeded D" |
| diamond, A→B, A→C, B→D, C→D | VETOED (uniqueness) | "A succeeded D" (one sentence for two paths) |
| loop with an exit, A→B, B→A, B→C | VETOED (cycle) | VETOED (cycle) |

DS-2 then measured the `transitive` shape on 300 fresh branching fixtures: 282/282 readable fixtures complete, 0 vetoes (`ds2/RESULTS.md`).

## 4. The reader's limit on unseen names, measured, not fixed

Premise sentences the reader could not turn into a trusted active clause: DS-1 chain 8/200, DS-1 branch 14/200, DS-2 18/300 (fixtures with at least one
unreadable premise). Only fixture #116 was examined for the cause (an interjection tag on an unseen initial name). The organ does not repair
this: an unreadable premise is a typed refusal (`not_binary`, `unreadable`), the rest of the fixture is still read, and soundness held throughout
(DS-1 400/400, DS-2 300/300). A read through khora's canonical door (`readDocument`), which also binds names, is the place to fix it, not here.

## 5. What these runs do not show (restating PREREG §0 and §6 so it cannot be lost)

Open-domain reasoning; any relation other than a declared transitive one; sentences beyond subject–verb–object with the premise's other material
(obliques, adjuncts) NOT carried; coreference (an end is a head-token face, a string stand-in for a referent); any language but English
(`no_codec`); fluency; and held-out data (both experiments are generated and EXPLORATORY).
