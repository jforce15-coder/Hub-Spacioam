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

/* Robot: prueba_visual_subir { nombre, html } → { ok, id, nombre }. */
function pvSubirRobot_(b) {
  b = b || {};
  var html = String(b.html || '');
  if (!html.trim()) return { ok: false, error: 'Falta el html de la prueba visual.' };
  if (!/<(html|body|main|div|svg|canvas)\b/i.test(html)) return { ok: false, error: 'Eso no parece una página HTML.' };
  if (html.length > PV_MAX_) return { ok: false, error: 'La página pesa más de 1,5 MB: achica las imágenes.' };
  if (claudioAccTieneLlave_(html)) return { ok: false, error: 'La página trae algo que parece una llave: quítalo.' };
  /* Una sola pantalla (Juan, 3-dic-2026: «en el tiempo que me tardo en bajar la pantalla ya me perdí la mitad de la
     animación»): lo que se prueba y sus controles se ven a la vez en el teléfono, sin bajar. La página lo promete con
     data-una-pantalla en su contenedor y con la etiqueta viewport; si no, no se guarda. */
  if (!/\sdata-una-pantalla\b/.test(html) || !/<meta[^>]+name=["']viewport["']/i.test(html)) return { ok: false, error: 'La prueba visual tiene que verse en una sola pantalla del teléfono (390 × 664) sin bajar: lo que se prueba arriba y los controles abajo, en pestañas con filas que se deslizan de lado (en la computadora, al lado). Ponle <meta name="viewport" content="width=device-width, initial-scale=1"> y data-una-pantalla en su contenedor, con height: 100dvh y overflow: hidden en el body. La explicación larga va en una ventana aparte («Qué es y cómo probar»).' };
  var nombre = 'pv-' + Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd-HHmm') + '-' + pvNombre_(b.nombre) + '.html';
  var f = pvCarpeta_().createFile(nombre, html, MimeType.HTML);
  /* Plataforma de pruebas (4-dic-2026, pruebahistorial.js): aparece sola en Pendientes › Pruebas, con el nombre que dijo la
     sesión, y tiene su enlace directo para mandárselo a Juan. */
  try { if (b.nombre) f.setDescription(String(b.nombre).replace(/\s+/g, ' ').trim().slice(0, 90)); } catch (e) {}
  phPvRenovar_();
  return { ok: true, id: f.getId(), nombre: nombre, enlace: 'https://hub.spacioam.com/alma/inicio.html?prueba=pv:' + f.getId(), uso: 'Antes de subirla mídela con node .github/prueba-liviana.js <archivo.html> <guion.json> (que no se caiga en el iPhone ni en el iPad). Pon este id en el guion como su banco de prueba: { "banco": "' + f.getId() + '", "pasos": [ { "haces": "…", "deberia": "…", "donde": "app" } ] } (o en el «visual» de un solo paso).' };
}

/* La app: pruebaVisual { id } → { ok, html, nombre } (solo el principal; lo revisa pruebaApi_). */
function pvLeer_(id) {
  id = pvId_(id); if (!id) return { ok: false, error: 'Falta la prueba visual.' };
  var f; try { f = DriveApp.getFileById(id); } catch (e) { return { ok: false, error: 'Ya no encuentro esa prueba visual.' }; }
  if (!pvEnCarpeta_(f)) return { ok: false, error: 'Esa no es una prueba visual.' };
  return { ok: true, nombre: String(f.getName()).replace(/^pv-[\d-]+-|\.html$/g, ''), html: f.getBlob().getDataAsString('UTF-8') };
}
