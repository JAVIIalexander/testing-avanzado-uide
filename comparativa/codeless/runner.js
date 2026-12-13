'use strict';
// Intérprete genérico de escenarios declarativos (proxy de una plataforma codeless: el usuario solo edita datos).
const fs = require('node:fs'); const path = require('node:path');
function suite(sut, campoPago = 'Medio de pago') {
  const esc = JSON.parse(fs.readFileSync(path.join(__dirname, 'escenarios.json'), 'utf-8'));
  return esc.map((e) => ({ nombre: e.nombre, ejecutar: () => {
    const cfg = {}; let res = null, fallo = false;
    for (const [acc, campo, valor] of e.pasos) {
      if (acc === 'configurar') cfg[campo] = valor;
      else { res = res || sut(cfg); if (res[campo] !== valor) fallo = true; }
    }
    return { fallo, activados: res ? res.activados : [] };
  } }));
}
module.exports = { suite };
