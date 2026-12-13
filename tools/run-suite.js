'use strict';
/** Ejecuta la batería completa (o un subconjunto) con MiniJas. Uso: node tools/run-suite.js [--json] [--tipos=unitaria,propiedad] */
const fs = require('node:fs');
const path = require('node:path');
const mj = require('../framework/minijas');
const { grafo, descubrirEspecificaciones } = require('../framework/integracion');
const { registrarPruebasGeneradas } = require('../framework/generador-tipos');

function cargar() {
  mj.reiniciar();
  const raiz = path.join(__dirname, '..');
  for (const f of fs.readdirSync(path.join(raiz, 'specs')).filter((x) => x.endsWith('.spec.js'))) {
    const ruta = path.join(raiz, 'specs', f); delete require.cache[ruta]; require(ruta);
  }
  for (const ruta of descubrirEspecificaciones(path.join(raiz, 'specs/integration'))) { delete require.cache[ruta]; require(ruta); }
  const src = path.join(raiz, 'src', 'busquedaBinaria.js');
  const prov = require('../src/busquedaBinaria-proveedor');
  return registrarPruebasGeneradas(mj, src, prov.busquedaBinaria);
}
async function main() {
  const gen = cargar();
  const arg = process.argv.find((a) => a.startsWith('--tipos='));
  const tipos = arg ? arg.slice(8).split(',') : null;
  const res = await mj.ejecutar((p) => !tipos || tipos.includes(p.meta.tipo || 'unitaria'));
  if (process.argv.includes('--json')) { console.log(JSON.stringify(res)); return; }
  const g = grafo(path.join(__dirname, '../src'));
  console.log('Grafo de dependencias (integración automática):', JSON.stringify(g));
  console.log(`Pruebas generadas por tipos: ${gen.total}`);
  const por = {};
  for (const r of res) { por[r.tipo] = por[r.tipo] || { pass: 0, fail: 0 }; por[r.tipo][r.estado]++; if (r.estado === 'fail') console.log('  ✖', r.id, '→', r.error); }
  console.table(por);
  const fallos = res.filter((r) => r.estado === 'fail').length;
  console.log(`Total: ${res.length} pruebas, ${res.length - fallos} aprobadas, ${fallos} fallidas`);
  process.exitCode = fallos ? 1 : 0;
}
if (require.main === module) main(); else module.exports = { cargar, mj };
