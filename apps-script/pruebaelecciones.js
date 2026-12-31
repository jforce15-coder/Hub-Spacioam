/* ═══ LA LISTA DE LO QUE JUAN ELIGIÓ EN PRUEBAS, para la sesión de Claude (Juan, 31-dic-2026) ═══════════════════════════
   Sale de los ajustes del registro y de las notas de los prototipos solos; no guarda nada. La escribe en el Drive privado
   eleccionesSalir_ (eleccionessesion.js), que vive en el Hub con los activadores (Decisión 258).
   Decisión 213 (docs/decisiones/213-un-solo-hilo-con-claudio.md) */
var ELEC_ULTIMAS_ = 40, ELEC_DIAS_ = 7, ELEC_TOPE_ = 120;   // las últimas 40, o todas las de 7 días si son más, hasta 120

/* Lo que Juan eligió, escribió, dijo, deshizo o descartó, lo más nuevo primero. */
function eleccionesLista_(adm, ahora) {
  var email = String(adm.email || '').toLowerCase(), l = [], vistas = {};
  microFilasTodas_().forEach(function (m) {
    if (!phLoVe_(m, email)) return;
    var suyos = (m.ajustes || []).filter(function (a) { return a && a.de === 'juan' && (a.tipo === 'nota' || a.tipo === 'eleccion'); }); if (!suyos.length) return;
    suyos.forEach(function (a) { vistas[a.ts + a.tipo] = 1; });
    eleccionesDePrueba_(l, suyos, { id: 'pr:' + m.id, prueba: m.nombre, grupos: pruebaGrupos_(m), desde: phDesde_(m) });
  });
  /* Los prototipos solos: lo que ya está en su proyecto (pvAlProyecto_, con la misma hora) no se repite. */
  var props = PropertiesService.getScriptProperties().getProperties(), pvs = {}, ids = Object.keys(props).filter(function (x) { return x.indexOf(PV_NOTAS_) === 0; });
  if (ids.length) phPvLista_().forEach(function (f) { pvs[f.id] = f; });
  ids.forEach(function (x) {
    var fid = x.slice(PV_NOTAS_.length), f = pvs[fid] || {}, n = []; try { n = JSON.parse(props[x]) || []; } catch (e) { console.error('eleccionesLista_: no pude leer las notas de ' + fid); }
    n = n.filter(function (a) { return a && !vistas[a.ts + (a.tipo || 'nota')]; });
    eleccionesDePrueba_(l, n, { id: 'pv:' + fid, prueba: f.n || 'Prototipo', grupos: [], desde: Number(f.ts) || 0, tope: 600, solo: true });   // 600: lo que cabe de cada nota ahí (pvNotaGuardar_)
  });
  l.sort(function (a, b) { return b.ts - a.ts; });
  return l.filter(function (e, i) { return i < ELEC_ULTIMAS_ || e.ts >= ahora - ELEC_DIAS_ * 86400000; }).slice(0, ELEC_TOPE_)
    .map(function (e) { e.o.cuando = Utilities.formatDate(new Date(e.ts), CFG.TZ, "yyyy-MM-dd'T'HH:mm:ssXXX"); return e.o; });
}
/* Los ajustes de una prueba, en el orden en que llegaron. «vale»: la elección que sigue en pie (no la cambió, no la deshizo y
   la prueba no cambió después). */
function eleccionesDePrueba_(l, ajustes, p) {
  var ultima = {}; ajustes.forEach(function (a) { if (a.tipo === 'eleccion') ultima[a.grupo] = a; });
  ajustes.forEach(function (a) {
    var el = a.tipo === 'eleccion', otra = el && a.opcion === PRUEBA_OTRA_, mime = String((a.adjunto && a.adjunto.mime) || ''), ts = Number(a.ts) || 0;
    var texto = String((otra ? a.version : a.texto) || ''); if (mime && (texto === 'Nota de voz' || texto === 'Foto')) texto = '';
    var o = { cuando: '', id: p.id, prueba: secretosTexto_(String(p.prueba || '')), tipo: !el ? (a.descarta ? 'descarte' : 'nota') : otra ? 'su versión' : a.opcion ? 'elección' : 'deshizo' };
    if (el) {
      var g = p.grupos.filter(function (x) { return x.grupo === a.grupo; })[0];
      o.pregunta = secretosTexto_(String((g && g.titulo) || a.grupo || '')); o.opcion = otra ? 'Tu versión' : String(a.opcion || ''); o.vale = !!a.opcion && ultima[a.grupo] === a && ts >= p.desde;
    }
    o.texto = secretosTexto_(texto); o.audio = !!mime && !/^image\//.test(mime); o.foto = /^image\//.test(mime);
    if (regPersonal_(texto)) o.personal = true;   // el texto va entero; la marca dice que no se copia a ningún lado público
    if (p.tope && texto.length >= p.tope) o.cortado = true;
    if (p.solo) o.banco = { v: p.desde, despues: ts < p.desde };   // qué versión del prototipo hay que copiar; lo termina eleccionesBancos_ (eleccionessesion.js)
    l.push({ ts: ts, o: o });
  });
}
/* La página de un prototipo solo, para dejarle su copia a la sesión: solo lee, y solo de la carpeta de pruebas visuales (pvArchivo_).
   nombres: lo que dice el botón de cada letra («C · Tinta» → C: Tinta); si una letra sale con dos nombres distintos, ninguno. */
function eleccionesBanco_(fid, max) {
  var f = pvArchivo_(fid); if (!f || f.isTrashed()) return { ok: false, error: '' };
  if (f.getSize() > max) return { ok: false, error: 'pesa' };
  var html = f.getBlob().getDataAsString('UTF-8'), n = {}, re = /<button\b[^>]*>([\s\S]{0,600}?)<\/button>/gi, m;
  while ((m = re.exec(html))) {
    var x = /^([A-F])\s*[·.:)–—-]\s+(.+)$/.exec(m[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()); if (!x) continue;
    var t = secretosTexto_(x[2]).slice(0, 80); n[x[1]] = x[1] in n && n[x[1]] !== t ? '' : t;
  }
  return { ok: true, html: html, nombres: n };
}
