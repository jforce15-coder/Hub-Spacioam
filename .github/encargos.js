/* Prueba con dobles del encargo preparado y sus láminas (apps-script/encargos.js): sin Drive, Meta ni IA.
   Decisión 225 (docs/decisiones/225-encargo-preparado-y-laminas.md)
   node .github/encargos.js [apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.resolve(process.argv[2] || 'apps-script'), leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
let malas = 0; const ok = (c, t) => { if (!c) { malas++; console.error('::error::' + t); } };
const JUAN = 'juan@ejemplo.com', HUB = 'hub@ejemplo.com', TEL = '34600000000';
const us = e => ({ getEmail: () => e });
function sacar(src, n) { const i = src.indexOf('function ' + n + '('); if (i < 0) throw new Error('falta ' + n); let k = src.indexOf('{', i), d = 0; for (; k < src.length; k++) { if (src[k] === '{') d++; if (src[k] === '}' && !--d) break; } return src.slice(i, k + 1); }
const BASE = { persona: 'Tienda', numero: TEL, texto: 'Hola, soy Alma.', objetivo: 'Saber si lo tienen y el precio', cuando: '2026-12-28 07:30', zona: 'Europe/Madrid',
  laminas: [{ archivo: 'a.png', que: 'El modelo', inicio: true }, { archivo: 'b.png', que: 'El color' }] };
function caja(o) {
  o = o || {};
  const props = {}, meta = [], notas = [], filas = [], errores = [];
  const F = (n, x) => Object.assign({ n, getId: () => 'id-' + n, isTrashed: () => false, getOwner: () => us(JUAN), getEditors: () => [us(HUB)], getViewers: () => [], getSharingAccess: () => 'PRIVATE', getSize: () => 1000,
    getMimeType: () => 'image/png', getName: () => n, getBlob: () => ({ getDataAsString: () => JSON.stringify(Object.assign({}, BASE, o.json)), getContentType: () => 'image/png', getName: () => n }) }, x || {});
  const archivos = o.archivos ? o.archivos(F) : [F('mi-encargo.json'), F('a.png'), F('b.png')];
  const it = l => { let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; };
  const carpeta = Object.assign({ getSharingAccess: () => 'PRIVATE', getOwner: () => us(JUAN), getEditors: () => [us(HUB)], getViewers: () => [], getFilesByName: n => it(archivos.filter(f => f.n === n)) }, o.carpeta || {});
  const ctx = { console: { error: e => errores.push(String(e)), log() {} }, Date, JSON, Math, String, Number, Array, Object, RegExp, isNaN, CFG: { TZ: 'America/Guatemala' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    DriveApp: { Access: { PRIVATE: 'PRIVATE' }, getFolderById: () => ({ getOwner: () => us(JUAN), getFoldersByName: () => it(o.sinCarpeta ? [] : [carpeta]) }), getFileById: id => { const f = archivos.find(x => x.getId() === id); if (!f) throw new Error('no está'); return f; } },
    Session: { getEffectiveUser: () => us(HUB) }, vvCarpetaDev_: () => 'raiz', normTel_: t => String(t || '').replace(/\D/g, ''), fin8_: t => String(t).replace(/\D/g, '').slice(-8),
    salidaSueltaMal_: () => '', candadoTomar_: () => () => {}, personalNotar_: (w, q, t) => notas.push(t), progLista_: () => o.lista || [],
    progCrear_: (adm, x) => { filas.push(x); return { ok: true, id: 'pg1', cuando: 'lunes 28, 07:30 (Europe/Madrid)' }; },
    waEnviarDocumento_: (w, b, l, op) => { if (o.metaFalla && o.metaFalla()) return { ok: false, error: 'Meta 500' }; meta.push({ w, l, foto: !!(op && op.imagen) }); return { ok: true }; } };
  vm.createContext(ctx); vm.runInContext(sacar(leer('hilounico.js'), 'hiloPrivada_') + '\n' + leer('encargos.js'), ctx);
  return { ctx, props, meta, notas, filas, errores, archivos };
}
const adm = { email: JUAN };

/* 1 · Se programa como mensaje personal, con lo que hay que averiguar y sus láminas. */
{ const c = caja(), r = c.ctx.encargoProgramar_(adm, 'mi-encargo'), f = c.filas[0];
  ok(r.ok && r.laminas === 2 && f && f.tipo === 'personal' && f.zona === 'Europe/Madrid' && f.extra.objetivo === BASE.objetivo && f.extra.laminas.length === 2, '1 · el encargo queda programado, personal, con su objetivo y sus láminas');
  ok(!c.meta.length, '1 · programar no manda nada'); }
/* 2 · Sin privacidad, sin dueño, repetido o incompleto: no se programa. */
[['carpeta con enlace', { carpeta: { getSharingAccess: () => 'ANYONE_WITH_LINK' } }], ['carpeta con otra persona', { carpeta: { getViewers: () => [us('otro@ejemplo.com')] } }], ['sin carpeta', { sinCarpeta: true }],
  ['el archivo no es de Juan', { archivos: F => [F('mi-encargo.json', { getOwner: () => us(HUB) }), F('a.png'), F('b.png')] }], ['encargo repetido', { archivos: F => [F('mi-encargo.json'), F('mi-encargo.json'), F('a.png'), F('b.png')] }],
  ['lámina compartida', { archivos: F => [F('mi-encargo.json'), F('a.png', { getSharingAccess: () => 'ANYONE_WITH_LINK' }), F('b.png')] }], ['lámina que no es imagen', { archivos: F => [F('mi-encargo.json'), F('a.png', { getMimeType: () => 'application/pdf' }), F('b.png')] }],
  ['lámina que falta', { archivos: F => [F('mi-encargo.json'), F('a.png')] }], ['sin objetivo', { json: { objetivo: '' } }], ['sin número', { json: { numero: '' } }], ['sin hora', { json: { cuando: '' } }],
  ['ya programado', { lista: [{ para: BASE.persona, texto: BASE.texto }] }]].forEach(([t, o]) => { const c = caja(o), r = c.ctx.encargoProgramar_(adm, 'mi-encargo'); ok(!r.ok && r.error && !c.filas.length, '2 · ' + t + ': no se programa'); });
['../otro', 'Mi Encargo', '', 'a.json'].forEach(n => ok(!caja().ctx.encargoProgramar_(adm, n).ok, '2 · nombre no válido: «' + n + '»'));
/* 3 · Las láminas: las de inicio una vez, las demás solo si están en la lista, y nunca dos veces. */
{ const c = caja(), L = [{ id: 'id-a.png', que: 'El modelo', inicio: true }, { id: 'id-b.png', que: 'El color', inicio: false }];
  ok(c.ctx.laminasSalir_(TEL, 'inicio') === 0, '3 · sin láminas guardadas no sale nada');
  c.ctx.laminasGuardar_(TEL, L);
  ok(c.ctx.laminasSalir_(TEL, 'inicio') === 1 && c.meta[0].l === 'El modelo' && c.meta[0].foto && c.meta[0].w === TEL, '3 · sale la de inicio, como foto y con lo que muestra');
  ok(c.ctx.laminasSalir_(TEL, 'inicio') === 0 && !/1\. El modelo/.test(c.ctx.laminasBloque_(TEL)) && /2\. El color/.test(c.ctx.laminasBloque_(TEL)), '3 · no se repite y ya no se ofrece');
  ok(c.ctx.laminasSalir_(TEL, [1, 9, 'id-otro', -1]) === 0, '3 · un número fuera de la lista no manda nada');
  ok(c.ctx.laminasSalir_(TEL, ['2']) === 1 && c.meta.length === 2 && c.ctx.laminasBloque_(TEL) === '', '3 · la que Alma elige sale una vez');
  ok(c.ctx.laminasSalir_('34611111111', [1]) === 0, '3 · otra persona no recibe las de esta conversación');
  ok(c.notas.length === 2, '3 · cada lámina queda en la conversación');
  c.ctx.laminasGuardar_(TEL, []); ok(!Object.keys(c.props).length, '3 · un encargo nuevo sin láminas borra las de antes'); }
/* 4 · Si Meta falla, vuelve a quedar disponible; si dejó de ser privada, no sale. */
{ let f = true; const c = caja({ metaFalla: () => f }); c.ctx.laminasGuardar_(TEL, [{ id: 'id-a.png', que: 'El modelo', inicio: true }]);
  ok(c.ctx.laminasSalir_(TEL, 'inicio') === 0 && c.errores.length === 1, '4 · Meta falla: se anota'); f = false;
  ok(c.ctx.laminasSalir_(TEL, 'inicio') === 1, '4 · y se puede mandar después');
  const d = caja(); d.ctx.laminasGuardar_(TEL, [{ id: 'id-a.png', que: 'x', inicio: true }]); d.archivos[1].getSharingAccess = () => 'ANYONE_WITH_LINK';
  ok(d.ctx.laminasSalir_(TEL, 'inicio') === 0 && !d.meta.length, '4 · una lámina que dejó de ser privada no sale');
  const g = caja(); g.ctx.laminasGuardar_(TEL, [{ id: 'id-a.png', que: 'x', inicio: true }]); g.archivos[1].isTrashed = () => true;
  ok(g.ctx.laminasSalir_(TEL, 'inicio') === 0 && !g.meta.length, '4 · una lámina en la papelera no sale'); }
/* 5 · Conectado: el programado lleva su objetivo, el issue solo el nombre y la conversación ofrece las láminas. */
{ const P = leer('programados.js'), Q = leer('paraalma.js'), C = leer('contacto.js');
  ok(/x\.objetivo \|\| ''/.test(sacar(P, 'progProcesar_')) && /laminas: x\.laminas/.test(sacar(P, 'progProcesar_')) && /progExtra_\(id\)/.test(sacar(P, 'progCancelar_')), '5 · el programado manda su objetivo y sus láminas, y al cancelarlo se borran');
  ok(/laminasBloque_\(wa\)/.test(sacar(C, 'personalEntrante_')) && /laminasSalir_\(wa, out\.laminas\)/.test(sacar(C, 'personalEntrante_')) && /laminasSalir_\(wa, 'inicio', \{ yaVentana: true \}\)/.test(sacar(C, 'waPendienteSoltar_')), '5 · la conversación personal ofrece y manda las láminas');
  const ctx = { ENCARGO_NOMBRE_RE_: /^[a-z0-9][a-z0-9-]{2,60}$/, PARA_ALMA_VIGENCIA_: 864e5, PARA_ALMA_CANAL_: 'instruccion', Date, JSON, String, console, encargoProgramar_: () => ({ ok: true, id: 'pg1', para: 'Tienda Secreta', cuando: 'lunes 28', laminas: 2 }), opGuardar_: () => {}, paraAlmaPublico_: t => t };
  vm.createContext(ctx); vm.runInContext(sacar(Q, 'paraAlmaLeer_') + sacar(Q, 'paraAlmaEncargo_'), ctx);
  const l = j => ctx.paraAlmaLeer_(JSON.stringify(j), new Date().toISOString());
  ok(l({ encargo: 'mi-encargo' }).encargo === 'mi-encargo' && !l({ encargo: '../x' }).ok && !l({ encargo: 'mi-encargo', instruccion: 'y además…' }).ok && !l({}).ok && l({ instruccion: 'Hola' }).ok, '5 · el issue lleva solo el nombre del encargo, sin instrucción al lado');
  const r = ctx.paraAlmaEncargo_(adm, 'mi-encargo'); ok(r.ok && !/Tienda Secreta/.test(r.texto) && /pg1/.test(r.texto) && /Tienda Secreta/.test(r.resp), '5 · en el issue no sale a quién; en el chat de Juan sí'); }
/* 6 · Acaba de contestar a la plantilla y su mensaje todavía no está en la hoja: salen el texto y las de inicio (funciones reales). */
{ const c = caja(), red = [], C = leer('contacto.js');
  Object.assign(c.ctx, { waVentana_: () => false, waCfg_: () => ({ token: 't', phoneId: 'p' }), acortarEnTexto_: t => t, hojaWA_: () => ({ appendRow() {} }), celdaSegura_: x => x, esAcuseCorto_: () => true, contactoRegistrar_: () => {},
    waEnviar_: (w, t, o) => { if (!o || !o.yaVentana) return { ok: false }; red.push('texto'); return { ok: true, id: 'm1' }; },
    uf_: (u, o) => { if (/\/media$/.test(u)) return { getContentText: () => '{"id":"m"}', getResponseCode: () => 200 }; red.push(JSON.parse(o.payload).type); return { getResponseCode: () => 200, getContentText: () => '{}' }; } });
  vm.runInContext(sacar(leer('archivos.js'), 'waEnviarDocumento_') + '\n' + sacar(C, 'waPendienteSoltar_'), c.ctx);
  c.props.WA_PEND = JSON.stringify({ [TEL.slice(-8)]: [{ texto: 'Hola', ts: 1, nombre: 'Tienda' }] });
  c.ctx.laminasGuardar_(TEL, [{ id: 'id-a.png', que: 'El modelo', inicio: true }, { id: 'id-b.png', que: 'El color', inicio: false }]);
  c.ctx.waPendienteSoltar_(TEL, { texto: 'Hola, dime' });
  ok(red.join() === 'texto,image', '6 · al contestar salen el texto y la lámina de inicio, en ese orden (' + red.join() + ')'); }
/* 7 · Una conversación larga no pasa del tope de una propiedad: se van sus notas más viejas. */
{ const c = caja(); Object.assign(c.ctx, { Utilities: { newBlob: t => ({ getBytes: () => Buffer.from(t) }) }, proyNotar_: () => {} });
  vm.runInContext(sacar(leer('contacto.js'), 'personalNotar_'), c.ctx);
  c.props.WA_RELAY = JSON.stringify({ [TEL.slice(-8)]: { wa: TEL, objetivo: 'ó'.repeat(1500), h: [], hasta: Date.now() + 1e6 } });
  for (let i = 0; i < 16; i++) c.ctx.personalNotar_(TEL, 'ella', i + ' ' + 'á'.repeat(698));
  const r = JSON.parse(c.props.WA_RELAY)[TEL.slice(-8)];
  ok(Buffer.byteLength(c.props.WA_RELAY) <= 9000 && /^15 /.test(r.h[r.h.length - 1].t), '7 · 16 mensajes largos caben y queda el último'); }
/* 8 · Qué pasó con un encargo que ya salió: por su nombre o su id, sin IA y sin decir a quién, de qué ni el texto (30-dic-2026). */
{ const c = caja(), T0 = Date.parse('2026-12-28T06:30:00Z'), P = leer('programados.js'), Q = leer('paraalma.js'), E = leer('entrega.js'); let F = [], W = [], modo = { ok: true, modo: 'texto' };
  const hoja = l => ({ getLastRow: () => l.length + 1, getLastColumn: () => 14, appendRow: r => l.push(r.slice()), getRange: (f, k, n, m) => ({ getValues: () => l.slice(f - 2, f - 2 + (n || 1)).map(x => x.slice(k - 1, k - 1 + (m || 1))), setValues: v => v.forEach((x, i) => x.forEach((y, z) => { if (f > 1) l[f - 2 + i][k - 1 + z] = y; })), setValue: v => { l[f - 2][k - 1] = v; },
    createTextFinder: t => ({ matchEntireCell: () => ({ findAll: () => l.map((x, i) => ({ x, i })).filter(o => o.x[1] === t).map(o => ({ getRow: () => o.i + 2 })) }) }) }) });
  class Reloj extends Date { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
  Object.assign(c.ctx, { Date: Reloj, PARA_ALMA_VIGENCIA_: 864e5, hojaCrear_: () => hoja(F), hojaWA_: () => hoja(W), celdaSegura_: x => x, adminPorEmail_: () => adm, opGuardar_() {}, pendAvisar_: () => true, Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 16).replace('T', ' ') }, personalEnviar_: () => modo, waEnviarAlguien_: () => modo });
  vm.runInContext(P + '\n' + ['waEntregaMapa_', 'waEntrega_', 'waLlegada_', 'waPendDe_', 'waHistorialDe_'].map(n => sacar(E, n)).join('\n') + '\n' + ['paraAlmaLeer_', 'paraAlmaEjecutar_'].map(n => sacar(Q, n)).join('\n'), c.ctx); c.ctx.progFecha_ = () => new Date(T0);
  const pide = q => { const l = c.ctx.paraAlmaLeer_(JSON.stringify({ encargo_estado: q }), new Date(T0).toISOString()); return l.ok ? c.ctx.paraAlmaEjecutar_(adm, l) : l; }, iso = d => new Date(T0 + d).toISOString();
  const nuevo = (m, meta, pend, resp) => { F = []; W = resp ? [[iso(resp), TEL, 'Tienda', 'in', 'El precio es 250', '', '', '', '']] : []; modo = m; c.props.WA_ENTREGA = JSON.stringify(meta ? { [TEL.slice(-8)]: { estado: meta, ts: T0 + 1000 } } : {}); c.props.WA_PEND = JSON.stringify(pend ? { [TEL.slice(-8)]: [{ texto: BASE.texto, ts: T0 }] } : {});
    c.ctx.progCrear_(adm, { persona: BASE.persona, tel: TEL, texto: BASE.texto, cuando: '2026-12-28 00:30', tipo: 'personal', encargo: 'mi-encargo', extra: { objetivo: BASE.objetivo } }); const antes = pide('mi-encargo').texto; c.ctx.progProcesar_(); return antes; };
  const PRIV = new RegExp([BASE.persona, BASE.texto, BASE.objetivo, TEL, '250', 'Error crudo'].join('|')), dichos = [];
  ok(/todavía no sale/.test(nuevo({ ok: true, modo: 'texto' })) , '8 · antes de la hora: todavía no sale');
  [[{ ok: true, modo: 'texto' }, 'delivered', 0, 0, /salió completo y le llegó/], [{ ok: true, modo: 'texto' }, 'read', 0, 0, /lo leyó/], [{ ok: true, modo: 'texto' }, '', 0, 0, /todavía no confirma/], [{ ok: true, modo: 'plantilla' }, 'delivered', 1, 0, /salió la plantilla; el texto espera/], [{ ok: true, modo: 'guardado' }, '', 1, 0, /el texto espera/],
    [{ ok: true, modo: 'texto' }, 'failed', 0, 0, /WhatsApp no lo entregó/], [{ ok: true, modo: 'texto' }, 'read', 0, 36e5, /ya respondió/], [{ ok: false, error: 'Meta rechazó la plantilla: Error crudo ' + TEL }, '', 0, 0, /falló: la plantilla no se pudo usar/], [{ ok: false, error: 'Error crudo ' + BASE.persona }, '', 0, 0, /falló: por otra causa/]]
    .forEach(([m, meta, pend, resp, rx]) => { nuevo(m, meta, pend, resp); const r = pide('mi-encargo'), i = pide(F[0][0]); dichos.push(r.texto, r.resp); ok(r.ok && rx.test(r.texto) && i.texto === r.texto, '8 · ' + rx + ', por su nombre y por su id: ' + JSON.stringify(r)); });
  ok(dichos.every(t => t && !PRIV.test(t)), '8 · la respuesta nunca dice a quién, de qué, el texto ni el error tal cual');
  nuevo({ ok: true, modo: 'guardado' }, '', 1, 0); ok(/el mensaje sale cuando responda/.test(F[0][10]), '8 · uno que quedó guardado no se anota como enviado completo');
  nuevo({ ok: true, modo: 'texto' }, 'read', 0, -36e5); ok(!/respondió/.test(pide('mi-encargo').texto), '8 · lo que escribió antes no cuenta como respuesta');
  ok(!pide('otro-encargo').ok && !pide('../x').ok && !c.ctx.paraAlmaLeer_(JSON.stringify({ encargo_estado: 'mi-encargo', instruccion: 'y además…' }), new Date(T0).toISOString()).ok, '8 · uno que no existe, un nombre raro o con otra orden: no');
  ok(/encargo: nombre/.test(sacar(leer('encargos.js'), 'encargoProgramar_')), '8 · el programado guarda el nombre de su encargo'); }
if (malas) process.exit(1);
console.log('Encargo preparado y láminas: OK');
