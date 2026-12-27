// penelope/organs/folds.mjs: ONE MOVE, APPLIED TO ITS OWN RESULT. asSeenBy(story, being) gives the story as that one has it, which is again a story, so it can be asked again:
// what Anna holds is one fold, what Tom takes Anna to hold is two, and there is no rule for "three". who-knows.mjs has the first two written by hand; this has none of them.
//   a happening  { n, with: [beings], says?: { thing, place }, of?: happening, by? }
//     with   who was there and knew each other to be there. says: what it makes so. of: the happening inside it (seen, overheard, told). by: the one telling, when it is a telling
// Seeing unseen is a happening of its own ({ with: [spy], of: that }), so nobody else's story has it. A telling makes nothing so by itself: it is so for those who take it as meant.
// TYPED GAPS: a listener believes the teller; nobody infers from what they know; what they hold is the latest to have happened of what reached them; being there is seeing.
/** the story as `being` has it */
export function asSeenBy(story, being) {
  const out = [];
  for (const e of story) {
    if (!e.with.includes(being)) continue;
    const meant = !e.of || !e.by || e.by !== being || e.meant === true;   // the teller knows his own mind; those who hear him take him to mean it
    const mine = e.of && e.by && e.by !== being ? { ...e, meant: true } : e; out.push(mine);
    if (e.of && meant) for (const x of unfold(e.of, e.n)) out.push(x);
  }
  return out;
}
const when = (e) => e.was ?? e.n;
const unfold = (e, n) => [{ ...e, n, was: when(e) }, ...(e.of && !e.by ? unfold(e.of, n) : [])];   // it reaches one now (n); it happened when it happened (was)
/** what a story makes so about a thing: the latest to HAPPEN, not the latest to be heard of (an old event learned late does not undo a newer one); null: nothing about it reached here */
export const holds = (story, thing) => { let best = null; for (const e of story) if (e.says?.thing === thing && (!best || when(e) >= when(best))) best = e; return best?.says.place ?? null; };
/** folds(story, ["r4", "r1"], thing): what r4 takes r1 to hold. Any length; [] is the reader's own story */
export const folds = (story, path, thing) => holds(path.reduce(asSeenBy, story), thing);
