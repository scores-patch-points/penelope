# RF-1 RESULTS — does competency, learned, decide what a statement needs?

Split: FRESH (seed 20261129, vocabulary disjoint from dev). 280 statements, 340 gold items. Read by khora readDocument (rows) -> toEot -> janus reasoning-flow.js.

| prediction | held | detail |
|---|---|---|
| Q1 competency without learning: single-sense multi-cue readings are right cold as often as trained | HELD | COLD 107/120, TRAINED 107/120 |
| Q2 cold, a one-cue reading is never decided: every contested item is contested or missing | HELD | COLD right 0/220 |
| Q3 learning by context beats the shuffled null on contested items (McNemar p < 0.05) | HELD | {"aOnly":36,"bOnly":0,"p":1.4551915228366858e-11} |
| Q4 learned competency beats the preset first sense on contested items (McNemar p < 0.05) | HELD | {"aOnly":84,"bOnly":21,"p":2.0785234804172304e-10} |
| Q5 the contested rate falls from cold to trained | HELD | COLD 208, TRAINED 41 |
| Q6 nesting is found: every nested statement's outer reading takes the clause the inner reading lives in | **FALSIFIED** | 32/40 |

| arm | all right | contested items right (Wilson 95%) | single-sense multi-cue right | contested left | cue missing |
|---|---|---|---|---|---|
| COLD | 107/340 | 0/220 (0.000–0.017) | 107/120 | 208 | 25 |
| TRAINED | 274/340 | 167/220 (0.698–0.811) | 107/120 | 41 | 25 |
| SHUFFLED | 238/340 | 131/220 (0.529–0.658) | 107/120 | 41 | 25 |
| PRESET | 221/340 | 104/220 (0.408–0.539) | 117/120 | 0 | 25 |

| family | COLD | TRAINED | SHUFFLED | PRESET |
|---|---|---|---|---|
| WHILE_C | 0/20 | 20/20 | 20/20 | 0/20 |
| SINCE_C | 0/40 | 40/40 | 40/40 | 20/40 |
| KNOW | 20/20 | 20/20 | 20/20 | 20/20 |
| SAYBEC | 27/40 | 27/40 | 27/40 | 37/40 |
| MUST_O | 0/20 | 20/20 | 20/20 | 0/20 |
| GEN | 0/20 | 4/20 | 4/20 | 4/20 |
| BELIEVE | 20/40 | 40/40 | 40/40 | 40/40 |
| MUST_E | 0/20 | 20/20 | 0/20 | 20/20 |
| WHILE_T | 0/20 | 7/20 | 7/20 | 20/20 |
| CF | 20/20 | 20/20 | 20/20 | 20/20 |
| MAY_P | 0/20 | 20/20 | 20/20 | 0/20 |
| SINCE_T | 0/20 | 4/20 | 0/20 | 0/20 |
| IND | 20/20 | 20/20 | 20/20 | 20/20 |
| MAY_E | 0/20 | 12/20 | 0/20 | 20/20 |

Nesting (TRAINED): 32/40. Shapes learned on dev: 73. Degraded reads (pharos-marked): dev 39, fresh 36; fresh statements the reader cut in two: 0.
