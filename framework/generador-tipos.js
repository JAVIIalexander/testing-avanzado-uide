'use strict';
/**
 * Generación automática de pruebas basada en tipos: lee las anotaciones JSDoc (@param, @returns, @throws)
 * de un archivo fuente y produce casos de prueba: entradas válidas por tipo (con valores límite)
 * y entradas inválidas que deben provocar el error documentado.
 */
const fs = require('node:fs');
const VALORES = {
  number: [0, 1, -1, 42, -1000, 2 ** 31, Number.MAX_SAFE_INTEGER],
  string: ['', 'a', 'luis', 'zzz', 'Ñandú'],
};
function leerFirma(ruta) {
  const src = fs.readFileSync(ruta, 'utf-8');
  const bloque = src.match(/\/\*\*([\s\S]*?)\*\/\s*function\s+(\w+)/);
  if (!bloque) throw new Error('Sin JSDoc: ' + ruta);
  const params = [...bloque[1].matchAll(/@param\s+\{([^}]+)\}\s+(\w+)/g)].map((m) => ({ tipo: m[1], nombre: m[2] }));
  const ret = (bloque[1].match(/@returns\s+\{([^}]+)\}/) || [])[1];
  const lanza = (bloque[1].match(/@throws\s+\{([^}]+)\}/) || [])[1];
  return { nombre: bloque[2], params, retorna: ret, lanza };
}
const tiposUnion = (t) => t.replace(/^Array<(.+)>$/, '$1').split('|').map((s) => s.trim());
function arreglosValidos(tipoElem) {
  const out = [[]];
  for (const t of tipoElem) if (VALORES[t]) {
    const vs = [...new Set(VALORES[t])].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    out.push([vs[0]], vs.slice(0, 2), vs);
  }
  return out;
}
const INVALIDOS = [null, undefined, 'hola', 42, {}, { length: 3 }, true];
function generarCasos(firma) {
  const [pArr, pObj] = firma.params;
  const elems = tiposUnion(pArr.tipo);
  const objetivos = [...new Set(tiposUnion(pObj.tipo).flatMap((t) => VALORES[t] || []))];
  const casos = [];
  for (const arr of arreglosValidos(elems)) {
    const mismos = arr.length ? arr : [];
    for (const obj of [...objetivos, ...mismos]) {
      if (typeof obj !== typeof (arr[0] ?? obj)) continue; // no mezclar tipos dentro de una misma búsqueda
      casos.push({ clase: 'valido', arr, obj });
    }
  }
  for (const inv of INVALIDOS) casos.push({ clase: 'invalido', arr: inv, obj: 1 });
  return casos;
}
/** Registra en MiniJas las pruebas generadas. */
function registrarPruebasGeneradas(mj, rutaFuente, funcion) {
  const firma = leerFirma(rutaFuente);
  const casos = generarCasos(firma);
  mj.describe(`Pruebas generadas por tipos para ${firma.nombre}(${firma.params.map((p) => p.tipo).join(', ')}) → ${firma.retorna}`, () => {
    casos.forEach((c, i) => {
      const id = `GT-${String(i + 1).padStart(3, '0')}`;
      if (c.clase === 'valido') {
        mj.it(`${id} válido: ${JSON.stringify(c.arr)} buscando ${JSON.stringify(c.obj)} devuelve ${firma.retorna} coherente`, () => {
          const copia = JSON.stringify(c.arr);
          const r = funcion(c.arr, c.obj);
          mj.expect(typeof r).toBe(firma.retorna);
          mj.expect(Number.isInteger(r) && r >= -1 && r < Math.max(c.arr.length, 1)).toBeTruthy();
          if (r >= 0) mj.expect(c.arr[r]).toBe(c.obj); else mj.expect(c.arr.includes(c.obj)).toBe(false);
          mj.expect(JSON.stringify(c.arr)).toBe(copia);
        }, { tipo: 'generada' });
      } else {
        mj.it(`${id} inválido: primer parámetro ${JSON.stringify(c.arr) ?? 'undefined'} lanza ${firma.lanza}`, () => {
          mj.expect(() => funcion(c.arr, c.obj)).toThrowError(globalThis[firma.lanza]);
        }, { tipo: 'generada' });
      }
    });
  });
  return { firma, total: casos.length };
}
module.exports = { leerFirma, generarCasos, registrarPruebasGeneradas };
