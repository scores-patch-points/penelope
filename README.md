# Penelope

// Handle: Penelope — after the weaver who wove by day and unweaved by
// night: the build assembles the fold, the falsification unweaves what
// does not verify, every night, on the record.

The autonomous app pipeline: a user describes an app in plain words, and
the system remembers (library), derives (box), gets (hunt), and asks the
local mouth only for what none of those can say — usually nothing.

On main today: `organs/` and `spine/`. An Elinor instance enters by her `organs/`, on its one log. Most of this page is older than that.

## No wrong door
This repo is one part of Elinor. No repo holds her, and no part runs alone as her.
- **To get, start or talk with her:** the hub, `scores-patch-points/elinor` (private). Follow its README. Do not put the parts together by hand.
- **To read a text:** the one reader, `readDocument` in `reader/reading.js` of [Panini](https://github.com/scores-patch-points/Panini). No dictionary, no read.
- **To add work:** [the map](https://github.com/scores-patch-points/scores-patch-points) says which repo. Parts never call each other: they write to the instance's one log, Pharos.

## Public generation API
**Old: not on main.** `organs/generation/api.mjs`, the gym server and the mouth server (`:11439`) are not on main. Not the way to Elinor. Hub: scores-patch-points/elinor (private). Reader: readDocument, reader/reading.js, scores-patch-points/Panini. Map: scores-patch-points/scores-patch-points.

All artifact generation should enter through Penelope's artifact-neutral API.
The HTTP contract is `POST /api/weave` with an `intent` (or an `artifact`), on
either server that carries it (the gym server and the mouth server, `:11439`);
both hand the body to `weave()` in `organs/generation/api.mjs`:

```json
{
  "intent": "Describe the thing to produce",
  "artifact": "code",
  "constraints": {},
  "context": {},
  "verification": {},
  "model": "gemma2:2b",
  "noModel": false,
  "output": null
}
```

The response is `Weaving@1`: artifact bytes, materialization, verification
verdict, provenance/EOT evidence, and repair scars. The built-in artifact kinds
are `code`, `code-fix`, `text` (`prose` is its alias) and `overview`, each
loaded on demand; `code-agent` is the robust coding pipeline and answers with
its own record, `CodePipeline@1` (verdict, scars, provenance and a digest), not
`Weaving@1`. Registering a new adapter adds a medium without creating a second
orchestration engine. Unsupported media are returned as explicit gaps; Penelope
does not guess an adapter.

`noModel: true` walls every model door: a unit that reaches the mouth stage is
recorded as `model-required` and left unresolved, never drawn. A kind whose
sibling checkout (khora, janus) is absent answers with a typed gap whose `code`
is `<repo>-absent` and whose `looked` names the path it tried.

The lower-level `POST /api/generate` remains the raw draw door. It is not the
artifact-generation API. A `POST /api/weave` body with neither `intent` nor
`artifact` reaches the specialized build/classification workflow (the legacy
loom), kept for its banked classes while its migration is staged.

## The tapestry — how generation works now
**Old: not on main.** `gym/`, `TAPESTRY.md` and `GLAUCA-EOT.md` are not on main.

Kept true by `node gym/check-tapestry.mjs` (source: [TAPESTRY.md](TAPESTRY.md);
history and the evidence for every thread: [GLAUCA-EOT.md](GLAUCA-EOT.md),
append-only, always revisable).

<!-- tapestry:begin -->
```text
╔════════════════════════════════════════════════════════════════════════════╗
║░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒║
║                                                                            ║
║  ,___,                                                                     ║
║  {o,o}      P E N E L O P E                                                ║
║  /)__)      ◇ 2026-10-05 ◇                                                 ║
║  -"-"-      ■ □ ·                                                          ║
║                                                                            ║
╠═[ ∘ ◆ ◈ ]══════════════════════════════════════════════════════════════════╣
║                                     ∅                                      ║
║  ◈ ↓ ∘                                                              ∘ ↑ ◈  ║
║                              ◦◦◦◦◦◦◦·◦◦◦◦◦◦◦                               ║
║                  ↬     ◦◦◦◦◦◦               ◦◦◦◦◦◦     ○                   ║
║                     ◦◦◦                           ◦◦◦                      ║
║                  ◦◦■                                 ·◦◦                   ║
║                 ◦◦            ◦◦◦◦◦◦■◦◦◦◦◦◦            ◦◦                  ║
║              ◦◦◦          ◦◦◦◦◦           ◦◦◦◦◦          ◦◦◦               ║
║              ◦         ◦◦■                     □◦◦         ◦               ║
║             ◦         ◦◦                         ◦◦◦        ◦              ║
║            ◦        ◦◦          ◦◦◦◦■◦◦◦◦          ◦◦        ◦             ║
║       ⊨   ■◦        ◦        ◦◦·◦       ◦■◦◦        ◦        ◦■   ●        ║
║           ◦        ■        ■◦             ◦■        ■        ◦            ║
║           ◦        ◦        ◦       ◇       ◦        ◦        ◦            ║
║           ◦        ◦        ◦◦             ◦◦        ◦        ◦            ║
║           ◦◦        ◦        ▫◦◦◦       ◦◦◦■        ◦        ◦◦            ║
║            ◦        ◦◦          ◦■◦◦∘◦◦■◦          ◦◦        ◦             ║
║             ◦        ■◦◦                         ◦◦■        ◦              ║
║              ◦         ◦◦◦                     ◦◦◦         ◦               ║
║           =  ■◦◦          ◦◦◦◦◦           ◦◦◦◦◦          ◦◦·  |            ║
║                 ◦◦            ■◦◦◦◦◦◆◦◦◦◦◦■            ◦◦                  ║
║                  ◦◦◦                                 ◦◦◦                   ║
║                     ◦◦◦                           ◦◦◦                      ║
║                        ◦◦◦◦■◦               ◦·◦◦◦◦                         ║
║                              ◦◦◦◦◦◦◦◈◦◦◦◦◦◦◦                               ║
║                           △                   →                            ║
║                                                                            ║
╠═[ ∅ ○ ● | → △ = ⊨ ↬ ]══════════════════════════════════════════════════════╣
║     ╳      ∅ ∩∃  ∘■ ◆■ ◈·                                                  ║
║   ╱   ╲    ○ ≈∃  ∘■ ◆□ ◈·   ■VDF∘                                          ║
║ ╲       ╱  ● ∪∃  ∘■ ◆■ ◈■   ■RDU◆ ■HNT∘ ■MTH◆                              ║
║   ╲   ╱    | ∩⊞  ∘■ ◆■ ◈·   ■SNP◆                                          ║
║     ╳      → ≈⊞  ∘■ ◆■ ◈·   ■FLD◆                                          ║
║   ╱   ╲    △ ∪⊞  ∘■ ◆■ ◈■   ■SEL◈ ■EOT◆                                    ║
║  ╲     ╱   = ∩∀  ∘▫ ◆■ ◈■   ■STL◆                                          ║
║   ╲   ╱    ⊨ ≈∀  ∘■ ◆■ ◈■   ■PRB◆ ■TST◆                                    ║
║     ╳      ↬ ∪∀  ∘· ◆■ ◈■   ■SPR◆                                          ║
║                                                                            ║
║  VDF › RDU › STL › ( FLD ∨ HNT ∨ MTH ) › SNP › PRB ↺ SPR › TST › SEL › EOT ║
║  ≣ t=0.475 p=0.026 n=20000                                                 ║
║                                                                            ║
╠═[ ◀ ▲ ▶ ]══════════════════════════════════════════════════════════════════╣
║  ┌────┬─────────────────────┬─────────────────────┬─────────────────────┐  ║
║  │ ◀  │          ∩          │          ≈          │          ∪          │  ║
║  ├────┼─────────────────────┼─────────────────────┼─────────────────────┤  ║
║  │ ∃  │ ∅ ∩∃                │ ○ ≈∃                │ ● ∪∃                │  ║
║  │    │ ■GAP ■NLB ·KNL ■EVO │ ■VDF □LOK ·KOE □TGR │ ■RDU ■HNT ■MTH ■CHT │  ║
║  │    │                     │ ·SCR ·KIN ■WMK      │ ■ADC ■ADP □CDB ·PAG │  ║
║  │    │                     │                     │ ·VOC ■PYT ■SIX ■NLG │  ║
║  │    │                     │                     │ ■SBF                │  ║
║  ├────┼─────────────────────┼─────────────────────┼─────────────────────┤  ║
║  │ ⊞  │ | ∩⊞                │ → ≈⊞                │ △ ∪⊞                │  ║
║  │    │ ■SNP ■DOR ·TER ■WSN │ ■FLD ■DTF ■ADM ·NET │ ■SEL ■EOT ■BLD ■ASK │  ║
║  │    │                     │ ■WND ■AGD ■AGC ■GDR │ ■TAP ■LIB □TKB □BPG │  ║
║  │    │                     │                     │ ·HOR ·LFL ·SWT ■CCL │  ║
║  │    │                     │                     │ ■OVW ■CPL ■GDC ■DSY │  ║
║  │    │                     │                     │ ■STG ■ESS ■POD ■WPG │  ║
║  │    │                     │                     │ ■FLN ■WRT ■MJS      │  ║
║  ├────┼─────────────────────┼─────────────────────┼─────────────────────┤  ║
║  │ ∀  │ = ∩∀                │ ⊨ ≈∀                │ ↬ ∪∀                │  ║
║  │    │ ■STL ■CUB ■LAW ■GLA │ ■PRB ■TST ■CGT ■BHC │ ■SPR ■BOX ·RSM ·DEM │  ║
║  │    │ ·GAT ·STM ■RSR ·STR │ ■FRS ■LDR ■NBK ·RUT │ ■SLF ■FCL ■WBL ■TLS │  ║
║  │    │ ■FAP ■HMA ■ANC      │ □GAR □PTH ·MAR ·VIS │ ■KTL ■ETR ■RFR ■SHF │  ║
║  │    │                     │ ·APO ·ANS ·POL ·CRV │                     │  ║
║  │    │                     │ ■CFX ■VRF ■ESC ■WNB │                     │  ║
║  │    │                     │ ■WRP ■MND ■EQV ■SMV │                     │  ║
║  │    │                     │ ■PVD ■TXV ■FRV ■AWG │                     │  ║
║  │    │                     │ ■ARS □UDL □LAG □LBD │                     │  ║
║  │    │                     │ □LCB □LCD □LEN □LHM │                     │  ║
║  │    │                     │ □LIM □LLD □LMO □LOG │                     │  ║
║  │    │                     │ □LPS □LQA □LRR □LRS │                     │  ║
║  │    │                     │ □LTP □LWK □LWP □LWV │                     │  ║
║  │    │                     │ ■AGS ■LDG ■RRT      │                     │  ║
║  └────┴─────────────────────┴─────────────────────┴─────────────────────┘  ║
║  ┌────┬─────────────────────┬─────────────────────┬─────────────────────┐  ║
║  │ ▲  │          ∘          │          ◆          │          ◈          │  ║
║  ├────┼─────────────────────┼─────────────────────┼─────────────────────┤  ║
║  │ ∃  │ ∃∘                  │ ∃◆                  │ ∃◈                  │  ║
║  │    │ ■VDF ■HNT ■NLB ■SIX │ ■RDU ■MTH ■GAP ■CHT │ ■ADC ■ADP □CDB ·PAG │  ║
║  │    │ ■WMK ■SBF           │ □LOK ·KOE □TGR ·SCR │ ·KIN ·KNL           │  ║
║  │    │                     │ ·VOC ■EVO ■PYT ■NLG │                     │  ║
║  ├────┼─────────────────────┼─────────────────────┼─────────────────────┤  ║
║  │ ⊞  │ ⊞∘                  │ ⊞◆                  │ ⊞◈                  │  ║
║  │    │ ■DOR ■ADM ■LIB      │ ■FLD ■SNP ■EOT ■DTF │ ■SEL ■BLD ■ASK ■TAP │  ║
║  │    │                     │ □TKB ·HOR ·SWT ■WND │ □BPG ·LFL ·TER ·NET │  ║
║  │    │                     │ ■AGD ■WSN ■AGC ■GDR │ ■CCL ■OVW ■CPL ■GDC │  ║
║  │    │                     │ ■STG ■ESS ■POD ■WRT │ ■DSY ■WPG ■FLN      │  ║
║  │    │                     │ ■MJS                │                     │  ║
║  ├────┼─────────────────────┼─────────────────────┼─────────────────────┤  ║
║  │ ∀  │ ∀∘                  │ ∀◆                  │ ∀◈                  │  ║
║  │    │ ■FRS ·RSM ·APO      │ ■STL ■PRB ■SPR ■TST │ ■CGT ■CUB ■LDR ■BOX │  ║
║  │    │                     │ ■BHC ·RUT □GAR ·MAR │ ■NBK ■LAW ■GLA ·GAT │  ║
║  │    │                     │ ·VIS ·POL ■CFX ■VRF │ ·DEM □PTH ·ANS ·CRV │  ║
║  │    │                     │ ■ESC ■MND ■EQV ■SMV │ ·STM ■RSR ·STR ■FAP │  ║
║  │    │                     │ ■PVD ■TXV ■FRV ■ETR │ ■SLF ■HMA ■WNB ■FCL │  ║
║  │    │                     │ ■RFR ■SHF ■AWG ■ARS │ ■WBL ■WRP ■TLS ■KTL │  ║
║  │    │                     │ ■ANC ■AGS           │ □UDL □LAG □LBD □LCB │  ║
║  │    │                     │                     │ □LCD □LEN □LHM □LIM │  ║
║  │    │                     │                     │ □LLD □LMO □LOG □LPS │  ║
║  │    │                     │                     │ □LQA □LRR □LRS □LTP │  ║
║  │    │                     │                     │ □LWK □LWP □LWV ■LDG │  ║
║  │    │                     │                     │ ■RRT                │  ║
║  └────┴─────────────────────┴─────────────────────┴─────────────────────┘  ║
║  ┌────┬─────────────────────┬─────────────────────┬─────────────────────┐  ║
║  │ ▶  │          ∘          │          ◆          │          ◈          │  ║
║  ├────┼─────────────────────┼─────────────────────┼─────────────────────┤  ║
║  │ ∩  │ ∩∘                  │ ∩◆                  │ ∩◈                  │  ║
║  │    │ ■NLB ■DOR           │ ■STL ■SNP ■GAP ■WSN │ ■CUB ■LAW ■GLA ·GAT │  ║
║  │    │                     │ ■EVO ■ANC           │ ·TER ·KNL ·STM ■RSR │  ║
║  │    │                     │                     │ ·STR ■FAP ■HMA      │  ║
║  ├────┼─────────────────────┼─────────────────────┼─────────────────────┤  ║
║  │ ≈  │ ≈∘                  │ ≈◆                  │ ≈◈                  │  ║
║  │    │ ■VDF ■FRS ■ADM ·APO │ ■FLD ■PRB ■TST ■DTF │ ■CGT ■LDR ■NBK □PTH │  ║
║  │    │ ■WMK                │ ■BHC □LOK ·KOE ·RUT │ ·ANS ·CRV ·KIN ·NET │  ║
║  │    │                     │ □GAR □TGR ·MAR ·VIS │ ■WNB ■WRP □UDL □LAG │  ║
║  │    │                     │ ·SCR ·POL ■WND ■AGD │ □LBD □LCB □LCD □LEN │  ║
║  │    │                     │ ■AGC ■CFX ■GDR ■VRF │ □LHM □LIM □LLD □LMO │  ║
║  │    │                     │ ■ESC ■MND ■EQV ■SMV │ □LOG □LPS □LQA □LRR │  ║
║  │    │                     │ ■PVD ■TXV ■FRV ■AWG │ □LRS □LTP □LWK □LWP │  ║
║  │    │                     │ ■ARS ■AGS           │ □LWV ■LDG ■RRT      │  ║
║  ├────┼─────────────────────┼─────────────────────┼─────────────────────┤  ║
║  │ ∪  │ ∪∘                  │ ∪◆                  │ ∪◈                  │  ║
║  │    │ ■HNT ■LIB ·RSM ■SIX │ ■RDU ■MTH ■SPR ■EOT │ ■SEL ■BOX ■BLD ■ASK │  ║
║  │    │ ■SBF                │ ■CHT □TKB ·HOR ·SWT │ ■ADC ■ADP ■TAP □CDB │  ║
║  │    │                     │ ·VOC ■PYT ■STG ■ESS │ □BPG ·PAG ·DEM ·LFL │  ║
║  │    │                     │ ■POD ■NLG ■ETR ■RFR │ ■CCL ■OVW ■CPL ■GDC │  ║
║  │    │                     │ ■SHF ■WRT ■MJS      │ ■DSY ■SLF ■FCL ■WBL │  ║
║  │    │                     │                     │ ■WPG ■TLS ■KTL ■FLN │  ║
║  └────┴─────────────────────┴─────────────────────┴─────────────────────┘  ║
╠═[ ↑ ↓ ]════════════════════════════════════════════════════════════════════╣
║ ↑ 4  ■NLB∅∘ ■CUB=◈ ■LDR⊨◈ ■BOX↬◈ ■LAW=◈ ■GLA=◈ ■TAP△◈ ■LIB△∘ ·DEM↬◈        ║
║ │    ·KNL∅◈ ·STM=◈ □UDL⊨◈ □LAG⊨◈ □LBD⊨◈ □LCB⊨◈ □LCD⊨◈ □LEN⊨◈ □LHM⊨◈        ║
║ │    □LIM⊨◈ □LLD⊨◈ □LMO⊨◈ □LOG⊨◈ □LPS⊨◈ □LQA⊨◈ □LRR⊨◈ □LRS⊨◈ □LTP⊨◈        ║
║ │    □LWK⊨◈ □LWP⊨◈ □LWV⊨◈                                                  ║
║ │ 3  ■CHT●◆ ■BLD△◈ ■NBK⊨◈ ■DOR|∘ ■ASK△◈ ■ADM→∘ ·PAG●◈ ·LFL△◈ ·TER|◈        ║
║ │    □TGR○◆ □PTH⊨◈ ·APO⊨∘ ■AGS⊨◆ ■SBF●∘ ■RRT⊨◈                             ║
║ │ 2  ■TST⊨◆ ■SEL△◈ ■EOT△◆ ■CGT⊨◈ ■DTF→◆ ■BHC⊨◆ ■FRS⊨∘ □CDB●◈ □BPG△◈        ║
║ │    ·RSM↬∘ ·GAT=◈ ·RUT⊨◆ ·VIS⊨◆ ·ANS⊨◈ ·CRV⊨◈ ·SWT△◆ ■WND→◆ ■AGD→◆        ║
║ │    ■CCL△◈ ■WSN|◆ ■RSR=◈ ·STR=◈ ·VOC●◆ ■OVW△◈ ■WNB⊨◈ ■FCL↬◈ ■WBL↬◈        ║
║ │    ■WPG△◈ ■WRP⊨◈ ■MND⊨◆ ■TLS↬◈ ■KTL↬◈                                    ║
║ │ 1  ■VDF○∘ ■RDU●◆ ■STL=◆ ■FLD→◆ ■HNT●∘ ■SNP|◆ ■PRB⊨◆ ■GAP∅◆ ■ADC●◈        ║
║ │    ■ADP●◈ □TKB△◆ □LOK○◆ ·HOR△◆ ·KOE○◆ ·MAR⊨◆ ·SCR○◆ ·POL⊨◆ ·KIN○◈        ║
║ │    ·NET→◈ ■AGC→◆ ■CFX⊨◆ ■CPL△◈ ■EVO∅◆ ■FAP=◈ ■GDC△◈ ■DSY△◈ ■GDR→◆        ║
║ │    ■PYT●◆ ■SLF↬◈ ■STG△◆ ■VRF⊨◆ ■SIX●∘ ■HMA=◈ ■ESS△◆ ■POD△◆ ■ESC⊨◆        ║
║ │    ■NLG●◆ ■WRT△◆ ■MJS△◆ ■LDG⊨◈                                           ║
║ ↓ 0  ■MTH●◆ ■SPR↬◆ □GAR⊨◆ ■WMK○∘ ■EQV⊨◆ ■SMV⊨◆ ■PVD⊨◆ ■TXV⊨◆ ■FRV⊨◆        ║
║ │    ■ETR↬◆ ■RFR↬◆ ■SHF↬◆ ■AWG⊨◆ ■ARS⊨◆ ■ANC=◆ ■FLN△◈                      ║
╠═[ ▫ ■ ]════════════════════════════════════════════════════════════════════╣
║   ∅     ▫ ▫ ▫ ▫ ▫ ▫                                                        ║
║   ≡∨↻∨●  ≡ ≡ ↻ ● ✗ ▫                                                       ║
║   △     ■ ■ ■ ■ ▫ ▫                                                        ║
║                                                                            ║
║░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒║
╚════════════════════════════════════════════════════════════════════════════╝
```

<details><summary>⟨⟩</summary>

```text
╔═[ ⟨⟩ ]═════════════════════════════════════════════════════════════════════╗
║  o/=organs/ g/=gym/ l/=ladder/ a/=apps/ E7/=../khora/native/               ║
║  SP/=../khora-screenshot-pipeline/native/ ER7/=../khora/                   ║
║  LP/=../Zenodotus/ FOLD/=../the-fold/                                      ║
║  X/=experiments/zero-overlap/referent/                                     ║
║                                                                            ║
║■ ░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒      ║
║■VDF 1 ○∘ ‡ void                                                            ║
║     @ o/generation/engine.mjs E7/organs/void-holarchy.js GL-EN-10 GL-EN-16 ║
║■RDU 1 ●◆ § read                                                            ║
║     @ o/generation/engine.mjs GL-EN-10                                     ║
║■STL 1 =◆ ‡ settle                                                          ║
║     @ o/generation/adapters/code.mjs GL-EN-08                              ║
║■FLD 1 →◆ ‡ field                                                           ║
║     @ o/generation/engine.mjs GL-EN-02 GL-EN-03                            ║
║■HNT 1 ●∘ § hunt                                                            ║
║     @ o/generation/engine.mjs GL-EN-04 GL-EN-23                            ║
║■MTH 0 ●◆ § mouth                                                           ║
║     @ o/generation/engine.mjs GL-EN-05 GL-LD-05 GL-CH-05 o/mouth.mjs       ║
║     @ o/mouth.test.mjs GL-RT-06                                            ║
║■SNP 1 |◆ § snip                                                            ║
║     @ o/generation/adapters/code.mjs GL-EN-09 GL-RT-02 o/snip-cite.mjs     ║
║■PRB 1 ⊨◆ § probe                                                           ║
║     @ o/generation/engine.mjs GL-EN-07 GL-CD-11                            ║
║■SPR 0 ↬◆ § spiral                                                          ║
║     @ o/generation/engine.mjs GL-EN-06 GL-EN-12                            ║
║■GAP 1 ∅◆ § gap                                                             ║
║     @ GL-BD-02 GL-OG-04                                                    ║
║■TST 2 ⊨◆ § test                                                            ║
║     @ o/generation/engine.mjs GL-BD-01 GL-CD-06                            ║
║■SEL 2 △◈ ‡ seal                                                            ║
║     @ GL-BD-01 GL-BD-04 GL-BD-22                                           ║
║■EOT 2 △◆ § record                                                          ║
║     @ o/generation/engine.mjs GL-00 GL-BD-07                               ║
║■CGT 2 ⊨◈ ‡ gate                                                            ║
║     @ o/consensus-gate.mjs GL-OG-02 GL-OG-03 GL-BD-05                      ║
║■NLB 4 ∅∘ § null                                                            ║
║     @ o/consensus-gate.mjs E7/organs/measure.js GL-01 GL-OG-02             ║
║■DTF 2 →◆ ‡ detail                                                          ║
║     @ o/detail-fetch.mjs GL-OG-04                                          ║
║■BHC 2 ⊨◆ ‡ behave                                                          ║
║     @ o/behavior-check.mjs GL-OG-05 GL-BD-06                               ║
║■FRS 2 ⊨∘ ‡ fresh                                                           ║
║     @ o/freshness.mjs GL-OG-06                                             ║
║■CUB 4 =◈ ‡ cube                                                            ║
║     @ o/cube.mjs E7/kernel/cube.js GL-CB-01                                ║
║■LDR 4 ⊨◈ ‡ ladder                                                          ║
║     @ l/r1-r8.json l/r9-r13.json GL-LD-01 GL-LD-03 l/r9-r13-record.json    ║
║■BOX 4 ↬◈ § box                                                             ║
║     @ l/mouth-last.json l/nomouth-rows.txt GL-LD-02 GL-LD-06 GL-LD-07      ║
║     @ GL-LD-09                                                             ║
║■CHT 3 ●◆ ‡ chat                                                            ║
║     @ g/server.mjs g/chat.html GL-CH-01 GL-CH-02                           ║
║■BLD 3 △◈ ‡ build                                                           ║
║     @ LOOMS.md GL-BD-03 g/weave-build.mjs /api/weave GL-WV-07 GL-WV-12     ║
║     @ o/generation/api.mjs o/generation/provenance.mjs g/weave-nomodel.mjs ║
║     @ o/generation/nomodel.test.mjs g/nomodel-prose.mjs                    ║
║     @ g/nomodel-summary.mjs l/NOMODEL-BOUNDARY.md l/nomodel-borodino.json  ║
║     @ GL-WV-15 GL-WV-16 GL-WV-17 GL-WV-20                                  ║
║■NBK 3 ⊨◈ ‡ book                                                            ║
║     @ g/to-notebook.mjs penelope-notebook.ipynb GL-NB-01                   ║
║■DOR 3 |∘ ‡ door                                                            ║
║     @ g/server.mjs organs/generation-door.mjs GL-RT-01 GL-RT-04            ║
║     @ /api/chat-stream /api/rung /api/score /api/asks /api/ask /api/answer ║
║     @ /chat /api/chat /api/generate                                        ║
║■ASK 3 △◈ ‡ ask-back                                                        ║
║     @ g/server.mjs g/asks.jsonl g/chat.html GL-BD-08                       ║
║■ADM 3 →∘ ‡ admit                                                           ║
║     @ g/server.mjs ER7/heimdall.mjs organs/generation-door.mjs GL-CH-03    ║
║     @ GL-RT-03                                                             ║
║■ADC 1 ●◈ ‡ code                                                            ║
║     @ o/generation/adapters/code.mjs GL-EN-01                              ║
║■ADP 1 ●◈ ‡ prose                                                           ║
║     @ o/generation/adapters/prose.mjs GL-EN-11 GL-EN-13 GL-EN-14           ║
║     @ g/one-reader-ab.mjs GL-UD-16                                         ║
║■LAW 4 =◈ ‡ law                                                             ║
║     @ README.md GL-00 GL-01 GL-EN-02 GL-02                                 ║
║■GLA 4 =◈ § owl                                                             ║
║     @ GLAUCA-EOT.md GL-TP-01                                               ║
║■TAP 4 △◈ ‡ loom                                                            ║
║     @ TAPESTRY.md g/tapestry.spec.json g/tapestry.legend.json g/weave.mjs  ║
║     @ g/unweave.mjs g/check-tapestry.mjs g/check-tapestry.test.mjs         ║
║     @ g/run-checks.mjs g/run-checks.test.mjs g/house-baseline.mjs          ║
║     @ g/house-ratchet.mjs g/house-ratchet.test.mjs g/text-regex-ratchet.mjs║
║     @ g/text-regex-ratchet.test.mjs g/domain-ledger.test.mjs GL-DC-01      ║
║     @ g/read-organ-guard.mjs g/hook-no-text-regex.mjs GL-TP-02 GL-QA-06    ║
║     @ GL-TP-05 GL-TP-06 GL-TP-07                                           ║
║■LIB 4 △∘ § library                                                         ║
║     @ LP/derived-priors o/GENERATION-INVENTORY.md o/kernel-reach.mjs       ║
║     @ o/kernel-reach.test.mjs GL-01 GL-KR-01 GL-KR-02                      ║
║                                                                            ║
║□ ░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒      ║
║□CDB 2 ●◈ ‡ fan                                                             ║
║     @ E7/organs/code-build.js GL-CD-07                                     ║
║□TKB 1 △◆ § talk                                                            ║
║     @ E7/organs/talk-build.js GL-PS-01                                     ║
║□BPG 2 △◈ ‡ render                                                          ║
║     @ E7/adapters/build/belief-page.js E7/adapters/build/music-medium.js   ║
║□LOK 1 ○◆ ‡ look                                                            ║
║     @ E7/organs/look.js GL-IM-01                                           ║
║                                                                            ║
║· ░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒      ║
║·HOR 1 △◆ ‡ set-down                                                        ║
║     @ E7/organs/hora.js ER7/CODING-LESSONS.md GL-EN-14                     ║
║     ⊨u ≡ ⊨W ⇒✗                                                             ║
║·RSM 2 ↬∘ ‡ resume                                                          ║
║     @ E7/kernel/artifact.js E7/docs/THE-LOG-IS-THE-MEMORY.md GL-EN-14      ║
║     resume ≠ run ∨ Δd ≥ 0 ⇒✗                                               ║
║·KOE 1 ○◆ ‡ pointer                                                         ║
║     @ E7/organs/output-holograph.js GL-EN-14                               ║
║     ●u ≠ self ∨ ◆u ∉ addr ⇒✗                                               ║
║·GAT 2 =◈ ‡ gates                                                           ║
║     @ E7/the-fold/spiral-contract.js GL-EN-15                              ║
║     ↓✗ ∧ ¬revise ∨ ∞revise ⇒✗                                              ║
║·RUT 2 ⊨◆ ‡ show                                                            ║
║     @ E7/organs/build-check.js ER7/ONE-PIPELINE.md                         ║
║     send∅key ⊨ ok ∨ always ok ⇒✗                                           ║
║·PAG 3 ●◈ ‡ create                                                          ║
║     @ E7/organs/hora.js LOOMS.md GL-BD-03                                  ║
║     bare(size↑) flat ⇒✗                                                    ║
║·DEM 4 ↬◈ ‡ policy                                                          ║
║     @ E7/organs/coding-policy.js E7/organs/coding-policy-trial.js          ║
║     twin ≡ held ⇒✗                                                         ║
║·LFL 3 △◈ ‡ ledger                                                          ║
║     @ E7/organs/long-form.js GL-PS-08                                      ║
║     window ≤ ledger ⇒✗                                                     ║
║·TER 3 |◈ ‡ tree                                                            ║
║     @ GL-PS-09 GL-OV-02                                                    ║
║     ¬gain>0 ∧ homogeneous ¬split ⇒✗                                        ║
║                                                                            ║
║□ ░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒      ║
║□GAR 0 ⊨◆ ‡ prompt                                                          ║
║     @ E7/organs/gary.js E7/organs/firewall.js E7/organs/kondo.js           ║
║     @ FOLD/fold-chat-gary.js GL-CD-05 GL-CH-05                             ║
║□TGR 3 ○◆ ‡ flow                                                            ║
║     @ E7/the-fold/earned-cast.js FOLD/fold-chat-flow.js                    ║
║     @ FOLD/fold-chat-thread.js GL-CH-04                                    ║
║□PTH 3 ⊨◈ ‡ felt                                                            ║
║     @ E7/organs/pathos.js E7/the-fold/pathos-turn.js E7/organs/pacing.js   ║
║     @ E7/organs/experiencer.js FOLD/fold-chat-pathos.js GL-CH-06           ║
║                                                                            ║
║· ░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒      ║
║·MAR 1 ⊨◆ ‡ copy                                                            ║
║     @ E7/organs/martial.js                                                 ║
║     distinct ∉ finding ∨ generic ∈ finding ⇒✗                              ║
║·VIS 2 ⊨◆ ‡ eye                                                             ║
║     @ SP/organs/visual-pathos.js SP/organs/visual-hierarchy.js             ║
║     textless ∈ contrast ∨ flat ∈ pass ⇒✗                                   ║
║·SCR 1 ○◆ ‡ pixel                                                           ║
║     @ SP/docs/SCREENSHOT-PIPELINE.md GL-IM-03                              ║
║     1 witness applied ⇒✗                                                   ║
║·APO 3 ⊨∘ ‡ pulse                                                           ║
║     @ E7/organs/apollo.js E7/organs/thea.js                                ║
║     steady alarm ∨ hang ¬alarm ⇒✗                                          ║
║·ANS 2 ⊨◈ ‡ answer                                                          ║
║     @ ER7/CODING-LESSONS.md GL-PS-06                                       ║
║     linked ∧ ¬answers ∧ sealed ⇒✗                                          ║
║·POL 1 ⊨◆ ‡ polar                                                           ║
║     @ ER7/CODING-LESSONS.md GL-PS-05                                       ║
║     negation ∨ swap ∨ numword links ⇒✗                                     ║
║·CRV 2 ⊨◈ ‡ curve                                                           ║
║     @ SP/organs/visual-pathos.js                                           ║
║     ¬measured ∧ verdict ⇒✗                                                 ║
║·SWT 2 △◆ ‡ swatch                                                          ║
║     @ o/generation/engine.mjs                                              ║
║     ∑swatch ≠ ∑{≡ ↻ ●} ⇒✗                                                  ║
║·KIN 1 ○◈ ‡ kind                                                            ║
║     @ E7/kernel/terrain-induction.js                                       ║
║     induced ¬beat null ⇒✗                                                  ║
║·KNL 4 ∅◈ ‡ null                                                            ║
║     @ E7/kernel/entity-kind-induction.js GL-LD-07                          ║
║     promote(count) ≡ promote(null) ⇒✗                                      ║
║·NET 1 →◈ ‡ weave                                                           ║
║     arrangement recurs ∧ ¬bound ⇒✗                                         ║
║                                                                            ║
║■ ░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒      ║
║■WND 2 →◆ ‡ window                                                          ║
║     @ o/window.mjs GL-WV-02 GL-LD-06                                       ║
║■AGD 2 →◆ ‡ agenda                                                          ║
║     @ o/agenda-shape.mjs GL-WV-03 GL-OG-04                                 ║
║■CCL 2 △◈ ‡ council                                                         ║
║     @ g/probe-council.mjs GL-WV-01 /api/council/events /api/council/events/║
║                                                                            ║
║· ░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒      ║
║·STM 4 =◈ ‡ steersman                                                       ║
║     @ LP/derived-priors/concern-priors/concern-fields GL-WV-11 GL-WV-13    ║
║     @ GL-OV-02                                                             ║
║     aporia ∅ ∧ shadow-topics ¬activate ⇒✗ ⇒✗                               ║
║                                                                            ║
║■ ░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒      ║
║■WSN 2 |◆ ‡ html-snip                                                       ║
║     @ o/html-snip.mjs GL-RS-01 GL-EN-09                                    ║
║■RSR 2 =◈ ‡ resolver                                                        ║
║     @ o/resolver.mjs GL-RS-01 GL-OG-08                                     ║
║                                                                            ║
║· ░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒      ║
║·STR 2 =◈ § steersman                                                       ║
║     @ GL-WV-13 GL-OV-02 o/steersman.mjs                                    ║
║     Restored organ fails its recorded controls. ⇒✗                         ║
║·VOC 2 ●◆ ‡ voice                                                           ║
║     @ GL-WV-13 GL-OV-02 o/voice.mjs                                        ║
║     Restored organ fails its recorded controls. ⇒✗                         ║
║                                                                            ║
║■ ░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒      ║
║■OVW 2 △◈ ‡ overview                                                        ║
║     @ o/generation/overview.mjs o/generation/adapters/overview.mjs GL-OV-01║
║■AGC 1 →◆ § agenda-conduct                                                  ║
║     @ o/agenda-conduct.mjs o/agenda-conduct.test.mjs GL-AG-01              ║
║■CFX 1 ⊨◆ ‡ code-fix                                                        ║
║     @ o/code-fix.mjs o/code-fix.test.mjs o/generation/adapters/code-fix.mjs║
║     @ o/generation/adapters/code-fix.test.mjs                              ║
║■CPL 1 △◈ ‡ code-pipeline                                                   ║
║     @ o/code-pipeline.mjs o/code-pipeline.test.mjs GL-CD-13 GL-EN-24       ║
║■EVO 1 ∅◆ § essay-void                                                      ║
║     @ o/essay-void.mjs g/essay-void-build.mjs                              ║
║■FAP 1 =◈ § fold-at-point                                                   ║
║     @ o/fold-at-point.mjs                                                  ║
║■GDC 1 △◈ § grounded-composition                                            ║
║     @ o/grounded-composition.mjs g/essay-composed.mjs                      ║
║■DSY 1 △◈ ‡ derive-say                                                      ║
║     @ o/derive-say.mjs o/derive-say.test.mjs o/function-battery.test.mjs   ║
║     @ o/janus-reasoners.mjs o/janus-reasoners.test.mjs                     ║
║     @ o/reasoner-router.mjs o/reasoner-router.test.mjs                     ║
║     @ o/derive-say-reasoned.mjs o/derive-say-reasoned.test.mjs             ║
║     @ o/converse.mjs o/converse.test.mjs o/say-eot.mjs o/say-eot.test.mjs  ║
║     @ GL-DS-01 GL-DS-02 GL-DS-03 GL-DS-04 GL-DS-05 GL-DS-06                ║
║     @ o/reason-route.mjs o/reason-route.test.mjs GL-RF-01                  ║
║     @ o/reason-weave.mjs o/reason-weave.test.mjs GL-RF-02 GL-RF-03         ║
║■GDR 1 →◆ § generation-door                                                 ║
║     @ o/generation-door.mjs o/generation-door.test.mjs GL-WV-05 GL-RT-05   ║
║■PYT 1 ●◆ § pythia                                                          ║
║     @ o/pythia.mjs                                                         ║
║■SLF 1 ↬◈ § self                                                            ║
║     @ o/self.mjs o/stack-digest.mjs                                        ║
║■STG 1 △◆ § stigmergy                                                       ║
║     @ o/stigmergy.mjs                                                      ║
║■VRF 1 ⊨◆ § void-refine                                                     ║
║     @ o/void-refine.mjs o/generation/engine.test.mjs GL-EN-25              ║
║■SIX 1 ●∘ § source-index                                                    ║
║     @ o/source-index.mjs                                                   ║
║■HMA 1 =◈ § handmaidens                                                     ║
║     @ g/handmaidens.mjs GL-HM-03                                           ║
║■ESS 1 △◆ § essay-drivers                                                   ║
║     @ g/essay-write.mjs g/essay-grounded.mjs g/essay-dolphins.mjs          ║
║■POD 1 △◆ § podcast                                                         ║
║     @ g/build-podcast.mjs                                                  ║
║■ESC 1 ⊨◆ § escalate-live                                                   ║
║     @ g/escalate-live.mjs                                                  ║
║■WNB 2 ⊨◈ ‡ winnow                                                          ║
║     @ o/generation/winnow.mjs o/generation/winnow.test.mjs                 ║
║     @ g/winnow-experiment.mjs GL-EN-18 GL-EN-15 GL-OG-02                   ║
║■FCL 2 ↬◈ § fold-claims                                                     ║
║     @ o/fold-claims.mjs o/fold-claims.test.mjs                             ║
║■WBL 2 ↬◈ § build-log                                                       ║
║     @ o/generation/build-log.mjs o/generation/build-log.test.mjs           ║
║     @ g/build-log-demo.mjs g/build-calc-demo.mjs GL-EN-19 GL-EN-14         ║
║■WPG 2 △◈ ‡ program                                                         ║
║     @ o/generation/program.mjs o/generation/program.test.mjs               ║
║     @ g/program-demo.mjs GL-EN-20 GL-EN-19                                 ║
║■WRP 2 ⊨◈ ‡ repair                                                          ║
║     @ o/generation/repair.mjs o/generation/repair.test.mjs                 ║
║     @ g/program-wired-demo.mjs GL-EN-21 GL-EN-20                           ║
║■NLG 1 ●◆ § notes-ledger                                                    ║
║     @ o/notes-ledger.mjs o/notes-ledger.test.mjs g/notes-ledger-run.mjs    ║
║     @ GL-EN-31 GL-EN-32                                                    ║
║■MND 2 ⊨◆ ‡ minds-ledger                                                    ║
║     @ o/minds-ledger.mjs o/minds-ledger.test.mjs GL-EN-33 GL-EN-34         ║
║     @ o/notes-ledger.mjs                                                   ║
║■TLS 2 ↬◈ ‡ telos                                                           ║
║     @ o/telos.mjs o/telos.test.mjs GL-TL-01 GL-TL-02                       ║
║     @ o/hyperlexicon-record.mjs o/hyperlexicon-record.test.mjs             ║
║     @ E7/organs/pathos.js                                                  ║
║■KTL 2 ↬◈ ‡ kin-telling                                                     ║
║     @ o/kin-telling.mjs o/kin-telling-check.mjs o/kin-telling.test.mjs     ║
║     @ o/generation/adapters/kin-telling.mjs g/kin-telling-run.mjs          ║
║     @ g/kin-telling-lib.mjs g/kin-telling-mutants.mjs GL-KT-01 GL-KT-02    ║
║     @ GL-BD-18 o/grounded-composition.mjs                                  ║
║■WMK 0 ○∘ ‡ weave-mark                                                      ║
║     @ o/weave-mark.mjs o/weave-mark.test.mjs GL-WM-01                      ║
║■EQV 0 ⊨◆ ‡ equivalence                                                     ║
║     @ o/equivalence.mjs o/equivalence.test.mjs g/equivalence-run.mjs       ║
║     @ GL-EQ-01                                                             ║
║■SMV 0 ⊨◆ ‡ seam-verdicts                                                   ║
║     @ o/seam-verdicts.mjs o/seam-verdicts.test.mjs g/seam-verdicts-run.mjs ║
║     @ GL-SV-01                                                             ║
║■PVD 0 ⊨◆ ‡ pair-verdicts                                                   ║
║     @ o/pair-verdicts.mjs o/pair-verdicts.test.mjs g/pair-verdicts-run.mjs ║
║     @ g/pair-verdicts-run.test.mjs GL-PV-01                                ║
║■TXV 0 ⊨◆ ‡ text-verdicts                                                   ║
║     @ o/text-verdicts.mjs o/text-verdicts.test.mjs g/text-verdicts-run.mjs ║
║     @ g/text-verdicts-run.test.mjs GL-TV-01                                ║
║■FRV 0 ⊨◆ ‡ frame-verdicts                                                  ║
║     @ o/frame-verdicts.mjs o/frame-verdicts.test.mjs o/relation-fold.mjs   ║
║     @ o/relation-fold.test.mjs o/asker-dmd.mjs o/asker-dmd.test.mjs        ║
║     @ o/vantage-verdicts.mjs o/vantage-verdicts.test.mjs                   ║
║     @ o/perspective-eva.mjs o/perspective-eva.test.mjs                     ║
║     @ g/perspective-run.mjs g/perspective-run.test.mjs GL-FV-01 GL-DF-01   ║
║     @ GL-PE-01 g/identity-run.mjs g/identity-run.test.mjs                  ║
║     @ o/identity-def.mjs o/question-reason.mjs o/question-reason.test.mjs  ║
║     @ o/reply-check.mjs o/reply-check.test.mjs o/tokenizer-rule-def.mjs    ║
║     @ o/tokenizer-rule-def.test.mjs o/data/giver-ud-english-clitics.json   ║
║     @ GL-PE-02 GL-PE-03 GL-ID-01 GL-QR-01 GL-QR-02 GL-QR-03 GL-QR-04       ║
║     @ GL-TK-01 GL-TK-02 GL-TK-03 GL-TK-04 o/evidence-ledger.mjs            ║
║     @ o/evidence-ledger.test.mjs GL-EV-01 o/pos-sniff.mjs                  ║
║     @ o/pos-sniff.test.mjs o/data/pos-sniff-eng2.json GL-SN-01 GL-SN-02    ║
║     @ GL-EP-01 GL-EP-02 GL-GN-01 GL-GN-02 GL-SM-01 GL-SM-02 GL-SM-03       ║
║     @ GL-SM-04 GL-CB-01 GL-TH-01 GL-TH-02 GL-TH-03 GL-TH-04 GL-TH-05       ║
║     @ GL-TH-06 GL-TH-07 GL-TH-08 GL-TH-09 GL-TH-10 GL-TH-11 GL-TH-12       ║
║     @ GL-TH-13 GL-TH-14 GL-PH-01 GL-TH-15 GL-CO-01 GL-CO-02 GL-CO-03       ║
║     @ GL-CO-07 GL-CO-08 GL-CO-09 GL-CO-10 GL-MR-01 GL-CO-11 GL-MR-02       ║
║     @ GL-MR-03 GL-EX-01 GL-EL-01 GL-NK-01 GL-NK-02 GL-NK-03 GL-NK-04       ║
║     @ GL-PK-01 GL-SN-03 GL-RV-02 GL-RV-03 GL-VD-01 GL-PP-01 GL-PP-02       ║
║     @ GL-PP-03 GL-RV-04 GL-EQ-01 GL-RV-01 GL-CL-01                         ║
║■ETR 0 ↬◆ ‡ edit-decision                                                   ║
║     @ o/edit-decision.mjs o/edit-decision.test.mjs g/edit-decision-run.mjs ║
║     @ g/edit-decision-run.test.mjs GL-ED-01                                ║
║■RFR 0 ↬◆ ‡ role-decision                                                   ║
║     @ o/role-decision.mjs o/role-decision.test.mjs g/role-decision-run.mjs ║
║     @ g/role-decision-run.test.mjs GL-RF-01                                ║
║■SHF 0 ↬◆ ‡ three-shifts                                                    ║
║     @ o/shifts.mjs o/shifts.test.mjs g/shifts-run.mjs g/shifts-run.test.mjs║
║     @ GL-SH-01                                                             ║
║■AWG 0 ⊨◆ ‡ anaphor-weigh                                                   ║
║     @ o/anaphor-weigh.mjs o/anaphor-weigh.test.mjs GL-AW-01                ║
║■ARS 0 ⊨◆ ‡ anaphor-reason                                                  ║
║     @ o/anaphor-reason.mjs o/anaphor-reason.test.mjs GL-AR-01              ║
║■ANC 0 =◆ ‡ anaphor-commit                                                  ║
║     @ o/anaphor-commit.mjs o/anaphor-commit.test.mjs g/anaphor-run.mjs     ║
║     @ g/anaphor-run.test.mjs g/anaphor-mutants.mjs GL-AC-01                ║
║■FLN 0 △◈ ‡ fold-note                                                       ║
║     @ o/fold-note.mjs o/fold-note.test.mjs GL-FN-01                        ║
║■WRT 1 △◆ ‡ essay-writers                                                   ║
║     @ g/write-essay.js g/write-cited-essay.js g/write-eot-cited.js         ║
║     @ g/write-predictive-essay.js g/write-table-essay.js                   ║
║     @ g/write-contested-real.js g/write-contested-test.js                  ║
║     @ g/write-witness-pipeline.js g/swatch-row.js o/swatch-row.mjs         ║
║     @ o/swatch-row.test.mjs GL-WR-01                                       ║
║                                                                            ║
║□ ░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒      ║
║□UDL 4 ⊨◈ ‡ udhr-learnings                                                  ║
║     @ GL-UD-01 GL-UD-02 GL-UD-03 GL-UD-04 GL-UD-05 GL-UD-06 GL-UD-07       ║
║     @ GL-UD-08 GL-UD-09 GL-UD-10 GL-UD-11 GL-UD-12 GL-UD-13 GL-UD-14       ║
║     @ GL-UD-15                                                             ║
║□LAG 4 ⊨◈ ‡ laws-agentic                                                    ║
║     @ GL-AG-02 GL-AG-03                                                    ║
║□LBD 4 ⊨◈ ‡ laws-build                                                      ║
║     @ GL-BD-09 GL-BD-10 GL-BD-11 GL-BD-12 GL-BD-14 GL-BD-15 GL-BD-16       ║
║     @ GL-BD-17 GL-BD-19 GL-BD-20 GL-BD-21                                  ║
║□LCB 4 ⊨◈ ‡ laws-cube-helix                                                 ║
║     @ GL-CB-02                                                             ║
║□LCD 4 ⊨◈ ‡ laws-code-gates                                                 ║
║     @ GL-CD-01 GL-CD-02 GL-CD-03 GL-CD-04 GL-CD-08 GL-CD-09 GL-CD-10       ║
║     @ GL-CD-12 GL-CD-14 GL-CD-15 GL-CD-16                                  ║
║□LEN 4 ⊨◈ ‡ laws-engine                                                     ║
║     @ GL-EN-17 GL-EN-22                                                    ║
║□LHM 4 ⊨◈ ‡ laws-handmaidens                                                ║
║     @ GL-HM-01 GL-HM-02                                                    ║
║□LIM 4 ⊨◈ ‡ laws-image                                                      ║
║     @ GL-IM-02 GL-IM-04 GL-IM-05                                           ║
║□LLD 4 ⊨◈ ‡ laws-lighthouse-zero-mouth                                      ║
║     @ GL-LD-04 GL-LD-08                                                    ║
║□LMO 4 ⊨◈ ‡ laws-models                                                     ║
║     @ GL-MO-01 GL-MO-02 GL-MO-03 GL-MO-04 GL-MO-05 GL-MO-06 GL-MO-07       ║
║     @ GL-MO-08                                                             ║
║□LOG 4 ⊨◈ ‡ laws-organs                                                     ║
║     @ GL-OG-01 GL-OG-07                                                    ║
║□LPS 4 ⊨◈ ‡ laws-perspective                                                ║
║     @ GL-PS-02 GL-PS-03 GL-PS-04 GL-PS-07 GL-PS-10                         ║
║□LQA 4 ⊨◈ ‡ laws-quality                                                    ║
║     @ GL-QA-01 GL-QA-02 GL-QA-03 GL-QA-04 GL-QA-05                         ║
║□LRR 4 ⊨◈ ‡ laws-round-robin-doors                                          ║
║     @ GL-RR-01 GL-RR-02 GL-RR-03 GL-RR-04 GL-RR-05 GL-RR-06 GL-RR-07       ║
║     @ GL-RR-08 GL-RR-09 GL-RR-10                                           ║
║□LRS 4 ⊨◈ ‡ laws-run-holograph                                              ║
║     @ GL-RS-02 GL-RS-03                                                    ║
║□LTP 4 ⊨◈ ‡ laws-tapestry                                                   ║
║     @ GL-TP-03 GL-TP-04                                                    ║
║□LWK 4 ⊨◈ ‡ laws-writers                                                    ║
║     @ GL-WK-01                                                             ║
║□LWP 4 ⊨◈ ‡ laws-white-paper                                                ║
║     @ GL-WP-01 GL-WP-02 GL-WP-03 GL-WP-04 GL-WP-05 GL-WP-07                ║
║□LWV 4 ⊨◈ ‡ laws-weave-keeper                                               ║
║     @ GL-WV-04 GL-WV-06 GL-WV-08 GL-WV-09 GL-WV-10 GL-WV-18 GL-WV-19       ║
║                                                                            ║
║■ ░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒░▒▓▒      ║
║■AGS 3 ⊨◆ ‡ agentic-surface                                                 ║
║     @ g/agentic-server.mjs g/agentic.html GL-HS-01                         ║
║■MJS 1 △◆ ‡ mini-js                                                         ║
║     @ g/mini-js-ast.mjs g/mini-js-demo.mjs g/mini-js-diff.mjs GL-HS-01     ║
║■LDG 1 ⊨◈ ‡ ledger-check                                                    ║
║     @ g/ledger-check.mjs g/ledger-check.test.mjs GL-LG-01 GL-LG-02         ║
║■SBF 3 ●∘ ‡ session-brief                                                   ║
║     @ g/session-brief.mjs g/session-brief.test.mjs g/session-brief-hook.sh ║
║     @ GL-SB-01                                                             ║
║■RRT 3 ⊨◈ ‡ referent-retrieval                                              ║
║     @ X/lib.py X/senses.py X/score.py X/fetch_docs.py X/khora_read.mjs     ║
║     @ X/test_lib.py X/PREREG-REFERENT-RETRIEVAL.md                         ║
║                                                                            ║
╚════════════════════════════════════════════════════════════════════════════╝
```

</details>
<!-- tapestry:end -->

## Weave — the single generation operation
**Old: not on main.** No server here answers `POST /api/weave`. Not the way to Elinor. Hub: scores-patch-points/elinor (private). Reader: readDocument, reader/reading.js, scores-patch-points/Panini. Map: scores-patch-points/scores-patch-points.
## Provenance is foldable EOT

Weave provenance is itself an artifact that can travel through the pipeline as EOT. It is not a repeated citation blob.

- `Provenance@2` has a deduplicated source table plus compact transformation events.
- Events carry stable foreign keys, optional byte anchors, parent lineage, and a transformation label.
- An `ibid` event points to an existing provenance event instead of copying its source/material payload. This is the provenance equivalent of IBID.
- Re-admitting provenance can therefore fold the lineage forward: the new artifact records **what happened to prior material**, not the same source over and over.
- Priors are explicit provenance stages, including constraints, verification requirements, adapter/domain priors, and other grounded assumptions supplied to the weave.
- Grounding distinguishes corpus/autofill and hunt material from model-drawn material.
- Draws, sharpened retries, folds, verification, repair, and materialization are separate transformation stages.
- Stable foreign keys and byte addresses are the preferred compact anchors. Reconciliation can later resolve or merge identities without rewriting every downstream event.

The invariant is: **anything that materially influences the artifact must have a traceable lineage, while repeated identity/payload is represented by reference rather than duplication.**


Penelope has one public artifact-generation operation: **Weave**.

`POST /api/weave` is the canonical door. It accepts an intent plus an explicit artifact kind and runs the shared lifecycle: reading → field/hunt → mouth → arrangement → verification → materialization → disclosed evidence/repair. Text is not a separate API: it is a first-class `text` artifact backed by the prose adapter. Code and future media use the same contract with medium-specific adapters.

`/api/generate` remains only the lower-level model-draw door used by the arrangement engine. It is not a competing artifact-generation API. The adapter boundary is where genuinely medium-specific behavior belongs; the orchestration boundary does not split by text/code/application.

Example request:

`POST /api/weave`

`{"intent":"Explain how a closure captures variables","artifact":"text"}`

The stable response schema is `Weaving@1`. Unknown artifact kinds are named gaps rather than silently guessed.

### The no-model diagnostic

`weave({ ..., noModel: true })` runs the lifecycle with the mouth walled off: field and hunt run as usual,
and any unit that reaches the mouth stage is recorded `model-required` and left unresolved — nothing is
drawn, nothing is substituted. `node gym/weave-nomodel.mjs` drives it per target size, audits the provenance
and prints where the first limit appears; the Borodino record is `ladder/NOMODEL-BOUNDARY.md`.

## Layout
**Old.** Of these, only `organs/` is on main.

```
organs/    the reusable machinery (pure, self-tested, schema-tagged):
             consensus-gate, detail-fetch, behavior-check, freshness
ladder/    competency rungs + records (r1-r8 baseline, r9-r13 teeth,
             mouth-last standing order)
apps/      built artifacts (R13 launch app, facing page, controls)
gym/       the live gym (server + chat: prompt the mouths, organs judge)
```

The layout library lives where libraries live:
`live_priors/derived-priors/layout-priors/` (LayoutPrior@1, append-only).

## The line with Odysseus (eoreader7)

Odysseus is the thing in motion: the turn that voyages out through the
doors — reads the world, hunts the feed, suffers the scars, and comes
home. Penelope stays home and holds the pattern: she weaves the fold by
day (assemble from library spec + traced fields) and unweaves by night
(revert the failing patch, dissolve the non-pattern, undo the revision,
demote the mouth's shape to the box).

Correspondences, each with its seam:

| Odysseus (eoreader7) | Penelope (this repo) | the seam |
|---|---|---|
| the voyage (runProxyTurn out the doors) | the loom (gate → library → assembly) | the ledger: his scars are her weft |
| metis, cunning with words (the mouth) | the cards (pattern computed once, covering infinite cases) | mouth-last: he throws the shuttle, she holds the cards |
| the suitors' contest (many claimants) | the gate (many comps, one mode survives the null) | frequency + growth decide, never loudness |
| the bow (only the true king strings it) | the testCommand (only the true build passes) | verification stringed by no other hand |
| nostos, the return to Ithaca | the seal (artifact + facing page) | home is the fold that holds |

What Penelope never does: voyage. What Odysseus never does: weave.
Material crosses between them only as addressed record — feed bytes,
comp evidence, scars, verdicts — never as assertion.

## Law (inherited)

Library → box → hunt → mouth. No hardcoded numbers (every bound derives
from a null + a budget). Named gaps, never invented lists. Red rungs
become standing rules, never retries.

### Situated provenance

Callers may supply `context.position` with their giver, question, corpus/source
identities, frame, scope and time. The generation ledger snapshots it on each new
transformation and on the artifact. Missing position stays `null` (undeclared),
not an invented neutral viewpoint. `foldProvenance(parent, { position })` can
change the current position while retaining prior events under the position that
produced them. Different event grounds or positions cannot collapse through
provenance deduplication. This is additive to `Provenance@2`; it does not assert
that a declaration establishes truth. `npm test` includes its regression tests.

## Settling rival readings

A reader that cannot tell which codec a sentence is in logs every reading. To have Penelope assert over them, run on the instance's log (see the header of `organs/collapse.mjs` for what is handed in):

    PHAROS=<log folder> node organs/collapse.mjs

Whether a word means the same in two sentences can be asked of the hole: the sentences with that word taken out. It is off unless asked, and it does not lean either way yet: it did well on one test set and near chance on other text. How well it does, and what it cannot do, is in `eval/hole/RESULT.md`:

    PHAROS_LIB=<log library> HOLE_EMBEDDER=<address> node organs/hole.mjs <log folder> <place a> <place b> --lang eng --bear 0.1

Nothing runs either automatically.

## Licence

[PolyForm Noncommercial 1.0.0](LICENSE): free for personal use, research, teaching, charities and public bodies; not for commercial use.
