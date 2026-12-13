'use strict';
/**
 * Modelo de predicción de confiabilidad personalizado.
 *  - Datos históricos: campañas de prueba "probar-corregir" bajo un perfil operacional (patrones de uso).
 *  - Métricas de complejidad: complejidad ciclomática por módulo → a priori de defectos esperados.
 *  - Enfoque logarítmico (Musa-Okumoto) + estocástico (NHPP de Goel-Okumoto, simulación Monte Carlo).
 *  - Predicciones integradas por módulo y para el sistema (serie ponderada por uso).
 * Equivale, en funcionalidad básica, a lo que ofrecen Frestimate/SMERFS (ajuste de modelos de crecimiento de confiabilidad).
 */
const fs = require('node:fs');
const path = require('node:path');
const est = require('./estadistica');
const { prng } = require('../framework/propiedades');
const { procesarCheckout, esperado } = require('../src/checkout');
const { FACTORES, NOMBRES, todasValidas } = require('./combinatorio');
const mj = require('../framework/minijas');
const RAIZ = path.join(__dirname, '..');

// ---------- perfil operacional (patrones de uso reales supuestos del comercio)
const USO = {
  Navegador: { Chrome: 0.55, Firefox: 0.1, Edge: 0.12, Safari: 0.18, Opera: 0.05 },
  'Sistema operativo': { 'Windows 11': 0.25, 'Windows 10': 0.2, macOS: 0.1, Ubuntu: 0.03, Android: 0.32, iOS: 0.1 },
  'Medio de pago': { Visa: 0.3, Mastercard: 0.25, PayPal: 0.12, Transferencia: 0.18, 'Contra entrega': 0.15 },
  'Tipo de usuario': { Invitado: 0.25, Registrado: 0.6, Premium: 0.15 },
  'Modalidad de entrega': { Normal: 0.6, Express: 0.25, 'Retiro en tienda': 0.15 },
  Idioma: { es: 0.9, en: 0.1 },
};
function muestraPerfil(r) {
  for (;;) {
    const c = {};
    for (const n of NOMBRES) { let u = r(), acc = 0; for (const [v, p] of Object.entries(USO[n])) { acc += p; if (u <= acc) { c[n] = v; break; } } c[n] = c[n] || FACTORES[n][0]; }
    if (!(c.Navegador === 'Safari' && !['macOS', 'iOS'].includes(c['Sistema operativo'])) && !(c['Tipo de usuario'] === 'Invitado' && c['Medio de pago'] === 'Contra entrega') && !(c['Modalidad de entrega'] === 'Retiro en tienda' && c['Medio de pago'] === 'Contra entrega')) return c;
  }
}
const MODULO_DE_FALLO = { F1: 'checkout-envio', F4: 'checkout-envio', F2: 'checkout-pago', F3: 'checkout-pago', F5: 'checkout-pago', F6: 'checkout-pago', F7: 'checkout-comprobante' };
const TODOS = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7'];
const T = 2000, PASO = 50, CAMPANAS = 300;

function campana(semilla) {
  const r = prng(semilla), activos = new Set(TODOS), eventos = []; // eventos: {t, modulo}
  for (let t = 1; t <= T; t++) {
    const c = muestraPerfil(r), x = procesarCheckout(c, [...activos]), e = esperado(c);
    if (x.estadoPago !== e.estadoPago || x.envio !== e.envio || x.idioma !== e.idioma) x.activados.forEach((f) => { if (activos.has(f)) { eventos.push({ t, modulo: MODULO_DE_FALLO[f] }); activos.delete(f); } });
  }
  return eventos;
}
const GO = { nombre: 'Goel-Okumoto (NHPP exponencial)', k: 2, m: (t, [a, b]) => a * (1 - Math.exp(-b * t)), lam: (t, [a, b]) => a * b * Math.exp(-b * t) };
const MO = { nombre: 'Musa-Okumoto (Poisson logarítmico)', k: 2, m: (t, [l0, th]) => Math.log(1 + l0 * th * t) / th, lam: (t, [l0, th]) => l0 / (1 + l0 * th * t) };
function ajustar(modelo, ts, ys) {
  const sse = (p) => ts.reduce((a, t, i) => a + (modelo.m(t, p) - ys[i]) ** 2, 0);
  const lg = (lo, hi, n) => Array.from({ length: n }, (_, i) => Math.exp(Math.log(lo) + (Math.log(hi) - Math.log(lo)) * i / (n - 1)));
  let mejor = { p: null, s: Infinity };
  const ymax = Math.max(...ys, 1e-6);
  if (modelo === GO) { for (const b of lg(1e-5, 0.05, 400)) { const f = ts.map((t) => 1 - Math.exp(-b * t)); const a = f.reduce((s, v, i) => s + v * ys[i], 0) / f.reduce((s, v) => s + v * v, 0); const s = sse([a, b]); if (s < mejor.s) mejor = { p: [a, b], s }; } }
  else { for (const l0 of lg(1e-5, 1, 120)) for (const th of lg(1e-3, 50, 120)) { const s = sse([l0, th]); if (s < mejor.s) mejor = { p: [l0, th], s }; } }
  // refinamiento local
  let paso = 0.1; for (let it = 0; it < 400; it++) { let mejoro = false; for (let i = 0; i < 2; i++) for (const d of [1 - paso, 1 + paso]) { const q = [...mejor.p]; q[i] *= d; const s = sse(q); if (s < mejor.s) { mejor = { p: q, s }; mejoro = true; } } if (!mejoro) paso /= 2; }
  const n = ts.length; return { modelo, p: mejor.p, sse: mejor.s, aic: n * Math.log(mejor.s / n + 1e-12) + 2 * modelo.k, r2: 1 - mejor.s / ys.reduce((a, y) => a + (y - est.mean(ys)) ** 2, 0) };
}
const poisson = (r, l) => { if (l > 30) return Math.max(0, Math.round(l + Math.sqrt(l) * Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r()))); const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; };

function ccFunciones() {
  const src = fs.readFileSync(path.join(RAIZ, 'src/checkout.js'), 'utf-8'); const f = (n) => { const m = src.match(new RegExp(`function ${n}\\([\\s\\S]*?\\n\\}`)); return mj.complejidad(m[0]); };
  const bb = fs.readFileSync(path.join(RAIZ, 'src/busquedaBinaria.js'), 'utf-8').match(/function busquedaBinaria[\s\S]*?\n\}/)[0];
  return { 'checkout-pago': f('estadoPago'), 'checkout-envio': f('calcularEnvio'), 'checkout-comprobante': f('idiomaComprobante'), busquedaBinaria: mj.complejidad(bb) };
}

function main() {
  const ts = Array.from({ length: T / PASO }, (_, i) => (i + 1) * PASO);
  const curvas = { 'checkout-pago': new Array(ts.length).fill(0), 'checkout-envio': new Array(ts.length).fill(0), 'checkout-comprobante': new Array(ts.length).fill(0) };
  const detectadasPorCampana = [];
  for (let c = 0; c < CAMPANAS; c++) { const ev = campana(1000 + c); detectadasPorCampana.push(ev.length);
    ev.forEach((e) => { for (let i = 0; i < ts.length; i++) if (e.t <= ts[i]) curvas[e.modulo][i] += 1 / CAMPANAS; }); }
  // módulo busquedaBinaria: descubrimiento de mutantes por pruebas en orden aleatorio
  const mut = JSON.parse(fs.readFileSync(path.join(RAIZ, 'reports/mutacion.json'), 'utf-8'));
  const noEq = Object.keys(mut.matriz).filter((m) => !mut.equivalentes.includes(m)); const nT = mut.pruebas.length; const rr = prng(31);
  const tsBB = Array.from({ length: nT }, (_, i) => i + 1); const curvaBB = new Array(nT).fill(0); const PERM = 300;
  for (let p = 0; p < PERM; p++) { const orden = [...tsBB.keys()].sort(() => rr() - 0.5); const vistos = new Set(); orden.forEach((ti, pos) => { noEq.forEach((m) => { if (mut.matriz[m][ti] === 1) vistos.add(m); }); curvaBB[pos] += vistos.size / PERM; }); }

  const cc = ccFunciones(); const totalDef = { 'checkout-pago': 4, 'checkout-envio': 2, 'checkout-comprobante': 1, busquedaBinaria: noEq.length };
  const modsCheckout = Object.keys(cc).filter((k) => k.startsWith('checkout'));
  const densidad = modsCheckout.reduce((a, k) => a + totalDef[k], 0) / modsCheckout.reduce((a, k) => a + cc[k], 0); // defectos sembrados por unidad de complejidad (histórico del checkout)
  const usoModulo = { 'checkout-pago': 1.0, 'checkout-envio': 1.0, 'checkout-comprobante': 1.0, busquedaBinaria: 0.4 };
  const H = 500; const rm = prng(77); const modulos = [];
  const datos = { ...Object.fromEntries(Object.entries(curvas).map(([k, v]) => [k, { t: ts, y: v, unidad: 'ejecuciones' }])), busquedaBinaria: { t: tsBB, y: curvaBB, unidad: 'pruebas' } };
  for (const [nombre, d] of Object.entries(datos)) {
    const ajustes = [ajustar(GO, d.t, d.y), ajustar(MO, d.t, d.y)];
    const aMin = Math.min(...ajustes.map((a) => a.aic)); const pesos = ajustes.map((a) => Math.exp(-(a.aic - aMin) / 2)); const sw = est.sum(pesos); const w = pesos.map((x) => x / sw);
    const Tn = d.t[d.t.length - 1], Hm = nombre === 'busquedaBinaria' ? 20 : H;
    const dm = ajustes.map((a) => a.modelo.m(Tn + Hm, a.p) - a.modelo.m(Tn, a.p));
    const lamFinal = ajustes.map((a) => a.modelo.lam(Tn, a.p));
    const dmEns = est.sum(dm.map((x, i) => x * w[i])); const lamEns = est.sum(lamFinal.map((x, i) => x * w[i]));
    const aFit = ajustes[0].p[0]; const esChk = nombre.startsWith('checkout'); const aPrior = esChk ? densidad * cc[nombre] : null; const wFit = 0.8; const aAdj = esChk ? wFit * aFit + (1 - wFit) * aPrior : aFit;
    const remanentes = Math.max(0, aAdj - d.y[d.y.length - 1]);
    const sims = Array.from({ length: 5000 }, () => poisson(rm, dmEns)).sort((a, b) => a - b);
    modulos.push({ modulo: nombre, complejidad: cc[nombre], usoRelativo: usoModulo[nombre], observados: d.y[d.y.length - 1], ajustes: ajustes.map((a, i) => ({ modelo: a.modelo.nombre, parametros: a.p, sse: a.sse, r2: a.r2, aic: a.aic, pesoAkaike: w[i] })),
      aGO: aFit, aPriorComplejidad: aPrior, aAjustado: aAdj, defectosRemanentes: remanentes, horizonte: Hm, unidad: d.unidad, fallosEsperadosHorizonte: dmEns, ic95: [sims[Math.floor(0.025 * sims.length)], sims[Math.floor(0.975 * sims.length)]],
      confiabilidadHorizonte: Math.exp(-dmEns), intensidadActual: lamEns, curva: { t: d.t, y: d.y, ajusteGO: d.t.map((t) => GO.m(t, ajustes[0].p)), ajusteMO: d.t.map((t) => MO.m(t, ajustes[1].p)) } });
  }
  // sistema integrado: serie ponderada por uso
  const rSistema = modulos.reduce((a, m) => a * Math.pow(m.confiabilidadHorizonte, m.usoRelativo), 1);
  const salida = { campanas: CAMPANAS, ejecucionesPorCampana: T, perfilOperacional: USO, densidadHistorica: densidad, modulos, confiabilidadSistema: rSistema, mediaFallosPorCampana: est.mean(detectadasPorCampana) };
  fs.writeFileSync(path.join(RAIZ, 'reports/confiabilidad.json'), JSON.stringify(salida, null, 1));
  const csv = ['modulo,intervalo,t_acumulado,fallos_acumulados']; modulos.forEach((m) => m.curva.t.forEach((t, i) => csv.push(`${m.modulo},${i + 1},${t},${m.curva.y[i].toFixed(4)}`)));
  fs.writeFileSync(path.join(RAIZ, 'reports/datos_fallos_smerfs_frestimate.csv'), csv.join('\n'));
  console.table(modulos.map((m) => ({ modulo: m.modulo, CC: m.complejidad, observados: +m.observados.toFixed(2), 'a(GO)': +m.aGO.toFixed(2), 'a prior': m.aPriorComplejidad === null ? '—' : +m.aPriorComplejidad.toFixed(2), 'a ajust.': +m.aAjustado.toFixed(2), remanentes: +m.defectosRemanentes.toFixed(2), 'R(H)': +m.confiabilidadHorizonte.toFixed(4), 'peso GO': +m.ajustes[0].pesoAkaike.toFixed(2), 'R2 GO': +m.ajustes[0].r2.toFixed(3), 'R2 MO': +m.ajustes[1].r2.toFixed(3) })));
  console.log('Confiabilidad del sistema (serie ponderada):', rSistema.toFixed(4), '| defectos por unidad de CC:', densidad.toFixed(3));
}
main();
