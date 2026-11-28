# DS-1 results — derive-say (EXPLORATORY, generated fixtures, nothing held out)

Stamp `2026-11-28T21:58:53.873Z`; PREREG sha256 `5795b1d30a1880552494fac1df510dc96914c17e4b690bba947972734db7b5f0`, organ `e3a6950cd6db58169a99ec26f1dde60833e47245f7617c64f04212ff7c77c214`, run `3f48b1336d54e4e95fc2b97ae7fbfb952060776e51acedea3973e3f809eac999`.
Run at 2026-11-28T21:59:02.092Z. Seed 20261128. 400 fixtures (200 chain, 200 branch). Generator rejected 16 candidate names the reader's prior had seen. Written by `run.mjs`; not edited.

| prediction | measured | verdict |
|---|---|---|
| P1 soundness, S ⊆ C, all fixtures | 400/400 [0.9905, 1] | HELD |
| P2 net new, no said sentence is a premise's | 400/400 [0.9905, 1] | HELD |
| P3 no giver says nothing | 400/400 [0.9905, 1] | HELD |
| P4 CHAIN: permuted premises move the said set (where the closure moves) | 199/200 [0.9722, 0.9991] | FALSIFIED |
| P5 model requests over the whole run | 0 | HELD |
| P6 chain, READABLE fixtures, S = C | 192/192 [0.9804, 1] | HELD |
| P7 branch shortfall not explained by veto or unreadable | 0 fixtures | HELD |

## Reported, no bar
- CHAIN: readable 192/200 [0.9231, 0.9796]; S = C over ALL fixtures 192/200 [0.9231, 0.9796]; mean sentences said 6.93; deepest product (hops) 3.
- BRANCH: readable 186/200 [0.8859, 0.9578]; vetoed 161/200 [0.7446, 0.8539]; S = C over readable 76/186 [0.3405, 0.4804]; sound 200/200 [0.9812, 1]; mean said 0.
- PERMUTED arm, BRANCH (reported, both arms expected vetoed): said set moves where the closure moves 3/116 [0.0088, 0.0733].
- PERMUTED arm (400 permutable, 0 not): sound against its own closure 400/400 [0.9905, 1]; complete 179/400 [0.3995, 0.4965].
- Refusals by type (REAL arm, all fixtures): {"not_binary":35,"vetoed":161,"unreadable":1}.

## Examples (chain, REAL arm)
- premises: “Thimarnu succeeded Mobla.” “Nusulska succeeded Gorbla.” “Gorbla succeeded Thimarnu.” “Mobla succeeded Gornuvel.”
  said: “Gorbla succeeded Gornuvel.” “Gorbla succeeded Mobla.” “Nusulska succeeded Gornuvel.” “Nusulska succeeded Mobla.” “Nusulska succeeded Thimarnu.” “Thimarnu succeeded Gornuvel.”
- premises: “Imarsul followed Pelritra.” “Kelnu followed Imarsul.” “Ridun followed Lothi.” “Pelritra followed Ridun.”
  said: “Imarsul followed Lothi.” “Imarsul followed Ridun.” “Kelnu followed Lothi.” “Kelnu followed Pelritra.” “Kelnu followed Ridun.” “Pelritra followed Lothi.”
- premises: “Gormo succeeded Ikello.” “Suli succeeded Fatrakel.” “Fatrakel succeeded Velfa.” “Velfa succeeded Mowenwen.” “Rigor succeeded Gormo.” “Ikello succeeded Suli.”
  said: “Fatrakel succeeded Mowenwen.” “Rigor succeeded Ikello.” “Suli succeeded Mowenwen.” “Suli succeeded Velfa.”
- premises: “Velpelzor followed Kelvelgor.” “Pelzorbla followed Quengor.” “Quengor followed Velpelzor.” “Kelvelgor followed Gormosul.”
  said: “Pelzorbla followed Gormosul.” “Pelzorbla followed Kelvelgor.” “Pelzorbla followed Velpelzor.” “Quengor followed Gormosul.” “Quengor followed Kelvelgor.” “Velpelzor followed Gormosul.”
- premises: “Kelskakel succeeded Skatra.” “Skatra succeeded Rinumar.” “Rinumar succeeded Quengormo.” “Quengormo succeeded Blanuzor.”
  said: “Kelskakel succeeded Quengormo.” “Kelskakel succeeded Rinumar.” “Skatra succeeded Quengormo.”
- premises: “Pelthinu followed Gorvelnu.” “Nuthi followed Pelthinu.” “Marnuska followed Nuthi.”
  said: “Marnuska followed Gorvelnu.” “Marnuska followed Pelthinu.” “Nuthi followed Gorvelnu.”

## Refusals, an excerpt
- (chain) “Gormo succeeded Ikello.” “Suli succeeded Fatrakel.” “Fatrakel succeeded Velfa.” “Velfa succeeded Mowenwen.” “Rigor succeeded Gormo.” “Ikello succeeded Suli.”
  [{"type":"not_binary","index":5,"why":"the clause has no subject and object pair"}]
- (chain) “Kelskakel succeeded Skatra.” “Skatra succeeded Rinumar.” “Rinumar succeeded Quengormo.” “Quengormo succeeded Blanuzor.”
  [{"type":"not_binary","index":3,"why":"the clause has no subject and object pair"}]
- (chain) “Itraska succeeded Loska.” “Quenwen succeeded Lozorkel.” “Kelvel succeeded Quenquen.” “Loska succeeded Kelvel.” “Quenquen succeeded Gorquennu.” “Gorquennu succeeded Quenwen.”
  [{"type":"not_binary","index":1,"why":"the clause has no subject and object pair"},{"type":"not_binary","index":4,"why":"the clause has no subject and object pair"}]
- (chain) “Sullo succeeded Marquen.” “Marquen succeeded Nunu.”
  [{"type":"not_binary","index":0,"why":"the clause has no subject and object pair"}]

Per-fixture rows: `results.json`. What this does not show: PREREG §0 and §6.
