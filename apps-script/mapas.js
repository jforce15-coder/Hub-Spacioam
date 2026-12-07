/* Spacio AM · Mapas en Alma (Juan, 6-dic-2026: «pongámoslo en Alma junto a Pruebas»).
   La librería de mapas (alma/mapas.html): cómo funciona cada sistema, a dónde va la información y qué hace con ella.
   Los mapas publicados viven en el repo (alma/mapas.json); lo que es de Juan vive aquí, privado:
   · el BORRADOR de cada mapa (sus ajustes por voz, texto o nota en una zona, y el mapa propuesto) es un JSON en el Drive de
     alma@ (carpeta «Mapas de Alma», borrador-<id>.json): sobrevive a cerrar la app y se ve igual en el iPhone y en el iPad;
   · mapasAjustar: Alma rehace el mapa con el pedido que arma la página (el mismo esquema que en Claude), con el redactor;
   · mapasImplementar: el botón Implementar manda los ajustes a Claudio como un pedido nuevo (claudeMandarYa_, chat.js).
   Solo el administrador principal, como las pruebas (paraClaudePrincipalSes_). */

var MAPAS_CARPETA_NOMBRE_ = 'Mapas de Alma';
var MAPAS_CARPETA_PROP_ = 'MAPAS_CARPETA';
var MAPAS_MAX_ = 400000;        // un borrador pesa ~15 KB; con esto alcanza para 9 carriles y 70 pasos con su historia
var MAPAS_PEDIDO_MAX_ = 160000; // el pedido para rehacer el mapa lleva el mapa entero

function mapasCarpeta_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty(MAPAS_CARPETA_PROP_);
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var c = DriveApp.createFolder(MAPAS_CARPETA_NOMBRE_); p.setProperty(MAPAS_CARPETA_PROP_, c.getId()); return c;
}
function mapasId_(x) { var s = String(x || '').trim(); return /^[a-z0-9][a-z0-9-]{0,70}$/.test(s) ? s : ''; }

function mapasApi_(ses, que, b) {
  var adm = paraClaudePrincipalSes_(ses); if (!adm) return { ok: false, code: 'not_granted', error: 'Solo el administrador principal.' };
  b = b || {};
  if (que === 'borradores') return mapasBorradores_();
  if (que === 'guardar') return mapasGuardar_(b);
  if (que === 'ajustar') return mapasAjustar_(b);
  if (que === 'implementar') return mapasImplementar_(adm, b);
  return { ok: false, error: 'accion' };
}

/* Todos los borradores: { id: borrador }. La página los compara con los suyos por «cuando» (el más nuevo gana). */
function mapasBorradores_() {
  var out = {}, it = mapasCarpeta_().getFiles();
  while (it.hasNext()) {
    var f = it.next(), m = /^borrador-([a-z0-9-]+)\.json$/.exec(f.getName()); if (!m || f.isTrashed()) continue;
    try { out[m[1]] = JSON.parse(f.getBlob().getDataAsString()); } catch (e) { console.error('mapasBorradores_ ' + m[1] + ': ' + e); }
  }
  try { mapasSembrar_(out); } catch (e) { console.error('mapasSembrar_: ' + e); }   // una propuesta nueva del repo, como borrador
  return { ok: true, borradores: out };
}

/* PROPUESTAS (Juan, 7-dic-2026: «que el borrador de mejoras de Alma aparezca en Alma»). Un mapa de alma/mapas.json puede
   traer «propuesta» ({ id, titulo, baseVersion, cuando, ajustes, mapa }): cambios que Claude preparó y que Juan revisa como
   cualquier borrador (los ve en Pendientes › Mapas › Con borrador, los ajusta, los implementa o los descarta).
   Se siembra UNA vez por propuesta (MAPAS_SEMBRADO_<mapa> = su id): si Juan la descarta, no vuelve. Si Juan ya tiene un
   borrador de ese mapa, se espera a que lo termine. mapas.json se lee de la página publicada (caché 1 h; 5 min si falló). */
function mapasPropuestas_() {
  var c = CacheService.getScriptCache(), k = 'mapas_propuestas', v = c.get(k);
  if (v) { try { return JSON.parse(v); } catch (e) {} }
  var out = {}, bien = false;
  try {
    var r = uf_(CFG.HUB_URL + '/alma/mapas.json', { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) {
      (JSON.parse(r.getContentText()).mapas || []).forEach(function (m) {
        var p = m && m.propuesta, id = mapasId_(m && m.id);
        if (id && p && p.id && p.mapa && typeof p.mapa === 'object') out[id] = p;
      });
      bien = true;
    }
  } catch (e) { console.error('mapasPropuestas_: ' + e); }
  try { c.put(k, JSON.stringify(out), bien ? 3600 : 300); } catch (e) {}
  return out;
}
function mapasSembrar_(out) {
  var P = PropertiesService.getScriptProperties(), props = mapasPropuestas_();
  Object.keys(props).forEach(function (id) {
    var p = props[id], clave = 'MAPAS_SEMBRADO_' + id, marca = String(p.id);
    if (out[id] || P.getProperty(clave) === marca) return;
    var b = { mapa: p.mapa, ajustes: Array.isArray(p.ajustes) ? p.ajustes : [], estado: 'borrador', baseVersion: String(p.baseVersion || ''),
      cuando: String(p.cuando || new Date().toISOString()), propuesta: marca };
    if (mapasGuardar_({ id: id, borrador: b }).ok) { P.setProperty(clave, marca); out[id] = b; }
  });
}
function mapasArchivo_(id) { var it = mapasCarpeta_().getFilesByName('borrador-' + id + '.json'); return it.hasNext() ? it.next() : null; }

/* { id, borrador } guarda; { id, borrador: null } lo borra (Descartar, o ya implementado). */
function mapasGuardar_(b) {
  var id = mapasId_(b.id); if (!id) return { ok: false, error: 'Falta el mapa.' };
  var f = mapasArchivo_(id);
  if (b.borrador == null) { if (f) f.setTrashed(true); return { ok: true }; }
  if (typeof b.borrador !== 'object' || !b.borrador.mapa) return { ok: false, error: 'Ese borrador no trae su mapa.' };
  var txt = JSON.stringify(b.borrador);
  if (txt.length > MAPAS_MAX_) return { ok: false, code: 'quota_exceeded', error: 'El borrador es demasiado grande.' };
  if (f) f.setContent(txt); else mapasCarpeta_().createFile('borrador-' + id + '.json', txt, 'application/json');
  return { ok: true };
}

/* { pedido } → { texto }: el pedido ya trae el esquema, el mapa actual y lo que dijo Juan (alma/mapas.html, pregunta()).
   La página saca el JSON de la respuesta y lo limpia (sana) antes de mostrarlo. */
function mapasAjustar_(b) {
  var pedido = String(b.pedido || '').trim();
  if (!pedido) return { ok: false, error: 'Falta qué cambiar.' };
  if (pedido.length > MAPAS_PEDIDO_MAX_) return { ok: false, error: 'El mapa es demasiado grande para rehacerlo de una vez.' };
  var system = 'Editas mapas de procesos de Spacio AM y respondes solo con el objeto JSON que se te pide, sin texto antes ni después y sin bloques de código.';
  var t = claude_(CFG.MODELO_REDACTOR, 16000, system, pedido, 0.2);
  if (!t) return { ok: false, code: 'rate_limited', error: 'Alma no pudo rehacer el mapa ahora.' };
  return { ok: true, texto: t };
}

/* Implementar: { id, texto } → un pedido nuevo para Claudio con los ajustes en orden y lo que cambió en el mapa. */
function mapasImplementar_(adm, b) {
  var texto = String(b.texto || '').trim(); if (!texto) return { ok: false, error: 'No hay ajustes que mandar.' };
  var r = claudeMandarYa_(adm, texto.slice(0, 6000), { micro: 'nuevo', nuevoJuan: true });
  if (r && r.claude && !r.claude.ok) return { ok: false, error: 'El pedido no salió: ' + String(r.texto || '').slice(0, 200) };
  return { ok: true, texto: (r && r.texto) || 'Quedó pedido.' };
}
