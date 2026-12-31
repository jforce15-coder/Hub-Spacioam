/* ═══ PROGRESO DE CADA PEDIDO ══════════════════════════════════════════════════════════════════════════════
   Juan, 17-dic-2026 (banco pv:1CffB5XIVuff5eucGenQFTabm8lMG5d0W, eligió B · Línea de tiempo): «los círculos que van
   marcando el tiempo, que los reemplacemos por los círculos de Los Cuatro Fantásticos… que siempre haya un coordinador,
   alguien que repare, otro que una; que se pueda ver qué se está haciendo en cada cosa. Y cada proceso debe tener un
   botoncito para fijar algo en la Isla… después de una hora sin revisar se quita solo».
   Decisión 100 (docs/decisiones/100-progreso-de-cada-pedido.md).

   · UNA sola función decide la etapa de un pedido: progresoEtapa_(p, h). Nadie más la calcula: la página
     (alma/progreso.html), la isla del inicio (js/progreso-isla.js) y la app (alma-app ProgresoReglas.swift) leen lo que
     sale de aquí. Todo sale solo del registro de proyectos (registro.js · regVista_) y de la API REST de GitHub; nadie la
     escribe a mano. Lo revisa .github/progreso.js (con dobles).
   · Las etapas y quién de Los 4 hace cada una (PROGRESO_ETAPAS_): el Coordinador recibe, analiza y te pregunta; el
     Buscador construye; el Revisor prueba y repara (chocó, adapta, reintenta, una revisión que falló); el Navegador une,
     publica y lo lleva a tu app. Su punto en la línea es su mini universo (la chispa de js/alma-cuatro-colores.js).
   · Fijar en la Isla: progreso_fijar guarda los fijados del principal (como mucho PROGRESO_FIJADOS_MAX_). Un fijado que
     llegó a «En tu app» se queda hasta que Juan lo toca (progreso_visto) o PROGRESO_QUEDA_MS_ (1 h) y se quita solo. Lo
     decide progresoFijadosVivos_ y cada fijado lleva su quitar_en: la isla del Hub y la Actividad en vivo de la app solo
     comparan la hora (nadie más calcula la hora).
   · Sin porcentajes: la línea dice la etapa y el que trabaja. La barra de cada tema (Juan, 28-dic-2026: «Quiero ver barra de
     progreso de cada tema») vive en Alma en vivo › Desarrollo y son pasos cumplidos de esta misma línea (Decisión 228). */

/* Las 12 etapas. n: su lugar en la línea de 7 (los desvíos y las esperas van en el lugar donde se quedó el pedido). */
var PROGRESO_ETAPAS_ = [
  { k: 'recibido', t: 'Recibido', rol: 'coordinador', n: 0 },
  { k: 'analizando', t: 'Analizando', rol: 'coordinador', n: 1 },
  { k: 'construyendo', t: 'Construyendo', rol: 'buscador', n: 2 },
  { k: 'probando', t: 'Probando', rol: 'revisor', n: 3 },
  { k: 'choco', t: 'Chocó con otro cambio', rol: 'revisor', n: 3, desvio: true },
  { k: 'adaptando', t: 'Adaptando', rol: 'revisor', n: 3, desvio: true },
  { k: 'reintentando', t: 'Reintentando', rol: 'revisor', n: 3, desvio: true },
  { k: 'decision', t: 'Espera tu decisión', rol: 'coordinador', espera: true },
  { k: 'detenido', t: 'Detenido', rol: 'revisor', espera: true },
  { k: 'unido', t: 'Casi listo', rol: 'navegador', n: 4 },   // «Unido» es de GitHub: Juan ve «Casi listo» (18-dic-2026)
  { k: 'publicado', t: 'Publicado', rol: 'navegador', n: 5 },
  { k: 'en_app', t: 'En tu app', rol: 'navegador', n: 6 }
];
/* La línea de 7 puntos: cada punto es el mini universo del que hace esa etapa. */
var PROGRESO_LINEA_ = ['recibido', 'analizando', 'construyendo', 'probando', 'unido', 'publicado', 'en_app'];
var PROGRESO_ROLES_ = { coordinador: 'Coordinador', buscador: 'Buscador', navegador: 'Navegador', revisor: 'Revisor' };
var PROGRESO_FIJADOS_MAX_ = 5;
var PROGRESO_QUEDA_MS_ = 3600000;          // completado y sin tocar: se quita solo a la hora (Juan, 17-dic-2026)
var PROGRESO_PAGES_MS_ = 600000;           // GitHub Pages guarda la página 10 min: después ya está en tu app
/* Los trabajos que publican en main: el Hub (publicar, mudar; Pages: build, deploy, report-build-status) y la app (la
   corrida de TestFlight: app y procesado). Lo demás (bots, robot, comprobar) no es publicar. */
var PROGRESO_PUBLICA_ = /^(publicar|mudar|build|deploy|report-build-status|app|procesado)$|testflight|publicar/i;
var PROGRESO_LOG_MAX_ = 14;
var PROGRESO_LISTA_MAX_ = 30;
/* LA ISLA MUESTRA SOLA EL AVANCE (Juan, 18-dic-2026: «ver el progreso de alguna solicitud… que vaya poniendo los timelines y
   muestre cuando se quedaron atorados»). Los avisos de «cambio listo», «unido» o «retomé» ya no salen (mensajeIsla_,
   mensajes.js): en su lugar, la isla rota también las solicitudes que se mueven ahora o que se quedaron atoradas, sin que
   Juan las fije. progresoAuto_ es la única que las elige: las que esperan a Juan o se detuvieron (hasta 24 h), las que se
   movieron en las últimas 3 h y las que llegaron a «En tu app» hace menos de una hora; como mucho 3, las atoradas primero.
   Decisión 117 (docs/decisiones/117-la-isla-solo-pide-o-muestra-el-avance.md) */
var PROGRESO_AUTO_MAX_ = 3, PROGRESO_AUTO_MS_ = 3 * 3600000, PROGRESO_AUTO_ATORADO_MS_ = 86400000, PROGRESO_AUTO_CANDIDATOS_ = 6;

function progresoEtapaDe_(k) { for (var i = 0; i < PROGRESO_ETAPAS_.length; i++) if (PROGRESO_ETAPAS_[i].k === k) return PROGRESO_ETAPAS_[i]; return PROGRESO_ETAPAS_[0]; }
function progresoCorto_(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; }

/* Lo que dice GitHub de un PR, en limpio. pr: { repo, numero, estado: abierto|unido|cerrado, borrador, choque, sha,
   checks: {total, ok, corriendo, fallas, falla}, pub: {total, ok, corriendo, fallas, falla, fin}, build, unido_ts }.
   mem: el sha donde se vio el choque (o ''). Devuelve { k, frase, choco } (choco: el sha a recordar, '' para olvidarlo). */
function progresoDelPr_(pr, choco, cliente, ahora) {
  var ck = pr.checks || null, pub = pr.pub || null, app = /alma-app$/i.test(pr.repo || '');
  var cuenta = function (c) { return c && c.total ? c.ok + ' de ' + c.total : ''; };
  if (pr.estado === 'cerrado') return { k: 'detenido', frase: 'El cambio se canceló', choco: '', rol: 'revisor' };
  if (pr.estado === 'unido') {
    if (pub && pub.fallas) return { k: 'detenido', frase: progresoCorto_('Falló al publicar: «' + (pub.falla || 'una revisión') + '»', 80), choco: '', rol: 'revisor' };
    var desde = Number(pr.unido_ts) || 0;
    var corriendo = !pub || pub.corriendo || (!pub.total && ahora - desde < 300000);
    if (corriendo) return { k: 'unido', frase: pub && pub.total ? 'Publicándose (' + cuenta(pub) + ')' : 'Empieza a publicarse', choco: '' };
    if (app) {
      var b = Number(pr.build) || 0, mio = Number(cliente && cliente.build) || 0;
      if (b && mio >= b) return { k: 'en_app', frase: 'Ya está en tu app (versión ' + b + ')', choco: '' };
      return { k: 'publicado', frase: b ? 'En TestFlight (versión ' + b + '): actualiza Alma' : 'En TestFlight: actualiza Alma', choco: '' };
    }
    var fin = Number(pub && pub.fin) || desde, cargada = Number(cliente && cliente.cargada) || 0;
    if ((cargada && cargada > fin) || ahora - fin > PROGRESO_PAGES_MS_) return { k: 'en_app', frase: 'Ya está en tu app', choco: '' };
    return { k: 'publicado', frase: 'Publicado; se ve al abrir de nuevo', choco: '' };
  }
  /* abierto */
  if (pr.choque) return { k: 'choco', frase: 'Chocó con otro cambio que se unió antes', choco: pr.sha || choco || '?' };
  var vieneDeChoque = !!choco && choco !== pr.sha;
  if (pr.borrador || !ck) return { k: vieneDeChoque ? 'adaptando' : 'construyendo', frase: vieneDeChoque ? 'Adaptando el cambio al otro' : 'Haciendo el cambio', choco: choco || '' };
  if (ck.fallas) return { k: 'detenido', frase: progresoCorto_('Falló la revisión «' + (ck.falla || 'una revisión') + '»', 80), choco: choco || '', rol: 'revisor' };
  if (!ck.total) return { k: vieneDeChoque ? 'adaptando' : 'construyendo', frase: vieneDeChoque ? 'Adaptando el cambio al otro' : 'Ya está el cambio; empiezan las revisiones', choco: choco || '' };
  if (ck.corriendo) return { k: vieneDeChoque ? 'reintentando' : 'probando', frase: (vieneDeChoque ? 'Revisando otra vez: ' : 'Revisando: ') + cuenta(ck) + ' listas', choco: choco || '' };
  return { k: 'probando', frase: 'Pasó las ' + ck.total + ' revisiones; falta publicarlo', choco: '' };
}

/* Lo que de verdad pasa con lo que solo dice «en trabajo» (Juan, 22-dic-2026: la pantalla decía «9 de 3 lugares» y todo en
   «Lo recibí y lo anoté»). La etapa sale de lo que hay: el pedido a Claudio (h.claudio, progresoClaudio_), quién lo lleva
   (h.sesion) y lo que anotó la sesión (progresoPublicado_). Lo que no se sabe, no se inventa: queda en «Recibido» con quién lo tiene. */
var PROGRESO_CLAUDIO_FRASE_ = { corre: 'Enviado a Claudio; aún no avisa', espera: 'Espera a que Claudio pueda empezarlo',
  callado: 'Claudio no ha dado noticias', fallo: 'Claudio no pudo terminarlo', sesion: 'Lo lleva una sesión de Claude Code', nada: 'Claudio no lo tiene en marcha ahora' };
function progresoDeClaudio_(cl) {
  if (cl.c === 'corre' && cl.empezo) return cl.rama ? { k: 'construyendo', frase: 'Claudio está haciendo el cambio' } : { k: 'analizando', frase: 'Claudio ya empezó' };
  return { k: 'recibido', frase: PROGRESO_CLAUDIO_FRASE_[cl.c] || PROGRESO_CLAUDIO_FRASE_.nada };
}
/* Puro: «Publicado (PR 2017): … Falta verlo» en que_falta. null si no empieza diciendo que se publicó. → { prs: [{ repo, numero }],
   resto, ver, falta }. ver: true solo si después de «Publicado (PR N)» no queda nada o lo que queda es solo mirarlo o probarlo;
   todo texto que no se reconoce cuenta como pendiente (Consejo, 22-dic-2026: nunca decir «Ya está publicado» de algo a medias).
   resto: lo pendiente; falta: true si el texto mismo lo dice («Falta», «Sigue», «Pendiente», «Queda»). */
var PROGRESO_REF_ = '(?:(?:alma-app|app|hub)\\s*)?(?:PR\\s*#?|#|decisi[oó]n\\s+)\\s*\\d{1,6}(?!\\d)';
var PROGRESO_MARCA_ = /(?:^|[\s(])(faltan?|siguen?|pendientes?|quedan?)(?![a-záéíóúñ])\s*:?\s*(.*)$/i;
function progresoNadaFalta_(c) { return /^(y\s+)?((ya\s+)?no\s+(falta|queda)\s+nada|(falta|queda|pendiente)\s*:?\s*nada|nada|(no\s+hay\s+)?nada\s+pendiente|(todo\s+)?(listo|comprobad[oa]|probad[oa]))(\s+(m[aá]s|pendiente))?$/i.test(String(c).replace(/^listo\s*,\s*/i, '')); }
/* Solo mirarlo o probarlo: el verbo, dónde o con qué, y nada más (ni otra acción, ni una pregunta, ni una condición) */
function progresoSoloVer_(c) {
  var m = /^(?:y\s+)?(?:solo\s+)?(?:(?:falta|queda|pendiente)\s*:?\s+)?(?:solo\s+)?(?:(?:ver|mirar|probar|revisar|comprobar)l[oa]s?|ver|mirar|probar|que\s+(?:juan\s+)?l[oa]s?\s+(?:vea|mire|pruebe|revise))(?![a-záéíóúñ])\s*(.*)$/i.exec(c);
  if (!m) return false;
  var cola = m[1].replace(/(^|\s)(celular|lugar)(?![a-záéíóúñ])/gi, '$1x');
  return !cola || (/^(con|en|desde)\s/i.test(cola) && !/[,:(]/.test(cola) && !/\sy\s+(?!(con|en|desde)\s)/i.test(cola) &&
    !/(?:^|\s)([a-záéíóúñ]+[aeiíáé]r(l[oa]s?|se)?|que|qu[eé]|si|pero|porque|hasta|cuando|luego|despu[eé]s|antes|para|no|o|e|fase|parte|siguen?|pendientes?|quedan?|deben?|faltan?)(?![a-záéíóúñ])/i.test(cola));
}
function progresoPublicado_(p) {
  var t = String((p && p.que_falta) || '').replace(/\s+/g, ' ').trim();
  var ini = /^(ya\s+)?(est[aá]\s+|qued[oó]\s+)?(unid[oa]s?\s+y\s+)?publicad[oa]s?(?![a-záéíóúñ])/i.exec(t);
  if (!ini) return null;
  var mt = PROGRESO_MARCA_.exec(t), antes = mt ? t.slice(0, mt.index) : t, prs = [], x, re = /(alma-app|app|hub)?\s*(?:PR\s*#?|#)\s*(\d{1,6})(?!\d)/gi;
  while ((x = re.exec(antes)) && prs.length < 3) prs.push({ repo: 'jforce15-coder/' + (/app/i.test(x[1] || '') ? 'alma-app' : 'Hub-Spacioam'), numero: Number(x[2]) });
  var refs = PROGRESO_REF_ + '(?:(?:\\s*,\\s*|\\s+y\\s+|\\s+)(?:' + PROGRESO_REF_ + '|\\d{1,6}(?!\\d)))*';
  /* «y comprobado», la fecha y el lugar pegado a su PR («en TestFlight (app #438)») no son trabajo que falte */
  var cola = t.slice(ini[0].length).replace(/^\s+y\s+(com)?probad[oa]s?(?![a-záéíóúñ])/i, '').replace(/^\s+el\s+\d{1,2}[-\s](de\s+)?[a-z]{3,10}([-\s](de\s+)?\d{4})?(?![\wáéíóúñ])/i, '')
    .replace(new RegExp('^\\s+en\\s+(?:testflight|el\\s+hub|la\\s+app|alma\\s+app)(?=\\s*\\(\\s*' + refs + '\\s*\\))', 'i'), '');
  var tras = cola.replace(new RegExp('^\\s*(?:\\(\\s*' + refs + '\\s*\\)|' + refs + ')', 'i'), '').trim(), dos = /^:/.test(tras);
  var partes = tras.replace(/^[:,.;\s–-]+/, '').split(/[.;](?:\s+|$)/).map(function (c) { return c.trim(); }).filter(Boolean);
  var bien = function (c) { return progresoNadaFalta_(c) || progresoSoloVer_(c); };
  /* «Publicado (PR 2017): la tarjeta. Falta verlo»: lo que va tras los dos puntos cuenta qué se publicó, si después se dice qué queda */
  if (dos && partes.length > 1 && !PROGRESO_MARCA_.test(partes[0]) && !/(?:^|\s)(deben?|fase|parte)(?![a-záéíóúñ])/i.test(partes[0]) && partes.slice(1).every(bien)) partes.shift();
  var mal = partes.filter(function (c) { return !bien(c); });
  if (!mal.length) return { prs: prs, resto: partes.filter(progresoSoloVer_).join('. '), ver: true, falta: false };
  for (var i = 0; i < mal.length; i++) { var mm = PROGRESO_MARCA_.exec(mal[i]); if (mm && mm[2]) return { prs: prs, resto: [mm[2]].concat(mal.slice(i + 1)).join('. '), ver: false, falta: true }; }
  return { prs: prs, resto: mal.join('. '), ver: false, falta: false };
}

/* LA FUNCIÓN ÚNICA. p: el proyecto del registro (regVista_). h: { prs: [pr…], choques: { "repo#n": sha }, cliente:
   { build, cargada }, claudio: lo de progresoClaudio_, sesion: true si lo lleva una sesión }. Devuelve { k, t, rol, quien, n, tono, frase, hecho, desvio, choques }. */
function progresoEtapa_(p, h, ahora) {
  p = p || {}; h = h || {}; ahora = Number(ahora) || Date.now();
  /* Un trámite de Los 4 (tramitepasos.js, Decisión 124): su etapa sale de la vista de sus pasos (tramiteVista_). «Te toca a
     ti» es la espera de Juan, atorado es detenido y la línea avanza con los pasos listos.
     Decisión 124 (docs/decisiones/124-tramites-con-paso-previo.md) */
  if (h.tramite) {
    var tv = h.tramite, tot = Math.max(1, Number(tv.total) || 0), hk = Number(tv.hechos) || 0, pa = (tv.pasos || [])[Number(tv.ahora) || 0] || {};
    var tk = tv.estado === 'te_toca' ? 'decision' : tv.estado === 'atorado' ? 'detenido' : tv.estado === 'listo' ? 'en_app' : hk ? 'construyendo' : 'analizando';
    var te = progresoEtapaDe_(tk), trol = tv.estado === 'te_toca' || tv.estado === 'atorado' ? 'coordinador' : PROGRESO_ROLES_[pa.rol] ? pa.rol : 'navegador';   // en curso: el de Los 4 que hace el paso de ahora (el mismo punto grande de la línea)
    var tt = tv.estado === 'te_toca' ? 'Te toca a ti' : tv.estado === 'atorado' ? 'Atorado' : tv.estado === 'listo' ? 'Listo' : 'Paso ' + Math.min(tot, (Number(tv.ahora) || 0) + 1) + ' de ' + tot;
    var tf = progresoCorto_(tv.estado === 'te_toca' && tv.te_toca ? tv.te_toca.t + ' · ' + tv.te_toca.porque : tv.nadie ? CUATRO_NADIE_DICE_ : (pa.t || tv.que), 80);   // sin Alma abierta, fijo en la isla dice qué falta, no el paso como si corriera
    return { k: tk, t: tt, rol: trol, quien: PROGRESO_ROLES_[trol], n: tv.estado === 'listo' ? 6 : Math.min(5, Math.round(6 * hk / tot)), tono: tv.estado === 'te_toca' ? 'decision' : tv.estado === 'atorado' ? 'detenido' : tv.estado === 'listo' ? 'listo' : 'curso',
      frase: tf, hecho: tv.estado === 'listo', desvio: false, choques: {}, tramite: true };
  }
  /* Un video del Estudio de motion sin noticias en 45 min (motion.js · motionAtorados_): atorado, con Reintentar en su
     línea de tiempo. Antes se marcaba «atascado» y no le llegaba nada a nadie (Juan, 18-dic-2026). Decisión 117 */
  if (h.motion) {
    return { k: 'detenido', t: 'Atorado', rol: 'revisor', quien: PROGRESO_ROLES_.revisor, n: 3, tono: 'detenido',
      frase: progresoCorto_('El video «' + (h.motion.titulo || 'sin título') + '» no avanzó en 45 min: reintenta', 80), hecho: false, desvio: false, choques: {}, motion: true };
  }
  var prs = (h.prs || []).filter(function (x) { return x && x.repo; }), mem = h.choques || {}, choques = {};
  var est = String(p.estado || 'en trabajo'), kit = p.kit || null;
  /* lo que dice el registro solo (sin PR) */
  var base;
  if (est === 'unido') base = { k: 'unido', frase: 'Casi listo' };
  else if (est === 'listo' && p.origen === 'app_claudio') base = { k: 'probando', frase: 'El cambio está hecho; falta publicarlo' };
  else if (est === 'listo' || est === 'cerrado' || est === 'archivado') base = { k: 'en_app', frase: 'Ya está' };
  else if (kit && /^(construir|converger|cierre)$/.test(kit.fase || '')) base = { k: 'construyendo', frase: 'Haciendo el cambio' };
  else if (kit && kit.fase) base = { k: 'analizando', frase: progresoCorto_('Armando el plan (fase ' + kit.fase + ')', 60) };
  else if (h.claudio) base = progresoDeClaudio_(h.claudio);
  else base = { k: 'recibido', frase: h.sesion ? PROGRESO_CLAUDIO_FRASE_.sesion : 'Lo recibí y lo anoté' };
  if (Number(h.sinVer) > 0 && /^(recibido|analizando)$/.test(base.k)) base = { k: 'construyendo', frase: 'Ya está el cambio' };   // Decisión 143: con PR nunca vuelve a la cola
  /* lo que dice GitHub: el PR menos avanzado manda; uno detenido detiene todo el pedido */
  var porPr = prs.map(function (pr) {
    var clave = pr.repo + '#' + pr.numero, r = progresoDelPr_(pr, mem[clave] || '', h.cliente, ahora);
    if (r.choco) choques[clave] = r.choco;
    return r;
  });
  var unidos = porPr.length && porPr.every(function (r) { return /^(unido|publicado|en_app)$/.test(r.k) || (r.k === 'detenido' && /publicar/.test(r.frase)); });
  var gh = null;
  porPr.forEach(function (r) {
    if (!gh) { gh = r; return; }
    if (gh.k === 'detenido') return;
    if (r.k === 'detenido') { gh = r; return; }
    var a = progresoEtapaDe_(gh.k).n, b = progresoEtapaDe_(r.k).n;
    if (b < a || (b === a && progresoEtapaDe_(r.k).desvio)) gh = r;
  });
  var r = gh || base;
  /* en qué lugar de la línea se quedó (para las esperas) */
  var lugar = gh ? (gh.k === 'detenido' ? (unidos ? 4 : 3) : progresoEtapaDe_(gh.k).n) : progresoEtapaDe_(base.k).n;
  /* lo que espera a Juan o a alguien manda, salvo cuando ya se unió (ahí manda GitHub) */
  /* Sigue esperando mientras falte elegir en algún grupo de la prueba (Decisión 143: varias preguntas, una por una). */
  var eleccion = (p.anotaciones && p.anotaciones.eleccion) || {};
  var elegir = p.guion && (p.guion.opciones || []).some(function (x) { return x && (!x.grupo || !eleccion[x.grupo]); });
  if (!unidos) {
    if (est === 'espera a Juan' || (est === 'por probar' && elegir) || (p.quien_espera === 'Juan' && p.accion && est !== 'por probar')) {
      r = { k: 'decision', frase: progresoCorto_(est === 'por probar' ? 'Elige tu opción en la prueba' : (p.que_falta || 'Te toca decidir'), 80) };
    } else if (est === 'bloqueado' || est === 'espera externa' || est === 'en pausa') {
      r = { k: 'detenido', rol: 'coordinador', frase: progresoCorto_(est === 'en pausa' ? 'En pausa' : est === 'espera externa' ? 'Espera a alguien de afuera' + (p.que_falta ? ': ' + p.que_falta : '') : 'Bloqueado' + (p.que_falta ? ': ' + p.que_falta : ''), 80) };
    } else if (est === 'por probar' && !gh) {
      r = { k: 'en_app', frase: 'Ya está; lo prueban los bots' }; lugar = 6;
    }
  }
  /* La sesión anotó que ya se publicó: con solo verlo pendiente, está listo; si falta una parte, se dice cuál y no está listo.
     Mientras GitHub dice otra cosa (abierto, falló, publicándose), manda GitHub. */
  var pub = progresoPublicado_(p), parte = false;
  if (pub && (r === gh ? /^(publicado|en_app)$/.test(gh.k) : r === base && !/^(unido|en_app)$/.test(base.k))) {
    if (!pub.ver) { parte = true; r = { k: 'publicado', frase: progresoCorto_((pub.falta ? 'Una parte ya está publicada. Falta: ' : 'Ya hay algo publicado. Anotado: ') + pub.resto, 120) }; }
    else if (r === base) r = { k: 'en_app', frase: 'Ya está publicado' + (pub.resto ? '; falta verlo' : '') };
  }
  var e = progresoEtapaDe_(r.k), rol = r.rol || e.rol, n = e.espera ? lugar : e.n;
  var tono = r.k === 'en_app' ? 'listo' : r.k === 'decision' ? 'decision' : r.k === 'detenido' ? 'detenido' : e.desvio ? 'desvio' : 'curso';
  return { k: r.k, t: e.t, rol: rol, quien: PROGRESO_ROLES_[rol], n: n, tono: tono, frase: r.frase, hecho: r.k === 'en_app', desvio: !!e.desvio, choques: choques, parte: parte };
}

/* La historia: una entrada por cambio de etapa ([k, ts, frase]; la frase de cuando entró), las últimas PROGRESO_LOG_MAX_.
   Dentro de la misma etapa no se escribe nada (2 de 5 → 3 de 5 no es otra entrada). */
function progresoLog_(log, etapa, ahora) {
  log = Array.isArray(log) ? log.slice() : [];
  var ult = log[log.length - 1];
  if (!ult || ult[0] !== etapa.k) log.push([etapa.k, ahora, etapa.frase]);
  return log.slice(-PROGRESO_LOG_MAX_);
}

/* Las candidatas (del registro, sin GitHub): abiertas, no fijadas y movidas en las últimas 24 h, las más nuevas primero. */
function progresoAutoCandidatos_(todos, fijadas, ahora) {
  return (todos || []).filter(function (p) {
    return p && p.id && !fijadas[p.id] && p.estado !== 'archivado' && p.estado !== 'cerrado' && (Number(p.actualizado) || 0) >= ahora - PROGRESO_AUTO_ATORADO_MS_;
  }).sort(function (x, y) { return (Number(y.actualizado) || 0) - (Number(x.actualizado) || 0); }).slice(0, PROGRESO_AUTO_CANDIDATOS_);
}
/* Con su etapa ya calculada: las que la isla muestra sola. pedidos: [{ id, corto, etapa, actualizado }] → [{ id, corto,
   etapa, quitar_en, auto: true }] (quitar_en: una hora después de llegar a «En tu app»; la isla solo compara la hora). */
function progresoAuto_(pedidos, ahora) {
  var at = function (x) { return /^(detenido|decision)$/.test((x.etapa || {}).tono || ''); };
  return (pedidos || []).filter(function (x) {
    var act = Number(x.actualizado) || 0, e = x.etapa || {};
    if (at(x)) return act >= ahora - PROGRESO_AUTO_ATORADO_MS_;
    if (e.hecho) return act >= ahora - PROGRESO_QUEDA_MS_;
    return act >= ahora - PROGRESO_AUTO_MS_;
  }).sort(function (x, y) { return (at(y) - at(x)) || ((Number(y.actualizado) || 0) - (Number(x.actualizado) || 0)); })
    .slice(0, PROGRESO_AUTO_MAX_).map(function (x) {
      return { id: x.id, corto: x.corto, etapa: x.etapa, quitar_en: x.etapa && x.etapa.hecho ? (Number(x.actualizado) || ahora) + PROGRESO_QUEDA_MS_ : 0, auto: true };
    });
}

/* Los fijados del principal, vivos: marca cuándo llegó cada uno a «En tu app», le pone su quitar_en y quita los vistos o
   los que pasaron la hora. fij: [{ id, desde, listo, visto }]; etapas: { id: etapa }. Devuelve { fijados, cambio }. */
function progresoFijadosVivos_(fij, etapas, ahora) {
  var cambio = false, out = [];
  (Array.isArray(fij) ? fij : []).forEach(function (f) {
    if (!f || !f.id) { cambio = true; return; }
    var e = etapas[f.id], x = { id: String(f.id), desde: Number(f.desde) || ahora, listo: Number(f.listo) || 0, visto: !!f.visto };
    if (e && e.hecho && !x.listo) { x.listo = ahora; cambio = true; }
    if (e && !e.hecho && x.listo) { x.listo = 0; cambio = true; }   // volvió a moverse (otro cambio): sigue fijado
    x.quitar_en = x.listo ? x.listo + PROGRESO_QUEDA_MS_ : 0;
    if (x.visto && x.listo) { cambio = true; return; }
    if (x.quitar_en && ahora >= x.quitar_en) { cambio = true; return; }
    out.push(x);
  });
  return { fijados: out.slice(0, PROGRESO_FIJADOS_MAX_), cambio: cambio || out.length > PROGRESO_FIJADOS_MAX_ };
}

/* ── Lo que se le pregunta a GitHub (con caché: el cupo, como unir.js y paraclaude.js) ── */
function progresoPrsDe_(p) {
  var vistos = {};
  return (p.donde || []).map(function (d) { return /github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)/i.exec(String((d && d.url) || d || '')); })
    .filter(function (m) { if (!m || vistos[m[1] + m[2]]) return false; vistos[m[1] + m[2]] = 1; return true; })
    .slice(0, 3).map(function (m) { return { repo: m[1], numero: Number(m[2]) }; });
}
function progresoChecks_(repo, sha, pubMain) {
  if (!repo || !sha) return null;
  var c = CacheService.getScriptCache(), k = 'prog_ck_' + repo + '_' + sha, hc = c.get(k); if (hc) return JSON.parse(hc);
  var cr = paraClaudeGh_('/repos/' + repo + '/commits/' + sha + '/check-runs?per_page=100'); if (!cr) return null;
  var o = { total: 0, ok: 0, corriendo: 0, fallas: 0, falla: '', fin: 0, run: '' };
  (cr.check_runs || []).forEach(function (x) {
    /* En main solo cuenta lo que publica (Apps Script, Pages, TestFlight). Los bots de prueba corren después de unir
       y, si encuentran algo, abren su aviso: un «bots» en rojo no es que falló la publicación (Decisión 100). */
    if (pubMain && !PROGRESO_PUBLICA_.test(String(x.name || ''))) return;
    o.total++;
    if (x.status !== 'completed' || x.conclusion === 'action_required') o.corriendo++;
    else if (/^(success|skipped|neutral)$/.test(x.conclusion)) o.ok++;
    else { o.fallas++; if (!o.falla) o.falla = progresoCorto_(x.name, 50); }
    var f = x.completed_at ? new Date(x.completed_at).getTime() : 0; if (f > o.fin) o.fin = f;
    var mr = /\/actions\/runs\/(\d+)/.exec(String(x.details_url || ''));
    if (pubMain && mr && !o.run) o.run = mr[1];   // la corrida que publica; progresoBuild_ revisa que sea la de TestFlight
  });
  try { c.put(k, JSON.stringify(o), o.corriendo ? 30 : o.fallas ? 600 : 10800); } catch (e) {}
  return o;
}
function progresoBuild_(repo, run) {
  if (!run) return 0;
  var c = CacheService.getScriptCache(), k = 'prog_run_' + repo + '_' + run, hc = c.get(k); if (hc) return Number(hc) || 0;
  var j = paraClaudeGh_('/repos/' + repo + '/actions/runs/' + run);
  var n = j && /testflight/i.test(String(j.name || '') + ' ' + String(j.path || '')) ? Number(j.run_number) || 0 : 0;
  if (n) try { c.put(k, String(n), 21600); } catch (e) {}
  return n;
}
function progresoPr_(repo, numero) {
  var c = CacheService.getScriptCache(), k = 'prog_pr_' + repo + '_' + numero, hc = c.get(k), o = hc ? JSON.parse(hc) : null;
  if (!o) {
    var j = paraClaudeGh_('/repos/' + repo + '/pulls/' + numero); if (!j) return null;
    o = { repo: repo, numero: numero, estado: j.merged_at ? 'unido' : j.state === 'closed' ? 'cerrado' : 'abierto', borrador: !!j.draft,
      choque: j.mergeable_state === 'dirty', sha: (j.head && j.head.sha) || '', merge: j.merge_commit_sha || '', unido_ts: j.merged_at ? new Date(j.merged_at).getTime() : 0 };
    try { c.put(k, JSON.stringify(o), o.estado === 'abierto' ? 90 : 21600); } catch (e) {}
  }
  if (o.estado === 'abierto') o.checks = progresoChecks_(repo, o.sha, false);
  if (o.estado === 'unido') { o.pub = progresoChecks_(repo, o.merge, true); if (o.pub && o.pub.run) o.build = progresoBuild_(repo, o.pub.run); }
  return o;
}

/* La memoria de cada pedido (choques vistos y su historia), en las propiedades del script: PEDPROG_<id>. */
function progresoMemLeer_(id) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('PEDPROG_' + id) || 'null') || { c: {}, l: [] }; } catch (e) { return { c: {}, l: [] }; } }
function progresoMemGuardar_(id, m) { try { PropertiesService.getScriptProperties().setProperty('PEDPROG_' + id, JSON.stringify(m).slice(0, 8000)); } catch (e) { console.error('progresoMemGuardar_: ' + e); } }
/* Una vez al día se borra la memoria de lo que ya no está en la lista (las propiedades del script tienen tope). */
function progresoPodar_(vivos) {
  var c = CacheService.getScriptCache(); if (c.get('prog_poda')) return;
  try {
    c.put('prog_poda', '1', 86400);
    var pr = PropertiesService.getScriptProperties(), v = {}; vivos.forEach(function (id) { v['PEDPROG_' + id] = 1; });
    pr.getKeys().forEach(function (k) { if (/^PEDPROG_/.test(k) && !v[k]) pr.deleteProperty(k); });
  } catch (e) { console.error('progresoPodar_: ' + e); }
}
function progresoFijadosLeer_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('PROGRESO_FIJADOS') || '[]') || []; } catch (e) { return []; } }
function progresoFijadosGuardar_(l) { PropertiesService.getScriptProperties().setProperty('PROGRESO_FIJADOS', JSON.stringify(l || [])); }

/* Un pedido del registro con su etapa (y la memoria al día). */
/* ═══ LAS SECCIONES (Juan, 18-dic-2026; eligió B · Secciones en el banco pv:1u3ec78XrrteNLnx4LZgAcIB1_cah5h3J): «que se viera
   primero cuáles están trabajando y cuáles están en cola… que los tags realmente sean filtros… y ahí mismo poder tomar la
   decisión». Y: «quitar la parte de ver la unión de GitHub y el número… es un registro interno».
   Decisión 143 (docs/decisiones/143-progreso-por-secciones.md).
   · La cola sale de LA MISMA función que usa la cola de sesión: colaSesionOrden_ (colasesion.js), con sus constantes
     COLA_SESION_*. progresoCola_ la lee: lo elegible es «En cola» con su turno; lo que la cola salta porque alguien lo
     tiene (otra corrida, una sesión que lo tocó, ya pasado a Claude, un PR abierto) está trabajando; lo que salta por otra
     razón está frenado, con su motivo. Se lee el código (k) de colaSesionOrden_, nunca la frase. Un pedido que una sesión
     creó hace menos de 6 h está tomado, igual que en la cola de verdad (el Progreso dice lo mismo que la cola).
   · Un lugar es de Claudio de la app (Juan, 22-dic-2026: «9 de 3 lugares»): lo ocupa solo un pedido suyo que de verdad corre
     (progresoClaudio_), y nunca hay más ocupados que lugares (progresoOrdenar_). Decisión 155 (docs/decisiones/155-el-progreso-dice-la-verdad.md). Lo que lleva una sesión de Claude Code sale
     en «Trabajando ahora» sin lugar. Un proyecto de sesión pasado a Claudio (sesion «mp:<id>») y su pedido son el mismo
     trabajo (Decisión 149): sale una sola tarjeta, la del pedido.
   · progresoGrupo_ (pura) pone cada pedido en UNA sección: trabajando · cola · decision · frenada · lista, y dice si
     ocupa un lugar de verdad (lo que una sesión construye; las revisiones y la publicación las hacen los robots).
   · progresoOrdenar_ (pura): el orden de la pantalla, el lugar de lo que ocupa uno y el turno de la cola.
   · progresoAccion_ (pura): lo que Juan puede hacer ahí mismo, por los caminos que ya existen. Las preguntas y sus ids
     salen de regAccionDe_ (registro.js), la misma que arma las tarjetas del Centro de mando.
   · Los cambios de GitHub (prs) no viajan a la pantalla: solo con { cambios: true }, para el reporte «Cambios en vivo»
     (Centro de mando › Reportes, reportes.js). */
var PROGRESO_GRUPOS_ = ['trabajando', 'cola', 'decision', 'frenada', 'lista'];
var PROGRESO_TOMADO_ = { tomado: 1, pasado: 1, pr: 1 };   // los códigos de colaSesionOrden_ que dicen «alguien lo tiene»
var PROGRESO_OCUPA_ = { recibido: 1, analizando: 1, construyendo: 1, choco: 1, adaptando: 1, reintentando: 1 };
function progresoLugares_() { return typeof COLA_SESION_MAX_ === 'number' ? COLA_SESION_MAX_ : 3; }

/* Puro: la cola de sesión vista desde el Progreso. filas: las del registro (microFilasTodas_); prs: los PR abiertos
   (prsAbiertos_, los mismos que mira la cola). → { id: { c: cola|tomado|saltado, turno, por } } */
function progresoCola_(filas, ahora, prs) {
  var r = colaSesionOrden_(filas || [], ahora, prs || [], { repetirH: COLA_SESION_REPETIR_H_, chico: COLA_SESION_CHICO_ }), out = {};
  r.elegibles.forEach(function (m, i) { out[m.id] = { c: 'cola', turno: i + 1 }; });
  r.saltados.forEach(function (x) { out[x.id] = PROGRESO_TOMADO_[x.k] ? { c: 'tomado' } : { c: 'saltado', por: x.por }; });
  return out;
}
/* Puro: qué pasa de verdad con cada microproyecto de Claudio. pcs: las filas de ALMA_PARA_CLAUDE ({ id, estado, micro, salio });
   micros: microFilasTodas_ (su relevo). → { <micro>: { c: corre|sesion|espera|callado|fallo|nada, empezo, rama, turno, horas } }.
   corre: salió hace menos de CLAUDIO_RELEVO_VIVO_MS_ o su relevo está vivo · espera: «pendiente», con su turno (sale primero el
   más viejo) · callado: salió y ya pasó ese tiempo sin una nota · fallo: lo último fue un «No se pudo». */
function progresoClaudio_(pcs, micros, ahora) {
  var out = {}, num = function (x) { return Number(String(x.id).replace(/^pc/, '')) || 0; }, por = {};
  (pcs || []).forEach(function (x) { if (x.micro) (por[x.micro] = por[x.micro] || []).push(x); });
  /* Primero, quién lo tiene de verdad: el relevo vivo de la fila o de su pareja (Decisión 149). Un pc… es Claudio de la app; otro, una sesión. */
  if ((micros || []).some(function (m) { return claudioRelevoVivo_(m.relevo, ahora); })) micros.forEach(function (m) {
    var d = claudioRelevoDueno_(micros, m, ahora); if (!d) return;
    out[m.id] = /^pc\d+$/.test(String(d.relevo.quien)) ? { c: 'corre', empezo: true, rama: !!(d.relevo.rama || d.relevo.pr) } : { c: 'sesion' };
  });
  var esperan = [];
  Object.keys(por).forEach(function (id) {
    if (out[id]) return;
    var l = por[id].sort(function (a, b) { return num(a) - num(b); }), con = l.filter(function (x) { return x.estado === 'con Claude'; }), pend = l.filter(function (x) { return x.estado === 'pendiente'; });
    var salio = con.reduce(function (t, x) { return Math.max(t, Number(x.salio) || 0, num(x)); }, 0);
    if (salio && ahora - salio < CLAUDIO_RELEVO_VIVO_MS_) { out[id] = { c: 'corre', empezo: false }; return; }
    if (pend.length) { esperan.push({ id: id, t: num(pend[0]) }); return; }
    var ult = l[l.length - 1];
    out[id] = /^fallo/.test(ult.estado) ? { c: 'fallo' } : ult.estado === 'con Claude' ? { c: 'callado', horas: Math.floor((ahora - salio) / 3600000) } : { c: 'nada' };
  });
  esperan.sort(function (a, b) { return a.t - b.t; }).forEach(function (x, i) { out[x.id] = { c: 'espera', turno: i + 1 }; });
  return out;
}
/* Las filas de ALMA_PARA_CLAUDE que necesita progresoClaudio_ (las últimas 300, sin el texto del pedido, que pesa). null si no se pudo leer. */
function progresoClaudioFilas_() {
  try {
    var sh = ssAlma_().getSheetByName('ALMA_PARA_CLAUDE'), n = sh ? sh.getLastRow() : 0; if (n < 2) return [];
    var C = function (k) { return PARA_CLAUDE_CAB_.indexOf(k) + 1; }, ini = Math.max(2, n - 299), col = function (k, w) { return sh.getRange(ini, C(k), n - ini + 1, w || 1).getValues(); };
    var id = col('id'), est = col('estado'), a = C('micro'), fin = C('fecha_lector') - a, mic = col('micro', fin + 1);   // de micro a fecha_lector, de una vez
    return id.map(function (r, i) { return { id: String(r[0]), estado: String(est[i][0]), micro: String(mic[i][0]), salio: Number(mic[i][fin]) || 0 }; });
  } catch (e) { console.error('progreso pedidos: ' + e); return null; }
}
/* Puro: el pedido a Claudio de un proyecto (el suyo o el de su pareja «mp:»), o null si no es de Claudio o no se pudo leer. */
function progresoClaudioDe_(p, claudio, pareja) {
  if (!claudio) return null;
  var propio = claudio[p.id]; if (propio && /^(corre|sesion)$/.test(propio.c)) return propio;   // alguien lo tiene vivo ahora
  var id = p.origen === 'app_claudio' ? p.id : pareja[p.id];
  if (!id && !/^claud/i.test(String(p.quien_espera || ''))) return null;
  return (id && claudio[id]) || { c: 'nada' };
}
/* Puro. p: regVista_ (o {} en un trámite o un video). e: la etapa de progresoEtapa_. cola: lo de progresoCola_ para p.id; cl: lo de progresoClaudioDe_.
   → { g, motivo, ocupa, turno } */
function progresoGrupo_(p, e, cola, cl) {
  p = p || {}; e = e || {};
  if (e.tono === 'decision') return { g: 'decision', motivo: '' };
  if (e.tono === 'detenido') return { g: 'frenada', motivo: e.frase || '' };
  if (e.hecho) return { g: 'lista', motivo: '' };
  var app = p.origen === 'app_claudio', corre = app && (!cl || cl.c === 'corre');   // un lugar es solo de lo que Claudio de la app tiene corriendo
  if (e.k !== 'recibido' && !e.parte) return { g: 'trabajando', motivo: '', ocupa: !e.tramite && corre && !!PROGRESO_OCUPA_[e.k] };
  if (cl) {
    if (cl.c === 'sesion') return { g: 'trabajando', motivo: '', ocupa: false };
    if (cl.c === 'corre') return { g: 'trabajando', motivo: '', ocupa: corre };
    if (cl.c === 'espera') return { g: 'cola', motivo: '', turno: cl.turno };
    if (cl.c !== 'nada' || !cola) return { g: 'frenada', motivo: (PROGRESO_CLAUDIO_FRASE_[cl.c] || PROGRESO_CLAUDIO_FRASE_.nada) + (cl.horas ? ' en ' + (cl.horas < 48 ? cl.horas + ' h' : Math.floor(cl.horas / 24) + ' días') : '') };
  }
  if (cola && cola.c === 'cola') return { g: 'cola', motivo: '', turno: cola.turno };
  if (cola && cola.c === 'tomado') return { g: 'trabajando', motivo: '', ocupa: false };
  if (cola && cola.c === 'saltado') return { g: 'frenada', motivo: progresoCorto_('La cola lo salta: ' + cola.por, 120) };
  var q = String(p.quien_espera || '').toLowerCase();
  if (/^(claudio|claude|alma)/.test(q)) return { g: 'trabajando', motivo: '', ocupa: corre };
  if (/^juan/.test(q)) return { g: 'frenada', motivo: progresoCorto_('Espera algo de ti' + (p.que_falta ? ': ' + p.que_falta : ''), 120) };
  return { g: 'frenada', motivo: 'Nadie lo tiene asignado todavía' };
}
/* Puro: lo que Juan puede hacer ahí mismo, o null. Las preguntas y sus ids (pj: o mp:) salen de regAccionDe_. */
function progresoAccion_(p, e, extra) {
  p = p || {}; e = e || {}; extra = extra || {};
  var corto = function (t, n) { return progresoCorto_(t, n || 240); };
  if (extra.motion) return { tipo: 'reintentar', pregunta: corto(e.frase), id: p.id };
  if (extra.tramite) return e.tono === 'decision' && extra.tramite.te_toca ? { tipo: 'esfera', pregunta: corto(extra.tramite.te_toca.t), porque: corto(extra.tramite.te_toca.porque || '') } : null;
  if (e.tono !== 'decision' && e.tono !== 'detenido') return null;
  var ac = regAccionDe_(p), g = p.guion || {}, el = (p.anotaciones && p.anotaciones.eleccion) || {};
  var hecho = ac.tipo === 'desbloquear' ? { tipo: 'hecho', pregunta: corto(p.que_falta || 'Hay algo que solo tú puedes hacer'), porque: corto(ac.pasa), pasos: ac.pasos.slice(0, 6).map(function (x) { return corto(x, 160); }), url: ac.url, id: ac.rid } : null;
  if (e.tono === 'detenido') return hecho;
  var grupos = (g.opciones || []).filter(function (x) { return x && x.grupo && (x.opciones || []).length && !el[x.grupo]; }).slice(0, 3).map(function (x) {
    return { grupo: String(x.grupo), titulo: corto(x.titulo || '', 120), opciones: x.opciones.slice(0, 6).map(function (o) { return { k: String(o.k || ''), t: corto(o.t || '', 80) }; }) };
  });
  if (p.estado === 'por probar' && grupos.length) return { tipo: 'elegir', pregunta: grupos[0].titulo || corto(g.titulo || 'Elige tu opción'), porque: corto(g.intro || ''), grupos: grupos, proyecto_id: p.id, prueba: 'pr:' + p.id };
  if (ac.preguntas.length) {
    var q = ac.preguntas[0];
    return { tipo: q.o.length ? 'opciones' : 'texto', pregunta: corto(q.p || p.que_falta || 'Te toca decidir'), porque: corto(ac.pasa), opciones: q.o, recomendada: q.recomendada, id: q.id, quedan: ac.preguntas.length };
  }
  if (ac.tipo === 'revisar') return { tipo: 'opciones', pregunta: corto(p.que_falta || 'Revísalo y dime si sale así'), porque: corto(ac.pasa), opciones: ['Aprobado, sale así', 'Necesita cambios'], recomendada: '', url: ac.revisar, id: ac.rid, quedan: 1 };
  if (hecho) return hecho;
  return { tipo: 'texto', pregunta: corto(p.que_falta || 'Te toca decidir'), porque: corto(ac.pasa), id: ac.rid };
}
/* Puro: el orden de la pantalla (las secciones de PROGRESO_GRUPOS_), el lugar de lo que ocupa uno y el turno de la cola. */
function progresoOrdenar_(pedidos) {
  var pos = function (x) { var i = PROGRESO_GRUPOS_.indexOf(x.grupo); return i < 0 ? 9 : i; };
  var act = function (x) { return Number(x.actualizado) || 0; };
  var l = (pedidos || []).slice().sort(function (a, b) {
    return pos(a) - pos(b) || (a.grupo === 'cola' ? (a.turno || 0) - (b.turno || 0) : a.grupo === 'trabajando' ? (b.ocupa ? 1 : 0) - (a.ocupa ? 1 : 0) || act(b) - act(a) : act(b) - act(a));
  });
  /* Lugares y turnos seguidos, desde 1 y sin huecos, en el orden real (la cola completa siempre viene en la lista). */
  var n = 0, t = 0, tope = progresoLugares_();   // nunca más ocupados que lugares: lo que corre de más sale sin lugar
  l.forEach(function (x) { x.lugar = x.grupo === 'trabajando' && x.ocupa && n < tope ? ++n : 0; x.turno = x.grupo === 'cola' ? ++t : 0; delete x.ocupa; });
  return l;
}

function progresoDe_(p, cliente, ahora, cola, cl) {
  var mem = progresoMemLeer_(p.id), refs = progresoPrsDe_(p); if (!refs.length) refs = (progresoPublicado_(p) || { prs: [] }).prs;
  var prs = refs.map(function (x) { try { return progresoPr_(x.repo, x.numero); } catch (e) { return null; } }).filter(Boolean);
  /* Con un PR que GitHub no contestó, el pedido ya tiene su cambio: nunca vuelve a «Recibido» ni a la cola. */
  var e = progresoEtapa_(p, { prs: prs, choques: mem.c || {}, cliente: cliente, sinVer: refs.length - prs.length, claudio: cl, sesion: !!cola && cola.c === 'tomado' }, ahora);
  var log = progresoLog_(mem.l, e, ahora);
  if (JSON.stringify(log) !== JSON.stringify(mem.l) || JSON.stringify(e.choques) !== JSON.stringify(mem.c || {})) progresoMemGuardar_(p.id, { c: e.choques, l: log });
  var gr = progresoGrupo_(p, e, cola, cl);
  return { id: p.id, nombre: progresoCorto_(p.nombre, 70), corto: tituloEnCuatro_(p.nombre), ruta: p.ruta && p.ruta.texto || '', etapa: { k: e.k, t: e.t, rol: e.rol, quien: e.quien, n: e.n, tono: e.tono, frase: e.frase, hecho: e.hecho, desvio: e.desvio },
    grupo: gr.g, motivo: gr.motivo, ocupa: !!gr.ocupa, turno: gr.turno || 0, accion: progresoAccion_(p, e),
    log: log.map(function (x) { return { k: x[0], t: progresoEtapaDe_(x[0]).t, ts: x[1], frase: x[2] }; }), prs: prs.map(function (x) { return 'https://github.com/' + x.repo + '/pull/' + x.numero; }), actualizado: p.actualizado || 0 };
}

function progresoAdmin_(ses) {
  if (!ses) return null;
  var adm = vozWebAdmin_(ses);
  return adm && esAdminPrincipal_(adm) ? adm : null;
}
/* progreso_lista { solo_fijados?, build?, cargada?, cambios? } → { etapas, linea, roles, pedidos, fijados, grupos, lugares, usados, espera }.
   Con cambios: true cada pedido trae también sus cambios de GitHub (prs): solo el reporte «Cambios en vivo» lo pide. */
function progresoListaApi_(ses, b) {
  var adm = progresoAdmin_(ses); if (!adm) return { ok: false, error: 'El progreso de cada pedido es solo para el administrador principal.' };
  return progresoLista_(adm, b || {});
}
function progresoLista_(adm, b) {
  var ahora = Date.now(), cliente = { build: Number(b.build) || 0, cargada: Number(b.cargada) || 0 };
  var fij = progresoFijadosLeer_(), ids = {}; fij.forEach(function (f) { if (f && f.id) ids[f.id] = 1; });
  var todos = regLista_({ email: adm && adm.email, abiertos: false });
  var dia = ahora - 86400000, cand = {};
  progresoAutoCandidatos_(todos, ids, ahora).forEach(function (p) { cand[p.id] = 1; });   // la isla muestra sola el avance (Decisión 117)
  /* La cola primero: lo que está en cola entra siempre a la lista (si no, al cortar a los más nuevos se perdían los turnos 1, 2…). */
  var prsA = []; try { prsA = typeof prsAbiertos_ === 'function' ? prsAbiertos_() || [] : []; } catch (xp) { console.error('progreso prs: ' + xp); }
  var micros = [], cola = {}, claudio = null, pareja = {};
  try { micros = typeof microFilasTodas_ === 'function' ? microFilasTodas_() : []; cola = progresoCola_(micros, ahora, prsA); } catch (xc) { console.error('progreso cola: ' + xc); }
  try { var pcs = progresoClaudioFilas_(); claudio = pcs && progresoClaudio_(pcs, micros, ahora); } catch (xq) { console.error('progreso Claudio: ' + xq); }
  micros.forEach(function (m) { var mp = m.origen === 'sesion_claude_code' && /^mp:(.+)$/.exec(String(m.sesion || '')); if (mp) pareja[m.id] = mp[1]; });
  /* Los turnos de Claudio van antes que los de la cola de sesión: salen cada hora, y la cola cada 3. */
  var antes = Object.keys(claudio || {}).filter(function (k) { return claudio[k].c === 'espera'; }).length;
  Object.keys(cola).forEach(function (k) { if (cola[k].turno) cola[k].turno += antes; });
  /* El mismo trabajo no sale dos veces: con el pedido abierto, su proyecto de sesión no (salvo que esté fijado). */
  var abiertos = {}; todos.forEach(function (p) { if (p.origen === 'app_claudio' && p.estado !== 'archivado' && p.estado !== 'cerrado') abiertos[p.id] = 1; });
  todos = todos.filter(function (p) { return ids[p.id] || !abiertos[pareja[p.id]]; });
  var clDe = function (p) { return progresoClaudioDe_(p, claudio, pareja); };
  var enCola = function (p) { if (b.solo_fijados) return false; var x = clDe(p); return x ? /^(corre|sesion|espera)$/.test(x.c) : !!cola[p.id] && cola[p.id].c === 'cola'; };   // lo que corre y lo que espera turno entran siempre
  var l = todos.filter(function (p) {
    if (ids[p.id] || cand[p.id] || enCola(p)) return true;
    if (b.solo_fijados) return false;
    if (p.estado === 'archivado' || p.estado === 'cerrado') return false;
    return p.tipo !== 'hecho' || (Number(p.actualizado) || 0) > dia;
  }).sort(function (x, y) { return (enCola(y) ? 1 : 0) - (enCola(x) ? 1 : 0) || (Number(y.actualizado) || 0) - (Number(x.actualizado) || 0); });
  l = l.filter(enCola).concat(l.filter(function (p) { return !enCola(p); }).slice(0, Math.max(0, PROGRESO_LISTA_MAX_ - l.filter(enCola).length)));
  var pedidos = l.map(function (p) { return progresoDe_(p, cliente, ahora, cola[p.id], clDe(p)); }), etapas = {};
  /* Los trámites de Los 4 (Decisión 124): un pedido «tr:<pedido>» más, que se fija igual y la isla muestra solo. */
  var trs = []; try { trs = typeof tramitesRevisar_ === 'function' ? tramitesRevisar_() : []; } catch (xt) { console.error('progreso trámites: ' + xt); }
  trs.forEach(function (v) {
    var e = progresoEtapa_({}, { tramite: v }, ahora);
    if (!ids[v.id]) cand[v.id] = 1;
    pedidos.push({ id: v.id, nombre: progresoCorto_(v.que, 70), corto: typeof tituloEnCuatro_ === 'function' ? tituloEnCuatro_(v.que) : progresoCorto_(v.que, 28), ruta: 'Los 4 › Trámite',
      etapa: { k: e.k, t: e.t, rol: e.rol, quien: e.quien, n: e.n, tono: e.tono, frase: e.frase, hecho: e.hecho, desvio: false, tramite: true },
      grupo: progresoGrupo_({}, e).g, motivo: progresoGrupo_({}, e).motivo, accion: progresoAccion_({ id: v.id }, e, { tramite: v }),
      log: [], prs: [], actualizado: Number(v.mov) || 0, tramite: { pasos: v.pasos.map(function (x, i, l) { return { t: x.t, estado: x.estado, previo: x.previo, toca: x.toca, rol: x.rol || '', porque: progresoCorto_(x.porque, 140), trabaja: i === progresoTramiteTrabaja_(l) }; }), te_toca: v.te_toca, estado: v.estado, pedido: v.pedido, ahora: Number(v.ahora) || 0,
        isla: progresoPasosIsla_(v), hechos: Number(v.hechos) || 0, total: Number(v.total) || 0 } });
  });
  /* Los videos del Estudio de motion atorados: «mo:<id>», la isla los muestra solos y su línea de tiempo trae Reintentar. */
  var mos = []; try { mos = typeof motionAtorados_ === 'function' ? motionAtorados_(adm, ahora) : []; } catch (xm) { console.error('progreso videos: ' + xm); }
  mos.forEach(function (m) {
    var e = progresoEtapa_({}, { motion: m }, ahora), mid = 'mo:' + m.id;
    if (!ids[mid]) cand[mid] = 1;
    pedidos.push({ id: mid, nombre: progresoCorto_('Video · ' + m.titulo, 70), corto: typeof tituloEnCuatro_ === 'function' ? tituloEnCuatro_('Video ' + m.titulo) : progresoCorto_(m.titulo, 28), ruta: 'Estudio de motion',
      etapa: { k: e.k, t: e.t, rol: e.rol, quien: e.quien, n: e.n, tono: e.tono, frase: e.frase, hecho: false, desvio: false, motion: true },
      grupo: progresoGrupo_({}, e).g, motivo: progresoGrupo_({}, e).motivo, accion: progresoAccion_({ id: mid }, e, { motion: m }),
      log: [], prs: [], actualizado: Number(m.mov) || ahora, motion: { reintentar: true } });
  });
  pedidos = progresoOrdenar_(pedidos);
  /* Los cambios de GitHub son registro interno (Juan, 18-dic-2026): solo para el reporte «Cambios en vivo». */
  if (!b.cambios) pedidos.forEach(function (x) { delete x.prs; });
  pedidos.forEach(function (x) { etapas[x.id] = x.etapa; });
  var v = progresoFijadosVivos_(fij, etapas, ahora);
  if (v.cambio) progresoFijadosGuardar_(v.fijados);
  if (!b.solo_fijados) progresoPodar_(pedidos.map(function (x) { return x.id; }));
  var porId = {}; pedidos.forEach(function (x) { porId[x.id] = x; });
  var fijados = v.fijados.filter(function (f) { return porId[f.id]; }).map(function (f) { var x = porId[f.id]; return { id: f.id, corto: x.corto, etapa: x.etapa, quitar_en: f.quitar_en }; });
  pedidos.forEach(function (x) { x.fijado = !!fijados.some(function (f) { return f.id === x.id; }); });
  /* Después de los fijados, las que la isla muestra sola (no cuentan como fijadas: el botón Fijar sigue igual). */
  fijados = fijados.concat(progresoAuto_(pedidos.filter(function (x) { return cand[x.id] && !x.fijado; }), ahora)).slice(0, PROGRESO_FIJADOS_MAX_);
  /* Un trámite fijo lleva su línea (pasos, hechos y total reales): así la isla y la Actividad en vivo la dibujan con la app
     cerrada. Los pedidos normales no cambian (su línea de 7 sale de la etapa). Decisión 124 */
  fijados.forEach(function (f) { var x = porId[f.id]; if (x && x.tramite) { f.pasos = x.tramite.isla; f.hechos = x.tramite.hechos; f.total = x.tramite.total; } });
  /* Para quién es el banner de Los 4: su ciudad y sus temas, sin ningún texto (bannerpersona.js). Decisión 201 (docs/decisiones/201-fotos-y-banner-de-alma.md) */
  var ban = null; try { if (!b.solo_fijados && typeof bannerPersona_ === 'function') ban = bannerPersona_(adm, todos.map(function (p) { return p.nombre; })); } catch (xb) { console.error('progreso banner: ' + xb); }
  return { ok: true, banner: ban, ahora: ahora, etapas: PROGRESO_ETAPAS_, linea: PROGRESO_LINEA_, roles: PROGRESO_ROLES_, pedidos: b.solo_fijados ? pedidos.filter(function (x) { return x.fijado; }) : pedidos, fijados: fijados, max: PROGRESO_FIJADOS_MAX_, queda_ms: PROGRESO_QUEDA_MS_, grupos: PROGRESO_GRUPOS_, lugares: progresoLugares_(), usados: progresoUsados_(pedidos), espera: b.solo_fijados ? '' : progresoEspera_() };
}
/* Por qué lo nuevo no empieza, en una línea, o '' (claudioEsperaLinea_, claudiodonde.js). */
function progresoEspera_() {
  try { return typeof claudioEsperaLinea_ === 'function' ? claudioEsperaLinea_(claudioDondeEstado_('pedido', null), claudioPlanEnDuda_()) : ''; } catch (e) { console.error('progresoEspera_: ' + e); return ''; }
}
/* Puro. La línea del trámite para la isla y la Actividad en vivo (Juan, 29-dic-2026: «B · Línea de pasos», la isla se
   ensancha; antes, la píldora A). v: la vista de tramiteVista_ (la única que decide el estado de cada paso). → [{ e, r, t }] como mucho
   PROGRESO_PASOS_ISLA_MAX_: e es el estado en una letra (l listo · w trabaja ahora · 4 Los 4 por venir · t te toca ·
   a atorado), r el rol de Los 4 y t el paso en pocas palabras (la pantalla bloqueada los lista). Con más pasos, los que
   rodean al de ahora. t va corto: la Actividad en vivo pesa poco (4 KB) y la app solo lleva los del trámite que se ve.
   Decisión 124 (docs/decisiones/124-tramites-con-paso-previo.md) */
var PROGRESO_PASOS_ISLA_MAX_ = 8, PROGRESO_PASO_CORTO_ = 34, PROGRESO_PASOS_ISLA_LETRA_ = { listo: 'l', los4: '4', te_toca: 't', atorado: 'a' };
/* Puro y ÚNICO: cuál paso trabaja ahora (el punto grande que se mueve). El primero que tienen Los 4, salvo que antes haya
   un «te toca» o un atorado: entonces nadie trabaja y lo que sigue espera. -1 si nadie. La página y la app solo lo dibujan. */
function progresoTramiteTrabaja_(pasos) {
  for (var i = 0; i < (pasos || []).length; i++) {
    var e = pasos[i].estado;
    if (e === 'te_toca' || e === 'atorado') return -1;
    if (e === 'los4') return i;
  }
  return -1;
}
function progresoPasosIsla_(v) {
  var l = (v && v.pasos) || [], n = l.length, max = PROGRESO_PASOS_ISLA_MAX_, w = progresoTramiteTrabaja_(l);
  var desde = n > max ? Math.max(0, Math.min(n - max, (Number(v.ahora) || 0) - Math.floor(max / 2) + 1)) : 0;
  return l.slice(desde, desde + max).map(function (p, k) {
    return { e: desde + k === w ? 'w' : PROGRESO_PASOS_ISLA_LETRA_[p.estado] || '4', r: PROGRESO_ROLES_[p.rol] ? p.rol : 'coordinador', t: progresoCorto_(p.t || '', PROGRESO_PASO_CORTO_) };
  });
}
/* Puro: cuántos lugares están ocupados (los que tienen lugar). La página y la app solo lo leen (Decisión 143). */
function progresoUsados_(pedidos) {
  return (pedidos || []).filter(function (x) { return x.lugar > 0; }).length;
}
/* progreso_fijar { id, fijar } → fija o suelta un pedido en la Isla */
function progresoFijarApi_(ses, b) {
  var adm = progresoAdmin_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal.' };
  return progresoFijar_(b || {});
}
function progresoFijar_(b) {
  var id = String(b.id || '').trim(); if (!/^[\w:-]{3,40}$/.test(id)) return { ok: false, error: 'Falta el id del pedido.' };
  var l = progresoFijadosLeer_().filter(function (f) { return f && f.id !== id; });
  if (b.fijar !== false && b.fijar !== 'no') {
    if (l.length >= PROGRESO_FIJADOS_MAX_) return { ok: false, error: 'Ya hay ' + PROGRESO_FIJADOS_MAX_ + ' fijados en la Isla: suelta uno primero.' };
    l.push({ id: id, desde: Date.now(), listo: 0, visto: false });
  }
  progresoFijadosGuardar_(l);
  return { ok: true, fijados: l.map(function (f) { return f.id; }) };
}
/* progreso_reintentar { id: "mo:<id>" } → el Reintentar de un video atorado (motion.js · motionOtraVez_: lo ya hecho no se
   paga dos veces). Solo el principal. */
function progresoReintentarApi_(ses, b) {
  var adm = progresoAdmin_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal.' };
  var m = /^mo:([\w-]{3,40})$/.exec(String((b && b.id) || ''));
  if (!m) return { ok: false, error: 'Solo se reintenta un video atorado.' };
  return motionOtraVez_(m[1], false);
}
/* progreso_visto { id } → Juan tocó un fijado completado en la Isla: se quita (si no está completado, sigue fijado) */
function progresoVistoApi_(ses, b) {
  var adm = progresoAdmin_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal.' };
  var id = String((b && b.id) || ''), l = progresoFijadosLeer_(), quitado = false;
  l = l.filter(function (f) { if (f && f.id === id && f.listo) { quitado = true; return false; } return true; });
  if (quitado) progresoFijadosGuardar_(l);
  return { ok: true, quitado: quitado };
}
