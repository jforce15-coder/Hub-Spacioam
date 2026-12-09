/* ═══ KINDLE · EL PERFIL DE CADA LLAVE (Juan, 2-dic-2026, #1170 T1) ═══════════════════════════════════════════════════
   Cada llave de pantalla del Kindle (kdl_…, KINDLE_PANTALLAS de kindlepantalla.js) tiene un PERFIL: de quién es ese
   Kindle. Lo elige el administrador principal al crear la llave (Ajustes → Kindle) y se guarda en la llave como
   perfil: { tipo, nombre }.
   · principal: todo, como siempre. Una llave sin perfil (las creadas antes del 2-dic-2026) es principal.
   · familia (con un nombre corto, el de quien lo usa): Casa, Música, Familia, Ciudades, Libros y la Lectura; NUNCA
     Spacio. La pestaña Spacio se llama «Mi tablero» (la misma zona «spacio» del menú, otra etiqueta y otra pantalla: el
     Kindle no cambia) y el Inicio va sin «Hoy en Spacio». Su Lectura es SUYA (#1170 T5, lectura.js: sus temas marcados
     y sus fuentes, con su pid = el id de su pantalla, pf.lectura): Mis temas nunca cambia la del principal. Se configura
     desde el celular con el QR de la vista «configurar» (#1170 T4, kindlebienvenida.js). Sus libros llegan de su carpeta
     de Drive «Mis libros» (#1170 T7, kindlemislibros.js: hace mis_libros).
   · El perfil se elige también al aprobar el código que muestra un tablero recién instalado (kindleemparejar.js, T2).
   · Hacer algo (Casa, Música, Mis temas) pide además que la llave la haya creado el administrador principal de HOY
     (kdlMusicaDeJuan_ con su campo «por»): si cambia el principal, las llaves viejas solo miran.
   Todo sale de kpfPerfil_(d): ningún otro archivo mira d.perfil ni d.por para decidir qué se ve o qué se hace (lo revisa
   .github/kindle-pantalla.js, sección 11). Nombres con kpf. */

var KPF_TIPOS_ = ['principal', 'familia'];
var KPF_NOMBRE_MAX_ = 20;
var KPF_MI_TABLERO_ = 'Mi tablero';
/* Lo que cada perfil ve (pantallas que llevan datos) y hace (acciones de POST /accion). Lo que no está, no. */
var KPF_REGLAS_ = {
  principal: { ve: { spacio: true, casa: true, musica: true, lectura: true, familia: true, ciudades: true, libros: true },
    hace: { casa: true, musica: true, lectura_temas: true, idioma: true, configurar: false, mis_libros: false } },
  familia: { ve: { spacio: false, casa: true, musica: true, lectura: true, familia: true, ciudades: true, libros: true },
    hace: { casa: true, musica: true, lectura_temas: true, idioma: true, configurar: true, mis_libros: true } }
};

/* El nombre corto de un perfil de familia: sin etiquetas ni comillas, una línea, hasta KPF_NOMBRE_MAX_ letras. */
function kpfNombre_(t) { return String(t == null ? '' : t).replace(/[<>"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, KPF_NOMBRE_MAX_); }

/* El perfil de una llave (d = la llave guardada en KINDLE_PANTALLAS; null = el administrador principal en Ajustes):
   { tipo, nombre, clave (para cachés), lectura (el pid de su Lectura: «principal» o el id de la pantalla de familia),
   tablero (el id de su Mi tablero, #1170 T6: el id de la pantalla de familia; '' para el principal),
   menu (KT_MENU_ con sus etiquetas), ve(x), permite(x) (por el perfil), puede(x) (el perfil lo permite Y la llave es del
   principal de hoy) }. Un perfil guardado raro cuenta como familia. */
function kpfPerfil_(d) {
  var p = d ? d.perfil : null, tipo = p == null ? 'principal' : p && KPF_TIPOS_.indexOf(p.tipo) >= 0 ? p.tipo : 'familia';
  var reglas = KPF_REGLAS_[tipo], vigente = null, idioma = typeof kiIdioma_ === 'function' ? kiIdioma_(d) : 'es';
  var et = function (t) { return idioma === 'es' ? t : kiT_(idioma, t); };   // las etiquetas del menú en el idioma de ESTE Kindle (KI_EN_VISTAS_)
  return {
    tipo: tipo, nombre: tipo === 'principal' ? '' : kpfNombre_(p && p.nombre), clave: tipo,
    lectura: tipo === 'principal' ? 'principal' : String((d && d.id) || ''),
    idioma: idioma,   // 9-dic-2026: el idioma de ESTE Kindle (kindleidioma.js)
    tablero: tipo === 'familia' ? String((d && d.id) || '') : '',   // el id de Mi tablero (#1170 T6, kindlemitablero.js): solo familia
    menu: KT_MENU_.map(function (it) { return it[0] === 'spacio' && !reglas.ve.spacio ? [it[0], et(KPF_MI_TABLERO_)] : [it[0], et(it[1])]; }),
    ve: function (x) { return reglas.ve[x] === true; },
    permite: function (x) { return reglas.hace[x] === true; },
    puede: function (x) {
      if (reglas.hace[x] !== true) return false;
      if (vigente === null) vigente = !!d && typeof kdlMusicaDeJuan_ === 'function' && typeof kdlPrincipal_ === 'function' && kdlMusicaDeJuan_(kdlPrincipal_(), d);
      return vigente;
    }
  };
}
/* Lo que manda Ajustes → Kindle al crear una llave ({ perfil: principal | familia, perfil_nombre }) → { ok, perfil } o
   { ok: false, error }. Sin perfil: principal (como antes). */
function kpfDeAjustes_(b) {
  var tipo = String((b && b.perfil) || 'principal');
  if (KPF_TIPOS_.indexOf(tipo) < 0) return { ok: false, error: 'Ese perfil no existe: principal o familia.' };
  if (tipo === 'principal') return { ok: true, perfil: { tipo: 'principal' } };
  var n = kpfNombre_(b && b.perfil_nombre);
  if (!n) return { ok: false, error: 'Ponle un nombre corto al Kindle de familia (el de quien lo usa).' };
  return { ok: true, perfil: { tipo: 'familia', nombre: n } };
}
/* Para la lista de Ajustes → Kindle. */
function kpfVista_(d) { var pf = kpfPerfil_(d); return { tipo: pf.tipo, nombre: pf.nombre }; }
/* Lo que dice el propio Kindle (#1170 T2): el menú de su perfil en una línea para el encabezado X-Tablero-Menu y para la
   aprobación del tablero (kindleemparejar.js): «inicio:Inicio;…;spacio:Mi%20tablero;…» (cada etiqueta en %XX, así viaja
   sin acentos) y, solo si el perfil ve Spacio, «marca:Spacio» (la palabra que el Kindle pone en Ajustes y en su menú de
   KOReader). Libros, Enfoque, Ajustes y «Abriendo …» los dibuja el Kindle con esto (tablero_comun.lua, Comun.nombre). */
function kpfMenuTexto_(pf) {
  var cod = function (t) { return encodeURIComponent(t).replace(/[!'()*~]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); }); };
  var l = pf.menu.map(function (it) { return it[0] + ':' + cod(it[1]); });
  if (pf.ve('spacio')) l.push('marca:' + cod('Spacio'));
  return l.join(';');
}
