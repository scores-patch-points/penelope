# Three clues across whole works: a name proposes, company supports, a contradiction blocks (written before any score, 2026-12-28)
Data: CorefUD 1.3 English GUM, train and dev, 207 whole documents. People linked things to Wikipedia pages; TRUTH = the same page. Only linked things on both sides are scored. Only the number of links was looked at before this was written.
Who is who inside a document, the kinds and the parses are people's: a CEILING for her own reading.
NAME: the lemmas (case folded, no determiner, punctuation or particle) of a whole mention headed by a PROPN. Two things in two documents are PROPOSED when they share a whole name.
BLOCK: (1) rival: either one has another proposed partner in the other document; (2) kind: the kinds people gave most often to each differ.
SUPPORT: they fill at least one same slot (verb lemma @ relation of nsubj, obj, iobj, obl).
Arms: name; name+block; name+support; all three; and all three with support taken from a randomly dealt linked thing of the same document (the control; seed 20261228, mean of 20 deals).
Score: right among calls; found among all true pairs; also each page weighted equally, since United_States alone has 1,275 pairs.
PASS for an arm: 95% right by both weightings, and 25% or more of true pairs found. Support EARNS ITS PLACE only if it is right more often than name+block by both weightings, and more often than its control.
Also listed: every wrong call of name+block by type, up to 40, read by eye, to say whether the marking or the rule is wrong; the score is not changed by that reading.
Scored once.
