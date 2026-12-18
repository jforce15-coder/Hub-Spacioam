/* ── El En vivo de Jam Studio: las reglas (lógica pura, sin DOM) ──
   Decisión 122 (docs/decisiones/122-en-vivo-de-jam-studio.md). La usan js/jam-vivo.js (la pantalla)
   y la revisión .github/jam-vivo.js (node). Lo que Juan eligió (14-dic-2026): se graba por defecto, la isla dice
   «● En vivo · Grabando», quien pide unirse lee que se graba, y la forma C · Escenario (asientos en arco y la tarjeta de
   pedidos bajo la isla). */
(function (raiz) {
  'use strict';
  var R = {};
  R.MAX = 4;                                // asientos del Escenario del En vivo (personas con cámara)
  R.PREFIJO = 'jv1';                        // ids de PeerJS: jv1-<código>-<aparato> y jv1-<código>-h (quien abrió el En vivo)
  R.MEDIOS = ['audio', 'audio_camara'];
  R.AVISO = 'Esta sesión se graba: tu audio y, si la prendes, tu cámara. Si entras, aceptas que quede guardada en Alma.';
  R.SIN_CUENTA = 'El En vivo de Jam Studio es para cuentas de Alma. Abre este enlace en la app de Alma.';

  /* El código, como el de la Sala de Alma: abc-defg-hij */
  R.codigoValido = function (c) { return typeof c === 'string' && /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(c); };
  R.idPeer = function (codigo, dev) { return R.PREFIJO + '-' + codigo + '-' + String(dev || '').replace(/[^a-z0-9]/g, '').slice(0, 16); };
  R.idAnfitrion = function (codigo) { return R.PREFIJO + '-' + codigo + '-h'; };

  /* Los asientos: siempre R.MAX lugares; quien abrió el En vivo al centro (el primero) y los demás por hora de entrada;
     los vacíos { libre: true }. Nunca más de R.MAX. */
  R.asientos = function (personas, max) {
    max = max || R.MAX;
    var l = (Array.isArray(personas) ? personas : []).filter(function (p) { return p && typeof p === 'object'; });
    var anf = l.filter(function (p) { return p.anfitrion; })[0] || null;
    var otros = l.filter(function (p) { return p !== anf; }).sort(function (a, b) { return (Number(a.entro) || 0) - (Number(b.entro) || 0); });
    var out = (anf ? [anf] : []).concat(otros).slice(0, max);
    while (out.length < max) out.push({ libre: true });
    return out;
  };
  R.ocupados = function (personas) { return R.asientos(personas).filter(function (a) { return !a.libre; }).length; };
  R.puedePedir = function (personas) { return R.ocupados(personas) < R.MAX; };

  /* Lo que dice la isla: la frase exacta de Juan; sin grabar (si la subida no arrancó) lo dice también */
  R.textoIsla = function (o) { return o && o.grabando === false ? '● En vivo · Sin grabar' : '● En vivo · Grabando'; };

  R.medioValido = function (m) { return R.MEDIOS.indexOf(m) >= 0 ? m : ''; };
  R.textoMedio = function (m) { return m === 'audio_camara' ? 'Audio y cámara' : 'Solo audio'; };

  /* El pulso del anfitrión: tempo y tono que siguen los invitados (con candado). Fuera de rango → null */
  R.pulso = function (p) {
    if (!p || typeof p !== 'object') return null;
    var bpm = Number(p.bpm), tonica = Number(p.tonica);
    if (!(bpm >= 50 && bpm <= 200) || bpm % 1 !== 0) return null;
    if (!(tonica >= 36 && tonica <= 84) || tonica % 1 !== 0) return null;
    if (typeof p.menor !== 'boolean') return null;
    return { bpm: bpm, tonica: tonica, menor: p.menor };
  };

  R.esperaCreciente = function (n) { return Math.min(20000, 1000 * Math.pow(2, Math.min(n, 5))) + Math.random() * 400; };
  R.inicial = function (n) { n = String(n || '').trim(); return n ? n.charAt(0).toUpperCase() : '·'; };

  if (typeof module === 'object' && module.exports) module.exports = R;
  if (raiz) raiz.JamVivoReglas = R;
})(typeof window !== 'undefined' ? window : null);
