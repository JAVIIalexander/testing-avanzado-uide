'use strict';
const { describe, it, expect, crearEspia } = require('../../framework/minijas');
const { crearServicio } = require('../../src/buscador-service');
const real = require('../../src/busquedaBinaria-proveedor');
const T = { tipo: 'integracion' };

describe('buscador-service ⇄ busquedaBinaria — integración automática', () => {
  it('consumidor y proveedor reales cooperan: posición en base 1', () => {
    const s = crearServicio();
    expect(s.posicionParaUsuario([10, 20, 30, 40], 30)).toBe(3);
    expect(s.posicionParaUsuario([10, 20, 30, 40], 35)).toBe(0);
  }, T);
  it('el consumidor invoca al proveedor exactamente una vez con los argumentos recibidos (espía personalizado)', () => {
    const espia = crearEspia('busquedaBinaria').llamaOriginal(real.busquedaBinaria);
    const s = crearServicio({ busquedaBinaria: espia });
    s.existe([1, 2, 3], 2);
    expect(espia).toHaveBeenCalledTimes(1);
    expect(espia).toHaveBeenCalledWith([1, 2, 3], 2);
    expect(espia.cumpleContrato(['array', 'number'])).toBe(true);
  }, T);
  it('el consumidor traduce el resultado del proveedor (mock devuelve -1 y 4)', () => {
    const espia = crearEspia('mock').devuelve(-1);
    expect(crearServicio({ busquedaBinaria: espia }).existe([], 1)).toBe(false);
    espia.devuelve(4);
    expect(crearServicio({ busquedaBinaria: espia }).posicionParaUsuario([0], 0)).toBe(5);
  }, T);
  it('el consumidor propaga el error del proveedor', () => {
    const espia = crearEspia('falla').lanza(new TypeError('x'));
    expect(() => crearServicio({ busquedaBinaria: espia }).buscar('no', 1)).toThrowError(TypeError);
  }, T);
});
