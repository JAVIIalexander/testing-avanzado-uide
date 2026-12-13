'use strict';
// Objeto de página: único lugar que conoce los nombres de los campos y las reglas de negocio esperadas.
const CAMPOS = { pago: 'Medio de pago', usuario: 'Tipo de usuario', entrega: 'Modalidad de entrega', nav: 'Navegador', so: 'Sistema operativo', idioma: 'Idioma' };
const TARIFAS = { Normal: 3.5, Express: 7, 'Retiro en tienda': 0 };
const ESTADOS = { Visa: 'Pagado', Mastercard: 'Pagado', PayPal: 'Pagado', Transferencia: 'Pendiente de verificación', 'Contra entrega': 'Pago al recibir' };
class PaginaCheckout {
  constructor(sut, cfg = {}) { this.sut = sut; this.campos = cfg.campos || CAMPOS; this.tarifas = cfg.tarifas || TARIFAS; }
  llenar(e) { this.entrada = { [this.campos.nav]: e.nav, [this.campos.so]: e.so, [this.campos.pago]: e.pago, [this.campos.usuario]: e.usuario, [this.campos.entrega]: e.entrega, [this.campos.idioma]: e.idioma }; return this; }
  pagar() { this.r = this.sut(this.entrada); return this; }
  esperado(e) { const t = this.tarifas; let envio = t[e.entrega]; if (e.usuario === 'Premium') envio = e.entrega === 'Normal' ? 0 : e.entrega === 'Express' ? t.Express / 2 : 0; return { estadoPago: ESTADOS[e.pago], envio, idioma: e.idioma }; }
  verificar(e) { const x = this.esperado(e), r = this.r; return { fallo: r.estadoPago !== x.estadoPago || r.envio !== x.envio || r.idioma !== x.idioma, activados: r.activados }; }
}
module.exports = { PaginaCheckout, CAMPOS, TARIFAS };
