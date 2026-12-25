// penelope/organs/worded.mjs — her one way to read a clause that janus wrote as referents and roles.
//   BY THE LOG (owner, 2026-12-25: "repos should never call each other and all just write to an instances shared pharos"): janus's own step writes, beside each clause, its
//   reading with words as an entry (`janus.worded { clause, key, meaning }`). She takes the clause's key and meaning from that entry. No code of janus's is loaded, and no
//   rule of janus's is copied here: a split clause with no such entry beside it is refused, never read bare and never joined by a rule of her own.
//   HANDED IN (the way before that step): janus's own function (janus native/organs/aliases.mjs) as JANUS_ALIASES, with no default. Where it is handed in it is used, so an
//   instance whose janus has no step yet reads as it always did.
// A log of whole (old) clauses reads either way.
const J = process.env.JANUS_ALIASES ? await import(process.env.JANUS_ALIASES) : null;
export function worded(entries) {
  if (J?.worded) return J.worded(entries);
  if (!entries.some((e) => e.kind === "clause" && e.body.split)) return entries;
  const words = new Map(); for (const e of entries) if (e.kind === "janus.worded") words.set(e.body.clause, e.body);
  return entries.map((e) => {
    if (e.kind !== "clause" || !e.body.split) return e;
    const w = words.get(e.id); if (!w) throw new Error(`clause ${e.addr}: its reading with words is not in these entries (no_worded_for_clause): janus's step writes janus.worded beside each clause; or set JANUS_ALIASES to the module that words them`);
    const { split: _s, meaning, key: filed, ...rest } = e.body;
    return { ...e, body: { ...rest, key: w.key, filed, claim: meaning, meaning: w.meaning } };
  });
}
