'use strict';
const { describe, it, expect } = require('../framework/minijas');
const { busquedaBinaria } = require('../src/busquedaBinaria-proveedor');

describe('busquedaBinaria — pruebas unitarias (heredadas de la Tarea 1)', () => {
  it('encuentra el elemento central', () => expect(busquedaBinaria([1, 3, 5, 7, 9], 5)).toBe(2));
  it('encuentra el primer elemento', () => expect(busquedaBinaria([1, 3, 5, 7, 9], 1)).toBe(0));
  it('encuentra el último elemento', () => expect(busquedaBinaria([1, 3, 5, 7, 9], 9)).toBe(4));
  it('un elemento presente', () => expect(busquedaBinaria([42], 42)).toBe(0));
  it('dos elementos', () => { expect(busquedaBinaria([10, 20], 10)).toBe(0); expect(busquedaBinaria([10, 20], 20)).toBe(1); });
  it('negativos y cero', () => expect(busquedaBinaria([-10, -3, 0, 4, 8], -3)).toBe(1));
  it('menor que el mínimo → -1', () => expect(busquedaBinaria([5, 10, 15], 1)).toBe(-1));
  it('mayor que el máximo → -1', () => expect(busquedaBinaria([5, 10, 15], 99)).toBe(-1));
  it('valor intermedio ausente → -1', () => expect(busquedaBinaria([5, 10, 15], 12)).toBe(-1));
  it('arreglo vacío → -1', () => expect(busquedaBinaria([], 7)).toBe(-1));
  it('cadenas ordenadas', () => { const n = ['ana', 'carlos', 'luis', 'maria', 'pedro']; expect(busquedaBinaria(n, 'luis')).toBe(2); expect(busquedaBinaria(n, 'zoe')).toBe(-1); });
  it('arreglo grande (100 000)', () => { const g = Array.from({ length: 100000 }, (_, i) => i * 2); expect(busquedaBinaria(g, 99998)).toBe(49999); expect(busquedaBinaria(g, 99999)).toBe(-1); });
  it('no modifica el arreglo', () => { const o = [2, 4, 6, 8]; busquedaBinaria(o, 6); expect(o).toEqual([2, 4, 6, 8]); });
  it('TypeError si no es arreglo', () => { expect(() => busquedaBinaria('hola', 1)).toThrowError(TypeError); expect(() => busquedaBinaria(null, 1)).toThrowError(TypeError); });
});
