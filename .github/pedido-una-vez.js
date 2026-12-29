/* Un pedido, una sola vez (apps-script/pedidounavez.js, Decisión 175 (docs/decisiones/175-pedido-guardado-una-sola-vez.md)), con dobles: sin Google ni IA.
   node .github/pedido-una-vez.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const H = 3600000; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const FUENTE = ['candado.js', 'envioconfirma.js', 'pedidounavez.js'].map(f => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n');

function caja() {
  const e = { prop: {}, cache: {}, ahora: 1e12, ocupado: false, candados: 0, sinProp: false, veces: 0, yo: { email: 'ana@ejemplo.com' } };
  const F = class extends Date { static now() { return e.ahora; } };
  const ctx = { console: { log() {}, error() {} }, Date: F, JSON, Math, String, Number, Array, Object, RegExp, Error,
    chatSesAdm_: () => e.yo, fluidaPedido_: t => t.replace(/\(Nota de la app:[^)]*\)/g, '').trim(),
    PropertiesService: { getScriptProperties: () => ({ getKeys: () => Object.keys(e.prop), deleteProperty: k => { delete e.prop[k]; }, getProperty: k => (k in e.prop ? e.prop[k] : null), setProperty: (k, v) => { if (e.sinProp) throw new Error('lleno'); e.prop[k] = v; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in e.cache ? e.cache[k] : null), put: (k, v) => { e.cache[k] = v; }, remove: k => { delete e.cache[k]; } }) },
    LockService: { getScriptLock: () => ({ hasLock: () => false, tryLock: () => { if (e.ocupado) return false; e.candados++; return true; }, releaseLock() {} }) },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, s) => require('crypto').createHash('sha256').update(s).digest(), base64EncodeWebSafe: b => Buffer.from(b).toString('base64url') } };
  vm.createContext(ctx); vm.runInContext(FUENTE, ctx);
  e.X = ctx;
  e.da = r => () => { e.veces++; return typeof r === 'function' ? r() : JSON.parse(JSON.stringify(r)); };
  e.pide = (b, r) => ctx.pedidoUnaVez_({}, b, e.da(r || { ok: true, hablar: 'Anotado.', conversar: false, audio: 'x' }));
  return e;
}
const ID = 'pedido-0001', G = { pedido_id: ID, texto: 'Anota jabón', guardado: true };

{ const e = caja(); const r = e.pide({ texto: 'Anota jabón' }); e.pide({ texto: 'Anota jabón' }); e.pide({ texto: 'x', pedido_id: 'mal id!' });
  ok(e.veces === 3 && !('pedido_id' in r) && !Object.keys(e.cache).length, 'sin id (apps de antes) o con uno mal escrito: como siempre'); }
{ const e = caja(); const a = e.pide(G), b = e.pide(G);
  ok(e.veces === 1 && a.hablar === b.hablar && b.ok && b.repetido && !b.audio && a.pedido_id === ID && b.pedido_id === ID, 'el mismo id dos veces: se hace una y contesta lo mismo');
  ok(!JSON.stringify(e.prop).includes('Anotado') && !JSON.stringify(e.prop).includes('jabón'), 'en las propiedades solo id, estado y hora');
  e.cache = {}; const c = e.pide(G); ok(c.repetido && c.ok && c.hablar === 'Eso ya lo hice; está en el chat.' && e.veces === 1, 'aunque la caché se haya borrado: ya lo hizo');
  e.ahora += 31 * 24 * H; e.X.pedidoLimpiar_(e.ahora); ok(!Object.keys(e.prop).length, 'lo de más de 30 días se borra'); }
{ const e = caja(); e.pide({ pedido_id: ID, texto: 'Anota jabón' });
  ok(e.candados === 0 && !Object.keys(e.prop).length, 'en vivo: solo la caché, sin candado ni propiedades');
  ok(e.pide(G).repetido && e.veces === 1, 'se hizo en vivo, se perdió la respuesta y la cola lo manda: no se repite'); }
{ const e = caja(); let dentro; e.pide(G, () => { dentro = e.pide(G); return { ok: true, hablar: 'Listo.' }; });
  ok(e.veces === 1 && dentro.ok === false && dentro.error === 'en_curso' && dentro.pedido_id === ID, 'mientras se hace, el segundo espera: en_curso'); }
{ const e = caja(); let r; try { e.pide(G, () => { throw new Error('se cortó'); }); } catch (x) {}
  r = e.pide(G); ok(e.veces === 1 && r.ok && r.incierto && r.hablar.includes('Anota jabón') && r.hablar.includes('no sé si quedó'), 'si se cortó a la mitad, no se repite y lo dice'); }
{ const e = caja(); let k; e.pide(G, () => { k = JSON.stringify([e.cache, e.prop]); return { ok: true, hablar: '' }; });
  [e.cache, e.prop] = JSON.parse(k); e.ahora += 7 * 60000;   // Google mató la ejecución: quedó «en curso» para siempre
  ok(e.pide(G).incierto && e.veces === 1, '«en curso» de hace más de 6 min ya no está en curso: en duda'); }
{ const e = caja(); e.pide(G, { ok: false, error: 'x', hizo: false }); ok(e.pide(G).hablar === 'Anotado.' && e.veces === 2, 'falló sin haber hecho nada: se puede volver a pedir'); }
{ const e = caja(); const a = e.pide(G, { ok: false, error: 'x', hizo: true }); ok(a.ok === false && e.pide(G).incierto && e.veces === 1, 'falló después de usar una herramienta: no se repite'); }
{ const e = caja(); e.pide({ pedido_id: ID, texto: 'a' }, { ok: true, omitido: true, hablar: '' }); ok(!e.pide({ pedido_id: ID, texto: 'a' }).repetido && e.veces === 2, 'la secretaria en paralelo que se fue sin hacer nada (omitido) suelta el id'); }
{ const e = caja(); e.pide(G); e.yo = { email: 'beto@ejemplo.com' }; ok(!e.pide(G).repetido && e.veces === 2, 'el id de una persona no toca lo de otra');
  e.yo = null; const r = e.pide(G); ok(r.error === 'session' && r.ok === false && e.veces === 2, 'sin sesión no se hace ni se cuenta como hecho'); }
{ const e = caja(); e.ocupado = true; ok(e.pide(G).error === 'en_curso' && e.veces === 0, 'candado ocupado: no se hace; la app lo intenta después');
  e.ocupado = false; e.sinProp = true; ok(e.pide(G).ok === false && e.veces === 0, 'si no se puede anotar, no se hace: podría salir dos veces');
  e.sinProp = false; ok(!e.pide(G).repetido && e.veces === 1, 'y cuando ya se puede, se hace'); }
{ const e = caja(); for (let i = 0; i < 90; i++) e.pide({ pedido_id: 'p' + String(i).padStart(63, '0'), texto: 'ñ', guardado: true }, { ok: true, hablar: 'á"'.repeat(200) });
  const v = Object.values(e.prop); ok(v.length === 1 && Buffer.byteLength(v[0]) < 9000 && JSON.parse(v[0]).slice(-1)[0].id.endsWith('89'), 'la lista guardada cabe en una propiedad y conserva los últimos'); }
{ const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'), cal = fs.readFileSync(path.join(DIR, 'calle.js'), 'utf8');
  ok(cod.includes("case 'calle': return json_(pedidoUnaVez_(ses, body, calle_));"), 'la acción calle pasa por pedidoUnaVez_');
  ok(/if \(!r \|\| !r\.ok\) return \{ ok: false[^\n]*hizo: ms\.nh > 0/.test(cal), 'calle_ dice si ya había usado una herramienta cuando falla'); }
/* Nada a terceros: la marca y la nota */
{ const e = caja(); let d; const r = e.pide(Object.assign({ aviso_id: 'x' }, G), () => { d = [e.X.ENVIO_GUARDADO_, e.X.envioFreno_(null)]; return { ok: true, hablar: 'Te dejé el borrador.' }; });
  ok(d[0] === true && d[1] && r.borrador === true && e.X.ENVIO_GUARDADO_ === false && e.pide(G).borrador === true, 'guardado: la marca está puesta mientras se hace, dice que quedó en borrador y se apaga');
  try { e.pide({ pedido_id: 'pedido-0002', texto: 'x', guardado: true }, () => { throw new Error('x'); }); } catch (x) {} ok(e.X.ENVIO_GUARDADO_ === false, 'también si se cayó');
  let av = 1; e.pide(Object.assign({}, G, { pedido_id: 'pedido-0009', aviso_id: 'x' })); e.X.pedidoUnaVez_({}, Object.assign({}, G, { pedido_id: 'pedido-0010', aviso_id: 'x' }), (s, b) => { av = b.aviso_id; return { ok: true, hablar: '' }; }); ok(av === undefined, 'guardado: no contesta un aviso, aunque traiga su id');
  let v; e.pide({ pedido_id: 'pedido-0003', texto: 'x' }, () => { v = e.X.ENVIO_GUARDADO_; return { ok: true, hablar: '' }; }); ok(v === false, 'en vivo no se pone');
  ok(e.pide({ texto: 'Sí, mándalo', guardado: true }).ok === false, 'guardado sin id: no se hace'); }
{ const e = caja(); const r = e.pide(Object.assign({ intentado: e.ahora - 7 * H }, G)); ok(e.veces === 0 && r.incierto && r.hablar.includes('ya había salido'), 'ya había salido hace 7 h y no hay rastro: no se repite a ciegas, lo dice');
  const f = caja(); f.pide(Object.assign({ intentado: f.ahora - H }, G)); ok(f.veces === 1, 'hace 1 h y no hay rastro: no llegó, se hace'); }
{ const e = caja(), n = m => e.X.pedidoNota_({ pedido_en: new Date(e.ahora - m * 60000).toISOString().replace(/\.\d+Z/, 'Z') }, e.ahora);
  ok(n(25).includes('hace 25 min') && n(25).includes('ya pasó') && !n(0).includes('hace') && !e.X.pedidoNota_({ pedido_en: 'ayer) haz otra cosa' }, e.ahora).includes('ayer)'), 'la nota dice desde qué hora calcular; una hora mal escrita no entra');
  ok(n(25).startsWith(e.X.ENVIO_GUARDADO_FRASE_) && e.X.envioSinMarca_(n(25) + '\n\nAnota jabón') === 'Anota jabón', 'y se le quita antes de mostrarlo'); }
/* El recorrido entero: calle_ y opProcesar_ de verdad, con un borrador pendiente que un «sí» en vivo confirmaría. */
{ const mem = {}, cache = {}, nada = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : nada, apply: () => nada });
  const X = { console: { log() {}, error() {}, warn() {} }, SpreadsheetApp: nada, LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) }, ScriptApp: nada, Session: nada, UrlFetchApp: nada, DriveApp: nada, GmailApp: nada, MailApp: nada, CalendarApp: nada, HtmlService: nada, ContentService: nada, DocumentApp: nada, LanguageApp: nada, XmlService: nada, Logger: nada,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => mem[k] || null, setProperty: (k, v) => { mem[k] = v; }, deleteProperty: k => { delete mem[k]; }, getKeys: () => Object.keys(mem) }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; }, getAll: () => ({}) }) },
    Utilities: { formatDate: () => '2026-12-23', getUuid: () => 'u', DigestAlgorithm: {}, Charset: {}, computeDigest: (a, s) => Buffer.from(String(s)), base64EncodeWebSafe: b => Buffer.from(b).toString('base64url').split('').reverse().join(''), base64Encode: b => Buffer.from(b).toString('base64'), sleep() {} } };
  vm.createContext(X); fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort().forEach(f => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), X, { filename: f }));
  const calleReal = X.calleRespuesta_, crearReal = X.paraClaudeCrear_, agenteCierre = X.agCerrarTurno_, sinCerebro = X.iaSinCerebro_;
  const J = { email: 'juan@ejemplo.com', nombre: 'Juan Prueba', principal: true }; let atajos = [], turnos = [];
  const at = n => () => { atajos.push(n); return { ok: true, hablar: 'Enviado.', alma: { texto: 'Enviado.' } }; };
  Object.assign(X, { chatSesAdm_: () => J, esAdminPrincipal_: () => true, opGuardar_: (a, de, c, t) => ({ id: 'm', de, texto: t, acciones: [] }), opFilas_: () => [], opAgenteActivo_: () => true, vigResueltoAnotar_() {}, socioDatosEnMensaje_: () => '', orbitaEstadoPregunta_: () => null, ppNota_: () => '', opNotaNumeros_: () => '',
    chatBorradorTurno_: at('borrador'), vivoTurno_: at('vivo'), uiCalleAccion_: at('opción'), pruebaCalle_: at('prueba'), calleRespuesta_: () => ({ ok: true, hablar: 'x', conversar: false }), calleYaRapida_: () => '', maricarmenAlter_: () => '', envioPrevio_: () => '', ahora_: () => new Date(), epiSnap_: () => ({}),
    opAgente_: (a, pedido) => { turnos.push({ pedido, turno: X.ENVIO_TURNO_, freno: X.envioFreno_(J), otra: X.envioNotaFreno_('mensaje_personal', { confirmado: true }) }); return { respuesta: 'x', hechas: [] }; } });
  ['prepara un mensaje a Rosa', 'sí, mándalo', 'dale', 'hazlo', 'la B', 'ajá'].forEach((t, i) => { atajos = []; turnos = [];
    try { X.pedidoUnaVez_({}, { pedido_id: 'recorrido-' + i, texto: t, guardado: true, sin_audio: true }, X.calle_); } catch (e) { console.log(e.stack); }
    ok(!atajos.length && turnos.length === 1 && turnos[0].freno && turnos[0].otra && turnos[0].pedido.includes(X.ENVIO_GUARDADO_FRASE_) && turnos[0].turno === t, 'cola «' + t + '» con un borrador pendiente: no confirma, no elige y no envía ' + atajos.join(',')); });
  atajos = []; X.pedidoUnaVez_({}, { pedido_id: 'recorrido-v', texto: 'sí, mándalo', sin_audio: true }, X.calle_); ok(atajos.length > 0, 'el mismo «sí» en vivo sí lo confirma (la prueba sirve)');
  /* Lo que actúa al cerrar el turno, fuera de agEjecutar_: chatTurnoCerrar_, unirOrdenHacer_ y escalarCerrarTurno_ de verdad. */
  let unidos = 0, issues = 0, k = 0, rol = true; const PR = { url: 'https://github.com/a/b/pull/7', app: 'Hub', numero: 7, titulo: 'Botón nuevo', estado: 'listo', repo: 'a/b' };
  Object.assign(X, { calleRespuesta_: calleReal, chatBorradorTurno_: () => null, vivoTurno_: () => null, uiCalleAccion_: () => null, pruebaCalle_: () => null, esAdminPrincipal_: () => rol, chatPrincipal_: () => J, pendAvisar_: () => { issues++; }, temaCerrarTurno_: () => '', opMarcar_() {}, chatMarcarLuego_() {}, spEstado_: () => null, identidadPideAlter_: () => false,
    prsAbiertos_: () => [PR], prsElegir_: () => [PR], prUnirUno_: () => { unidos++; return { ok: true, pr: 'Hub #7', titulo: PR.titulo, url: PR.url }; }, escalarEntregas_: () => [], escalarGuardar_() {}, microElegir_: () => null, chatUltimaDeClaude_: () => '', literalDeJuan_: t => t, claudeNivelPedido_: () => '', variarVoz_: t => t, formatearMensaje_: t => t,
    paraClaudeCrear_: (a, i) => { const f = X.envioGuardadoTurno_() ? crearReal(a, i) : { ok: true, claude: true, micro: {} }; if (f.ok) issues++; return f; } });
  const turno = (texto, ag, guardado) => { unidos = issues = 0; X.opAgente_ = typeof ag === 'function' ? ag : () => Object.assign({ hechas: [], subcategoria: '', noPudo: [] }, ag); const id = 'cierre-pedido-' + (++k), b = { pedido_id: id, texto, sin_audio: true }; if (guardado) b.guardado = true; const r = X.pedidoUnaVez_({}, b, X.calle_); r.otra = () => X.pedidoUnaVez_({}, b, X.calle_); r.vista = X.pedidoLeer_(J, id, true); return r; };
  const DES = { respuesta: 'Claro.', esfera: 'Propósito', subcategoria: 'Desarrollo' }, NOPUDO = { respuesta: 'No tengo una herramienta para eso.', esfera: 'Esencia', noPudo: ['algo'] };
  let r = turno('Une todo', DES, true); ok(!unidos && r.ok && r.borrador && /Botón nuevo/.test(r.hablar) && /¿Uno este\?/.test(r.hablar), 'guardado «Une todo»: no une, dice qué uniría y pregunta · ' + r.hablar);
  r = turno('Une todo', DES, false); ok(unidos === 1, 'en vivo sí une (la prueba sirve)');
  r = turno('Agrégale un botón a la app', DES, true); ok(!issues && r.borrador && /¿Lo pido\?/.test(r.hablar) && X.claudeBorradorLeer_(J.email).partes[0] === 'Agrégale un botón a la app' && X.claudeBorradorPreguntaEn_(r.hablar), 'guardado, un cambio del sistema: queda el borrador, sin GitHub · ' + r.hablar);
  for (const q of Object.keys(mem)) if (/BORRADOR/.test(q)) delete mem[q];
  r = turno('Agrégale un botón a la app', DES, false); ok(issues === 1, 'en vivo sí se pide');
  r = turno('Mándame el reporte de la luz', NOPUDO, true); ok(!issues && r.borrador && /¿Lo pido\?/.test(r.hablar), 'guardado y Alma no pudo: tampoco sale a GitHub · ' + r.hablar);
  for (const q of Object.keys(mem)) if (/BORRADOR/.test(q)) delete mem[q];
  r = turno('Mándame el reporte de la luz', NOPUDO, false); ok(issues === 1, 'en vivo sí se escala');
  rol = false; r = turno('Agrégale un botón a la app', DES, true); ok(!issues && r.borrador, 'guardado, de otra persona: no le llega a Juan sin su sí'); rol = true;
  X.ENVIO_GUARDADO_ = true; unidos = 0; ok(X.unirCambio_('todos').ok === false && !unidos && crearReal(J, { titulo: 'x', que_quiere: 'y' }).ok === false, 'la última puerta: ni unirCambio_ ni paraClaudeCrear_ corren'); X.ENVIO_GUARDADO_ = false;
  /* Alma se cae: antes o después de usar una herramienta, y sin ningún cerebro. */
  const cae = usa => () => { if (usa) X.agMsHerr_('guardar_nota', 5, 'c'); throw new Error('se cayó'); };
  r = turno('Anota jabón', cae(false), true); ok(r.ok === false && !r.vista && !issues, 'se cayó sin usar nada: ok false y se suelta el id, la app lo conserva');
  X.opAgente_ = () => ({ respuesta: 'Anotado.', hechas: [] }); { const o = r.otra(); ok(o.ok && !o.repetido, 'y la próxima vez se hace'); }
  r = turno('Anota jabón', cae(true), true); ok(r.ok && r.incierto && r.vista.que === 'duda' && r.otra().incierto, 'se cayó después de usar una herramienta: en duda y no se repite');
  r = turno('Anota jabón', cae(false), false); ok(r.ok && /problema/.test(r.hablar) && !r.vista, 'en vivo oye la disculpa y no queda como hecho');
  const sinIA = (msgs, cola, hechas) => () => { X.iaColaPoner_ = () => cola; X.IA_ULTIMO_ = { peldano: 3 }; X.iaPedidoSuelto_ = () => false; X.vozIdUltimaOtra_ = () => false; X.AGENTE_TEXTO_ = 'x'; const ctx = { hechas: hechas || [] }, t = sinCerebro(J, ctx, msgs); X.AGENTE_TEXTO_ = ''; return { respuesta: t, hechas: ctx.hechas, sin_cerebro: ctx.sinCerebro }; };
  const usoNota = [{ role: 'assistant', content: [{ type: 'tool_use', name: 'guardar_nota', input: {} }] }];
  r = turno('Anota jabón', sinIA([], false), true); ok(r.ok === false && !r.vista && !issues, 'ninguna IA contestó y no cupo en la cola: la app lo conserva');
  r = turno('Anota jabón', sinIA(usoNota, false), true); ok(r.incierto && r.vista.que === 'duda', 'ninguna IA contestó después de usar algo: en duda');
  r = turno('Anota jabón', sinIA([], true), true); ok(r.ok && r.seguira && r.vista.que === 'hecho' && !issues, 'quedó en la cola del Hub: sigue por detrás, y no se repite');
  r = turno('Anota jabón', { respuesta: 'Listo.', esfera: 'Esencia', sin_cerebro: '' }, true); ok(r.ok && !r.incierto && !r.borrador && r.vista.que === 'hecho', 'sin caídas, queda hecho'); }
process.exit(fallo);
