/* Prueba de la entrada de Hospitable (doPost de apps-script/Código.js y apps-script/webhookllave.js) con dobles: sin Google.
   1. Con la llave puesta: entra lo que la trae; lo demás se ignora.
   2. Sin la llave: no entra nada y no se guarda nada; con cualquier «k».
   3. Falta la llave: un aviso por hora, por correo y en la app del principal; sin datos en el texto; puesta, ninguno.
   3b. Con la llave puesta y horas de día sin entrar nada: un aviso, según el ritmo de los últimos días.
   4. La salud de Alma lo dice (entradas), sin cambiar lo que lee el Vigía; la página lo muestra.
   5. Inventario: lo que entra por doPost sin «k» (Meta, ElevenLabs, correo, las apps, los workflows…) va a su propia
      puerta, con la llave puesta y sin ella; y un archivo nuevo que le hable al Hub se anota aquí.
   node .github/entrada-hospitable.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const RAIZ = path.join(__dirname, '..'), DIR = path.resolve(process.argv[2] || path.join(RAIZ, 'apps-script'));
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(f, 'utf8');
const COD = leer(path.join(DIR, fs.readdirSync(DIR).find(f => f.normalize('NFC') === 'Código.js')));
const sacar = n => { const a = COD.indexOf('\nfunction ' + n + '('), b = COD.indexOf('\n}', a); if (a < 0 || b < 0) throw new Error('No encontré ' + n + ' en Código.js'); return COD.slice(a, b + 2); };
const CUERPO = [sacar('doPost'), sacar('saludAlma_')].join('\n');
const NUEVO = path.join(DIR, 'webhookllave.js'), HAY = fs.existsSync(NUEVO), LLAVE = 'llave-inventada-de-prueba';

function caja(props) {
  const p = Object.assign({ PULSO: String(Date.now()) }, props), cache = {}, reloj = { t: Date.now() }, v = { fila: [], pasos: [], correos: [], app: [], puerta: '' };
  const D = class extends Date { constructor(...a) { super(...(a.length ? a : [reloj.t])); } static now() { return reloj.t; } };
  const ctx = { JSON, Math, Object, String, Number, Array, RegExp, Date: D, console: { log() {}, warn() {}, error() {} }, PETICION_T0_: 0,
    CFG: { TAB_COLA: 'cola', WHATSAPP_JUAN: '50255550199', HUB_URL: 'https://hub.prueba.test' } };
  /* Cada función con «_» que nombra doPost es un doble que anota que la llamaron. */
  new Set(CUERPO.match(/\b[A-Za-z]\w*_(?=\()/g)).forEach(n => { ctx[n] = () => { v.pasos.push(n); return { doble: n }; }; });
  Object.assign(ctx, {
    kindleFormulario_: () => null, kindlePantallaPost_: e => (/^kpant=/.test(e.postData.contents) ? { puerta: 'kindle' } : null), trasladoEntregar_: b => (b.mudador ? { puerta: 'mudador' } : null),
    metaPuertaFiltro_: b => (b.puertaMeta ? { cuerpo: JSON.parse(Buffer.from(b.crudo64, 'base64').toString('utf8')) } : null),
    ok_: t => ({ t }), json_: o => ({ json: o }), cupoCanal_() {}, cupoFuncion_: n => { v.puerta = n; }, s_: x => (x == null ? '' : String(x)), celdaTexto_: x => x,
    convId_: d => d.reservation_id || '', adjuntos_: () => [], preContexto_: () => ({}), hoja_: () => ({ appendRow: f => v.fila.push(f) }),
    reservaCambio_: a => { v.pasos.push('reservaCambio_'); return 'hito: ' + a; },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in p ? p[k] : null), setProperty: (k, x) => { p[k] = String(x); }, deleteProperty: k => { delete p[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (cache[k] && cache[k].hasta > reloj.t ? cache[k].x : null), put: (k, x, s) => { cache[k] = { x, hasta: reloj.t + s * 1000 }; } }) },
    notificar_: (wa, asunto, texto) => { v.correos.push(asunto + ' ' + texto); return { ok: true }; }, chatPrincipal_: () => ({ email: 'principal@prueba.test' }),
    pushA_: (a, titulo, texto) => { v.app.push({ a, t: titulo + ' ' + texto }); return { ok: true }; }
  });
  ctx.Utilities = { formatDate: d => new Date(d).toISOString().slice(0, 16) };
  ['webhookLlaveFalta_', 'webhookLlaveRevisar_', 'webhookLlego_', 'webhookAnotar_', 'webhookCallado_', 'webhookSilencioRevisar_'].forEach(n => { delete ctx[n]; });
  vm.createContext(ctx); vm.runInContext(CUERPO + (HAY ? '\n' + leer(NUEVO) : ''), ctx);
  const post = (b, q) => { v.puerta = ''; v.pasos.length = 0; return ctx.doPost({ parameter: q || {}, postData: { contents: typeof b === 'string' ? b : JSON.stringify(b) } }); };
  return { ctx, p, v, reloj, post };
}
const MENSAJE = n => ({ action: 'message.created', data: { id: 'm' + n, reservation_id: 'reserva-inventada', sender_type: 'guest', sender: { first_name: 'Ana' }, body: '¿A qué hora es el check-in?' } });
const CAMBIO = { action: 'reservation.changed', data: { id: 'reserva-inventada' } };

/* ── 1 · Con la llave ── */
{ const c = caja({ WEBHOOK_KEY: LLAVE });
  ok(c.post(MENSAJE(1), { k: LLAVE }).t === 'en cola' && c.v.fila.length === 1, '1. con su llave, el mensaje entra a la cola');
  ok(/^hito/.test(c.post(CAMBIO, { k: LLAVE }).t), '1. con su llave, el cambio de reserva entra');
  [[{}, 'sin «k»'], [{ k: 'otra' }, 'con otra «k»'], [{ k: '' }, 'con «k» vacía']].forEach(([q, n]) => {
    ok(c.post(MENSAJE(2), q).t === 'ignorado: clave' && c.post(CAMBIO, q).t === 'ignorado: clave' && c.v.fila.length === 1, '1. ' + n + ': se ignora'); });
  ok(!c.v.correos.length && !c.v.app.length, '1. con la llave puesta no sale ningún aviso'); }

/* ── 2 y 3 · Sin la llave ── */
[['no está', {}], ['está vacía', { WEBHOOK_KEY: '' }]].forEach(([n, props]) => {
  const c = caja(props), GUARDA = /^(inbox|cache|guardar|observar|decision|reserva|programar|pushNuevo)/;
  [{}, { k: '' }, { k: LLAVE }, { k: 'undefined' }, { k: 'null' }].forEach(q => {
    const a = c.post(MENSAJE(3), q).t, pa = c.v.pasos.slice(), b = c.post(CAMBIO, q).t, pb = c.v.pasos.slice();
    ok(a === 'ignorado: clave' && b === 'ignorado: clave' && !c.v.fila.length && !pa.concat(pb).some(x => GUARDA.test(x)), '2. la llave ' + n + ' y llega ' + JSON.stringify(q) + ': no entra ni guarda nada'); });
  ok(c.v.correos.length === 1 && c.v.app.length === 1, '3. la llave ' + n + ': muchos mensajes, un solo aviso (correo y app)');
  ok(c.v.app.length === 1 && c.v.app[0].a.join() === 'principal@prueba.test' && !/reserva-inventada|Ana/.test(c.v.correos.join()), '3. en la app, solo al principal; sin datos de nadie');
});
if (HAY) {
  const c = caja({}), vuelta = () => c.ctx.webhookLlaveRevisar_();
  for (let m = 0; m < 180; m++) { vuelta(); c.reloj.t += 60000; }
  ok(c.v.correos.length === 3, '3. tres horas sin llave, revisando cada minuto: tres avisos (' + c.v.correos.length + ')');
  c.p.WEBHOOK_KEY = LLAVE; c.reloj.t += 7200000; vuelta();
  ok(c.v.correos.length === 3 && c.post(MENSAJE(4), { k: LLAVE }).t === 'en cola', '3. al poner la llave: se callan los avisos y vuelve a entrar');
  const d = caja({}); d.ctx.notificar_ = () => { throw new Error('sin cupo'); };
  ok(d.post(MENSAJE(5)).t === 'ignorado: clave' && d.v.app.length === 1, '3. si el correo falla, el aviso de la app sale igual y la puerta sigue cerrada');
  const e = caja({}); e.ctx.CacheService = { getScriptCache: () => { throw new Error('sin caché'); } };
  ok(e.post(MENSAJE(6)).t === 'ignorado: clave' && !e.v.correos.length, '3. sin caché no se repiten avisos y la puerta sigue cerrada');
}
ok(/webhookLlaveRevisar_\(\)/.test(sacar('procesarCola')), '3. procesarCola la revisa cada minuto, aunque no llegue nada');

/* ── 3b · Lleva horas sin entrar nada ── */
if (HAY) {
  const MIN = 60000, H = 60 * MIN, D = 24 * H, T7 = Date.parse('2026-06-01T13:00:00Z');   // 7 de la mañana en Guatemala
  let n = 100; const nueva = props => { const c = caja(Object.assign({ WEBHOOK_KEY: LLAVE }, props)); c.reloj.t = T7; c.avisos = () => c.v.app.length;
    c.corre = (hasta, llega) => { for (; c.reloj.t < hasta; c.reloj.t += 5 * MIN) { if (llega && llega(new Date(c.reloj.t - 6 * H))) c.post(MENSAJE(n++), { k: LLAVE }); c.ctx.webhookLlaveRevisar_() || c.ctx.webhookSilencioRevisar_(); } }; return c; };
  const cada = h => d => d.getUTCHours() >= 7 && d.getUTCHours() < 22 && (d.getUTCHours() - 7) % h === 0 && d.getUTCMinutes() === 0;
  const a = nueva(); a.corre(T7 + 10 * D, cada(1)); ok(a.avisos() === 0, '3b. diez días con un mensaje por hora y nada de noche: ningún aviso');
  const t0 = a.reloj.t; a.corre(t0 + 5 * H); const pronto = a.avisos(); ok(pronto === 1 && a.v.correos.length === 1 && a.v.app[0].a.join() === 'principal@prueba.test' && /hace \d+ horas/.test(a.v.app[0].t), '3b. con ese ritmo, cuatro horas de día sin nada: un aviso al principal, por correo y en la app');
  a.corre(t0 + 11 * H); ok(a.avisos() === 1, '3b. no lo repite enseguida'); a.corre(t0 + 2 * D); ok(a.avisos() >= 2 && a.avisos() <= 4, '3b. si sigue igual, lo recuerda cada 12 horas (' + a.avisos() + ' en dos días)');
  const h0 = a.avisos(); a.post(MENSAJE(n++), { k: LLAVE }); ok(!a.p.WEBHOOK_SILENCIO, '3b. al entrar algo se cierra'); a.corre(a.reloj.t + 3 * H); ok(a.avisos() === h0, '3b. y se callan los avisos');
  a.corre(T7 + 13 * D, cada(1)); const t1 = a.reloj.t, h1 = a.avisos(); a.corre(t1 + 5 * H); ok(a.avisos() === h1 + 1, '3b. una caída vieja no alarga el plazo');
  const b = nueva(); b.corre(T7 + 10 * D, cada(5)); ok(b.avisos() === 0 && b.ctx.webhookPlazoMin_(JSON.parse(b.p.WEBHOOK_PAUSAS)) === 450, '3b. con pausas normales de cinco horas, el plazo sube a siete y media y no avisa de más');
  const c = nueva(); c.corre(T7 + 5.9 * H); ok(c.avisos() === 0, '3b. recién publicado, espera seis horas'); c.corre(T7 + 6.5 * H); ok(c.avisos() === 1, '3b. y avisa si nunca entró nada');
  const d = nueva(); d.post(MENSAJE(n++), { k: LLAVE }); d.corre(T7 + 6.5 * H, () => { d.post(MENSAJE(n++), { k: 'otra' }); return false; }); ok(d.avisos() === 1, '3b. lo que llega con otra llave no cuenta como entrada');
  const e = nueva(); e.reloj.t = T7 + 14 * H; e.post(MENSAJE(n++), { k: LLAVE }); e.corre(T7 + D); ok(e.avisos() === 0, '3b. la noche no cuenta');
  const m = nueva(), avisosM = () => m.v.app.map(x => x.t); m.corre(T7 + 10 * D, cada(1)); const tm = m.reloj.t; const cambios = d => { if (cada(1)(d)) m.post(CAMBIO, { k: LLAVE }); return false; };
  m.corre(tm + 5 * H, cambios); ok(m.avisos() === 1 && /no entran mensajes/.test(avisosM()[0]) && /Siguen entrando cambios/.test(avisosM()[0]), '3b. entran cambios de reserva y ningún mensaje: también avisa, y lo dice'); m.corre(tm + 9 * H, cambios); ok(m.avisos() === 1, '3b. y no lo repite enseguida');
  m.post({ action: 'property.changed', data: { id: 'x' } }, { k: LLAVE }); ok(!!m.p.WEBHOOK_MSG_SILENCIO, '3b. otro tipo de evento no cuenta como mensaje');
  m.post(MENSAJE(n++), { k: LLAVE }); ok(!m.p.WEBHOOK_MSG_SILENCIO, '3b. al entrar un mensaje se cierra');
  let puso = 0; const f = nueva(), P = f.ctx.PropertiesService.getScriptProperties(); f.ctx.PropertiesService = { getScriptProperties: () => Object.assign({}, P, { setProperty: (k, x) => { if (/^WEBHOOK_/.test(k)) puso++; P.setProperty(k, x); } }) };
  for (let i = 0; i < 100; i++) f.post(MENSAJE(n++), { k: LLAVE }); ok(puso <= 2, '3b. cien mensajes seguidos: una sola anotación por reloj (' + puso + ')');
  const g = nueva(); g.ctx.webhookLlego_ = () => { throw new Error('sin cupo'); }; ok(g.post(MENSAJE(n++), { k: LLAVE }).t === 'en cola', '3b. si no se puede anotar, el mensaje entra igual');
}
ok(/webhookSilencioRevisar_\(\)/.test(sacar('procesarCola')), '3b. procesarCola lo revisa');

/* ── 4 · La salud ── */
{ const con = caja({ WEBHOOK_KEY: LLAVE }).ctx.saludAlma_(), sin = caja({}).ctx.saludAlma_();
  ok(con.entradas === 'ok' && sin.entradas === 'revisar', '4. la salud dice si la entrada está bien o hay que revisarla');
  ok(sin.ok === true && sin.sano === true && sin.pulso_min === 0 && !JSON.stringify([con, sin]).includes(LLAVE), '4. lo que lee el Vigía no cambia y la llave nunca sale');
  const H = leer(path.join(DIR, '..', 'index.html')), m = n => { const a = H.indexOf('\n  ' + n + ' {'); return a < 0 ? '' : H.slice(a, H.indexOf('\n  }', a) + 4); };
  const P = vm.runInNewContext('(class { forceUpdate() {} ' + (m('saludMarcar(ok, pulso, entradas)') || m('saludMarcar(ok, pulso)')) + m('saludAlma()') + ' })', { SAHora: { texto: () => '10:00' }, Date });
  const pag = (...a) => { const x = new P(); x.saludMarcar(...a); return x.saludAlma(); };
  ok(pag(true, Date.now(), 'ok').nivel === 'ok' && pag(true, Date.now()).nivel === 'ok', '4. página: con la llave, o con un Hub de antes, todo normal');
  ok(pag(true, Date.now(), 'revisar').nivel === 'retraso' && /Hospitable/.test(pag(true, Date.now(), 'revisar').txt), '4. página: sin la llave, lo dice');
  ok(pag(true, Date.now() - 700000, 'revisar').nivel === 'caida', '4. página: si Alma está detenida, eso va primero'); }

/* ── 5 · Inventario de lo que entra sin «k» ── */
const META = o => ({ puertaMeta: 1, firma: 'x', crudo64: Buffer.from(JSON.stringify({ object: o, entry: [] })).toString('base64') });
const M = a => ({ mejora: 1, action: a, id: 'pc1', llave: 'x' });
const ENTRAN = [
  ['WhatsApp directo', { object: 'whatsapp_business_account', entry: [] }], ['Instagram directo', { object: 'instagram', entry: [] }], ['Messenger directo', { object: 'page', entry: [] }],
  ['WhatsApp por la puerta de Meta', META('whatsapp_business_account')], ['Instagram por la puerta de Meta', META('instagram')], ['Messenger por la puerta de Meta', META('page')],
  ['ElevenLabs, el inicio de la llamada', {}, { voz: '1', k: 'llave-de-la-voz', h: 'inicio' }], ['ElevenLabs, una herramienta', { texto: 'hola' }, { voz: '1', k: 'llave-de-la-voz', h: 'consultar' }], ['ElevenLabs con «voz» en el cuerpo', { voz: 1 }],
  ['puente de correo', { correoPuente: 1, cuenta: 'c', llave: 'x', correos: [] }], ['Hub chico de la voz', { vozChico: 'enlazar' }],
  ['páginas y app de iPhone', { hub: 1, action: 'x' }], ['nota de voz de la app', { hub: 1, action: 'almaFoto', voz: true }], ['Teclado de Alma', { tecladoAlma: 1 }],
  ['robot', { dsBot: 1, action: 'x' }], ['Vigía', { salud: 1 }], ['aviso para Alma', { action: 'paraAlmaAviso' }], ['publicar una app', { publicarAviso: 1 }], ['publicar web', { publicar: 'web' }], ['publicar páginas', { publicar: 'kv' }],
  ['Claudio en GitHub', { claudio: 'pedido' }], ['Modelo Alma', { action: 'modeloAlmaFuentes' }], ['Ver video', { verVideo: 'listo' }], ['Buscador en paralelo', { buscarPaginas: 'paginas' }], ['Hacer video', { motion: 'guion' }],
  ['Claudio: biblioteca', M('biblioteca')], ['Claudio: ejecutar', M('ejecutar')], ['Claudio: relevo', M('relevo')], ['Claudio: memoria', M('memoria')], ['Claudio: empecé', M('empece')], ['Claudio: respuesta', M('respuesta')],
  ['Los 4', { mejora: 1, action: 'cuatro_sigue', id: 'c41700000000000', llave: 'x' }], ['Safari de Los 4', { sesionesSafari: 1 }], ['Mac de IA local', { escritorioPuente: 1 }], ['Red de dispositivos', { redDispositivos: 1 }], ['IA en la nube', { nubeIa: 1 }],
  ['página de pagar', { pagar: 1, accion: 'x' }], ['enlace corto', { action: 'enlace', codigo: 'abc' }], ['uso de IA de Epi y Hola', { usoIA: 1 }], ['The Gentle Stoic Parent', { gspPase: 'x' }],
  ['Hola: envío a recepción', { recepcion: 1, code: 'X' }], ['Hola: estado del envío', { recepcionEstado: 1, codes: [] }], ['anillo', { anilloPrueba: 1 }], ['tutoriales', { tutorial: 1 }],
  ['Kindle, bienvenida', { kindleBienvenida: 1, accion: 'abrir' }], ['Kindle, pantalla', 'kpant=1&llave=x'], ['Mudador', { mudador: 1 }]
];
[['con la llave puesta', { WEBHOOK_KEY: LLAVE }], ['sin ella', {}]].forEach(([n, props]) => {
  const c = caja(props), caen = ENTRAN.filter(([, b, q]) => { const r = c.post(b, q); return !r || /^(ignorado|error|en cola|bandeja)/.test(r.t || '') || c.v.puerta === 'webhook Hospitable'; }).map(x => x[0]);
  ok(!caen.length, '5. ' + n + ', las ' + ENTRAN.length + ' entradas sin «k» van a su puerta' + (caen.length ? '. Caen en la de Hospitable: ' + caen.join(', ') : ''));
  ok(!c.v.correos.length, '5. ' + n + ', ninguna de esas entradas dispara el aviso');
});
/* Quién le habla al /exec del Hub en este repo: con hub:1 o dsBot pasa solo; lo demás se anota con la palabra que lo lleva a su puerta. */
const QUIEN = { '404.html': /action: "enlace"/, 'alma/avisos.html': /hub: ?1/, 'anillo/index.html': /anilloPrueba: 1, session:/, 'health/index.html': /anilloPrueba: 1, session:/, 'pagar/index.html': /pagar: 1/, 'js/sa-tutoriales.js': /tutorial: 1/,
  'alma/kindle-bienvenida.html': /kindleBienvenida = 1/, 'kindle/index.html': /<form id="k-form"/, 'kindle/worker/pantalla-puente.js': /kpant: '1'/, 'voz-chico/chico.js': /vozChico: 'enlazar'/,
  'infra/cloudflare/alma-puente.js': /searchParams\.get\('voz'\)/, 'infra/cloudflare/los4-puerta.js': /mejora: 1/, 'infra/cloudflare/meta-puerta.js': /puertaMeta: 1/, 'infra/cloudflare/vigia-alma.js': /"salud":1/,
  '.github/workflows/buscador-paralelo.yml': /buscador\.py/, '.github/workflows/claudio-respaldo.yml': /'claudio': 'trabados'/, '.github/workflows/claudio.yml': /claudio\.py/, '.github/workflows/hacer-video.yml': /hacer_video\.py/,
  '.github/workflows/modelo-alma.yml': /'modeloAlmaFuentes'/, '.github/workflows/para-alma-aviso.yml': /paraAlmaAviso/, '.github/workflows/publicar-paginas.yml': /publicar-paginas\.py/, '.github/workflows/publicar-web.yml': /cupo_kv\.py/,
  '.github/workflows/ver-video.yml': /ver_video\.py/, '.github/workflows/vigia-alma.yml': /"salud":1/ };
{ const EXEC = (leer(path.join(RAIZ, 'infra/cloudflare/vigia-alma.js')).match(/macros\/s\/([\w-]+)\/exec/) || [])[1];
  const lista = execFileSync('git', ['-c', 'core.quotepath=off', '-C', RAIZ, 'grep', '-l', EXEC], { encoding: 'utf8' }).trim().split('\n').filter(f => !/\.md$|^traslado\/|^apps-script\/|^entrada-fija\//.test(f));
  const sueltos = lista.filter(f => { const t = leer(path.join(RAIZ, f)); return QUIEN[f] ? !QUIEN[f].test(t) : !/["']?(hub|dsBot)["']?: ?1/.test(t); });
  ok(lista.length > 20 && !sueltos.length, '5. los ' + lista.length + ' archivos que le hablan al Hub dicen a qué puerta van' + (sueltos.length ? '. Anota en ENTRAN y QUIEN de .github/entrada-hospitable.js: ' + sueltos.join(', ') : '')); }
process.exit(fallo);
