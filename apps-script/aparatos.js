/* ═══ APARATOS DE LA APP (guardia 12-dic-2026, pedido pc1797101246225, Hub #1594) ═══
   Llamada de Juan desde la app: estaba en Ajustes → Cocina conectando el Joule. ElevenLabs oyó «Yool», Alma dijo «déjame
   revisar el estado de tu anillo» y luego inventó que se conecta «en la app de Joule o Breville» (es al revés: la app de
   Alma le habla directo por Bluetooth, alma-app #294/#295). Una sola lista: la usan la ficha de la voz en la app
   (vozFichaApp_, vozficha.js) y la secretaria cuando el pedido nombra un aparato (aparatosBloque_, agente.js).
   Check: .github/aparatos-alma.js */
var APARATOS_ = [
  { id: 'joule', rx: /\b(?:joule|jule|yul|yool|yoel|jul|youl|sous ?vide|sous-vide|suvid|su vid)\b/i,
    texto: '«Joule» (te puede llegar como «Yul», «Yool», «Jul» o «Yoel») es el sous vide Joule de ChefSteps de Juan: la app de Alma le habla directo por Bluetooth, sin la app ni la nube de Breville o ChefSteps. Dónde: Ajustes → Cocina → botón «Joule». Emparejar: el Joule enchufado, con agua y cerca del teléfono, Bluetooth encendido y tocar «Emparejar»; la próxima vez se conecta solo. Cocinar: elegir término y tiempo y tocar «Iniciar»; el tiempo corre al tocar «Ya metí la comida». Si no conecta o no manda la temperatura: en esa misma pantalla, «Si algo falla» → «Copiar el registro» y pegárselo a Claudio en su chat.' },
  { id: 'anillo', rx: /\b(?:anillo|qring)\b/i,
    texto: '«Anillo» es el anillo QRing de Juan (herramientas anillo_…, pantalla Wearables); nunca es el Joule.' }
];
/* Para la ficha de la voz en la app: una línea por aparato y la regla de no inventar. */
function aparatosFicha_() {
  return '· APARATOS DE LA APP: ' + APARATOS_.map(function (a) { return a.texto; }).join(' ') + ' De un aparato que no está aquí no inventes pasos ni digas que se hace en otra app: pásalo a secretaria tal cual y espera su respuesta.';
}
/* Para la secretaria: solo si el pedido nombra un aparato (como lugaresBloque_). '' si no nombra ninguno. */
function aparatosBloque_(texto) {
  var t = String(texto || ''), a = APARATOS_.filter(function (x) { return x.rx.test(t); });
  return a.length ? '\n\nAPARATOS DE LA APP DE ALMA (lo que nombra este pedido; es la verdad, no inventes otros pasos ni otra app):\n' + a.map(function (x) { return '· ' + x.texto; }).join('\n') : '';
}
