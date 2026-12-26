// penelope/kernel/belief-movement.mjs — how far a saying moved a belief: the divergence of what is believed after from what was believed before, over a Dirichlet.
// Hers: moved here from the library (Zenodotus native/kernel/bayes-surprise.js at 6f607975, after Itti and Baldi's "Bayesian surprise"), the three functions she uses, word for word.
// Nobody hands it to her any more. Nats; organs/beliefs.mjs turns them into bits.

/** ln Γ(x), Lanczos (g = 7, n = 9), x > 0. */
export function lgamma(x) {
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
  x -= 1;
  let a = c[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
/** ψ(x), the digamma function, x > 0: recurrence up to 6, then the asymptotic series. */
export function digamma(x) {
  let r = 0;
  while (x < 6) { r -= 1 / x; x += 1; }
  const f = 1 / (x * x);
  return r + Math.log(x) - 0.5 / x - f * (1 / 12 - f * (1 / 120 - f * (1 / 252 - f * (1 / 240 - f / 132))));
}
/** KL(Dir(a) ‖ Dir(b)) in nats, a and b over the same support. */
export function klDirichlet(a, b) {
  const A = a.reduce((s, x) => s + x, 0), B = b.reduce((s, x) => s + x, 0);
  let kl = lgamma(A) - lgamma(B);
  const dA = digamma(A);
  for (let i = 0; i < a.length; i++) kl += lgamma(b[i]) - lgamma(a[i]) + (a[i] - b[i]) * (digamma(a[i]) - dA);
  return Math.max(0, kl);
}
