'use strict';
// Pruebas tradicionales: cada escenario es código explícito con sus propios datos y aserciones.
function suite(sut) {
  const t = (nombre, entrada, esp) => ({ nombre, ejecutar: () => { const r = sut(entrada); return { fallo: r.estadoPago !== esp.estadoPago || r.envio !== esp.envio || r.idioma !== esp.idioma, activados: r.activados }; } });
  return [
    t('Compra básica con Visa', { Navegador: 'Chrome', 'Sistema operativo': 'Windows 11', 'Medio de pago': 'Visa', 'Tipo de usuario': 'Registrado', 'Modalidad de entrega': 'Normal', Idioma: 'es' }, { estadoPago: 'Pagado', envio: 3.5, idioma: 'es' }),
    t('Transferencia Premium Express en inglés', { Navegador: 'Firefox', 'Sistema operativo': 'Ubuntu', 'Medio de pago': 'Transferencia', 'Tipo de usuario': 'Premium', 'Modalidad de entrega': 'Express', Idioma: 'en' }, { estadoPago: 'Pendiente de verificación', envio: 3.5, idioma: 'en' }),
    t('Contra entrega en Android', { Navegador: 'Chrome', 'Sistema operativo': 'Android', 'Medio de pago': 'Contra entrega', 'Tipo de usuario': 'Registrado', 'Modalidad de entrega': 'Normal', Idioma: 'es' }, { estadoPago: 'Pago al recibir', envio: 3.5, idioma: 'es' }),
    t('Mastercard desde Safari', { Navegador: 'Safari', 'Sistema operativo': 'macOS', 'Medio de pago': 'Mastercard', 'Tipo de usuario': 'Registrado', 'Modalidad de entrega': 'Normal', Idioma: 'es' }, { estadoPago: 'Pagado', envio: 3.5, idioma: 'es' }),
    t('Premium retira en tienda', { Navegador: 'Edge', 'Sistema operativo': 'Windows 10', 'Medio de pago': 'PayPal', 'Tipo de usuario': 'Premium', 'Modalidad de entrega': 'Retiro en tienda', Idioma: 'es' }, { estadoPago: 'Pagado', envio: 0, idioma: 'es' }),
    t('Premium con envío normal gratis', { Navegador: 'Chrome', 'Sistema operativo': 'iOS', 'Medio de pago': 'Visa', 'Tipo de usuario': 'Premium', 'Modalidad de entrega': 'Normal', Idioma: 'es' }, { estadoPago: 'Pagado', envio: 0, idioma: 'es' }),
    t('Invitado con PayPal y envío Express', { Navegador: 'Edge', 'Sistema operativo': 'Windows 11', 'Medio de pago': 'PayPal', 'Tipo de usuario': 'Invitado', 'Modalidad de entrega': 'Express', Idioma: 'es' }, { estadoPago: 'Pagado', envio: 7, idioma: 'es' }),
    t('Comprobante en inglés', { Navegador: 'Opera', 'Sistema operativo': 'Windows 10', 'Medio de pago': 'Visa', 'Tipo de usuario': 'Registrado', 'Modalidad de entrega': 'Normal', Idioma: 'en' }, { estadoPago: 'Pagado', envio: 3.5, idioma: 'en' }),
    t('Transferencia con retiro en tienda', { Navegador: 'Firefox', 'Sistema operativo': 'macOS', 'Medio de pago': 'Transferencia', 'Tipo de usuario': 'Registrado', 'Modalidad de entrega': 'Retiro en tienda', Idioma: 'es' }, { estadoPago: 'Pendiente de verificación', envio: 0, idioma: 'es' }),
    t('Invitado con Visa y Express', { Navegador: 'Chrome', 'Sistema operativo': 'Android', 'Medio de pago': 'Visa', 'Tipo de usuario': 'Invitado', 'Modalidad de entrega': 'Express', Idioma: 'es' }, { estadoPago: 'Pagado', envio: 7, idioma: 'es' }),
  ];
}
module.exports = { suite };
