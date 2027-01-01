// penelope/organs/core-demands.mjs: THE TEXTS SHE HOLDS BESIDE THE DECLARATION, AT ONE LEVEL WITH IT (the owner, 2026-12-29: "the same level of the inviolable core"): the Earth Charter, the Belmont Report and others (pharos
// lib/core-texts.mjs). Hers from the start, like the Declaration's demands (demands.mjs): pinned by hash beyond any log, none dropped by evidence or argument, none above another. She credits each by its name, and says of one
// never adopted that it never was.
//   heldCore()                                   -> every demand of every text, always
//   learnCore(h, { live, reader, language })     -> "asked" | "cutting" | "learnt" | null (waiting, or nothing to do): one step of having the texts read and cut in a language, by asks on the log, a text at a time, and written down
//                                                   once (`core_read`: text, language, what each place is made of, which file by its hash, under what terms). A text whose file is not here is written down as that: held, and not recognisable
//   coreIn(entries, language)                    -> { clauses: [{ id, text, place, made, polarity, words, right, forbids }], words, things, from }
//   coreTouches(meaning, polarity, core, made, head) -> what a clause touches, in the form demands.mjs touches gives: [{ demand, how, near, open, whom, agents, core }]
//   settled(t, nature)                           -> a touch, once it is known what each noun names: { matter: is it this text's matter at all, left: what is still open }
//   bringCore(h, up)                             -> what she learnt on the instance's log written once on a talk's
// SHE IS SLOWER TO ACCUSE BY THESE THAN BY THE DECLARATION, because most of what they ask is a doing ("restore", "promote") and not a bound:
//   a bound crossed is a wrong: a ban whose every part is met, a right denied to those it names, or what a text wants not to be, done to those it speaks of there ("prevent cruelty to animals": tortured the dogs)
//   a duty not done is never called a wrong. "They did not restore the forest" is said back with what the text asks, no more: `duty_not_done`
//   for whom is each text's own: the Declaration speaks of persons, and that rule is untouched; the Earth Charter speaks for animals, plants, rivers, water. What a noun names is asked of the reader (WordNet's own files), never assumed
// TYPED GAPS: a long demand is met only by a sentence that says all of it, so of most she can only be asked in its own words. What stands inside a demand's clause ("a responsibility to ...") is not used. Whom a wrong is done to is seen as the one
//   the doing is done to; "discriminated against women" names them by a small word, and is left open.
import { pharos as P } from "./outside.mjs"; import { madeOf, meets, leftOpen, ruled, usable, deep, answersOf } from "./demands.mjs"; import { learnWords, wordsIn, wordsLearnt } from "./names-of.mjs"; import { brotliCompressSync, brotliDecompressSync, constants as Z } from "node:zlib";
export const AS = 1, READ = "core_read", WORDS = "core_words"; const CELL = "SIG·Ground", low = (s) => String(s ?? "").toLowerCase();
const texts = () => P.coreTexts?.() ?? []; export const heldCore = () => texts().flatMap((t) => t.demands); const textOf = (id) => texts().find((t) => t.id === id), demandOf = new Map(); export const coreDemand = (id) => { if (!demandOf.size) for (const d of heldCore()) demandOf.set(d.id, d); return demandOf.get(id) ?? null; };
/** how a text is named when she says it: its title, and that it was never adopted where it was not */
export const titleOf = (id) => { const t = textOf(id); return t.status.startsWith("never adopted") ? `${t.title}, never adopted` : t.title; };
export const sayCore = (id, words = null) => { const d = coreDemand(id); return { demand: id, article: null, text: d.text, place: d.place, heading: d.place, title: titleOf(d.text), words }; };
const pack = (x) => { const b = Buffer.from(JSON.stringify(x)); return brotliCompressSync(b, { params: { [Z.BROTLI_PARAM_QUALITY]: 9, [Z.BROTLI_PARAM_SIZE_HINT]: b.length } }).toString("base64"); }, opened = new Map(), open = (e) => { const k = e.body.learnt ?? e.id; if (!opened.has(k)) opened.set(k, JSON.parse(brotliDecompressSync(Buffer.from(e.body.by, "base64")).toString("utf8"))); return opened.get(k); };
const lastOf = (live, text, language) => live.findLast((e) => e.kind === READ && e.by === "penelope" && e.body.text === text && e.body.language === language), fresh = (e, reader) => e && e.body.reader === reader && e.body.as === AS;
const put = (h, kind, cell, addr, body, of) => { if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } }); return P.weave(h, { cell, kind, addr, ...(of ? { of } : {}), body }); }, blob = (h, x) => P.putBlob(h, Buffer.from(pack(x), "base64")); // packed, as the steps that answer offer (demands.mjs)
/** what is not to be, by name: thing -> the demands that name it so */
const thingsHeld = () => { const T = new Map(); for (const d of heldCore()) for (const x of [d.forbids?.thing ?? []].flat()) (T.get(x) ?? T.set(x, new Set()).get(x)).add(d.id); return T; };
export function learnCore(h, { live, reader, language }) {
  if (!P.coreEdition) return null; const eng = new Map(texts().map((t) => [t.id, lastOf(live, t.id, "eng")]));
  for (const t of texts()) { if (!t.demands.length) continue; if (fresh(lastOf(live, t.id, language), reader)) continue; if (language !== "eng" && !fresh(eng.get(t.id), reader)) return null; const did = learnText(h, live, reader, t, language, eng.get(t.id)); return did; }
  const last = texts().filter((t) => t.demands.length).map((t) => lastOf(live, t.id, "eng")).at(-1); if (!last) return null;
  return learnWords(h, { live, reader, eng: last, language, languages: P.coreLanguages(), kind: WORDS, T: thingsHeld(), close: true });
}
function learnText(h, live, reader, t, language, eng) {
  const E = P.coreEdition(t.id, language), was = lastOf(live, t.id, language), write = (body, of = []) => put(h, READ, CELL, `${READ}:${t.id}:${language}`, { as: AS, reader, text: t.id, language, ...(E.gap ? {} : { sha256: E.sha256, standing: E.standing, made: E.made, title: E.title }), ...body }, [...of, ...(was ? [was.id] : [])]), none = (gap, of) => { write({ gap, by: pack([]), places: 0 }, of); return "learnt"; };
  if (E.gap) return none(E.gap); const asks = new Set(t.demands.map((d) => d.place)), rows = E.places.filter(([p]) => asks.has(p)); if (!rows.length) return none("no place of it can be read");
  const at = `core:to_read:${reader}:${t.id}:${language}:${E.sha256.slice(0, 16)}`, read = live.findLast((e) => e.kind === "penelope.to_read" && e.addr === at); if (!read) { put(h, "penelope.to_read", "INS·Figure", at, { later: true /* nobody waits for it */, as: "document", language, keep: ["eot", "terms"], n: rows.length, pack: "br", texts: blob(h, rows.map(([, w]) => w)) }); return "asked"; }
  const got = live.find((e) => e.kind === "panini.asked_read" && e.by === "panini" && e.body.ask === read.id); if (!got) return null; if (got.body.refused) return none(`not_read: ${got.body.refused}`, [got.id]); const docs = answersOf(h, got), recs = docs.flatMap((d, n) => (d?.v?.eot ?? []).map((r) => ({ n, r }))); if (!recs.length) return none("not_read", [got.id]);
  const ask = live.find((e) => e.kind === "penelope.to_cut" && (e.of ?? []).includes(got.id)); if (!ask) { put(h, "penelope.to_cut", "SEG·Figure", `core:to_cut:${reader}:${t.id}:${language}:${E.sha256.slice(0, 16)}`, { as: "clauses", n: recs.length, pack: "br", asks: blob(h, recs.map(({ r }) => ({ meaning: r.meaning, language }))) }, [got.id]); return "cutting"; }
  const cut = live.find((e) => e.kind === "janus.cut" && e.by === "janus" && e.body.ask === ask.id); if (!cut) return null; if (cut.body.refused) return none(`not_cut: ${cut.body.refused}`, [got.id, cut.id]);
  const by = layPlaces(t.id, rows, recs, answersOf(h, cut).map((x) => x.v ?? []), eng ? open(eng) : null), terms = [{ what: `${t.title}, in ${language}`, licence: E.terms.licence, readFrom: E.terms.readFrom, sha256: E.sha256, credit: E.terms.credit }, ...new Map(docs.flatMap((d) => d?.v?.terms ?? []).map((x) => [JSON.stringify(x), x])).values()];
  write({ by: pack(by), places: new Set(by.map((c) => c.place)).size, of: rows.length, terms }, [got.id, cut.id]); return "learnt";
}
/** what each place says by its own clauses; in another language only where its first says yes or no as the English does there (eng: what she wrote of the English) */
export function layPlaces(text, rows, recs, cut, eng = null) {
  const want = eng && new Map(); for (const c of eng ?? []) (want.get(c.place) ?? want.set(c.place, []).get(c.place)).push(c.polarity); const at = new Map(); recs.forEach(({ n, r }, i) => { for (const c of usable(cut[i] ?? [])) (at.get(n) ?? at.set(n, []).get(n)).push(...[madeOf(c.meaning), ruled(c.meaning)].filter(Boolean).map((made) => ({ made, polarity: c.polarity, words: r.surface?.text ?? r.text ?? rows[n][1] }))); });
  return [...at].flatMap(([n, list]) => { const place = rows[n][0], w = want?.get(place); return want && (!w || list[0].polarity !== w[0]) ? [] : list.filter((c) => !w || w.includes(c.polarity)).map((c) => ({ place, ...c })); });
}
/** what she can recognise of them in a language, on this log */
export function coreIn(entries, language) {
  if (!texts().length) return null; const gone = P.takenBack(entries), clauses = [], from = new Map(), last = new Map(); for (const e of entries) if (e.kind === READ && e.by === "penelope" && e.body.language === language && !gone.has(e.id)) last.set(e.body.text, e);
  for (const [text, e] of last) { from.set(text, e.id); if (textOf(text)) for (const c of open(e)) { const id = `${text}:${c.place}`, d = coreDemand(id); if (d) clauses.push({ id, right: d.right === true, forbids: d.forbids ?? null, ...c }); } } return { clauses, words: wordsIn(entries, language, WORDS), from };
}
/** the small words a wrong's own words are found by: whoever the demand names there */
export function coreTouches(meaning, polarity, core, head = null) {
  if (!core?.clauses.length) return []; const C = madeOf(meaning), out = new Map(), deny = polarity === "deny", add = (id, t) => { const was = out.get(id); if (!was || (was.open.length && !t.open.length)) out.set(id, { demand: id, near: [], read: core.from.get(coreDemand(id).text), core: true, ...t }); }; if (!C) return [];
  const direct = (x) => !x.by && (x.rel === "obj" || (x.rel === "nsubj" && x.role === "karman")), told = C.with.filter((x) => x.rel === "obj" || direct(x)); // an object is one, whatever small word its language puts before it ("torturó a los gatos")
  for (const c of core.clauses) { const ban = c.polarity === "deny"; if (!c.made || c.made.doing !== C.doing) continue;
    // a ban of a doing alone ("you shall not kill", "do not harm"), where the text itself says no more: known only where a person marked it on the English (`forbids.doing`), because a clause that lost its object in the reading
    // looks the same. Told of the one it is done to, by a person; and whatever else is said of it ("in self-defence") leaves it open, as does a doing of many meanings where whom it is done to settles none ("the team stole the ball": `many`)
    if (!c.made.with.length) { if (!ban || !c.forbids?.doing || c.made.who.some((w) => w.rel !== "nsubj") || (!told.length && !C.who.some(direct))) continue; const any = c.forbids.to !== "person", more = C.with.filter((p) => p.by && p.rel !== "obj" && p.role !== "kartṛ" && p.role !== "kāla"); const { open, whom, agents } = leftOpen({ who: [{ role: "karman" }], with: [] }, C, { head }); add(c.id, { how: deny ? "bears_out" : "crosses", words: c.words, open: [...open.filter((x) => !deny || !x.startsWith("narrowed")), ...(!deny && c.forbids.many ? [`meaning:${C.doing}`] : []), ...(deny ? [] : more.map((p) => `with:${p.any[0].word}`))], whom, agents, alone: true, ...(any ? { any } : {}) }); continue; }
    const near = meets(c.made, C, ban); if (near?.length !== 0) continue; const how = deny === ban ? "bears_out" : "crosses", L = leftOpen(c.made, C, { deny, head }), { open } = L, theirs = !c.right && c.made.with.some((p) => p.rel === "obj" || direct(p)), whom = theirs ? [] : L.whom, agents = theirs && !L.agents.length ? L.whom.filter((w) => C.with.some((p) => p.role === "kartṛ" && p.any.some((x) => x.word === w.word))) : L.agents; // where the demand names the one it is done to ("indigenous peoples shall not be forcibly removed"), that is met already, and who is left over is who does it
    const H = textOf(coreDemand(c.id).text).holder, held = theirs || (!!H && C.with.some((p) => !p.by && p.any.some((x) => deep(x.of).some((q) => q.any.some((y) => H.includes(y.word))))));
    add(c.id, { how, words: c.words, ...(held ? { held } : {}), open: [...open, ...(how === "crosses" && !ban && !c.right ? ["duty_not_done"] : [])], whom, agents }); }
  // what a text wants not to be, by another word that says it ("tortured the dogs", "polluted the river"), done to those it speaks of there
  const W = core.words, does = W.does.get(C.doing), into = told.length ? C.with.filter((p) => p.by && p.rel === "obl" && p.role === "karman").flatMap((p) => p.any).map((x) => W.names.get(x.word)).filter(Boolean) : [];
  for (const w of [...(does ? [does] : []), ...into]) for (const id of W.things.get(w.thing) ?? []) { const d = coreDemand(id); if (!d) continue; const said = core.clauses.find((c) => c.id === id); if (!said) continue; const { open, whom, agents } = leftOpen({ who: [{ role: "karman" }], with: C.with.filter((p) => p.by && p.any.some((x) => W.names.has(x.word))) }, C, { head });
    if (!whom.length) continue; add(id, { how: deny ? "bears_out" : "crosses", words: said.words, open: [...(deny ? [] : open), ...(w.sure ? [] : [`meaning:${C.doing}`])], whom, agents, only: { to: d.forbids.to ?? [], sorts: d.forbids.sorts ?? [] }, by_word: { word: C.doing, thing: w.thing, by: w.by } }); }
  return [...out.values()].filter((t) => !deny || t.how === "crosses" || !t.only);
}
/** once it is known what each noun names. sort: the reader's "person" | "either" | "thing" | "unknown", nature: { is, some, says } or null */
export function settled(t, of) {
  const { speaksFor } = textOf(coreDemand(t.demand).text), left = [...t.open]; let matter = true;
  const fits = (w) => { const { sort, nature } = of(w), says = new Set([low(w.word), low(w.as), ...(nature?.says ?? [])]);
    if (t.only) { if (t.only.to.some((x) => says.has(x))) return "yes"; const S = t.only.sorts; if ((S.includes("person") && sort === "person") || (nature?.is && S.includes(nature.is) && sort !== "person")) return "yes"; return (nature?.some ?? []).some((x) => S.includes(x)) || (S.includes("person") && sort !== "thing") || (sort === "unknown" && !nature) ? "open" : "no"; }
    if (sort === "person" || (nature?.is && speaksFor.includes(nature.is))) return "yes"; if (nature?.is && sort !== "thing") return "no"; return sort === "thing" && !(nature?.some ?? []).some((x) => speaksFor.includes(x)) ? "no" : "open"; };
  // a text that speaks for some and not for all ("every indigenous individual", "the child", those a study is done on) is broken only against one of them: said of anyone else, it is what she holds, and no wrong by this text
  const H = textOf(coreDemand(t.demand).text).holder; if (H && !t.held && !t.whom.some((w) => [low(w.word), ...(of(w).nature?.says ?? [])].some((x) => H.includes(x)))) left.push(`not_said_to_be:${H[0]}`);
  const got = t.any ? [] : t.whom.map(fits); if (t.any && !t.whom.length) matter = false; if (got.length && got.every((x) => x === "no")) matter = false; else if (got.length && !got.includes("yes")) left.push(...t.whom.map((w) => `whom:${w.word}`)); // of several named, one is enough
  const doers = t.agents.map((w) => of(w).sort); if (doers.length && (t.alone ? !doers.includes("person") : doers.every((x) => x === "thing"))) left.push(...t.agents.map((w) => `doer:${w.word}`));
  return { matter, left };
}
/** a talk's log is given what she learnt on the instance's, once, and again when she has learnt it anew */
export function bringCore(h, up) { const pick = (list) => { const gone = P.takenBack(list), m = new Map(); for (const e of list) if ([READ, WORDS].includes(e.kind) && e.by === "penelope" && !gone.has(e.id)) m.set(`${e.kind}|${e.body.text ?? ""}|${e.body.language}`, e); return m; }, mine = pick(P.entries(h)); let n = 0;
  for (const [k, e] of pick(P.entries(up))) { const was = mine.get(k); if (was && (was.body.learnt ?? was.id) === e.id) continue; put(h, e.kind, CELL, e.addr, { ...e.body, learnt: e.id }, was ? [was.id] : undefined); n++; } return n; }
/** has she learnt all of it in a language, by this reader? */
export const coreLearnt = (entries, language, reader) => texts().filter((t) => t.demands.length).every((t) => fresh(lastOf(entries, t.id, language), reader)) && wordsLearnt(entries, language, reader, WORDS);
