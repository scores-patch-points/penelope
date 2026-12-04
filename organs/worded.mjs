// penelope/organs/worded.mjs — her one way to read a clause that janus wrote as referents and roles: joined back to its words by janus's own function
// (janus native/organs/aliases.mjs). Without the janus sibling a log of whole (old) clauses still reads; a split clause is then refused, never read bare.
const J = await import(process.env.JANUS_ALIASES ?? "../../janus/native/organs/aliases.mjs").catch(() => null);
export function worded(entries) {
  if (J?.worded) return J.worded(entries);
  if (entries.some((e) => e.kind === "clause" && e.body.split)) throw new Error("this log holds split clauses: put the janus checkout beside penelope, or set JANUS_ALIASES (no_alias_reader)");
  return entries;
}
