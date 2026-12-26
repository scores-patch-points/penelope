// text.mjs — ONE TEXT, WHO IS WHO IN IT, AND WHAT IT CLAIMS: Penelope's turns over a log that others have read, perceived and cut (owner, 2026-12-25: "repos should never call each other and all just write to an
// instances shared pharos"). The hub's `text.mjs` starts every part's step in turn; these are hers, and each takes its input from the log.
//   hold [source]                      who is who, weighed with the language's kept habit; she may hold none. Janus writes his links and what each mention may be when she asks (study.mjs)
//   tell <who says so> <source> <word@sentence> <word@sentence|none>    one "who is who" is told otherwise by a named source: she judges again only what read a changed being, and keeps the overturn as a
//                                      difference mark. CHECK=1: also weigh all afresh and compare
//   believe                            the claims janus cut, proposed, tested, landed: only what bears on what is new since she last believed
//   show                               what stands on the log, in words
// source: only the newest text of that source; left out, every text of the log (tell: "" for the newest text of all).
// env: as study.mjs; WHO_HABITS_DIR. English only so far: the habit asked for is English.
import { considerWhatChanged } from "../../organs/salient.mjs"; import { belief, openPenelope } from "../../organs/beliefs.mjs"; import { worded } from "../../organs/worded.mjs"; import { depositShares } from "../../organs/identity-beliefs.mjs"; import { depositCorrection, depositHeld, weigherFor } from "../../organs/who-held.mjs";
import { ask, dir, layerAt, newest, P, study } from "./study.mjs";
const [stage, ...rest] = process.argv.slice(2), LANG = "eng", S = study(""), h = openPenelope(dir, "reading"), say = (x) => console.log(JSON.stringify(x));
const texts = (source = null) => { const all = P.entries(h), gone = P.takenBack(all), t = all.filter((e) => e.kind === "observation" && e.body.doc && !gone.has(e.id) && (!source || e.body.source === source)); if (!t.length) throw new Error(source ? `no text of ${source} on this log` : "no text on this log"); return source ? t.slice(-1) : t; };
const of = (kind, doc) => [...newest(h, kind, (e) => e.body.doc === doc).values()];
/** the weigher for the mentions as khôra admitted them; without a kept habit she stops, and says why */
const weigher = async (doc) => { const W = await weigherFor(LANG, { admission: P.entries(h).filter((e) => e.kind === "khora.admission_run" && e.addr === `sha256:${doc}`).at(-1)?.body.habit ?? null }); if (!W.weigh) throw new Error(`${W.gap.gap}: ${W.gap.detail}`); return W; };
const heard = (doc) => { const layer = layerAt(h, doc); S.label([layer]); return layer; };
if (stage === "hold") for (const o of texts(rest[0])) {
  const doc = o.body.doc, W = await weigher(doc), layer = heard(doc), { wrote } = S.linked({ doc }, { write: "links" }), { links, offered, added } = S.written(doc, W.reach); say({ janus: "related", links: wrote.added, offers: added, reach: W.reach });
  const told = new Map(of("penelope.join", doc).filter((e) => e.body.basis === "told").map((e) => [e.body.from, e.body.to])), out = W.weigh(layer, links, { offered, told });
  const restOn = new Map(of("janus.possibilities", doc).map((e) => [e.addr.slice("possible:".length), e.id])), have = newest(h, "belief_share", (e) => e.body.doc === doc), shape = (s) => new Map([...s].map(([k, v]) => [k, v.map((c) => ({ to: c.to, p: c.p, difference: null }))]));
  depositShares({ P, dir, doc }, [["habit_first", shape(out.first.shares)], ["habit_revised", shape(out.revised.shares)]], restOn, have);
  say({ penelope: "who is who", judged: depositHeld({ P, dir, doc }, out, { habit: W.habit, restOn }).added, joined: out.revised.pointer.size, habit: `${W.habit.name} ${W.habit.sha256.slice(0, 12)}` });
} else if (stage === "tell") {
  const [by, source, what, as] = rest; if (!as) throw new Error("usage: text.mjs tell <who says so> <source, or \"\"> <word@sentence> <word@sentence|none>"); const doc = texts(source || null).at(-1).body.doc, W = await weigher(doc), layer = heard(doc);
  const find = (spec) => { const [w, s] = spec.split("@"), hit = layer.mentions.filter((m) => m.kind === "written" && m.order === +s - 1 && layer.sentences.find((x) => x.order === m.order).rows.find((x) => String(x.id) === String(m.row)).form === w); if (hit.length !== 1) throw new Error(`${spec}: ${hit.length} mentions; name one as word@sentence`); return hit[0].entry; };
  const { links, offered } = S.written(doc, W.reach), out = depositCorrection({ P, dir, doc }, { layer, links, offered, from: find(what), to: as === "none" ? null : find(as), by, check: process.env.CHECK === "1" }, W);
  say({ penelope: "told", by, what, is: as, judgedAgain: `${out.rejudged.size} of ${out.judgements}`, moved: out.moved.size, joinsWritten: out.joinsWritten, habit: W.habit.loaded, cluesLookedUp: `${out.cluesLooked} of ${out.cluesHeld} learned`, ...(out.agrees ? { weighedAfresh: `${out.agrees.differ} mentions differ (${out.agrees.judgedAfresh} judged)` } : {}), ...(out.gap ? { gap: out.gap } : {}) });
  if (out.clues) console.log(`  carried the old call (score ${out.clues.score.old.toFixed(2)}): ${out.clues.old.slice(0, 4).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(" | ")}`);
} else if (stage === "believe") {
  const r = considerWhatChanged(h); say({ penelope: "beliefs", wrote: r.wrote.length, read: r.mode, entriesRead: r.entriesRead });
} else if (stage === "show") {
  // the claims that stand: the newest at each address, and none that was taken back or whose text was
  const all = P.entries(h), gone = P.takenBack(all), clauses = [...new Map(worded(all).filter((e) => e.kind === "clause" && !gone.has(e.id) && !gone.has(e.body.observation)).map((e) => [e.addr, e])).values()].sort((a, b) => a.body.record - b.body.record);
  const letter = new Map(), called = new Map(); // the referents as they appear in the claims, lettered in order of appearance; what each was called
  const tag = (id) => { let l = letter.get(id); if (!l) { const i = letter.size; l = (i >= 26 ? String(Math.floor(i / 26)) : "") + String.fromCharCode(65 + (i % 26)); letter.set(id, l); } return l; };
  const inWords = (m) => {
    const node = new Map(m.nodes.map((n) => [n.key, n])), mark = new Map(m.markers.map((x) => [x.key, x]));
    const put = (k) => { const n = node.get(k), kids = m.arcs.filter((a) => a.from === k).map((a) => `${a.panini ?? a.rel}: ${put(a.to)}`), ms = n.markers.map((x) => mark.get(x)?.lemma).filter(Boolean), id = n.referent ?? null; if (id) { const t = tag(id); (called.get(t) ?? called.set(t, new Set()).get(t)).add(n.lemma); }
      const hid = n.unwritten ? ` (unwritten #${tag(n.unwritten)})` : ""; return `${[...ms, n.lemma].join(" ")}${id ? ` #${tag(id)}` : ""}${hid}${kids.length ? ` [${kids.join("; ")}]` : ""}`; };
    return put(m.arcs.find((a) => !a.from).to);
  };
  const again = (keys) => keys.length - new Set(keys).size;
  for (const o of texts()) {
    const layer = layerAt(h, o.body.doc), at = new Map(layer.mentions.map((m) => [m.entry, m])), mine = clauses.filter((e) => e.body.observation === o.id);
    const word = (id) => { const m = at.get(id); if (!m) return "?"; const r = layer.sentences.find((s) => s.order === m.order).rows.find((x) => String(x.id) === String(m.row)); return `${m.kind === "written" ? r.form : `(subject of ${r.form})`} s${m.order + 1}`; };
    console.log(`\nsaid by ${o.body.source}:`); o.body.records.forEach((r, i) => console.log(`  s${i + 1}  ${r.surface.text}`));
    console.log("who is who, as Penelope holds it:"); const place = new Map(layer.mentions.map((m, i) => [m.entry, i])), WHY = { given: "  (same word, given by janus)", told: "  (told)", sieve: "  (a safe pass)" };
    for (const e of of("penelope.join", o.body.doc).filter((x) => x.body.standing === "held").sort((a, b) => place.get(a.body.from) - place.get(b.body.from))) console.log(`  ${word(e.body.from)} = ${word(e.body.to)}${WHY[e.body.basis] ?? ""}`);
    for (const e of all.filter((x) => x.kind === "reading.difference" && x.body.doc === o.body.doc)) console.log(`  overturned: ${word(e.body.mention)} was ${e.body.was.to ? `= ${word(e.body.was.to)}` : "none"}, ${e.body.now.by} told ${e.body.now.to ? `= ${word(e.body.now.to)}` : "none"}`);
    console.log("claims:"); for (const c of mine) console.log(`  s${c.body.record + 1} ${c.body.polarity === "deny" ? "NOT " : ""}${inWords(c.body.meaning)}  → ${c.body.asserted ? belief(h, c.body.key).state : "not asserted"}`);
    console.log("referents, and what the claims call each:"); for (const [t, words] of called) console.log(`  #${t}  ${[...words].join(" · ")}`); called.clear();
    const plain = ask("janus", o.body.records.map((r) => ({ meaning: r.meaning, language: r.language })), "clauses").flat().filter((c) => c.asserted).map((c) => c.key), named = mine.filter((e) => e.body.asserted).map((e) => e.body.key);
    console.log(`claims said again: ${again(plain)} of ${plain.length} on the words alone, ${again(named)} of ${named.length} with who written in`);
  }
  const by = {}; for (const e of all) if (!["frame", "kind"].includes(e.kind)) by[`${e.by} ${e.kind}`] = (by[`${e.by} ${e.kind}`] ?? 0) + 1;
  console.log("\nwritten to the log:"); for (const [k, n] of Object.entries(by).sort()) console.log(`  ${String(n).padStart(4)}  ${k}`);
} else { console.error("refused: usage: text.mjs hold [source] | tell <who says so> <source> <word@s> <word@s|none> | believe | show"); process.exit(2); }
process.exit(0);
