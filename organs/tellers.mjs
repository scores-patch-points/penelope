// tellers.mjs — WHO IS TELLING, NESTED, IN THE ORDER THE TEXT IS READ. She is handed marks as they come (a quotation opens, closes; a sentence is met; something bears on who a
// teller is) and holds for each sentence the chain of tellers it comes through: nothing here is simply said. Every naming is an ASSUMPTION of hers (organs/atms.mjs): a later one is
// stood on in its place, the earlier stays in the log, and every chain that rested on it follows without being rewritten. She reads no words: the marks and names are handed in.
import { makeAtms } from "./atms.mjs";

// there is always a for-whom (forwhom.mjs says the same): whose understanding this record is. none is defaulted; without one she refuses
export function makeTellers({ forWhom, record = () => {} } = {}) {
  if (typeof forWhom !== "string" || !forWhom.trim()) throw new Error("tellers: refused: no for-whom (whose understanding is this? none is assumed)");
  const atms = makeAtms(), log = [], standing = new Map(), stack = [], claims = new Map(); let frames = 0, seq = 0;
  const write = (e) => { const entry = { n: (seq += 1), for: forWhom, ...e }; log.push(entry); record(entry); return entry; };
  const stand = (frame, who, basis, at) => {
    const was = standing.get(frame), id = `teller:${frame}:${seq + 1}`; atms.assume(id); standing.set(frame, { id, who, basis });
    // REC (owner: "REC revises what we thought something was earlier"): if sentences were already heard through this teller, naming them is not a new fact going forward, it re-understands them
    const reaches = [...claims].filter(([, c]) => c.chain.includes(frame)).map(([claim]) => claim);
    write({ kind: reaches.length ? "revise" : "propose", cell: reaches.length ? "REC·Figure" : "DEF·Figure", frame, who, was: was?.who ?? null, basis, at, supersedes: was?.id ?? null, reaches, id });
    return id;
  };
  // the outermost teller: whoever tells the text itself, not yet named
  stack.push("f0"); stand("f0", null, "whoever tells this text", 0);
  return {
    open(at, how) { const frame = `f${(frames += 1)}`; stack.push(frame); write({ kind: "open", frame, inside: stack.at(-2), at }); stand(frame, null, how, at); return frame; },
    close(at) { if (stack.length > 1) write({ kind: "close", frame: stack.pop(), at }); },
    /** a sentence met: it holds only through every teller now open */
    // WHO "I" IS, carried (owner: "an I that hasn't been re-DEF'd is a NUL transformation and stays constant"). it is the teller of the innermost open frame:
    // DEF when that changes, NUL when nothing re-defines it. a quotation re-DEFs it inside; closing restores the outer one, which is a DEF back to what stood before.
    hear(id, at) { const chain = [...stack]; claims.set(id, { chain, at }); const i = chain.at(-1), before = [...log].reverse().find((e) => e.kind === "heard"); write({ kind: "heard", claim: id, chain, i, cell: before && before.i === i ? "NUL·Figure" : "DEF·Figure", at }); },
    /** who "I" is in a sentence, as she stands now */
    iOf(id) { const c = claims.get(id); if (!c) return null; const f = c.chain.at(-1); return { frame: f, who: standing.get(f).who }; },
    /** something bears on who the teller of an open (or given) frame is */
    name(who, basis, at, frame = stack.at(-1)) { const was = standing.get(frame); if (was?.who === who) return; stand(frame, who, basis, at); },
    /** a sentence she put through the wrong tellers: it was not what she took it to be. the earlier hearing stays; this one supersedes it */
    reframe(claim, chain, basis, at) { const c = claims.get(claim); if (!c) return false; write({ kind: "revise", cell: "REC·Figure", claim, was: c.chain, chain, basis, at, reaches: [claim] }); claims.set(claim, { ...c, chain }); return true; },
    /** how a sentence was understood at an earlier point in her reading (n = a log entry number) */
    asOf(id, n) { const heard = [...log].reverse().find((e) => e.n <= n && e.claim === id && e.chain); if (!heard) return null; return heard.chain.map((f) => { const named = [...log].reverse().find((e) => e.n <= n && e.frame === f && e.id); return { frame: f, who: named?.who ?? null, basis: named?.basis ?? null }; }); },
    /** the chain as she stands now, outermost first */
    chain(id) { const c = claims.get(id); return c ? c.chain.map((f) => ({ frame: f, who: standing.get(f).who, basis: standing.get(f).basis })) : null; },
    /** does the sentence hold for someone who takes exactly these frames' tellers? */
    holds(id, taken) { const c = claims.get(id); if (!c) return false; const node = `claim:${id}`, need = c.chain.map((f) => standing.get(f).id); atms.justify(node, need, "heard through these tellers"); return atms.holds(node, taken).holds === true; },
    standingIds: () => [...standing.values()].map((s) => s.id), log, open_: () => [...stack],
  };
}
