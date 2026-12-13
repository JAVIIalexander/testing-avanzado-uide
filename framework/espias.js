'use strict';
const { performance } = require('node:perf_hooks');

/**
 * Espía personalizado: además de contar llamadas registra argumentos, resultados,
 * excepciones, marca de tiempo y duración, y permite verificar orden y contratos de argumentos.
 */
function crearEspia(nombre = 'espia', implementacion = null) {
  let modo = implementacion ? { tipo: 'fake', fn: implementacion } : { tipo: 'undefined' };
  const espia = function (...args) {
    const t0 = performance.now();
    const reg = { args, t: t0, resultado: undefined, error: null, ms: 0, orden: ++crearEspia.contador };
    try {
      if (modo.tipo === 'fake') reg.resultado = modo.fn.apply(this, args);
      else if (modo.tipo === 'valor') reg.resultado = modo.valor;
      else if (modo.tipo === 'lanza') throw modo.error;
      else if (modo.tipo === 'through') reg.resultado = modo.original.apply(this, args);
      return reg.resultado;
    } catch (e) { reg.error = e; throw e; }
    finally { reg.ms = performance.now() - t0; espia.calls.push(reg); espia.callCount++; }
  };
  espia.nombre = nombre; espia.calls = []; espia.callCount = 0;
  espia.devuelve = (v) => { modo = { tipo: 'valor', valor: v }; return espia; };
  espia.llamaFalso = (fn) => { modo = { tipo: 'fake', fn }; return espia; };
  espia.lanza = (e) => { modo = { tipo: 'lanza', error: e }; return espia; };
  espia.llamaOriginal = (original) => { modo = { tipo: 'through', original }; return espia; };
  espia.reiniciar = () => { espia.calls.length = 0; espia.callCount = 0; };
  /** Verifica que este espía se haya invocado antes que otro. */
  espia.llamadoAntesDe = (otro) => espia.calls.length > 0 && otro.calls.length > 0 && espia.calls[0].orden < otro.calls[0].orden;
  /** Verifica que todos los argumentos cumplan un contrato de tipos, p. ej. ['array','number']. */
  espia.cumpleContrato = (tipos) => espia.calls.every((c) => tipos.every((t, i) =>
    t === 'array' ? Array.isArray(c.args[i]) : typeof c.args[i] === t));
  espia.resumenTiempos = () => ({ llamadas: espia.callCount, totalMs: espia.calls.reduce((a, c) => a + c.ms, 0) });
  return espia;
}
crearEspia.contador = 0;

/** spyOn(obj, 'metodo') reemplaza el método por un espía que por defecto llama al original. */
function spyOn(obj, metodo) {
  const original = obj[metodo];
  const e = crearEspia(metodo).llamaOriginal(original);
  obj[metodo] = e;
  e.restaurar = () => { obj[metodo] = original; };
  return e;
}
module.exports = { crearEspia, spyOn };
