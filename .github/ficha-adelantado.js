/* Prueba de la Ficha por adelantado (guardia 2-dic-2026, pedido pc1796248233843, #1193; apps-script/fichacache.js) con
   dobles: sin Google ni hojas. La ficha de la llamada de la app tardaba 16-18 s porque la Conversación del día
   (jornadaFicha_) y La lista (retFicha_ → listaFicha_) eran lentas. El reloj es de mentira: cada doble «tarda» sumando ms.
   1. La ficha de antemano (ligero) arma la Jornada y La lista aunque sean lentas y las deja en la caché.
   2. La ficha de la llamada, con Jornada (9 s) y La lista (7 s) lentas, sale en menos de 8 s: usa la caché, trae memoria
      y A la mano (sin tope) y la hora puesta al día.
   3. Pasados FICHA_CACHE_MIN_ (10 min), o con algo nuevo en su chat (fichaCacheMovio_), la Jornada se arma otra vez; La
      lista nunca se arma en la ficha: sale de su copia (hasta 30 min) y la pasada la renueva (fichaListaRenovar_).
   4. Una Conversación del día con «CONTEXTO RECIENTE» (volvió a hablar enseguida) no se usa de la caché.
   6. Guardia 7-dic-2026 (pc1796658549005 y parte 2 pc1796669343488, «retomar» 9-25 s): la ficha nunca arma La lista; con
      copia de más de 3 min la pide (r_pide), sin copia va sin ella (r_sin); la pasada la arma y, si no alcanza su plazo, no
      guarda una a medias; La lista con plazo (listaFuentes_ con seco) no cierra nada por vigencia y se corta (cortada).
   node .github/ficha-adelantado.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

function caja(o) {
  o = o || {};
  let desfase = 0; const tarda = ms => { desfase += ms || 0; };
  const RealDate = Date;
  const FakeDate = function (...a) { return a.length ? new RealDate(...a) : new RealDate(RealDate.now() + desfase); };
  FakeDate.now = () => RealDate.now() + desfase; FakeDate.UTC = RealDate.UTC; FakeDate.parse = RealDate.parse; FakeDate.prototype = RealDate.prototype;
  const cuenta = {}, cache = {};
  const c = (k) => { cuenta[k] = (cuenta[k] || 0) + 1; tarda((o.lento || {})[k]); };
  const hora = () => new RealDate(RealDate.now() + desfase).toISOString().slice(11, 16);
  const ctx = { console: { log() {}, error() {} }, Date: FakeDate, JSON, Math, Object, String, Number, Array, RegExp, Error,
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty() {} }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, getAll: ks => { const r = {}; ks.forEach(k => { if (k in cache) r[k] = cache[k]; }); return r; }, put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    Utilities: { formatDate: d => d.toISOString().slice(0, 10) }, CFG: { TZ: 'America/Guatemala', TAB_RESERVAS: 'R' } };
  vm.createContext(ctx);
  vm.runInContext(leer('voz.js'), ctx); vm.runInContext(leer('fichacache.js'), ctx);
  const adm = { email: 'a@x', nombre: 'Juan Prueba', tels: ['50277778888'], principal: true };
  Object.assign(ctx, {
    normTel_: t => String(t || '').replace(/\D/g, ''), fin8_: t => String(t || '').replace(/\D/g, '').slice(-8),
    vozQuien_: () => { c('quien'); return { tipo: 'juan', nombre: 'Juan', rol: 'admin' }; },
    encargoAbierto_: () => { c('encargo'); return null; },
    vozEsAdminTel_: () => true, vozFichaJuan_: () => ' JUAN', adminPorTel_: () => adm, adminsOp_: () => [adm],
    jornadaClave_: a => String(a.email), jornadaFase_: () => ({ dia: '2026-12-02', fase: 'tarde', hora: hora(), gt: true }),
    jornadaHoraLinea_: f => 'HORA: ' + f.hora + ' en Guatemala.',
    jornadaFicha_: () => { c('jornada'); return { texto: '\n\nCONVERSACIÓN DEL DÍA (una sola):\nAHORA x\nHORA: ' + hora() + ' en Guatemala.\nJORNADA' + (o.reciente ? '\nCONTEXTO RECIENTE' : ''), ahora: { mood: 'calma' }, fase: { dia: '2026-12-02', fase: 'tarde' }, partes: { dia: true, reciente: !!o.reciente } }; },
    jornadaMarcar_: () => { c('marca'); }, contextoReciente_: () => null, fluidaFichaGuardar_() {},
    mfBloque_: () => { c('memoria'); return ' MEMORIA'; }, amanoFicha_: () => { c('amano'); return ' AMANO'; },
    retFicha_: (a, n, op) => { c('lista'); if (o.cortar && op && op.hasta && FakeDate.now() > op.hasta) return { cortada: true }; return { id: '', total: 4, saludo: '', bloque: '\n\nLA LISTA DE ALMA (4)' }; },
    personalidadFicha_: () => { c('personalidad'); return null; },
    vozMarcaPara_: () => '', VOZ_YA_IDENTIFICADO_: ' YA', VOZ_FICHA_ADMIN_: ' ADMIN',
    vozWebAdmin_: () => adm, vozLocalFicha_: () => ({ elevenlabs_disponible: true }), vozUrlFirmada_: () => ({ ok: true, url: 'wss://firmada' }),
    vozFichaWeb_: (a, n, app, q) => q, archivosFicha_: () => '', vozWebToken_: () => 'tok', saludosVoz_: () => [], sgVersion_: () => 1,
    calleSueno_: () => ({ silencio: 1, tope: 2 }), confSueno_: () => ({ silencio: 1, tope: 2 }), vozHibridaFicha_: () => null,
    vozTraza_() {}, vozWebTiempos_() {}
  });
  ctx.PropertiesService.getScriptProperties = () => ({ getProperty: k => ({ ELEVENLABS_KEY: 'k', ELEVENLABS_AGENT_ID: 'ag' })[k] || null, setProperty() {} });
  return { ctx, cuenta, cache, tarda, o, hora };
}
const ses = { email: 'a@x' };
const LENTO = { jornada: 9000, lista: 7000, personalidad: 1500 };

const ahoraEn = ctx => vm.runInContext('Date.now()', ctx);
const renovar = ctx => ctx.fichaListaRenovar_(ahoraEn(ctx) + 30000);   // la pasada de cada minuto (procesarCola)

/* 1 y 2. La de antemano arma la Jornada y pide La lista; la pasada la arma; la de la llamada sale rápida y completa. */
{
  const { ctx, cuenta, tarda, hora } = caja({ lento: LENTO });
  const antes = ctx.vozWebInicio_(ses, true, true);
  ok(cuenta.jornada === 1 && !cuenta.lista && /JORNADA/.test(antes.dynamic_variables.quien_llama) && antes.tiempos.r_sin === 1 && antes.tiempos.r_pide === 1, 'antemano: arma la Jornada y La lista solo la pide (r_sin, r_pide)');
  ok(renovar(ctx) === 1 && cuenta.lista === 1, 'la pasada arma La lista fuera de la ficha (fichaListaRenovar_)');
  tarda(4 * 60000);
  const k0 = Object.assign({}, cuenta);
  const hAntes = hora();   /* la hora antes y después: si cambia el minuto en medio, vale cualquiera de las dos */
  const f = ctx.vozWebInicio_(ses, false, true), q = f.dynamic_variables.quien_llama;
  ok(f.tiempos.total < 8000, 'llamada: la ficha de la app sale en menos de 8 s con Jornada y La lista lentas (' + f.tiempos.total + ' ms)');
  ok(cuenta.jornada === k0.jornada && cuenta.lista === k0.lista, 'llamada: la Jornada y La lista salen de la caché (no se arman)');
  ok(/JORNADA/.test(q) && /LA LISTA DE ALMA/.test(q) && /MEMORIA/.test(q) && /AMANO/.test(q) && f.retomar_total === 4, 'llamada: la ficha trae Jornada, La lista, memoria y A la mano');
  ok(!f.tiempos.i_tope && f.tiempos.i_jornada_cache === 1 && f.tiempos.r_cache === 1, 'llamada: sin tope y la traza dice que salió de la caché');
  const hAhora = hora();
  ok([hAntes, hAhora].some((h) => q.indexOf('HORA: ' + h + ' en Guatemala.') >= 0) && (q.match(/HORA:/g) || []).length === 1, 'llamada: la hora de la Jornada guardada se pone al día');
  ok(cuenta.marca === 2, 'llamada: la Jornada guardada también cuenta su marca (jornadaMarcar_)');
}
/* 3. Vence, o algo nuevo en el chat. */
{
  const { ctx, cuenta, tarda } = caja({ lento: LENTO });
  ctx.vozWebInicio_(ses, true, true); renovar(ctx);
  tarda(11 * 60000);
  const f = ctx.vozWebInicio_(ses, false, true);
  ok(cuenta.jornada === 2, 'vencida (11 min): la Jornada se arma otra vez');
  ok(cuenta.lista === 1 && f.tiempos.r_cache === 1 && f.tiempos.r_vieja === 1 && f.tiempos.r_pide === 1 && f.retomar_total === 4, '(iv) llamada con copia de 11 min: no la arma, usa la copia (r_vieja) y la pide');
  tarda(20 * 60000);
  const fv = ctx.vozWebInicio_(ses, false, true);
  ok(cuenta.lista === 1 && fv.tiempos.r_sin === 1 && fv.retomar_total === undefined, 'copia de más de 30 min: ni se arma ni se usa (r_sin)');
  const { ctx: c2, cuenta: k2, tarda: t2 } = caja({ lento: LENTO });
  c2.vozWebInicio_(ses, true, true); renovar(c2); t2(60000);
  c2.fichaCacheMovio_('a@x'); t2(1000);
  const f2 = c2.vozWebInicio_(ses, false, true);
  ok(k2.jornada === 2 && f2.tiempos.r_cache === 1, 'algo nuevo en el chat: la Jornada se arma fresca y La lista sigue de la caché');
  ok(/fichaCacheMovio_\(adm\.email\)/.test(leer('Código.js')), 'opGuardar_ avisa que algo nuevo pasó en el chat (fichaCacheMovio_)');
}
/* 4. CONTEXTO RECIENTE no se usa de la caché. */
{
  const { ctx, cuenta, tarda } = caja({ reciente: true });
  ctx.vozWebInicio_(ses, true, true); tarda(60000);
  ctx.vozWebInicio_(ses, false, true);
  ok(cuenta.jornada === 2, 'volvió a hablar enseguida (CONTEXTO RECIENTE): la Jornada se arma fresca');
}
/* 6. La ficha nunca arma La lista: solo su copia, y la pasada la renueva (guardia 7-dic-2026, partes 1 y 2) */
{
  const { ctx, cuenta, cache, tarda } = caja({});
  const a0 = ctx.vozWebInicio_(ses, true, true);
  ok(!cuenta.lista && a0.tiempos.r_sin === 1 && a0.tiempos.r_pide === 1 && a0.retomar_total === undefined && !a0.tiempos.r_arma, '(iii) sin copia: r_sin y r_pide, sin retomar_total y sin armar');
  ok(renovar(ctx) === 1 && cuenta.lista === 1 && cache['fc_lista_a@x'] && !cache.fc_lista_pide, '(v) la pasada con pide arma una vez, guarda fc_lista_<clave> y borra fc_lista_pide');
  ok(renovar(ctx) === 0 && cuenta.lista === 1, '(vi) con pide vacío no arma');
  tarda(60000);
  const a1 = ctx.vozWebInicio_(ses, true, true);
  ok(cuenta.lista === 1 && a1.tiempos.r_cache === 1 && !a1.tiempos.r_pide && !cache.fc_lista_pide && a1.retomar_total === 4, '(i) la de antemano con copia de 1 min: r_cache y no la pide');
  tarda(5 * 60000);
  const a2 = ctx.vozWebInicio_(ses, true, true);
  ok(cuenta.lista === 1 && a2.tiempos.r_cache === 1 && a2.tiempos.r_pide === 1 && !a2.tiempos.r_vieja && a2.retomar_total === 4 && cache.fc_lista_pide, '(ii) copia de 6 min: la usa, la pide y no arma La lista');
  ok(/marcas\.r_sin \? 'retomar sin copia'/.test(leer('voz.js')), 'la traza dice «retomar sin copia»');
  ok(/fichaListaRenovar_\(inicioCola \+ 45000\)/.test(leer('Código.js')), 'procesarCola llama fichaListaRenovar_');
}
/* 6b. La pasada con La lista lenta: si no alcanza su plazo no guarda una a medias y la vuelve a pedir */
{
  const { ctx, cuenta, cache } = caja({ lento: { lista: 40000 }, cortar: true });
  ctx.vozWebInicio_(ses, true, true);
  ok(renovar(ctx) === 0 && cuenta.lista === 1 && !cache['fc_lista_a@x'] && cache.fc_lista_pide, '6b. cortada: no guarda nada y la vuelve a pedir');
}
/* 6c. listaFuentes_ de la ficha: seco y con plazo */
{
  const vig = [], leidas = [];
  const RealDate = Date; let desfase = 0;
  const FakeDate = function (...a) { return a.length ? new RealDate(...a) : new RealDate(RealDate.now() + desfase); };
  FakeDate.now = () => RealDate.now() + desfase; FakeDate.parse = RealDate.parse;
  const ctx = vm.createContext({ console: { log() {}, error() {} }, Date: FakeDate, JSON, Math, Object, String, Number, Array, RegExp, Infinity,
    esAdminPrincipal_: () => true, pendVivo_: () => true,
    pendFilas_: () => { leidas.push('pend'); desfase += 3000; return [{ id: 'p1', email: 'a@x', tipo: 'atencion', titulo: 'Uno', ts: RealDate.now() }]; },
    retLeer_: () => { leidas.push('ret'); desfase += 3000; return [{ id: 'r1', texto: 'Dos', ts: RealDate.now() }]; },
    decFilas_: () => { leidas.push('dec'); return { filas: [] }; }, promFilas_: () => { leidas.push('prom'); return { filas: [], sh: {} }; },
    vigFiltrar_: (f, l, op) => { vig.push({ f, seco: !!(op && op.seco) }); return l; },
    retTema_: x => x.texto, promViva_: () => true, decEnlace_: () => '', jornadaPila_: n => n, privadoPuedeVer_: () => true });
  vm.runInContext(leer('lista.js'), ctx);
  const op = { ses: false, seco: true, pasos: {} };
  ctx.listaFuentes_({ email: 'a@x' }, op);
  ok(vig.length === 4 && vig.every(v => v.seco), '6c. la ficha (seco): vigFiltrar_ de las 4 fuentes con seco (no cierra ni escribe)');
  ok(op.pasos.r_pend >= 3000 && op.pasos.r_ret >= 3000 && 'r_dev' in op.pasos && 'r_dec' in op.pasos && 'r_prom' in op.pasos, '6c. cada fuente apunta sus ms (r_pend, r_dev, r_ret, r_dec, r_prom)');
  vig.length = 0; ctx.listaFuentes_({ email: 'a@x' }, { ses: false });
  ok(vig.length === 4 && !vig.some(v => v.seco), '6c. fuera de la ficha sigue cerrando por vigencia (sin seco)');
  leidas.length = 0;
  const oc = { ses: false, seco: true, hasta: FakeDate.now() + 4000 };
  ctx.listaFuentes_({ email: 'a@x' }, oc);
  ok(oc.cortada === true && leidas.join() === 'pend,ret' && leidas.indexOf('dec') < 0, '6c. con el plazo vencido se corta antes de la siguiente fuente (cortada)');
}
/* 6d. La ficha siempre dice qué día es, en su zona y con el número en palabras (Juan, 25-dic-2026: «viernes quince» en Navidad) */
{
  const { ctx } = caja({});
  ctx.Utilities.formatDate = (d, tz, f) => f === 'yyyy-MM-dd' ? new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'UTC' }).format(d) : d.toISOString().slice(0, 10);
  vm.runInContext(leer('calendario.js').split('\n').filter(l => /^var CALENDARIO_(DIAS|MESES)_ =/.test(l)).join('\n') + '\n' + leer('vozfluida.js'), ctx);
  ctx.fluidaFichaGuardar_ = () => {}; let zona = 'Europe/Madrid'; ctx.jornadaZona_ = () => zona;
  const en = (t, a) => ctx.vozFechaHoy_(a === undefined ? {} : a, Date.parse(t));
  ok(en('2026-12-25T21:44:00Z').indexOf('HOY ES viernes 25 (veinticinco) de diciembre de 2026.') >= 0, '6d. Navidad: «viernes 25 (veinticinco) de diciembre de 2026»');
  ok(/sábado 26 \(veintiseis\)/.test(en('2026-12-25T23:30:00Z')) && /viernes 25/.test(en('2026-12-25T23:30:00Z', null)), '6d. pasada la medianoche en España ya es el 26, y en Guatemala sigue el 25');
  ok(/\(uno\) de enero de 2027/.test(en('2027-01-01T12:00:00Z')) && /\(treinta y uno\) de diciembre/.test(en('2026-12-31T12:00:00Z')) && /\(veintiuno\)/.test(en('2026-12-21T12:00:00Z')), '6d. el 1, el 21 y el 31 también salen bien');
  for (let i = 1; i <= 31; i++) if (!/\([a-z ]{3,}\)/.test(en('2026-12-' + String(i).padStart(2, '0') + 'T12:00:00Z'))) ok(false, '6d. falta el día ' + i);
  const q = ctx.vozInicio_({ caller_id: '50277778888' }).dynamic_variables.quien_llama;
  ok((q.match(/HOY ES /g) || []).length === 1, '6d. la ficha de la llamada la trae una vez');
  ctx.vozQuien_ = () => ({ tipo: 'externo' }); let h = ''; try { h = ctx.vozInicio_({ caller_id: '50211112222' }).dynamic_variables.quien_llama; } catch (e) { h = 'ERROR ' + e.message; }
  ok(/HOY ES /.test(h), '6d. también la de un huésped' + (/HOY ES/.test(h) ? '' : ': ' + h.slice(0, 200)));
}
/* 5. Cableado */
{
  const voz = leer('voz.js');
  ok(/vozInicio_\(\{ caller_id: tel, app: !!app, ligero: !!ligero \}\)/.test(voz) && /jornadaFichaVoz_\(admI, \{ armar: !!b\.ligero, pasos: pasos \}\)/.test(voz), 'vozInicio_ usa jornadaFichaVoz_ y la de antemano la arma');
  ok(/retFichaVoz_\(adm, nom, \{ armar: !!ligero, t0: t0, marcas: marcas \}\)/.test(voz), 'vozWebInicio_ usa retFichaVoz_');
}
process.exit(fallo);
