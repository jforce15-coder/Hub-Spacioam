/* ═══ EL TABLERO OFICIAL DE LA APP DE ALMA (docs/specs/tablero-oficial.md, T1, T2 y datos de verdad) ═══════════════════
   El Tablero (js/alma-tablero.js) pinta Pendientes, Notificaciones, las áreas y la agenda con lo que ya trae «inicio».
   La acción de sesión «tablero» trae, en UNA llamada, lo que «inicio» no trae. Todo sale de las funciones que ya usa el
   Kindle (kindlewidgets.js), nunca de una copia, y viaja limpio (números y textos cortos, sin nombres de huéspedes):
   · clima: el del lugar de Juan, como el Inicio C del Kindle (kpClima_(kpZonaJuan_()), Open-Meteo sin llave, 30 min en
     caché). Si no se pudo leer, no viaja (el Tablero dice «Sin clima por ahora»).
   · spacio (Hoy en Spacio, todos los administradores): cuántas llegadas, salidas y limpiezas hay hoy en Guatemala y las
     próximas por hora (kmSpacio_, 10 min en caché): hora, apartamento, tipo y el nombre de pila del técnico. Nunca quién llega.
   · casa (solo el administrador principal): los dispositivos de Casa con el estado que recuerda el Hub (kmCasa_; no le
     pregunta a Google) y, si la última prueba de la llave de la casa falló, qué hacer (casaVida_, CASA_VIDA).
   · musica (Sonando, solo el principal): lo que suena en Spotify (kmMusica_, 8 s en caché): título, artista, dónde, si
     suena y la portada (solo de i.scdn.co); si Spotify no está listo, qué falta (su aviso). La usan la
     tarjeta Sonando y la pantalla Música del Tablero. Los botones del Tablero usan la acción «musica_control».
   La pantalla Lectura usa otra acción, «tablero_lectura» (más abajo): la Lectura de la semana del Kindle.
   Solo administradores (Control de usuarios). Con { v } (la huella que ya tiene el Tablero) y nada cambió, vuelve
   { ok, igual: true, v }, como «inicio» (pcHuella_, pendcache.js). Lo que cambia solo (el avance de la canción, hace
   cuántos minutos) no viaja, así la huella no cambia por nada. Una parte que falla vuelve null: las otras siguen. */
function tableroAlmaApi_(ses, body) {
  body = body || {};
  var adm = ses && ses.email ? adminPorEmail_(ses.email) : null;
  if (!ses || !(esAdminOp_(adm) || areasAdmin_(ses))) return { ok: false, error: 'El Tablero es solo de los administradores.' };
  var ppal = false; try { ppal = !!llavesAdmin_(ses); } catch (e) {}
  var res = { ok: true, principal: ppal, clima: tableroAlmaClima_(), spacio: tableroAlmaSpacio_(), casa: ppal ? tableroAlmaCasa_() : null, musica: ppal ? tableroAlmaMusica_() : null };
  res.v = pcHuella_(res);
  return body.v && String(body.v) === res.v ? { ok: true, igual: true, v: res.v } : res;
}
function tableroAlmaTxt_(x, n) { return String(x == null ? '' : x).replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 40); }
function tableroAlmaNum_(x) { return x !== null && x !== '' && x !== undefined && isFinite(x) ? Math.round(Number(x)) : null; }
/* El clima limpio: ciudad, grados, cielo e icono (sol · solnube · nube · lluvia), si es de día, máxima, mínima y el
   amanecer y el anochecer en minutos del día. Para el Pronóstico de la Tarjeta de la hora del inicio (Juan, 11-dic-2026:
   «cuando se seleccione alguno, nos muestre información sobre el clima»), también la lluvia (probabilidad de hoy, 0 a 100)
   y las próximas horas ([[hora 0–23, grados] × 3], cada 3 horas): solo números. null si no llegó. */
function tableroAlmaClima_() {
  var c = null;
  try { c = kpClima_(kpZonaJuan_()); } catch (e) { console.error('tablero clima: ' + e); return null; }
  if (!c || c.error || !isFinite(c.temp)) return null;
  var num = tableroAlmaNum_, txt = tableroAlmaTxt_;
  return { ciudad: txt(c.ciudad), temp: num(c.temp), cielo: txt(c.cielo), icono: /^(sol|solnube|nube|lluvia)$/.test(c.icono) ? c.icono : 'nube',
    dia: c.dia === 0 ? 0 : 1, max: num(c.max), min: num(c.min), amanece: num(c.amanece), anochece: num(c.anochece),
    lluvia: num(c.lluvia) === null ? null : Math.max(0, Math.min(100, num(c.lluvia))),
    horas: (Array.isArray(c.horas) ? c.horas : []).filter(function (x) { return Array.isArray(x) && num(x[0]) !== null && num(x[0]) >= 0 && num(x[0]) < 24 && num(x[1]) !== null; })
      .slice(0, 3).map(function (x) { return [num(x[0]), num(x[1])]; }) };
}
/* Hoy en Spacio: { llegadas, salidas, limpiezas (números o null si esa parte no se pudo leer), filas: [{ hora «HH:MM»,
   apto, tipo llegada|salida|limpieza|mantenimiento, tecnico (nombre de pila) }] hasta 12 }. null si no se leyó nada. */
function tableroAlmaSpacio_() {
  var s = null;
  try { s = kmSpacio_(); } catch (e) { console.error('tablero spacio: ' + e); return null; }
  if (!s || (s.llegadas == null && s.limpiezas == null)) return null;
  var tipos = /^(llegada|salida|limpieza|mantenimiento)$/;
  return { llegadas: tableroAlmaNum_(s.llegadas), salidas: tableroAlmaNum_(s.salidas), limpiezas: tableroAlmaNum_(s.limpiezas),
    filas: (s.filas || []).filter(function (f) { return f && tipos.test(f.tipo); }).slice(0, 12).map(function (f) {
      return { hora: /^\d\d:\d\d$/.test(String(f.hora || '')) ? f.hora : '', apto: tableroAlmaTxt_(f.apto, 18), tipo: f.tipo, tecnico: tableroAlmaTxt_(f.tecnico, 14) };
    }) };
}
/* Casa: { listo (el puente tiene dirección y llave), total, prendidos, sabidos, lista: [{ etiqueta, sala, tipo, on
   (true|false|null) }] sin la música, aviso (qué hacer si la última prueba de la llave falló, o '') }. null si no hay lista. */
function tableroAlmaCasa_() {
  var c = null;
  try { c = kmCasa_({}); } catch (e) { console.error('tablero casa: ' + e); return null; }
  var l = ((c && c.lista) || []).filter(function (x) { return x && x.tipo !== 'musica'; });
  var aviso = '';
  try { var v = JSON.parse(PropertiesService.getScriptProperties().getProperty('CASA_VIDA') || 'null'); if (v && v.t && v.ok === false) aviso = tableroAlmaTxt_(v.error, 120); } catch (e) {}
  return { listo: !!(c && c.listo), total: l.length, prendidos: l.filter(function (x) { return x.on === true && !x.err; }).length,
    sabidos: l.filter(function (x) { return x.on !== null; }).length, aviso: aviso,
    lista: l.slice(0, 8).map(function (x) { return { etiqueta: tableroAlmaTxt_(x.etiqueta, 30), sala: tableroAlmaTxt_(x.sala, 22), tipo: tableroAlmaTxt_(x.tipo, 10), on: x.on === true ? true : x.on === false ? false : null }; }) };
}
/* Sonando: { conectado, hay, suena, titulo, artista, donde, ultimo, portada, recientes: [{ titulo, artista }] (lo último que
   sonó, kmMusicaRecuerda_), sugeridas: [{ titulo, artista }] (la lista cerrada MUSICA_SUGERIDAS_ de kindlemusica.js: la
   pantalla Música muestra una cuando nada suena y «Ponerla» manda solo su número) } o, si Spotify no está listo,
   { error: true, motivo, aviso }. Sin el avance (cambia a cada segundo). */
function tableroAlmaMusica_() {
  var m = null;
  try { m = kmMusica_(); } catch (e) { console.error('tablero musica: ' + e); return null; }
  if (!m) return null;
  if (m.error) return { error: true, conectado: !!m.conectado, motivo: tableroAlmaTxt_(m.motivo, 20), aviso: tableroAlmaTxt_(m.aviso, 200) };
  return { conectado: true, hay: !!m.hay, suena: !!m.suena, titulo: tableroAlmaTxt_(m.titulo, 60), artista: tableroAlmaTxt_(m.artista, 50),
    donde: tableroAlmaTxt_(m.donde, 30), ultimo: tableroAlmaTxt_(m.ultimo, 30),
    portada: /^https:\/\/i\.scdn\.co\/image\/[a-f0-9]{16,64}$/.test(String(m.portada || '')) ? String(m.portada) : '',
    recientes: (typeof kmMusicaRecientes_ === 'function' ? kmMusicaRecientes_() : []).slice(0, 4).map(function (x) { return { titulo: tableroAlmaTxt_(x && x.titulo, 60), artista: tableroAlmaTxt_(x && x.artista, 50) }; }).filter(function (x) { return x.titulo; }),
    sugeridas: (typeof MUSICA_SUGERIDAS_ !== 'undefined' ? MUSICA_SUGERIDAS_ : []).map(function (x) { return { titulo: tableroAlmaTxt_(x.titulo, 60), artista: tableroAlmaTxt_(x.artista, 50) }; }) };
}

/* ── La pantalla Lectura del Tablero (Juan, 12-dic-2026: «sí», hazle a Lectura su pantalla con la lectura de la semana) ──
   La acción de sesión «tablero_lectura»: la MISMA Lectura de la semana que llega al Kindle (lecturaDoc_ de lectura.js, la
   vista del principal con lecturaVista_ y kmLecturaEdicion_/kmLecturaPieza_ como la revista del Kindle), nunca otra fuente.
   Solo el administrador principal (la Lectura es la suya). Va aparte de «tablero» porque pesa más y cambia una vez por
   semana: el Tablero la pide al entrar a Lectura y la guarda por versión.
   · { v } = la versión que ya tiene el Tablero: si es la misma, { ok, igual: true, version }.
   · Sin { t, p }: { ok, version, n, rango, rangoLargo, piezas, temas: [{ nombre, piezas: [{ t, p, titulo, bajada, resumen,
     fuente, fecha, completo, foto? }] }] }. La foto solo si es https y pasó lecturaFotoOk_ al armar.
   · Con { t, p } (Leer completo): { ok, version, texto } con el artículo entero (kmLecturaParrafos_: sin direcciones ni
     correos), '' si no se guardó. Sin Lectura guardada: { ok, vacia: true }. */
function tableroAlmaLecturaApi_(ses, body) {
  body = body || {};
  var adm = ses && ses.email ? adminPorEmail_(ses.email) : null;
  if (!ses || !(esAdminOp_(adm) || areasAdmin_(ses))) return { ok: false, error: 'El Tablero es solo de los administradores.' };
  var ppal = false; try { ppal = !!llavesAdmin_(ses); } catch (e) {}
  if (!ppal) return { ok: true, principal: false };
  var d = null; try { d = lecturaVista_(lecturaDoc_(), LECTURA_PRINCIPAL_); } catch (e) { console.error('tablero lectura: ' + e); return { ok: false, error: 'No pude leer la Lectura de la semana.' }; }
  if (!d || !Array.isArray(d.temas) || !d.temas.length || !/^\d{14}$/.test(String(d.version))) return { ok: true, principal: true, vacia: true };
  var version = String(d.version);
  if (body.t !== undefined && body.p !== undefined) {
    var t = Math.floor(Number(body.t)), p = Math.floor(Number(body.p)), q = d.temas[t] && (d.temas[t].piezas || [])[p];
    if (!q || t < 0 || p < 0) return { ok: false, error: 'Esa pieza no está en la Lectura de esta semana.' };
    if (body.v && String(body.v) !== version) return { ok: false, cambio: true, error: 'La Lectura cambió: vuelve a abrirla.' };
    var tx = ''; try { tx = Number(q.completo) > 0 ? kmLecturaParrafos_(lecturaTextoDe_(d, t, p)) : ''; } catch (e) { tx = ''; }
    return { ok: true, version: version, texto: tx };
  }
  if (body.v && String(body.v) === version) return { ok: true, principal: true, igual: true, version: version };
  var idx = []; try { idx = lecturaIndice_() || []; } catch (e) { idx = []; }
  var ed = kmLecturaEdicion_(d, idx, 'es');
  return { ok: true, principal: true, version: version, n: ed.n, rango: ed.rango, rangoLargo: tableroAlmaTxt_(ed.rangoLargo, 60), piezas: ed.piezas,
    temas: ed.temas.map(function (tm) { return { nombre: tm.nombre, piezas: tm.piezas.map(function (q, j) {
      var o = kmLecturaPieza_(q, tm.i, j, 'es'); delete o.fw; delete o.fh;
      if (q.fw && q.fh && lecturaFotoOk_(q.foto) && /^https:\/\//i.test(String(q.foto))) o.foto = String(q.foto);
      return o;
    }) }; }).filter(function (tm) { return tm.piezas.length; }) };
}

/* La herramienta «suena» de Alma en el chat (agente.js): lo mismo que Sonando del Tablero (kmMusica_), dicho en
   palabras. Solo el administrador principal (la cuenta de Spotify es la suya). Solo lee: nunca toca Spotify. */
function musicaSonandoHerr_(adm) {
  if (!esAdminPrincipal_(adm)) return { error: 'La música está conectada a la cuenta de Spotify del administrador principal; solo él la ve.' };
  var m = tableroAlmaMusica_();
  if (!m) return { error: 'Spotify no contestó esta vez. Prueba en un momento.' };
  if (m.error) return { conectado: !!m.conectado, error: m.aviso || 'Spotify no está listo.' };
  if (!m.hay) return { sonando: 'Nada', ultimo_dispositivo: m.ultimo || '' };
  return { sonando: m.titulo + (m.artista ? ' · ' + m.artista : ''), en_pausa: !m.suena, donde: m.donde || '' };
}
