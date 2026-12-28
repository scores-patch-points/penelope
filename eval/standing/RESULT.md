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

## Found only afterwards: this had been tried (khora history, `575c6a31^:eval/meaning/`, October 2026)
- WEFT-IDENTITY.md, a claim's end against the things on one page, 28 mentions. Company only: the right thing came first in 7 of 28; as cancellation, 5 right of 11 "same" calls. The same finding as here: well above chance, far from usable.
  With the name as well: 13 right of 15 calls. A name proposes; company alone does not settle.
- PREREG.md runs 13 to 15, the page resolver with the alias rule (now Panini `reader/organs/coref.js`; `resolvePage` is on no live path). Names and aliases together, 95% needed, three unseen sets: 86.1%, 92.2%, 86.1%. FAIL each time.
  Aliases alone in run 13: 5 of 23. Fixes made from seen misses did not carry to the third set. It also leans on typed word lists and capital letters.
Neither compares two whole works. Still untried: name or stated alias proposes, company supports, a contradiction blocks, on whole works not scored before.
