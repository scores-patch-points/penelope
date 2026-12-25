#!/usr/bin/env node
// penelope/organs/entity-step.mjs — HER STEP ON THE LOG FOR ENTITY. One process; it is given the log's folder and nothing else. It loads no other part: what khôra,
// janus and the reader said reaches it as their entries on that log (organs/entity.mjs reads them), and what it decides leaves it as hers.
//   node organs/entity-step.mjs <logdir> hold                                          every document on the log: referents formed, every mention lent, each pointing word called
//   node organs/entity-step.mjs <logdir> tell <place> <referent id|none> <who says so>   a named source moves one mention; the call before it stays on the log
//   node organs/entity-step.mjs <logdir> show                                          what stands: each referent with what is on loan to it, each pointing word with its shares
// It is started by whoever runs the instance, after the reader's, khôra's and janus's own steps. Run again on the same log it adds nothing.
// env: PHAROS_LIB (the log library's module, a path or a file URL; no default). ENTITY_SEED is recorded on each referent; nothing here is drawn by lot.
// `show` prints the word that stands at a place. It reads it there (khôra's saved rows on the log); no entry of hers carries a word.
import path from "node:path"; import { pathToFileURL } from "node:url";
import { holdEntities, tellEntity, entitiesIn, layerIn, whereOf } from "./entity.mjs";
const [dirArg, verb, ...rest] = process.argv.slice(2), refuse = (why) => { console.error(`refused: ${why}`); process.exit(2); };
if (!dirArg || !["hold", "tell", "show"].includes(verb)) refuse("usage: node organs/entity-step.mjs <logdir> hold | show | tell <place> <referent id|none> <who says so>");
const lib = process.env.PHAROS_LIB; if (!lib) refuse("set PHAROS_LIB to the log library's module: she holds no log library of her own");
const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href), dir = path.resolve(dirArg), say = (x) => console.log(JSON.stringify(x));
const docsOn = (h) => [...new Set(P.entries(h).filter((e) => e.kind === "observation" && e.body.doc).map((e) => e.body.doc))];
if (verb === "hold") { for (const doc of docsOn(P.open("reading", { dir, writer: "penelope" }))) say({ penelope: "held", ...holdEntities({ P, dir, doc }, { seed: process.env.ENTITY_SEED ?? null }) }); }
else if (verb === "tell") { const [place, to, ...who] = rest; if (!place || !to || !who.length) refuse("tell <place> <referent id|none> <who says so>");
  say({ penelope: "told", ...tellEntity({ P, dir, doc: place.slice("sha256:".length, place.indexOf("#")) }, { mention: place, referent: to === "none" ? null : to, by: who.join(" ") }) }); }
else { const h = P.open("reading", { dir, writer: "penelope" });
  for (const doc of docsOn(h)) { const S = new Map(layerIn(P, h, doc).sentences().map((s) => [s.order, s.rows])), E = entitiesIn(P, h, doc);
    const word = (p) => { const w = whereOf(p), r = (S.get(w.order) ?? []).find((x) => String(x.id) === w.row); return `${w.kind === "unwritten" ? "(" : ""}${r?.form ?? "?"}${w.kind === "unwritten" ? ")" : ""}@s${w.order}t${w.row}`; }, short = (id) => id.slice(0, 12);
    console.log(`document ${doc}: ${E.referents.length} referents, ${E.loans.size} mentions on loan, ${E.beliefs.size} pointing words`);
    for (const r of E.referents) console.log(`${short(r.id)}${r.open ? " (open)" : ""}: ${r.mentions.map((p) => { const l = E.loans.get(p); return `${word(p)} [${l.basis}${l.weight == null ? "" : ` ${l.weight.toFixed(2)}`}]`; }).join(", ")}`);
    for (const [p, b] of E.beliefs) console.log(`  ${word(p)} -> ${b.standing}${b.by ? ` by ${b.by}` : ""} ${short(b.to)} | ${b.possible.slice(0, 3).map((x) => `${short(x.referent)} ${x.share.toFixed(2)}`).join(", ")}${b.nothing == null ? " | unweighed" : ` | nothing ${b.nothing.toFixed(2)}, unplaced ${b.unplaced.toFixed(2)}`}`); } }
