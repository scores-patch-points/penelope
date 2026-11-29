// organs/reasoner-router.mjs — WILSON'S ANTS OVER JANUS'S LIBRARY: which method to try first for a kind of question, learned from what resolved.
// The library (janus native/organs/reasoning-library.js) gives each head two independent methods for ONE answer, each with a declared cost. The ants (khora
// native/kernel/stigmergy.js, Handle: Wilson) keep a trail per CLASS (head + a log-scale size bucket): a method that resolved within budget deposits strength, one that did not
// deposits none, and the order of methods for the next problem of that class is the strongest trail first, untried methods after, scouts optional.
//
// THE FORMICARY LAW, kept: the ants change the ORDER of attempts, never the answer. An attempt that cannot finish within the budget spends the budget and resolves nothing;
// the first method that resolves answers, and because the methods of a head are alternatives for one answer (checked by the library, not assumed), no order changes it.
//   const deps = await routerDeps();  const R = makeRouter(deps, { budget });  R.solve("grounded", problem, { arm: "learned" })
// Arms: "fixed" (the library's alphabetical default), "learned" (the ants), "shuffled" (a seeded random order: the null), "oracle" (cheapest declared cost first: a lower bound).
// Every dial is declared by the caller: the budget, the scout rate, the rng. Absence of khora or janus is the typed `<repo>-absent` (kernel-reach).
import { kernelImport, kernelHas } from "./kernel-reach.mjs";

export const haveRouter = () => kernelHas("khora", "native/kernel/stigmergy.js") && kernelHas("khora", "native/kernel/trail-rules.js") && kernelHas("janus", "native/organs/reasoning-library.js");
export async function routerDeps() {
  const [S, TR, L, P] = await Promise.all([kernelImport("zenodotus", "native/kernel/stigmergy.js"), kernelImport("zenodotus", "native/kernel/trail-rules.js"), kernelImport("janus", "native/organs/reasoning-library.js"), kernelImport("janus", "native/organs/reasoning-problems.js")]);
  return { S, TR, L, P };
}

export function makeRouter(deps, { budget, explore = 0, rng = Math.random, trails = {} } = {}) {
  if (!Number.isFinite(budget) || budget <= 0) throw new TypeError("makeRouter: the budget is declared, a positive number of work units");
  const { S, L } = deps; let state = trails, tick = 0; const log = [];
  const permute = (ids, r) => { const a = [...ids]; for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return {
    get trails() { return state; }, set trails(v) { state = v; }, get log() { return log; },
    /** The order an arm would try, for a problem, without trying anything. */
    orderFor(head, problem, { arm = "learned", shuffleRng = rng } = {}) {
      const ids = L.methodIds(head), cls = L.classOf(head, problem);
      if (arm === "fixed") return ids;
      if (arm === "shuffled") return permute(ids, shuffleRng);
      if (arm === "oracle") { const cost = (id) => L.HEADS[head].methods.find((m) => m.id === id).cost(problem); return [...ids].sort((a, b) => cost(a) - cost(b) || ids.indexOf(a) - ids.indexOf(b)); }
      if (arm !== "learned") throw new TypeError("orderFor: arm is fixed, learned, shuffled or oracle");
      return S.routeOrderFor(state, cls, { now: (tick + 1) * 1000, routes: ids, explore, rng });
    },
    solve(head, problem, { arm = "learned", learn = true, shuffleRng = rng } = {}) {
      const cls = L.classOf(head, problem), order = this.orderFor(head, problem, { arm, shuffleRng }), at = (++tick) * 1000;
      const tried = []; let work = 0, answer, method = null, resolved = false;
      for (const id of order) {
        const r = L.solveWith(head, id, problem, { budget });
        tried.push({ method: id, resolved: r.resolved, work: r.work }); work += r.work;
        if (learn) state = S.deposit(state, { head: cls, route: id, ok: r.resolved, ms: r.work, at });
        if (r.resolved) { answer = r.answer; method = id; resolved = true; break; }
      }
      const out = { head, class: cls, arm, order, tried, work, resolved, method, answer };
      log.push({ head, class: cls, arm, method, resolved, work }); return out;
    },
  };
}
