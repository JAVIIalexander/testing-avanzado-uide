'use strict';
const { describe, it, expect } = require('../framework/minijas');
const { forAll, gen } = require('../framework/propiedades');
const { busquedaBinaria } = require('../src/busquedaBinaria-proveedor');

const conObjetivo = (genArr) => (r) => { const a = genArr(r); const x = Math.floor(r() * 400) - 200; return [a, x]; };
const conElemento = (genArr) => (r) => { const a = genArr(r); return [a, a.length ? Math.floor(r() * a.length) : -1]; };
const verificar = (res) => { if (!res.ok) throw new Error(`contraejemplo tras ${res.corridas} corridas: ${JSON.stringify(res.contraejemplo)}`); };
const T = { tipo: 'propiedad' };

describe('busquedaBinaria — property-based testing (300 corridas por propiedad)', () => {
  it('P1: si devuelve i ≥ 0 entonces arreglo[i] === objetivo', () => verificar(forAll(conObjetivo(gen.arregloOrdenado()),
    (a, x) => { const i = busquedaBinaria(a, x); return i === -1 || a[i] === x; })), T);
  it('P2: devuelve -1 si y solo si el objetivo está ausente (equivale a indexOf)', () => verificar(forAll(conObjetivo(gen.arregloOrdenado()),
    (a, x) => busquedaBinaria(a, x) === a.indexOf(x))), T);
  it('P3: encuentra todos los elementos presentes', () => verificar(forAll(conElemento(gen.arregloOrdenado(60)),
    (a, k) => k === -1 || busquedaBinaria(a, a[k]) === k)), T);
  it('P4: no modifica el arreglo de entrada', () => verificar(forAll(conObjetivo(gen.arregloOrdenado()),
    (a, x) => { const c = [...a]; busquedaBinaria(a, x); return JSON.stringify(a) === JSON.stringify(c); })), T);
  it('P5: es determinista (misma entrada, misma salida)', () => verificar(forAll(conObjetivo(gen.arregloOrdenado()),
    (a, x) => busquedaBinaria(a, x) === busquedaBinaria(a, x))), T);
  it('P6: funciona igual con cadenas ordenadas', () => verificar(forAll((r) => { const a = gen.cadenasOrdenadas()(r); return [a, a.length && r() < 0.6 ? a[Math.floor(r() * a.length)] : 'zzzzz']; },
    (a, x) => busquedaBinaria(a, x) === a.indexOf(x))), T);
  it('P7: el resultado siempre está en [-1, n-1]', () => verificar(forAll(conObjetivo(gen.arregloOrdenado()),
    (a, x) => { const i = busquedaBinaria(a, x); return Number.isInteger(i) && i >= -1 && i < a.length; })), T);
});
