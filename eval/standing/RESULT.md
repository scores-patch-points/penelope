# Company alone does not say that two things are one: FAIL (2026-12-28)
Rule: PREREG.md (sha256 86332aef…, stamped before any score). Its path `organs/standing.mjs` is now `eval/standing/standing.mjs`; the code of the rule is unchanged. Split: DEV (public train files).
15 collections had two or more long documents.

| | same document's halves | other documents' halves | all |
|---|---|---|---|
| the rule | 29 of 53 | 0 of 31 | **29 of 84 (35%)**, 80% needed |
| the rule, fillers dealt | 2 of 17 | 0 of 12 | 2 of 29 |
| best match, no refusals | 91 of 332 | 0 of 226 | 91 of 558 |
| same head lemma | 913 of 7892 | 0 of 4153 | 913 of 12045 |

1,849 things had a mate; the rule found 29. There is a signal (dealt: 2 of 29), too weak to call anything one. The refusals do not stop calls between works that share nothing.
EXPLORATORY, after the score, same data: the name proposes and shared company confirms. 1 shared slot 263 of 1189; 2 slots 90 of 237; 3 slots 60 of 136 (44%). Also short of the bar.
Limits: this is people's marking, so her own reading would do worse. Halves are short. "Other" counts every call wrong, though two documents can speak of one real thing; leaving them out still gives 29 of 53.
So nothing writes `penelope.standing`, and a reader of it rightly finds nothing. Untried: a text that itself says two things are one ("X, also called Y").
Run: `node eval/standing/run.mjs <CorefUD data folder> [corpus…]`; `EXPLORE=1` adds the exploratory marks.
