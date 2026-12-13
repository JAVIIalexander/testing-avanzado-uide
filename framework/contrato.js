'use strict';
/** Contract testing: contratos de proveedor (pre/post/invariantes) y contratos dirigidos por el consumidor (estilo Pact). */
function conContrato(fn, { pre = [], post = [], nombre = fn.name } = {}) {
  return function (...args) {
    pre.forEach(([desc, f]) => { if (!f(...args)) throw new Error(`[contrato] precondición violada en ${nombre}: ${desc}`); });
    const antes = JSON.stringify(args);
    const res = fn.apply(this, args);
    post.forEach(([desc, f]) => { if (!f(res, ...args)) throw new Error(`[contrato] postcondición violada en ${nombre}: ${desc}`); });
    if (JSON.stringify(args) !== antes) throw new Error(`[contrato] invariante violado en ${nombre}: modificó sus argumentos`);
    return res;
  };
}
/** Verifica un contrato del consumidor: cada interacción define la solicitud y la forma de la respuesta esperada. */
function verificarContrato(contrato, proveedor) {
  return contrato.interacciones.map((it) => {
    let ok = true, motivo = '', lanzo = null, res;
    try { res = proveedor[it.metodo](...it.solicitud); } catch (e) { lanzo = e; }
    const esp = it.respuesta;
    if (esp.lanza) {
      if (!lanzo) { ok = false; motivo = 'no lanzó el error esperado'; }
      else if (lanzo.constructor.name !== esp.lanza) { ok = false; motivo = `lanzó ${lanzo.constructor.name}`; }
    } else if (lanzo) { ok = false; motivo = 'lanzó ' + lanzo.message; }
    else {
      if (esp.tipo && typeof res !== esp.tipo) { ok = false; motivo = `tipo ${typeof res} ≠ ${esp.tipo}`; }
      else if (esp.valor !== undefined && res !== esp.valor) { ok = false; motivo = `valor ${res} ≠ ${esp.valor}`; }
      else if (esp.min !== undefined && res < esp.min) { ok = false; motivo = `${res} < ${esp.min}`; }
    }
    return { descripcion: it.descripcion, ok, motivo };
  });
}
module.exports = { conContrato, verificarContrato };
