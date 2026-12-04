/* Prueba de la Ficha por adelantado (guardia 2-dic-2026, pedido pc1796248233843, #1193; apps-script/fichacache.js) con
   dobles: sin Google ni hojas. La ficha de la llamada de la app tardaba 16-18 s porque la Conversación del día
   (jornadaFicha_) y La lista (retFicha_ → listaFicha_) eran lentas. El reloj es de mentira: cada doble «tarda» sumando ms.
   1. La ficha de antemano (ligero) arma la Jornada y La lista aunque sean lentas y las deja en la caché.
   2. La ficha de la llamada, con Jornada (9 s) y La lista (7 s) lentas, sale en menos de 8 s: usa la caché, trae memoria
      y A la mano (sin tope) y la hora puesta al día.
   3. Pasados FICHA_CACHE_MIN_ (10 min), o con algo nuevo en su chat (fichaCacheMovio_), la Jornada se arma otra vez; La
      lista sin copia y con el tope ya gastado no se arma (tope retomar).
   4. Una Conversación del día con «CONTEXTO RECIENTE» (volvió a hablar enseguida) no se usa de la caché.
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
    retFicha_: () => { c('lista'); return { id: '', total: 4, saludo: '', bloque: '\n\nLA LISTA DE ALMA (4)' }; },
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

/* 1 y 2. La de antemano arma y guarda; la de la llamada sale rápida y completa. */
{
  const { ctx, cuenta, tarda, hora } = caja({ lento: LENTO });
  const antes = ctx.vozWebInicio_(ses, true, true);
  ok(cuenta.jornada === 1 && cuenta.lista === 1 && /JORNADA/.test(antes.dynamic_variables.quien_llama) && /LA LISTA DE ALMA/.test(antes.dynamic_variables.quien_llama), 'antemano: arma la Jornada y La lista aunque sean lentas');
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
  ctx.vozWebInicio_(ses, true, true);
  tarda(11 * 60000);
  const f = ctx.vozWebInicio_(ses, false, true);
  ok(cuenta.jornada === 2, 'vencida (11 min): la Jornada se arma otra vez');
  ok(cuenta.lista === 1 && f.tiempos.r_tope === 1 && f.retomar_total === undefined, 'vencida y con el tope gastado: La lista no se arma (tope retomar)');
  const { ctx: c2, cuenta: k2, tarda: t2 } = caja({ lento: LENTO });
  c2.vozWebInicio_(ses, true, true); t2(60000);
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
/* 5. Cableado */
{
  const voz = leer('voz.js');
  ok(/vozInicio_\(\{ caller_id: tel, app: !!app, ligero: !!ligero \}\)/.test(voz) && /jornadaFichaVoz_\(admI, \{ armar: !!b\.ligero, pasos: pasos \}\)/.test(voz), 'vozInicio_ usa jornadaFichaVoz_ y la de antemano la arma');
  ok(/retFichaVoz_\(adm, nom, \{ armar: !!ligero, t0: t0, marcas: marcas \}\)/.test(voz), 'vozWebInicio_ usa retFichaVoz_');
}
process.exit(fallo);
