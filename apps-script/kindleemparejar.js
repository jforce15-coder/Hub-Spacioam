/* ═══ KINDLE · EMPAREJAR EL TABLERO DESDE EL KINDLE (Juan, 2-dic-2026, #1170 T2) ════════════════════════════════════
   Juan: «un onboarding intuitivo y fácil… que se pueda hacer desde el celular». Un Kindle con el Tablero en KOReader recién
   instalado no tiene llave (pantalla.conf sin LLAVE) y nadie la copia a mano:
   1. El Kindle inventa su PARTE (32 hexadecimales de /dev/urandom) y la manda al Worker (POST /emparejar, sin llave) →
      op «emparejar_pedir» (kpeEmparejarPedir_): el Hub le suma una SAL de 128 bits (kdlSal_, kindle.js) y guarda solo la
      HUELLA de la llave completa (kdl_ + parte + sal) junto a un código de 6 dígitos que vale 10 min. La sal sale UNA
      sola vez, en esta respuesta; la parte nunca sale del Kindle: el Hub no guarda la llave y nadie más la puede armar.
   2. El Kindle muestra el código grande y pregunta cada KPE_CADA_S_ segundos (GET /emparejar/estado, con esa llave SOLO
      en X-Kindle-Llave → op «emparejar_estado», kpeEmparejarEstado_): «esperando», «vencido» (pide otro código) o «listo»
      (con el menú de su perfil, kpfMenuTexto_). Mientras nadie aprueba, esa llave no abre ninguna pantalla (kpDeLlave_
      no la conoce).
   3. El administrador principal, con su sesión verificada, escribe el código en Ajustes → Kindle (alma/kindle.html):
      kindlePantallaConsultarApi_ dice cuándo lo pidió el Kindle y anota que lo vio; kindlePantallaAprobarApi_ (se niega
      sin esa consulta del mismo administrador) crea la pantalla con el perfil elegido («Tuyo» o «De familia» + nombre
      corto; kpNueva_ de kindlepantalla.js, kpfDeAjustes_ de kindleperfil.js) y BORRA el código: ya no sirve.
   4. El Kindle oye «listo», guarda la llave en su pantalla.conf (tablero_emparejar.lua) y abre el tablero.
   Topes, porque pedir no lleva llave: KPE_PEDIR_MIN_ códigos por minuto (todos los Kindle juntos, además del tope del
   Worker KP_POR_MIN_), KPE_ESPERANDO_MAX_ códigos esperando a la vez y KPE_PREGUNTAS_MAX_ preguntas por código (después
   vence). El código solo no da nada: sirve para que el principal diga «sí» a una huella. La llave nunca va en una URL ni en
   un registro (aquí no hay console.* con lo que manda el Kindle). Cada dato del código vive en su propia clave de la caché
   (kpe_cod_ no se reescribe: la pregunta del Kindle cada 5 s no puede pisar la consulta del principal).
   Un Kindle, un lugar (2-dic-2026: reabrir KOReader pedía otro código y 5 aperturas llenaban KPE_ESPERANDO_MAX_): el
   Kindle guarda su parte y la reusa (tablero_emparejar.lua); si la MISMA parte pide otro código, el de antes se olvida
   (kpe_p_ + la huella de la parte, nunca la parte) y deja libre su lugar.
   Cualquier código en cualquier tarjeta (2-dic-2026: Juan escribió el código del tablero en «Aprobar un Kindle» y le dijo
   «no existe»): Código.js manda las dos tarjetas a kindleCodigoConsultarApi_ y kindleCodigoAprobarApi_, que miran de quién
   es el código (kindleCodigoDe_; kdlCodigoLibre_ hace que sea de uno solo) y llaman a la función de su camino.
   Nombres con kpe. Check: .github/kindle-pantalla.js, sección 12; el Kindle: .github/kindle-koreader/simular.lua (8). */

var KPE_CODIGO_S_ = 600;          // el código vale 10 min
var KPE_PEDIR_MIN_ = 12;          // códigos pedidos por minuto, todos los Kindle juntos (Juan, 2-dic-2026: más holgura)
var KPE_ESPERANDO_MAX_ = 10;      // códigos esperando a la vez (Juan, 2-dic-2026: de 5 a 10)
var KPE_PREGUNTAS_MAX_ = 200;     // preguntas por código (cada 5 s durante 10 min son 120)
var KPE_CADA_S_ = 5;              // cada cuánto pregunta el Kindle

function kpeCache_() { return CacheService.getScriptCache(); }
/* Lo que se guardó al pedir ese código ({ huella, ts }) o null. */
function kpeLeer_(codigo) {
  var e = null; try { e = JSON.parse(kpeCache_().get('kpe_cod_' + codigo) || 'null'); } catch (x) { e = null; }
  return e && /^[a-f0-9]{64}$/.test(String(e.huella || '')) && Number(e.ts) > 0 ? e : null;
}
function kpeResta_(e, ahora) { return Math.max(1, KPE_CODIGO_S_ - Math.round((ahora - Number(e.ts)) / 1000)); }
/* Los códigos que siguen esperando (para el tope): [{ c, ts }]. */
function kpeEsperando_(ahora) {
  var l = []; try { l = JSON.parse(kpeCache_().get('kpe_lista') || '[]'); } catch (x) { l = []; }
  return (Array.isArray(l) ? l : []).filter(function (x) { return x && /^\d{6}$/.test(String(x.c)) && ahora - Number(x.ts) < KPE_CODIGO_S_ * 1000; });
}
/* El código ya no sirve: se borra todo lo suyo y deja libre su lugar. */
function kpeOlvidar_(codigo, huella) {
  var c = kpeCache_(), e = kpeLeer_(codigo);
  if (e && /^[a-f0-9]{64}$/.test(String(e.p || '')) && c.get('kpe_p_' + e.p) === String(codigo)) c.remove('kpe_p_' + e.p);
  ['kpe_cod_' + codigo, 'kpe_h_' + huella, 'kpe_vi_' + codigo, 'kpe_n_' + codigo].forEach(function (k) { c.remove(k); });
  c.put('kpe_lista', JSON.stringify(kpeEsperando_(Date.now()).filter(function (x) { return String(x.c) !== String(codigo); })), KPE_CODIGO_S_);
}

/* ── 1. Lo que pide el Kindle (por el Worker, sin sesión) ── */
/* op «emparejar_pedir»: { parte } → { ok, codigo, sal, vence (segundos), cada }. La llave que venga no cuenta. */
function kpeEmparejarPedir_(c) {
  var parte = String((c && c.parte) || '');
  if (!/^[a-f0-9]{32}$/.test(parte)) return { ok: false, estado: 400, error: 'Falta la parte del Kindle.' };
  var cache = kpeCache_(), ahora = Date.now(), min = 'kpe_min_' + Math.floor(ahora / 60000), n = Number(cache.get(min) || 0);
  if (n >= KPE_PEDIR_MIN_) return { ok: false, estado: 429, error: 'Se pidieron muchos códigos: prueba en un minuto.' };
  cache.put(min, String(n + 1), 120);
  /* La misma parte pide otro código (venció, o se perdió la respuesta): el de antes se olvida y deja libre su lugar. */
  var hp = kpHuella_('kpe_parte_' + parte), viejo = String(cache.get('kpe_p_' + hp) || ''), ev = /^\d{6}$/.test(viejo) ? kpeLeer_(viejo) : null;
  if (ev && ev.p === hp) kpeOlvidar_(viejo, ev.huella);
  var l = kpeEsperando_(ahora);
  if (l.length >= KPE_ESPERANDO_MAX_) return { ok: false, estado: 429, error: 'Hay muchos Kindle esperando su aprobación: aprueba uno o espera 10 minutos.' };
  var codigo = '';
  for (var i = 0; i < 8 && !codigo; i++) { var x6 = kdlSeisDigitos_(); if (kdlCodigoLibre_(cache, x6)) codigo = x6; }
  if (!codigo) return { ok: false, estado: 503, error: 'No pude armar un código: prueba otra vez.' };
  var sal = kdlSal_(), h = kpHuella_('kdl_' + parte + sal);
  cache.put('kpe_cod_' + codigo, JSON.stringify({ huella: h, ts: ahora, p: hp }), KPE_CODIGO_S_);
  cache.put('kpe_h_' + h, codigo, KPE_CODIGO_S_);
  cache.put('kpe_p_' + hp, codigo, KPE_CODIGO_S_);
  l.push({ c: codigo, ts: ahora }); cache.put('kpe_lista', JSON.stringify(l), KPE_CODIGO_S_);
  return { ok: true, codigo: codigo, sal: sal, vence: KPE_CODIGO_S_, cada: KPE_CADA_S_ };
}
/* op «emparejar_estado»: la llave que armó el Kindle → { ok, estado: esperando | vencido | listo, … }. Con «listo» va el
   menú de su perfil; con «esperando», el código y los segundos que le quedan. */
function kpeEmparejarEstado_(llave) {
  if (!/^kdl_[a-f0-9]{64}$/.test(String(llave || ''))) return { ok: false, estado: 401, error: 'Falta la llave del Kindle.' };
  var d = kpDeLlave_(llave);
  if (d) return { ok: true, estado: 'listo', menu: kpfMenuTexto_(kpfPerfil_(d)) };
  var cache = kpeCache_(), h = kpHuella_(llave), codigo = String(cache.get('kpe_h_' + h) || ''), e = /^\d{6}$/.test(codigo) ? kpeLeer_(codigo) : null;
  if (!e || e.huella !== h) return { ok: true, estado: 'vencido' };
  var ahora = Date.now(), resta = kpeResta_(e, ahora), n = Number(cache.get('kpe_n_' + codigo) || 0) + 1;
  if (n > KPE_PREGUNTAS_MAX_) { kpeOlvidar_(codigo, h); return { ok: true, estado: 'vencido' }; }
  cache.put('kpe_n_' + codigo, String(n), resta);
  return { ok: true, estado: 'esperando', codigo: codigo, vence: resta, cada: KPE_CADA_S_ };
}

/* ── 2. Ajustes → Kindle (alma/kindle.html): solo el administrador principal con su sesión verificada ── */
function kpeCodigo_(b) { return String((b && b.codigo) || '').replace(/\D/g, ''); }
var KPE_NO_EXISTE_ = 'Ese código no existe o ya venció (dura 10 minutos). El Kindle pide otro solo: escribe el que se ve ahora.';
/* Paso 1: { codigo } → cuándo lo pidió el Kindle y si sigue esperando. Anota que este administrador lo vio. */
function kindlePantallaConsultarApi_(ses, b) {
  var adm = llavesAdmin_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal aprueba un Kindle.' };
  var codigo = kpeCodigo_(b);
  if (codigo.length !== 6) return { ok: false, error: 'El código tiene 6 dígitos: el que se ve en el Kindle.' };
  var e = kpeLeer_(codigo); if (!e) return { ok: false, error: KPE_NO_EXISTE_ };
  var c = kpeCache_(), ahora = Date.now();
  c.put('kpe_vi_' + codigo, adm.email, kpeResta_(e, ahora));
  return { ok: true, codigo: codigo, pidio: Utilities.formatDate(new Date(Number(e.ts)), kpZonaJuan_(), 'H:mm'), hace: kdlHace_(Number(e.ts), ahora),
    esperando: Number(c.get('kpe_n_' + codigo) || 0) > 0 };
}
/* Paso 2: { codigo, nombre, perfil, perfil_nombre } → ese Kindle queda aprobado con su perfil; el código ya no sirve. */
function kindlePantallaAprobarApi_(ses, b) {
  b = b || {};
  var adm = llavesAdmin_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal aprueba un Kindle.' };
  var codigo = kpeCodigo_(b);
  if (codigo.length !== 6) return { ok: false, error: 'El código tiene 6 dígitos: el que se ve en el Kindle.' };
  var e = kpeLeer_(codigo); if (!e) return { ok: false, error: KPE_NO_EXISTE_ };
  if (kpeCache_().get('kpe_vi_' + codigo) !== adm.email) return { ok: false, consultar: true, error: 'Primero escribe el código para ver cuándo lo pidió el Kindle.' };
  var r = kpNueva_(adm, b, e.huella); if (!r.ok) return r;
  kpeOlvidar_(codigo, e.huella);
  try { hoja_(CFG.TAB_LOG).appendRow([Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm:ss'), '', '', 'KINDLE', 'Tablero del Kindle aprobado desde Ajustes', '', '', '', '', 'kindle: ' + r.d.nombre + ' · ' + kpfVista_(r.d).tipo + ' · por ' + (adm.nombre || adm.email)]); }
  catch (x) { console.error('log kindle: ' + x); }
  return { ok: true, pantalla: kpVista_(r.d, {}) };
}

/* ── 3. Una sola puerta para las dos tarjetas de Ajustes → Kindle (2-dic-2026) ──
   «Aprobar un Kindle» (el navegador del Kindle, kindle.js) y «Tablero del Kindle» (aquí) aceptan cualquier código: el
   número dice de quién es (kdlCodigoLibre_ no deja que sea de los dos). Lo que no es de ninguno va al camino del tablero,
   que dice «no existe». Cada respuesta lleva lo que lee la otra tarjeta (alma/kindle.html) y «tablero» para saber qué dijo.
   Código.js no llama directo a kindleConsultarApi_ ni a kindlePantallaConsultarApi_ (el check de la sección 12 lo exige). */
function kindleCodigoDe_(b) {
  var codigo = kpeCodigo_(b);
  return codigo.length === 6 && !kpeLeer_(codigo) && kdlCodigoLeer_(codigo) ? 'navegador' : 'tablero';
}
function kindleCodigoConsultarApi_(ses, b) {
  if (kindleCodigoDe_(b) === 'navegador') { var n = kindleConsultarApi_(ses, b); if (n.ok) n.tablero = false; return n; }
  var r = kindlePantallaConsultarApi_(ses, b);
  if (r.ok) { r.tablero = true; r.equipo = 'Kindle con el tablero'; r.otro = false; r.azar = 'crypto'; }
  return r;
}
/* Desde «Aprobar un Kindle» no se elige perfil: queda «Tuyo» (principal, kpfDeAjustes_), como sale marcado en la otra tarjeta. */
function kindleCodigoAprobarApi_(ses, b) {
  if (kindleCodigoDe_(b) === 'navegador') { var n = kindleAprobarApi_(ses, b); if (n.ok) n.tablero = false; return n; }
  var r = kindlePantallaAprobarApi_(ses, b);
  if (r.ok) { r.tablero = true; r.dispositivo = { nombre: r.pantalla.nombre }; }
  return r;
}
