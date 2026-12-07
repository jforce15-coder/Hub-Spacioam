/* Para las pruebas con dobles: el código real de pedidoParecido_ (segundoplano.js) y lo que usa (spMismoPedido_,
   calleNorm_, fluidaPedido_, vozEnvioParecido_ y sus ayudantes), sacado del Hub para correrlo en una caja de vm.
   Lo usan .github/claudio-fondo.js y .github/sec-repetida.js. No es una prueba: no lo corre estandares.yml. */
const fs = require('fs'), path = require('path');
module.exports = function parecidoFuente(dir) {
  const leer = f => fs.readFileSync(path.join(dir, f), 'utf8');
  const fn = (src, n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) throw new Error('falta ' + n); return src.slice(i, src.indexOf('\n}\n', i) + 3); };
  const voz = leer('voz.js'), i = voz.indexOf('var VOZ_ENVIO_VACIAS_'), vacias = voz.slice(i, voz.indexOf('});', i) + 3);
  const calle = leer('calle.js'), norm = calle.slice(calle.indexOf('function calleNorm_('), calle.indexOf('\n', calle.indexOf('function calleNorm_(')));
  const flu = leer('vozfluida.js'), fp = flu.slice(flu.indexOf('function fluidaPedido_('), flu.indexOf('\n', flu.indexOf('function fluidaPedido_(')));
  const sp = leer('segundoplano.js');
  return [vacias, fn(voz, 'vozEnvioPalabras_'), fn(voz, 'vozEnvioParecido_'), fn(voz, 'vozEnvioMarcas_'), norm, fp, fn(sp, 'spMismoPedido_'), fn(sp, 'pedidoParecido_')].join('\n');
};
