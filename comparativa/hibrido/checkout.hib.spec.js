'use strict';
const fs = require('node:fs'); const path = require('node:path');
const { PaginaCheckout } = require('./pagina');
const ESCENARIOS = [ // datos de los escenarios dirigidos
  ['Chrome', 'Windows 11', 'Visa', 'Registrado', 'Normal', 'es'], ['Firefox', 'Ubuntu', 'Transferencia', 'Premium', 'Express', 'en'], ['Chrome', 'Android', 'Contra entrega', 'Registrado', 'Normal', 'es'],
  ['Safari', 'macOS', 'Mastercard', 'Registrado', 'Normal', 'es'], ['Edge', 'Windows 10', 'PayPal', 'Premium', 'Retiro en tienda', 'es'], ['Chrome', 'iOS', 'Visa', 'Premium', 'Normal', 'es'],
  ['Edge', 'Windows 11', 'PayPal', 'Invitado', 'Express', 'es'], ['Opera', 'Windows 10', 'Visa', 'Registrado', 'Normal', 'en'], ['Firefox', 'macOS', 'Transferencia', 'Registrado', 'Retiro en tienda', 'es'],
  ['Chrome', 'Android', 'Visa', 'Invitado', 'Express', 'es'],
];
function suite(sut, cfg = {}) {
  const fila = ([nav, so, pago, usuario, entrega, idioma]) => ({ nav, so, pago, usuario, entrega, idioma });
  const dirigidos = ESCENARIOS.map((r, i) => ({ nombre: `Escenario dirigido ${i + 1}`, ejecutar: () => { const e = fila(r), p = new PaginaCheckout(sut, cfg); return p.llenar(e).pagar().verificar(e); } }));
  const tsv = fs.readFileSync(path.join(__dirname, '../../reports/combinatorio.json'), 'utf-8'); const casos = JSON.parse(tsv).casos;
  const pairwise = casos.map((c, i) => ({ nombre: `Pairwise ${i + 1}`, ejecutar: () => { const e = { nav: c.Navegador, so: c['Sistema operativo'], pago: c['Medio de pago'], usuario: c['Tipo de usuario'], entrega: c['Modalidad de entrega'], idioma: c.Idioma }; const p = new PaginaCheckout(sut, cfg); return p.llenar(e).pagar().verificar(e); } }));
  return [...dirigidos, ...pairwise];
}
module.exports = { suite };
