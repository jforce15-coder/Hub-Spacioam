/* Progreso de cada pedido (apps-script/progreso.js; Decisión 100 (docs/decisiones/100-progreso-de-cada-pedido.md); Juan, 17-dic-2026: la línea de tiempo con Los 4 como
   los puntos de cada etapa y «Fijar en la Isla»). Con dobles, sin red ni Google:
   1. LA FUNCIÓN ÚNICA progresoEtapa_ da cada una de las 12 etapas desde el registro y GitHub, con quién de Los 4 la hace:
      el Coordinador recibe, analiza y te pregunta; el Buscador construye; el Revisor prueba y repara; el Navegador une,
      publica y lo lleva a tu app.
   2. El choque: chocó (mergeable_state dirty) → adaptando (push nuevo, sin revisiones) → reintentando (revisiones
      nuevas) → probando, y la memoria del choque se olvida al pasar.
   3. Varios PRs: manda el menos avanzado; uno detenido detiene el pedido; ya unido, manda GitHub (no la pregunta vieja).
   4. Fijar en la Isla: como mucho 5; al llegar a «En tu app» se marca la hora y quitar_en es una hora después; tocarlo
      (visto) lo quita solo si ya está completado; pasada la hora se quita solo.
   5. progresoLista_ con dobles del registro y de GitHub: trae la etapa, la historia y los fijados con su quitar_en. En
      main solo cuenta lo que publica (un «bots» en rojo no detiene) y la versión de la app sale de la corrida de TestFlight.
   6. Estático (dobles): nadie más calcula la etapa (los nombres de las etapas solo viven en progreso.js; la página, la
      isla y la app los leen del Hub), las acciones existen, el glosario tiene sus entradas y la página no habla de
      porcentajes ni de «barra de progreso» (entrada «Pedido en órbita»).
   node .github/progreso.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const T0 = 1797500000000, MIN = 60000, H = 3600000;

/* Dobles de Google y del Hub */
const PROPS = {}, CACHE = {}, GH = {};
let LISTA = [];
const ctx = { console, JSON, String, Number, Object, Array, RegExp, Date, Math, isFinite, Error,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in PROPS ? PROPS[k] : null), setProperty: (k, v) => { PROPS[k] = String(v); }, deleteProperty: k => { delete PROPS[k]; }, getKeys: () => Object.keys(PROPS) }) },
  CacheService: { getScriptCache: () => ({ get: k => (k in CACHE ? CACHE[k] : null), put: (k, v) => { CACHE[k] = v; } }) },
  paraClaudeGh_: ruta => (ruta in GH ? JSON.parse(JSON.stringify(GH[ruta])) : null),
  regLista_: () => JSON.parse(JSON.stringify(LISTA)),
  tituloEnCuatro_: t => String(t).split(/\s+/).slice(0, 4).join(' '),
  vozWebAdmin_: () => ({ email: 'principal@ejemplo.test', principal: true }), esAdminPrincipal_: a => !!a && a.principal };
vm.createContext(ctx);
vm.runInContext(leer('progreso.js'), ctx, { filename: 'progreso.js' });
/* La cola de sesión (colasesion.js: colaSesionOrden_ y sus constantes) y regAccionDe_ (registro.js), las de verdad */
vm.runInContext(leer('colasesion.js'), ctx, { filename: 'colasesion.js' });
vm.runInContext(leer('claudiorelevo.js'), ctx, { filename: 'claudiorelevo.js' });
/* La hoja ALMA_PARA_CLAUDE de mentira: PCS son sus filas */
let PCS = [];
ctx.PARA_CLAUDE_CAB_ = ['id', 'estado', 'micro', 'nivel', 'lector', 'fecha_lector'];
ctx.ssAlma_ = () => ({ getSheetByName: () => ({ getLastRow: () => PCS.length + 1, getRange: (f, co, n, w) => ({ getValues: () => PCS.slice(f - 2, f - 2 + n).map(x => ctx.PARA_CLAUDE_CAB_.slice(co - 1, co - 1 + w).map(k => x[k] || '')) }) }) });
{ const R = leer('registro.js'), fn = (nombre) => { const i = R.indexOf('function ' + nombre + '('); let n = 0, k = R.indexOf('{', i); for (; k < R.length; k++) { if (R[k] === '{') n++; else if (R[k] === '}' && --n === 0) break; } return R.slice(i, k + 1); };
  const linea = (re) => (re.exec(R) || [''])[0];
  vm.runInContext([linea(/^var REG_ORIGEN_APP_[^\n]*/m), linea(/^var REG_SI_SUELTO_[^\n]*/m), 'var RSEG_HORAS_ = 12;', fn('regAccionDe_'), fn('regIdParte_'), fn('regNorm_'), fn('regResponder_')].join('\n'), ctx, { filename: 'registro.js' }); }
const c = ctx;

/* Un proyecto del registro (regVista_), sin datos reales */
const P = (o) => Object.assign({ id: 'pj1', nombre: 'Botón de ejemplo más claro', origen: 'sesion_claude_code', estado: 'en trabajo', quien_espera: 'sesión', que_falta: '', donde: [], kit: null, guion: null, anotaciones: null, accion: null, ruta: { texto: 'Alma App › Ejemplo' }, tipo: 'en marcha', actualizado: T0 }, o || {});
const PR = (o) => Object.assign({ repo: 'jforce15-coder/Hub-Spacioam', numero: 10, estado: 'abierto', borrador: false, choque: false, sha: 'a1', checks: null, pub: null, build: 0, unido_ts: 0 }, o || {});
const ck = (total, ok, corriendo, fallas, falla) => ({ total, ok, corriendo, fallas, falla: falla || '', fin: T0 });
const et = (p, h, t) => c.progresoEtapa_(p, h || {}, t || T0);

/* 1. Las 12 etapas */
{
  let e = et(P());
  ok(e.k === 'recibido' && e.rol === 'coordinador' && e.n === 0 && e.tono === 'curso', 'recibido: el Coordinador, primer punto');
  e = et(P({ kit: { id: 'construir', fase: 'planear' } }));
  ok(e.k === 'analizando' && e.rol === 'coordinador' && e.n === 1, 'analizando: la fase del kit, el Coordinador');
  e = et(P({ kit: { id: 'construir', fase: 'construir' } }));
  ok(e.k === 'construyendo' && e.rol === 'buscador' && e.n === 2, 'construyendo: el Buscador');
  e = et(P(), { prs: [PR({ checks: ck(0, 0, 0, 0) })] });
  ok(e.k === 'construyendo' && e.rol === 'buscador', 'PR abierto sin revisiones todavía: construyendo');
  e = et(P(), { prs: [PR({ checks: ck(5, 2, 3, 0) })] });
  ok(e.k === 'probando' && e.rol === 'revisor' && e.n === 3 && /2 de 5/.test(e.frase) && !/%/.test(e.frase), 'probando: el Revisor, «2 de 5» y nunca un porcentaje');
  e = et(P(), { prs: [PR({ checks: ck(5, 5, 0, 0) })] });
  ok(e.k === 'probando' && /falta publicarlo/.test(e.frase), 'todas en verde: falta publicarlo');
  e = et(P(), { prs: [PR({ choque: true, checks: ck(5, 5, 0, 0) })] });
  ok(e.k === 'choco' && e.rol === 'revisor' && e.tono === 'desvio' && e.desvio && e.n === 3, 'chocó: el Revisor repara, en ámbar (desvío)');
  e = et(P({ estado: 'espera a Juan', que_falta: 'Elegir el color' }));
  ok(e.k === 'decision' && e.rol === 'coordinador' && e.tono === 'decision' && e.n === 0 && e.frase === 'Elegir el color', 'espera tu decisión: el Coordinador, lila, en el lugar donde se quedó');
  e = et(P({ estado: 'por probar', guion: { opciones: [{ grupo: 'forma' }] } }));
  ok(e.k === 'decision', 'una prueba de elegir sin elegir: espera tu decisión');
  e = et(P({ estado: 'por probar', guion: { opciones: [{ grupo: 'forma' }] }, anotaciones: { eleccion: { forma: { k: 'B' } } } }));
  ok(e.k !== 'decision', 'ya elegida: no espera a Juan');
  e = et(P(), { prs: [PR({ checks: ck(5, 3, 0, 2, 'Probar Tema') })] });
  ok(e.k === 'detenido' && e.tono === 'detenido' && e.rol === 'revisor' && /Probar Tema/.test(e.frase), 'detenido: la revisión que falló, con su nombre');
  e = et(P({ estado: 'bloqueado', que_falta: 'Falta la llave en Ajustes' }));
  ok(e.k === 'detenido' && e.rol === 'coordinador' && /Bloqueado/.test(e.frase), 'bloqueado: detenido con el Coordinador');
  ok(et(P({ estado: 'en pausa' })).frase === 'En pausa' && et(P({ estado: 'espera externa' })).k === 'detenido', 'en pausa y espera externa: detenido');
  e = et(P(), { prs: [PR({ estado: 'unido', unido_ts: T0 - MIN, pub: ck(2, 1, 1, 0) })] });
  ok(e.k === 'unido' && e.rol === 'navegador' && e.n === 4, 'unido: el Navegador une');
  e = et(P(), { prs: [PR({ estado: 'unido', unido_ts: T0 - 3 * MIN, pub: Object.assign(ck(2, 2, 0, 0), { fin: T0 - MIN }) })] });
  ok(e.k === 'publicado' && e.rol === 'navegador' && e.n === 5, 'publicado: Pages y Apps Script en verde');
  e = et(P(), { prs: [PR({ estado: 'unido', unido_ts: T0 - 3 * MIN, pub: Object.assign(ck(2, 2, 0, 0), { fin: T0 - MIN }) })], cliente: { cargada: T0 } });
  ok(e.k === 'en_app' && e.hecho && e.tono === 'listo' && e.n === 6, 'en tu app: la página se cargó después de publicarse');
  e = et(P(), { prs: [PR({ estado: 'unido', unido_ts: T0 - 30 * MIN, pub: Object.assign(ck(2, 2, 0, 0), { fin: T0 - 20 * MIN }) })] });
  ok(e.k === 'en_app', 'pasados los 10 min de Pages: en tu app');
  const app = { repo: 'jforce15-coder/alma-app', estado: 'unido', unido_ts: T0 - 40 * MIN, pub: ck(1, 1, 0, 0), build: 812 };
  ok(et(P(), { prs: [PR(app)] }).k === 'publicado' && /812/.test(et(P(), { prs: [PR(app)] }).frase), 'la app en TestFlight: publicado con su versión');
  ok(et(P(), { prs: [PR(app)], cliente: { build: 811 } }).k === 'publicado', 'la app con una versión anterior: todavía no');
  ok(et(P(), { prs: [PR(app)], cliente: { build: 812 } }).k === 'en_app', 'la app con esa versión o una mayor: en tu app');
  e = et(P(), { prs: [PR({ estado: 'unido', unido_ts: T0 - 3 * MIN, pub: ck(2, 1, 0, 1, 'Publicar Apps Script') })] });
  ok(e.k === 'detenido' && /Publicar Apps Script/.test(e.frase) && e.n === 4, 'falló al publicar: detenido en Unido, con su nombre');
  ok(et(P(), { prs: [PR({ estado: 'cerrado' })] }).k === 'detenido', 'cerrado sin unir: detenido');
  ok(c.PROGRESO_ETAPAS_.length === 12 && c.PROGRESO_LINEA_.length === 7, '12 etapas y una línea de 7 puntos');
  const quien = {}; c.PROGRESO_ETAPAS_.forEach(x => { quien[x.rol] = 1; });
  ok(['coordinador', 'buscador', 'navegador', 'revisor'].every(r => quien[r]), 'Los 4 tienen su etapa (siempre un coordinador, uno que repara y otro que une)');
}

/* 2. El choque y su memoria */
{
  let h = { prs: [PR({ sha: 'a1', choque: true })], choques: {} };
  let e = et(P(), h);
  ok(e.k === 'choco' && e.choques['jforce15-coder/Hub-Spacioam#10'] === 'a1', 'chocó: se recuerda el sha');
  h = { prs: [PR({ sha: 'b2', checks: ck(0, 0, 0, 0) })], choques: e.choques };
  e = et(P(), h);
  ok(e.k === 'adaptando' && e.tono === 'desvio', 'push nuevo sin revisiones: adaptando');
  h = { prs: [PR({ sha: 'b2', checks: ck(4, 1, 3, 0) })], choques: e.choques };
  e = et(P(), h);
  ok(e.k === 'reintentando' && /otra vez/.test(e.frase), 'revisiones nuevas: reintentando');
  h = { prs: [PR({ sha: 'b2', checks: ck(4, 4, 0, 0) })], choques: e.choques };
  e = et(P(), h);
  ok(e.k === 'probando' && !Object.keys(e.choques).length, 'en verde: vuelve a la línea y olvida el choque');
}

/* 3. Varios PRs y lo que manda */
{
  let e = et(P(), { prs: [PR({ estado: 'unido', unido_ts: T0 - 30 * MIN, pub: ck(2, 2, 0, 0) }), PR({ repo: 'jforce15-coder/alma-app', numero: 5, checks: ck(3, 1, 2, 0) })] });
  ok(e.k === 'probando', 'Hub unido y app probando: manda la app (el menos avanzado)');
  e = et(P(), { prs: [PR({ checks: ck(3, 3, 0, 0) }), PR({ numero: 11, checks: ck(3, 2, 0, 1, 'Revisar') })] });
  ok(e.k === 'detenido', 'uno detenido detiene el pedido');
  e = et(P({ estado: 'espera a Juan', que_falta: 'Elegir' }), { prs: [PR({ estado: 'unido', unido_ts: T0 - 30 * MIN, pub: ck(2, 2, 0, 0) })] });
  ok(e.k === 'publicado', 'ya unido: manda GitHub (publicado), no la pregunta vieja');
  e = et(P({ estado: 'espera a Juan', que_falta: 'Elegir' }), { prs: [PR({ checks: ck(3, 1, 2, 0) })] });
  ok(e.k === 'decision' && e.n === 3, 'PR abierto y espera a Juan: espera tu decisión, en Probando');
}

/* 4. Fijar en la Isla */
{
  Object.keys(PROPS).forEach(k => delete PROPS[k]);
  for (let i = 1; i <= 5; i++) ok(c.progresoFijar_({ id: 'pj' + i, fijar: true }).ok, 'fijar pj' + i);
  ok(!c.progresoFijar_({ id: 'pj6', fijar: true }).ok, 'el sexto no: como mucho 5');
  ok(c.progresoFijar_({ id: 'pj5', fijar: false }).fijados.length === 4, 'soltar uno');
  const fij = JSON.parse(PROPS.PROGRESO_FIJADOS);
  let v = c.progresoFijadosVivos_(fij, { pj1: { hecho: true }, pj2: { hecho: false } }, T0);
  const f1 = v.fijados.find(x => x.id === 'pj1');
  ok(v.cambio && f1.listo === T0 && f1.quitar_en === T0 + H, 'al llegar a En tu app: su hora y quitar_en una hora después');
  ok(v.fijados.find(x => x.id === 'pj2').quitar_en === 0, 'lo que sigue en curso no tiene hora de quitarse');
  let v2 = c.progresoFijadosVivos_(v.fijados, { pj1: { hecho: true } }, T0 + H - 1);
  ok(v2.fijados.some(x => x.id === 'pj1'), 'un minuto antes de la hora: sigue');
  v2 = c.progresoFijadosVivos_(v.fijados, { pj1: { hecho: true } }, T0 + H);
  ok(!v2.fijados.some(x => x.id === 'pj1') && v2.cambio, 'a la hora sin revisar: se quita solo');
  v2 = c.progresoFijadosVivos_(v.fijados.map(x => Object.assign({}, x, { visto: true })), { pj1: { hecho: true }, pj2: { hecho: false } }, T0 + 1);
  ok(!v2.fijados.some(x => x.id === 'pj1') && v2.fijados.some(x => x.id === 'pj2'), 'tocarlo lo quita si ya está completado; si no, sigue');
  v2 = c.progresoFijadosVivos_(v.fijados, { pj1: { hecho: false } }, T0 + 5 * MIN);
  ok(v2.fijados.find(x => x.id === 'pj1').quitar_en === 0, 'volvió a moverse (otro cambio): sigue fijado sin hora');
}

/* 5. progresoLista_ con dobles del registro y de GitHub */
{
  Object.keys(PROPS).forEach(k => delete PROPS[k]); Object.keys(CACHE).forEach(k => delete CACHE[k]);
  LISTA = [P({ id: 'pjA', nombre: 'Colores del calendario', donde: [{ url: 'https://github.com/jforce15-coder/Hub-Spacioam/pull/42' }], actualizado: T0 }),
    P({ id: 'pjB', nombre: 'Pantalla de pagos ordenada', estado: 'espera a Juan', que_falta: 'Elegir la forma', actualizado: Date.now() - MIN }),   // la lista usa la hora de verdad (Decisión 117: lo de las últimas 24 h)
    P({ id: 'pjZ', nombre: 'Viejo archivado', estado: 'archivado', actualizado: T0 - 9 * H })];
  GH['/repos/jforce15-coder/Hub-Spacioam/pulls/42'] = { state: 'open', draft: false, mergeable_state: 'dirty', head: { sha: 'c3' }, merged_at: null };
  GH['/repos/jforce15-coder/Hub-Spacioam/commits/c3/check-runs?per_page=100'] = { check_runs: [{ name: 'estandares', status: 'completed', conclusion: 'success', completed_at: new Date(T0).toISOString() }] };
  c.progresoFijar_({ id: 'pjA', fijar: true });
  const r = c.progresoListaApi_({ ses: 1 }, {});
  ok(r.ok && r.pedidos.length === 2 && !r.pedidos.some(x => x.id === 'pjZ'), 'la lista: sin lo archivado');
  const a = r.pedidos.find(x => x.id === 'pjA');
  ok(a.etapa.k === 'choco' && a.etapa.quien === 'Revisor' && a.fijado && !('prs' in a), 'el pedido con PR: chocó, el Revisor, fijado y sin su cambio de GitHub a la vista (Decisión 143)');
  const rc = c.progresoListaApi_({ ses: 1 }, { cambios: true });
  ok(rc.pedidos.find(x => x.id === 'pjA').prs[0].endsWith('/pull/42'), 'Decisión 143 · con cambios (el reporte «Cambios por pedido») sí llega el enlace');
  ok(r.grupos.join() === 'trabajando,cola,decision,frenada,lista' && r.lugares === 3, 'Decisión 143 · las secciones y los lugares viajan con la respuesta');
  ok(r.pedidos[0].grupo === 'trabajando' && r.pedidos[0].lugar === 0 && r.usados === 0 && r.pedidos[1].grupo === 'decision', 'Decisión 143 · primero lo que trabaja (lo de una sesión, sin lugar: Decisión 155) y luego lo que te espera');
  ok(r.pedidos.find(x => x.id === 'pjB').accion.tipo === 'texto' && r.pedidos.find(x => x.id === 'pjB').accion.id === 'pj:pjB', 'Decisión 143 · lo que te espera trae cómo contestarlo ahí mismo (pj:)');
  ok(a.log.length === 1 && a.log[0].k === 'choco', 'su historia empieza');
  ok(JSON.parse(PROPS.PEDPROG_pjA).c['jforce15-coder/Hub-Spacioam#42'] === 'c3', 'la memoria del choque queda guardada');
  ok(r.fijados[0].id === 'pjA' && !r.fijados[0].auto && r.fijados[0].quitar_en === 0 && r.fijados[0].etapa.k === 'choco', 'los fijados con su etapa y sin hora de quitarse');
  ok(r.fijados.length === 2 && r.fijados[1].id === 'pjB' && r.fijados[1].auto && !r.pedidos.find(x => x.id === 'pjB').fijado, 'Decisión 117 · después de los fijados, la isla muestra sola la que espera a Juan (sin contarla como fijada)');
  const s = c.progresoListaApi_({ ses: 1 }, { solo_fijados: true });
  ok(s.fijados.length === 2 && s.fijados[1].auto && s.pedidos.length === 1, 'Decisión 117 · con solo_fijados (la isla) también llegan las automáticas');
  ok(r.etapas.length === 12 && r.linea.length === 7 && r.max === 5, 'la tabla de etapas y la línea viajan con la respuesta (nadie la copia)');
  ok(r.pedidos.find(x => x.id === 'pjB').etapa.k === 'decision', 'el otro espera tu decisión');
  ok(!c.progresoListaApi_(null, {}).ok, 'sin sesión: nada');
}

/* 5c. La isla muestra sola el avance (progresoAuto_, Decisión 117): atoradas primero, lo que se mueve ahora y lo recién
   llegado a tu app; como mucho 3; lo viejo y quieto no sale. */
{
  const E = (k, tono, hecho) => ({ k, tono, hecho: !!hecho });
  const L = [
    { id: 'a1', corto: 'Uno', etapa: E('construyendo', 'curso'), actualizado: T0 - 10 * MIN },
    { id: 'a2', corto: 'Dos', etapa: E('detenido', 'detenido'), actualizado: T0 - 20 * H },
    { id: 'a3', corto: 'Tres', etapa: E('en_app', 'listo', true), actualizado: T0 - 30 * MIN },
    { id: 'a4', corto: 'Cuatro', etapa: E('en_app', 'listo', true), actualizado: T0 - 2 * H },
    { id: 'a5', corto: 'Cinco', etapa: E('probando', 'curso'), actualizado: T0 - 5 * H }];
  const r = c.progresoAuto_(L, T0);
  ok(r.length === 3 && r[0].id === 'a2' && r.every(x => x.auto), 'la atorada va primero y como mucho 3');
  ok(!r.some(x => x.id === 'a4' || x.id === 'a5'), 'lo que llegó a tu app hace más de una hora o no se mueve hace 3 h no sale');
  const t = r.find(x => x.id === 'a3');
  ok(t && t.quitar_en === T0 - 30 * MIN + H && r.find(x => x.id === 'a1').quitar_en === 0, 'lo que llegó a tu app se quita solo a la hora (la isla solo compara la hora)');
  const cand = c.progresoAutoCandidatos_([P({ id: 'b1', actualizado: T0 }), P({ id: 'b2', estado: 'archivado', actualizado: T0 }), P({ id: 'b3', actualizado: T0 - 25 * H }), P({ id: 'b4', actualizado: T0 })], { b4: 1 }, T0);
  ok(cand.length === 1 && cand[0].id === 'b1', 'candidatas: abiertas, de las últimas 24 h y no fijadas');
}

/* 5d. Un video del Estudio de motion atorado (45 min sin noticias) sale solo en la isla como «Atorado», y su Reintentar
   llama a motionOtraVez_ (Decisión 117; antes se marcaba «atascado» y no le llegaba a nadie). */
{
  Object.keys(PROPS).forEach(k => delete PROPS[k]);
  LISTA = []; let otra = '';
  c.motionAtorados_ = () => [{ id: 'mv1', titulo: 'Reel de ejemplo', mov: Date.now() - MIN }];
  c.motionOtraVez_ = (id) => { otra = id; return { ok: true }; };
  const r = c.progresoListaApi_({ ses: 1 }, { solo_fijados: true });
  const f = r.fijados.find(x => x.id === 'mo:mv1');
  ok(f && f.auto && f.etapa.k === 'detenido' && f.etapa.t === 'Atorado' && f.etapa.motion, 'el video atorado sale solo en la isla como «Atorado»');
  const l = c.progresoListaApi_({ ses: 1 }, {}).pedidos.find(x => x.id === 'mo:mv1');
  ok(l && l.motion && l.motion.reintentar && /45 min/.test(l.etapa.frase), 'su línea de tiempo dice por qué y trae Reintentar');
  ok(c.progresoReintentarApi_({ ses: 1 }, { id: 'mo:mv1' }).ok && otra === 'mv1', 'Reintentar vuelve a pedir el mismo video (motionOtraVez_)');
  ok(!c.progresoReintentarApi_({ ses: 1 }, { id: 'pjA' }).ok && !c.progresoReintentarApi_(null, { id: 'mo:mv1' }).ok, 'solo un video y solo el principal');
  delete c.motionAtorados_; delete c.motionOtraVez_;
}

/* 5e. Un trámite de Los 4 en la isla (Decisión 124; Juan, 18-dic-2026: la píldora A con su línea al estilo de Progreso):
   su fijado lleva sus pasos (como mucho 8, una letra por estado) y sus hechos y total reales; un pedido normal no. */
{
  Object.keys(PROPS).forEach(k => delete PROPS[k]);
  LISTA = [P({ id: 'pjN', nombre: 'Un pedido normal', actualizado: Date.now() - MIN })];
  const pasos = ['Antecedentes', 'Partida', 'Cita', 'Pagar tasa', 'Entregar'].map((t, i) => ({ i, t, estado: i < 2 ? 'listo' : i === 2 ? 'atorado' : 'los4', rol: i ? 'navegador' : 'buscador', porque: i === 2 ? 'La página de citas no abre' : '' }));
  c.tramitesRevisar_ = () => [{ id: 'tr:c4x', pedido: 'c4x', que: 'Trámite de ejemplo', pasos, estado: 'atorado', ahora: 2, hechos: 2, total: 5, te_toca: null, mov: Date.now() - MIN }];
  c.progresoFijar_({ id: 'pjN', fijar: true });
  const r = c.progresoListaApi_({ ses: 1 }, { solo_fijados: true });
  const ft = r.fijados.find(x => x.id === 'tr:c4x'), fn = r.fijados.find(x => x.id === 'pjN');
  ok(ft && ft.pasos.length === 5 && ft.pasos.map(p => p.e).join('') === 'lla44' && ft.hechos === 2 && ft.total === 5, 'el trámite en la isla lleva su línea: un punto por paso (l listo · a atorado · 4 Los 4 que espera) y sus hechos reales');
  ok(fn && !('pasos' in fn), 'un pedido normal no cambia: su línea de 7 sale de la etapa');
  const lt = c.progresoListaApi_({ ses: 1 }, {}).pedidos.find(x => x.id === 'tr:c4x');
  ok(lt && lt.tramite.pasos[2].porque === 'La página de citas no abre' && lt.tramite.pasos[1].rol === 'navegador' && lt.tramite.ahora === 2 && !lt.tramite.pasos.some(p => p.trabaja), 'la hoja del trámite trae cada paso con su rol y, el atorado, su porqué (tras él nadie trabaja)');
  /* La página y la píldora solo dibujan (alma/progreso.html, js/progreso-isla.js) */
  const PG = fs.readFileSync(path.join(__dirname, '..', 'alma', 'progreso.html'), 'utf8'), PI = fs.readFileSync(path.join(__dirname, '..', 'js', 'progreso-isla.js'), 'utf8');
  ok(/x\.trabaja\) return \{ c: "ahora"/.test(PG) && !/"los4"\) prim = /.test(PG), 'la página dibuja el que trabaja con lo que manda el Hub (no lo calcula)');
  ok(/tramite_ya: \{ pedido: p\.tramite\.pedido, paso: p\.tramite\.te_toca\.i \}/.test(PG) && /#det-tramite-ya/.test(PG), '«Ya lo hice» del trámite va por cuatro · tramite_ya y vuelve a encenderse si el Hub falla');
  ok(/e\.tramite && e\.tono === "detenido" \? ROJO/.test(PI), 'la píldora de un trámite atorado sale roja');
  delete c.tramitesRevisar_;
}

/* 5b. En main solo cuenta lo que publica: un «bots» en rojo después de unir no es «falló al publicar»; la app toma su
   versión de la corrida de TestFlight aunque el trabajo se llame «app». */
{
  Object.keys(CACHE).forEach(k => delete CACHE[k]);
  const fin = new Date(T0).toISOString(), url = n => 'https://github.com/x/y/actions/runs/' + n + '/job/1';
  GH['/repos/jforce15-coder/Hub-Spacioam/pulls/77'] = { state: 'closed', draft: false, head: { sha: 'h7' }, merge_commit_sha: 'm7', merged_at: new Date(T0 - H).toISOString() };
  GH['/repos/jforce15-coder/Hub-Spacioam/commits/m7/check-runs?per_page=100'] = { check_runs: [
    { name: 'publicar', status: 'completed', conclusion: 'success', completed_at: fin, details_url: url(5) },
    { name: 'deploy', status: 'completed', conclusion: 'success', completed_at: fin, details_url: url(6) },
    { name: 'bots', status: 'completed', conclusion: 'failure', completed_at: fin, details_url: url(7) },
    { name: 'robot', status: 'completed', conclusion: 'success', completed_at: fin, details_url: url(8) }] };
  const h = c.progresoPr_('jforce15-coder/Hub-Spacioam', 77);
  ok(h.pub.total === 2 && !h.pub.fallas, 'en main solo cuentan publicar y Pages; los bots de después no');
  ok(et(P(), { prs: [h] }, T0 + H).k === 'en_app', 'con los bots en rojo, el cambio igual llega a tu app');
  GH['/repos/jforce15-coder/alma-app/pulls/9'] = { state: 'closed', draft: false, head: { sha: 'a9' }, merge_commit_sha: 'n9', merged_at: new Date(T0 - H).toISOString() };
  GH['/repos/jforce15-coder/alma-app/commits/n9/check-runs?per_page=100'] = { check_runs: [
    { name: 'app', status: 'completed', conclusion: 'success', completed_at: fin, details_url: url(321) },
    { name: 'procesado', status: 'completed', conclusion: 'success', completed_at: fin, details_url: url(321) }] };
  GH['/repos/jforce15-coder/alma-app/actions/runs/321'] = { name: 'TestFlight', path: '.github/workflows/testflight.yml', run_number: 515 };
  const a = c.progresoPr_('jforce15-coder/alma-app', 9);
  ok(a.build === 515, 'la app: la versión sale de la corrida de TestFlight (el trabajo se llama «app»)');
  ok(et(P(), { prs: [a], cliente: { build: 514 } }, T0).k === 'publicado' && et(P(), { prs: [a], cliente: { build: 515 } }, T0).k === 'en_app', 'en TestFlight hasta que tu app tenga esa versión');
  GH['/repos/jforce15-coder/alma-app/actions/runs/322'] = { name: 'Revisar', run_number: 9 };
  ok(c.progresoBuild_('jforce15-coder/alma-app', '322') === 0, 'una corrida que no es TestFlight no da versión');
}

/* 7. Las secciones (Decisión 143 (docs/decisiones/143-progreso-por-secciones.md)): trabajando · cola · decision · frenada · lista, con lugar, turno y la acción */
{
  const g = (p, h, cola, cl) => c.progresoGrupo_(p, et(p, Object.assign({ claudio: cl, sesion: !!cola && cola.c === 'tomado' }, h)), cola, cl), APP = (o) => P(Object.assign({ origen: 'app_claudio', quien_espera: 'Claudio', que_falta: 'Claudio está trabajando' }, o || {}));
  /* La cola sale de colaSesionOrden_ (la misma de la cola de sesión) */
  const F = (id, o) => Object.assign({ id, nombre: 'P ' + id, origen: 'sesion_claude_code', estado: 'en trabajo', quien_espera: 'sesión', sesion: '', donde: '', que_falta: 'Hacer algo bastante largo que no es un pedido chico para nada, con varias pantallas y su evidencia completa en el PR y en el banco de prueba para que Juan lo vea sin abrir nada más', actualizado: T0 - 50 * H, ajustes: [{ de: 'sesion', ts: T0 - 30 * H, texto: 'Creado.' }] }, o);
  const cola = c.progresoCola_([F('viejo', { actualizado: T0 - 90 * H }), F('chico', { que_falta: 'Quitar un texto' }), F('nuevo', { actualizado: T0 - 10 * H }),
    F('tocado', { ajustes: [{ de: 'sesion', ts: T0 - H, texto: 'Empecé el banco' }] }), F('pago', { que_falta: 'Falta el pago de la tarjeta' }), F('mp', { sesion: 'mp:x1' })], T0);
  ok(cola.chico.turno === 1 && cola.viejo.turno === 2 && cola.nuevo.turno === 3, 'la cola en el orden de la cola de sesión: chicos primero y luego el más viejo');
  const cr2 = c.progresoCola_([F('recien', { ajustes: [{ de: 'sesion', ts: T0, texto: 'Creado.' }] })], T0 + H);
  ok(cr2.recien.c === 'tomado', 'lo que una sesión creó hace menos de 6 h está tomado, igual que en la cola de verdad (sin reglas propias)');
  const cpr = c.progresoCola_([F('conpr', { donde: 'https://github.com/x/y/pull/7' })], T0, [{ url: 'https://github.com/x/y/pull/7', titulo: 'Algo' }]);
  ok(cpr.conpr.c === 'tomado', 'con los PR abiertos: el que tiene uno está tomado (se leen los códigos, no la frase)');
  ok(cola.tocado.c === 'tomado' && cola.mp.c === 'tomado' && cola.pago.c === 'saltado' && /pide algo de Juan/.test(cola.pago.por), 'lo que alguien tiene está tomado; lo que la cola salta por otra razón, con su motivo');
  ok(g(P(), {}, cola.chico).g === 'cola' && g(P(), {}, cola.chico).turno === 1, 'recibido y elegible: en cola con su turno');
  ok(g(P(), {}, cola.tocado).g === 'trabajando' && g(P(), {}, cola.tocado).ocupa === false, 'recibido y lo lleva una sesión: trabajando, sin ocupar un lugar de Claudio');
  const fs = g(P(), {}, cola.pago);
  ok(fs.g === 'frenada' && /La cola lo salta/.test(fs.motivo), 'lo que la cola salta: frenada con su motivo (no «entra al siguiente lugar libre»)');
  ok(g(P({ quien_espera: 'Claudio' })).g === 'trabajando', 'recibido y espera a Claudio: trabajando');
  ok(g(P({ quien_espera: '' })).g === 'frenada', 'recibido y sin nadie: frenada (nadie lo tiene)');
  const kitC = { kit: { id: 'construir', fase: 'construir' } }, corre = { c: 'corre', empezo: true, rama: true };
  ok(g(APP(kitC), {}, null, corre).ocupa && !g(APP(), { prs: [PR({ checks: ck(5, 2, 3, 0) })] }, null, corre).ocupa && !g(P(kitC)).ocupa, 'construyendo ocupa un lugar si es de Claudio de la app; las revisiones (robots) y lo de una sesión no');
  ok(!g(APP(kitC), {}, null, { c: 'callado', horas: 9 }).ocupa, 'lo de Claudio que ya no corre no ocupa un lugar');
  ok(et(P(), { prs: [], sinVer: 1 }).k === 'construyendo', 'un PR que GitHub no contestó: construyendo, nunca «Recibido» ni la cola');
  ok(g(P({ estado: 'espera a Juan', que_falta: 'Elegir' })).g === 'decision', 'espera tu decisión: te espera');
  const fr = g(P({ estado: 'bloqueado', que_falta: 'Falta la llave' }));
  ok(fr.g === 'frenada' && /Falta la llave/.test(fr.motivo), 'bloqueado: frenada, con su motivo');
  ok(g(P({ estado: 'listo' })).g === 'lista', 'en tu app: lista');
  const L = c.progresoOrdenar_([
    { id: 'l', grupo: 'lista', actualizado: 9 }, { id: 'c1', grupo: 'cola', turno: 2 }, { id: 'c2', grupo: 'cola', turno: 1 },
    { id: 't1', grupo: 'trabajando', ocupa: true, actualizado: 3 }, { id: 't2', grupo: 'trabajando', ocupa: true, actualizado: 7 }, { id: 'tr', grupo: 'trabajando', ocupa: false, actualizado: 9 }, { id: 'd', grupo: 'decision', actualizado: 1 }]);
  ok(L.map(x => x.id).join() === 't2,t1,tr,c2,c1,d,l', 'el orden: lo que ocupa un lugar, lo demás que trabaja, la cola por turno, te espera y listas');
  ok(L[0].lugar === 1 && L[1].lugar === 2 && L[2].lugar === 0 && L[3].turno === 1 && L[4].turno === 2 && !('ocupa' in L[0]), 'lugar solo para lo que ocupa uno de verdad; la cola con su turno');
  const L2 = c.progresoOrdenar_([{ id: 'a', grupo: 'cola', turno: 7 }, { id: 'b', grupo: 'cola', turno: 3 }, { id: 'x', grupo: 'trabajando', ocupa: true }]);
  ok(L2.filter(x => x.grupo === 'cola').map(x => x.id + x.turno).join() === 'b1,a2' && c.progresoUsados_(L2) === 1, 'la cola se numera desde 1 sin huecos en su orden real; usados cuenta solo lo que tiene lugar');
  const L5 = c.progresoOrdenar_([1, 2, 3, 4, 5].map(i => ({ id: 'x' + i, grupo: 'trabajando', ocupa: true, actualizado: i })));
  ok(c.progresoUsados_(L5) === 3 && L5.map(x => x.lugar).join() === '1,2,3,0,0', 'nunca más ocupados que lugares: 5 corriendo son 3 de 3');
  /* Lo que de verdad pasa con cada pedido a Claudio (Decisión 155 (docs/decisiones/155-el-progreso-dice-la-verdad.md)): de ALMA_PARA_CLAUDE y del relevo */
  const pcs = [
    { id: 'pc' + (T0 - 9 * H), estado: 'pendiente', micro: 'mpEspera2' }, { id: 'pc' + (T0 - 10 * H), estado: 'pendiente', micro: 'mpEspera1' },
    { id: 'pc' + (T0 - 10 * MIN), estado: 'con Claude', micro: 'mpSalio' }, { id: 'pc' + (T0 - 5 * MIN), estado: 'pendiente', micro: 'mpSalio' },
    { id: 'pc' + (T0 - 7 * H), estado: 'con Claude', micro: 'mpRelanzado', salio: T0 - 20 * MIN }, { id: 'pc' + (T0 - 7 * H), estado: 'con Claude', micro: 'mpCallado' },
    { id: 'pc' + (T0 - 8 * H), estado: 'con Claude', micro: 'mpVivo' }, { id: 'pc' + (T0 - 8 * H), estado: 'fallo: no salió', micro: 'mpFallo' }, { id: 'pc' + (T0 - 8 * H), estado: 'cerrado', micro: 'mpNada' }];
  const cl = c.progresoClaudio_(pcs, [{ id: 'mpVivo', relevo: { quien: 'pc' + (T0 - 8 * H), ts: T0 - 30 * MIN, rama: 'claude/x' } }, { id: 'mpSuelto', relevo: { quien: 'sesion-1', ts: T0 } }], T0);
  ok(cl.mpSalio.c === 'corre' && !cl.mpSalio.empezo && cl.mpRelanzado.c === 'corre' && cl.mpVivo.c === 'corre' && cl.mpVivo.rama && cl.mpSuelto.c === 'sesion', 'corre: salió hace poco, se relanzó hace poco o su relevo está vivo; el relevo de una sesión no es de Claudio');
  /* Una sesión tiene vivo un pedido de la app (Consejo, 22-dic-2026): Trabajando ahora sin lugar, diga lo que diga la fila vieja */
  { const ses = { quien: 'sesion-1', ts: T0 - 10 * MIN, rama: 'claude/x' }, fila = (estado) => [{ id: 'pc' + (T0 - 9 * H), estado, micro: 'mpS' }], par = { id: 'pjS', origen: 'sesion_claude_code', sesion: 'mp:mpS' };
    const va = (pcs, micros, p, pareja) => { const m = c.progresoClaudio_(pcs, micros, T0), x = c.progresoClaudioDe_(p, m, pareja || {}); return { x, g: g(p, {}, null, x), f: et(p, { claudio: x }).frase }; };
    const bien = (r) => r.g.g === 'trabajando' && r.g.ocupa === false && r.f === 'Lo lleva una sesión de Claude Code';
    ok(bien(va(fila('con Claude'), [{ id: 'mpS', relevo: ses }], APP({ id: 'mpS' }))), 'relevo de sesión vivo con la fila «con Claude» vieja: trabajando, sin lugar');
    ok(bien(va(fila('pendiente'), [{ id: 'mpS', relevo: ses }], APP({ id: 'mpS' }))), 'relevo de sesión vivo con la fila «pendiente»: trabajando, sin lugar');
    ok(bien(va(fila('con Claude'), [{ id: 'mpS' }, Object.assign({ relevo: ses }, par)], APP({ id: 'mpS' }))), 'relevo de sesión en la pareja pj: trabajando, sin lugar');
    ok(bien(va([], [{ id: 'pj1', origen: 'sesion_claude_code', relevo: ses }], P({ quien_espera: 'Claudio' }))) && va([], [], P({ quien_espera: 'Claudio' })).g.g === 'frenada', 'espera a Claudio sin pareja: cuenta su relevo vivo; sin ninguno, frenada');
    const r = va(fila('con Claude'), [{ id: 'mpS' }, Object.assign({}, par, { relevo: { quien: 'pc' + T0, ts: T0 - MIN } })], APP({ id: 'mpS' }));
    ok(r.x.c === 'corre' && r.g.ocupa, 'el relevo de Claudio en la pareja: corre y ocupa su lugar'); }
  ok(cl.mpEspera1.turno === 1 && cl.mpEspera2.turno === 2 && cl.mpCallado.c === 'callado' && cl.mpCallado.horas === 7 && cl.mpFallo.c === 'fallo' && cl.mpNada.c === 'nada', 'espera con su turno (el más viejo primero), callado con sus horas, fallo y nada');
  ok(g(APP(), {}, null, cl.mpSalio).ocupa && /Enviado a Claudio/.test(et(APP(), { claudio: cl.mpSalio }).frase) && et(APP(), { claudio: cl.mpVivo }).k === 'construyendo', 'lo que salió ocupa un lugar y dice que salió; con su rama, construyendo');
  ok(g(APP(), {}, null, cl.mpEspera1).g === 'cola' && /Espera a que Claudio/.test(et(APP(), { claudio: cl.mpEspera1 }).frase), 'un pedido que no ha salido va en cola, nunca en «Trabajando ahora»');
  ok(g(APP(), {}, null, cl.mpCallado).g === 'frenada' && /en 7 h/.test(g(APP(), {}, null, cl.mpCallado).motivo) && g(APP(), {}, null, cl.mpFallo).g === 'frenada', 'callado o con fallo: frenada, con su motivo');
  ok(/sesión de Claude Code/.test(et(P(), { sesion: true }).frase), 'lo que lleva una sesión dice quién lo tiene');
  /* Lo que anotó la sesión: «Publicado (PR 2017)…» */
  const pb = (t, h) => et(P({ que_falta: t }), h);
  ok(pb('Publicado (PR 2017): la tarjeta. Falta verlo con un pedido real').k === 'en_app' && /falta verlo/.test(pb('Publicado (PR 2017): la tarjeta. Falta verlo con un pedido real').frase) && pb('Unido y publicado (#1799)').hecho, 'publicado y solo falta verlo: lista, no trabajando');
  const media = P({ que_falta: 'Publicado (PR 2016). Falta: leer el límite del estado de cuenta' });
  ok(et(media).k === 'publicado' && et(media).parte && /Falta: leer el límite/.test(et(media).frase) && g(media, {}, cola.chico).g === 'cola', 'una parte publicada: dice qué falta y no sale como lista ni como trabajando si nadie lo lleva');
  ok(['Falta publicado', 'Que quede publicado', 'Publicadora de reels', 'Hacer lo publicado antes'].every(t => pb(t).k === 'recibido'), '«publicado» en medio de una frase no cuenta');
  const aMedias = ['Publicado (PR 2017). Sigue: arreglar el botón de enviar', 'Publicada la fase 1; sigue la fase 2 con la app', 'Publicado (PR 2017). Pendiente: subir TestFlight', 'Publicado (PR 2017). Juan debe elegir A o B',
    'Publicado. Falta ver por qué no abre en iPad y arreglarlo', 'Publicado (PR 2017). Queda la app', 'Publicado (PR 2017). Falta probarlo y subir TestFlight', 'Publicado (PR 2017). Falta verlo en el iPad, arreglar el botón', 'Publicado (PR 2017). Algo que nadie reconoce',
    'Publicado (PR 2017; falta la app)', 'Publicado (PR 2017): la fase 1. Falta verlo', 'Publicado (PR 2017): la tarjeta. Sigue el botón. Falta verlo', 'Publicado (PR 2017). Falta verlo cuando Juan elija', 'Publicado (PR 2017). Falta verlo en el iPad y arreglo final', 'Publicado (PR 2017). No falta nada, solo la app', 'Publicado en el Hub; la app no'];
  const colados = aMedias.filter(t => pb(t).hecho || !pb(t).parte || pb(t).k !== 'publicado');
  ok(!colados.length, 'publicado con algo pendiente o sin reconocer nunca sale como listo' + (colados.length ? ': ' + colados.join(' | ') : ''));
  ok(/Falta: arreglar el botón/.test(pb(aMedias[0]).frase) && /Falta: la fase 2/.test(pb(aMedias[1]).frase) && /Anotado: Juan debe elegir/.test(pb(aMedias[3]).frase), 'dice lo que falta; lo que no se reconoce, tal como se anotó');
  const hechos = ['Publicado', 'Publicado (PR 2017).', 'Unido y publicado (Hub #1935 y app #438)', 'Publicado (PR 2017). No falta nada', 'Publicado (PR 2017), falta: nada', 'Publicado (PR 2017): la tarjeta. No falta nada.'];
  const vistos = ['Publicado (PR 2017): pasos en el chat, con Seguir. Falta verlo con un pedido real y con el teclado en un iPhone.', 'Publicado. Falta que Juan lo pruebe en TestFlight', 'Publicado (PR 2017). Solo falta probarlo en el celular', 'Publicada en TestFlight (app #438). Falta probarla', 'Publicado el 22 de dic de 2026 (PR 2017). Falta verlo'];
  hechos.push('Publicado (PR 2017). Todo listo', 'Publicado (PR 2017). Listo, no hay nada pendiente', 'Publicado el 22-dic (PR 2017)', 'Publicado y comprobado (PR 2017)');
  ok(['Publicado en el Hub (PR 2017); la app no', 'Publicado en la app', 'Publicado y comprobado (PR 5). Falta mandar el correo', 'Publicado (PR 9). Todo listo menos el correo'].every(t => !c.progresoPublicado_({ que_falta: t }).ver), 'publicado solo en un lugar, o «todo listo menos…»: sigue pendiente');
  const malos = hechos.filter(t => pb(t).frase !== 'Ya está publicado' || !pb(t).hecho).concat(vistos.filter(t => !/falta verlo$/.test(pb(t).frase) || !pb(t).hecho));
  ok(!malos.length, 'terminado («no falta nada», «falta: nada») o solo falta mirarlo: listo' + (malos.length ? ': ' + malos.join(' | ') : ''));
  ok(pb('Publicado (PR 9)', { prs: [PR({ checks: ck(5, 2, 3, 0) })] }).k === 'probando', 'si GitHub dice que sigue abierto, manda GitHub');
  const rp = c.progresoPublicado_({ que_falta: 'Publicado (Hub #1920, alma-app #438). Falta: el PR 77' }).prs;
  ok(rp.map(x => x.repo.split('/')[1] + x.numero).join() === 'Hub-Spacioam1920,alma-app438', 'los cambios salen de lo publicado, no de lo que falta');
  /* Contestar una pregunta que ya no existe (otra pantalla o una carga vieja): «Esa ya la contestaste», nunca respuesta suelta */
  { let guardado = null; const M = { id: 'pjR', origen: 'sesion_claude_code', nombre: 'R', accion: { preguntas: [{ k: 'q2', p: '¿Otra?', o: ['Sí', 'No'] }] }, ajustes: [] };
    c.microFilasTodas_ = () => [M]; c.microGuardar_ = (m) => { guardado = m; };
    const r = c.regResponder_({}, 'pjR~q1', 'Sí', {});
    ok(r.ok === false && /ya la contestaste/.test(r.error) && !guardado && M.accion.preguntas.length === 1, 'regResponder_: una ~q que ya no existe se niega y no pierde las que faltan');
    const r2 = c.regResponder_({}, 'pjR~q2', 'No', {});
    ok(r2.ok && guardado === M, 'regResponder_: la que sí existe se guarda'); }
  /* Más de 30 pedidos: la cola entra completa (los turnos 1, 2, 3 nunca se pierden al cortar a los más nuevos) */
  { const ahora = Date.now(), viejos = [1, 2, 3].map(i => F('cola' + i, { actualizado: ahora - (100 + i) * H, que_falta: 'Corto ' + i }));
    const nuevos = Array.from({ length: 35 }, (_, i) => P({ id: 'mpN' + i, origen: 'app_claudio', quien_espera: 'Claudio', kit: { id: 'construir', fase: 'construir' }, actualizado: ahora - i * MIN }));
    LISTA = nuevos.concat(viejos.map(v => P({ id: v.id, actualizado: v.actualizado })));
    c.microFilasTodas_ = () => JSON.parse(JSON.stringify(viejos));
    PCS = nuevos.slice(0, 5).map((p, i) => ({ id: 'pc' + (ahora - i * MIN), estado: 'con Claude', micro: p.id }));
    const r = c.progresoLista_({ email: 'principal@ejemplo.test' }, {});
    const cl = r.pedidos.filter(x => x.grupo === 'cola');
    ok(cl.length === 3 && cl.map(x => x.turno).join() === '1,2,3' && r.pedidos.length <= 33, 'con más de 30 pedidos la cola entra completa y numerada desde 1 (' + cl.map(x => x.id + ':' + x.turno).join(' ') + ')');
    ok(r.usados === r.pedidos.filter(x => x.lugar > 0).length && r.usados === 3 && r.lugares === 3, 'progreso_lista manda usados (la página y la app solo lo leen): 5 corriendo son 3 de 3');
    /* Un proyecto de sesión pasado a Claudio (mp:) y su pedido son el mismo trabajo: una sola tarjeta */
    LISTA = [P({ id: 'mpA', origen: 'app_claudio', quien_espera: 'Claudio', actualizado: ahora }), P({ id: 'pjPar', actualizado: ahora })];
    c.microFilasTodas_ = () => [F('pjPar', { sesion: 'mp:mpA', actualizado: ahora })]; PCS = [{ id: 'pc' + (ahora - H), estado: 'pendiente', micro: 'mpA' }];
    const rd = c.progresoLista_({ email: 'principal@ejemplo.test' }, {});
    ok(rd.pedidos.map(x => x.id + x.grupo + x.turno).join() === 'mpAcola1', 'el proyecto de sesión pasado a Claudio no sale dos veces (' + rd.pedidos.map(x => x.id).join() + ')');
    /* La línea de por qué no empieza nada: solo cuando de verdad no puede */
    ok(rd.espera === '', 'sin motivo para esperar, la línea no sale');
    vm.runInContext(leer('claudiodonde.js'), ctx, { filename: 'claudiodonde.js' });
    const lin = (o, d) => c.claudioEsperaLinea_(Object.assign({ modo: 'hibrido', etapa: 'pedido', rutinaLlave: true, planLleno: false, apiLibre: true }, o), d);
    ok(/^Claudio llegó a su límite de uso\. Lo nuevo espera en cola y sale solo cuando haya cupo\.$/.test(lin({ planLleno: true, apiLibre: false })) && lin({}) === '' && lin({ planLleno: true }) === '' && lin({ apiLibre: false }) === '' && /de uno en uno/.test(lin({ apiLibre: false }, true)), 'la línea sale con el plan y la API llenos, y no si queda uno libre');
    PCS = [];
    delete c.microFilasTodas_; delete c.microGuardar_; }
  const ac = (p) => c.progresoAccion_(p, et(p));
  const op1 = { grupo: 'forma', titulo: 'Cómo se ve', opciones: [{ k: 'A', t: 'Uno' }, { k: 'B', t: 'Dos' }] }, op2 = { grupo: 'color', titulo: 'Color', opciones: [{ k: 'A', t: 'Rojo' }] };
  const el = ac(P({ estado: 'por probar', guion: { titulo: 'Botón', opciones: [op1, op2] } }));
  ok(el && el.tipo === 'elegir' && el.grupos.length === 2 && el.proyecto_id === 'pj1' && el.prueba === 'pr:pj1', 'una prueba de elegir: A · B · C ahí mismo (pruebaElegir)');
  const medio = P({ estado: 'por probar', guion: { opciones: [op1, op2] }, anotaciones: { eleccion: { forma: { k: 'B' } } } });
  ok(et(medio).k === 'decision' && ac(medio).grupos.map(x => x.grupo).join() === 'color', 'con un grupo elegido y otro no, sigue esperando y solo pregunta el que falta');
  const qs = { preguntas: [{ k: 'q1', p: '¿Cuál?', o: ['Uno', 'Dos'], r: 1 }, { k: 'q2', p: '¿Y?', o: ['Sí', 'No'] }] };
  const op = ac(P({ estado: 'espera a Juan', accion: qs }));
  ok(op.tipo === 'opciones' && op.id === 'pj:pj1~q1' && op.recomendada === 'Dos' && op.quedan === 2, 'una pregunta con opciones: un botón por opción (pendienteResponder pj:id~q)');
  const tj = c.regAccionDe_(P({ accion: qs }));
  ok(tj.preguntas[0].id === op.id && tj.preguntas[0].o.join() === op.opciones.join(), 'los mismos ids y opciones que las tarjetas del Centro de mando (regAccionDe_)');
  ok(ac(P({ origen: 'app_claudio', estado: 'espera a Juan' })).id === 'mp:pj1', 'lo de Claudio de la app se contesta con mp:');
  const hb = ac(P({ estado: 'bloqueado', tipo: 'desbloquear', que_falta: 'Pega la llave', accion: { pasos: ['Abre Ajustes'] } }));
  ok(hb.tipo === 'hecho' && hb.pasos[0] === 'Abre Ajustes', 'frenada que solo tú destrabas: sus pasos y «Ya lo hice»');
  ok(ac(P()) === null, 'lo que no te espera no trae acción');
  const mo = c.progresoEtapa_({}, { motion: { titulo: 'Intro' } }, T0);
  ok(c.progresoGrupo_({}, mo).g === 'frenada' && c.progresoAccion_({ id: 'mo:1' }, mo, { motion: {} }).tipo === 'reintentar', 'un video atorado pasa por las mismas funciones: frenada y Reintentar');
}

/* 6. Estático */
{
  const NOMBRES = ['Chocó con otro cambio', 'Espera tu decisión', 'Reintentando', 'Adaptando', 'En tu app'];
  const dirs = ['apps-script', 'js', 'alma'], copias = [];
  dirs.forEach(d => fs.readdirSync(path.join(R, d)).filter(f => /\.(js|html)$/.test(f)).forEach(f => {
    if (d === 'apps-script' && f === 'progreso.js') return;
    const t = fs.readFileSync(path.join(R, d, f), 'utf8');
    if (/progreso/.test(f) && NOMBRES.some(n => t.includes("'" + n + "'") || t.includes('"' + n + '"'))) copias.push(d + '/' + f);
    if (/function progresoEtapa_\b/.test(t)) copias.push(d + '/' + f + ' (progresoEtapa_)');
  }));
  ok(!copias.length, 'nadie más calcula la etapa (los nombres viven solo en progreso.js): ' + (copias.join(', ') || 'ninguno'));
  const cod = fs.readFileSync(path.join(R, 'apps-script', 'Código.js'), 'utf8');
  ok(['progreso_lista', 'progreso_fijar', 'progreso_visto', 'progreso_ver', 'progreso_reintentar'].every(a => cod.includes("case '" + a + "'")), 'las acciones progreso_lista, progreso_fijar, progreso_visto y progreso_ver existen');
  const glo = fs.readFileSync(path.join(R, 'docs', 'GLOSARIO.md'), 'utf8');
  ok(/\| \*\*Progreso de cada pedido\*\* \|/.test(glo) && /\| \*\*Fijar en la Isla\*\* \|/.test(glo), 'el glosario tiene «Progreso de cada pedido» y «Fijar en la Isla»');
  const pag = fs.readFileSync(path.join(R, 'alma', 'progreso.html'), 'utf8'), isla = fs.readFileSync(path.join(R, 'js', 'progreso-isla.js'), 'utf8');
  const visible = (pag + isla).replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  ok(!/barra de progreso|porcentaje/i.test(visible) && !/["'][^"'\n]*\d\s*%[^"'\n]*["']/.test(visible), 'la página y la isla no hablan de porcentajes ni de «barra de progreso» (Pedido en órbita)');
  ok(/data-una-pantalla|viewport/.test(pag) && /AlmaCuatroColores\.chispa/.test(pag), 'la página dibuja los puntos con el mini universo de Los 4 (AlmaCuatroColores.chispa)');
  /* Hub #1856: una respuesta «ok» sin la lista (el servidor a medias) rompía la página con un error de JavaScript. */
  const guarda = (pag.match(/^ *(if \(j\.ok && !Array\.isArray\(j\.pedidos\)\) j = .*?;)(?: *\/\/.*)?$/m) || [])[1];
  const pasa = j => new Function('j', guarda + ' return j;')(j);
  ok(guarda && pasa({ ok: true }).ok === false && pasa({ ok: true }).error && pasa({ ok: true, pedidos: [] }).ok === true && pag.indexOf(guarda) < pag.indexOf('D = j;'), 'la página aguanta una respuesta sin la lista: dice que intentes de nuevo y no se rompe (Hub #1856)');
  const sinCambios = pag.replace(/function pintarCambios[\s\S]*?\n  \}\n/, '');
  ok(/function pintarCambios/.test(pag) && !/prs|github|Ver el cambio/i.test(sinCambios.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '')), 'Decisión 143 · nada de GitHub en la pantalla: los cambios solo en el reporte (?cambios=1)');
  ok((pag.match(/Claudio: " \+ u/g) || []).length === 2 && /Claudio tiene /.test(pag) && !/>Lugar '/.test(pag), 'Decisión 155 · la página dice de quién son los lugares y junta los libres en una línea');
  ok(/data-sa-slot="tr"/.test(pag) && /SANav\.pagina\(\{ posFija: "tr", libre: false \}\)/.test(pag) && /D\.espera/.test(pag), 'Decisión 155 · la roca vive en su ranura del encabezado (nunca sobre una tarjeta) y la página pinta por qué se espera');
  ok(/data-g="' \+ g/.test(pag) && /pruebaElegir/.test(pag) && /pendienteResponder/.test(pag) && /pendienteResolver/.test(pag), 'Decisión 143 · filtros que filtran y la decisión ahí mismo (los caminos de Pruebas y Pendientes)');
  ok(/w\.AlmaIsla : null/.test(isla) && /I\.estado\(\{ id: ID, avance:/.test(isla) && /quitar_en/.test(isla) && !/PROGRESO_QUEDA|3600000/.test(isla), 'la isla recibe el avance por AlmaIsla.estado (sin texto: lo cuentan Los 4) y solo compara quitar_en (la hora la decide el Hub)');
  /* Decisión 198: corrida de verdad con una isla de mentira. El que se mueve solo enciende a Los 4; decidir entra; el atorado
     y el fijado que ya llegó suman callados; al resolverse, se quita. */
  {
    const vm = require('vm'), dichos = [], quitados = [], w = { SASesion: { leer: () => 's' }, addEventListener() {}, location: {} };
    let lista = [{ id: 'a', corto: 'A', etapa: { t: 'Construyendo', rol: 'buscador', tono: '' } }, { id: 'b', corto: 'B', etapa: { t: 'Espera tu decisión', frase: 'Dime cuál', rol: 'coordinador', tono: 'decision' } },
      { id: 'c', corto: 'C', etapa: { t: 'Atorado', rol: 'revisor', tono: 'detenido' } }, { id: 'd', corto: 'D', etapa: { t: 'En tu app', rol: 'navegador', hecho: true } }];
    w.AlmaIsla = { activa: () => true, estado: (x) => { dichos.push(x); return x.id; }, quitar: (id) => { quitados.push(id); return true; } };
    w.fetch = () => ({ then: (f) => ({ catch: () => ({ then: (g) => g({ ok: true, fijados: lista }) }) }) });
    vm.runInNewContext(isla, { window: w, document: { readyState: 'complete', addEventListener() {}, hidden: false }, setInterval: () => 1, clearInterval() {}, AlmaIsla: w.AlmaIsla, SASesion: w.SASesion, fetch: w.fetch, Date, Object, Array, JSON, Promise, encodeURIComponent });
    const av = dichos.find((x) => x.avance), de = (i) => dichos.find((x) => x.id === 'progreso:' + i);
    ok(av && !av.texto && av.avance.length === 2 && av.avance[0].rol === 'buscador' && !av.avance[0].atorado && av.avance[1].atorado, 'Decisión 198 · el avance enciende a quien lo lleva y no escribe nada en la isla');
    ok(!de('a') && de('b') && de('b').decide && !de('b').callado && de('b').texto === 'Dime cuál' && de('c') && de('c').callado && de('d') && de('d').callado, 'Decisión 198 · decidir entra a la isla; el atorado y el que ya llegó suman callados; el que solo avanza, no');
    lista = lista.slice(0, 1); w.ProgresoIsla.traer();
    ok(['b', 'c', 'd'].every((i) => quitados.indexOf('progreso:' + i) >= 0), 'Decisión 198 · al resolverse, sale del número');
  }
  const ini = fs.readFileSync(path.join(R, 'alma', 'inicio.html'), 'utf8');
  ok(/js\/progreso-isla\.js\?v=/.test(ini), 'el inicio carga la isla de los fijados');
}

if (fallo) { console.log('::error::Progreso de cada pedido: algo falló arriba.'); process.exit(1); }
console.log('Progreso de cada pedido: OK');
