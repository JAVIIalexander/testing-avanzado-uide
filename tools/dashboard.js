'use strict';
const fs = require('node:fs'); const path = require('node:path'); const R = path.join(__dirname, '..');
const j = (f) => JSON.parse(fs.readFileSync(path.join(R, 'reports', f), 'utf-8'));
const mut = j('mutacion.json'); delete mut.matriz;
const met = j('metricas.json'); met.filas = met.filas.map(({ id, tipo, cc, tasaExito, inestable, media }) => ({ id, tipo, cc, tasaExito, inestable, media }));
const com = j('comparativa.json'); delete com.muestraROI;
const datos = { pipeline: fs.existsSync(path.join(R, 'reports/pipeline.json')) ? j('pipeline.json') : { fecha: new Date().toISOString(), ok: true, etapas: [] }, mutacion: mut, metricas: met, combinatorio: j('combinatorio.json'), confiabilidad: j('confiabilidad.json'), comparativa: com };
const html = fs.readFileSync(path.join(__dirname, 'dashboard_plantilla.html'), 'utf-8').replace('/*DATA*/', JSON.stringify(datos).replace(/</g, '\\u003c'));
fs.mkdirSync(path.join(R, 'dashboard'), { recursive: true }); fs.writeFileSync(path.join(R, 'dashboard/index.html'), html); console.log('dashboard/index.html', (html.length / 1024).toFixed(0), 'KB');
