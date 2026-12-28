/* Find by ALMA · la navegación ideal (specs/2026-12-17-navegacion-ideal). Con dobles, sin red:
   Decisión 097 (docs/decisiones/097-sitio-no-seguro-pide-permiso.md)
   1. Sitio seguro: UNA regla (sitioSeguro_) con los mismos casos que la app (alma-app Pruebas/NavegacionIdeal): oficial,
      autorizado, confiable y no seguro (sin https, IP, letras disfrazadas, se hace pasar por el gobierno, terminación de
      estafas, la @ escondida).
   2. El Plan del trámite: los pasos se limpian (sin «1.»), se cortan a 10, marcan lo que le toca a Juan (entrar, pagar,
      firmar, la cita), juzgan su sitio y se niegan con una clave o una tarjeta; la respuesta de la IA se lee del JSON.
   3. Empezar con el plan: el plan aprobado entra al contexto del pedido y un paso con tarjeta lo niega todo.
   4. Cancelar una tarea: se cierra solo esa («cancelado»), la otra sigue, sus pasos de pestaña se cancelan y en Tareas
      anteriores queda «Parada · La cancelaste.»; mientras corre trae cancelable.
   5. La pestaña de agente no abre un sitio no seguro sin el sí de Juan para ese sitio, y ese sí no sirve para tocar.
   6. Estático: cuatroApi_ tiene plan_tramite y cancelar_pedido; las reglas de Los 4 dicen oficiales primero.
   7. La lista de sitios peligrosos (Google, con un doble) y la de oficiales que crece (Decisión 180): sin llave quedan las
      reglas; un sitio en la lista de Google no se abre; solo se aprende lo https, sin riesgos y revisado limpio.
      Decisión 180 (docs/decisiones/180-lista-de-sitios-peligrosos.md)
   node .github/navegacion-ideal.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const T0 = 1766000000000;

function caja() {
  const props = {}, cache = {};
  const ctx = { console, JSON, String, Number, Object, Array, RegExp, Date, Math, isFinite, Error, encodeURIComponent, decodeURIComponent,
    CFG: { TZ: 'America/Guatemala', MODELO_CLASIFICADOR: 'chico' },
    Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10), base64EncodeWebSafe: s => Buffer.from(String(s)).toString('base64') },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; }, getProperties: () => props }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] == null ? null : cache[k], put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    conCandado_: fn => fn() };
  vm.createContext(ctx);
  ['cuatro.js', 'cuatrotareas.js', 'sitioseguro.js', 'tramiteplan.js', 'sesiones.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
  return ctx;
}
const c = caja();

/* 1 · Sitio seguro: los mismos casos que alma-app Pruebas/NavegacionIdeal/main.swift */
const CASOS = [
  ['https://sede.mjusticia.gob.es/es/tramites/nacionalidad', 'oficial'],
  ['https://www.agenciatributaria.gob.es/AEAT.sede/', 'oficial'],
  ['https://sede.agenciatributaria.es/', 'oficial'],
  ['https://www.irs.gov/', 'oficial'],
  ['https://www.gov.uk/apply-citizenship', 'oficial'],
  ['https://portal.sat.gob.gt/portal/', 'oficial'],
  ['https://examenes.cervantes.es/es/ccse', 'oficial'],
  ['https://www.google.com/search?q=hola', 'confiable'],
  ['https://es.wikipedia.org/wiki/Nacionalidad', 'confiable'],
  ['http://www.ejemplo.com/', 'no_seguro'],
  ['https://192.168.1.10/login', 'no_seguro'],
  ['https://xn--agenciatributaria-q2b.com/', 'no_seguro'],
  ['https://tramites-gob-es.com/nacionalidad', 'no_seguro'],
  ['https://nacionalidad-espanola.online/', 'no_seguro'],
  ['https://citas-extranjeria.xyz/', 'no_seguro'],
  ['https://www.seguridadsocial-ayuda.com/', 'no_seguro'],
  ['https://sede.gob.es@estafa.com/', 'no_seguro'],
  ['notadirección', 'no_seguro']
];
CASOS.forEach(([u, n]) => { const s = c.sitioSeguro_(u); ok(s.nivel === n, 'sitio: ' + u + ' → ' + n + (s.nivel === n ? '' : ' (salió ' + s.nivel + ': ' + s.riesgos.join(' ') + ')')); });
ok(c.sitioSeguro_('https://examenes.cervantes.es/').oficial === 'autorizado' && /nacionalidad/.test(c.sitioSeguro_('https://examenes.cervantes.es/').para), 'el Cervantes es autorizado para el examen de la nacionalidad');
ok(c.sitioSeguro_('http://sede.mjusticia.gob.es/').nivel === 'no_seguro', 'oficial pero sin https: no seguro (el candado manda)');
ok(c.sitioSeguro_('http://x.com/').riesgos.some(r => /candado/.test(r)), 'el riesgo se dice en simple («no tiene candado»)');
ok(/no es seguro/.test(c.sitioPermisoTexto_(c.sitioSeguro_('https://tramites-gob-es.com/'))) && /contraseñas, tarjetas/.test(c.sitioPermisoTexto_(c.sitioSeguro_('https://tramites-gob-es.com/'))), 'la pregunta a Juan dice el sitio, sus riesgos y qué no escribir');

/* 2 · El Plan del trámite */
const v = c.tramitePasos_([{ t: '1. Abrir la sede electrónica del Ministerio de Justicia', sitio: 'sede.mjusticia.gob.es' },
  '2) Entrar con Cl@ve o certificado digital', { t: 'Pagar la tasa 790 código 026', sitio: 'https://sede.agenciatributaria.gob.es/x' },
  { t: '- Subir los documentos', sitio: 'tramites-gob-es.com' }, { t: 'Ir a la jura ante el Registro Civil', toca: 'cita' }, 'ok']);
ok(v.ok && v.pasos.length === 5, 'los pasos se limpian y lo vacío o muy corto se va (5 de 6)');
ok(v.ok && v.pasos[0].t === 'Abrir la sede electrónica del Ministerio de Justicia' && v.pasos[0].nivel === 'oficial' && v.pasos[0].sitio === 'sede.mjusticia.gob.es', 'sin «1.» y la fuente oficial juzgada');
ok(v.ok && v.pasos[1].toca === 'login' && v.pasos[2].toca === 'pago' && v.pasos[4].toca === 'cita', 'lo que le toca a Juan se lee del texto (entrar, pagar) o viene dicho (la cita)');
ok(v.ok && v.pasos[2].sitio === 'sede.agenciatributaria.gob.es', 'el sitio es solo el dominio, sin la ruta');
ok(v.ok && v.pasos[3].nivel === 'no_seguro' && !!v.pasos[3].riesgo, 'un paso en un sitio no seguro queda marcado con su riesgo');
ok(!c.tramitePasos_(['Escribir la tarjeta 4111 1111 1111 1111 en el pago']).ok, 'un paso con una tarjeta se niega');
ok(!c.tramitePasos_(['Escribir mi contraseña en la sede']).ok, 'un paso con una contraseña se niega');
ok(!c.tramitePasos_([]).ok && !c.tramitePasos_('hola').ok, 'sin pasos: se niega');
ok(c.tramitePasos_(Array.from({ length: 14 }, (_, i) => 'Paso número ' + (i + 1))).pasos.length === 10, 'máximo 10 pasos');
const txt = c.tramitePlanTexto_(v.pasos);
ok(/^1\. Abrir la sede/.test(txt) && /oficial\)/.test(txt) && /te toca: pagar/.test(txt) && /NO SEGURO/.test(txt), 'el plan para el contexto: numerado, con la fuente oficial, lo de Juan y el aviso de sitio no seguro');
ok(c.tramiteLeer_({ content: [{ type: 'text', text: 'Aquí va:\n{"pasos":[{"t":"Abrir la sede","sitio":"sede.mjusticia.gob.es"}],"oficial":"sede.mjusticia.gob.es"}' }] }).pasos.length === 1, 'la respuesta de la IA se lee del primer JSON');
ok(c.tramiteLeer_({ content: [{ type: 'text', text: 'no sé' }] }) === null, 'sin JSON: null (la app dice que no pudo)');
ok(c.tramitePlanPedir_({ email: 'p@x.test' }, 'mi contraseña es 1234 para la nacionalidad').ok === false, 'el pedido del plan con una clave no llega a la IA');

/* 3 · Empezar con el plan (cuatroPaginaPedir_, con el lanzador de mentira) */
const SRC = leer('cuatrolanzar.js');
ok(/pg\.pasos != null\) \{ tp = tramitePasos_\(pg\.pasos\); if \(!tp\.ok\) return tp;/.test(SRC) && /Plan que Juan revisó y aprobó/.test(SRC), 'el plan aprobado pasa otra vez por tramitePasos_ y entra al contexto del pedido');
const L = caja(); vm.runInContext(SRC.replace(/function cuatroLanzarPedido_\(/, 'function cuatroLanzarPedidoReal_('), L, { filename: 'cuatrolanzar.js' });
let visto = null; L.cuatroLanzarPedido_ = (adm, objetivo, origen, opc) => { visto = { objetivo, opc }; return { ok: true, pedido: 'c4pX' }; };
const r1 = L.cuatroPaginaPedir_({ email: 'p@x.test' }, { modo: 'tarea', que: 'Quiero hacer el trámite de la nacionalidad española', pasos: v.pasos });
ok(r1.ok && visto && /Plan que Juan revisó y aprobó/.test(visto.opc.contexto) && /1\. Abrir la sede/.test(visto.opc.contexto), 'con pasos: el pedido sale con el plan en su contexto');
visto = null;
const r2 = L.cuatroPaginaPedir_({ email: 'p@x.test' }, { modo: 'tarea', que: 'Quiero hacer el trámite de la nacionalidad', pasos: ['Escribir la tarjeta 4111 1111 1111 1111'] });
ok(!r2.ok && visto === null, 'un plan con una tarjeta no lanza nada');
ok(/página oficial del paso 1/.test(SRC) && /primero la página oficial/.test(SRC), 'la regla de la tarea y las de Los 4 dicen oficiales primero');

/* 4 · Cancelar una tarea */
const topes = c.cuatroTopesDe_(() => null);
const e = c.cuatroNuevo_(); c.cuatroEncender_(e, T0, topes, 'P');
const pa = c.cuatroPedir_(e, T0, 'Hacer el trámite de la nacionalidad española por pasos', 'pagina');
c.cuatroPlanPoner_(e, T0, pa.pedido, { texto: 'El trámite', camino: 'navegador', partes: [{ rol: 'navegador', objetivo: 'Abrir la sede del trámite de la nacionalidad española' }] });
c.cuatroOcupar_(e, T0 + 1000);
const nav = e.agentes.navegador;
if (nav.pedido === pa.pedido && c.cuatroActivo_(nav)) c.cuatroEsperar_(e, T0 + 2000, 'navegador', { que: 'pagina', ref: 'ps-abc', nota: 'Leo la sede al volver' });
const pb = c.cuatroPedir_(e, T0 + 3000, 'Buscar el horario del museo de arqueología de Guatemala', 'chat');
const tr0 = c.cuatroTareas_(e, T0 + 4000, []);
ok(tr0.length === 2 && tr0.every(t => t.cancelable === true), 'mientras corre, cada tarea trae cancelable');
const cx = c.cuatroCancelarPedido_(e, T0 + 5000, pa.pedido, 'Principal');
ok(cx.ok && c.cuatroPedido_(e, pa.pedido).estado === 'cancelado', 'cancelar cierra esa tarea como «cancelado»');
ok(c.cuatroPedido_(e, pb.pedido).estado === 'en_curso', 'la otra tarea sigue');
ok(cx.cancelar.some(x => x.ref === 'ps-abc'), 'el paso de pestaña que esperaba se cancela en su carril');
ok(!c.cuatroActivo_(e.agentes.navegador) || e.agentes.navegador.pedido !== pa.pedido, 'nadie sigue trabajando en la tarea cancelada');
ok(!c.cuatroCancelarPedido_(e, T0 + 6000, pa.pedido, 'P').ok && !c.cuatroCancelarPedido_(e, T0 + 6000, 'nada', 'P').ok, 'cancelar dos veces o una que no existe: se niega en simple');
const tc = c.cuatroTareas_(e, T0 + 7000, cx.informes.map(i => Object.assign({}, i))).filter(t => t.id === pa.pedido)[0];
ok(tc && tc.quedo === 'parada' && tc.porque === 'La cancelaste.' && tc.accion === 'otra_vez' && tc.cancelable === false, 'en Tareas anteriores: Parada · La cancelaste. · Pedirla otra vez');

/* 5 · La pestaña de agente y el sitio no seguro */
const s = c.sesNuevo_();
const abrir = u => c.sesEncolar_(s, T0, 'navegador', { accion: 'abrir', datos: { url: u } }, null, 'ipad');
const n1 = abrir('https://tramites-gob-es.com/nacionalidad');
ok(!n1.ok && n1.inseguro && /no es seguro/.test(n1.error) && /pedir_permiso con sitio/.test(n1.error), 'un sitio no seguro no se abre y le dice al agente cómo pedir el sí');
const pp = c.sesPedirPermiso_(s, 'navegador', T0, { sitio: 'https://tramites-gob-es.com/nacionalidad' });
ok(pp.ok && pp.pedido.alcance === 'sitio:tramites-gob-es.com' && /gobierno/.test(pp.pedido.anuncio) && /¿Sigo\?/.test(pp.aviso), 'el agente pide el sí con el sitio y sus riesgos (los ve Juan en la tarjeta de permiso)');
ok(!c.sesPedirPermiso_(s, 'navegador', T0, { sitio: 'https://sede.mjusticia.gob.es/' }).ok, 'para un sitio seguro no se pide permiso');
c.sesPermiso_(s, 'navegador', T0 + 1000, true);
const n2 = abrir('https://tramites-gob-es.com/otra');
ok(n2.ok, 'con el sí de Juan para ese sitio, se abre');
s.roles.navegador.pasos = [];
s.roles.navegador.urls = { ipad: 'https://tramites-gob-es.com/otra' }; s.roles.navegador.url = 'https://tramites-gob-es.com/otra';
const t2 = c.sesEncolar_(s, T0 + 2000, 'navegador', { accion: 'tocar', datos: { numero: '3' } }, null, 'ipad');
ok(t2.ok && !s.roles.navegador.pasos[0].datos.confirmado, 'ese sí no sirve para tocar algo que paga, envía o borra');
s.roles.navegador.pasos = [];
ok(!abrir('https://citas-extranjeria.xyz/').ok, 'el sí vale solo para ese sitio');
ok(abrir('https://sede.mjusticia.gob.es/').ok, 'un sitio oficial se abre sin preguntar');

/* 6 · Estático */
const MOTOR = leer('cuatro.js');
ok(/b\.plan_tramite && typeof tramitePlanPedir_/.test(MOTOR) && /b\.cancelar_pedido/.test(MOTOR) && /hecho\.plan = r\.plan/.test(MOTOR), 'la app pide el plan y cancela una tarea por cuatroApi_ (solo el principal)');
ok(/sitioSeguroRed_\(\(paso\.datos/.test(leer('sesiones.js')), 'la pestaña de agente pasa por sitioSeguroRed_ (las reglas y la lista de Google) antes de abrir');
ok(/sitios_oficiales \|\| b\.quitar_oficial/.test(MOTOR), 'el principal ve y quita sitios de la lista que crece por cuatroApi_');
ok((leer('llaves.js').match(/GOOGLE_WEB_RISK_KEY/g) || []).length === 2, 'la llave de Google Web Risk se guarda desde Ajustes → Llaves y dice cómo conseguirla');
ok(/sitioPrevio_\(\{ accion: 'abrir', datos: \{ url: h\.url \} \}\);[\s\S]*?sesCon_\(/.test(leer('cuatrobase.js')), 'al volver a la Base también se pregunta antes del candado');
ok(!/safebrowsing\.googleapis/.test(leer('sitioseguro.js')), 'se usa Web Risk: Safe Browsing es solo para uso no comercial');

/* 7 · La lista de sitios peligrosos y la que crece (Decisión 180) */
function cajaRed(llave, malos) {
  const g = caja(); let llamadas = 0; g.pedidas = []; g.vidas = {};
  const cc = g.CacheService.getScriptCache(); g.CacheService = { getScriptCache: () => ({ get: cc.get, remove: cc.remove, put: (k, v, s) => { g.vidas[k] = s; cc.put(k, v); } }) };
  g.llave_ = n => n === 'GOOGLE_WEB_RISK_KEY' ? llave : '';
  g.Utilities.computeDigest = (a, s) => Array.from(Buffer.from(String(s))); g.Utilities.DigestAlgorithm = { MD5: 'md5' };
  g.Utilities.base64EncodeWebSafe = s => Buffer.from(typeof s === 'string' ? s : s).toString('base64');
  g.UrlFetchApp = { fetch: (u, o) => { llamadas++; g.pedidas.push({ u, o }); const url = new URL(u).searchParams.get('uri');
    if (malos === 'caido') throw new Error('sin red');
    const m = Object.keys(malos).find(k => url.indexOf(k) >= 0);
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify(m ? { threat: { threatTypes: [malos[m]], expireTime: new Date(Date.now() + 600000).toISOString() } } : {}) }; } };
  g.uf_ = (u, o) => g.UrlFetchApp.fetch(u, o);
  g.llamadas = () => llamadas;
  return g;
}
const sin = cajaRed('', {});
ok(sin.sitioSeguroRed_('https://es.wikipedia.org/').nivel === 'confiable' && sin.sitioSeguroRed_('https://es.wikipedia.org/').lista === 'sin_revisar' && sin.llamadas() === 0, 'sin llave: quedan las reglas de siempre y no se llama a Google');
ok(!sin.sitioOficialCandidato_('extranjeros.example.org', 'x').candidato && sin.sitioOficialAprender_('extranjeros.example.org', 'plan', 'x') === false && sin.sitioOficialesVer_().length === 0, 'sin llave no se propone ni se aprende ningún sitio oficial');
const red = cajaRed('k'.repeat(30), { 'cobro-rapido.com': 'SOCIAL_ENGINEERING', 'sede.ejemplo.gob.es': 'MALWARE' });
const mal = red.sitioSeguroRed_('https://cobro-rapido.com/pagar');
ok(mal.nivel === 'no_seguro' && mal.lista === 'peligroso' && /lista de sitios peligrosos/.test(mal.riesgos[0]) && /estafa/.test(mal.riesgos[0]), 'un sitio en la lista de Google es no seguro y su primer riesgo lo dice en simple');
ok(red.sitioSeguroRed_('https://sede.ejemplo.gob.es/').nivel === 'no_seguro', 'la lista de Google manda aunque el sitio sea oficial');
red.sitioSeguroRed_('https://cobro-rapido.com/pagar'); const n0 = red.llamadas();
red.sitioSeguroRed_('https://cobro-rapido.com/pagar');
ok(red.llamadas() === n0, 'la respuesta de Google se guarda un rato: la misma dirección no se pregunta dos veces');
const P1 = red.pedidas[0];
ok(/^https:\/\/webrisk\.googleapis\.com\/v1\/uris:search\?/.test(P1.u) && ['SOCIAL_ENGINEERING', 'MALWARE', 'UNWANTED_SOFTWARE'].every(x => new URL(P1.u).searchParams.getAll('threatTypes').includes(x)) && !P1.o.method, 'pregunta a Web Risk (uris:search, GET) por estafa, virus y programas no pedidos');
ok(P1.o.headers['X-Goog-Api-Key'] === 'k'.repeat(30) && P1.u.indexOf('kkkk') < 0, 'la llave va en la cabecera, nunca en la dirección');
const vm1 = Object.keys(red.vidas).filter(k => /^sgwr_/.test(k)).map(k => red.vidas[k]);
ok(vm1.every(s => s > 500 && s <= 600), 'un peligro se guarda solo hasta que Google dice (expireTime)');
ok(red.sitioPregunta_('https://ana:clave@Sitio.com/a/b?codigo=123#x') === 'https://sitio.com/a/b' && red.sitioPregunta_('https://sitio.com?token=1') === 'https://sitio.com/' && red.sitioPregunta_('nada') === '' && red.sitioPregunta_('ftp://sitio.com/a') === '', 'a Google le llega el sitio y la parte pública de la ruta: ni usuario, ni lo que va después de ? o #');
[ /* direcciones inventadas → lo único que se manda */
  ['https://testsafebrowsing.appspot.com/s/phishing.html', 'https://testsafebrowsing.appspot.com/s/phishing.html'],
  ['https://sitio.com/es/tramites/', 'https://sitio.com/es/tramites/'],
  ['https://sitio.com/docs/Zx81kQ/ver', 'https://sitio.com/docs/'],
  ['https://sitio.com/pago/4821', 'https://sitio.com/pago/'],
  ['https://sitio.com/lista/ana@ejemplo.com/ver', 'https://sitio.com/lista/'],
  ['https://sitio.com/inicio;jsessionid=abc', 'https://sitio.com/'],
  ['https://sitio.com/ver%3Fcodigo=abc', 'https://sitio.com/'],
  ['https://sitio.com%3Fcodigo=abc/x', 'https://sitio.com/x'],
  ['https://script.google.com/macros/s/AKfyInventado123/exec', 'https://script.google.com/macros/s/'],
  ['https://sitio.com/a//b', 'https://sitio.com/a/'],
  ['https://sitio.com/unapalabramuylargaquenoesunapalabra/x', 'https://sitio.com/']
].forEach(x => ok(red.sitioPregunta_(x[0]) === x[1], 'parte pública de la ruta: ' + x[0].replace('https://', '') + ' → ' + red.sitioPregunta_(x[0]).replace('https://', '')));
['reset', 'invite', 'verify', 'confirm', 'token', 'magic', 'perfil', 'profile', 'user', 'reserva', 'booking', 'reset-password', 'confirm.php'].forEach(p =>
  ok(red.sitioPregunta_('https://sitio.com/es/' + p + '/palabra') === 'https://sitio.com/es/', 'desde «' + p + '» no se manda nada'));
red.sitioSeguroRed_('https://cobro-rapido.com/pagar?codigo=9'); ok(red.llamadas() === n0 && red.pedidas.every(p => !/codigo/.test(p.u)), 'con otros datos después de ? es la misma pregunta');
const lleno = cajaRed('k'.repeat(30), {}); for (let i = 0; i < 760; i++) lleno.sitioPeligroso_('https://s' + i + '.com/');
ok(lleno.llamadas() === 750 && 750 * 4 * 31 < 100000 && lleno.sitioSeguroRed_('https://es.wikipedia.org/').nivel === 'confiable', 'con el tope de 6 horas no pasa de las 100,000 gratis al mes; pasado el tope quedan las reglas');
const fr = red.llamadas(); red.sesEncolar_(red.sesNuevo_(), T0, 'navegador', { accion: 'abrir', datos: { url: 'https://otra-nueva.com/' } }, null, 'ipad');
ok(red.llamadas() === fr, 'dentro del candado de la pestaña no se llama a Google: se lee lo guardado (sitioPrevio_ pregunta antes)');
red.sitioPrevio_({ accion: 'abrir', datos: { url: 'https://cobro-rapido.com/pagar' } });
const sr = red.sesNuevo_();
const nr = red.sesEncolar_(sr, T0, 'navegador', { accion: 'abrir', datos: { url: 'https://cobro-rapido.com/pagar' } }, null, 'ipad');
ok(!nr.ok && nr.inseguro && /lista de sitios peligrosos/.test(nr.error), 'la pestaña de agente no abre un sitio de la lista de Google');
const pr = red.sesPedirPermiso_(sr, 'navegador', T0, { sitio: 'https://cobro-rapido.com/pagar' });
ok(pr.ok && pr.pedido.alcance === 'sitio:cobro-rapido.com', 'si no hay otro, el agente pide el sí de Juan para ese sitio con el riesgo de Google');
ok(red.sitioOficialAprender_('inclusion-ejemplo.es', 'plan', 'pedir la ayuda') === false, 'un sitio que nadie propuso no entra a la lista');
const cand = red.sitioOficialCandidato_('https://www.inclusion-ejemplo.es/tramites', 'pedir la ayuda');
ok(cand.candidato && cand.nivel === 'confiable' && red.sitioOficialesVer_().length === 0, 'la página oficial que halla el plan queda propuesta, todavía sin entrar');
const pasoOf = red.tramitePasos_([{ t: 'Abrir la sede del trámite', sitio: 'inclusion-ejemplo.es' }]).pasos;
red.tramiteAprenderOficial_(pasoOf, 'otro trámite'); red.tramiteAprenderOficial_(pasoOf); red.tramiteAprenderOficial_([], 'pedir la ayuda');
ok(red.sitioOficialesVer_().length === 0, 'el «Empezar» de otro trámite, o sin ese paso, no lo aprende');
red.tramiteAprenderOficial_(pasoOf, 'pedir  la ayuda');
const ya = red.sitioSeguro_('https://inclusion-ejemplo.es/x');
ok(ya.nivel === 'oficial' && ya.oficial === 'aprendido' && red.sitioOficialesVer_().length === 1, 'al aprobar Juan el plan («Empezar») entra a la lista y cuenta como oficial');
ok(red.sitioSeguro_('https://cita.inclusion-ejemplo.es/').nivel === 'confiable', 'cuenta solo el sitio exacto, nunca sus subdominios');
red.sitioOficialCandidato_('inclusion-ejemplo.es', 'pedir la ayuda');
ok(red.sitioOficialAprender_('inclusion-ejemplo.es', 'plan', 'pedir la ayuda') === false && red.sitioOficialesVer_().length === 1, 'un sitio que ya está no se repite');
ok(!red.sitioOficialCandidato_('cobro-rapido.com', 'x').candidato && !red.sitioOficialCandidato_('tramites-gob-es.com', 'x').candidato, 'nunca se propone uno de la lista de Google ni uno que se hace pasar por el gobierno');
ok(['cita-previa.github.io', 'sites.google.com'].concat(['blogspot.com.es', 'netlify.com', 'duckdns.org', 'neocities.org', 'surge.sh', 'replit.app', 'ngrok-free.app', 'myshopify.com', 'surveymonkey.com', 't.co'].map(d => 'cita.' + d)).every(h => !red.sitioOficialCandidato_(h, 'x').candidato), 'nunca se propone un alojamiento compartido (github.io, google.com…)');
ok(!red.sitioCompartido_('sitio-t.co') && !red.sitioCompartido_('cont.co'), 't.co no atrapa a otros dominios');
/* El plan entero: la IA halla una página que nadie reconoce */
const plan = (g, sitios, of, que) => { g.CFG.MODELO_CLASIFICADOR = 'chico'; g.claudeTools_ = () => ({ content: [{ type: 'text', text: JSON.stringify({ pasos: sitios.map((s, i) => ({ t: 'Abrir la página ' + (i + 1), sitio: s })), oficial: of }) }] }); return g.tramitePlanPedir_({ email: 'a@ejemplo.com' }, que).plan; };
const gp = cajaRed('k'.repeat(30), {}), p1 = plan(gp, ['ayudas-ejemplo.es', 'otra-ejemplo.es'], 'ayudas-ejemplo.es', 'pedir la ayuda de vivienda');
ok(p1.oficial === '' && p1.oficial_propuesta === 'ayudas-ejemplo.es' && /^No reconozco ayudas-ejemplo\.es como página del gobierno\. Si tocas «Empezar», la recordaré como oficial; si no lo es, quita ese paso\./.test(p1.que_sigue), 'el plan la devuelve como propuesta, no como oficial, y se lo dice a Juan con su nombre');
gp.tramiteAprenderOficial_(gp.tramitePasos_(p1.pasos).pasos, p1.que);
ok(gp.sitioOficialesVer_().map(x => x.sitio).join() === 'ayudas-ejemplo.es', 'al empezar ese plan se aprende solo la propuesta, no los demás sitios de los pasos');
const p2 = plan(gp, ['sede.mjusticia.gob.es'], 'sede.mjusticia.gob.es', 'pedir la nacionalidad'), p3 = plan(gp, ['otra-ejemplo.es'], 'fuera-ejemplo.es', 'pedir otra cosa');
ok(p2.oficial === 'sede.mjusticia.gob.es' && !p2.oficial_propuesta && !/No reconozco/.test(p2.que_sigue), 'una página del gobierno sale como oficial, sin aviso');
ok(!p3.oficial && !p3.oficial_propuesta && !/No reconozco/.test(p3.que_sigue), 'una que no está en los pasos no se propone');
const cae = cajaRed('k'.repeat(30), 'caido');
ok(cae.sitioSeguroRed_('https://es.wikipedia.org/').nivel === 'confiable' && !cae.sitioOficialCandidato_('sede-ejemplo.es', 'x').candidato, 'si Google no contesta: quedan las reglas y no se propone nada');
const q = red.sitioOficialQuitar_('https://www.inclusion-ejemplo.es/tramites');
ok(q.ok && q.lista.length === 0 && red.sitioSeguro_('https://inclusion-ejemplo.es/x').nivel === 'confiable' && !red.sitioOficialQuitar_('nada.es').ok, 'el principal quita un sitio (con la dirección completa o el dominio) y deja de contar como oficial');
ok(!red.sitioOficialCandidato_('inclusion-ejemplo.es', 'x').candidato, 'un sitio que Juan quitó no vuelve a proponerse solo');
for (let i = 0; i < 120; i++) { red.CacheService.getScriptCache().put('sgcand_s' + i + '.es', red.sitioMarca_('x')); red.sitioOficialAprender_('s' + i + '.es', 'plan', 'x'); }
ok(red.sitioOficialesVer_().length === 80 && red.PropertiesService.getScriptProperties().getProperty('SITIO_OFICIALES_EXTRA').length < 9000, 'la lista tiene tope (80) y cabe en una propiedad');

process.exit(fallo);
