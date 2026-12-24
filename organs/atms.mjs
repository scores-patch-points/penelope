// penelope/organs/atms.mjs — WHAT A BELIEF HOLDS UNDER. An assumption-based truth maintenance system after de Kleer (1986, "An assumption-based TMS",
// Artificial Intelligence 28). Written here from the paper; no code was copied.
//
// Every node (a claim, a meaning, a tie, a conclusion) carries a LABEL: the minimal sets of assumptions (environments) under which it holds. Nothing
// is committed to one set: every consistent set stays open at once. A NOGOOD is a set of assumptions that together lead to a contradiction; no label
// keeps an environment that contains one. This is "low is possibility": every reading the assumptions allow is kept, and none is erased.
//
// FOR WHOM. A perspective is a set of assumptions somebody stands on: the sources they trust, the meanings they take, what they themselves said. A node
// holds for them when some environment of its label lies inside their set and their set contains no nogood. The same log answers differently for
// different people, and every answer names the environment it rests on.
//
// Medium-blind: it never reads a word. Nodes and assumptions are ids handed in by the caller.

import { worded } from "./worded.mjs";

const key = (env) => [...env].sort().join("\u0001");
const subset = (a, b) => { for (const x of a) if (!b.has(x)) return false; return true; };

export function makeAtms() {
  const nodes = new Map();          // id -> { id, assumption, label: Set[] , justs: [{ ante, informant }], consequences: Set<id> }
  const nogoods = [];               // minimal inconsistent environments
  const FALSE = "⊥";
  const node = (id) => { let n = nodes.get(id); if (!n) { n = { id, assumption: false, label: [], justs: [], consequences: new Set() }; nodes.set(id, n); } return n; };
  node(FALSE);

  const inconsistent = (env) => nogoods.some((g) => subset(g, env));
  // keep the minimal, consistent environments of a list
  const minimal = (envs) => {
    const ok = envs.filter((e) => !inconsistent(e)), seen = new Set(), out = [];
    for (const e of ok.sort((a, b) => a.size - b.size)) { const k = key(e); if (seen.has(k) || out.some((m) => subset(m, e))) continue; seen.add(k); out.push(e); }
    return out;
  };
  const sameLabel = (a, b) => a.length === b.length && a.every((x) => b.some((y) => key(x) === key(y)));

  function addNogood(env) {
    if (nogoods.some((g) => subset(g, env))) return;
    for (let i = nogoods.length - 1; i >= 0; i--) if (subset(env, nogoods[i])) nogoods.splice(i, 1);
    nogoods.push(new Set(env));
    for (const n of nodes.values()) if (n.id !== FALSE) n.label = n.label.filter((e) => !subset(env, e));
  }
  // the environments a justification gives: one environment from each antecedent's label, unioned
  function fromJust(j) {
    let envs = [new Set()];
    for (const a of j.ante) {
      const L = node(a).label; if (!L.length) return [];
      const next = []; for (const e of envs) for (const l of L) next.push(new Set([...e, ...l]));
      envs = minimal(next); if (!envs.length) return [];
    }
    return envs;
  }
  function update(id) {
    const queue = [id];
    while (queue.length) {
      const n = node(queue.shift());
      const envs = n.justs.flatMap(fromJust);
      if (n.id === FALSE) { for (const e of envs) addNogood(e); for (const m of nodes.values()) if (m.id !== FALSE) queue.push(...[]); continue; }
      const label = minimal([...(n.assumption ? [new Set([n.id])] : []), ...n.label, ...envs]);
      if (sameLabel(label, n.label)) continue;
      n.label = label;
      for (const c of n.consequences) queue.push(c);
    }
  }
  return {
    FALSE,
    /** an assumption: holds in exactly the environments that contain it */
    assume(id) { const n = node(id); n.assumption = true; n.label = minimal([...n.label, new Set([id])]); for (const c of n.consequences) update(c); return id; },
    /** a premise: holds in every environment */
    premise(id) { const n = node(id); n.label = [new Set()]; for (const c of n.consequences) update(c); return id; },
    /** consequent holds wherever every antecedent holds. With consequent FALSE, the antecedents together are a contradiction. */
    justify(consequent, antecedents, informant = null) {
      const n = node(consequent); n.justs.push({ ante: [...antecedents], informant });
      for (const a of antecedents) node(a).consequences.add(consequent);
      update(consequent);
      if (consequent === FALSE) for (const m of nodes.values()) if (m.id !== FALSE) m.label = minimal(m.label);
    },
    /** the label: every minimal environment the node holds in */
    label: (id) => (nodes.get(id)?.label ?? []).map((e) => [...e].sort()),
    nogoods: () => nogoods.map((e) => [...e].sort()),
    consistent: (env) => !inconsistent(new Set(env)),
    /** holds(id, perspective) -> { holds, under: the environment it rests on | null, why } */
    holds(id, perspective) {
      const P = new Set(perspective);
      if (inconsistent(P)) return { holds: null, under: null, why: `the perspective itself is inconsistent: ${nogoods.filter((g) => subset(g, P)).map((g) => `{${[...g].sort().join(", ")}}`).join("; ")}` };
      const e = (nodes.get(id)?.label ?? []).find((x) => subset(x, P));
      return e ? { holds: true, under: [...e].sort(), why: "a label environment lies inside the perspective" } : { holds: false, under: null, why: (nodes.get(id)?.label ?? []).length ? `would hold under ${(nodes.get(id).label).map((x) => `{${[...x].sort().join(", ")}}`).join(" or ")}` : "holds under no consistent set of assumptions" };
    },
    /** what each listed node needs added to a perspective to hold: the smallest missing sets */
    missing(id, perspective) {
      const P = new Set(perspective);
      return (nodes.get(id)?.label ?? []).map((e) => [...e].filter((a) => !P.has(a)).sort()).filter((m) => !inconsistent(new Set([...P, ...m]))).sort((a, b) => a.length - b.length);
    },
    nodes: () => [...nodes.keys()].filter((k) => k !== FALSE),
  };
}

// ── FROM THE LOG. Penelope's entries become assumptions and justifications; nothing is decided here that the log does not say.
//   a standing saying (an asserted clause, or a meaning choice) -> assumption `said:<source>:<entry id>`, justifying `claim:<key>:<polarity>`
//   an inference with premises -> `claim:<key>:<polarity>` justified by its premises' claim nodes
//   affirm and deny of one key -> together a contradiction (a nogood over whatever supports both)
// A perspective is then a set of assumption ids: `trustsAll(sources)` takes every saying of those sources.
export function atmsFromEntries(log) {
  const entries = worded(log);
  const T = makeAtms(), said = new Map(), claims = new Map(), add = (k, p) => { const id = `claim:${k}:${p}`; (claims.get(k) ?? claims.set(k, new Set()).get(k)).add(p); return id; };
  const newest = new Map(); for (const e of entries.filter((x) => x.kind === "clause")) newest.set(e.addr, e);
  const gone = new Set(entries.filter((e) => e.kind === "retraction").map((e) => `${e.body.observation}:${e.body.record}`));
  for (const e of entries) {
    const clause = e.kind === "clause" && e.body.asserted && newest.get(e.addr) === e && !gone.has(`${e.body.observation}:${e.body.record}`);
    if (!clause && e.kind !== "meaning_choice") continue;
    const a = T.assume(`said:${e.body.source}:${e.id}`); (said.get(e.body.source) ?? said.set(e.body.source, []).get(e.body.source)).push(a);
    T.justify(add(e.body.key, e.body.polarity), [a], e.kind);
  }
  for (const e of entries.filter((x) => x.kind === "inference")) for (const s of e.body.supports ?? []) {
    const ante = (s.premises ?? []).flatMap((p) => (p.keys ?? (p.key ? [p.key] : [])).map((k) => add(k, p.polarity ?? "affirm")));
    if (ante.length) T.justify(add(e.body.key, e.body.polarity), ante, "inference");
  }
  // RIVAL READINGS of one sentence (Panini composed-codec): each is an assumption of its own, and no two of one sentence may be stood on together. They are nobody's
  // saying, so trustsAll() takes none: a perspective picks one. The reader's guess is on the entry and decides nothing here.
  const rivals = new Map();   // of -> addr -> node
  for (const e of entries.filter((x) => x.kind === "reading")) {
    const at = rivals.get(e.body.of) ?? rivals.set(e.body.of, new Map()).get(e.body.of);
    if (!at.has(e.addr)) { const node = `reading:${e.body.of}:${e.body.codec}`; T.justify(node, [T.assume(`read:${e.body.of}:${e.body.codec}`)], "reading"); at.set(e.addr, node); }
  }
  for (const at of rivals.values()) { const ids = [...at.keys()].map((k) => at.get(k).replace(/^reading:/, "read:")); for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) T.justify(T.FALSE, [ids[i], ids[j]], "one of these"); }
  for (const [k, ps] of claims) if (ps.has("affirm") && ps.has("deny")) T.justify(T.FALSE, [`claim:${k}:affirm`, `claim:${k}:deny`], "contradiction");
  return { atms: T, trustsAll: (sources) => sources.flatMap((s) => said.get(s) ?? []), sources: () => [...said.keys()] };
}
