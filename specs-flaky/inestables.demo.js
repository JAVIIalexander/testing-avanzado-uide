'use strict';
// Pruebas inestables SIMULADAS para demostrar el detector (estado compartido y dependencia de orden).
const { describe, it, expect } = require('../framework/minijas');
const { prng } = require('../framework/propiedades');
let ejecucion = globalThis.__ejecucion || 0; globalThis.__ejecucion = ++ejecucion;
const azar = globalThis.__azar || (globalThis.__azar = prng(7));
describe('DEMO pruebas inestables (simuladas)', () => {
  it('estable: suma básica', () => expect(2 + 2).toBe(4), { tipo: 'demo' });
  it('inestable por estado compartido: falla en cada 5.ª ejecución', () => expect(ejecucion % 5 !== 3).toBe(true), { tipo: 'demo' });
  it('inestable por azar: falla ~20 % de las veces (PRNG con semilla)', () => expect(azar() > 0.2).toBe(true), { tipo: 'demo' });
});
