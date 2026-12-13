'use strict';
/** Property-based testing propio: generadores con semilla, encogimiento (shrinking) y reporte de contraejemplos. */
function prng(semilla) { // mulberry32
  let a = semilla >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const gen = {
  entero: (min, max) => (r) => Math.floor(r() * (max - min + 1)) + min,
  /** Arreglo ordenado de enteros únicos, longitud 0..maxLen */
  arregloOrdenado: (maxLen = 50, rango = 200) => (r) => {
    const n = Math.floor(r() * (maxLen + 1));
    const s = new Set(); while (s.size < n) s.add(Math.floor(r() * rango * 2) - rango);
    return [...s].sort((a, b) => a - b);
  },
  /** Cadenas ordenadas y únicas */
  cadenasOrdenadas: (maxLen = 20) => (r) => {
    const n = Math.floor(r() * (maxLen + 1)); const s = new Set();
    while (s.size < n) s.add(Array.from({ length: 1 + Math.floor(r() * 4) }, () => String.fromCharCode(97 + Math.floor(r() * 26))).join(''));
    return [...s].sort();
  },
};
function encoger(arr) { // candidatos más pequeños: quitar un elemento
  const out = []; for (let i = 0; i < arr.length; i++) out.push([...arr.slice(0, i), ...arr.slice(i + 1)]); return out;
}
/**
 * forAll(generadorEntrada, propiedad, {corridas, semilla}) → {ok, corridas, contraejemplo}
 * La entrada generada es una tupla [arreglo, extra?]. La propiedad devuelve true/false o lanza.
 */
function forAll(generador, propiedad, { corridas = 300, semilla = 42 } = {}) {
  const r = prng(semilla);
  for (let i = 0; i < corridas; i++) {
    const entrada = generador(r);
    const falla = (e) => { try { return propiedad(...e) === false; } catch { return true; } };
    if (falla(entrada)) {
      let mejor = entrada, cambio = true;
      while (cambio) { cambio = false; for (const c of encoger(mejor[0])) { const cand = [c, ...mejor.slice(1)]; if (falla(cand)) { mejor = cand; cambio = true; break; } } }
      return { ok: false, corridas: i + 1, contraejemplo: mejor, original: entrada };
    }
  }
  return { ok: true, corridas };
}
module.exports = { prng, gen, forAll };
