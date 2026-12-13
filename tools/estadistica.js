'use strict';
/** Estadística propia: descriptivos, correlación, regresión, prueba t de Welch y ANOVA con valores p exactos. */
const sum = (a) => a.reduce((x, y) => x + y, 0);
const mean = (a) => sum(a) / a.length;
const variance = (a) => { const m = mean(a); return sum(a.map((x) => (x - m) ** 2)) / (a.length - 1); };
const sd = (a) => Math.sqrt(variance(a));
const quantile = (a, q) => { const s = [...a].sort((x, y) => x - y); const p = (s.length - 1) * q; const i = Math.floor(p); return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (p - i); };
const median = (a) => quantile(a, 0.5);
function gammaln(x) {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015;
  for (const k of c) s += k / ++y; return -t + Math.log(2.5066282746310005 * s / x);
}
function betacf(a, b, x) {
  let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del;
    if (Math.abs(del - 1) < 3e-12) break;
  } return h;
}
function betai(a, b, x) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(gammaln(a + b) - gammaln(a) - gammaln(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
}
const pT = (t, df) => betai(df / 2, 0.5, df / (df + t * t));            // bilateral
const pF = (F, d1, d2) => betai(d2 / 2, d1 / 2, d2 / (d2 + d1 * F));    // cola derecha
function pearson(x, y) {
  const mx = mean(x), my = mean(y); let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
  if (sxx === 0 || syy === 0) return { r: NaN, p: NaN, n: x.length };
  const r = sxy / Math.sqrt(sxx * syy), n = x.length;
  const t = r * Math.sqrt((n - 2) / (1 - r * r + 1e-300));
  return { r, p: Math.abs(r) === 1 ? 0 : pT(t, n - 2), n };
}
function rangos(a) {
  const idx = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]); const r = new Array(a.length);
  for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const rk = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = rk; i = j + 1; } return r;
}
const spearman = (x, y) => pearson(rangos(x), rangos(y));
function regresion(x, y) {
  const mx = mean(x), my = mean(y); let sxy = 0, sxx = 0;
  for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; }
  const b = sxy / sxx, a = my - b * mx; const r = pearson(x, y).r; return { pendiente: b, intercepto: a, r2: r * r };
}
function welch(a, b) {
  const va = variance(a) / a.length, vb = variance(b) / b.length; const t = (mean(a) - mean(b)) / Math.sqrt(va + vb);
  const df = (va + vb) ** 2 / (va ** 2 / (a.length - 1) + vb ** 2 / (b.length - 1));
  const sp = Math.sqrt((variance(a) + variance(b)) / 2);
  return { t, df, p: pT(t, df), d: (mean(a) - mean(b)) / (sp || 1e-12) };
}
function anova(grupos) {
  const todos = grupos.flat(), gm = mean(todos), k = grupos.length, N = todos.length;
  const ssb = sum(grupos.map((g) => g.length * (mean(g) - gm) ** 2)), ssw = sum(grupos.map((g) => sum(g.map((x) => (x - mean(g)) ** 2))));
  const dfb = k - 1, dfw = N - k, F = (ssb / dfb) / (ssw / dfw);
  return { F, dfb, dfw, p: pF(F, dfb, dfw), eta2: ssb / (ssb + ssw) };
}
function levene(grupos) { // Brown-Forsythe: ANOVA sobre |x - mediana|
  return anova(grupos.map((g) => g.map((x) => Math.abs(x - median(g)))));
}
function auc(puntajes, etiquetas) { // probabilidad de que un positivo puntúe más que un negativo
  let ganados = 0, pares = 0;
  puntajes.forEach((p, i) => puntajes.forEach((q, j) => { if (etiquetas[i] === 1 && etiquetas[j] === 0) { pares++; ganados += p > q ? 1 : p === q ? 0.5 : 0; } }));
  return pares ? ganados / pares : NaN;
}
module.exports = { sum, mean, variance, sd, median, quantile, pearson, spearman, regresion, welch, anova, levene, auc, pT, pF };
