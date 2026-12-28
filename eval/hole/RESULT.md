# The hole: does a word mean the same in two sentences? (2026-12-28)

Take the word out of both sentences, embed what is left, compare. Data: [MCL-WiC](https://github.com/SapienzaNLP/mcl-wic) (Martelli and others, SemEval 2021 task 2), CC BY-NC 4.0. None of its text is in this repo. Rules were written before each scoring, except where it says otherwise.

| split | pairs | hole | nearby words | all other words, counted |
|---|---|---|---|---|
| 150 training pairs, where it was first seen (not a judged arm then) | 150 | 70.9% | 59.4% | |
| training pairs it had not met (REUSED by an earlier check) | 400 | 70.5% | 59.8% | 56.2% |
| English DEV, scored once, now SPENT | 1,000 | **70.2%** | 63.4% | 63.7% |

Half are "same", so guessing gives about 50%. Gain on DEV: 6.8 ± 3.7 points over nearby words. Embedder: nomic-embed-text, digest 0a109f422b47.

**Its doubt is honest.** DEV, looked at after scoring: said 13% on average, 18% were the same; said 45%, 53%; said 75%, 72%; said 90%, 92%. Speaking only when surest: 55% of pairs, 79.8% right; 29%, 88.9%; 14%, 92.8%.

**From the log.** The reader's word forms joined by spaces, in place of the raw text: 69.6% on 749 practice pairs (REUSED), the same as raw text on those pairs.

**Other languages.** One multilingual embedder (bge-m3), 100 DEV pairs each. How often a same pair scores above a different one (50% is chance): Arabic 65, Chinese 67, French 67, Russian 70, English 78 (fitted there). With the English line, 59.8% right over the four. The signal is there; the line does not carry. So they have no line here.

**What did not work**, each against its own control: the word's own ablation, plain and along its dictionary meanings (150 pairs, no gain shown); dictionary and WordNet hops; kāraka partners and neighbourhoods; borders from other languages; hand-marked uses. Two ants that try to refute "same" (a synonym that fits one sentence only; a shared role filled by unlike kinds) passed their mark, but kept no better pairs than asking the hole to be surer (75.4% against 76.9%, 198 pairs).

**Not shown:** two uses of different words; one referent rather than one meaning; other kinds of text; any other embedder. What doubt is bearable for a given use is not measured: the asker says it.
