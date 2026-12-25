// penelope/organs/took-back.mjs — THAT SOMEONE TAKES BACK WHAT THEY TOLD HER IS A CALL OF HERS ("No, I meant the rod does conduct"). Janus settles what follows from what was
// told and says which tellings cannot all be true; it does not choose among them. Whether a later saying of the same teller withdraws an earlier one is not a thing that
// follows: it is what she takes the teller to be doing, so it is a belief, formed like her others from signs. None is a word of any language.
// SIGNS, read from the meaning record the one reader made and from the claims janus marked off on the log (its keys and polarities; she is handed no answer of janus's):
//   opening_denial           a denial that stands alone opens the saying: something hung on its head by the reader's `discourse` relation carries Polarity=Neg ("No, ...").
//                            It denies nothing in this saying (janus clauses.mjs reads it so too); it answers what was said before
//   opposite_of_own_telling  a claim of this saying is the plain opposite (the same claim key, the other polarity) of a telling the same teller made before and that still
//                            stands. The claim is the saying's own main clause, or what the speaker says of their own saying or meaning: a clause the main one takes as its
//                            content (`ccomp`) when the main clause is said of the speaker (Person=1) and is not denied ("I meant ...", "I should have said ...")
//                            Only a saying janus cut as a statement puts a claim forward: a question's clause carries the same key and takes nothing back ("No, does the rod conduct?")
// THE BELIEF. Both signs: she holds that the earlier telling is taken back (`held`), and takes it back on the log: a `retract` of that saying, naming the saying that did it.
//   Nothing is erased; a retraction can itself be taken back. One sign: nothing is taken back. The opposite alone (`waiting`) leaves both tellings standing: she has then been
//   told both ways, which is janus's to report and hers to weigh (beliefs.mjs). An opening denial alone says nothing here.
// DECLARED, typed in: acting at two signs (as intent.mjs acts on its counts; not measured). The earlier telling must be a saying of one sentence: one that came with others
//   in one saying is not taken back, since the log takes back a saying whole (`said_with_others`).
// NOT DONE: what the correction puts in its place is a telling only when it is the saying's own main clause ("No, the rod conducts"); under "I meant" it is still only what
//   the speaker meant. A main verb whose sense denies its content ("No, I doubt that ...") is not told apart from one that puts it forward: that needs the verb's sense.
//   A correction with no opposite on the log ("No, I meant the other rod") takes nothing back.
export const TOOK_BACK_KINDS = Object.freeze({ took_back_test: "EVA·Figure", took_back: "REC·Figure" });
const feat = (x, name) => x?.feats?.find((f) => f.name === name)?.value ?? null, base = (r) => String(r ?? "").split(":")[0], OPPOSITE = { affirm: "deny", deny: "affirm" };

/** signsTookBack(P, entries, observation) -> { state: "held" | "waiting" | null, signs: [string], takes: [{ clause, observation, by, alone }] }.
 *  `entries`: the log as read; `observation`: the id of the saying looked at. P: the log library (only its takenBack). */
export function signsTookBack(P, entries, observation) {
  const none = { state: null, signs: [], takes: [] }, obs = entries.find((e) => e.id === observation); if (!obs || obs.kind !== "observation") return none;
  const gone = P.takenBack(entries), at = new Map(); for (const e of entries) if (e.kind === "clause" && !gone.has(e.id) && !gone.has(e.body.observation)) at.set(e.addr, e); // the cuttings that stand, the newest at each address
  const clauses = [...at.values()], byId = new Map(entries.map((e) => [e.id, e])), signs = [];
  const headOf = (m) => m?.arcs?.find((a) => a.from == null)?.to ?? null, meaningOf = (rec) => rec?.taken?.meaning ?? rec?.meaning ?? null;
  const opens = (obs.body.records ?? []).some((rec) => { const m = meaningOf(rec), head = headOf(m); if (!m || head == null) return false; const node = new Map(m.nodes.map((n) => [n.key, n]));
    return [...m.arcs.filter((a) => a.from === head && base(a.rel) === "discourse").map((a) => node.get(a.to)), ...(m.markers ?? []).filter((x) => x.attachedTo === head && base(x.rel) === "discourse")].some((x) => feat(x, "Polarity") === "Neg"); });
  if (opens) signs.push("opening_denial");
  // the claims of this saying that the speaker puts forward
  const ofSpeaker = (rec) => { const m = meaningOf(rec), head = headOf(m); if (!m || head == null) return false; const node = new Map(m.nodes.map((n) => [n.key, n]));
    return m.arcs.some((a) => a.from === head && (a.karaka === "kartṛ" || base(a.rel) === "nsubj") && feat(node.get(a.to), "Person") === "1" && feat(node.get(a.to), "PronType") === "Prs"); };
  const mine = clauses.filter((c) => c.body.observation === observation), main = (i) => mine.find((c) => c.body.record === i && c.body.relation === "root");
  const told = (c) => (c.body.act ?? "statement") === "statement"; // janus cuts a question's clause under the same key as the telling it asks about: asked is not put forward
  const put = mine.filter((c) => told(c) && (c.body.relation === "root" || (c.body.relation === "ccomp" && main(c.body.record)?.body.polarity === "affirm" && ofSpeaker(obs.body.records?.[c.body.record]))));
  const earlier = clauses.filter((c) => c.body.source === obs.body.source && c.body.observation !== observation && c.body.asserted && c.body.relation === "root" && (c.body.act ?? "statement") === "statement");
  const takes = []; for (const c of earlier) { const by = put.find((m) => m.body.key === c.body.key && OPPOSITE[m.body.polarity] === c.body.polarity); if (by) takes.push({ clause: c.id, observation: c.body.observation, by: by.id, alone: (byId.get(c.body.observation)?.body.records ?? []).length === 1 }); }
  if (takes.length) signs.push("opposite_of_own_telling");
  return { state: takes.length ? (opens ? "held" : "waiting") : null, signs, takes };
}

/** noteTookBack(P, h, { observation }) -> { belief, took: [ids of the sayings taken back] } | null when no claim of the saying is the opposite of an earlier telling.
 *  Written on her log: the test (the signs), where it left her, and, when she holds it, the taking back of each earlier saying. */
export function noteTookBack(P, h, { observation }) {
  const b = signsTookBack(P, P.entries(h), observation); if (!b.state) return null;
  for (const [kind, cell] of Object.entries(TOOK_BACK_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  const test = P.weave(h, { cell: TOOK_BACK_KINDS.took_back_test, kind: "took_back_test", addr: `took_back_test:${observation}`, of: [observation, ...b.takes.map((t) => t.clause)], body: { observation, signs: b.signs, opposite: b.takes.map((t) => ({ clause: t.clause, by: t.by })) } });
  const acts = b.state === "held" ? b.takes.filter((t) => t.alone) : [], left = b.state === "held" ? b.takes.filter((t) => !t.alone) : [];
  const belief = P.weave(h, { cell: TOOK_BACK_KINDS.took_back, kind: "took_back", addr: `took_back:${observation}`, of: [observation, test.id], body: { observation, state: b.state, takes: acts.map((t) => ({ clause: t.clause, observation: t.observation })), ...(left.length ? { gaps: left.map((t) => ({ gap: "said_with_others", clause: t.clause })) } : {}) } });
  const took = []; for (const o of new Set(acts.map((t) => t.observation))) { P.weave(h, { cell: "NUL·Figure", kind: "retract", addr: `retract:${o}`, of: [o], body: { why: "taken_back_by_its_teller", by: observation, belief: belief.id } }); took.push(o); }
  return { belief, took };
}
