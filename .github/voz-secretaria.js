/* Guardia 24-nov-2026, «la secretaria del Hub tarda más de 15 s en la voz local» (apps-script/vozsecretaria.js, calle.js,
   vozfluida.js, rapido.js, agente.js), con dobles: sin Google ni Anthropic. Revisa:
   1. la llegada fuera de doPost: 3 s sin medidas; con t_envio se aprende (mediana de las últimas 5, entre 1,5 y 5 s) y
      una hora rara no cuenta; la reserva de la secretaria la usa;
   2. si la respuesta rápida llegó al modelo y pasó, la acción calle no repite las instantáneas ni el camino rápido (el
      portero y el modelo rápido otra vez); con «lenta: …» o «tiempo» el camino rápido sí corre; otro pedido no se marca;
   3. cada turno de la voz local queda en voz_traza con sus tramos (calle y calle_rapida); lo especulativo no;
   4. al terminar la acción calle la marca se apaga (no se pega al siguiente turno).
   node .github/voz-secretaria.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function caja() {
  const nada = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : nada, apply: () => nada });
  const mem = {}, cache = {};
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, Date, JSON, Math, String, Number, Array, Object, RegExp, Error, isNaN, encodeURIComponent, decodeURIComponent,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; }, getKeys: () => Object.keys(mem) }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    Utilities: { formatDate: d => new Date(d).toISOString(), getUuid: () => 'u', computeDigest: (a, s) => Array.from(Buffer.from(String(s))), base64Encode: b => Buffer.from(b).toString('base64'),
      base64EncodeWebSafe: b => Buffer.from(b).toString('base64'), DigestAlgorithm: { MD5: 'md5', SHA_256: 'sha' }, Charset: {}, sleep() {} },
    SpreadsheetApp: nada, LockService: nada, ScriptApp: nada, Session: nada, UrlFetchApp: nada, DriveApp: nada, GmailApp: nada, MailApp: nada,
    CalendarApp: nada, HtmlService: nada, ContentService: nada, DocumentApp: nada, LanguageApp: nada, XmlService: nada, Logger: nada
  };
  vm.createContext(ctx);
  fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort().forEach(f => { try { vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f }); } catch (e) { console.error('carga ' + f + ': ' + e.message); } });
  return { X: ctx, cache, R: c => vm.runInContext(c, ctx) };
}
const JUAN = { email: 'juan@x', nombre: 'Juan Prueba', principal: true, tels: ['50211110000'] };
const traza = cache => { try { return JSON.parse(cache.voz_traza || '[]'); } catch (e) { return []; } };

/* 1 · la llegada */
{ const { X, R } = caja();
  ok(X.calleLlegada_() === 3000 && X.CALLE_LLEGADA_ === 3000, '1 · sin medidas, la llegada vale 3 s (la app midió 3-4,4 s; antes 1,5 s)');
  const t = Date.now(); R('PETICION_T0_ = ' + t);
  [4200, 3900, 4400].forEach(n => X.calleLlegadaMedir_(t - n));
  ok(X.calleLlegada_() === 4200, '1 · con t_envio aprende la mediana de las llegadas (4,2 s)');
  ok(X.calleLlegadaMedir_(t + 5000) === null && X.calleLlegadaMedir_(t - 60000) === null && X.calleLlegada_() === 4200, '1 · una hora rara (reloj corrido) no cuenta');
  [9000, 9000, 9000, 9000, 9000].forEach(n => X.calleLlegadaMedir_(t - n));
  ok(X.calleLlegada_() === X.CALLE_LLEGADA_MAX_, '1 · la llegada aprendida no pasa de 5 s');
  ok(X.calleReserva_() >= X.CALLE_LLEGADA_MAX_ + X.CALLE_RESERVA_CORTE_, '1 · la reserva de la secretaria usa la llegada aprendida');
}

/* 1 · la reserva de la llamada aprende como la del Modo calle (guardia 16-dic-2026). Decisión 070 (docs/decisiones/070-reserva-del-corte-aprende.md) */
{ const { X, cache } = caja();
  ok(X.vozReservaCorte_() === X.VOZ_RESERVA_CORTE_, '1 · sin cortes medidos, la reserva de la llamada es la mínima (3,5 s)');
  cache.calle_tras_corte = JSON.stringify([3565]);
  ok(X.vozReservaCorte_() === 4065, '1 · con un corte de 3565 ms la reserva de la llamada sube a 4065 ms');
  cache.calle_tras_corte = JSON.stringify([9000]);
  ok(X.vozReservaCorte_() === X.CALLE_RESERVA_MAX_, '1 · la reserva de la llamada nunca pasa del tope (6 s)');
  cache.calle_tras_corte = '[]'; X.calleReservaAprender_(3565);
  ok(X.vozReservaCorte_() === 4065, '1 · un corte de la llamada le enseña a la reserva');
}

/* 1 · Parte 2 (guardia 18-dic-2026, 17,2 s con la reserva en el mínimo y un corte de 4,7 s). Decisión 070 (docs/decisiones/070-reserva-del-corte-aprende.md) */
{ const { X, cache } = caja();
  delete cache.calle_tras_corte; X.PropertiesService.getScriptProperties().setProperty('CORTE_TRAS_ULT', '[4699]');
  ok(X.vozReservaCorte_() === 5199, '1 · la reserva vuelve con los cortes guardados aunque la caché venció');
  cache.calle_tras_corte = '[4699]'; X.PropertiesService.getScriptProperties().setProperty('CORTE_TRAS_ULT', '[]'); X.corteReservaGuardar_();
  ok(X.PropertiesService.getScriptProperties().getProperty('CORTE_TRAS_ULT') === '[4699]', '1 · vozSeguirPronto copia los cortes a la propiedad (fuera de la llamada)');
}
{ const { X, R, cache } = caja();
  R('VOZ_T0_ = Date.now() - 17158'); R('VOZ_MS_ = { corte: Date.now() - 5530, plazo_fin: 11500 }');
  X.vozTraza_('secretaria', {}, { ok: true });
  const l = JSON.parse(cache.calle_tras_corte || '[]');
  ok(l.some(n => n >= 5658) && X.vozReservaCorte_() === X.CALLE_RESERVA_MAX_, '1 · la reserva aprende lo que de verdad faltó (17158 − 11500), no solo guardar');
  const d = (traza(cache)[0] || {}).d || {};
  ok(d.tras_total >= 5530, '1 · voz_traza anota tras_total (todo lo que siguió al corte)');
}
{ const { X, cache } = caja();
  delete cache.calle_tras_corte; X.calleReservaAprender_(4699);
  const llego = 0, reserva = X.vozReservaCorte_();
  ok(llego + X.VOZ_PLAZO_DURO_ - reserva + 4699 < 15000, '1 · con un corte de 4,7 s la secretaria contesta en menos de 15 s');
}
{ const { X, cache } = caja();
  let lista = 0, nuevo = 0, anillo = 0;
  X.ScriptApp = { getProjectTriggers: () => { lista++; return []; }, deleteTrigger() {}, newTrigger: () => { nuevo++; return { timeBased: () => ({ after: () => ({ create() {} }) }) }; } };
  X.CacheService = { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; },
    putAll: o => Object.keys(o).forEach(k => { cache[k] = String(o[k]); }), getAll: ks => { const r = {}; ks.forEach(k => { if (k in cache) r[k] = cache[k]; }); return r; }, removeAll: ks => ks.forEach(k => delete cache[k]) }) };
  const spReal = X.spEnCurso_;
  Object.assign(X, { candadoTomar_: () => () => {}, temaActualId_: () => '', orbitaEmpieza_: () => { anillo++; return 'o'; }, orbitaLeer_: () => [], spEnCurso_: () => [] });
  X.vozSeguirGuardar_({ email: 'juan@x', pedido: 'dato del 1104' });
  ok(spReal({ email: 'juan@x' }).length === 1, '1 · «¿alguna noticia?» ve el pedido en fila antes del anillo');
  X.vozSeguirGuardar_({ email: 'juan@x', pedido: 'otro dato del 1105' });
  ok(spReal({ email: 'juan@x' }).length === 2, '1 · dos cortes seguidos: los dos quedan en fila');
  ok(anillo === 0 && lista === 0 && nuevo === 1, '1 · el corte no crea el anillo ni lista disparadores; el segundo usa el que ya está (vsp_disp)');
}

/* 2, 3 y 4 · la rápida pasa → la secretaria no la repite; todo a voz_traza */
function escena(por) {
  const { X, R, cache } = caja();
  let visto = null;
  Object.assign(X, { chatSesAdm_: () => JUAN, esAdminPrincipal_: a => !!(a && a.principal), calleCharla_: () => '', instResponder_: () => null, instUsada_() {},
    fluidaModelo_: () => ({ hablar: '', por }), calleGuardarCharla_() {}, calleAjusteVoz_: () => false, calleClaudio_: () => false, guiaPideCamino_: () => false,
    maricarmenAlter_: () => '', identidadVozDe_: () => '', calleRespuesta_: (a, r) => ({ ok: true, hablar: r.respuesta, conversar: false }),
    opProcesar_: (adm, texto, canal) => {
      R('AG_MS_ = AG_MS_ || {}; agPrepEmpezar_("calle", true)');
      visto = { ya: X.CALLE_YA_RAPIDA_, decide: X.rapidoDecide_('¿Quién llega hoy?', {}), inst: X.agPrepSalta_('inst') };
      R('AG_PREP_ = null');
      return { ok: true, respuesta: 'Tres llegadas hoy.' };
    } });
  X.solicitudJev_ = () => ({ ok: false, error: 'sin llave' });
  const pedido = '¿Quién llega hoy?';
  const rr = X.calleRapida_({ email: JUAN.email }, { texto: pedido });
  X.calleRapida_({ email: JUAN.email }, { texto: 'Quién sale', especulativo: true });
  const rc = X.calle_({ email: JUAN.email }, { texto: pedido + '\n(Nota de la app: en conferencia)', sin_audio: true });
  return { X, cache, rr, rc, visto };
}
{ const { X, cache, rr, rc, visto } = escena('no supo');
  ok(rr.pasar && visto && visto.ya === 'no supo', '2 · la rápida pasó tras probar el modelo: la acción calle lo sabe (mismo pedido, sin la nota de la app)');
  ok(visto && visto.decide.usar === false && /ya lo intent/.test(visto.decide.motivo), '2 · la secretaria no repite el camino rápido (ni el portero)');
  ok(visto && visto.inst === true, '2 · ni las instantáneas');
  ok(X.CALLE_YA_RAPIDA_ === '', '4 · al terminar la acción calle la marca se apaga');
  ok(rc.ms && rc.ms.ya_rapida === 'no supo', '3 · el cronómetro de la respuesta dice que la rápida ya lo intentó');
  const l = traza(cache), hs = l.map(e => e.h);
  ok(hs.indexOf('calle') >= 0 && hs.indexOf('calle_rapida') >= 0, '3 · voz_traza anota la voz local: calle y calle_rapida');
  const c = l.filter(e => e.h === 'calle')[0] || {}, cr = l.filter(e => e.h === 'calle_rapida')[0] || {};
  ok(c.d && typeof c.d.total === 'number' && 'antes' in c.d && 'agente' in c.d && cr.d && cr.d.p, '3 · con sus tramos (total, antes, agente; en la rápida cada paso)');
  ok(l.filter(e => e.h === 'calle_rapida').length === 1, '3 · lo especulativo no llena voz_traza');
  ok(!JSON.stringify(l).includes('llega hoy'), '3 · sin textos en voz_traza');
}
{ const { visto } = escena('lenta: buscar_reservas');
  ok(visto && visto.ya && visto.decide.motivo.indexOf('ya lo intent') < 0, '2 · si la rápida quería leer y no le alcanzó (lenta), el camino rápido sí corre');
}
{ const { X } = caja(); X.chatSesAdm_ = () => JUAN;
  X.calleYaRapidaMarcar_(JUAN, 'Quién llega hoy', 'no supo');
  ok(X.calleYaRapida_(JUAN, 'Mándale un mensaje a Flor') === '' && X.calleYaRapida_(JUAN, 'quién llega hoy') === 'no supo', '2 · la marca es de ese pedido nada más');
}
process.exit(fallo);
