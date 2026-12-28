// eval/standing/run.mjs — the rule of PREREG.md over who-is-who marked by people.  node eval/standing/run.mjs <CorefUD data folder> [corpus…]
import { createReadStream, readdirSync } from "node:fs"; import { createInterface } from "node:readline"; import { join } from "node:path";
import { standingOf, companyOf, surprise, leads } from "./standing.mjs"; import { dealer } from "../../organs/form.mjs";
const [, , ROOT, ...ONLY] = process.argv, SEED = "standing-2026-12-28", ROLES = new Set(["nsubj", "obj", "iobj", "obl"]);
/** the marked mentions of one sentence: head word index → entity id (the shortest mention a word heads) */
function heads(S) { const at = new Map(S.map((f, i) => [f[0], i])), open = {}, spans = [], H = new Map();
  S.forEach((f, i) => { const e = f[9].split("|").find((a) => a.startsWith("Entity=")); if (!e) return;
    for (const m of e.slice(7).matchAll(/\(([^()]*)\)|\(([^()]*)|([^()]+)\)/g)) { const id = (m[1] ?? m[2] ?? m[3]).split("-")[0].replace(/\[.*/, ""); if (m[1] !== undefined) spans.push([i, i, id]); else if (m[2] !== undefined) (open[id] ??= []).push(i); else if (open[id]?.length) spans.push([open[id].pop(), i, id]); } });
  for (const [a, b, id] of spans.sort((x, y) => (x[1] - x[0]) - (y[1] - y[0]))) for (let j = a; j <= b; j++) { if (S[j][0].includes(".")) continue; const h = at.get(S[j][6]); if (h === undefined || h < a || h > b) { if (!H.has(j)) H.set(j, id); break; } }
  return { H, at }; }
async function docsOf(file) { const docs = []; let D = null, S = []; const flush = () => { if (S.length && D) D.push(S); S = []; };
  for await (const l of createInterface({ input: createReadStream(file) })) { if (l.startsWith("# newdoc")) { flush(); D = []; docs.push(D); } else if (!l) flush(); else if (l[0] !== "#") { const f = l.split("\t"); if (!f[0].includes("-")) S.push(f); } }
  flush(); return docs; }
function linksOf(doc, d) { const words = doc.map((s) => s.length), all = words.reduce((a, b) => a + b, 0), L = [], name = new Map(); let n = 0;
  doc.forEach((S, si) => { const half = n * 2 < all ? "a" : "b", w = `${d}${half}`; n += words[si]; const { H, at } = heads(S), of = new Map();
    for (const [j, id] of H) { const rel = S[j][7], h = at.get(S[j][6]); if (!ROLES.has(rel.split(":")[0]) || h === undefined || S[h][3] !== "VERB") continue; const r = `${w}:${id}`; (of.get(h) ?? of.set(h, []).get(h)).push({ karaka: null, rel: rel.split(":").slice(0, 2).join(":"), referent: r, open: false }); const c = name.get(r) ?? name.set(r, {}).get(r); if (["NOUN", "PROPN"].includes(S[j][3])) c[S[j][2]] = (c[S[j][2]] ?? 0) + 1; }
    for (const [h, slots] of of) L.push({ body: { doc: w, doing: { alias_key: S[h][2] }, slots } }); });
  return { L, name }; }
const dealIn = (L) => { const r = dealer(`${SEED}|fill`), by = new Map(); for (const l of L) (by.get(l.body.doc) ?? by.set(l.body.doc, []).get(l.body.doc)).push(l); const out = [];
  for (const ls of by.values()) { const all = ls.flatMap((l) => l.body.slots.map((s) => s.referent)); for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } let i = 0; for (const l of ls) out.push({ body: { ...l.body, slots: l.body.slots.map((s) => ({ ...s, referent: all[i++] })) } }); } return out; };
const ent = (r) => r.replace(/^(\d+)[ab]:/, "$1:"), mark = (P) => { const right = P.filter(([a, b]) => ent(a) === ent(b)).length; return `${right}/${P.length}`; };
const T = {}; const add = (k, P) => { const t = (T[k] ??= [0, 0]); t[0] += P.filter(([a, b]) => ent(a) === ent(b)).length; t[1] += P.length; };
for (const c of readdirSync(ROOT).filter((x) => !ONLY.length || ONLY.some((o) => x.includes(o)))) {
  const f = readdirSync(join(ROOT, c)).find((x) => x.endsWith("train.conllu")); if (!f) continue; const long = (await docsOf(join(ROOT, c, f))).filter((d) => d.reduce((a, s) => a + s.length, 0) >= 1500);
  const r = dealer(`${SEED}|${c}`), pick = long.map((d) => [r(), d]).sort((a, b) => a[0] - b[0]).slice(0, 40).map((x) => x[1]); if (pick.length < 2) { console.log(`${c}: ${pick.length} long documents, left out`); continue; }
  const L = [], name = new Map(); pick.forEach((d, i) => { const x = linksOf(d, i); L.push(...x.L); for (const [k, v] of x.name) name.set(k, v); });
  const same = pick.map((_, i) => [`${i}a`, `${i}b`]), other = pick.map((_, i) => [`${i}a`, `${(i + 1) % pick.length}b`]), W = companyOf(L), worth = surprise(W), go = (LL, pairs) => standingOf(LL, { seed: SEED, pairs }).map((x) => x.referents);
  const mates = same.reduce((n, [a, b]) => n + [...(W.get(a)?.keys() ?? [])].filter((k) => W.get(b)?.has(k.replace(/^(\d+)a/, "$1b"))).length, 0), D = dealIn(L), plain = (pairs) => pairs.flatMap(([a, b]) => leads(W.get(a) ?? new Map(), W.get(b) ?? new Map(), worth).map((x) => [x.a, x.b]));
  const top = (k) => Object.entries(name.get(k) ?? {}).sort((x, y) => y[1] - x[1])[0]?.[0], spell = (pairs) => pairs.flatMap(([a, b]) => { const B = new Map([...(W.get(b)?.keys() ?? [])].map((k) => [top(k), k])); return [...(W.get(a)?.keys() ?? [])].filter((k) => top(k) && B.has(top(k))).map((k) => [k, B.get(top(k))]); });
  const R = { "rule, same": go(L, same), "rule, other": go(L, other), "dealt, same": go(D, same), "dealt, other": go(D, other), "plain, same": plain(same), "plain, other": plain(other), "spelling, same": spell(same), "spelling, other": spell(other) }; 
  if (process.env.EXPLORE) { const both = ([a, b]) => { const x = W.get(a.split(":")[0]).get(a), y = W.get(b.split(":")[0]).get(b); return [...x].filter((k) => y.has(k)).length; }; for (const n of [1, 2, 3]) for (const [w, p] of [["same", same], ["other", other]]) R[`name+${n}, ${w}`] = spell(p).filter((x) => both(x) >= n); }
  for (const [k, P] of Object.entries(R)) add(k, P); (T.mates ??= [0, 0])[1] += mates;
  console.log(`${c}: ${pick.length} docs, ${L.length} links, ${mates} with a mate | ${Object.entries(R).map(([k, P]) => `${k} ${mark(P)}`).join(" | ")}`); }
console.log("\nALL " + Object.entries(T).map(([k, [a, b]]) => `${k} ${a}/${b}`).join(" | "));
