'use strict';
// Punto de carga del proveedor: permite sustituir la implementación (mutantes) con BB_PATH.
module.exports = require(process.env.BB_PATH || './busquedaBinaria');
