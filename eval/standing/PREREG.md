# Can she say that a thing in one work is a thing in another, with no spelling? (written before any score, 2026-12-28)
`organs/standing.mjs` is given links only (who fills which slot of which doing; every referent nameless, lent inside one work). It never sees a name, a form or a lemma of what fills a slot.
COMPANY = the slots a referent fills (`doing@role`). Two referents' tie = the sum, over slots both fill, of how surprising that slot is (log of all referents over those that fill it).
CALLED ONE only if each is the other's best, and the lead over the best rival, on either side, is larger than any lead found when the slots are dealt again inside each work (20 seeded deals).
A tie with a rival is silence. So two things listed together in one work are never called one with a third. Each pair is by itself: sameness never chains.
Data: CorefUD 1.3 public, train files, who-is-who by people (pronouns included): the CEILING, since her own reading is worse. For each corpus, by seed, up to 40 documents of 1,500+ words; each cut
 in the middle at a sentence end into two works. Links: a verb and its nsubj, obj, iobj, obl whose head word heads a marked mention.
 SAME work halves: the true mate exists for some. OTHER halves (this document's first with the next one's second): no true mate, every call is wrong.
Marks: right = calls between same-document halves that are one marked entity.
PASS: 30 or more calls over all corpora, 80% or more right among all calls (other-document calls counted as wrong), and right calls above those of the same rule on links whose fillers are dealt inside each half.
SILENT: fewer than 30 calls. FAIL otherwise. Reported beside it, not deciding: how many had a mate at all; the plain best match with no refusals; the same by spelling (head lemma), as what we are trying not to need.
