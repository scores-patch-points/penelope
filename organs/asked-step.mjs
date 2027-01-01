#!/usr/bin/env node
// penelope/organs/asked-step.mjs — HER STEP FOR WHAT ANOTHER PART ASKS HER TO WEIGH (owner, 2026-12-25: "repos should never call each other and all just write to an instances shared pharos").
// A part that wanted her judgement used to load her code from a checkout. Now it writes what is to be weighed as an entry, this step weighs it with her own organs and writes the answer as an
// entry, and nobody loads anybody. One process, and it loads no other part.
//   <part>.to_weigh → penelope.weighed   (EVA·Figure)   on the log named "weighed": every ask with no answer is answered, by an entry that rests on it
//     ask     { as, asks, n }      `asks`: a blob, a JSON list; one ask holds many
//     answer  { ask, as, n, answers }   `answers`: a blob, a JSON list in the same order, each { v } or { gap } (why this one was not weighed);   or { ask, as, refused }: the whole ask could not be done
//             an ask that says pack: "br" has its list packed (brotli), and so is the answer, whose body says it too
//   as "testimony"  each a list of what was said, [{ source, polarity: "affirm" | "deny" }]                → what stands on it (organs/beliefs.mjs judge: held, refused, contested, waiting, unheard; who it rests on)
//      "imagined"   each { things: [{ id, verdict: falls | may | instead | stands, sources, claims }], told, words } → what a what-if is woven of, and what is left out and why (story.mjs); it is fiction, and never a belief
//      "moved"      each { before, after }, counts over the same things                                    → how far that moved a belief, in nats (kernel/belief-movement.mjs)
//      "kinds"      each { things: [[id, [mark, ...]], ...], draws, alpha, seed, population? }              → which things bind into a kind by the marks they share (kernel/characteristic-sets.mjs)
//      "held"       each { within, name, keys }: every claim on the log `name` in the folder `within` of this one that she has not met yet is weighed (organs/beliefs.mjs consider), by entries of her own there
//                                                                                                             → for each of `keys`, how it stands now, or null where nothing stands
// usage: node organs/asked-step.mjs <logdir>           answers what is asked, and stops
//        node organs/asked-step.mjs <logdir> --stay    goes on answering until it is stopped, or until whoever started it with a pipe on its input is gone
// Run again it adds nothing. env: PHAROS_LIB (the log library's module; no default); PENELOPE_ASKED_ONLY=1: she answers what is asked on this log and learns nothing of her own there.
// TYPED GAP: but for "held", what is weighed here is only what the ask carries: it is not joined to what she holds on the reading log.
import path from "node:path"; import { existsSync, fstatSync, realpathSync } from "node:fs"; import { fileURLToPath, pathToFileURL } from "node:url"; import { brotliCompressSync, brotliDecompressSync, constants as Z } from "node:zlib";
import { consider, judge, openPenelope } from "./beliefs.mjs"; import { NEEDS, learn, learnTexts } from "./demands.mjs"; import { imagined } from "./story.mjs"; import { klDirichlet } from "../kernel/belief-movement.mjs"; import { characteristicSetKinds } from "../kernel/characteristic-sets.mjs";
export const ASKS = ".to_weigh", ANSWER = "penelope.weighed", CELL = "EVA·Figure", LOG = "weighed";
const said = (e) => String(e?.message ?? e).slice(0, 200), counts = (x) => Array.isArray(x) && x.length > 0 && x.every((n) => Number.isFinite(n) && n > 0);
/** an ask that says pack: "br" has its list packed on the log, and its answer is packed too (its body says so): what is written stays small */
const tight = (x, pack) => { const b = Buffer.from(JSON.stringify(x)); return pack ? brotliCompressSync(b, { params: { [Z.BROTLI_PARAM_QUALITY]: 9, [Z.BROTLI_PARAM_SIZE_HINT]: b.length } }) : b; }, loose = (b, pack) => { if (pack != null && pack !== "br") throw new Error(`no such way of packing: ${pack}`); return JSON.parse((pack ? brotliDecompressSync(b) : b).toString("utf8")); };
const WAYS = {
  testimony(list) { if (!Array.isArray(list) || list.some((t) => typeof t?.source !== "string" || !["affirm", "deny"].includes(t.polarity))) throw new Error("testimony is a list of { source, polarity: affirm | deny }"); return judge(list); },
  imagined: (x) => imagined(x),
  moved({ before, after }) { if (!counts(before) || !counts(after) || before.length !== after.length) throw new Error("before and after are counts above nought over the same things"); return klDirichlet(after, before); },
  kinds({ things, ...how }) { return characteristicSetKinds(new Map(things.map(([id, marks]) => [id, new Map(marks.map((m) => [m, true]))])), how); },
};
/** openStep({ P, dir, askedOnly }) → { answerAll() → how many were answered } */
export function openStep({ P, dir, askedOnly = false }) {
  const base = path.resolve(dir), h = P.open(LOG, { dir: base, writer: "penelope", members: false, only: (k) => k === ANSWER || k.endsWith(ASKS) || NEEDS.has(k) /* of the log, what is asked and answered here and what the learning goes by, and no more */ }), done = new Set(), ways = { ...WAYS, held({ within, name, keys }) { const to = path.resolve(base, String(within)); if (!to.startsWith(base + path.sep)) throw new Error("the folder named leads out of this log");
    const pen = openPenelope(to, name); consider(pen); const stands = new Map(P.entries(pen).filter((e) => e.kind === "belief_state").map((e) => [e.body.key, e.body.to])); return keys.map((k) => stands.get(k) ?? null); } }; if (!P.hasKind(h, ANSWER)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${ANSWER}`, body: { name: ANSWER, cell: CELL } });
  function weigh({ as, asks, pack }) { if (!Object.hasOwn(ways, String(as))) throw new Error(`no such way of weighing: ${as}`); const list = loose(P.getBlob(h, asks), pack); if (!Array.isArray(list)) throw new Error("the asks are not a list"); return list.map((x) => { try { return { v: ways[as](x) }; } catch (e) { return { gap: said(e) }; } }); }
  // WHAT SHE HERSELF ASKS FOR, by the same log: the Declaration read and cut, once for each reader, so that she can recognise what crosses a demand she holds (demands.mjs learn). One step each time round
  // ONLY WHAT IS ASKED (2027-01-01): a log opened for one person's notes and thrown away again had her read all her core texts on it from nothing, each time, and a question of four words stood behind that for 100 s. Whoever
  // opens such a log says so (PENELOPE_ASKED_ONLY=1): then she answers there and learns nothing. What she weighs here never rested on what she learns; where sayings are heard she learns as before.
  let learning = !askedOnly, still = -1; const learnOn = (at) => { if (!learning || at === still) return 0; /* she waits, and nothing was written since */ if ((P.spare?.() ?? Infinity) < P.LEARN) return 0; /* nobody waits for this: it is taken up when the machine has memory to spare */ const free = P.claim ? P.claim(path.join(base, ".claim-learn")) : () => {}; if (!free) return 0; /* another of her steps on this log is learning: once is enough */ try { const did = learn(h) ?? learnTexts(h); still = did ? -1 : at; return did ? 1 : 0; } catch (e) { learning = false; console.error(`penelope: the demands were not learnt here: ${said(e)}`); return 0; } finally { free(); } };
  function answerAll() { const all = P.entries(h), gone = P.takenBack(all); let n = learnOn(all.length); for (const e of all) if (e.kind === ANSWER && e.by === "penelope" && !gone.has(e.id)) done.add(e.body.ask);
    for (const e of all) if (e.kind.endsWith(ASKS) && !gone.has(e.id) && !done.has(e.id)) { const as = String(e.body.as); let body; try { const out = weigh(e.body); const { pack } = e.body; body = { ask: e.id, as, n: out.length, ...(pack ? { pack } : {}), answers: P.putBlob(h, tight(out, pack)) }; } catch (x) { body = { ask: e.id, as, refused: said(x) }; }
      P.weave(h, { cell: CELL, kind: ANSWER, addr: `weighed:${e.id}`, of: [e.id], body }); done.add(e.id); n++; }
    return n; }
  return { answerAll };
}
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) { // run as a command, by whatever path
  const [dir, stay, more] = process.argv.slice(2), lib = process.env.PHAROS_LIB, refuse = (why) => { console.error(`refused: ${why}`); process.exit(2); };
  if (!dir || more || (stay && stay !== "--stay")) refuse("usage: node organs/asked-step.mjs <logdir> [--stay]"); if (!lib) refuse("set PHAROS_LIB to the log library's module: she holds no log library of her own");
  let step, L; try { L = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); step = openStep({ P: L, dir: path.resolve(dir), askedOnly: process.env.PENELOPE_ASKED_ONLY === "1" }); } catch (e) { refuse(said(e)); }
  const input = fstatSync(0); if (stay && (input.isFIFO() || input.isSocket())) { process.stdin.resume(); process.stdin.on("end", () => process.exit(0)); }
  let n = step.answerAll(); console.log(JSON.stringify({ penelope: "weighed", answered: n }));
  let idle = 0; while (stay) { await new Promise((r) => setTimeout(r, idle < 250 ? 10 : 200)); await L.giveWay?.(path.resolve(dir)); n = step.answerAll(); idle = n ? 0 : idle + 1; }
}
