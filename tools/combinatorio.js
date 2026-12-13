'use strict';
/**
 * Orquestación de pruebas combinatorias:
 *  1) genera casos pairwise automáticamente (algoritmo voraz con restricciones),
 *  2) los prioriza por nivel de riesgo,
 *  3) aprende de ejecuciones previas con un modelo de predicción (regresión logística propia),
 *  4) evalúa los órdenes de ejecución con APFD y AUC sobre versiones nuevas del sistema.
 */
const fs = require('node:fs');
const path = require('node:path');
const est = require('./estadistica');
const { prng } = require('../framework/propiedades');
const { procesarCheckout, esperado } = require('../src/checkout');
const RAIZ = path.join(__dirname, '..');

const FACTORES = {
  Navegador: ['Chrome', 'Firefox', 'Edge', 'Safari', 'Opera'],
  'Sistema operativo': ['Windows 11', 'Windows 10', 'macOS', 'Ubuntu', 'Android', 'iOS'],
  'Medio de pago': ['Visa', 'Mastercard', 'PayPal', 'Transferencia', 'Contra entrega'],
  'Tipo de usuario': ['Invitado', 'Registrado', 'Premium'],
  'Modalidad de entrega': ['Normal', 'Express', 'Retiro en tienda'],
  Idioma: ['es', 'en'],
};
const NOMBRES = Object.keys(FACTORES);
const valido = (c) => !(c.Navegador === 'Safari' && !['macOS', 'iOS'].includes(c['Sistema operativo']))
  && !(c['Tipo de usuario'] === 'Invitado' && c['Medio de pago'] === 'Contra entrega')
  && !(c['Modalidad de entrega'] === 'Retiro en tienda' && c['Medio de pago'] === 'Contra entrega');

function productoCartesiano(arrs) { return arrs.reduce((a, b) => a.flatMap((x) => b.map((y) => [...x, y])), [[]]); }
const todasValidas = () => productoCartesiano(NOMBRES.map((n) => FACTORES[n])).map((v) => Object.fromEntries(NOMBRES.map((n, i) => [n, v[i]]))).filter(valido);
const pares = (c) => { const o = []; for (let i = 0; i < NOMBRES.length; i++) for (let j = i + 1; j < NOMBRES.length; j++) o.push(`${NOMBRES[i]}=${c[NOMBRES[i]]}|${NOMBRES[j]}=${c[NOMBRES[j]]}`); return o; };

function generarPairwise(intentos = 150, semilla = 2026) {
  const validas = todasValidas(); const cubre = validas.map(pares);
  const requeridos = new Set(cubre.flat()); const r = prng(semilla); let mejor = null;
  for (let t = 0; t < intentos; t++) {
    const pend = new Set(requeridos), elegidos = []; const orden = validas.map((_, i) => i).sort(() => r() - 0.5);
    while (pend.size) {
      let g = -1, gn = -1; for (const i of orden) { const n = cubre[i].reduce((a, p) => a + (pend.has(p) ? 1 : 0), 0); if (n > gn) { gn = n; g = i; } }
      elegidos.push(validas[g]); cubre[g].forEach((p) => pend.delete(p));
    }
    if (!mejor || elegidos.length < mejor.length) mejor = elegidos;
  }
  return { casos: mejor, validas: validas.length, paresRequeridos: requeridos.size };
}

// ---- riesgo heurístico (criterio de negocio + historial técnico del equipo)
const RIESGO = {
  Navegador: { Chrome: 0.3, Firefox: 0.4, Edge: 0.5, Safari: 0.7, Opera: 0.5 },
  'Sistema operativo': { 'Windows 11': 0.3, 'Windows 10': 0.4, macOS: 0.4, Ubuntu: 0.3, Android: 0.6, iOS: 0.6 },
  'Medio de pago': { Visa: 0.3, Mastercard: 0.3, PayPal: 0.5, Transferencia: 0.7, 'Contra entrega': 0.8 },
  'Tipo de usuario': { Invitado: 0.6, Registrado: 0.3, Premium: 0.5 },
  'Modalidad de entrega': { Normal: 0.3, Express: 0.6, 'Retiro en tienda': 0.5 },
  Idioma: { es: 0.3, en: 0.4 },
};
const puntajeRiesgo = (c) => est.mean(NOMBRES.map((n) => RIESGO[n][c[n]]));

// ---- modelo de predicción: regresión logística (one-hot + pares), descenso por gradiente con L2
const COLS = []; NOMBRES.forEach((n) => FACTORES[n].forEach((v) => COLS.push(`${n}=${v}`)));
for (let i = 0; i < NOMBRES.length; i++) for (let j = i + 1; j < NOMBRES.length; j++) FACTORES[NOMBRES[i]].forEach((a) => FACTORES[NOMBRES[j]].forEach((b) => COLS.push(`${NOMBRES[i]}=${a}|${NOMBRES[j]}=${b}`)));
const IDX = new Map(COLS.map((c, i) => [c, i]));
function rasgos(c) { const x = new Set(); NOMBRES.forEach((n) => x.add(IDX.get(`${n}=${c[n]}`))); pares(c).forEach((p) => x.add(IDX.get(p))); return [...x]; }
const sig = (z) => 1 / (1 + Math.exp(-z));
function entrenar(datos, { epocas = 400, lr = 0.5, l2 = 0.002 } = {}) {
  const w = new Array(COLS.length).fill(0); let b = 0; const X = datos.map((d) => rasgos(d.caso)), y = datos.map((d) => (d.fallo ? 1 : 0));
  for (let e = 0; e < epocas; e++) {
    const gw = new Array(COLS.length).fill(0); let gb = 0;
    X.forEach((xi, k) => { const p = sig(b + xi.reduce((a, j) => a + w[j], 0)); const err = p - y[k]; gb += err; xi.forEach((j) => { gw[j] += err; }); });
    for (let j = 0; j < w.length; j++) w[j] -= lr * (gw[j] / X.length + l2 * w[j]); b -= lr * gb / X.length;
  }
  return { w, b, predecir: (c) => sig(b + rasgos(c).reduce((a, j) => a + w[j], 0)) };
}

// ---- ejecución
const VERSIONES = { v1: ['F1', 'F2'], v2: ['F2', 'F3'], v3: ['F1', 'F5'], v4: ['F3', 'F4', 'F6'], v5: ['F2', 'F5', 'F7'], v6: ['F1', 'F4', 'F6', 'F7'] };
function ejecutar(caso, fallos) {
  const obt = procesarCheckout(caso, fallos), esp = esperado(caso);
  const ok = obt.estadoPago === esp.estadoPago && obt.envio === esp.envio && obt.idioma === esp.idioma;
  return { fallo: !ok, activados: obt.activados };
}
function apfd(orden, ejecutarFn, fallos) {
  const n = orden.length, primeros = {};
  orden.forEach((c, i) => ejecutarFn(c).activados.forEach((f) => { if (!(f in primeros)) primeros[f] = i + 1; }));
  const det = fallos.filter((f) => f in primeros), m = fallos.length;
  if (!det.length) return { apfd: 0, detectados: 0, total: m, primeros };
  const suma = fallos.reduce((a, f) => a + (f in primeros ? primeros[f] : n + 1), 0);
  return { apfd: 1 - suma / (n * m) + 1 / (2 * n), detectados: det.length, total: m, primeros };
}

function main() {
  const gen = generarPairwise();
  const r = prng(99);
  const exploratorios = (n) => { const v = todasValidas(); return Array.from({ length: n }, () => v[Math.floor(r() * v.length)]); };
  // historial: v1–v4 (pairwise + 120 exploratorios por versión)
  const historial = []; const reg = [];
  for (const v of ['v1', 'v2', 'v3', 'v4']) {
    const pool = [...gen.casos, ...exploratorios(120)];
    pool.forEach((c) => { const x = ejecutar(c, VERSIONES[v]); historial.push({ version: v, caso: c, fallo: x.fallo }); });
  }
  const tasaHist = historial.filter((h) => h.fallo).length / historial.length;
  const modelo = entrenar(historial);
  // evaluación en versiones nuevas v5, v6
  const resultados = []; const rA = prng(5);
  const tablaOrdenes = {};
  for (const v of ['v5', 'v6']) {
    const pool = [...gen.casos, ...exploratorios(120)];
    const real = pool.map((c) => (ejecutar(c, VERSIONES[v]).fallo ? 1 : 0));
    const aucModelo = est.auc(pool.map((c) => modelo.predecir(c)), real), aucRiesgo = est.auc(pool.map(puntajeRiesgo), real);
    const ordenes = {
      'Orden original (generación)': pool,
      'Aleatorio (media de 200)': null,
      'Por riesgo (heurística)': [...pool].sort((a, b) => puntajeRiesgo(b) - puntajeRiesgo(a)),
      'Modelo predictivo': [...pool].sort((a, b) => modelo.predecir(b) - modelo.predecir(a)),
      'Híbrido (0,5 riesgo + 0,5 modelo)': [...pool].sort((a, b) => (0.5 * puntajeRiesgo(b) + 0.5 * modelo.predecir(b)) - (0.5 * puntajeRiesgo(a) + 0.5 * modelo.predecir(a))),
    };
    const fn = (c) => ejecutar(c, VERSIONES[v]);
    for (const [nombre, ord] of Object.entries(ordenes)) {
      let a;
      if (ord) a = apfd(ord, fn, VERSIONES[v]);
      else { const vals = []; for (let k = 0; k < 200; k++) { const o = [...pool].sort(() => rA() - 0.5); vals.push(apfd(o, fn, VERSIONES[v]).apfd); } a = { apfd: est.mean(vals), sd: est.sd(vals), detectados: null, total: VERSIONES[v].length }; }
      (tablaOrdenes[nombre] = tablaOrdenes[nombre] || []).push({ version: v, apfd: a.apfd, detectados: a.detectados, total: a.total, primeros: a.primeros });
    }
    resultados.push({ version: v, casos: pool.length, fallan: real.filter(Boolean).length, fallosSembrados: VERSIONES[v], aucModelo, aucRiesgo });
  }
  // cobertura pairwise del conjunto generado
  const cubiertos = new Set(gen.casos.flatMap(pares));
  // detección del conjunto pairwise por defecto sembrado (2-way vs 3-way)
  const detPorFallo = {}; Object.values(VERSIONES).flat().forEach((f) => { detPorFallo[f] = { activadoPorPairwise: gen.casos.some((c) => procesarCheckout(c, [f]).activados.includes(f)), orden: ['F6', 'F7'].includes(f) ? 3 : 2 }; });
  const pesos = COLS.map((c, i) => ({ rasgo: c, peso: modelo.w[i] })).sort((a, b) => b.peso - a.peso).slice(0, 8);
  const salida = { pairwise: { casos: gen.casos.length, combinacionesValidas: gen.validas, exhaustivo: Object.values(FACTORES).reduce((a, v) => a * v.length, 1), paresRequeridos: gen.paresRequeridos, paresCubiertos: cubiertos.size },
    historial: { ejecuciones: historial.length, tasaFallo: tasaHist, versiones: ['v1', 'v2', 'v3', 'v4'] }, resultados, ordenes: tablaOrdenes, detPorFallo, topRasgos: pesos, casos: gen.casos };
  fs.writeFileSync(path.join(RAIZ, 'reports/combinatorio.json'), JSON.stringify(salida, null, 1));
  fs.writeFileSync(path.join(RAIZ, 'data/historial.json'), JSON.stringify(historial.map((h) => ({ version: h.version, ...h.caso, fallo: h.fallo })), null, 0));
  console.log(`Pairwise: ${gen.casos.length} casos (${gen.validas} válidas, ${salida.pairwise.exhaustivo} exhaustivas); pares ${cubiertos.size}/${gen.paresRequeridos}`);
  console.log('Historial:', historial.length, 'ejecuciones, tasa de fallo', (100 * tasaHist).toFixed(1) + '%'); console.table(resultados.map((x) => ({ v: x.version, casos: x.casos, fallan: x.fallan, AUCmodelo: +x.aucModelo.toFixed(3), AUCriesgo: +x.aucRiesgo.toFixed(3) })));
  console.table(Object.entries(tablaOrdenes).map(([n, a]) => ({ orden: n, APFD_v5: +a[0].apfd.toFixed(3), APFD_v6: +a[1].apfd.toFixed(3) })));
  console.log('Defectos vs pairwise:', JSON.stringify(detPorFallo)); console.log('Top rasgos del modelo:', pesos.map((p) => `${p.rasgo}:${p.peso.toFixed(2)}`).join(' ; '));
}
if (require.main === module) main(); else module.exports = { FACTORES, NOMBRES, VERSIONES, generarPairwise, todasValidas, ejecutar, puntajeRiesgo, pares };
