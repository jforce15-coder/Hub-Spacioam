/* Spacio AM · La prueba visual (Juan, 3-dic-2026: «me gusta mucho el artifact que creaste para hacer la prueba… que en
   Alma, en la sección de pruebas, tuviera automáticamente este tipo de artifacts… para cualquier cambio visual»).
   · Prueba visual: una página interactiva (un HTML solo, como los prototipos A · B · C) que se toca con el dedo dentro de
     la prueba guiada: «Ver y probar» en el paso que la lleva (campo «visual» del guion, pruebaguiada.js).
   · Vive PRIVADA en el Drive de alma@ (carpeta «Pruebas visuales de Alma»), nunca en el repo público: puede traer textos
     de ejemplo del negocio.
   · La sube una sesión de Claude Code con el robot prueba_visual_subir { nombre, html } → { id }; ese id va en el guion
     como su banco de prueba («banco», #1213: toda prueba se hace ahí mismo; parte de docs/plantillas/banco-prueba.html) o
     en un paso («visual») al hacer proyecto_upsert con estado «por probar».
   · La lee solo el administrador principal (acción pruebaVisual, la misma regla que la prueba guiada) y solo si el archivo
     está en esa carpeta: con un id cualquiera no se lee otro archivo de Drive.
   · La pantalla la muestra en un iframe con sandbox SIN allow-same-origin (js/sa-prueba.js): la página corre sus scripts
     pero no ve la sesión ni las llaves de la app. */

var PV_CARPETA_NOMBRE_ = 'Pruebas visuales de Alma';
var PV_CARPETA_PROP_ = 'PV_CARPETA';
var PV_MAX_ = 1500000;   // 1,5 MB por página (las imágenes van dentro; si pesa más, que se achiquen)

function pvId_(x) { var s = String(x || '').trim(); return /^[A-Za-z0-9_-]{10,80}$/.test(s) ? s : ''; }
function pvCarpeta_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty(PV_CARPETA_PROP_);
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var c = DriveApp.createFolder(PV_CARPETA_NOMBRE_); p.setProperty(PV_CARPETA_PROP_, c.getId()); return c;
}
/* ¿El archivo está en la carpeta de pruebas visuales? (la única puerta: el id solo no alcanza). */
function pvEnCarpeta_(f) {
  var cid = PropertiesService.getScriptProperties().getProperty(PV_CARPETA_PROP_); if (!cid) return false;
  var it = f.getParents(); while (it.hasNext()) { if (it.next().getId() === cid) return true; }
  return false;
}
function pvNombre_(t) {
  return String(t || 'prueba').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'prueba';
}

/* ── Un prototipo por tema (Juan, 7-dic-2026: «a veces hacemos ajustes y me generas un nuevo prototipo. Cuando eso pasa,
   debemos de actualizar el prototipo original para que no estemos teniendo 2, 3 o 4 versiones de un mismo tema… tal vez
   vamos a tomar decisiones en pruebas antiguas de cosas que ya se corrigieron»). Pirámide, escalón 1: el robot no apila.
   · reemplaza:<id> → ese MISMO archivo cambia de contenido: mismo id, mismo enlace y sus notas; sube arriba en Pruebas y
     vuelve a verse nuevo. proyecto:<id del registro> hace lo mismo con el banco que ya tiene ese proyecto.
   · Sin eso: si ya hay uno del mismo tema (el nombre sin versiones ni letras de opciones: «Roca v9» = «Roca v8 · A B C»),
     se actualiza ese. Si hay uno parecido (2 o más palabras del tema y la mitad o más en común), se niega y dice cuáles:
     reemplaza:<id>, o nueva:true si de verdad es otro tema.
   · Cuando un proyecto del registro cambia de banco, el viejo se archiva solo (regUpsert_ → pruebasArchivar_). ── */
var PV_VACIAS_ = { v: 1, version: 1, a: 1, b: 1, c: 1, d: 1, e: 1, banco: 1, liviano: 1, liviana: 1, ajustada: 1, ajustado: 1, nueva: 1, nuevo: 1, final: 1,
  prototipo: 1, prototipos: 1, prueba: 1, y: 1, de: 1, del: 1, la: 1, el: 1, lo: 1, los: 1, las: 1, en: 1, con: 1, para: 1, que: 1, un: 1, una: 1, o: 1, al: 1, por: 1, sin: 1,
  se: 1, su: 1, sus: 1, es: 1, como: 1, cual: 1, vs: 1 };
function pvTema_(t) {
  return pvNombre_(t).split('-').filter(function (w, i, l) { return w && !PV_VACIAS_[w] && !/^v?\d+$/.test(w) && l.indexOf(w) === i; }).sort();
}
function pvMismoTema_(a, b) { return a.length > 0 && a.join(' ') === b.join(' '); }
function pvParecido_(a, b) {
  var com = a.filter(function (w) { return b.indexOf(w) >= 0; }).length;
  return com >= 2 && com * 2 >= Math.max(a.length, b.length);
}
/* El archivo si está en la carpeta de pruebas visuales (si no, null) */
function pvArchivo_(id) {
  id = pvId_(id); if (!id) return null;
  try { var f = DriveApp.getFileById(id); return pvEnCarpeta_(f) ? f : null; } catch (e) { return null; }
}
/* El banco que ya tiene un proyecto del registro (guion.banco), o '' */
function pvBancoDe_(proyecto) {
  var id = String(proyecto || '').replace(/^pr:/, ''); if (!id) return '';
  var m = microFilasTodas_().filter(function (x) { return x.id === id; })[0], g = m ? phGuion_(m) : null;
  return (g && pvId_(g.banco)) || '';
}

/* ── La Muestra de una prueba «Ya en la app» (Juan, 7-dic-2026: «Puede ser un video corto o una foto según sea el caso o
   bien no colocar nada si no es necesario»; pruebaguiada.js, pruebaMuestra_). Se sube con el mismo robot:
   prueba_visual_subir { nombre, muestra: 'foto' | 'video', mime, base64 } → { id }, y queda PRIVADA en la misma carpeta (no
   sale en Pruebas como prototipo: la lista solo lee .html). La app la lee con pruebaVisual (pvLeer_ → { muestra }). ── */
var PV_MUESTRA_TIPOS_ = { foto: 1, video: 1 };
var PV_MUESTRA_MIME_ = { 'image/jpeg': 'foto', 'image/png': 'foto', 'image/webp': 'foto', 'image/gif': 'foto', 'video/mp4': 'video', 'video/quicktime': 'video' };
var PV_MUESTRA_MAX_ = { foto: 1500000, video: 6000000 };   // un video CORTO (unos segundos): que no se caiga en el iPhone
function pvMuestraSubir_(b) {
  var tipo = String(b.muestra || '').trim().toLowerCase(), mime = String(b.mime || '').split(';')[0].trim().toLowerCase();
  if (!PV_MUESTRA_TIPOS_[tipo]) return { ok: false, error: 'muestra va «foto» o «video».' };
  if (PV_MUESTRA_MIME_[mime] !== tipo) return { ok: false, error: 'mime no es de ' + (tipo === 'foto' ? 'una foto (image/jpeg, image/png, image/webp o image/gif)' : 'un video (video/mp4 o video/quicktime)') + '.' };
  var data = String(b.base64 || '').replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
  if (!data || !/^[A-Za-z0-9+/]+=*$/.test(data)) return { ok: false, error: 'Falta el archivo en base64.' };
  if (Math.floor(data.length * 3 / 4) > PV_MUESTRA_MAX_[tipo]) return { ok: false, error: tipo === 'foto' ? 'La foto pesa más de 1,5 MB: achícala.' : 'El video pesa más de 6 MB: que sea corto (unos segundos) y achicado.' };
  var ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'video/mp4': 'mp4', 'video/quicktime': 'mov' }[mime];
  var nombre = 'muestra-' + Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd-HHmm') + '-' + pvNombre_(b.nombre) + '.' + ext;
  var f = pvCarpeta_().createFile(Utilities.newBlob(Utilities.base64Decode(data), mime, nombre));
  try { if (b.nombre) f.setDescription(String(b.nombre).replace(/\s+/g, ' ').trim().slice(0, 90)); } catch (e) {}
  return { ok: true, id: f.getId(), nombre: nombre, muestra: tipo, uso: 'Ponla en el guion de una prueba ya en la app: { "en_app": true, "muestra": { "tipo": "' + tipo + '", "id": "' + f.getId() + '" }, "pasos": [ … ] }. Sin muestra no se muestra nada.' };
}

/* Robot: prueba_visual_subir { nombre, html, reemplaza?, proyecto?, nueva? } → { ok, id, nombre, actualizada, como }.
   Con muestra ('foto' | 'video'), mime y base64: sube la Muestra de una prueba ya en la app (pvMuestraSubir_). */
function pvSubirRobot_(b) {
  b = b || {};
  if (b.muestra) return pvMuestraSubir_(b);
  var html = String(b.html || '');
  if (!html.trim()) return { ok: false, error: 'Falta el html de la prueba visual.' };
  /* El título que se ve arriba de la prueba (Juan, 17-dic-2026: 4 palabras o menos, en una línea): «titulo», o el nombre si
     ya cumple. Un «titulo» largo no se guarda; sin él, se ve tituloEnCuatro_ del nombre y la respuesta lo avisa. */
  if (b.titulo != null && String(b.titulo).trim()) { var tt = tituloValidar_(b.titulo); if (!tt.ok) return { ok: false, error: tt.error.replace('El título', 'titulo: el título') }; b.nombre = tt.titulo; }
  if (!/<(html|body|main|div|svg|canvas)\b/i.test(html)) return { ok: false, error: 'Eso no parece una página HTML.' };
  if (html.length > PV_MAX_) return { ok: false, error: 'La página pesa más de 1,5 MB: achica las imágenes.' };
  /* Las fotos y la letra en base64 (el inicio real como imagen) no son llaves: se revisa el resto. */
  if (claudioAccTieneLlave_(html.replace(/data:(?:image\/(?:png|jpe?g|webp)|font\/woff2);base64,[A-Za-z0-9+\/=]+/g, ' '))) return { ok: false, error: 'La página trae algo que parece una llave: quítalo.' };
  /* Una sola pantalla (Juan, 3-dic-2026: «en el tiempo que me tardo en bajar la pantalla ya me perdí la mitad de la
     animación»): lo que se prueba y sus controles se ven a la vez en el teléfono, sin bajar. La página lo promete con
     data-una-pantalla en su contenedor y con la etiqueta viewport; si no, no se guarda. */
  if (!/\sdata-una-pantalla\b/.test(html) || !/<meta[^>]+name=["']viewport["']/i.test(html)) return { ok: false, error: 'La prueba visual tiene que verse en una sola pantalla del teléfono (390 × 664) sin bajar: lo que se prueba arriba y los controles abajo, en pestañas con filas que se deslizan de lado (en la computadora, al lado). Ponle <meta name="viewport" content="width=device-width, initial-scale=1"> y data-una-pantalla en su contenedor, con height: 100dvh y overflow: hidden en el body. La explicación larga va en una ventana aparte («Qué es y cómo probar»).' };
  /* La roca de verdad (Juan, 10-dic-2026: «estamos usando un Alma negro completamente fuera de lo que nosotros tenemos…
     hacer lo más parecido a la realidad posible»): una roca dibujada a mano en el banco (class o id «roca») no se guarda.
     Va la roca oficial quieta, docs/plantillas/roca-quieta.svg (la genera tools/roca-generar.js desde roca.json), o la viva
     de sa-nav (san-st-body). */
  if (pvRocaInventada_(html)) return { ok: false, error: 'La roca de la prueba tiene que ser la real: pega tal cual docs/plantillas/roca-quieta.svg (o roca-quieta-grande.svg si la piedra mide 120 px o más) en lugar de tu dibujo, y dale al <svg data-roca-quieta> el tamaño de la piedra (el halo sale por fuera solo).' };
  /* El mapa, en estilo clay (Juan, 7-dic-2026, con el video de referencia; 12-dic-2026: «cada vez que me das pantallas de
     navegación están en un diseño que no va en línea con lo que habíamos seleccionado»): un banco que dibuja un mapa de
     navegación lleva el estilo clay con los valores de ds/tokens/mapa.json, o no se guarda.
     Decisión 042 (docs/decisiones/042-mapas-estilo-clay.md) */
  var sinClay = pvMapaSinClay_(b.nombre, html);
  if (sinClay) return { ok: false, error: sinClay };
  var destino = null, como = 'nueva';
  if (b.reemplaza) {
    destino = pvArchivo_(b.reemplaza);
    if (!destino) return { ok: false, error: 'No encuentro esa prueba visual para reemplazar: "reemplaza" lleva el id que dio prueba_visual_subir (o el «archivo» de pruebas_lista).' };
    como = 'reemplaza';
  } else if (b.proyecto) {
    destino = pvArchivo_(pvBancoDe_(b.proyecto)); if (destino) como = 'banco del proyecto';
  }
  if (!destino && b.nueva !== true) {
    var tema = pvTema_(b.nombre), igual = null, parecidas = [];
    if (tema.length) phPvLista_(true).forEach(function (x) {
      var t2 = pvTema_(x.n);
      if (pvMismoTema_(tema, t2)) { if (!igual) igual = x; } else if (pvParecido_(tema, t2)) parecidas.push(x);
    });
    if (igual) { destino = pvArchivo_(igual.id); if (destino) como = 'mismo tema: «' + igual.n + '»'; }
    else if (parecidas.length) return { ok: false, parecidas: parecidas.slice(0, 5).map(function (x) { return { id: x.id, nombre: x.n }; }),
      error: 'Ya hay prototipos de un tema parecido: ' + parecidas.slice(0, 5).map(function (x) { return '«' + x.n + '» (' + x.id + ')'; }).join(', ') +
        '. Si es el mismo tema, actualízalo con "reemplaza":"<id>" (mismo enlace; así no quedan versiones viejas en Pruebas). Si de verdad es otro tema, manda "nueva":true.' };
  }
  var nombre = 'pv-' + Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd-HHmm') + '-' + pvNombre_(b.nombre) + '.html', f;
  if (destino) { f = destino; f.setContent(html); try { f.setName(nombre); } catch (e) {} }
  else f = pvCarpeta_().createFile(nombre, html, MimeType.HTML);
  /* Plataforma de pruebas (4-dic-2026, pruebahistorial.js): si trae opciones A · B · C aparece sola en Pruebas (Centro de
     mando), con el nombre que dijo la sesión, y tiene su enlace directo para mandárselo a Juan. */
  try { if (b.nombre) f.setDescription(String(b.nombre).replace(/\s+/g, ' ').trim().slice(0, 90)); } catch (e) {}
  phPvRenovar_(); if (destino) eleccionesMarcar_();   // reemplazado: lo elegido antes ya no vale (eleccionessesion.js)
  var tVe = tituloEnCuatro_(b.nombre), tAviso = b.nombre && tVe !== String(b.nombre).replace(/\s+/g, ' ').trim() ? 'El nombre no cabe como título: se ve «' + tVe + '». ' + TITULO_FORMA_ + ' Cámbialo con prueba_titulo o manda "titulo".' : '';
  var bLetras = pruebaBancoBotonesDe_(html), nLetras = phLetrasN_(bLetras);
  return { ok: true, opciones: nLetras, aviso_opciones: nLetras >= PH_OPCIONES_MIN_ ? undefined : 'Sin botones A · B · C: sola no sale en Pruebas de Juan (Decisión 075: solo las de elegir). Si él tiene que escoger, pon cada opción en un botón «A · …», «B · …» o llévala en guion.opciones.',
    id: f.getId(), nombre: nombre, titulo: tVe, aviso_titulo: tAviso || undefined, actualizada: !!destino, como: como, enlace: pruebaEnlace_('pv:' + f.getId()), uso: 'Antes de subirla mídela con node .github/prueba-liviana.js <archivo.html> <guion.json> (que no se caiga en el iPhone ni en el iPad). Pon este id en el guion como su banco de prueba: { "banco": "' + f.getId() + '", "pasos": [ { "haces": "…", "deberia": "…", "donde": "app" } ] } (o en el «visual» de un solo paso). Cuando lo cambies, súbelo con "reemplaza":"' + f.getId() + '": mismo enlace, sin versiones viejas.' };
}

/* Un prototipo que llega por un issue «para-alma» del dueño, para una sesión sin la llave del robot (Juan, 28-dic-2026: «Debes
   mandármelo siempre allá para poder elegir»). Lee prueba.json y banco.html de ese commit exacto y sigue las mismas reglas del
   robot (pvSubirRobot_ y regUpsert_); solo pasa si queda como prueba de elegir. Sin IA. Lo que vuelve es público.
   Decisión 241 (docs/decisiones/241-prototipos-siempre-en-pruebas.md) */
function pvPreparada_(p) {
  var mal = function (e) { return { ok: false, error: e, texto: 'La prueba no quedó en Pruebas: ' + paraAlmaPublico_(e) + ' Corrígelo y abre otro issue.' }; };
  var leer = function (n) {
    var r = paraAlmaGh_('get', '/repos/' + PARA_ALMA_REPO_ + '/contents/' + p.carpeta + '/' + n + '?ref=' + p.commit), c = r.code === 200 && r.json && r.json.type === 'file' ? String(r.json.content || '').replace(/\s+/g, '') : '';
    return c ? Utilities.newBlob(Utilities.base64Decode(c)).getDataAsString('UTF-8') : '';
  };
  var j = null, html = leer('banco.html'); try { j = JSON.parse(leer('prueba.json')); } catch (e) {}
  if (!html || !j || !j.proyecto || !j.proyecto.guion) return mal('no encontré banco.html (de menos de 1 MB) y prueba.json en ese commit.');
  /* Todo se comprueba antes de escribir: si algo falla, el prototipo que ya estaba queda igual. Solo pasan estos campos. */
  var b = { estado: 'por probar', quien_espera: 'Juan' }; ['id', 'nombre', 'proyecto', 'subproyecto'].forEach(function (k) { if (j.proyecto[k]) b[k] = String(j.proyecto[k]); });
  var gv = pruebaGuion_(Object.assign({}, j.proyecto.guion, { banco: '', en_app: false, titulo: j.titulo })); if (!gv.ok) return mal(gv.error);
  if (!(gv.guion.opciones || []).length) return mal('le falta guion.opciones: a Pruebas de Juan van las de elegir.');
  var hay = pruebaBancoBotonesDe_(html), sin = []; gv.guion.opciones.forEach(function (x) { x.opciones.forEach(function (o) { if (!hay[o.k]) sin.push(o.k); }); });
  if (sin.length) return mal('el banco no tiene un botón para ' + sin.join(', ') + '.');
  var per = regPersonal_([b.nombre, b.subproyecto].join(' ')); if (per) return mal('el proyecto trae ' + per + '.');
  var todas = microFilasTodas_(), m = regBuscar_(todas, b);
  if (b.id && !m) return mal('no existe ese proyecto.');
  if (m && m.origen !== REG_ORIGEN_SESION_) return mal('ese proyecto es de Claudio de la app: su prueba la lleva él.');
  if (j.reemplaza && todas.some(function (x) { return x.guion && x.guion.banco === j.reemplaza && !(m && x.id === m.id); })) return mal('«reemplaza» es el banco de otro proyecto.');
  var v = pvSubirRobot_({ titulo: j.titulo, html: html, reemplaza: j.reemplaza, nueva: j.nueva });
  if (!v.ok) return mal(v.parecidas ? 'ya hay ' + v.parecidas.length + ' de un tema parecido: manda «reemplaza» con su id, o «nueva»: true si es otro tema.' : v.error);   // los títulos privados no salen al issue
  b.guion = Object.assign({}, gv.guion, { banco: v.id, titulo: v.titulo });
  var g = regUpsert_(b); if (!g.ok) return mal(g.error);
  return { ok: true, resp: 'Te dejé «' + v.titulo + '» en Pruebas para que elijas.', texto: 'Listo: «' + v.titulo + '» ya está en Alma › Pruebas.\n\n' + pruebaEnlace_('pr:' + g.id) };
}

/* ¿Dibuja el banco su propia roca? Un elemento con class o id «roca» sin la roca oficial (data-roca-quieta o san-st-body). */
function pvRocaInventada_(html) {
  if (/\sdata-roca-quieta\b|san-st-body/.test(html)) return false;
  return /<[a-z][^>]*\s(?:class=["'](?:[^"']*\s)?roca(?:\s[^"']*)?["']|id=["']roca["'])/i.test(html);
}
/* ¿Dibuja el banco un mapa de navegación sin el estilo clay? '' si está bien; si no, el error con qué hacer.
   Habla de un mapa: el nombre o la página (sin sus comentarios <!-- -->, y sin «Modo calle» ni «Camino C», que son otras
   cosas) nombra un mapa, una ruta, la navegación, una calle, un camino, Uber o una guía. Entonces tiene que traer
   data-estilo-mapa="clay", usar var(--mapa-…) y declarar cada variable de MAPA_TOKENS_ (apps-script/mapaclay.js, generado
   desde ds/tokens/mapa.json) con su valor exacto, ninguna con otro. Un banco que solo habla de eso sin dibujar un mapa lo
   dice con data-sin-mapa en su contenedor. */
var PV_MAPA_PALABRAS_ = /\b(mapas?|navegaci[oó]n|navegar|rutas?|calles?|caminos?|uber|gu[ií]a)\b/i;
function pvMapaSinClay_(nombre, html) {
  html = String(html || '');
  if (/\sdata-sin-mapa\b/.test(html)) return '';
  var texto = (String(nombre || '') + ' ' + html.replace(/<!--[\s\S]*?-->/g, ' ')).replace(/\bmodo calle\b|\bcamino c\b/gi, ' ');
  if (!PV_MAPA_PALABRAS_.test(texto)) return '';
  var falta = [];
  if (!/\sdata-estilo-mapa=["']clay["']/.test(html)) falta.push('data-estilo-mapa="clay" en el contenedor');
  if (!/var\(\s*--mapa-[a-z-]+/.test(html)) falta.push('pintar con var(--mapa-…)');
  var norm = function (v) { return String(v).replace(/\s+/g, ' ').trim().toLowerCase(); }, malas = [];
  Object.keys(MAPA_TOKENS_).forEach(function (k) {
    var re = new RegExp(k.replace(/-/g, '\\-') + '\\s*:\\s*([^;}"\\n]+)', 'g'), m, hay = 0, otra = '';
    while ((m = re.exec(html))) { hay++; if (norm(m[1]) !== norm(MAPA_TOKENS_[k])) otra = m[1].trim(); }
    if (!hay) malas.push(k + ' (falta)'); else if (otra) malas.push(k + ': ' + otra + ' (va ' + MAPA_TOKENS_[k] + ')');
  });
  if (malas.length) falta.push('el bloque MAPA tal cual (' + malas.slice(0, 4).join(', ') + (malas.length > 4 ? '…' : '') + ')');
  if (!falta.length) return '';
  return 'Este banco dibuja un mapa de navegación y los mapas van en el estilo clay que eligió Juan (7-dic-2026, Decisión 042): la ciudad de un solo color, negro mate con un brillo suave, en 3D desde atrás; tu medio blanco con el coral de Alma y tu ruta azul. Le falta: ' + falta.join('; ') + '. Qué hacer: parte de docs/plantillas/banco-mapa.html (su escena ya es clay), deja su bloque MAPA sin tocar (lo escribe tools/mapa-generar.js desde ds/tokens/mapa.json) y pinta la ciudad, la calle, la ruta y tu medio solo con esas variables (en WebGL, léelas con getComputedStyle). Si tu banco no dibuja ningún mapa (solo habla de una calle, un camino o una guía), pon data-sin-mapa en su contenedor.';
}
/* La app: pruebaVisual { id } → { ok, html, nombre } (solo el principal; lo revisa pruebaApi_). Si el id es una Muestra
   (foto o video de la misma carpeta): { ok, nombre, muestra: { tipo, mime, datos (base64) } }. */
function pvLeer_(id) {
  id = pvId_(id); if (!id) return { ok: false, error: 'Falta la prueba visual.' };
  var f; try { f = DriveApp.getFileById(id); } catch (e) { return { ok: false, error: 'Ya no encuentro esa prueba visual.' }; }
  if (!pvEnCarpeta_(f)) return { ok: false, error: 'Esa no es una prueba visual.' };
  var mime = String(f.getMimeType ? f.getMimeType() : '').toLowerCase();
  if (PV_MUESTRA_MIME_[mime]) return { ok: true, nombre: String(f.getName()), muestra: { tipo: PV_MUESTRA_MIME_[mime], mime: mime, datos: Utilities.base64Encode(f.getBlob().getBytes()) } };
  return { ok: true, nombre: String(f.getName()).replace(/^pv-[\d-]+-|\.html$/g, ''), html: f.getBlob().getDataAsString('UTF-8') };
}
