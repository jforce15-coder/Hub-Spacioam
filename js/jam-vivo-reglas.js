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

  /* ── El Director automático (Juan, 14-dic-2026, banco «Varias cámaras»: «B · Director automático»; Decisión 134) ──
     Quien abrió el En vivo no elige a mano qué cámara sale: el director corta al compás (cada R.CORTE_COMPASES compases,
     la recomendada) a la cámara donde hay acción (la que suena más en esos compases), dice por qué y se puede fijar.
     Una sola función decide (R.director); Decisión 134 (docs/decisiones/134-director-automatico-del-en-vivo.md); js/jam-vivo.js solo mide el sonido de cada uno y pinta lo que sale. */
  R.CORTE_COMPASES = 2;    // cada 2 compases (del estilo: 4 tiempos, o 3 en el vals)
  R.UMBRAL = 0.02;         // por debajo de este nivel de acción (de 0 a 1) nadie «toca»
  R.VENTAJA = 1.3;         // para cortarle a quien está en pantalla, otro tiene que tocar 30 % más (que no salte por nada)
  R.PAREJO = 0.85;         // si los dos que más tocan están a menos de 15 %, «tocan juntos» y se ven todos
  R.corteMs = function (bpm, compases, bpb) {
    bpm = Number(bpm); if (!(bpm >= 50 && bpm <= 200)) bpm = 96;
    bpb = Number(bpb); if (!(bpb >= 2 && bpb <= 12)) bpb = 4;
    return Math.round((compases || R.CORTE_COMPASES) * bpb * 60000 / bpm);
  };
  /* La acción de cada aparato: SU micrófono (lo que se escucha de la persona) + las notas que toca en vivo en su Jam Studio.
     Nunca la salida completa (el loop, la base): un loop fuerte no es alguien tocando. mic: RMS de 0 a 1; notas en ms. */
  R.accion = function (mic, notas, ms) {
    mic = Number(mic) || 0; var nps = (Number(notas) || 0) * 1000 / Math.max(250, Number(ms) || 1000);
    return Math.max(0, Math.min(1, mic + Math.min(0.3, nps * 0.05)));
  };
  /* Cuándo corta: con la música andando, justo al cruzar cada bloque de 2 compases del reloj de Jam Studio (beat y bpb);
     parada, por tiempo desde el último corte. o = { corriendo, beat, bpb, marca, ahora, desde, bpm } → { corta, marca } */
  R.cortar = function (o) {
    o = o || {};
    var bpb = Number(o.bpb) >= 2 ? Number(o.bpb) : 4;
    if (o.corriendo && isFinite(Number(o.beat)) && Number(o.beat) >= 0) {
      var b = Math.floor(Number(o.beat) / (bpb * R.CORTE_COMPASES));
      return { corta: typeof o.marca === 'number' && b !== o.marca, marca: b };
    }
    return { corta: (Number(o.ahora) || 0) - (Number(o.desde) || 0) >= R.corteMs(o.bpm, R.CORTE_COMPASES, bpb), marca: null };
  };
  /* o = { camaras: [{ id, nombre, nivel, video }], actual: id | 'todos', fija: id | '' }
     → { pantalla: id | 'todos', motivo, nombre }. Solo sale en pantalla una cámara prendida (video: true). La frase la arma
     R.textoDirector según quién la lee. */
  R.director = function (o) {
    o = o || {};
    var cams = (Array.isArray(o.camaras) ? o.camaras : []).filter(function (c) { return c && c.id && c.video; });
    var de = function (id) { return cams.filter(function (c) { return c.id === id; })[0] || null; };
    var r = function (c, motivo) { return { pantalla: c ? c.id : 'todos', motivo: motivo, nombre: c ? String(c.nombre || '').split(' ')[0] : '' }; };
    var fija = o.fija ? de(o.fija) : null;
    if (fija) return r(fija, 'fija');
    if (!cams.length) return r(null, 'sincam');
    if (cams.length === 1) return r(cams[0], 'unica');
    var tocan = cams.filter(function (c) { return Number(c.nivel) >= R.UMBRAL; }).sort(function (a, b) { return b.nivel - a.nivel; });
    if (!tocan.length) return r(null, 'silencio');
    var mejor = tocan[0], act = o.actual && o.actual !== 'todos' ? de(o.actual) : null;
    if (tocan.length > 1 && tocan[1].nivel >= mejor.nivel * R.PAREJO) return r(null, 'juntos');
    if (act && Number(act.nivel) >= R.UMBRAL && (act === mejor || mejor.nivel < act.nivel * R.VENTAJA)) return r(act, 'sigue');
    return r(mejor, 'mas');
  };
  R.MOTIVOS = ['fija', 'sincam', 'unica', 'silencio', 'juntos', 'sigue', 'mas'];
  /* La línea del Escenario, según quién la lee. d = { motivo, nombre }; v = { yo: la cámara en pantalla es la de quien lee,
     anfitrion: lee quien abrió (él fija), quien: el nombre de quien abrió, fijable: hay 2 o más cámaras para elegir } */
  R.textoDirector = function (d, v) {
    d = d || {}; v = v || {};
    var n = String(d.nombre || '').slice(0, 30) || 'Alguien', yo = !!v.yo, t = '';
    switch (d.motivo) {
      case 'fija': t = v.anfitrion ? (yo ? 'Fijaste tu cámara' : 'Fijaste a ' + n) : (String(v.quien || '').split(' ')[0] || 'Quien abrió') + ' fijó a ' + (yo ? 'tu cámara' : n); break;
      case 'sincam': t = 'Nadie tiene la cámara prendida'; break;
      case 'unica': t = yo ? 'Solo tú tienes cámara' : 'Solo ' + n + ' tiene cámara'; break;
      case 'silencio': t = 'Silencio: se ven todos'; break;
      case 'juntos': t = 'Tocan juntos: se ven todos'; break;
      case 'sigue': t = yo ? 'Sigues tocando' : n + ' sigue tocando'; break;
      case 'mas': t = yo ? 'Tú tocas más' : n + ' toca más'; break;
      default: return '';
    }
    if (v.anfitrion && v.fijable) t += d.motivo === 'fija' ? ' · toca otra vez para soltar' : ' · toca una cámara para fijarla';
    return 'Director · ' + t;
  };

  R.esperaCreciente = function (n) { return Math.min(20000, 1000 * Math.pow(2, Math.min(n, 5))) + Math.random() * 400; };
  R.inicial = function (n) { n = String(n || '').trim(); return n ? n.charAt(0).toUpperCase() : '·'; };

  if (typeof module === 'object' && module.exports) module.exports = R;
  if (raiz) raiz.JamVivoReglas = R;
})(typeof window !== 'undefined' ? window : null);
