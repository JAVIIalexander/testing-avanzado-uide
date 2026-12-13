'use strict';
/** Métricas avanzadas: complejidad ciclomática (por prueba y por módulo), detección de pruebas inestables y análisis de tiempos. */
const fs = require('node:fs');
const path = require('node:path');
const est = require('./estadistica');
const { cargar, mj } = require('./run-suite');
const RAIZ = path.join(__dirname, '..');
const K = 30;

async function main() {
  const corridas = [];
  for (let k = 0; k < K; k++) {
    cargar();
    const ruta = path.join(RAIZ, 'specs-flaky/inestables.demo.js');
    delete require.cache[ruta]; require(ruta);
    corridas.push(await mj.ejecutar());
  }
  const ids = corridas[0].map((r) => r.id);
  const filas = ids.map((id, i) => {
    const serie = corridas.map((c) => c[i]); const ms = serie.map((s) => s.ms); const pasa = serie.filter((s) => s.estado === 'pass').length;
    return { id, tipo: serie[0].tipo, cc: serie[0].cc, tasaExito: pasa / K, inestable: pasa > 0 && pasa < K, media: est.mean(ms), sd: est.sd(ms), p95: est.quantile(ms, 0.95), max: Math.max(...ms) };
  });
  // complejidad por módulo (misma métrica sobre el código fuente)
  const ccModulo = {};
  for (const f of ['busquedaBinaria', 'buscador-service', 'checkout']) {
    const p = path.join(RAIZ, 'src', f + '.js'); if (!fs.existsSync(p)) continue;
    ccModulo[f] = mj.complejidad(fs.readFileSync(p, 'utf-8').replace(/^\s*\/\*\*[\s\S]*?\*\/\s*$/gm, ''));
  }
  const porTipo = {};
  for (const f of filas) { (porTipo[f.tipo] = porTipo[f.tipo] || []).push(f); }
  const resumenTipo = Object.entries(porTipo).map(([tipo, a]) => ({ tipo, pruebas: a.length, ccMedia: est.mean(a.map((x) => x.cc)), ccMax: Math.max(...a.map((x) => x.cc)), tiempoMedioMs: est.mean(a.map((x) => x.media)), tiempoP95Ms: est.quantile(a.map((x) => x.p95), 0.95) }));
  // outliers de tiempo por IQR sobre la media de cada prueba
  const medias = filas.map((f) => f.media), q1 = est.quantile(medias, 0.25), q3 = est.quantile(medias, 0.75), lim = q3 + 1.5 * (q3 - q1);
  const atipicas = filas.filter((f) => f.media > lim).sort((a, b) => b.media - a.media).slice(0, 5).map((f) => ({ id: f.id, mediaMs: f.media }));
  const totales = corridas.map((c) => c.reduce((a, r) => a + r.ms, 0));
  const ccVsTiempo = est.spearman(filas.map((f) => f.cc), filas.map((f) => f.media));
  const salida = { K, pruebas: ids.length, ccPorModulo: ccModulo, resumenTipo, inestables: filas.filter((f) => f.inestable).map((f) => ({ id: f.id, tasaExito: f.tasaExito })), indiceInestabilidad: filas.filter((f) => f.inestable).length / filas.length,
    tiempoTotal: { mediaMs: est.mean(totales), sdMs: est.sd(totales), minMs: Math.min(...totales), maxMs: Math.max(...totales) }, atipicas, limiteIQR: lim, ccVsTiempo, filas: filas.map((f) => ({ ...f })) };
  fs.writeFileSync(path.join(RAIZ, 'reports/metricas.json'), JSON.stringify(salida, null, 1));
  console.log('CC por módulo:', ccModulo); console.table(resumenTipo);
  console.log('Inestables:', salida.inestables); console.log('Tiempo total por corrida (ms): media', salida.tiempoTotal.mediaMs.toFixed(2), 'sd', salida.tiempoTotal.sdMs.toFixed(2));
  console.log('Pruebas atípicas en tiempo:', atipicas); console.log('Spearman CC↔tiempo:', ccVsTiempo);
}
main();
