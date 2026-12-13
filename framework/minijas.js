'use strict';
/**
 * MiniJas: mini-framework híbrido con API estilo Jasmine
 * (describe / it / beforeEach / afterEach / expect / spyOn) más:
 *  - espías personalizados (framework/espias.js)
 *  - integración automática (framework/integracion.js)
 *  - generación automática de pruebas basada en tipos (framework/generador-tipos.js)
 */
const { performance } = require('node:perf_hooks');
const { crearEspia, spyOn } = require('./espias');

let pila = [];            // suites anidadas
let pruebas = [];         // registro global de pruebas

function describe(nombre, fn) {
  const suite = { nombre, antes: [], despues: [] };
  pila.push(suite);
  try { fn(); } finally { pila.pop(); }
}
function beforeEach(fn) { pila[pila.length - 1].antes.push(fn); }
function afterEach(fn) { pila[pila.length - 1].despues.push(fn); }
function it(nombre, fn, meta = {}) {
  pruebas.push({
    suite: pila.map((s) => s.nombre).join(' > '),
    nombre, fn, meta,
    antes: pila.flatMap((s) => s.antes),
    despues: pila.flatMap((s) => s.despues),
  });
}

class Fallo extends Error {}
function iguales(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => iguales(a[k], b[k]));
}
const fmt = (v) => { try { return JSON.stringify(v); } catch { return String(v); } };

function expect(actual) {
  const make = (negado) => {
    const chk = (ok, msg) => { if (negado ? ok : !ok) throw new Fallo((negado ? 'NO ' : '') + msg); };
    return {
      toBe: (e) => chk(Object.is(actual, e), `se esperaba ${fmt(actual)} === ${fmt(e)}`),
      toEqual: (e) => chk(iguales(actual, e), `se esperaba ${fmt(actual)} igual a ${fmt(e)}`),
      toBeGreaterThan: (e) => chk(actual > e, `${fmt(actual)} > ${fmt(e)}`),
      toBeLessThan: (e) => chk(actual < e, `${fmt(actual)} < ${fmt(e)}`),
      toBeTruthy: () => chk(!!actual, `${fmt(actual)} es verdadero`),
      toContain: (e) => chk(actual.includes(e), `${fmt(actual)} contiene ${fmt(e)}`),
      toBeCloseTo: (e, d = 2) => chk(Math.abs(actual - e) < Math.pow(10, -d) / 2, `${actual} ≈ ${e}`),
      toThrowError: (tipo) => {
        let lanzo = null;
        try { actual(); } catch (err) { lanzo = err; }
        chk(lanzo !== null && (!tipo || lanzo instanceof tipo), `la función lanza ${tipo ? tipo.name : 'un error'}`);
      },
      toHaveBeenCalled: () => chk(actual.callCount > 0, 'el espía fue llamado'),
      toHaveBeenCalledTimes: (n) => chk(actual.callCount === n, `el espía fue llamado ${n} veces (fue ${actual.callCount})`),
      toHaveBeenCalledWith: (...args) => chk(actual.calls.some((c) => iguales(c.args, args)), `el espía fue llamado con ${fmt(args)}`),
    };
  };
  const base = make(false);
  base.not = make(true);
  return base;
}

async function ejecutar(filtro = () => true, hooks = {}) {
  const resultados = [];
  for (const p of pruebas.filter(filtro)) {
    if (hooks.antes) await hooks.antes(p);
    const t0 = performance.now();
    let estado = 'pass', error = null;
    try {
      for (const f of p.antes) await f();
      await p.fn();
    } catch (e) { estado = 'fail'; error = e.message; }
    try { for (const f of p.despues) await f(); } catch (e) { estado = 'fail'; error = error || e.message; }
    const ms = +(performance.now() - t0).toFixed(4);
    const ra = {
      id: `${p.suite} :: ${p.nombre}`, suite: p.suite, nombre: p.nombre,
      tipo: p.meta.tipo || 'unitaria', estado, error,
      ms, cc: complejidad(p.fn),
    };
    resultados.push(ra);
    if (hooks.despues) await hooks.despues(p, ra);
  }
  return resultados;
}

/** Complejidad ciclomática aproximada: 1 + puntos de decisión del cuerpo de la prueba. */
function complejidad(fn) {
  const src = String(fn).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '""');
  const patrones = [/\bif\b/g, /\bfor\b/g, /\bwhile\b/g, /\bcase\b/g, /\bcatch\b/g, /&&/g, /\|\|/g, /\?(?![.?])/g];
  return 1 + patrones.reduce((n, r) => n + (src.match(r) || []).length, 0);
}
function reiniciar() { pruebas = []; pila = []; }
function registro() { return pruebas; }

module.exports = { describe, it, beforeEach, afterEach, expect, spyOn, crearEspia, ejecutar, reiniciar, registro, complejidad, iguales };
