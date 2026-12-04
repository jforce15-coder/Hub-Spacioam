/* Guardia 26-nov-2026, «la secretaria del Hub · parte 3» (apps-script/vozcontactos.js, relevo.js, agente.js, temas.js,
   calle.js), con dobles: sin Google ni Anthropic. Revisa:
   1. en un turno de voz, buscar_contacto lee la cola de ALMA_WHATSAPP una sola vez aunque salgan varias personas, y el índice
      de gente queda en la caché: la segunda búsqueda no lee la hoja para eso;
   2. fuera de la voz, como siempre: lee la hoja cada vez y no guarda nada en la caché;
   3. vcMedir_ deja cada parte en AG_MS_.bc (segundos) y devuelve lo de la función;
   4. el tema sin Jev en la voz (queda «tema_jev» en prep_salto) y con Jev fuera de la voz;
   5. el cableado: agente.js mide buscar_contacto, temas.js usa vcTemaSinJev_ antes de temaJev_, calle.js lleva bc a la traza.
   node .github/voz-contactos.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const cuerpo = (src, nombre) => { const i = src.indexOf('function ' + nombre + '('); if (i < 0) return ''; let j = src.indexOf('\nfunction ', i + 10); return src.slice(i, j < 0 ? undefined : j); };

function caja() {
  const cache = {}, lecturas = { wa: 0 };
  const ahora = new Date();
  const filasWA = [
    [ahora, '50211112222', 'Gustavo Peña', 'out', 'hola', '', 'wa:50211112222', '', 'alma'],
    [ahora, '50211112222', 'Gustavo Peña', 'in', 'buenas', '', 'wa:50211112222', '', ''],
    [ahora, '50233334444', 'Gustavo Ruiz', 'out', 'qué tal', '', 'wa:50233334444', '', 'alma']
  ];
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, Date, JSON, Math, String, Number, Array, Object, RegExp, Error,
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    hojaWA_: () => ({ getLastRow: () => filasWA.length + 1, getRange: () => ({ getValues: () => { lecturas.wa++; return filasWA.map(r => r.slice()); } }) }),
    hojaEnc_: () => ({ getLastRow: () => 1 }), ENC_CAB_: [], CFG: { WHATSAPP_JUAN: '50299999999', TZ: 'America/Guatemala' },
    Utilities: { formatDate: (d, tz, f) => { const g = new Date(d.getTime() - 6 * 3600000); return [g.getUTCFullYear(), g.getUTCMonth() + 1, g.getUTCDate(), g.getUTCHours(), String(g.getUTCMinutes()).padStart(2, '0')].join('|'); } },   // horaParaAlma_ (Guatemala, UTC−6)
    adminPorTel_: () => null, relevoMapa_: () => ({}), relevoPedido_: () => '',
    fin8_: x => String(x || '').replace(/\D/g, '').slice(-8), normTel_: x => String(x || '').replace(/\D/g, ''),
    AG_MS_: null, AGENTE_PLAZO_: 0, AG_PREP_: null, VOZ_LECTURA_SEG_: 60,
    vrTurnoVoz_: function () { return !!ctx.AG_MS_ && !!ctx.AGENTE_PLAZO_; }
  };
  vm.createContext(ctx);
  vm.runInContext(leer('horaalma.js'), ctx, { filename: 'horaalma.js' });
  vm.runInContext(leer('vozcontactos.js'), ctx, { filename: 'vozcontactos.js' });
  const rel = leer('relevo.js');
  ['relevoConversacion_', 'relevoNorm_', 'relevoCoincide_', 'contactoRecientes_', 'contactoRecientesGente_'].forEach(n => { const c = cuerpo(rel, n); if (!c) { ok(false, 'falta ' + n + ' en relevo.js'); } vm.runInContext(c, ctx); });
  vm.runInContext('var RELEVO_DIAS_ = 30;', ctx);
  return { X: ctx, cache, lecturas, R: c => vm.runInContext(c, ctx) };
}

/* 1 · en voz: una sola lectura de la cola y el índice en la caché */
{ const { X, cache, lecturas, R } = caja();
  R('AG_MS_ = { ia: 0 }; AGENTE_PLAZO_ = Date.now() + 30000');
  const r1 = X.contactoRecientes_('Gustavo', 30);
  ok(r1.length === 2 && r1.every(x => Array.isArray(x.ultimos_mensajes) && x.ultimos_mensajes.length), '1 · en voz salen las dos personas con sus últimos mensajes');
  ok(lecturas.wa === 1, '1 · en voz la cola de ALMA_WHATSAPP se lee una sola vez aunque salgan dos personas (leyó ' + lecturas.wa + ')');
  ok(!!cache.vc_gente_30, '1 · el índice de gente queda en la caché');
  R('VC_COLA_ = null');   // otro turno: la cola se vuelve a leer, el índice no
  const r2 = X.contactoRecientes_('Gustavo Peña', 30);
  ok(r2.length === 1 && r2[0].numero === '+50211112222', '1 · la segunda búsqueda encuentra de la caché');
  ok(X.AG_MS_.bc_copia === 1, '1 · la traza marca bc_copia cuando el índice salió de la caché');
}
/* 2 · fuera de la voz, como siempre */
{ const { X, cache, lecturas } = caja();
  const r = X.contactoRecientes_('Gustavo', 30);
  ok(r.length === 2, '2 · fuera de la voz encuentra igual');
  ok(lecturas.wa === 3, '2 · fuera de la voz lee la hoja como siempre (índice + una por persona; leyó ' + lecturas.wa + ')');
  ok(!cache.vc_gente_30, '2 · fuera de la voz no guarda nada en la caché');
}
/* 3 · vcMedir_ */
{ const { X, R } = caja();
  R('AG_MS_ = { ia: 0 }; AGENTE_PLAZO_ = Date.now() + 30000');
  const v = X.vcMedir_('fichas', () => 42); X.vcMedir_('estado', () => 1);
  ok(v === 42 && X.AG_MS_.bc && typeof X.AG_MS_.bc.fichas === 'number' && typeof X.AG_MS_.bc.estado === 'number', '3 · vcMedir_ devuelve lo de la función y deja cada parte en AG_MS_.bc');
  R('AG_MS_ = null');
  ok(X.vcMedir_('x', () => 7) === 7, '3 · sin cronómetro solo corre la función');
}
/* 4 · el tema sin Jev en la voz */
{ const { X, R } = caja();
  R('AG_MS_ = { ia: 0 }; AGENTE_PLAZO_ = Date.now() + 30000; AG_PREP_ = { salto: [] }');
  ok(X.vcTemaSinJev_() === true && X.AG_PREP_.salto.indexOf('tema_jev') >= 0, '4 · en la voz con plazo se salta Jev y queda «tema_jev» en prep_salto');
  R('AGENTE_PLAZO_ = 0');
  ok(X.vcTemaSinJev_() === false, '4 · fuera de la voz se pregunta a Jev como siempre');
}
/* 5 · cableado */
{ const ag = leer('agente.js'), tm = leer('temas.js'), ca = leer('calle.js');
  ['fichas', 'recientes', 'socio', 'estado', 'historial'].forEach(p => ok(new RegExp("vcM\\('" + p + "'").test(ag), '5 · agente.js mide la parte «' + p + '» de buscar_contacto'));
  const te = cuerpo(tm, 'temaElegir_'); ok(/vcTemaSinJev_\(\)[\s\S]*temaJev_\(/.test(te), '5 · temaElegir_ mira vcTemaSinJev_ antes de preguntar a Jev');
  ok(/o\.bc = ms\.bc/.test(cuerpo(ca, 'calleMs_')), '5 · calleMs_ lleva d.bc a voz_traza');
}
process.exit(fallo);
