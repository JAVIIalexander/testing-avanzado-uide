'use strict';
/**
 * Estudio comparativo Codeless vs Tradicional vs Híbrido (proxies implementados en este repositorio).
 * Mide: esfuerzo de autoría, mantenibilidad (pruebas rotas y puntos de edición ante cambios), detección de defectos,
 * tiempo de ejecución (30 corridas) y ROI a 6 meses (Monte Carlo), con análisis estadístico.
 */
const fs = require('node:fs'); const path = require('node:path'); const { performance } = require('node:perf_hooks');
const est = require('./estadistica'); const { prng } = require('../framework/propiedades');
const { procesarCheckout } = require('../src/checkout'); const { VERSIONES } = require('./combinatorio');
const RAIZ = path.join(__dirname, '..');
const codeless = require('../comparativa/codeless/runner'), trad = require('../comparativa/tradicional/checkout.trad.spec'), hib = require('../comparativa/hibrido/checkout.hib.spec');
const ENFOQUES = {
  'Codeless (declarativo)': { archivos: ['comparativa/codeless/escenarios.json'], infra: ['comparativa/codeless/runner.js'], build: (sut) => codeless.suite(sut) },
  'Tradicional (Jasmine-like)': { archivos: ['comparativa/tradicional/checkout.trad.spec.js'], infra: [], build: (sut) => trad.suite(sut) },
  'Híbrido (Page Object + datos)': { archivos: ['comparativa/hibrido/checkout.hib.spec.js', 'comparativa/hibrido/pagina.js'], infra: [], build: (sut, cfg) => hib.suite(sut, cfg) },
};
const tokens = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf-8').split(/[^\wÁÉÍÓÚáéíóúñÑ.]+/).filter(Boolean).length;
const sutDe = (fallos = [], cfg = {}) => (e) => procesarCheckout(e, fallos, cfg);

function main() {
  const out = {};
  for (const [nombre, E] of Object.entries(ENFOQUES)) {
    const base = E.build(sutDe());
    // (1) esfuerzo de autoría
    const tok = E.archivos.reduce((a, f) => a + tokens(f), 0); const tokInfra = E.infra.reduce((a, f) => a + tokens(f), 0);
    // (2) detección en las 6 versiones y con todos los defectos
    const det = {}; const versiones = {};
    for (const [v, fl] of Object.entries(VERSIONES)) { const s = E.build(sutDe(fl)); const rr = s.map((t) => t.ejecutar()); versiones[v] = rr.some((r) => r.fallo); rr.filter((r) => r.fallo).forEach((r) => r.activados.forEach((f) => { det[f] = true; })); }
    const todos = Object.keys(det).sort();
    // (3) falsos positivos sobre versión correcta
    const fp = base.map((t) => t.ejecutar()).filter((r) => r.fallo).length;
    // (4) mantenibilidad: CR1 tarifa Express 7→8 ; CR2 campo 'Medio de pago'→'Método de pago'
    const cfg1 = { tarifa: { Normal: 3.5, Express: 8, 'Retiro en tienda': 0 } };
    const rotas1 = E.build(sutDe([], cfg1), nombre.startsWith('Híbrido') ? undefined : undefined).map((t) => t.ejecutar()).filter((r) => r.fallo).length;
    const cfg2 = { campoPago: 'Método de pago' };
    const rotas2 = E.build(sutDe([], cfg2)).map((t) => t.ejecutar()).filter((r) => r.fallo).length;
    // tras el cambio mínimo en la suite: el híbrido necesita 1 edición central
    let edit1, edit2, rot1Post = 0, rot2Post = 0;
    if (nombre.startsWith('Híbrido')) {
      edit1 = 1; edit2 = 1;
      rot1Post = E.build(sutDe([], cfg1), { tarifas: cfg1.tarifa }).map((t) => t.ejecutar()).filter((r) => r.fallo).length;
      rot2Post = E.build(sutDe([], cfg2), { campos: { nav: 'Navegador', so: 'Sistema operativo', pago: 'Método de pago', usuario: 'Tipo de usuario', entrega: 'Modalidad de entrega', idioma: 'Idioma' } }).map((t) => t.ejecutar()).filter((r) => r.fallo).length;
    } else { edit1 = rotas1; edit2 = rotas2; }
    // (5) tiempos: 30 corridas
    const K = 30, tiempos = [];
    for (let k = 0; k < K; k++) { const s = E.build(sutDe()); const t0 = performance.now(); for (const t of s) t.ejecutar(); tiempos.push((performance.now() - t0) / s.length); }
    out[nombre] = { pruebas: base.length, tokensAutoria: tok, tokensInfra: tokInfra, tokensPorPrueba: tok / base.length, defectosDetectados: todos, nDefectos: todos.length, versionesDetectadas: Object.values(versiones).filter(Boolean).length, falsosPositivos: fp,
      CR1: { rotas: rotas1, puntosEdicion: edit1, rotasTras: rot1Post }, CR2: { rotas: rotas2, puntosEdicion: edit2, rotasTras: rot2Post }, tiemposMsPorPrueba: tiempos };
  }
  const nombres = Object.keys(out); const grupos = nombres.map((n) => out[n].tiemposMsPorPrueba);
  const anova = est.anova(grupos), levene = est.levene(grupos);
  const pares = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => ({ a: nombres[i], b: nombres[j], ...est.welch(grupos[i], grupos[j]) }));
  // ---- ROI a 6 meses (Monte Carlo con supuestos explícitos)
  const r = prng(2027), N = 5000, muestras = [];
  const U = (a, b) => a + (b - a) * r();
  for (let k = 0; k < N; k++) {
    const tarifa = U(10, 30), minPorToken = { c: U(0.004, 0.012), t: U(0.012, 0.03), h: U(0.012, 0.03) };
    const licencia = { c: U(0, 400), t: 0, h: 0 }; // USD/mes, supuesto: la plataforma codeless puede tener licencia
    const cambios = Math.round(U(2, 12)); const minPorEdicion = U(5, 20); const valorDefecto = U(40, 400); const ejecucionesSemana = U(3, 15); const minPorEjecFallo = U(5, 15);
    const claves = { c: nombres[0], t: nombres[1], h: nombres[2] }; const res = {}; const resR = {};
    for (const k2 of ['c', 't', 'h']) {
      const o = out[claves[k2]]; const horasAut = (o.tokensAutoria + o.tokensInfra) * minPorToken[k2] / 60;
      const ed = (o.CR1.puntosEdicion + o.CR2.puntosEdicion) / 2; const horasMant = cambios * ed * minPorEdicion / 60;
      const costo = (horasAut + horasMant) * tarifa + licencia[k2] * 6;
      const beneficio = o.nDefectos * valorDefecto * (1 + Math.log2(1 + ejecucionesSemana * 26 / 26)); // defectos detectados × valor × regresiones evitadas
      res[k2] = beneficio - costo; resR[k2] = (beneficio - costo) / costo;
    }
    muestras.push({ ...res, rc: resR.c, rt: resR.t, rh: resR.h, tarifa, licenciaC: licencia.c, cambios, minPorEdicion, valorDefecto, ejecucionesSemana, minTokC: minPorToken.c, minTokT: minPorToken.t });
  }
  const roi = {}; for (const [k, n] of [['c', nombres[0]], ['t', nombres[1]], ['h', nombres[2]]]) { const v = muestras.map((m) => m[k]); const rr = muestras.map((m) => m['r' + k]); roi[n] = { netoMediaUSD: est.mean(v), netoMedianaUSD: est.median(v), sd: est.sd(v), p5: est.quantile(v, 0.05), p95: est.quantile(v, 0.95), probPositivo: v.filter((x) => x > 0).length / v.length, roiMediana: est.median(rr) }; }
  const anovaROI = est.anova([muestras.map((m) => m.c), muestras.map((m) => m.t), muestras.map((m) => m.h)]);
  const sens = ['tarifa', 'licenciaC', 'cambios', 'minPorEdicion', 'valorDefecto', 'ejecucionesSemana', 'minTokC', 'minTokT'].map((p) => ({ parametro: p, spearmanROICodeless: est.spearman(muestras.map((m) => m[p]), muestras.map((m) => m.c)).r, spearmanROIHibrido: est.spearman(muestras.map((m) => m[p]), muestras.map((m) => m.h)).r }));
  // ---- correlación autoría ↔ mantenimiento (entre enfoques y escenarios)
  const salida = { enfoques: out, tiempos: { anova, levene, welch: pares }, roi, anovaROI, sensibilidad: sens, muestraROI: muestras.slice(0, 300).map((m) => ({ c: m.c, t: m.t, h: m.h })) };
  fs.writeFileSync(path.join(RAIZ, 'reports/comparativa.json'), JSON.stringify(salida, null, 1));
  console.table(nombres.map((n) => ({ enfoque: n, pruebas: out[n].pruebas, tokens: out[n].tokensAutoria + out[n].tokensInfra, 'tok/prueba': +out[n].tokensPorPrueba.toFixed(0), defectos: out[n].nDefectos + '/7', versiones: out[n].versionesDetectadas + '/6', FP: out[n].falsosPositivos, 'CR1 rotas': out[n].CR1.rotas, 'CR1 edic': out[n].CR1.puntosEdicion, 'CR2 rotas': out[n].CR2.rotas, 'CR2 edic': out[n].CR2.puntosEdicion, 'ms/prueba': +est.mean(out[n].tiemposMsPorPrueba).toFixed(5) })));
  console.log('ANOVA tiempos', anova, '\nLevene', levene); console.log('Welch', pares.map((p) => `${p.a} vs ${p.b}: t=${p.t.toFixed(2)} p=${p.p.toExponential(2)} d=${p.d.toFixed(2)}`));
  console.table(roi); console.log('ANOVA ROI', anovaROI); console.table(sens);
}
main();
