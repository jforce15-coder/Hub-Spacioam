/* Precios (Precios del día y Señales de demanda) en su propio proyecto de Apps Script. Decisión 251 (docs/decisiones/251-precios-aparte.md).
   El mismo mecanismo del Kindle (traslado/aparte.js; Decisión 207), con un estado más: «fuera». Revisa:
   1. la frontera (traslado/aparte/precios.json) es exactamente lo que usa el código; un archivo de Precios nuevo sin sitio no pasa;
      ningún archivo de Precios crea activadores ni escribe en Hospitable, y los dos activadores viven en el Hub;
   2. lo que se queda en el Hub (la puerta) no pasa de su tope;
   3. «fuera» (como nace): el Hub sube sin los archivos de Precios y sin biblioteca nueva; cada función de Precios existe y responde
      que todavía no está encendido; nada se programa y nada tira;
   4. encendido, separado hace LO MISMO que junto: el Hub en una caja y Precios en otra, con los mismos dobles de Google, hojas,
      Hospitable de mentira y reloj; se comparan respuestas, Propiedades, hojas, lecturas, activadores y tarjetas; la biblioteca nunca
      usa sus propias Propiedades, caché, candado, ScriptApp ni Session, y nada se escribe en Hospitable;
   5. el ajuste: encender pide la biblioteca creada y sincronizada; «fuera» no; cada cambio de estado cambia la huella; el estado de
      hoy en traslado/proyectos.json es coherente (unir no crea nada en Google);
   6. el peso: junto ya no cabe en 5 MB; con Precios fuera o aparte, sí;
   7. los pasos de verdad de traslado.yml (con git y curl de mentira): «fuera» no sube el proyecto Precios; a mano se crea; encendido,
      sube antes que el Hub y, si falla o es otro, el Hub no se publica.
   Cifras, propiedades y fechas inventadas; nada sale a la red.
   node .github/precios-aparte.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process');
const RAIZ = path.join(__dirname, '..'), TR = path.join(RAIZ, 'traslado');
const A = require(path.join(TR, 'aparte.js')), { archivos, armar } = require(path.join(TR, 'empacar.js')), { compactarArchivos, bytes_ } = require(path.join(TR, 'compactar.js'));
let fallo = 0, n = 0; const ok = (c, m) => { n++; if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const lista = archivos(path.join(RAIZ, 'apps-script')), cfg = A.config('precios'), P = JSON.parse(fs.readFileSync(path.join(TR, 'proyectos.json'), 'utf8'));
const ID = 'P'.repeat(40), tira = f => { try { f(); return ''; } catch (e) { return e.message; } }, J = x => JSON.stringify(x);
const fuente = nombre => (lista.find(a => a.name === nombre) || { source: '' }).source;

/* 1 · La frontera. */
const r = A.separar(lista, 'precios', { id: ID });
r.errores.forEach(e => ok(false, '1 · ' + e));
ok(!r.errores.length, '1 · la frontera está al día: Precios usa ' + r.del_hub.length + ' cosas del Hub y el Hub usa ' + r.al_hub.length + ' de Precios');
ok(J(cfg.archivos) === J(['preciosdia', 'preciosrecolectores', 'preciosreglas', 'preciossenales']) && J(Object.keys(cfg.se_quedan)) === J(['preciospuerta']) && cfg.simbolo === 'PreciosAparte',
  '1 · van aparte el motor, las reglas, las señales y sus recolectores; en el Hub se queda solo la puerta');
const chico = (precios, hub, c) => A.separar([{ name: 'preciosa', type: 'SERVER_JS', source: precios }, { name: 'hub', type: 'SERVER_JS', source: hub }, { name: 'appsscript', type: 'JSON', source: '{}' }].concat(c && c.mas || []), 'precios',
  { fuera: !!(c && c.fuera), cfg: Object.assign({ id: 'precios', nombre: 'Precios', simbolo: 'PreciosAparte', prefijo: '^precios', archivos: ['preciosa'], se_quedan: {}, del_hub: [], al_hub: [], servicios: [] }, c && c.cfg) });
ok(/preciosnuevo\.js es nuevo/.test(chico('', '', { mas: [{ name: 'preciosnuevo', type: 'SERVER_JS', source: '' }] }).errores.join('|')), '1 · un archivo de Precios nuevo sin sitio no pasa');
ok(/la frontera creció \(del_hub\): x_/.test(chico('function a_() { return x_(); }', 'function x_() {}').errores.join('|')), '1 · usar algo más del Hub no pasa sin anotarlo');
ok(/«fuera»: el Hub lee valores de Precios \(V\)/.test(chico('var V = 1;', 'function h_() { return V; }', { fuera: true, cfg: { al_hub: ['V'] } }).errores.join('|')), '1 · «fuera», el Hub no puede leer un valor de Precios: sin biblioteca no existe');
const delParte = lista.filter(x => cfg.archivos.includes(x.name));
ok(delParte.length === 4 && !delParte.some(x => /newTrigger\(|\bScriptApp\b|\bLockService\b|\bCacheService\b|\bSession\b/.test(x.source)) && J(r.servicios) === J(['PropertiesService.getScriptProperties']),
  '1 · ningún archivo de Precios crea activadores ni usa ScriptApp, candado, caché o sesión propios; solo pide las Propiedades, y son las del Hub');
const hosp = delParte.reduce((l, x) => l.concat(x.source.match(/\bhosp_\([^,)]*/g) || []), []);
ok(hosp.length >= 1 && hosp.every(h => h === "hosp_('get'") && !delParte.some(x => /bloqueocal|calBloque|hospPut_|hospPost_/.test(x.source)), '1 · Precios solo LEE Hospitable: cada llamada es hosp_(\'get\', …) (' + hosp.length + ')');
const puerta = fuente('preciospuerta');
ok(['preciosDia', 'preciosSenales'].every(f => new RegExp('^function ' + f + '\\(\\) \\{ return p[ds][ie]Corrida_\\(\\); \\}$', 'm').test(puerta) && new RegExp("newTrigger\\('" + f + "'\\)").test(puerta) && !delParte.some(x => new RegExp('^function ' + f + '\\b', 'm').test(x.source))) &&
  ['pdiSiToca_', 'pseSiToca_', 'precProgramar_', 'precQuitarDisparos_'].every(f => new RegExp('^function ' + f + '\\(', 'm').test(puerta)),
  '1 · los dos activadores y quien los programa viven en el Hub (preciospuerta.js): Google los llama por nombre ahí');
ok(['pdiSiToca_', 'pseSiToca_', 'precProgramar_', 'precQuitarDisparos_', 'preciosDia', 'preciosSenales'].every(f => !r.al_hub.includes(f)) && ['precProgramar_', 'precQuitarDisparos_'].every(f => r.del_hub.includes(f)),
  '1 · y Precios pide el activador por el puente (precProgramar_, precQuitarDisparos_)');

/* 2 · Lo que se queda no crece. */
Object.entries(cfg.se_quedan).forEach(([nom, q]) => { const kb = fs.statSync(path.join(RAIZ, 'apps-script', nom + '.js')).size / 1000;
  ok(kb <= q.tope_kb, '2 · ' + nom + '.js se queda en el Hub con ' + kb.toFixed(1) + ' KB (tope ' + q.tope_kb + ')' + (kb > q.tope_kb ? ': lo nuevo de Precios va en un archivo de «archivos» (traslado/aparte/precios.json); el tope no se sube' : '')); });

/* Dobles: una hoja, el reloj y el Hub de mentira. */
class Hoja {
  constructor(cab) { this.d = cab ? [cab.slice()] : []; }
  getLastRow() { return this.d.length; }
  getLastColumn() { return this.d.reduce((m, f) => Math.max(m, f.length), 0); }
  getDataRange() { return { getValues: () => this.d.map(f => f.slice()) }; }
  appendRow(f) { this.d.push(f.slice()); }
  setFrozenRows() {}
  deleteRows(desde, k) { this.d.splice(desde - 1, k); }
  getRange(f, c, nf, nc) {
    const h = this;
    return { setNumberFormat() { return this; },
      clearContent() { for (let i = 0; i < nf; i++) { const x = h.d[f - 1 + i]; if (x) for (let k = 0; k < nc; k++) x[c - 1 + k] = ''; } while (h.d.length > 1 && h.d[h.d.length - 1].every(x => x === '')) h.d.pop(); },
      setValues(v) { v.forEach((fila, i) => { while (h.d.length < f + i) h.d.push([]); fila.forEach((x, k) => { h.d[f - 1 + i][c - 1 + k] = x; }); }); },
      getValues() { return Array.from({ length: nf }, (_, i) => Array.from({ length: nc }, (_, k) => { const v = (h.d[f - 1 + i] || [])[c - 1 + k]; return v === undefined ? '' : v; })); } };
  }
}
const HOY = '2027-03-01', T0 = Date.parse(HOY + 'T12:00:00Z');   // lunes; las 6:00 en Guatemala
const sumar = (d, k) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + k); return x.toISOString().slice(0, 10); };
const dif = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
const PRINCIPAL = { email: 'principal@ejemplo.test', principal: true }, OTRO = { email: 'otro@ejemplo.test', principal: false };
const PORTA = [['a1', 'Z10 - Torre Uno - 101', 110], ['a2', 'Z10 - Torre Uno - 102', 100], ['a3', 'Z10 - Torre Uno - 103', 90], ['a4', 'Z10 - Torre Uno - 104', 130], ['b1', 'Z10 - Casa Dos - 1', 80], ['c1', 'Z15 - Lago - 1', 150]];
const CONFIG = () => [['prop_id', 'propiedad', 'edificio', 'habitaciones', 'grupo', 'piso', 'techo', 'no_tocar', 'modo', 'nota', 'ajuste_calidad', 'descuento_max', 'precio_dinamico', 'prueba']]
  .concat(PORTA.map(([id, nombre]) => [id, nombre, nombre.split(' - ')[1], 1, '', 60, 200, '', '', '', 0, '', 'no', '']));
function dia(id, f) {
  const i = PORTA.findIndex(p => p[0] === id), k = dif('2027-01-01', f) + i * 3, res = k % 4 === 0, blo = !res && k % 11 === 5;
  return { date: f, min_stay: 2, price: { amount: PORTA[i][2] * 100, currency: 'USD', formatted: '' }, status: { available: !res && !blo, reason: res ? 'RESERVED' : blo ? 'BLOCKED' : 'AVAILABLE', source_type: res ? 'RESERVATION' : blo ? 'USER' : null } };
}
const PROPIAS_ = ['PropertiesService', 'CacheService', 'LockService', 'ScriptApp', 'Session'];
/* Lo que cualquier proyecto de Apps Script tiene por su cuenta (no es «del script»): el reloj, Utilities y la consola. */
function comun(M) {
  const D = Date;
  return { console: { log() {}, warn() {}, info() {}, error: m => M.fallas.push(String(m).split('\n')[0]) },
    Date: class extends D { constructor(...a) { if (a.length) super(...a); else super(T0 + M.reloj); } static now() { return T0 + M.reloj; } },
    Utilities: { formatDate: (d, tz, f) => { const s = new D(new D(d).getTime() - 6 * 3600e3).toISOString(); return f === 'H' ? String(Number(s.slice(11, 13))) : f === 'HHmm' ? s.slice(11, 13) + s.slice(14, 16) : s.slice(0, 10); } } };
}
/* El Hub: sus Propiedades, activadores, hojas, Hospitable, cupo y tarjetas. Todo esto le llega a Precios solo por el puente. */
function hubDe(M) {
  const tabla = sh => { if (!sh || sh.d.length < 2) return []; const h = sh.d[0].map(x => String(x).trim().toLowerCase()); return sh.d.slice(1).map(f => { const o = {}; h.forEach((k, i) => { o[k] = f[i] === undefined ? '' : f[i]; }); return o; }); };
  const props = { getProperty: k => (k in M.props ? M.props[k] : null), setProperty: (k, v) => { M.props[k] = String(v); }, deleteProperty: k => { delete M.props[k]; } };
  return Object.assign(comun(M), {
    CFG: { TZ: 'America/Guatemala', TAB_RESERVAS: 'Reservas', MODELO_CLASIFICADOR: 'modelo-chico' },
    PropertiesService: { getScriptProperties: () => props },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {}, getAll: () => ({}) }) },
    ScriptApp: { getProjectTriggers: () => M.disparadores.map(fn => ({ getHandlerFunction: () => fn })), deleteTrigger: t => { M.disparadores = M.disparadores.filter(f => f !== t.getHandlerFunction()); },
      newTrigger: fn => ({ timeBased: () => ({ after: () => ({ create: () => { M.disparadores.push(fn); } }) }) }) },
    ssAlma_: () => ({ getSheetByName: k => M.hojas[k] || null, insertSheet: k => (M.hojas[k] = new Hoja()), getSpreadsheetTimeZone: () => 'America/Guatemala' }),
    hojaCrear_: (k, cab) => M.hojas[k] || (M.hojas[k] = new Hoja(cab)), leerTablaHoja_: tabla, leerTabla_: k => (k === 'Reservas' ? M.reservas : tabla(M.hojas[k])), hubInbox_: () => [],
    conCandado_: fn => fn(), celdaSegura_: v => v, s_: v => (v == null || typeof v === 'object') ? '' : String(v), fecha_: v => String(v || '').slice(0, 10), inboxDia_: v => String(v == null ? '' : v).trim().slice(0, 10),
    norm_: t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(), canalPlat_: x => String(x || ''),
    cupoPermite_: () => M.cupo, cupoCanal_() {}, cupoFuncion_() {},
    agPrincipal_: () => PRINCIPAL, chatPrincipal_: () => PRINCIPAL, esAdminPrincipal_: a => !!(a && a.principal), paraClaudePrincipalSes_: ses => !!(ses && ses.principal),
    pendAvisar_: (adm, texto) => { M.tarjetas.push(String(texto)); return true; },
    claude_: () => { M.modelos++; return '[]'; },
    uf_: url => { M.red.push(String(url).split('?')[0]); return { getResponseCode: () => 503, getContentText: () => '' }; },
    hosp_: (metodo, ruta, payload) => {
      if (metodo !== 'get') { M.escrituras.push({ metodo, ruta, payload }); return { code: 500 }; }
      const m = ruta.match(/^\/properties\/([^/?]+)\/calendar\?start_date=(\d{4}-\d{2}-\d{2})&end_date=(\d{4}-\d{2}-\d{2})$/);
      M.gets.push(ruta); if (!m) return { code: 500, json: {} };
      const dias = []; for (let d = m[2]; d <= m[3]; d = sumar(d, 1)) dias.push(dia(m[1], d));
      return { code: 200, json: { data: { days: dias } } };
    } });
}
const cargar = (l, ctx) => { vm.createContext(ctx); l.filter(a => a.type === 'SERVER_JS').forEach(a => vm.runInContext(a.source, ctx, { filename: a.name + '.js' })); return ctx; };
const nuevoM = () => ({ hojas: { ALMA_PRECIOS_CONFIG: Object.assign(new Hoja(), { d: CONFIG() }) }, props: { PRECIOS_DIA_MODO: 'ensayo' }, reservas: [], disparadores: [], gets: [], escrituras: [], red: [], tarjetas: [], fallas: [], trampa: [], modelos: 0, cupo: true, reloj: 0 });

/* 3 · «Fuera»: como nace. */
const HOY_ = Object.fromEntries(A.encendidas(P.hub).map(p => [p, (P[p] || {}).biblioteca_id || ''])), deHoy = A.fuera(P.hub).includes('precios');
const hubFuera = A.repartir('hub', lista, Object.assign({}, P, { hub: Object.assign({}, P.hub, { aparte: Object.assign({}, P.hub.aparte, { precios: 'fuera' }) }) }), HOY_);
const manF = JSON.parse(hubFuera.find(x => x.name === 'appsscript').source), libsF = ((manF.dependencies || {}).libraries || []).map(l => l.userSymbol);
ok(!hubFuera.some(x => cfg.archivos.includes(x.name)) && hubFuera.some(x => x.name === 'preciospuerta') && hubFuera.some(x => x.name === 'aparte_precios') && !libsF.includes('PreciosAparte'),
  '3 · «fuera», el Hub sube sin los archivos de Precios, con su puerta y su puente, y sin biblioteca nueva en el manifiesto (' + (libsF.join(', ') || 'ninguna') + ')');
{ const M = nuevoM(), c = cargar(hubFuera.filter(x => ['calprops', 'preciospuerta', 'aparte_precios'].includes(x.name)), hubDe(M));
  const resp = r.al_hub.map(f => { try { return typeof c[f] === 'function' ? c[f](PRINCIPAL, {}) : 'no es función'; } catch (e) { return 'tiró: ' + e.message; } });
  ok(resp.length >= 10 && resp.every(x => x && x.ok === false && x.apagado === true && /todavía no está encendido/.test(x.error)), '3 · «fuera», las ' + resp.length + ' funciones de Precios que usa el Hub existen y responden «todavía no está encendido»; ninguna tira');
  M.reloj = 0; const t = [c.pdiSiToca_(), c.pseSiToca_(), J(c.preciosDia()), J(c.preciosSenales())];
  ok(t[0] === false && t[1] === false && /"apagado":true/.test(t[2]) && /"apagado":true/.test(t[3]) && !M.disparadores.length && !M.gets.length && !M.escrituras.length && J(M.props) === J({ PRECIOS_DIA_MODO: 'ensayo' }) && Object.keys(M.hojas).length === 1,
    '3 · «fuera», aprender no programa nada y un activador viejo no hace nada: ni Hospitable, ni hojas, ni Propiedades'); }

/* 4 · Encendido: separado hace lo mismo que junto. */
const empacado = l => compactarArchivos(l, { acortar: true }).archivos;
const NOM_HUB = ['calprops', 'preciospuerta'], juntoL = empacado(lista.filter(x => NOM_HUB.concat(cfg.archivos).includes(x.name))), hubL = empacado(r.hub.filter(x => NOM_HUB.concat(['aparte_precios']).includes(x.name))), parteL = empacado(r.parte);
function caja(separado) {
  const M = nuevoM(), c = hubDe(M);
  if (separado) {
    const trampa = Object.fromEntries(PROPIAS_.map(s => [s, new Proxy({}, { get: (o, m) => { M.trampa.push(s + '.' + String(m)); return () => { throw new Error('la biblioteca usó su propio ' + s); }; } })]));
    const k = cargar(parteL, Object.assign(comun(M), trampa));
    c.PreciosAparte = { conectar: h => k.conectar(h) };   // «conectar» no termina en «_»: es lo único que Google deja ver de la biblioteca
    M.k = k;
  }
  cargar(separado ? hubL : juntoL, c); M.c = c; return M;
}
function recorrido(M) {
  const c = M.c, pasos = [], paso = (nom, f) => { let v; try { v = f(); } catch (x) { v = { tiro: String(x && x.message || x) }; } pasos.push([nom, J(v === undefined ? null : v)]); return v; };
  paso('a las 4:00 todavía no', () => { M.reloj = -2 * 3600e3; return [c.pdiSiToca_(), M.disparadores.slice()]; });
  paso('a las 6:00 programa', () => { M.reloj = 0; return [c.pdiSiToca_(), c.pdiSiToca_(), M.disparadores.slice()]; });
  paso('la corrida del día', () => c.preciosDia());
  paso('ese día ya no', () => [c.pdiSiToca_(), c.preciosDia(), M.disparadores.slice()]);
  paso('robot estado', () => c.pdiRobotEstado_());
  paso('robot seco', () => c.pdiRobotSeco_({}));
  paso('Alma, el principal', () => c.pdiHerramienta_(PRINCIPAL, {}));
  paso('Alma, una propiedad', () => c.pdiHerramienta_(PRINCIPAL, { propiedad: 'torre uno 104' }));
  paso('Alma, otro', () => c.pdiHerramienta_(OTRO, {}));
  paso('reporte vivo, el principal', () => c.pdiVivoApi_(PRINCIPAL));
  paso('reporte vivo, otro', () => c.pdiVivoApi_(OTRO));
  paso('señales: programa', () => [c.pseSiToca_(), c.pseSiToca_(), M.disparadores.slice()]);
  paso('señales: la corrida', () => { c.preciosSenales(); return [M.disparadores.slice(), M.props.PSE_HECHO]; });
  paso('señales: robot ver', () => c.pseRobot_({ ver: true, zona: 'TODO' }));
  const senal = { fecha: sumar(HOY, 11), zona: 'Z10', fuerza: 3, fuente: 'boletera inventada', nota: 'concierto' };
  paso('señal manual: pregunta', () => c.pseHerramienta_(PRINCIPAL, senal));
  paso('señal manual: otro', () => c.pseHerramienta_(OTRO, Object.assign({ confirmado: true }, senal)));
  paso('señal manual: con su sí', () => c.pseHerramienta_(PRINCIPAL, Object.assign({ confirmado: true }, senal)));
  paso('tráfico apagado', () => c.pseTraficoSiToca_());
  paso('sin cupo', () => { M.reloj = 24 * 3600e3; M.cupo = false; const v = [c.pdiSiToca_(), c.preciosDia(), M.disparadores.slice()]; M.cupo = true; return v; });
  paso('el día siguiente', () => { M.reloj = 24 * 3600e3 + 60000; return [c.pdiSiToca_(), c.preciosDia()]; });
  paso('y la señal cuenta', () => c.pdiHerramienta_(PRINCIPAL, { propiedad: 'torre uno 101' }));
  paso('apagado', () => { M.props.PRECIOS_DIA_MODO = 'apagado'; M.reloj = 48 * 3600e3; return [c.pdiSiToca_(), c.preciosDia(), c.pdiRobotSeco_({})]; });
  return pasos;
}
const a = caja(false), b = caja(true), pa = recorrido(a), pb = recorrido(b), distintos = pa.filter((x, i) => x[1] !== pb[i][1]).map(x => x[0]);
if (process.env.DETALLE) pa.forEach((x, i) => console.log('  ' + (x[1] === pb[i][1] ? '=' : '≠') + ' ' + x[0] + ': ' + x[1].slice(0, 220) + (x[1] === pb[i][1] ? '' : '\n      ' + pb[i][1].slice(0, 220))));
ok(!distintos.length, '4 · separado responde igual que junto en ' + pa.length + ' pasos (aprender, los dos activadores, robots, reporte vivo y lo que Alma lee y anota)' + (distintos.length ? ': cambia ' + distintos.join(', ') : ''));
const de = (nom, p) => JSON.parse((p.find(x => x[0] === nom) || [0, 'null'])[1]), hojasDe = M => J(Object.keys(M.hojas).sort().map(k => [k, M.hojas[k].d]));
const corrida = de('la corrida del día', pb), manana = de('el día siguiente', pb), conSenal = ((b.hojas.ALMA_PRECIOS_CAMBIOS || {}).d || []).filter(f => /señal de demanda anotada a mano \([0-9-]{10}, Z10, fuerza 3; fuente: boletera inventada\)/.test(J(f)));
ok(corrida && corrida.ok === true && de('a las 6:00 programa', pb)[0] === true && de('a las 6:00 programa', pb)[1] === false && J(de('a las 6:00 programa', pb)[2]) === J(['preciosDia']) && a.gets.length === PORTA.length * 3 && J(a.gets) === J(b.gets),
  '4 · y de verdad corrió: programó una vez su activador en el Hub y leyó ' + PORTA.length + ' calendarios por pasada (' + a.gets.length + ' lecturas: dos corridas y un ensayo en seco sin foto, las mismas en los dos casos)');
ok(manana && manana[1] && manana[1].ok === true && conSenal.length >= 1 && conSenal.every(f => J(f).includes(sumar(HOY, 11)) && !/concierto/.test(J(f))) && !/concierto/.test(J(de('y la señal cuenta', pb))), '4 · la señal que Alma anotó la lee el motor al día siguiente y la nombra (clase, noche, zona, fuerza y fuente; sin su nota) en la razón de ' + conSenal.length + ' cambios de esa noche (señales y motor, juntos en la biblioteca)');
ok(de('señal manual: pregunta', pb).falta_confirmar === true && de('señal manual: otro', pb).ok === false && /anotada/.test(de('señal manual: con su sí', pb).hecho || '') && de('Alma, otro', pb).ok === false && de('reporte vivo, otro', pb).ok === false,
  '4 · separado, sigue siendo solo del administrador principal y la señal se anota solo con su sí');
ok(J(de('apagado', pb)[0]) === 'false' && de('apagado', pb)[1].estado === 'apagado' && de('sin cupo', pb)[0] === false, '4 · apagado no programa ni corre; sin cupo de fondo tampoco');
ok(!a.escrituras.length && !b.escrituras.length, '4 · ninguna escritura en Hospitable, junto ni separado');
ok(J(a.props) === J(b.props) && Object.keys(b.props).length > 3 && hojasDe(a) === hojasDe(b) && Object.keys(b.hojas).length >= 5, '4 · las Propiedades y las hojas quedan iguales, y en el Hub (' + Object.keys(b.hojas).length + ' hojas, ' + Object.keys(b.props).length + ' Propiedades)');
ok(J(a.red) === J(b.red) && J(a.tarjetas) === J(b.tarjetas) && J(a.fallas) === J(b.fallas) && J(a.disparadores) === J(b.disparadores) && a.modelos === b.modelos, '4 · mismas salidas a internet, mismas tarjetas, mismos avisos de error y mismos activadores');
ok(!b.trampa.length, '4 · la biblioteca nunca usa sus propias Propiedades, caché, candado, ScriptApp ni Session' + (b.trampa.length ? ': ' + [...new Set(b.trampa)].join(', ') : ''));
ok(typeof b.c.pdiRobotSeco_ === 'function' && typeof b.c.preciosDia === 'function' && typeof b.c.pdiCorrer_ === 'undefined' && typeof b.k.pdiCorrer_ === 'function' && typeof b.k.hosp_ === 'function' && typeof b.k.ScriptApp === 'object',
  '4 · en el Hub separado solo existen las funciones de la frontera; el resto del motor vive en la biblioteca');

/* 5 · El ajuste. */
const con = (v, k, kindle) => { const q = JSON.parse(J(P)); q.hub.aparte = Object.assign(kindle ? { kindle: true } : {}, { precios: v }); Object.assign(q.precios, k); return q; }, listo = { biblioteca_id: ID, sincronizar: true };
ok(/biblioteca_id/.test(tira(() => A.repartir('hub', lista, con(true, { biblioteca_id: '' })))) && /sincronizar/.test(tira(() => A.repartir('hub', lista, con(true, { biblioteca_id: ID, sincronizar: false })))),
  '5 · encender sin la biblioteca creada, o sin sincronizar, no publica el Hub');
const enc = A.repartir('hub', lista, con(true, listo)), libsE = JSON.parse(enc.find(x => x.name === 'appsscript').source).dependencies.libraries;
ok(!enc.some(x => cfg.archivos.includes(x.name)) && libsE.length === 1 && libsE[0].userSymbol === 'PreciosAparte' && libsE[0].libraryId === ID && libsE[0].developmentMode === true, '5 · encendido, sube sin Precios y con su biblioteca en el manifiesto');
const dos = A.repartir('hub', lista, con(true, listo, true), { kindle: P.kindle.biblioteca_id, precios: ID }), libsD = JSON.parse(dos.find(x => x.name === 'appsscript').source).dependencies.libraries.map(l => l.userSymbol).sort();
ok(J(libsD) === J(['KindleAparte', 'PreciosAparte']) && !dos.some(x => cfg.archivos.concat(A.config('kindle').archivos).includes(x.name)) && ['aparte_kindle', 'aparte_precios'].every(f => dos.some(x => x.name === f)), '5 · con el Kindle y Precios encendidos, el Hub lleva las dos bibliotecas y ningún archivo de las dos');
ok(A.repartir('hub', lista, con(false)) === lista && !A.fuera(con('Fuera').hub).length && !A.fuera(con(true).hub).length && J(A.fuera(con('fuera').hub)) === J(['precios']) && !A.encendidas(con('fuera').hub).length,
  '5 · false deja todo junto (que ya no cabe: lo frena el tope); «fuera» es solo ese texto exacto y no cuenta como encendido');
ok(/no hay un proyecto/.test(tira(() => { const q = con('fuera'); delete q.precios; A.repartir('hub', lista, q); })), '5 · «fuera» pide que el proyecto exista en traslado/proyectos.json');
const marcas = [A.marca(con(false).hub, P), A.marca(con('fuera').hub, P), A.marca(con(true).hub, con(true, listo)), A.marca(con(true).hub, con(true, { biblioteca_id: 'Q'.repeat(40), sincronizar: true }))];
ok(marcas[0] === '' && marcas.slice(1).every(m => /^-p[0-9a-f]{12}$/.test(m)) && new Set(marcas).size === 4, '5 · cada cambio de estado (junto, fuera, encendido, otra biblioteca) cambia la huella: el Hub se publica solo');
ok(A.soloMain('precios', con('fuera')) === false && A.soloMain('precios', con(true, listo)) === true && A.soloMain('hub', con(true, listo)) === true, '5 · encendida, la biblioteca y el Hub que la usa salen solo de main');
const orden = Object.keys(P).filter(k => k[0] !== '_'); ok(orden.indexOf('precios') >= 0 && orden.indexOf('precios') < orden.indexOf('hub'), '5 · la biblioteca va antes que el Hub en traslado/proyectos.json');
const ped = armar(['publicar', 'precios', path.join(RAIZ, 'apps-script'), 'abc', '/dev/null', 'true'], { MUDADOR_LLAVE: 'x' }).cuerpo, manP = JSON.parse(ped.archivos.find(x => x.name === 'appsscript').source);
ok(ped.accion === 'subir' && ped.crear === true && !ped.viejo && J(ped.archivos.map(x => x.name).sort()) === J(cfg.archivos.concat(['aparte_puente', 'appsscript']).sort()) && !manP.webapp && !Object.keys(manP.dependencies || {}).length,
  '5 · el proyecto Precios sube como biblioteca: sus 4 archivos y el puente, sin versión, sin app web, sin bibliotecas y sin traer Propiedades');
const pp = P.precios || {}, hoyEnc = A.encendidas(P.hub).includes('precios'), idOk = /^[\w-]{30,}$/.test(String(pp.biblioteca_id || ''));
ok(pp.parte === 'precios' && pp.biblioteca === true && pp.crear === true && pp.acortar === true && pp.repo === P.hub.repo && pp.carpeta === P.hub.carpeta && (deHoy || hoyEnc) && (!hoyEnc || (idOk && pp.sincronizar === true)) && (pp.sincronizar !== true || idOk),
  '5 · hoy, traslado/proyectos.json: Precios ' + (hoyEnc ? 'encendido, con su biblioteca y sincronizando' : '«fuera»' + (pp.sincronizar === true ? ', con su proyecto ya creado' : ' y sin sincronizar: unir no crea nada en Google')));

/* 6 · El peso. */
/* «Junto» = el Hub como sube hoy (las demás partes, como estén: Kindle, Reportes…) y Precios adentro: lo que pasaría con "precios": false. */
const conHoy = JSON.parse(J(P)); conHoy.hub.aparte.precios = false;
const kb = l => Math.round(bytes_(l) / 1000), junto = empacado(A.repartir('hub', lista, conHoy, HOY_)), sinP = empacado(hubFuera), bib = parteL;
console.log('  6 · con Precios adentro el Hub subiría ' + (bytes_(junto) / 1e6).toFixed(3) + ' MB; con Precios fuera sube ' + (bytes_(sinP) / 1e6).toFixed(3) + ' MB (' + kb(junto.filter(x => cfg.archivos.includes(x.name))) + ' KB de Precios no suben); la biblioteca, ' + kb(bib) + ' KB');
ok(bytes_(sinP) <= 5000000 && bytes_(sinP) < bytes_(junto) - 60000, '6 · con Precios fuera el Hub cabe en el tope de 5 MB y sube más de 60 KB menos que con Precios adentro');
const resto = l => J(l.filter(x => x.name !== 'appsscript' && x.name !== 'aparte_precios').map(x => [x.name, x.source.length])), fueraSolo = A.repartir('hub', lista, con('fuera'));
ok(resto(enc) === resto(fueraSolo) && enc.length === fueraSolo.length, '6 · encender no le suma código al Hub: solo cambian el puente y el manifiesto');
if (bytes_(junto) <= 5000000) console.log('::warning::6 · con Precios adentro el Hub volvió a caber en 5 MB: mira si «fuera» sigue haciendo falta (Decisión 251).');

/* 7 · Los pasos de traslado.yml, corridos con bash. */
{ const T = fs.mkdtempSync(path.join(os.tmpdir(), 'paparte-')), yml = fs.readFileSync(path.join(RAIZ, '.github', 'workflows', 'traslado.yml'), 'utf8').split('\n');
  const guion = nombre => { const i = yml.findIndex(l => l.includes('- name: ' + nombre)); let j = i; while (!/^ {8}run: \|/.test(yml[j])) j++; const o = []; for (j++; j < yml.length && (/^ {10}/.test(yml[j]) || !yml[j].trim()); j++) o.push(yml[j].slice(10)); return o.join('\n'); };
  const KID = 'K'.repeat(40), pone = (f, t, m) => { fs.mkdirSync(path.dirname(path.join(T, f)), { recursive: true }); fs.writeFileSync(path.join(T, f), t, { mode: m || 0o644 }); };
  fs.cpSync(TR, path.join(T, 'traslado'), { recursive: true });
  pone('traslado/aparte/kindle.json', J({ id: 'kindle', nombre: 'Kindle', simbolo: 'KindleAparte', prefijo: '^kindle', archivos: ['kindlea'], se_quedan: {}, del_hub: [], al_hub: ['a_'], servicios: [] }));
  pone('traslado/aparte/precios.json', J({ id: 'precios', nombre: 'Precios', simbolo: 'PreciosAparte', prefijo: '^precios', archivos: ['preciosa'], se_quedan: {}, del_hub: [], al_hub: ['p_'], servicios: [] }));
  for (const d of ['src/apps-script', 'fuente/apps-script']) { pone(d + '/kindlea.js', 'function a_() { return 1; }'); pone(d + '/preciosa.js', 'function p_() { return 2; }'); pone(d + '/hub.js', 'function doGet() { return a_() + p_(); }'); pone(d + '/appsscript.json', '{}'); }
  pone('bin/git', '#!/bin/bash\nfor a; do u="$a"; done\ncase " $* " in *" clone "*) cp -r "$T/src" "$u" ;; *" rev-parse "*) echo abc ;; *) echo m ;; esac\n', 0o755);
  pone('bin/python3', '#!/bin/bash\nexit 0\n', 0o755);
  /* curl: anota proyecto, acción, si pide crear y si lo que sube trae el código de Precios; contesta como el Mudador. */
  pone('bin/curl', '#!' + process.execPath + "\nconst fs=require('fs'),a=process.argv,b=JSON.parse(fs.readFileSync(a.find(x=>x[0]==='@').slice(1),'utf8'));" +
    "const con=(b.archivos||[]).some(x=>x.name==='preciosa'),lib=/PreciosAparte/.test((b.archivos||[]).filter(x=>x.name==='appsscript').map(x=>x.source).join(''));" +
    "fs.appendFileSync(process.env.T+'/subidos',b.proyecto+':'+b.accion+(b.crear?'+crear':'')+(con?'+codigo':'')+(lib?'+biblioteca':'')+' ');const mal=process.env.FALLA==='mudador'&&b.proyecto==='precios';" +
    "fs.writeFileSync(a[a.indexOf('-o')+1],JSON.stringify(mal?{ok:false,error:'no'}:{ok:true,scriptId:b.proyecto==='precios'?process.env.SCRIPT:b.proyecto==='kindle'?process.env.KID:'H'}));\n", 0o755);
  const correr = (paso, o) => { fs.rmSync(path.join(T, 'subidos'), { force: true }); fs.mkdirSync(path.join(T, 'tmp'), { recursive: true });
    pone('traslado/proyectos.json', J({ kindle: { repo: 'Hub-Spacioam', carpeta: 'apps-script', sincronizar: true, biblioteca: true, crear: true, parte: 'kindle', biblioteca_id: KID },
      precios: { repo: 'Hub-Spacioam', carpeta: 'apps-script', sincronizar: o.sinc === true, biblioteca: true, crear: true, parte: 'precios', biblioteca_id: o.id || '' },
      hub: { repo: 'Hub-Spacioam', carpeta: 'apps-script', sincronizar: true, aparte: { kindle: true, precios: o.estado === undefined ? 'fuera' : o.estado } } }));
    const x = cp.spawnSync('bash', ['-e', '-c', guion(paso)], { cwd: T, encoding: 'utf8', env: Object.assign({}, process.env, { PATH: path.join(T, 'bin') + ':' + process.env.PATH, T, KID, RUNNER_TEMP: path.join(T, 'tmp'), GITHUB_STEP_SUMMARY: path.join(T, 'resumen'), MUDADOR_URL: 'https://prueba.test', MUDADOR_LLAVE: 'x', GH_LECTURA: 'x',
      GITHUB_REF_NAME: o.rama || 'main', REF: o.ref || 'main', PROYECTO: o.p || 'sincronizar', CARPETA: 'fuente/apps-script', CREAR: o.crear ? 'true' : 'false', FORZAR: 'false', FALLA: o.falla || '', SCRIPT: o.script || ID }) });
    const f = path.join(T, 'subidos'); return { st: x.status, subidos: fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim() : '', txt: x.stdout + x.stderr }; };
  const M = 'Mandar al Mudador', Q = 'Una biblioteca encendida sale solo de main';
  const nace = correr(M, {});
  ok(nace.st === 0 && nace.subidos === 'kindle:subir+crear hub:publicar', '7 · como nace («fuera», sin sincronizar): al unir suben el Kindle y el Hub; el proyecto Precios no se toca y el Hub no lleva su código ni su biblioteca' + (nace.st ? ': ' + nace.txt.slice(0, 300) : ' (' + nace.subidos + ')'));
  const mano = correr(M, { p: 'precios', crear: true });
  ok(mano.st === 0 && mano.subidos === 'precios:subir+crear+codigo', '7 · a mano, «precios» con «crear»: el Mudador crea el proyecto y sube solo su código, sin versión' + (mano.st ? ': ' + mano.txt.slice(0, 300) : ''));
  const medio = correr(M, { sinc: true, id: ID });
  ok(medio.st === 0 && medio.subidos === 'kindle:subir+crear precios:subir+crear+codigo hub:publicar', '7 · con su proyecto creado y sincronizando, pero todavía «fuera»: la biblioteca se mantiene al día y el Hub sigue sin usarla');
  const enc7 = correr(M, { sinc: true, id: ID, estado: true });
  ok(enc7.st === 0 && enc7.subidos === 'kindle:subir+crear precios:subir+crear+codigo hub:publicar+biblioteca', '7 · encendido: sube la biblioteca y después el Hub, que ya la lleva en su manifiesto');
  const falla = correr(M, { sinc: true, id: ID, estado: true, falla: 'mudador' }), otra = correr(M, { sinc: true, id: ID, estado: true, script: 'Z'.repeat(40) });
  ok(falla.st !== 0 && !/hub:/.test(falla.subidos) && otra.st !== 0 && !/hub:/.test(otra.subidos) && /no es el del proyecto/.test(otra.txt), '7 · encendido, si la biblioteca falla o el Mudador dice otro scriptId, el Hub no se publica');
  const sinId = correr(M, { estado: true });
  ok(sinId.st !== 0 && !/hub:/.test(sinId.subidos) && /biblioteca_id/.test(sinId.txt), '7 · encender sin haber creado el proyecto frena el Hub y lo dice');
  ok(['precios', 'hub'].every(p => correr(Q, { p, ref: 'otra', sinc: true, id: ID, estado: true }).st !== 0 && correr(Q, { p, rama: 'otra', sinc: true, id: ID, estado: true }).st !== 0 && correr(Q, { p, sinc: true, id: ID, estado: true }).st === 0), '7 · encendida, a mano sale solo de main');
  fs.rmSync(T, { recursive: true, force: true }); }
console.log(fallo ? '\nPrecios aparte: hay fallos.' : '\nPrecios aparte: ' + n + ' comprobaciones, todas bien.');
process.exit(fallo);
