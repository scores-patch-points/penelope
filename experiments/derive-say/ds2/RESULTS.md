# DS-2 results — derive-say on branching premises, declared transitive (EXPLORATORY, generated fixtures, nothing held out)

Stamp `2026-11-28T22:01:36.069Z`; PREREG sha256 `7c0530ca020cb540f5b3514a0b2f1f1345712706e52593302f840409dec007a3`, organ `5f49049a6b978eb1309f85e1da89607d101bf64fee96b2f6d4bd2b86709fa7f7`, run `a973a958240a73122d1126f14c03b4f0fb1bd0d34bf226e2a5b2339dcc2eee60`.
Run at 2026-11-28T22:01:42.283Z. Seed 20261129. 300 fixtures. Generator rejected 11 candidate names the reader's prior had seen. Written by `run.mjs`; not edited.

| prediction | measured | verdict |
|---|---|---|
| Q1 soundness, S ⊆ C | 300/300 [0.9874, 1] | HELD |
| Q2 completeness on READABLE fixtures, S = C | 282/282 [0.9866, 1] | HELD |
| Q3 no READABLE fixture vetoed (count vetoed) | 0/282 [0, 0.0134] | HELD |
| Q4 net new | 300/300 [0.9874, 1] | HELD |
| Q5 no giver says nothing | 300/300 [0.9874, 1] | HELD |
| Q6 model requests | 0 | HELD |
| Q7 permuted premises move the said set (both arms fully read, closure moves) | 171/172 [0.9678, 0.999] | FALSIFIED |
| Q8 a multi-path pair is said once (count of fixtures with a duplicated sentence) | 0/300 [0, 0.0126] | HELD |

## Reported, no bar
- non-empty closure 196/300 [0.5978, 0.7049]; READABLE 282/300 [0.9072, 0.9617]; mean sentences said 1.36; deepest product 2 hops; fixtures with a multi-path pair 76.
- Refusals by type (REAL arm): {"not_binary":26,"unreadable":4}.

## Examples (REAL arm)
- premises: “Nukel followed Kelvelbla.” “Nukel followed Lobladun.” “Lobladun followed Zorquen.” “Kelvelbla followed Zorquen.”
  said: “Nukel followed Zorquen.”
- premises: “Velmar succeeded Lomo.” “Ikelzor succeeded Lomo.” “Wenthi succeeded Lomo.” “Blakel succeeded Lomo.” “Ikelzor succeeded Wenthi.” “Ifamar succeeded Wenthi.” “Ifamar succeeded Velmar.”
  said: “Ifamar succeeded Lomo.”
- premises: “Lothilo followed Momarkel.” “Veltra followed Momarkel.” “Lothilo followed Peltrabla.” “Thigorsul followed Lothilo.” “Thigorsul followed Veltra.”
  said: “Thigorsul followed Momarkel.” “Thigorsul followed Peltrabla.”
- premises: “Logor succeeded Dunzorthi.” “Skakel succeeded Keltrakel.” “Skakel succeeded Logor.” “Keltrakel succeeded Dunzorthi.”
  said: “Skakel succeeded Dunzorthi.”
- premises: “Nuwentra succeeded Quenithi.” “Marfa succeeded Pelipel.” “Ibla succeeded Quenithi.” “Thisulfa succeeded Nuwentra.” “Thisulfa succeeded Pelipel.” “Pelipel succeeded Itra.” “Thisulfa succeeded Ibla.” “Quenithi succeeded Itra.”
  said: “Ibla succeeded Itra.” “Marfa succeeded Itra.” “Nuwentra succeeded Itra.” “Thisulfa succeeded Itra.” “Thisulfa succeeded Quenithi.”
- premises: “Gorloquen succeeded Skaskakel.” “Rigor succeeded Gorloquen.” “Gorloquen succeeded Thilosul.” “Nuthi succeeded Thilosul.” “Gorloquen succeeded Nuthi.”
  said: “Rigor succeeded Nuthi.” “Rigor succeeded Skaskakel.” “Rigor succeeded Thilosul.”

## Refusals, an excerpt
- “Wenifa succeeded Gorskamo.” “Rifa succeeded Motra.” “Nudunzor succeeded Gorskamo.” “Rifa succeeded Vello.”
  [{"type":"not_binary","index":2,"why":"the clause has no subject and object pair"}]
- “Skanu succeeded Nulotra.” “Pelivel succeeded Nulotra.” “Thiweni succeeded Pelivel.” “Pelivel succeeded Skanu.” “Wenwen succeeded Skanu.” “Duntrasul succeeded Nulotra.”
  [{"type":"not_binary","index":4,"why":"the clause has no subject and object pair"}]
- “Zorri succeeded Kelthimo.” “Kelthimo succeeded Quenmo.” “Quenmo succeeded Blari.” “Zorri succeeded Quenmo.”
  [{"type":"not_binary","index":2,"why":"the clause has no subject and object pair"}]
- “Blagori followed Gorfavel.” “Blagori followed Vello.” “Nukel followed Gorfavel.” “Vello followed Skapelbla.”
  [{"type":"not_binary","index":3,"why":"the clause has no subject and object pair"}]

Per-fixture rows: `results.json`. Limits: ../PREREG.md §0 and §6.
