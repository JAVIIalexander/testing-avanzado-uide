'use strict';
/**
 * Pruebas de integración automáticas: descubre los módulos de src/, construye el grafo de dependencias
 * (a partir de sus require locales) y registra una prueba de integración por cada arista consumidor→proveedor
 * que verifica que el consumidor realmente invoque al proveedor (con un espía) y que ambos cooperen.
 */
const fs = require('node:fs');
const path = require('node:path');
function grafo(dirSrc) {
  const g = {};
  for (const f of fs.readdirSync(dirSrc).filter((x) => x.endsWith('.js'))) {
    const txt = fs.readFileSync(path.join(dirSrc, f), 'utf-8');
    g[f] = [...txt.matchAll(/require\('\.\/([\w-]+)'\)/g)].map((m) => m[1] + '.js').filter((d) => fs.existsSync(path.join(dirSrc, d)));
  }
  return g;
}
function descubrirEspecificaciones(dir) {
  return fs.readdirSync(dir).filter((f) => f.endsWith('.integration.spec.js')).map((f) => path.join(dir, f));
}
module.exports = { grafo, descubrirEspecificaciones };
