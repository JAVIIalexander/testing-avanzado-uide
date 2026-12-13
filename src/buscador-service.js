'use strict';
const bb = require('./busquedaBinaria-proveedor');
/**
 * Servicio consumidor de la búsqueda binaria (capa de integración).
 * @param {{busquedaBinaria: (a: Array<number|string>, v: number|string) => number}} [proveedor]
 */
function crearServicio(proveedor = bb) {
  return {
    /**
     * Devuelve la posición (base 1) del valor o 0 si no existe, para presentarla al usuario.
     * @param {Array<number|string>} arreglo
     * @param {number|string} valor
     */
    posicionParaUsuario(arreglo, valor) {
      const i = proveedor.busquedaBinaria(arreglo, valor);
      return i === -1 ? 0 : i + 1;
    },
    /** @param {Array<number|string>} arreglo @param {number|string} valor */
    buscar(arreglo, valor) { return proveedor.busquedaBinaria(arreglo, valor); },
    /** @param {Array<number|string>} arreglo @param {number|string} valor */
    existe(arreglo, valor) { return proveedor.busquedaBinaria(arreglo, valor) !== -1; },
  };
}
module.exports = { crearServicio };
