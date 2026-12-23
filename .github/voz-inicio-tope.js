/* Prueba del webhook de inicio de la voz con lecturas lentas (guardia 25-nov-2026, apps-script/voz.js vozInicio_) con dobles:
   sin Google ni hojas. Una llamada de un número de registros no abrió: el Hub tardó 60 s en contestar el inicio y
   ElevenLabs la dejó caer (error 1011). El reloj es de mentira: cada doble «tarda» sumando milisegundos.
   1. Número de registros: no se busca reserva por su número (ni hoja de reservas, ni Hola, ni WhatsApp vinculado) y el
      encargo se lee una sola vez; la ficha es la de registros.
   2. Huésped (externo): la reserva se busca por su número y el encargo se lee una sola vez (antes, dos).
   3. Tope: si saber quién es ya gastó el tope (8 s), no se busca la reserva: contesta con la ficha de número no
      identificado y la traza dice tope «quien». Con Juan, si la Jornada fue lenta, memoria, A la mano y encargo se saltan
      y contesta con su ficha. Cada paso queda medido en _pasos (quien, huesped, jornada, encargo, total).
   4. Una llamada que hace Alma (saliente) no tiene tope: su encargo se lee aunque todo sea lento; _pasos no viaja a
      ElevenLabs y vozApi_ lo guarda en la traza.
   5. Guardia 2-dic-2026: la ficha que pide la app (vozWebInicio_) también deja su línea en voz_traza (ficha_app) con cada
      paso, los de adentro del inicio como i_…; la pedida de antemano solo si fue lenta (más de 4 s).
   node .github/voz-inicio-tope.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const fuente = fs.readFileSync(path.join(DIR, 'voz.js'), 'utf8');

function caja(o) {
  o = o || {};
  let desfase = 0; const tarda = ms => { desfase += ms || 0; };
  const RealDate = Date;
  const FakeDate = function (...a) { return a.length ? new RealDate(...a) : new RealDate(RealDate.now() + desfase); };
  FakeDate.now = () => RealDate.now() + desfase; FakeDate.UTC = RealDate.UTC; FakeDate.parse = RealDate.parse; FakeDate.prototype = RealDate.prototype;
  const cuenta = {};
  const c = (k) => { cuenta[k] = (cuenta[k] || 0) + 1; tarda((o.lento || {})[k]); };
  const ctx = { console: { log() {}, error() {} }, Date: FakeDate, JSON, Math, Object, String, Number, Array, RegExp, Error,
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) },
    Utilities: { formatDate: d => d.toISOString().slice(0, 10) }, CFG: { TZ: 'America/Guatemala', TAB_RESERVAS: 'R' } };
  vm.createContext(ctx); vm.runInContext(fuente, ctx);
  Object.assign(ctx, {
    normTel_: t => String(t || '').replace(/\D/g, ''), fin8_: t => String(t || '').replace(/\D/g, '').slice(-8),
    vozQuien_: () => { c('quien'); return o.quien || { tipo: 'externo' }; },
    vozLookupHuesped_: () => { c('huesped'); return o.reserva || { ok: true, found: false, verified: false }; },
    leerTabla_: () => { c('hoja_reservas'); return []; },
    encargoAbierto_: () => { c('encargo'); return o.encargo || null; }, encargoInstruccion_: e => 'ENC ' + e.objetivo,
    vozEsAdminTel_: () => false, vozFichaJuan_: () => ' JUAN', adminPorTel_: () => ({ email: 'a@x', principal: true }), adminsOp_: () => [],
    jornadaFicha_: () => { c('jornada'); return { texto: ' JORNADA' }; }, jornadaMarcar_() {}, contextoReciente_: () => null,
    mfBloque_: () => { c('memoria'); return ' MEMORIA'; }, amanoFicha_: () => { c('amano'); return ' AMANO'; },
    fichaVozBloque_: () => { c('socio'); return 'SOCIO'; }, vozMarcaPara_: () => '', VOZ_YA_IDENTIFICADO_: ' YA', VOZ_FICHA_ADMIN_: ' ADMIN'
  });
  return { ctx, cuenta };
}

/* 1. Número de registros */
{
  const { ctx, cuenta } = caja({ quien: { tipo: 'registro' } });
  const out = ctx.vozInicio_({ caller_id: '50211112222' });
  ok(!cuenta.huesped && !cuenta.hoja_reservas, 'registros: el inicio no busca reserva por su número');
  ok(cuenta.encargo === 1, 'registros: el encargo se lee una sola vez (' + (cuenta.encargo || 0) + ')');
  ok(/número de registros/.test(out.dynamic_variables.quien_llama) && out._tipo === 'registro', 'registros: la ficha es la de registros');
  ok(out._pasos && typeof out._pasos.quien === 'number' && typeof out._pasos.total === 'number' && !out._pasos.tope, 'registros: cada paso medido y sin tope');
  const { ctx: c2, cuenta: k2 } = caja({ quien: { tipo: 'registro' } });
  const r2 = c2.vozLookup_({ caller_id: '50211112222', code: 'HMABC' });
  ok(k2.huesped === 1 && r2.caller_type === 'registro', 'registros: con un código en lookup_reservation sí busca esa reserva');
}
/* 2. Huésped */
{
  const { ctx, cuenta } = caja({ reserva: { ok: true, found: true, verified: true, code: 'HM1', guest_name: 'Ana Pérez', property: 'Zona 1', check_in: 'a', check_out: 'b', today: 'h', stay: 's', form_status: 'f' } });
  const out = ctx.vozInicio_({ caller_id: '50233334444' });
  ok(cuenta.huesped === 1 && cuenta.encargo === 1, 'huésped: busca su reserva y lee el encargo una sola vez (encargo ' + (cuenta.encargo || 0) + ')');
  ok(/YA VALIDADA/.test(out.dynamic_variables.quien_llama), 'huésped: ficha con la reserva validada');
  const { ctx: c3, cuenta: k3 } = caja();
  c3.vozLookup_({ caller_id: '50233334444' });
  ok(k3.encargo === 1, 'lookup_reservation (fuera del inicio) sigue leyendo el encargo');
}
/* 3. Tope */
{
  const { ctx, cuenta } = caja({ lento: { quien: 9000 } });
  const out = ctx.vozInicio_({ caller_id: '50255556666' });
  ok(!cuenta.huesped && !cuenta.encargo, 'tope: con quién-es lento (9 s) no busca la reserva ni el encargo');
  ok(out.dynamic_variables.quien_llama === ctx.VOZ_DESCONOCIDO_ && out._pasos.tope === 'quien' && out._pasos.quien >= 9000, 'tope: contesta con la ficha de número no identificado y la traza dice tope «quien»');
  const { ctx: cj, cuenta: kj } = caja({ quien: { tipo: 'juan', nombre: 'Juan', rol: 'admin' }, lento: { jornada: 9000 } });
  const oj = cj.vozInicio_({ caller_id: '50277778888' });
  ok(kj.jornada === 1 && !kj.memoria && !kj.amano && !kj.encargo, 'tope: con Juan y la Jornada lenta se saltan memoria, A la mano y encargo');
  ok(/JORNADA/.test(oj.dynamic_variables.quien_llama) && oj._pasos.tope === 'memoria' && oj._pasos.jornada >= 9000, 'tope: Juan recibe su ficha y la traza dice dónde se fue el tiempo');
  const { ctx: ca, cuenta: ka } = caja({ quien: { tipo: 'juan', nombre: 'Juan', rol: 'admin' }, lento: { jornada: 9000 } });
  const oa = ca.vozInicio_({ caller_id: '50277778888', ligero: true });
  ok(ka.jornada === 1 && ka.memoria === 1 && ka.amano === 1 && !oa._pasos.tope, 'tope: la ficha de antemano (ligero, nadie la espera) no se corta en memoria con la Jornada lenta (4-dic-2026)');
  const { ctx: cr, cuenta: kr } = caja({ quien: { tipo: 'juan', nombre: 'Juan', rol: 'admin' } });
  const or = cr.vozInicio_({ caller_id: '50277778888' });
  ok(kr.memoria === 1 && kr.amano === 1 && kr.encargo === 1 && /MEMORIA/.test(or.dynamic_variables.quien_llama) && /AMANO/.test(or.dynamic_variables.quien_llama), 'sin lentitud, Juan recibe Jornada, memoria y A la mano como antes');
}
/* 4. Saliente y traza */
{
  const { ctx, cuenta } = caja({ lento: { quien: 9000 }, encargo: { objetivo: 'preguntar X' } });
  const out = ctx.vozInicio_({ caller_id: '50299990000', saliente: true });
  ok(cuenta.huesped === 1 && cuenta.encargo === 1 && /ENC preguntar X/.test(out.dynamic_variables.quien_llama) && !out._pasos.tope, 'saliente: sin tope, lee la reserva y el encargo');
  ok(/vozSaludoTelefono_\(vozInicio_\(\{ caller_id: tel, saliente: true \}\)\); delete ini\._tipo; delete ini\._pasos;/.test(fuente), 'saliente: _pasos no viaja a ElevenLabs');
  ok(/out = vozSaludoTelefono_\(vozInicio_\(body\)\); VOZ_MS_ = out\._pasos[\s\S]{0,300}delete out\._pasos; return json_\((?:typeof secretosDatos_ === 'function' \? secretosDatos_\(out\) : )?out\)/.test(fuente), 'vozApi_ guarda los pasos en la traza y no los manda a ElevenLabs');
}
/* 5. La ficha de la app en voz_traza */
{
  const { ctx } = caja(); const guardado = {};
  ctx.CacheService = { getScriptCache: () => ({ get: k => guardado[k] || null, put: (k, v) => { guardado[k] = v; }, remove() {} }) };
  const m = ctx.vozWebPasos_({ admin: 5, inicio: 9100 }, { t0: 1, quien: 30, jornada: 9000, tope: 'memoria', total: 9050 });
  ok(m.i_quien === 30 && m.i_jornada === 9000 && m.i_tope === 'memoria' && m.i_t0 === undefined && m.admin === 5, 'ficha: los pasos de adentro del inicio entran como i_… (sin t0)');
  m.total = 16000;
  ctx.vozWebTraza_(m, false, true, '50277778888', 'juan');
  const t = JSON.parse(guardado.voz_traza || '[]')[0] || {};
  ok(t.h === 'ficha_app' && t.d && t.d.i_jornada === 9000 && t.d.total === 16000 && t.ms >= 15900 && t.tipo === 'juan' && t.tel === '8888' && /tope memoria/.test(t.err), 'ficha: la de la app queda en voz_traza con cada paso, el total y el tope');
  ctx.vozWebTraza_({ total: 900 }, true, true, '50277778888', 'juan');
  ok(JSON.parse(guardado.voz_traza).length === 1, 'ficha: la pedida de antemano y rápida no llena la traza');
  ctx.vozWebTraza_({ total: 7000 }, true, true, '50277778888', 'juan');
  ok(JSON.parse(guardado.voz_traza)[0].h === 'ficha_app_antes', 'ficha: la pedida de antemano y lenta sí entra (ficha_app_antes)');
  ok(/marca\('inicio'\); vozWebPasos_\(marcas, ini\._pasos\);/.test(fuente) && /vozWebTraza_\(marcas, ligero, app, tel, ini\._tipo\);/.test(fuente), 'ficha: vozWebInicio_ guarda los pasos del inicio y la traza');
}
process.exit(fallo);
