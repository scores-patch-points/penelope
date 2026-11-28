// organs/derive-say.test.mjs — the controls that must fail, and the one that must pass.
// Run: node --test organs/derive-say.test.mjs
// Sibling checkouts are reached only through kernel-reach: with khora absent every test SKIPS with the typed reason.
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import https from "node:https";
import { deriveSay, loadKhora, seenByReader, liveProducts } from "./derive-say.mjs";
import { kernelHas } from "./kernel-reach.mjs";

const skip = kernelHas("khora", "native/organs/derivation.js") ? false : "khora-absent";
const T = (name, fn) => test(name, { skip }, fn);
const GIVER = "owner:test-fixture";
const CHAIN = ["Zorblat succeeded Quenlo.", "Quenlo succeeded Marivel.", "Marivel succeeded Pell."];
const said = (r) => r.said.map((s) => s.text).sort();

T("the names are ones the reader's prior has never seen (so 'never seen' is measured, not assumed)", async () => {
  const K = await loadKhora();
  for (const n of ["Zorblat", "Quenlo", "Marivel", "Pell"]) assert.equal(seenByReader(K, n), false, n);
  assert.equal(seenByReader(K, "succeeded"), true, "control: a word the prior has seen is found");
});

T("PASS: a chain of three premises yields exactly its three never-written consequences, each gated", async () => {
  const r = await deriveSay({ sentences: CHAIN, relation: "succeed", giver: GIVER });
  assert.deepEqual(said(r), ["Quenlo succeeded Pell.", "Zorblat succeeded Marivel.", "Zorblat succeeded Pell."]);
  for (const s of r.said) {
    assert.ok(!CHAIN.includes(s.text), "the sentence is not one a premise wrote");
    assert.deepEqual(s.recovered, { verb: s.triple.verb, subject: s.triple.subject, object: s.triple.object }, "read back, it is the same proposition");
    assert.ok(r.plain.includes(`${s.triple.subject}|${s.triple.verb}|${s.triple.object}`), "inside the plain closure");
    assert.ok(s.provenance.length >= 4 && s.premises.length >= 2, "it rests on at least two premises, with byte addresses");
    assert.equal(s.giver, GIVER);
    assert.ok(s.segs.some((g) => g.kind === "grammar") && s.segs.some((g) => g.kind === "source"), "the verb is realized, the names are copied");
  }
  const two = r.said.find((s) => s.text === "Zorblat succeeded Pell.");
  assert.equal(two.depth, 2, "the two-hop product is one the circuit reached by composing a product");
  assert.equal(r.walled, true, "no premise's witnesses moved");
});

T("CONTROL no giver: a candidate declaration yields nothing, and it says so (a measured zero)", async () => {
  const r = await deriveSay({ sentences: CHAIN, relation: "succeed", giver: null });
  assert.equal(r.said.length, 0);
  assert.ok(r.refused.some((x) => x.type === "no_licence"));
});

T("CONTROL mixed relation: a chain that changes relation is heard and never composed", async () => {
  const r = await deriveSay({ sentences: ["Zorblat defeated Quenlo.", "Quenlo succeeded Marivel."], relation: "succeed", giver: GIVER });
  assert.equal(r.said.length, 0);
});

T("CONTROL cycle: a loop refutes the giver's claim, so even the valid product over the exit is withheld, and the refusal is typed", async () => {
  const loop = await deriveSay({ sentences: ["Zorblat succeeded Quenlo.", "Quenlo succeeded Zorblat."], relation: "succeed", giver: GIVER });
  assert.deepEqual(loop.said, [], "a pure loop says nothing, and in particular nothing succeeds itself");
  const exit = await deriveSay({ sentences: ["Zorblat succeeded Quenlo.", "Quenlo succeeded Zorblat.", "Quenlo succeeded Marivel."], relation: "succeed", giver: GIVER });
  assert.deepEqual(exit.said, [], "Zorblat→Marivel is in the plain closure, yet it is withheld: the premises refute the closure it rests on");
  const v = exit.refused.find((x) => x.type === "vetoed");
  assert.ok(v && v.why.includes("cycle"), JSON.stringify(exit.refused));
  assert.ok(exit.plain.includes("zorblat|succeed|marivel"), "the unlicensed closure WOULD have said it: the veto is the difference");
});

T("CONTROL tense: premises in different tenses are not composed (no time frame is on the record)", async () => {
  const r = await deriveSay({ sentences: ["Zorblat succeeded Quenlo.", "Quenlo succeeds Marivel."], relation: "succeed", giver: GIVER });
  assert.equal(r.said.length, 0);
  assert.ok(r.refused.some((x) => x.type === "tense_mismatch"), JSON.stringify(r.refused));
});

T("CONTROL perturbation: rotate the objects and the said set MOVES; a derivation that did not read its premises would not", async () => {
  const real = await deriveSay({ sentences: CHAIN, relation: "succeed", giver: GIVER });
  const rotated = ["Zorblat succeeded Marivel.", "Quenlo succeeded Pell.", "Marivel succeeded Quenlo."];
  const moved = await deriveSay({ sentences: rotated, relation: "succeed", giver: GIVER });
  assert.notDeepEqual(said(real), said(moved));
  // (a rotation of a chain can keep a path: Z→M→Q→P still reaches Pell, so the check is the set difference, not one sentence)
  assert.ok(said(real).some((t) => !said(moved).includes(t)), "the real run says something the rotated premises do not license");
  assert.ok(said(moved).some((t) => !said(real).includes(t)), "and the rotated run says something the real premises do not");
});

T("CONTROL concession: take back a premise and every product resting on it is withdrawn; the others stand", async () => {
  const K = await loadKhora();
  const r = await deriveSay({ sentences: CHAIN, relation: "succeed", giver: GIVER });
  assert.equal(liveProducts(r, K).length, 3);
  const { deriv, hl, log } = { ...r.ledger };
  const premiseId = "zorblat|succeed|quenlo";
  const c = deriv.concedePremise(log, premiseId, { trigger: "test: the first sentence was a misreading" });
  assert.equal(c.refused, null);
  const live = deriv.foldDerived(c.log).map((d) => d.id).sort();
  assert.deepEqual(live, ["derived:quenlo|succeed|pell"], "only the product that did not rest on the conceded premise stands");
  assert.deepEqual(c.withdrawn.map((w) => w.id).sort(), ["derived:zorblat|succeed|marivel", "derived:zorblat|succeed|pell"]);
});

T("TENSE is read off the surface form: 'followed' (tagger feats '_') and the irregular 'led' are regenerated by the grammar; an unseen irregular is a typed refusal", async () => {
  const f = await deriveSay({ sentences: ["Zorblat followed Quenlo.", "Quenlo followed Marivel.", "Marivel followed Pell."], relation: "follow", giver: GIVER });
  assert.deepEqual(said(f), ["Quenlo followed Pell.", "Zorblat followed Marivel.", "Zorblat followed Pell."]);
  const l = await deriveSay({ sentences: ["Zorblat led Quenlo.", "Quenlo led Marivel.", "Marivel led Pell."], relation: "lead", giver: GIVER });
  assert.deepEqual(said(l), ["Quenlo led Pell.", "Zorblat led Marivel.", "Zorblat led Pell."], "the irregular form comes from the grammar's measured table, not from a copied word");
  assert.ok(l.said[0].segs.some((g) => g.kind === "grammar" && g.text === "led"));
  const k = await deriveSay({ sentences: ["Zorblat sank Quenlo.", "Quenlo sank Marivel.", "Marivel sank Pell."], relation: "sink", giver: GIVER });
  assert.equal(k.said.length, 0);
  assert.ok(k.refused.some((x) => x.type === "relation_unheard"), "the hole is named, not silent: " + JSON.stringify(k.refused));
});

T("SHAPE is the giver's claim: a tree is vetoed as an ordered adjacency and composed as a bare transitive relation; a loop is vetoed under both", async () => {
  const tree = ["Zorblat succeeded Quenlo.", "Zorblat succeeded Marivel.", "Quenlo succeeded Pell."];
  const adj = await deriveSay({ sentences: tree, relation: "succeed", giver: GIVER, shape: "adjacency" });
  assert.equal(adj.said.length, 0);
  assert.ok(adj.refused.some((x) => x.type === "vetoed" && x.why.includes("uniqueness")), JSON.stringify(adj.refused));
  const tr = await deriveSay({ sentences: tree, relation: "succeed", giver: GIVER, shape: "transitive" });
  assert.deepEqual(said(tr), ["Zorblat succeeded Pell."], "exactly the one product the tree licenses: Zorblat→Quenlo→Pell");
  const diamond = ["Zorblat succeeded Quenlo.", "Zorblat succeeded Marivel.", "Quenlo succeeded Pell.", "Marivel succeeded Pell."];
  assert.deepEqual(said(await deriveSay({ sentences: diamond, relation: "succeed", giver: GIVER, shape: "transitive" })), ["Zorblat succeeded Pell."], "two paths, one product");
  const loop = ["Zorblat succeeded Quenlo.", "Quenlo succeeded Zorblat.", "Quenlo succeeded Marivel."];
  for (const shape of ["adjacency", "transitive"]) {
    const r = await deriveSay({ sentences: loop, relation: "succeed", giver: GIVER, shape });
    assert.equal(r.said.length, 0, shape);
    assert.ok(r.refused.some((x) => x.type === "vetoed"), shape);
  }
  await assert.rejects(() => deriveSay({ sentences: tree, relation: "succeed", giver: GIVER, shape: "equivalence" }), /shape/);
});

T("CONTROL unreadable: a verb the reader never saw is a typed refusal, not a guess (a recorded limit of the reader)", async () => {
  const r = await deriveSay({ sentences: ["Zorblat outranks Quenlo.", "Quenlo outranks Marivel."], relation: "outrank", giver: GIVER });
  assert.equal(r.said.length, 0);
  assert.equal(r.refused.filter((x) => x.type === "unreadable").length, 2);
});

T("CONTROL language: no codec is a typed gap, never English by default", async () => {
  const r = await deriveSay({ sentences: ["Zorblat succedió a Quenlo."], relation: "succeed", giver: GIVER, lang: "es" });
  assert.equal(r.said.length, 0);
  assert.equal(r.refused[0].type, "no_codec");
});

T("NO MODEL: zero requests of any kind leave the process (fetch, http, https), with every mouth door pointed at a counting stub", async () => {
  const hits = [];
  const stub = http.createServer((req, res) => { hits.push(`${req.method} ${req.url}`); res.end("{}"); });
  await new Promise((r) => stub.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${stub.address().port}`;
  const saved = { fetch: globalThis.fetch, hreq: http.request, sreq: https.request, env: { ...process.env } };
  let calls = 0;
  globalThis.fetch = (...a) => { calls += 1; return saved.fetch(...a); };
  http.request = (...a) => { calls += 1; return saved.hreq(...a); };
  https.request = (...a) => { calls += 1; return saved.sreq(...a); };
  Object.assign(process.env, { PENELOPE_MOUTH_URL: url, OLLAMA_HOST: url, HEIMDALL_URL: url });
  try {
    const r = await deriveSay({ sentences: CHAIN, relation: "succeed", giver: GIVER });
    assert.equal(r.said.length, 3);
  } finally {
    globalThis.fetch = saved.fetch; http.request = saved.hreq; https.request = saved.sreq;
    for (const k of ["PENELOPE_MOUTH_URL", "OLLAMA_HOST", "HEIMDALL_URL"]) { if (saved.env[k] === undefined) delete process.env[k]; else process.env[k] = saved.env[k]; }
    await new Promise((r) => stub.close(r));
  }
  assert.equal(calls, 0, "no request was attempted");
  assert.equal(hits.length, 0, "the stub saw none");
});

T("the counter counts: a request made through each wrapped door is seen (so zero above means zero, not a blind counter)", async () => {
  const hits = [];
  const stub = http.createServer((req, res) => { hits.push(req.url); res.end("{}"); });
  await new Promise((r) => stub.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${stub.address().port}/ping`;
  let calls = 0;
  const orig = http.request;
  http.request = (...a) => { calls += 1; return orig(...a); };
  try { await new Promise((res, rej) => { const q = http.request(url, (resp) => { resp.resume(); resp.on("end", res); }); q.on("error", rej); q.end(); }); }
  finally { http.request = orig; await new Promise((r) => stub.close(r)); }
  assert.equal(calls, 1); assert.equal(hits.length, 1);
});
