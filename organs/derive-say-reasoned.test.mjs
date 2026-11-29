// organs/derive-say-reasoned.test.mjs — the wired path, with falsifiers. Declared before the first run.
//   F1 NO-OP        with no attacks the result is identical to deriveSay (said texts, refusals, closure). One difference falsifies.
//   F2 GOLD         with random attacks, what is said equals plain deriveSay on the STANDING sentences alone, where standing is computed by an independent route (every complete extension,
//                   enumerated). And no said sentence cites a sentence that does not stand.
//   F3 THE POINT    a loop that deriveSay vetoes outright is settled when one premise defeats the other: the products that follow are said, and a plain run says nothing.
//   F4 SKEPTICAL    a mutual attack leaves both undecided and neither feeds a product.
//   F5 ROUTED       the grounded step through the ants' router gives the same result on every arm (fixed, learned, shuffled, oracle).
//   F6 NO MODEL     zero requests. Typed refusals for a bad attack. Names are ones the reader's prior has never seen.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test organs/derive-say-reasoned.test.mjs
import { test, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import https from "node:https";
import { deriveSay, loadKhora, seenByReader } from "./derive-say.mjs";
import { deriveSayReasoned } from "./derive-say-reasoned.mjs";
import { haveReasoners } from "./janus-reasoners.mjs";
import { routerDeps, makeRouter, haveRouter } from "./reasoner-router.mjs";
import { kernelHas } from "./kernel-reach.mjs";

const skip = haveReasoners() && kernelHas("khora", "native/organs/derivation.js") ? false : "janus-or-khora-absent";
const T = (name, fn) => test(name, { skip }, fn);
const GIVER = "owner:wiring-fixture";
let requests = 0; const orig = { fetch: globalThis.fetch, hreq: http.request, sreq: https.request };
globalThis.fetch = (...a) => { requests += 1; return orig.fetch(...a); }; http.request = (...a) => { requests += 1; return orig.hreq(...a); }; https.request = (...a) => { requests += 1; return orig.sreq(...a); };
after(() => { globalThis.fetch = orig.fetch; http.request = orig.hreq; https.request = orig.sreq; });
const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const SYL = ["zor", "bla", "quen", "lo", "mar", "vel", "pel", "tra", "dun", "ska", "mo", "ri", "kel", "fa", "nu", "gor", "thi", "wen", "sul"];
async function names(r, n) { const K = await loadKhora(), out = []; while (out.length < n) { let w = ""; for (let i = 0, k = 2 + Math.floor(r() * 2); i < k; i += 1) w += SYL[Math.floor(r() * SYL.length)]; const nm = w[0].toUpperCase() + w.slice(1); if (!out.includes(nm) && !seenByReader(K, nm)) out.push(nm); } return out; }
const said = (r) => r.said.map((s) => s.text).sort();
// independent gold: grounded = intersection of all complete extensions, by enumeration
function groundedGold(n, attacks) {
  const args = Array.from({ length: n }, (_, i) => i), subs = []; for (let m = 0; m < (1 << n); m += 1) subs.push(new Set(args.filter((i) => (m >> i) & 1)));
  const att = (S, b) => attacks.some(([x, y]) => y === b && S.has(x)), cf = (S) => !attacks.some(([x, y]) => S.has(x) && S.has(y));
  const F = (S) => new Set(args.filter((a) => attacks.filter(([, y]) => y === a).every(([x]) => att(S, x))));
  const complete = subs.filter((S) => cf(S) && S.size === F(S).size && [...S].every((a) => F(S).has(a)));
  return args.filter((a) => complete.every((S) => S.has(a)));
}

T("F1 NO-OP: with no attacks the wrapper is deriveSay, on 150 seeded chains", async () => {
  const r = lcg(81); let compared = 0;
  for (let i = 0; i < 150; i += 1) {
    const k = 2 + Math.floor(r() * 4), nm = await names(r, k + 1), sentences = Array.from({ length: k }, (_, j) => `${nm[j]} succeeded ${nm[j + 1]}.`);
    const a = await deriveSay({ sentences, relation: "succeed", giver: GIVER }), b = await deriveSayReasoned({ sentences, relation: "succeed", giver: GIVER });
    assert.deepEqual(said(b), said(a)); assert.deepEqual(b.refused, a.refused); assert.deepEqual(b.plain.sort(), a.plain.sort()); assert.deepEqual([b.defeated, b.undecided], [[], []]); compared += 1;
  }
  assert.equal(compared, 150);
});
T("F2 GOLD: with random attacks, what is said equals plain deriveSay on the standing sentences, and no product cites a sentence that does not stand (200 seeded)", async (t) => {
  const r = lcg(82); let withDefeat = 0, differs = 0;
  for (let i = 0; i < 200; i += 1) {
    const k = 3 + Math.floor(r() * 3), nm = await names(r, k + 1), sentences = Array.from({ length: k }, (_, j) => `${nm[j]} succeeded ${nm[j + 1]}.`), attacks = [];
    for (let a = 0; a < k; a += 1) for (let b = 0; b < k; b += 1) if (a !== b && r() < 0.2) attacks.push([a, b]);
    const stand = groundedGold(k, attacks), wired = await deriveSayReasoned({ sentences, attacks, relation: "succeed", giver: GIVER, shape: "transitive" });
    assert.deepEqual(wired.standing, stand.map((x) => "s" + x).sort(), "standing differs from the enumerated gold");
    const plainOnStanding = await deriveSay({ sentences: stand.map((x) => sentences[x]), relation: "succeed", giver: GIVER, shape: "transitive" });
    assert.deepEqual(said(wired), said(plainOnStanding), JSON.stringify({ sentences, attacks }));
    for (const s of wired.said) for (const addr of s.provenance) assert.ok(wired.standing.includes("s" + addr.slice(5, addr.indexOf("#"))), "a product cites a sentence that does not stand: " + addr);
    if (stand.length < k) withDefeat += 1; if (said(wired).join() !== said(await deriveSay({ sentences, relation: "succeed", giver: GIVER, shape: "transitive" })).join()) differs += 1;
  }
  t.diagnostic(`F2: ${withDefeat} of 200 fixtures had a sentence that did not stand; in ${differs} the wired result differs from running deriveSay on all of them`);
  assert.ok(withDefeat > 0 && differs > 0, "the attacks mattered somewhere");
});
T("F3 THE POINT: a loop that deriveSay vetoes outright is settled by one defeat, and the products that follow are said", async () => {
  const sentences = ["Zorblat succeeded Quenlo.", "Quenlo succeeded Zorblat.", "Zorblat succeeded Marivel.", "Marivel succeeded Pell."];
  const plain = await deriveSay({ sentences, relation: "succeed", giver: GIVER, shape: "transitive" });
  assert.deepEqual(said(plain), [], "plain: the loop vetoes everything"); assert.ok(plain.refused.some((x) => x.type === "vetoed"));
  const wired = await deriveSayReasoned({ sentences, attacks: [[1, 0]], relation: "succeed", giver: GIVER, shape: "transitive" });
  assert.deepEqual(wired.standing, ["s1", "s2", "s3"]); assert.deepEqual(wired.defeated, ["s0"]);
  assert.deepEqual(said(wired), ["Quenlo succeeded Marivel.", "Quenlo succeeded Pell.", "Zorblat succeeded Pell."]);
  const d = wired.refused.find((x) => x.type === "defeated"); assert.deepEqual([d.index, d.by], [0, [1]]);
  assert.ok(!wired.refused.some((x) => x.type === "vetoed"), "the loop is gone, so no veto");
});
T("F4 SKEPTICAL: a mutual attack leaves both undecided and neither feeds a product", async () => {
  const sentences = ["Zorblat succeeded Quenlo.", "Quenlo succeeded Zorblat.", "Quenlo succeeded Marivel."];
  const w = await deriveSayReasoned({ sentences, attacks: [[0, 1], [1, 0]], relation: "succeed", giver: GIVER, shape: "transitive" });
  assert.deepEqual(w.standing, ["s2"]); assert.deepEqual(w.undecided, ["s0", "s1"]); assert.deepEqual(w.defeated, []);
  assert.deepEqual(said(w), []); assert.equal(w.refused.filter((x) => x.type === "undecided").length, 2);
});
T("F5 ROUTED: the grounded step through the ants' router gives the same result on every arm", { skip: skip || (haveRouter() ? false : "router-absent") }, async () => {
  const deps = await routerDeps(), r = lcg(83);
  for (let i = 0; i < 40; i += 1) {
    const k = 3 + Math.floor(r() * 4), nm = await names(r, k + 1), sentences = Array.from({ length: k }, (_, j) => `${nm[j]} succeeded ${nm[j + 1]}.`), attacks = [];
    for (let a = 0; a < k; a += 1) for (let b = 0; b < k; b += 1) if (a !== b && r() < 0.2) attacks.push([a, b]);
    const base = await deriveSayReasoned({ sentences, attacks, relation: "succeed", giver: GIVER, shape: "transitive" });
    for (const arm of ["fixed", "learned", "shuffled", "oracle"]) {
      const router = makeRouter(deps, { budget: 5000, rng: deps.P.lcg(i + 1) }), w = await deriveSayReasoned({ sentences, attacks, router, arm, relation: "succeed", giver: GIVER, shape: "transitive" });
      assert.deepEqual(said(w), said(base), arm); assert.deepEqual(w.standing, base.standing, arm); assert.ok(w.routedBy && w.routedBy.arm === arm);
    }
  }
});
T("F6: a bad attack is a typed refusal, and no request of any kind was made", async () => {
  await assert.rejects(() => deriveSayReasoned({ sentences: ["Zorblat succeeded Quenlo."], attacks: [[0, 5]], relation: "succeed", giver: GIVER }), TypeError);
  await assert.rejects(() => deriveSayReasoned({ sentences: ["Zorblat succeeded Quenlo."], attacks: [["a", 0]], relation: "succeed", giver: GIVER }), TypeError);
  assert.equal(requests, 0);
});
