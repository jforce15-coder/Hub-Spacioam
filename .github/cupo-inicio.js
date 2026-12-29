/* Prueba con dobles de «el Modo inicio no gasta cupo en cada consulta» (apps-script/pendcache.js, pendientes.js,
   microproyectos.js, unir.js, js/sa-nav.js, alma/inicio.html), sin Google ni GitHub.
   24-nov-2026: Juan vio «Modo inicio» primero en Ajustes → cupo (3 549 en 24 h: hub · notificaciones 1 915 y
   hub · pendientes 1 815, plano también de madrugada). Cada consulta armaba la parte de Desarrollo y le preguntaba a
   GitHub por cada microproyecto unido de la semana (~120 por hora), y las dos acciones lo hacían a la vez. Revisa:
   1. (grafo) Ninguna lectura frecuente del inicio (pendientes, notificaciones, vivoLeer, dockLeer) llega a internet
      (uf_, ufAll_, UrlFetchApp) sin pasar por una puerta con caché (PUERTAS). Si falla: lee de una caché del Hub
      (pcDesarrollo_ o una nueva, agregada a PUERTAS con su porqué), nunca de internet en cada consulta.
   2. microTarjetas_ no le pregunta a GitHub por lo unido hace más de 3 h.
   3. Pendientes y Notificaciones comparten la parte de Desarrollo: se arma una vez por minuto como mucho (20 s si algo
      se publica); lo que cambia la marca vieja (pcSucio_(true)); lo de Alma (pcSucio_()) no la vuelve a pedir.
   4. «¿Cambió algo?»: la respuesta trae su huella v; con la misma v el Hub contesta { igual: true }; una tarjeta nueva
      cambia la huella y la hora sola no.
   5. La lista de cambios abiertos sale en UNA llamada (GraphQL) con su estado; si GitHub no la acepta, como antes
      (REST) y no se reintenta en 6 h.
   6. La app solo pregunta con la pantalla a la vista, espacia si nada cambia y manda su huella.
   node .github/cupo-inicio.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

/* ── 1 ── El grafo de llamadas: de cada acción frecuente a internet, solo a través de una puerta con caché. */
const LECTURAS = ['pendientes', 'notificaciones', 'vivoLeer', 'dockLeer', 'inicio'];
const PUERTAS = { pcDesarrollo_: 'Desarrollo compartido: una vez por minuto como mucho (pendcache.js)',
  inicioAreas_: 'las áreas del inicio, guardadas 20 s (pcRespuesta_, inicio.js); la IA solo clasifica lo nuevo, una vez' };
{
  const F = Object.create(null);
  for (const f of fs.readdirSync(DIR).filter(x => x.endsWith('.js'))) {
    const s = leer(f), re = /\nfunction ([A-Za-z0-9_$]+)\s*\(/g; let m;
    while ((m = re.exec(s))) {
      let i = s.indexOf('{', m.index + m[0].length - 1), n = 0, j = i;
      for (; j < s.length; j++) { if (s[j] === '{') n++; else if (s[j] === '}' && !--n) break; }
      F[m[1]] = s.slice(i, j + 1).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '').replace(/'(?:\\.|[^'\\\n])*'/g, "''").replace(/"(?:\\.|[^"\\\n])*"/g, '""');
    }
  }
  const RED = /\b(UrlFetchApp\.fetch(All)?|uf_|ufAll_)\s*\(/, E = Object.create(null);
  for (const n in F) { const ids = new Set(), r = /\b([A-Za-z0-9_$]+)\s*\(/g; let m; while ((m = r.exec(F[n]))) if (F[m[1]] && m[1] !== n) ids.add(m[1]); E[n] = [...ids]; }
  const COD = leer('Código.js');
  for (const a of LECTURAS) {
    const m = new RegExp("case '" + a + "': return json_\\(([A-Za-z0-9_]+)\\(").exec(COD);
    if (!m) { ok(false, '1 · no encontré la acción «' + a + '» en hubApi_'); continue; }
    const raiz = m[1], prev = Object.create(null), dist = { [raiz]: 0 }, cola = [raiz], malos = [];
    while (cola.length) {
      const n = cola.shift(); if (RED.test(F[n])) malos.push(n);
      if (dist[n] >= 6 || PUERTAS[n]) continue;
      for (const e of E[n]) if (!(e in dist)) { dist[e] = dist[n] + 1; prev[e] = n; cola.push(e); }
    }
    const camino = h => { const p = []; for (let x = h; x; x = prev[x]) p.unshift(x); return p.join(' > '); };
    ok(!malos.length, '1 · «' + a + '» (' + raiz + ') no va a internet en cada consulta' + (malos.length ? ': ' + camino(malos[0]) +
      '. Lee de una caché del Hub (pcDesarrollo_ o una nueva, en PUERTAS de .github/cupo-inicio.js con su porqué)' : ''));
  }
  ok(/pcDesarrollo_\(ses, adm\)/.test(F.pendItems_ || '') && !/paraClaudePendientes_\(/.test(F.pendItems_ || ''), '1 · pendItems_ lee Desarrollo de pcDesarrollo_, no de paraClaudePendientes_');
  ok(/case 'pendientesClaude':[^\n]*pcDesarrollo_\(/.test(COD), '1 · el botón viejo «pendientesClaude» también usa la parte compartida');
}

/* Caja de dobles: caché con vencimiento y reloj de mentira. */
function caja(extra) {
  let ahora = Date.parse('2026-11-24T15:00:00Z');
  const cache = {}, vence = {}, props = { GITHUB_PRS: 'tok' }, llamadas = { pcp: 0, info: [], fetch: [] };
  const vivo = k => k in cache && vence[k] > ahora;
  const C = {
    get: k => (vivo(k) ? cache[k] : null), put: (k, v, s) => { cache[k] = String(v); vence[k] = ahora + (s || 600) * 1000; },
    getAll: ks => { const r = {}; ks.forEach(k => { if (vivo(k)) r[k] = cache[k]; }); return r; },
    putAll: (m, s) => Object.keys(m).forEach(k => C.put(k, m[k], s)), remove: k => { delete cache[k]; }, removeAll: ks => ks.forEach(k => delete cache[k])
  };
  const DateF = function (...a) { return a.length ? new Date(...a) : new Date(ahora); };
  DateF.now = () => ahora; DateF.parse = Date.parse; DateF.UTC = Date.UTC; DateF.prototype = Date.prototype;
  const ctx = Object.assign({
    console: { log() {}, warn() {}, error() {} }, JSON, Date: DateF, Math, String, Number, Object, Array, RegExp, isNaN, Error, encodeURIComponent,
    CacheService: { getScriptCache: () => C },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    Utilities: { DigestAlgorithm: { MD5: 'md5' }, computeDigest: (a, s) => Array.from(crypto.createHash('md5').update(String(s)).digest()),
      base64EncodeWebSafe: b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'), sleep: ms => { ahora += ms; }, formatDate: () => '24 nov' },
    CFG: { TZ: 'America/Guatemala' }
  }, extra || {});
  ctx.celdaSegura_ = x => x; vm.createContext(ctx);
  return { ctx, cache, props, llamadas, mover: ms => { ahora += ms; } };
}

/* ── 2 ── microTarjetas_: lo unido hace más de 3 h no va a GitHub. */
{
  const H = 3600000, c = caja(), x = c.ctx, ahora = Date.parse('2026-11-24T15:00:00Z');
  vm.runInContext(leer('microproyectos.js'), x, { filename: 'microproyectos.js' });
  const micros = [];
  for (let i = 0; i < 120; i++) micros.push({ id: 'mpu' + i, nombre: 'Unido ' + i, estado: 'unido', pr: 'https://github.com/o/r/pull/' + (100 + i), unido: new Date(ahora - (4 + i) * H).toISOString(), actualizado: ahora - (4 + i) * H, ajustes: [] });
  micros.push({ id: 'mpr', nombre: 'Reciente', estado: 'unido', pr: 'https://github.com/o/r/pull/900', unido: new Date(ahora - 10 * 60000).toISOString(), actualizado: ahora - 10 * 60000, ajustes: [] });
  micros.push({ id: 'mpl', nombre: 'Listo', estado: 'listo para unir', pr: 'https://github.com/o/r/pull/901', unido: '', actualizado: ahora - 2 * H, ajustes: [] });
  Object.assign(x, {
    microAbiertos_: () => micros.map(m => Object.assign({}, m)), CLAUDE_MODELO_NIVEL_: {},
    paraClaudePrInfo_: u => { c.llamadas.info.push(u); return { url: u, repo: 'o/r', estado: /901$/.test(u) ? 'abierto' : 'unido', unido: new Date(ahora - H).toISOString(), sha: 's' }; },
    paraClaudeChecks_: () => ({ total: 3, ok: 3, corriendo: 0, fallas: 0 }), microUnido_() {}, microFinPr_() {}, microGuardar_() {}
  });
  const t = x.microTarjetas_({ email: 'juan@x' });
  ok(c.llamadas.info.length === 2, '2 · con 120 unidos viejos, 1 reciente y 1 listo, GitHub se consulta 2 veces (antes 122): ' + c.llamadas.info.length);
  ok(t.some(z => z.micro === 'mpl') && t.some(z => z.micro === 'mpr') && !t.some(z => /^mpu/.test(z.micro)), '2 · las tarjetas son las mismas: el reciente y el listo, sin los viejos');
}

/* ── 3 y 4 ── Desarrollo compartido y la huella. */
{
  const c = caja(), x = c.ctx;
  const JUAN = { email: 'juan@x', nombre: 'Juan', principal: true, tels: ['1'] };
  let lista = [{ id: 'mp:1', titulo: 'Algo', estado: 'trabajando', resumen: 'Claudio está trabajando en esto.', enlaces: [] }];
  const hoja = { getLastRow: () => 1, getLastColumn: () => 18, getRange: () => ({ getValues: () => [], setValues() {}, setValue() {} }), appendRow() {} };
  Object.assign(x, {
    hojaCrear_: () => hoja, paraClaudePrincipalSes_: () => JUAN, vozWebAdmin_: () => JUAN, vozNotificaciones_: () => ({ ok: true, lista: [] }),
    paraClaudePendientes_: () => { c.llamadas.pcp++; return { ok: true, lista: lista.map(p => Object.assign({}, p)) }; },
    vigTarjetas_: () => [], regTarjetas_: () => [], AREAS_: [{ k: 'proposito', n: 'Propósito' }], PEND_VENCE_H_: { aviso: 72, hecho: 24, atencion: 720 },
    pendVenceH_: () => 72, pendOpcionesDe_: () => [], vivoClave_: e => String(e).replace(/\W/g, ''),
    tituloValidar_: t => ({ ok: !!t, titulo: t }), tituloEnCuatro_: t => String(t || '')   // la regla del título vive en pruebaguiada.js
  });
  vm.runInContext(leer('proyectoruta.js') + '\n' + leer('pendcache.js') + '\n' + leer('pendientes.js'), x, { filename: 'proyectoruta.js+pendcache.js+pendientes.js' });
  const ses = { email: 'juan@x' };
  const n1 = x.notificacionesTodo_(ses), p1 = x.pendientesTodo_(ses);
  ok(c.llamadas.pcp === 1, '3 · Pendientes y Notificaciones juntas arman Desarrollo una sola vez: ' + c.llamadas.pcp);
  ok(n1.ok && n1.v && p1.ok && p1.v && n1.items.some(z => z.titulo === 'Algo'), '3 · las dos respuestas traen lo de Desarrollo y su huella v');
  const arm0 = c.llamadas.pcp, u1 = x.pendientesUltima_(ses);
  ok(u1.ok && u1.ultima > 0 && !u1.v && JSON.stringify(u1.atencion) === JSON.stringify(p1.atencion) && c.llamadas.pcp === arm0, '4 · la última lista (pendientesUltima_) sale entera, sin huella y sin armar nada (Decisión 199)');
  x.paraClaudePrincipalSes_ = () => null; ok(x.pendientesUltima_(ses).ok === false, '4 · la última lista, solo para el administrador principal'); x.paraClaudePrincipalSes_ = () => JUAN;
  { let mando = 0; const filas = x.pendFilas_, nota = x.uiNotaPendiente_, prom = x.promTarjetaRespondida_; x.uiNotaPendiente_ = () => ''; x.promTarjetaRespondida_ = () => { mando++; return { ok: true }; };
    x.pendFilas_ = () => [{ id: 'p1', origen: 'promesa', estado: 'resuelto', titulo: 'x' }, { id: 'p2', origen: 'promesa', estado: 'abierto', titulo: 'y' }];
    const ya = x.pendResponder_(ses, { id: 'p1', texto: 'Sí, mándalo' }), si = x.pendResponder_(ses, { id: 'p2', texto: 'Sí, mándalo' });
    ok(ya.ok === false && si.ok === true && mando === 1, '4 · una promesa ya resuelta no manda el mensaje otra vez; una abierta, sí');
    ok(x.pendientesUltima_(ses).ok === false, '4 · al contestar una tarjeta se borra la última lista');
    x.pendFilas_ = filas; x.uiNotaPendiente_ = nota; x.promTarjetaRespondida_ = prom; }
  c.mover(25000); x.pendientesTodo_(ses); x.notificacionesTodo_(ses);
  ok(c.llamadas.pcp === 1, '3 · dentro del minuto no se vuelve a armar (la respuesta venció a los 20 s, Desarrollo no)');
  const igual = x.pendientesTodo_(ses, p1.v);
  ok(igual.ok && igual.igual === true && igual.v === p1.v && !igual.atencion, '4 · con la misma huella el Hub contesta solo { igual: true }');
  c.mover(10000); x.pcSucio_();
  const p2 = x.pendientesTodo_(ses, p1.v);
  ok(c.llamadas.pcp === 1 && p2.igual === true, '4 · lo de Alma (pcSucio_()) rehace la respuesta sin pedir Desarrollo, y la hora sola no cambia la huella');
  lista = lista.concat([{ id: 'mp:2', titulo: 'Pregunta', estado: 'pregunta', resumen: '¿A o B?', enlaces: [] }]);
  x.pcSucio_(true);
  const p3 = x.pendientesTodo_(ses, p1.v);
  ok(c.llamadas.pcp === 2 && p3.ok && !p3.igual && p3.v !== p1.v && p3.atencion.some(z => z.titulo === 'Pregunta'), '3 · un cambio de Desarrollo (pcSucio_(true)) se ve en la próxima consulta, con huella nueva');
  c.mover(61000); x.pendientesTodo_(ses);
  ok(c.llamadas.pcp === 3, '3 · pasado el minuto se vuelve a armar (solo si alguien mira)');
  lista = [{ id: 'mp:3', titulo: 'Se publica', estado: 'publicando', resumen: 'Ya se unió.', enlaces: [] }]; x.pcSucio_(true); x.pendientesTodo_(ses);
  c.mover(21000); x.pcSucio_(); x.notificacionesTodo_(ses);
  ok(c.llamadas.pcp === 5, '3 · mientras algo se publica, Desarrollo dura 20 s (la barra avanza)');
  const pend = leer('pendientes.js');
  ok(/try \{ pcSucio_\(\); \} catch \(e\) \{\}[^\n]*\n?[^\n]*/.test(pend) && /appendRow\(celdaSegura_\(PEND_CAB_[^\n]*\n(?:[^\n]*\n){0,2}\s*try \{ pcSucio_\(\); \}/.test(pend), '3 · una tarjeta nueva marca vieja la respuesta (pendCrear_)');
  ok(/pcSucio_\(true\)/.test(leer('microproyectos.js')) && /pcSucio_\(true\)/.test(leer('paraclaude.js')) && /pcSucio_\(true\)/.test(leer('unir.js')) && /pcSucio_\(\)/.test(leer('voz.js')),
    '3 · lo que cambia Desarrollo (microproyecto, respuesta de Claudio, unir) y un aviso nuevo marcan vieja la respuesta');
}

/* ── 5 ── La lista de cambios abiertos en una llamada. */
{
  const corre = (gql) => {
    const c = caja(), x = c.ctx;
    const pr = (n, extra) => Object.assign({ number: n, title: 'PR ' + n, url: 'https://github.com/o/Hub-Spacioam/pull/' + n, createdAt: '2026-11-24', isDraft: false, mergeable: 'MERGEABLE',
      repository: { nameWithOwner: 'o/Hub-Spacioam' }, commits: { nodes: [{ commit: { oid: 's' + n, statusCheckRollup: { contexts: { nodes: [{ __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'SUCCESS' }] } } } }] } }, extra || {});
    const roll = nodes => ({ commits: { nodes: [{ commit: { oid: 'x', statusCheckRollup: { contexts: { nodes } } } }] } });
    const nodos = [pr(1), pr(2, { mergeable: 'CONFLICTING' }), pr(3, roll([{ __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'FAILURE' }])),
      pr(4, roll([{ __typename: 'CheckRun', status: 'IN_PROGRESS', conclusion: null }, { __typename: 'StatusContext', state: 'SUCCESS' }])), pr(5, { isDraft: true })];
    Object.assign(x, {
      cupoIntervalo_: () => 3, paraClaudeChecks_: () => ({ total: 1, ok: 1, corriendo: 0, fallas: 0 }),
      uf_: (url, o) => {
        c.llamadas.fetch.push(url);
        if (/graphql$/.test(url)) return { getResponseCode: () => gql, getContentText: () => gql === 200 ? JSON.stringify({ data: { search: { nodes: nodos } } }) : '{"message":"no"}' };
        if (/search\/issues/.test(url)) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ items: [1, 2].map(n => ({ number: n, title: 'PR ' + n, html_url: 'https://github.com/o/Hub-Spacioam/pull/' + n, repository_url: 'https://api.github.com/repos/o/Hub-Spacioam', created_at: '' })) }) };
        return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ draft: false, mergeable: true, head: { sha: 'h' } }) };
      }
    });
    vm.runInContext(leer('unir.js'), x, { filename: 'unir.js' });
    return { c, x, l: x.prsAbiertos_(false) };
  };
  const a = corre(200), est = {}; (a.l || []).forEach(p => { est[p.numero] = p.estado; });
  ok(a.c.llamadas.fetch.length === 1 && a.l.length === 5, '5 · 5 cambios abiertos en UNA llamada (antes 1 + 3 por PR = 16): ' + a.c.llamadas.fetch.length);
  ok(est[1] === 'listo' && est[2] === 'choque' && est[3] === 'fallo' && est[4] === 'revisando' && est[5] === 'borrador', '5 · cada uno con su estado: listo, choque, fallo, revisando, borrador');
  a.x.prsAbiertos_(false);
  ok(a.c.llamadas.fetch.length === 1, '5 · la lista queda en caché (CUPO_PRS_MIN)');
  const b = corre(401);
  ok(b.l && b.l.length === 2 && b.c.cache.prs_gql_no === '1', '5 · si GitHub no acepta la consulta, se pide como antes y no se reintenta en 6 h');
}

/* ── 6 ── La app: pantalla a la vista, espaciar si nada cambia y mandar la huella. */
{
  const nav = fs.readFileSync(path.join(RAIZ, 'js', 'sa-nav.js'), 'utf8'), ini = fs.readFileSync(path.join(RAIZ, 'alma', 'inicio.html'), 'utf8'), cli = fs.readFileSync(path.join(RAIZ, 'js', 'alma-client.js'), 'utf8');
  const cuerpo = n => { const i = nav.indexOf('function ' + n + '('); return i < 0 ? '' : nav.slice(i, nav.indexOf('\n  }', i)); };
  ok(/if \(d\.hidden\)/.test(cuerpo('pendCargar')) && /if \(d\.hidden\)/.test(cuerpo('notiCargar')), '6 · Pendientes y Notificaciones no preguntan con la pantalla oculta');
  ok(/sondeoCada\("pend"\)/.test(cuerpo('pendCargar')) && /sondeoCada\("noti"\)/.test(cuerpo('notiCargar')) && !/90000/.test(cuerpo('pendCargar')), '6 · el intervalo sale de sondeoCada (60 s usando la app; más espaciado si nada cambia y nadie toca)');
  ok(/visibilitychange[^\n]*sondeoDespierta/.test(nav) && /pointerdown/.test(nav), '6 · al volver a la pantalla o tocarla, lo viejo se pide ya');
  ok(/conHuella\("pend", ALMA\.pendientes\)/.test(ini) && /conHuella\("noti", ALMA\.notificaciones\)/.test(ini), '6 · el inicio manda la huella de lo último que llegó');
  ok(/pendientes: function \(v\)/.test(cli) && /notificaciones: function \(v\)/.test(cli), '6 · alma-client manda { v }');
}

process.exit(fallo);
