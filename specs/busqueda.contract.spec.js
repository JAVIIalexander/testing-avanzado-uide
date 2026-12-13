'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { describe, it, expect } = require('../framework/minijas');
const { conContrato, verificarContrato } = require('../framework/contrato');
const prov = require('../src/busquedaBinaria-proveedor');

const T = { tipo: 'contrato' };
const ordenado = (a) => a.every((v, i) => i === 0 || a[i - 1] < v);
const contratoProveedor = {
  nombre: 'busquedaBinaria',
  pre: [['el primer parámetro es un arreglo', (a) => Array.isArray(a)], ['el arreglo está ordenado y sin repetidos', (a) => ordenado(a)]],
  post: [
    ['el resultado es un entero en [-1, n-1]', (r, a) => Number.isInteger(r) && r >= -1 && r < a.length],
    ['si r ≥ 0 entonces arreglo[r] === objetivo', (r, a, x) => r === -1 || a[r] === x],
    ['si r = -1 entonces el objetivo no está en el arreglo', (r, a, x) => r !== -1 || !a.includes(x)],
  ],
};
describe('busquedaBinaria — contract testing', () => {
  const guardada = conContrato(prov.busquedaBinaria, contratoProveedor);
  it('contrato del proveedor: se cumple en casos representativos', () => {
    [[[1, 3, 5, 7, 9], 7], [[1, 3, 5, 7, 9], 4], [[], 1], [[5], 5], [[-5, 0, 5], -5]].forEach(([a, x]) => guardada(a, x));
  }, T);
  it('contrato del proveedor: rechaza una precondición violada (arreglo desordenado)', () => {
    expect(() => guardada([3, 1, 2], 1)).toThrowError(Error);
  }, T);
  it('contrato dirigido por el consumidor: el proveedor cumple todas las interacciones', () => {
    const contrato = JSON.parse(fs.readFileSync(path.join(__dirname, '../contracts/buscador-service.contract.json'), 'utf-8'));
    const res = verificarContrato(contrato, prov);
    const malas = res.filter((r) => !r.ok);
    if (malas.length) throw new Error('interacciones incumplidas: ' + malas.map((m) => `${m.descripcion} (${m.motivo})`).join('; '));
  }, T);
  it('invariante: ejecuciones repetidas no alteran los argumentos ni el resultado', () => {
    const a = [2, 4, 6, 8, 10]; const r1 = guardada(a, 8); const r2 = guardada(a, 8); expect(r1).toBe(r2);
  }, T);
});
