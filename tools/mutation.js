'use strict';
/**
 * Pruebas de mutación propias + cobertura por prueba + relación cobertura/defectos.
 *  1) Instrumenta busquedaBinaria.js (líneas y resultados de decisiones) y mide la cobertura de cada prueba.
 *  2) Genera mutantes (operadores ROR, AOR, constantes, eliminación de sentencias, negación de condiciones).
 *  3) Ejecuta toda la batería contra cada mutante (con guarda contra bucles infinitos) → matriz de muertes.
 *  4) Detecta mutantes equivalentes probables por comparación exhaustiva contra la referencia indexOf.
 *  5) Calcula puntajes de mutación por conjunto y la correlación cobertura ↔ defectos detectados.
 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const est = require('./estadistica');
const { cargar, mj } = require('./run-suite');
const RAIZ = path.join(__dirname, '..');
const ORIG = path.join(RAIZ, 'src/busquedaBinaria.js');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-'));

// ---------------------------------------------------------------- instrumentación
function instrumentar(src) {
  let d = 0, l = 0; const lineas = src.split('\n'); let dentro = false;
  const out = lineas.map((ln) => {
    if (/^function busquedaBinaria/.test(ln)) { dentro = true; return ln; }
    if (dentro && /^\}/.test(ln)) { dentro = false; return ln; }
    if (!dentro) return ln;
    const m = ln.match(/^(\s*)((?:\} else )?)(if|while) \((.*)\) \{$/);
    if (m) { d++; return `${m[1]}${m[2]}${m[3]} (globalThis.__d(${d}, ${m[4]})) {`; }
    const s = ln.match(/^(\s*)(let |const |return|throw |\w+ = )/);
    if (s) { l++; return `${s[1]}globalThis.__l(${l}); ${ln.trim()}`; }
    return ln;
  });
  return { codigo: out.join('\n'), lineas: l, decisiones: d };
}
function limpiarCache() {
  for (const k of Object.keys(require.cache)) if (k.startsWith(RAIZ) && !k.includes('/framework/') && !k.includes('/tools/')) delete require.cache[k];
}
// ---------------------------------------------------------------- mutantes
const REGLAS = [
  ['ROR', /<=/g, '<', 'Relacional: <= → <'],
  ['ROR', /(?<![<=!])<(?![=<])/g, '<=', 'Relacional: < → <='],
  ['ROR', /(?<![<=!])<(?![=<])/g, '>', 'Relacional: < → >'],
  ['ROR', /===/g, '!==', 'Igualdad: === → !=='],
  ['COR', /!Array\.isArray\(/g, 'Array.isArray(', 'Condicional: se niega la validación de tipo'],
  ['AOR', /\+ 1;/g, '- 1;', 'Aritmético: + 1 → - 1'],
  ['AOR', /- 1;/g, '+ 1;', 'Aritmético: - 1 → + 1'],
  ['AOR', / \/ 2/g, ' * 2', 'Aritmético: / 2 → * 2'],
  ['AOR', /inferior \+ Math/g, 'inferior - Math', 'Aritmético: inferior + … → inferior - …'],
  ['AOR', /\(superior - inferior\)/g, '(superior + inferior)', 'Aritmético: superior - inferior → superior + inferior'],
  ['CRP', /medio \+ 1/g, 'medio + 2', 'Constante: medio + 1 → medio + 2'],
  ['CRP', /medio - 1/g, 'medio - 2', 'Constante: medio - 1 → medio - 2'],
  ['CRP', /medio \+ 1/g, 'medio', 'Constante: medio + 1 → medio'],
  ['CRP', /medio - 1/g, 'medio', 'Constante: medio - 1 → medio'],
  ['CRP', /length - 1/g, 'length', 'Constante: length - 1 → length'],
  ['CRP', /let inferior = 0/g, 'let inferior = 1', 'Constante: inferior = 0 → 1'],
  ['CRP', /return -1;/g, 'return 0;', 'Retorno: -1 → 0'],
  ['CRP', /return medio;/g, 'return medio + 1;', 'Retorno: medio → medio + 1'],
  ['SDL', /inferior = medio \+ 1;/g, ';', 'Eliminación de sentencia: inferior = medio + 1'],
  ['SDL', /superior = medio - 1;/g, ';', 'Eliminación de sentencia: superior = medio - 1'],
  ['SDL', /throw new TypeError\([^)]*\);/g, ';', 'Eliminación de sentencia: throw TypeError'],
  ['CON', /while \(inferior <= superior\)/g, 'while (false)', 'Condición del ciclo siempre falsa'],
  ['CON', /\} else if \(arreglo\[medio\] < objetivo\)/g, '} else if (true)', 'Condición else-if siempre verdadera'],
  ['CON', /if \(arreglo\[medio\] === objetivo\)/g, 'if (false)', 'Condición de igualdad siempre falsa'],
];
const esComentario = (src, idx) => { const ini = src.lastIndexOf('\n', idx) + 1; const t = src.slice(ini, idx); return /^\s*(\*|\/\/|\/\*)/.test(src.slice(ini)) || t.includes('//'); };
function generarMutantes(src) {
  const vistos = new Set(), out = [];
  for (const [op, re, rep, desc] of REGLAS) {
    for (const m of src.matchAll(re)) {
      if (esComentario(src, m.index)) continue;
      const nuevo = src.slice(0, m.index) + rep + src.slice(m.index + m[0].length);
      if (nuevo === src || vistos.has(nuevo)) continue; vistos.add(nuevo);
      const linea = src.slice(0, m.index).split('\n').length;
      out.push({ id: 'M' + String(out.length + 1).padStart(2, '0'), operador: op, descripcion: desc, linea, codigo: nuevo });
    }
  }
  return out;
}
const GUARDA = "let __it = 0; function __g() { if (++__it > 3e6) throw new Error('BUCLE_INFINITO'); return true; }\n";
const conGuarda = (c) => GUARDA + c.replace(/while \((.*)\) \{/g, 'while (__g() && ($1)) {');

// ---------------------------------------------------------------- referencia exhaustiva (equivalentes)
function esEquivalente(ruta) {
  delete require.cache[ruta]; const f = require(ruta).busquedaBinaria;
  for (let n = 0; n <= 6; n++) for (let mask = 0; mask < (1 << 8); mask++) {
    const a = []; for (let b = 0; b < 8; b++) if (mask & (1 << b)) a.push(b); if (a.length !== n) continue;
    for (let x = -1; x <= 8; x++) { let r; try { r = f(a, x); } catch { return false; } if (r !== a.indexOf(x)) return false; }
  }
  try { f('x', 1); return false; } catch (e) { return e instanceof TypeError; }
}

async function main() {
  // 1) cobertura por prueba (código instrumentado)
  const src = fs.readFileSync(ORIG, 'utf-8');
  const inst = instrumentar(src); const rutaInst = path.join(TMP, 'busquedaBinaria.inst.js'); fs.writeFileSync(rutaInst, inst.codigo);
  let cov = { l: new Set(), d: new Set() };
  globalThis.__l = (n) => cov.l.add(n); globalThis.__d = (n, v) => { cov.d.add(n + (v ? 'T' : 'F')); return v; };
  process.env.BB_PATH = rutaInst; limpiarCache(); cargar();
  const base = await mj.ejecutar(() => true, {
    antes: () => { cov = { l: new Set(), d: new Set() }; },
    despues: (p, r) => { r.lineas = [...cov.l]; r.decisiones = [...cov.d]; },
  });
  const totalLin = inst.lineas, totalDec = inst.decisiones * 2;
  const ids = base.map((r) => r.id);

  // 2-3) matriz de muertes
  const mutantes = generarMutantes(src);
  const matriz = {}; const resumen = [];
  for (const m of mutantes) {
    const ruta = path.join(TMP, m.id + '.js'); fs.writeFileSync(ruta, conGuarda(m.codigo));
    const equiv = esEquivalente(ruta);
    process.env.BB_PATH = ruta; limpiarCache(); cargar();
    const res = await mj.ejecutar();
    matriz[m.id] = res.map((r) => (r.estado === 'fail' ? 1 : 0));
    resumen.push({ id: m.id, operador: m.operador, descripcion: m.descripcion, linea: m.linea, equivalente: equiv, muertoPor: res.filter((r) => r.estado === 'fail').length });
  }
  delete process.env.BB_PATH; limpiarCache(); cargar();

  // 4-5) puntajes por conjunto
  const tipoDe = base.map((r) => r.tipo);
  const inicial = base.map((r, i) => ['encuentra el elemento central', 'encuentra el último elemento', 'un elemento presente', 'mayor que el máximo → -1'].some((k) => r.nombre.includes(k)) && r.tipo === 'unitaria');
  const conjuntos = {
    'Conjunto inicial (4 pruebas)': (i) => inicial[i],
    'Unitarias (14)': (i) => tipoDe[i] === 'unitaria',
    '+ Property-based (7)': (i) => ['unitaria', 'propiedad'].includes(tipoDe[i]),
    '+ Contratos (4)': (i) => ['unitaria', 'propiedad', 'contrato'].includes(tipoDe[i]),
    '+ Integración (4)': (i) => ['unitaria', 'propiedad', 'contrato', 'integracion'].includes(tipoDe[i]),
    'Batería completa (+73 generadas)': () => true,
    'Solo property-based': (i) => tipoDe[i] === 'propiedad',
    'Solo contratos': (i) => tipoDe[i] === 'contrato',
    'Solo generadas por tipos': (i) => tipoDe[i] === 'generada',
  };
  const noEq = resumen.filter((m) => !m.equivalente);
  const puntajes = [];
  for (const [nombre, f] of Object.entries(conjuntos)) {
    const idx = ids.map((_, i) => i).filter(f);
    const lin = new Set(), dec = new Set(); idx.forEach((i) => { base[i].lineas.forEach((x) => lin.add(x)); base[i].decisiones.forEach((x) => dec.add(x)); });
    const muertos = noEq.filter((m) => idx.some((i) => matriz[m.id][i] === 1)).length;
    puntajes.push({ conjunto: nombre, pruebas: idx.length, lineas: +(100 * lin.size / totalLin).toFixed(1), ramas: +(100 * dec.size / totalDec).toFixed(1), mutantesMuertos: muertos, mutantesTotales: noEq.length, puntaje: +(100 * muertos / noEq.length).toFixed(1) });
  }
  // 6) cobertura ↔ defectos: subconjuntos aleatorios con semilla
  const { prng } = require('../framework/propiedades'); const r = prng(2026); const puntos = [];
  for (let k = 0; k < 400; k++) {
    const tam = 1 + Math.floor(r() * 12); const idx = new Set(); while (idx.size < tam) idx.add(Math.floor(r() * ids.length));
    const lin = new Set(), dec = new Set(); [...idx].forEach((i) => { base[i].lineas.forEach((x) => lin.add(x)); base[i].decisiones.forEach((x) => dec.add(x)); });
    const muertos = noEq.filter((m) => [...idx].some((i) => matriz[m.id][i] === 1)).length;
    puntos.push({ tam, lineas: 100 * lin.size / totalLin, ramas: 100 * dec.size / totalDec, defectos: 100 * muertos / noEq.length });
  }
  const X = puntos.map((p) => p.ramas), Y = puntos.map((p) => p.defectos);
  const correlacion = { n: puntos.length, pearsonRamas: est.pearson(X, Y), spearmanRamas: est.spearman(X, Y), regresion: est.regresion(X, Y),
    pearsonLineas: est.pearson(puntos.map((p) => p.lineas), Y), pearsonTam: est.pearson(puntos.map((p) => p.tam), Y) };
  // mutantes que sobreviven aun con cobertura completa
  const sobreviven = noEq.filter((m) => !matriz[m.id].some((x) => x === 1)).map((m) => m.id);
  const salida = { generado: new Date().toISOString(), matriz, equivalentes: resumen.filter((m) => m.equivalente).map((m) => m.id), totalLineas: totalLin, totalResultadosDecision: totalDec, mutantes: resumen, puntajes, correlacion, sobrevivientes: sobreviven, puntos: puntos.slice(0, 400), pruebas: base.map((b) => ({ id: b.id, tipo: b.tipo, lineas: b.lineas.length, decisiones: b.decisiones.length })) };
  fs.writeFileSync(path.join(RAIZ, 'reports/mutacion.json'), JSON.stringify(salida, null, 1));
  console.log(`Mutantes: ${resumen.length} (${resumen.length - noEq.length} equivalentes probables) | sobrevivientes: ${sobreviven.join(', ') || 'ninguno'}`);
  console.table(puntajes);
  console.log('Pearson ramas↔defectos:', correlacion.pearsonRamas, '\nSpearman:', correlacion.spearmanRamas, '\nRegresión:', correlacion.regresion);
  console.table(resumen.map((m) => ({ id: m.id, op: m.operador, linea: m.linea, equiv: m.equivalente, pruebasQueLoMatan: m.muertoPor, descripcion: m.descripcion })));
}
main();
