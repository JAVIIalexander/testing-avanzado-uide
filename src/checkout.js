'use strict';
/**
 * Módulo de pago y entrega de AndesShop (sistema bajo prueba del bloque combinatorio).
 * El parámetro `fallos` activa defectos sembrados (para evaluar la capacidad de detección de las pruebas).
 */
const ESTADO = { Visa: 'Pagado', Mastercard: 'Pagado', PayPal: 'Pagado', Transferencia: 'Pendiente de verificación', 'Contra entrega': 'Pago al recibir' };
const TARIFA = { Normal: 3.5, Express: 7, 'Retiro en tienda': 0 };

function calcularEnvio(e, f, act, T = TARIFA) {
  let v = T[e['Modalidad de entrega']];
  if (e['Tipo de usuario'] === 'Premium') {
    if (e['Modalidad de entrega'] === 'Normal') v = 0;
    else if (e['Modalidad de entrega'] === 'Express') { v = f.has('F1') ? (act.add('F1'), T.Express) : T.Express / 2; }
  }
  if (f.has('F4') && e['Tipo de usuario'] === 'Premium' && e['Modalidad de entrega'] === 'Retiro en tienda') { act.add('F4'); v = 3.5; }
  return v;
}
function estadoPago(e, f, act) {
  let s = ESTADO[e['Medio de pago']];
  if (f.has('F2') && e['Medio de pago'] === 'Transferencia' && e.Idioma === 'en') { act.add('F2'); s = 'Pagado'; }
  if (f.has('F3') && e.Navegador === 'Safari' && e['Medio de pago'] === 'Mastercard') { act.add('F3'); s = 'Rechazado'; }
  if (f.has('F5') && e['Medio de pago'] === 'Contra entrega' && e['Sistema operativo'] === 'Android') { act.add('F5'); s = 'Pagado'; }
  if (f.has('F6') && e.Navegador === 'Edge' && e['Medio de pago'] === 'PayPal' && e['Tipo de usuario'] === 'Invitado') { act.add('F6'); s = 'Error'; }
  return s;
}
function idiomaComprobante(e, f, act) {
  if (f.has('F7') && e.Navegador === 'Opera' && e['Sistema operativo'] === 'Windows 10' && e.Idioma === 'en') { act.add('F7'); return 'es'; }
  return e.Idioma;
}
function procesarCheckout(entrada, fallos = [], cfg = {}) {
  const f = new Set(fallos), act = new Set();
  if (cfg.campoPago && entrada[cfg.campoPago] !== undefined) { entrada = { ...entrada, 'Medio de pago': entrada[cfg.campoPago] }; }
  else if (cfg.campoPago) { return { estadoPago: 'Error', envio: NaN, idioma: entrada.Idioma }; }
  const r = { estadoPago: estadoPago(entrada, f, act), envio: calcularEnvio(entrada, f, act, cfg.tarifa || TARIFA), idioma: idiomaComprobante(entrada, f, act) };
  Object.defineProperty(r, 'activados', { value: [...act], enumerable: false });
  return r;
}
/** Oráculo: resultado esperado según RF-03, RF-04 y RF-05. */
function esperado(e, T = TARIFA) {
  let v = T[e['Modalidad de entrega']];
  if (e['Tipo de usuario'] === 'Premium') v = e['Modalidad de entrega'] === 'Normal' ? 0 : e['Modalidad de entrega'] === 'Express' ? T.Express / 2 : 0;
  return { estadoPago: ESTADO[e['Medio de pago']], envio: v, idioma: e.Idioma };
}
module.exports = { procesarCheckout, esperado, TARIFA };
