# Can she meet something that is not words? (written 2026-12-24, before any score)
The owner: "Remember she can experience anything, like music." Her log so far keeps only sayings met. `organs/meets.mjs` lets her meet a run of events in any medium. It is handed marks and their addresses; it knows no medium.
**What she does.** Before each event she says how likely it was, from what she has met so far; then she meets it. The entry keeps the event, where it is, how unexpected it was (bits) and how far it moved her. What she expects is read back from those entries, so it lasts from one piece to the next and rests on what she met.
**Set by hand:** at most 4 events back; one pseudo-count at each step back; every mark the medium has is possible at the start (128 pitches).
**Material:** two public-domain works of J. S. Bach already on this Mac as MIDI (the first prelude of the Well-Tempered Clavier; the Goldberg aria). Pitch only, in order of onset, the lower first when two sound at once; length and loudness are left out. REUSED: earlier work here continued these same two files, so this shows that the wiring works on music, not anything new about music. The files are not put in this repository.
**Tests, each on both pieces:**
1. Order. Mean bits a note, against 200 shuffles of the same notes. Pass: fewer bits than all 200.
2. More than pairs. The same, against 200 reorderings that keep every count of which note follows which. Pass: fewer bits than at least 190.
3. Carrying over. Bits on the one piece after meeting the other, against meeting it after 200 shuffles of the other. Pass: fewer than at least 190. Both ways round, reported apart.
4. The same twice gives the same entries, and a second hearing surprises less than the first.
Any miss is reported as a miss. Not claimed whatever comes out: that she likes it, feels it, or hears sound; a MIDI file is a script, not a sound.

## Results (2026-12-24, REUSED material, one run of the plan as written)
| | prelude, 549 notes | aria, 418 notes |
|---|---|---|
| her surprise, bits a note | 3.537 | 6.337 |
| 1 same notes shuffled | 6.660, PASS (200 of 200) | 6.982, PASS (200 of 200) |
| 2 every pair count kept | 4.135, PASS (200 of 200) | 6.401, PASS (200 of 200) |
| 3 after the other piece | 3.709 against 3.601 after it shuffled, MISS (0 of 200) | 7.506 against 6.866, MISS (0 of 200) |
| 4 second hearing | 0.355, PASS | 0.289, PASS |
She comes to expect a piece while she hears it, and more than which note follows which. On the aria the second margin is thin (its best control was 6.337 too, to three places). Nothing carries over: having met the other piece made her worse than having met it shuffled, and worse than having met nothing. She learned the notes of that piece, not anything about pieces. A likely reason, not tested: a note is kept as its own mark, so the same turn begun on another note is new to her.
After the first run the writing was changed to put a whole piece on the log at once (one by one was slow), and two faults were mended: a wrong expectation in my own test, and the order in which her record gives the notes back. No score changed.
