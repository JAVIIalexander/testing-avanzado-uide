/**
* Búsqueda binaria iterativa.
* Requisito: el arreglo debe estar ordenado de forma ascendente.
*
* @param {Array<number|string>} arreglo - Arreglo ordenado ascendentemente.
* @param {number|string} objetivo - Valor que se desea localizar.
* @returns {number} Índice donde se encuentra el objetivo, o -1 si no existe.
* @throws {TypeError} Si el primer parámetro no es un arreglo.
*
* Complejidad temporal: O(log n). Complejidad espacial: O(1).
*/
function busquedaBinaria(arreglo, objetivo) {
  if (!Array.isArray(arreglo)) {
    throw new TypeError('El primer parámetro debe ser un arreglo');
  }
  let inferior = 0;
  let superior = arreglo.length - 1;
  while (inferior <= superior) {
    // Se evita (inferior + superior) / 2 para prevenir desbordamiento
    const medio = inferior + Math.floor((superior - inferior) / 2);
    if (arreglo[medio] === objetivo) {
      return medio;
    } else if (arreglo[medio] < objetivo) {
      inferior = medio + 1;
    } else {
      superior = medio - 1;
    }
  }
  return -1;
}
module.exports = { busquedaBinaria };
