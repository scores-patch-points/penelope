// penelope/organs/asker.mjs — WHO IS ASKING. There is no view from nowhere: a verdict is for someone, and that someone is only what the log holds for them.
// Their sayings are ordinary testimony (`meaning_choice` entries, and their own asserted clauses), read through holdsFor (an assumption-based TMS):
//   meaning:<word>:<giver>:<other>   they accept (affirm) or refuse (deny) that one tie
//   stance:takes-dictionary          they take any dictionary meaning they have not refused
//   trusts:<name>                    that source's sayings count for them (one step)
//   asks:which-one                   "the physician" and "a doctor" differ for them
// DECLARED, typed in: a refusal of one tie outranks the standing "takes dictionary"; trust goes one step; what, who and affirmed are always asked.
import { holdsFor, testimony } from "./beliefs.mjs";
import { worded } from "./worded.mjs";

/** the one-way tie a person's own clause states: [doer, predicate] ("a car is an automobile" -> ["car", "automobile"]) */
const stated = (m) => { const node = new Map(m.nodes.map((n) => [n.key, n])), root = m.arcs.find((x) => !x.from).to, k = m.arcs.find((x) => x.from === root && x.panini === "kartṛ"); return k ? [String(node.get(k.to).lemma).toLowerCase(), String(node.get(root).lemma).toLowerCase()] : null; };

export function personOf(log, name) {
  const entries = worded(log);
  const mine = (key) => testimony(entries.filter((e) => e.kind === "meaning_choice" && e.body.key === key));
  const trusted = [name, ...[...new Set(entries.filter((e) => e.kind === "meaning_choice" && e.body.key.startsWith("trusts:") && e.body.source === name && holdsFor(entries, e.body.key, [name]).affirm.holds === true).map((e) => e.body.key.slice(7)))]];
  const ask = (key) => holdsFor(entries, key, trusted);
  const accepts = (id) => {
    const h = ask(id), say = mine(id).filter((t) => trusted.includes(t.source));
    if (h.affirm.holds === true) return { v: "yes", on: `${h.affirm.under.join("+")} accepted ${id}` };
    if (h.deny.holds === true) return { v: "no" };
    if (say.length) return { v: "conflict" };
    const g = ask("stance:takes-dictionary");
    return g.affirm.holds === true ? { v: "yes", on: `${g.affirm.under.join("+")} takes dictionary meanings` } : { v: "unsaid" };
  };
  const told = new Set();
  for (const e of entries.filter((x) => x.kind === "clause" && x.body.asserted && trusted.includes(x.body.source))) { const t = stated(e.body.meaning); if (t && ask(e.body.key).affirm.holds === true) told.add(`${t[0]}|${t[1]}`); }
  return { who: name, asks: ["what", "who", "affirmed", ...(ask("asks:which-one").affirm.holds === true ? ["which one"] : [])], takes: "per meaning", told, accepts, trusted };
}

/** say(h, source, key, polarity): Penelope hears one saying of a person and keeps it as testimony */
export function say(P, h, source, key, polarity = "affirm", of = []) {
  if (!source || !key || !["affirm", "deny"].includes(polarity)) throw new TypeError("say: source, key and affirm|deny are needed");
  if (!P.hasKind(h, "meaning_choice")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:meaning_choice", body: { name: "meaning_choice", cell: "DEF·Figure" } });
  return P.weave(h, { cell: "DEF·Figure", kind: "meaning_choice", addr: `claim:${key}:${source}`, body: { source, key, polarity }, of });
}
