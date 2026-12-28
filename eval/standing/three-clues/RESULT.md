# Three clues across whole works: no arm passes; support helps where it speaks, and it hardly ever speaks (2026-12-28)
Rule: PREREG.md (sha256 6f4925d9…), scored once. Split: DEV (public English GUM, 207 documents, people's marking: a ceiling). 2,964 true pairs over 240 pages. Full output: out.txt.

| arm | right | right, each page equal | true pairs found | verdict (95%, 95%, 25%) |
|---|---|---|---|---|
| name | 2044/2334 = 87.6% | 73.7% | 69.0% | FAIL |
| name + block | 1856/2033 = 91.3% | 82.4% | 62.6% | FAIL, on being right |
| name + support | 61/70 = 87.1% | 80.5% | 2.1% | FAIL |
| all three | 57/59 = 96.6% | 95.6% | 1.9% | FAIL, on finding too few |
| all three, support dealt | 175/195 = 89.7% | not taken | | control |

- SUPPORT earns its place by the rule as written, on 59 calls with 2 wrong. That is thin: 2 or fewer wrong would come up about one time in ten at the rate of name + block.
- It rarely speaks because it asks for the very same verb and relation in both works.
- Wrong calls of name + block, read by eye (40 of 63 kinds, no score changed). Some are the marking: "New York" linked to two pages for the city (26), "America" to two pages for the country (15). Counting those 41 as right gives 93.3%, still short.
  The rest are real: New York the state and the city, England and the United Kingdom, and above all names that are a role: president, university, senate, court, house, constitution. A role points to whoever holds it in that work.
- One language, one collection. The kinds are people's; hers would be worse.
Nothing writes `penelope.standing`.
