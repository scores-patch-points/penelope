// penelope/organs/asker.mjs — WHO IS ASKING. There is no view from nowhere: a verdict is for someone, and that someone is only what the log holds for them.
// Their sayings are ordinary testimony (`meaning_choice` entries, and their own asserted clauses), read through holdsFor (an assumption-based TMS):
//   meaning:<word>:<giver>:<other>   they accept (affirm) or refuse (deny) that one tie
//   stance:takes-dictionary          they take any dictionary meaning they have not refused
//   trusts:<name>                    that source's sayings count for them (one step)
//   asks:which-one                   "the physician" and "a doctor" differ for them
//   counts:<slot>                    which slots count for them (pred, kartṛ, karman, kāla, rest, polarity, participants, when, and the three respects force, frame, many); none said = every slot, as before
//   stance:untied-differs            two words nobody tied, in a slot that counts for them, are a difference, not a gap
//   cares:<op·grain@level>           (PREREG-17) a cell of the kernel's cube they care about: their verdict is derived from those cells (respects.js verdictFor)
//   stance:needs-power               (PREREG-15 T2a) a probe is answered or silent; "same" needs an answered probe with measured power; stance:silent-is-hole: a slot on one side only is silent, not a difference
// DECLARED, typed in: a refusal of one tie outranks the standing "takes dictionary"; trust goes one step; what, who and affirmed are always asked.
import { holdsFor, remembered, testimony } from "./beliefs.mjs";
import { worded } from "./worded.mjs";

/** the one-way tie a person's own clause states: [doer, predicate] ("a car is an automobile" -> ["car", "automobile"]) */
const stated = (m) => { const node = new Map(m.nodes.map((n) => [n.key, n])), root = m.arcs.find((x) => !x.from).to, k = m.arcs.find((x) => x.from === root && x.panini === "kartṛ"); return k ? [String(node.get(k.to).lemma).toLowerCase(), String(node.get(root).lemma).toLowerCase()] : null; };

export function personOf(log, name) {
  const entries = worded(log), memory = remembered(entries); // worked out once: some twenty things are asked of it
  const mine = (key) => testimony(entries.filter((e) => e.kind === "meaning_choice" && e.body.key === key));
  const trusted = [name, ...[...new Set(entries.filter((e) => e.kind === "meaning_choice" && e.body.key.startsWith("trusts:") && e.body.source === name && holdsFor(memory, e.body.key, [name]).affirm.holds === true).map((e) => e.body.key.slice(7)))]];
  const ask = (key) => holdsFor(memory, key, trusted);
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
  // DECLARED, typed in by the asker like `asks`; the experiment (dmd-at-forwhom Rounds 7-13) found them from people's same/different answers, this code does not
  const counted = ["pred", "kartṛ", "karman", "kāla", "rest", "polarity", "participants", "when", "force", "frame", "many"].filter((s) => ask(`counts:${s}`).affirm.holds === true);
  const cares = [...new Set(entries.filter((e) => e.kind === "meaning_choice" && e.body.key.startsWith("cares:") && e.body.source === name && holdsFor(memory, e.body.key, [name]).affirm.holds === true).map((e) => e.body.key.slice(6)))];
  return { cares, who: name, asks: ["what", "who", "affirmed", ...(ask("asks:which-one").affirm.holds === true ? ["which one"] : [])], takes: "per meaning", told, accepts, trusted, counts: counted.length ? new Set(counted) : null, untied: ask("stance:untied-differs").affirm.holds === true ? "differs" : "open", needsPower: ask("stance:needs-power").affirm.holds === true, silent: ask("stance:silent-is-hole").affirm.holds === true ? "hole" : "difference" };
}

/** say(h, source, key, polarity): Penelope hears one saying of a person and keeps it as testimony */
export function say(P, h, source, key, polarity = "affirm") {
  if (!source || !key || !["affirm", "deny"].includes(polarity)) throw new TypeError("say: source, key and affirm|deny are needed");
  if (!P.hasKind(h, "meaning_choice")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:meaning_choice", body: { name: "meaning_choice", cell: "DEF·Figure" } });
  return P.weave(h, { cell: "DEF·Figure", kind: "meaning_choice", addr: `claim:${key}:${source}`, body: { source, key, polarity } });
}
