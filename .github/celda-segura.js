/* Lo que llega de fuera (mensajes, nombres, correos, facturas) se guarda en la hoja como texto, tal cual: celdaSegura_
   (apps-script/Código.js). Dos partes: (1) la función y los lugares por donde entran esos textos, con una hoja de prueba que
   lee como Google Sheets; (2) ninguna escritura nueva directa: appendRow, setValue y setValues reciben celdaSegura_(…).
   Las que ya estaban están contadas por archivo en .github/celda-segura.json; el número solo baja.
   Uso: node .github/celda-segura.js [carpeta apps-script] · --contar escribe la cuenta (solo si bajó). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const arg = process.argv.slice(2).filter(a => !/^--/.test(a))[0], DIR = arg || path.join(__dirname, '..', 'apps-script'), CUENTA = path.join(__dirname, 'celda-segura.json');
let fallos = 0; const ok = (b, q) => { console.log((b ? '✓ ' : '::error::✗ ') + q); if (!b) fallos++; };

/* ── Escrituras directas ── */
/* El código sin comentarios ni textos por dentro (mismo largo), para contar paréntesis sin confundirse. */
function limpio(s) {
  let o = '', i = 0; const pila = []; let antes = '';
  while (i < s.length) {
    const c = s[i], d = s[i + 1];
    if (c === '/' && d === '/') { while (i < s.length && s[i] !== '\n') { o += ' '; i++; } continue; }
    if (c === '/' && d === '*') { const e = s.indexOf('*/', i + 2), f = e < 0 ? s.length : e + 2; o += s.slice(i, f).replace(/[^\n]/g, ' '); i = f; continue; }
    if (c === '/' && (/[(,=:[!&|?{};\n+]/.test(antes) || antes === '' || /\b(return|typeof)\s*$/.test(o.slice(-12)))) {
      let j = i + 1, cl = false; while (j < s.length && s[j] !== '\n' && (s[j] !== '/' || cl)) { if (s[j] === '\\') j++; else if (s[j] === '[') cl = true; else if (s[j] === ']') cl = false; j++; }
      if (s[j] === '/') { o += '/' + '_'.repeat(j - i - 1) + '/'; i = j + 1; antes = '/'; continue; }   // si no cierra en su línea, era una división
    }
    if (c === '"' || c === "'") { let j = i + 1; while (j < s.length && s[j] !== c && s[j] !== '\n') { if (s[j] === '\\') j++; j++; } o += c + '_'.repeat(Math.max(0, j - i - 1)) + (s[j] === c ? c : ''); i = s[j] === c ? j + 1 : j; antes = c; continue; }
    if (c === '`' || (c === '}' && pila[pila.length - 1] === '`')) {   // plantilla: lo de ${…} sí es código
      if (c === '}') pila.pop(); let j = i + 1; while (j < s.length && s[j] !== '`' && !(s[j] === '$' && s[j + 1] === '{')) { if (s[j] === '\\') j++; j++; }
      o += c + s.slice(i + 1, j).replace(/[^\n]/g, '_'); if (s[j] === '`') { o += '`'; i = j + 1; } else { o += '${'; pila.push('`'); i = j + 2; } antes = '('; continue;
    }
    if (c === '{') pila.push('{'); else if (c === '}') pila.pop();
    o += c; if (!/\s/.test(c)) antes = c; i++;
  }
  return o;
}
/* Fijo: escrito en el código (un título, un número, una fecha de ahora); nada de fuera puede entrar por ahí. */
const FIJO = /^(''|""|'_*'|"_*"|-?\d+(\.\d+)?|true|false|null|new Date\(\)|new Date\(\)\.toISOString\(\)|\[*[A-Z][A-Z0-9_]*CAB_?\]*|\[+(\s*('_*'|"_*"|-?\d+)\s*,?)*\]+)$/;
function directas(s) {
  const l = limpio(s), out = [], re = /\.\s*(appendRow|setValues?)\s*\(/g; let m;
  while ((m = re.exec(l))) {
    let i = re.lastIndex, n = 1; while (i < l.length && n) { if (/[([{]/.test(l[i])) n++; else if (/[)\]}]/.test(l[i])) n--; i++; }
    const a = l.slice(re.lastIndex, i - 1).trim(), seg = (m[1] === 'setValue' ? /^celda(Segura|Texto)_\(/ : /^celdaSegura_\(/).exec(a);
    let cierra = false; if (seg) { let j = seg[0].length, k = 1; while (j < a.length && k) { if (a[j] === '(') k++; else if (a[j] === ')') k--; j++; } cierra = j === a.length; }
    if (!cierra && !FIJO.test(a)) out.push({ linea: l.slice(0, m.index).split('\n').length, que: m[1], desde: re.lastIndex, hasta: i - 1 });
  }
  return out;
}
const reescrituras = s => directas(s).filter(d => d.que === 'setValues' || (d.que === 'appendRow' && /^[\w$.]+(\[\w+\])?$/.test(s.slice(d.desde, d.hasta).trim()))).map(d => d.linea);
module.exports = { limpio, directas, reescrituras };
if (require.main !== module) return;
const HAY = {}; fs.readdirSync(DIR).filter(f => /\.js$/.test(f)).sort().forEach(f => { const d = directas(fs.readFileSync(path.join(DIR, f), 'utf8')); if (d.length) HAY[f] = d; });
const cuenta = Object.fromEntries(Object.keys(HAY).map(f => [f, HAY[f].length])), habia = JSON.parse(fs.readFileSync(CUENTA, 'utf8'));
if (process.argv.includes('--contar')) {
  const sube = Object.keys(cuenta).filter(f => cuenta[f] > (habia[f] || 0));
  if (sube.length) { console.log('::error::La cuenta solo baja. Usa celdaSegura_ en: ' + sube.join(', ')); process.exit(1); }
  fs.writeFileSync(CUENTA, JSON.stringify(cuenta, null, 1) + '\n'); console.log('Cuenta al día.'); process.exit(0);
}
Object.keys(cuenta).filter(f => cuenta[f] > (habia[f] || 0)).forEach(f => ok(false, 'apps-script/' + f + ': ' + cuenta[f] + ' escrituras directas en la hoja y había ' + (habia[f] || 0) +
  '. Escribe con celdaSegura_(…): sh.appendRow(celdaSegura_([…])), setValue(celdaSegura_(x)), setValues(celdaSegura_(filas)). Directas hoy: líneas ' + HAY[f].map(d => d.linea).join(', ')));
/* Leer filas y volver a escribirlas (archivar, migrar, corregir): al leer, el texto llega sin su marca. Por eso setValues(…) y
   appendRow(fila), con la fila en una variable, pasan siempre por celdaSegura_, sin cuenta. */
const REESCRIBE = {};
Object.keys(HAY).forEach(f => { const s = fs.readFileSync(path.join(DIR, f), 'utf8'), l = reescrituras(s); if (l.length) REESCRIBE[f] = l; });
ok(!Object.keys(REESCRIBE).length, 'las filas que se leen y se vuelven a escribir pasan por celdaSegura_' + Object.keys(REESCRIBE).map(f => '. En apps-script/' + f + ', línea ' + REESCRIBE[f].join(', ') + ': setValues(celdaSegura_(filas)) o appendRow(celdaSegura_(fila))').join(''));
ok(reescrituras("var v = r.getValues(); r.setValues(v); r.setValues([v[0]]); h.appendRow(fila); h.appendRow([a, b]); r.setValues(celdaSegura_(v)); r.setValues([X_CAB_]);").length === 3, 'la revisión detecta la fila leída que se escribe directo');
{ const baja = Object.keys(habia).filter(f => (cuenta[f] || 0) < habia[f]); if (baja.length) console.log('::notice::Hay menos escrituras directas (' + baja.join(', ') + '): corre node .github/celda-segura.js --contar'); }
ok(directas("a.appendRow([x]); a.appendRow(celdaSegura_([x])); a.setValue('fijo'); a.setValue(celdaSegura_(x) + y); a.setValues([X_CAB_]); /* a.appendRow([x]) */\nb.setValue(celdaTexto_(x)); b.appendRow([celdaTexto_(x), y]);").length === 3, 'la revisión distingue lo directo de lo que pasa por celdaSegura_ y de lo fijo');

/* ── La función y los lugares por donde entran los textos ── */
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8'), COD = leer('Código.js');
const fun = (n, s) => { s = s || COD; const m = new RegExp('^function ' + n + '\\([^\\n]*', 'm').exec(s); if (!m) return ''; return /\}\s*(\/\/.*)?$/.test(m[0]) && m[0].split('{').length === m[0].split('}').length ? m[0] + '\n' : s.slice(m.index, s.indexOf('\n}', m.index) + 3); };
const cab = n => new RegExp('^(?:const|var) ' + n + ' = \\[[^;]*;', 'm').exec(COD + ['contactos.js', 'correo.js', 'anillo.js', 'redesmeta.js', 'correotriage.js'].map(leer).join('\n'))[0].replace(/^const/, 'var') + '\n';
/* Una hoja que lee lo escrito como Google Sheets: ' al empezar deja el texto; = + - @ es fórmula o número; un número solo es número. */
const celda = v => { if (typeof v !== 'string') return v; if (v[0] === "'") return v.slice(1); const t = v.trim(); if (/^[+-]?\d+(\.\d+)?$/.test(t)) return Number(t); return /^[=+\-@]/.test(t) ? '#ERROR!' : v; };
function hoja(cabecera) {
  const F = [cabecera.slice()];
  const rango = (a, b, c = 1, d = 1) => ({ getValues: () => Array.from({ length: c }, (_, i) => Array.from({ length: d }, (_, k) => (F[a - 1 + i] || [])[b - 1 + k] ?? '')), getDisplayValues() { return this.getValues().map(r => r.map(String)); },
    getValue() { return this.getValues()[0][0]; }, setValue(v) { (F[a - 1] = F[a - 1] || [])[b - 1] = celda(v); }, setValues(m) { m.forEach((r, i) => r.forEach((v, k) => { (F[a - 1 + i] = F[a - 1 + i] || [])[b - 1 + k] = celda(v); })); },
    clearContent() { F.splice(a - 1, c); }, createTextFinder: t => ({ matchEntireCell: () => ({ findNext: () => { const i = F.findIndex((r, i) => i >= a - 1 && String(r[b - 1]) === String(t)); return i < 0 ? null : { getRow: () => i + 1 }; } }) }) });
  return { F, getLastRow: () => F.length, getMaxRows: () => F.length, getDataRange: () => rango(1, 1, F.length, F[0].length), getLastColumn: () => F[0].length, getName: () => 'Facturas', appendRow: r => { F.push(r.map(celda)); }, getRange: rango, deleteRows() {} };
}
const T = ['-10 grados afuera, ¿hay calefacción?', '+1 persona más', '-5', '+502 5555 0000', '=SUM(1;2)', '@alma hola', '  - uno\n- dos', 'Hola, ¿qué tal?', 'a = b', '3 personas'];
const fila = (h, i) => Object.fromEntries(h.F[0].map((k, j) => [k, h.F[i == null ? h.F.length - 1 : i][j]]));
function caja(nombres, extra, cabs) {
  const g = Object.assign({ console: { log() {}, warn() {}, error(x) { g.error = String(x); } }, CFG: { TZ: 'UTC', TAB_LOG: 'LOG', TAB_COLA: 'COLA' }, candadoTomar_: () => () => {}, Utilities: { formatDate: () => '2026-12-27 10:00' },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) }, PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty() {} }) } }, extra);
  vm.createContext(g); vm.runInContext(fun('s_') + fun('celdaTexto_') + fun('celdaSegura_') + fun('celdaTrozo_') + (cabs || []).map(cab).join('') + nombres.map(n => (Array.isArray(n) ? fun(n[1], leer(n[0])) : fun(n))).join(''), g); return g;
}
{ const g = caja([]), S = g.celdaSegura_ || (x => x), d = new Date(0);
  ok(T.every(t => celda(S(t)) === t), 'un texto se lee igual que como se escribió');
  ok([5, -5, 0, 1.5, true, false, null, undefined, d, '2026-12-27', '14', '', 'Hola'].every(v => S(v) === v), 'números, fechas y los demás valores van como estaban');
  ok(T.every(t => S(S(t)) === S(t)), 'pasar dos veces es lo mismo');
  const m = S([[T[0], -5], ['a', d]]); ok(Array.isArray(m) && celda(m[0][0]) === T[0] && m[0][1] === -5 && m[1][1] === d, 'una fila o varias filas, celda por celda'); }
const caso = (q, f) => { let r = false, e = ''; try { r = T.every(f); } catch (x) { e = ' (' + x.message + ')'; } ok(r, q + e); };
caso('la bandeja: el último mensaje y el nombre, en una conversación nueva y en una que ya estaba', t => {
  const g = caja(['inboxUpsert_'], { inboxDia_: x => x }, ['INBOX_CAB_']), h = hoja(vm.runInContext('INBOX_CAB_', g)); g.hojaInbox_ = () => h;
  g.inboxUpsert_('wa:1', { huesped: t, ultimo_texto: t, ultimo_de: 'guest' }); const a = fila(h); g.inboxUpsert_('wa:1', { propiedad: 'P' }); const b = fila(h);
  return h.F.length === 2 && [a, b].every(x => x.ultimo_texto === t && x.huesped === t) && b.propiedad === 'P'; });
caso('una consulta sin reserva', t => { const g = caja(['guardarMsgInq_'], { adjuntos_: () => [] }, ['MSG_INQ_CAB_']), h = hoja(vm.runInContext('MSG_INQ_CAB_', g)); g.hojaCrear_ = () => h;
  g.guardarMsgInq_('inq:1', { body: t, sender_type: 'guest', id: 'm1' }); return fila(h).texto === t; });
caso('el registro de Alma', t => { const h = hoja(['fecha', 'codigo', 'pregunta', 'respuesta', 'huesped', 'respondido_por', 'reservation_id']), g = caja(['log_'], { hoja_: () => h, quienRespondio_: () => 'Alma', promesaRegistrar_() {}, promesaEspera_() {} });
  g.log_({ texto: t, huesped: t, codigo: 'C1' }, t, 'X'); const f = fila(h); return f.pregunta === t && f.respuesta === t && f.huesped === t; });
caso('una factura', t => { const h = hoja(['fecha', 'codigo', 'huesped', 'propiedad', 'checkout', 'nit', 'razon_social', 'correo', 'comentario', 'estado', 'origen']), g = caja(['registrarFactura_'], { ssWebapp_: () => ({ getSheets: () => [h] }), log_() {} });
  const c = { codigo: 'C1', huesped: t, factura: { nit: '1234567-8', razon_social: t, correo: 'a@ejemplo.test', comentario: t } }; g.registrarFactura_(c); const f = fila(h);
  c.factura.comentario = 'en dos'; g.registrarFactura_(c); return h.F.length === 2 && f.huesped === t.toString() && f.razon_social === t.trim() && f.comentario === t.trim() && fila(h).comentario === t.trim() + ' · en dos'; });
caso('un early check-in', t => { const h = hoja(['id', 'creado', 'reserva', 'codigo', 'huesped', 'propiedad', 'checkin', 'idioma', 'canal', 'wa', 'estado', 'r', 'd']), g = caja([['early.js', 'earlyRegistrar_']], { hojaEarly_: () => h, fecha_: x => x });
  g.earlyRegistrar_({ seguimiento: 'early check-in', resId: 'r1', checkin: '2026-12-28', huesped: t }); return fila(h).huesped === t; });
caso('una ficha de contacto, nueva y al corregirla', t => { const g = caja([['contactos.js', 'contactoGuardar_']], { normTel_: x => x, contactosCabAsegurar_() {} }, ['CONTACTOS_CAB_']), h = hoja(vm.runInContext('CONTACTOS_CAB_', g)); g.hojaContactos_ = () => h;
  g.contactoFicha_ = () => null; g.contactoGuardar_('50255550000', { resumen: t }); const a = fila(h).resumen; g.contactoFicha_ = () => Object.assign(fila(h), { fila: 2 }); g.contactoGuardar_('50255550000', { nombre: t });
  return h.F.length === 2 && a === t && fila(h).resumen === t && fila(h).nombre === t; });
caso('el puente de correos', t => { const g = caja([['correo.js', 'correoPuente_']], { correoCuenta_: () => ({ cuenta: 'c', llave: 'x' }), correoClasificar_: (c, l) => l.map(m => ({ id: 'c|' + m.id, cuenta: 'c', asunto: m.asunto, de_nombre: m.asunto })) }, ['CORREOS_CAB_']), h = hoja(vm.runInContext('CORREOS_CAB_', g)); g.hojaCorreos_ = () => h;
  try { g.correoPuente_({ cuenta: 'c', llave: 'x', correos: [{ id: '1', asunto: t }] }); } catch (e) {} return h.F.length === 2 && fila(h).asunto === t; });
caso('un mensaje de Instagram, con su nombre', t => { const h = hoja(['ts', 'canal', 'persona', 'nombre', 'dir', 'texto', 'mid', 'conv', 'autor', 'media']), q = hoja(Array(11).fill('c')), g = caja([['redesmeta.js', 'redesEntrante_']], { redesTexto_: m => m.text, redesMedia_: () => [], redesPerfil_: () => ({ nombre: t }),
    hojaRedes_: () => h, hoja_: () => q, inboxUpsert_() {}, redesNombreCanal_: x => x, pushNuevo_() {}, redesActivo_: () => true });
  try { g.redesEntrante_('instagram', { sender: { id: '9' }, message: { mid: 'm1', text: t } }, 'yo'); } catch (e) {} return fila(h).texto === t && fila(h).nombre === t && q.F[1][5] === t && q.F[1][4] === t; });
caso('la línea técnica del anillo', t => { const h = hoja(['ts', 'sesion', 'equipo', 'eventos']), g = caja([['anillo.js', 'anilloGuardar_']], { hojaCrear_: () => h, anilloSoloPrincipal_: () => null }, ['ANILLO_CAB_']); g.anilloGuardar_({}, { sesion: 's', equipo: t, eventos: [{ a: 1 }] }); return fila(h).equipo === t; });
[['agente.js', 'encargoEntrante_'], ['contacto.js', 'personalEntrante_'], ['recepcion.js', 'recepcionEntrante_']].forEach(([f, n]) => caso('un WhatsApp con su nombre (' + n + ')', t => {
  const h = hoja(['ts', 'wa', 'nombre', 'dir', 'texto', 'id', 'conv', 'tipo', 'autor', 'media']), g = caja([[f, n]], { hojaWA_: () => h, adminPorEmail_: () => ({}) });
  try { g[n]('50255550000', t, t, 'ts', [], 'm1', {}); } catch (e) {} return fila(h).texto === t && fila(h).nombre === t; }));
caso('la cola: una nota y un cambio', t => { const h = hoja(['a', 'nota']), g = caja(['set_'], { C: { nota: 1 } }); h.F.push(['x', '']); g.set_(h, { fila: 2, v: [] }, { nota: t }); return fila(h).nota === t; });
/* ── De ida y vuelta: guardar, mover o corregir la fila, y leer ── */
caso('archivar: guardar, archivar y leer, en lo que se mueve y en lo que se queda', t => {
  const hojas = { LOG: hoja(['fecha', 'pregunta', 'reservation_id']) }, otra = {}, libro = h => ({ getSheetByName: n => h[n] || null, insertSheet: n => { h[n] = hoja([]); h[n].F.length = 0; return h[n]; } });
  const g = caja([['archivo.js', 'archivoFecha_'], ['archivo.js', 'archivar_']], { ARCH_REGLAS_: [{ tab: 'LOG', col: 'fecha', dias: 30 }], FINALES: [], ssAlma_: () => libro(hojas), archivoSS_: () => libro(otra), SpreadsheetApp: { flush() {} } });
  const S = g.celdaSegura_ || (x => x), L = hojas.LOG; ['2020-01-01', '2020-01-02', '2999-01-01', '2999-01-02'].forEach(d => L.appendRow(S([d, t, 'r1'])));
  const r = g.archivar_(false), A = otra.LOG; return r.tablas.LOG.mover === 2 && [L, A].every(h => h.F.length === 3 && fila(h, 1).pregunta === t && fila(h, 2).pregunta === t); });
caso('la llamada: lo que dijo cada quien', t => { const v = fun('vozPostCall_', leer('voz.js')), dobles = Object.fromEntries([...v.matchAll(/\b(\w+_)\(/g)].map(m => [m[1], () => null])), h = hoja(['ts', 'wa', 'nombre', 'dir', 'texto', 'id', 'conv', 'tipo', 'autor', 'media']);
  ['vozPostCall_', 's_', 'celdaSegura_'].forEach(n => delete dobles[n]);
  const g = caja([['voz.js', 'vozPostCall_']], Object.assign(dobles, { hojaWA_: () => h, normTel_: x => x, vozMarcar_: () => true, vozQuien_: () => ({ tipo: 'externo' }), vozSinNotas_: x => x, vozLineaAlColgar_: () => false }));
  try { g.vozPostCall_({ data: { conversation_id: 'c1', metadata: { start_time_unix_secs: 1, call_duration_secs: 60, phone_call: { external_number: '50255550000' } }, transcript: [{ role: 'user', message: t }, { role: 'agent', message: 'Hola' }] } }); } catch (e) { if (h.F.length < 4) throw e; }
  return h.F.length === 4 && fila(h, 2).texto === t.trim() && fila(h, 3).texto === 'Hola'; });
caso('un viaje: al guardarlo y al quitar lo de otra cuenta', t => { const g = caja([['viajes.js', 'viajeGuardar_'], ['viajes.js', 'viajesReparar_']], { VIAJES_HOJA_: 'V', VIAJES_VISTOS_HOJA_: 'W', VIAJES_REPARA_: 'r_', VIAJES_CAB_: 'id,email,confirmacion,aerolinea,pasajero,tramos,fuentes,checkin_url,pases,actualizado'.split(','), VIAJES_VISTOS_CAB_: 'id,cuenta,viaje,ts,asunto'.split(',') });
  const H = { V: hoja(g.VIAJES_CAB_), W: hoja(g.VIAJES_VISTOS_CAB_) }; g.hojaCrear_ = n => H[n];
  const x = { id: 'v1', email: 'a@ejemplo.test', confirmacion: 'ABC', aerolinea: 'X', pasajero: t, tramos: [] }; g.viajeGuardar_(x); g.viajeGuardar_(x); g.viajeGuardar_(Object.assign({}, x, { id: 'v0', email: 'b@ejemplo.test' }));
  H.V.F.reverse(); H.V.F.unshift(H.V.F.pop()); g.viajesReparar_('b@ejemplo.test'); return H.V.F.length === 2 && fila(H.V).pasajero === t; });
caso('un proyecto y sus mensajes', t => { const p = hoja('proyecto,creado,por,objetivo,resumen,estado,actualizado'.split(',')), m = hoja('ts,proyecto,persona,wa,quien,texto'.split(',')), g = caja([['proyectos.js', 'proyAsegurar_'], ['proyectos.js', 'proyNotar_']], { hojaProy_: () => p, hojaProyMsg_: () => m, proyBuscar_: () => null });
  g.proyAsegurar_(null, t, 'o'); g.proyNotar_('P', t, '', 'alma', t); return fila(p).proyecto === t.trim() && fila(m).texto === t && fila(m).persona === t; });
caso('las filas que se leen y se vuelven a escribir (llamadas de prueba, chat de desarrollo)', t => { const h = hoja(['ts', 'wa', 'nombre', 'dir', 'texto', 'id', 'conv']), b = hoja(['conv_id']), g = caja([['voz.js', 'vozUnirPruebas_']], { adminsOp_: () => [{ principal: true, tels: ['1'] }], normTel_: x => x, hojaWA_: () => h, hojaInbox_: () => b });
  h.appendRow(g.celdaSegura_(['x', '2', t, 'in', t, 'i', 'llamada:1'])); g.vozUnirPruebas_(); return fila(h).conv === 'wa:1' && fila(h).texto === t && fila(h).nombre === t; });
/* ── Filas que se leen y se vuelven a guardar: un texto de solo cifras sigue siendo ese texto ── */
const CIFRAS = ['0423', '1234567890123456789', '5.', '12 34', '0.50', '  7'];
{ const S = caja([]).celdaSegura_, d = new Date(0); ok(CIFRAS.every(t => celda(S(t, true)) === t && celda(S([[t]], true)[0][0]) === t) && [5, 0.5, d, true, '', 'Hola', '2026-12-27'].every(v => S(v, true) === v), 'una fila leída: «0423» sigue «0423», un número largo no pierde cifras y un número sigue siendo número');
  ok(T.concat(CIFRAS).every(t => celda(S(t, true)) === t) && ["'0423", "'=x"].every(t => S(t, true) === t), 'una fila leída: lo ya protegido no se protege dos veces'); }
{ const h = hoja(['ts', 'wa', 'nombre', 'dir', 'texto', 'id', 'conv']), b = hoja(['conv_id']), g = caja([['voz.js', 'vozUnirPruebas_']], { adminsOp_: () => [{ principal: true, tels: ['1'] }], normTel_: x => x, hojaWA_: () => h, hojaInbox_: () => b });
  CIFRAS.forEach(t => h.appendRow(["x", 2, "'" + t, 'in', "'" + t, 'i', 'llamada:1'])); g.vozUnirPruebas_(); ok(CIFRAS.every((t, i) => fila(h, i + 1).texto === t && fila(h, i + 1).nombre === t && fila(h, i + 1).conv === 'wa:1'), 'el chat de desarrollo con textos de solo cifras se une sin cambiarlos'); }
{ const hojas = { LOG: hoja(['fecha', 'pregunta', 'reservation_id']) }, otra = {}, libro = h => ({ getSheetByName: n => h[n] || null, insertSheet: n => { h[n] = hoja([]); h[n].F.length = 0; return h[n]; } });
  const g = caja([['archivo.js', 'archivoFecha_'], ['archivo.js', 'archivar_']], { ARCH_REGLAS_: [{ tab: 'LOG', col: 'fecha', dias: 30 }], FINALES: [], ssAlma_: () => libro(hojas), archivoSS_: () => libro(otra), SpreadsheetApp: { flush() {} } });
  ['2020-01-01', '2999-01-01'].forEach(d => CIFRAS.forEach(t => hojas.LOG.appendRow([d, "'" + t, "'" + t]))); g.archivar_(false);
  ok([hojas.LOG, otra.LOG].every(h => h.F.length === CIFRAS.length + 1 && CIFRAS.every((t, i) => fila(h, i + 1).pregunta === t && fila(h, i + 1).reservation_id === t)), 'archivar no cambia los textos de solo cifras'); }
/* ── Lo que Alma aprende de la respuesta del equipo ── */
caso('lo que respondió el equipo, al aprender', t => { const h = hoja(['fecha', 'reservation_id', 'estado', 'nota', 'pregunta', 'borrador_ia', 'respuesta_humana', 'resumen']); h.F.push(['2020-01-01', 'r1', 'observando', '', '', '', '', '']);
  const src = /const fila = i \+ 2, setv = [^\n]*/.exec(COD)[0], g = caja([], { sh: h, i: 0, col: k => h.F[0].indexOf(k) }); vm.runInContext(src.replace(/const /, 'var '), g);
  ['pregunta', 'respuesta_humana', 'nota', 'resumen'].forEach(k => g.setv(k, t)); return ['pregunta', 'respuesta_humana', 'nota', 'resumen'].every(k => fila(h)[k] === t); });
/* ── Una página guardada en trozos sale igual al leerla ── */
{ const c = leer('creator.js'), num = n => Number(new RegExp('var ' + n + ' = (\\d+)').exec(c)[1]), N = num('CREATOR_TROZO_'), cortes = ["'uno'", '=dos', '+3', '12345', '  -4', '\n@5', '0423'];
  const g = caja([['creator.js', 'creatorTrozos_'], ['creator.js', 'creatorUnir_']], { CREATOR_TROZO_: N }), arma = (x, n) => 'a'.repeat(n) + x + 'b'.repeat(n - x.length) + x;
  ok(/appendRow\(celdaSegura_\(\[c\.id[^\n]*creatorTrozos_\(ap\.html\)\.map\(celdaTrozo_\)/.test(c) && cortes.every(x => { const html = arma(x, N), h = hoja(['a', 'b', 'c', 'd']); h.appendRow(g.celdaSegura_(g.creatorTrozos_(html).map(g.celdaTrozo_))); return g.creatorUnir_(h.F[1], 0) === html; }), 'un borrador de pantalla en trozos sale igual al leerlo');
  const P = 45000, h = hoja('id,creado,vence,email,canal,tema,datos,estado,token,usado,error,modelo,ms,html1,html2'.split(',')); let html = ''; const r = caja([['reportes.js', 'repPaginaGuardar_'], ['paginaexplicativa.js', 'pagHtml_']], { pagHtmlSeguro_: x => ({ html: x }), pagHoja_: () => h, pagHuella_: x => x, PAG_TROZO_: P, REP_NUNCA_: '2999-01-01' }); r.Utilities.getUuid = () => 'u-1';
  ok(cortes.every(x => { html = arma(x, P).slice(0, 2 * P); r.repPaginaGuardar_({ email: 'a@ejemplo.test' }, x, html, ''); return r.pagHtml_(fila(h)) === html; }), 'un reporte guardado en dos trozos sale igual al leerlo');
  const q = caja([['paginaexplicativa.js', 'pagPoner_'], ['paginaexplicativa.js', 'pagHtml_'], ['vozhibrida.js', 'vozReportePagina_']], { pagHoja_: () => h, PAG_CAB_: h.F[0], PAG_TROZO_: P, PAG_DIAS_: 7, PAG_RUTA_: '/x', vozComparar_: () => ({}), vhReporteHtml_: () => html, pagHtmlSeguro_: x => ({ html: x }), pagHuella_: x => x }); q.Utilities.getUuid = () => 'u-1';
  ok(cortes.every(x => { html = arma(x, P).slice(0, 2 * P); const f = { fila: 2 }; q.pagPoner_(f, { estado: 'lista', html1: html.slice(0, P), html2: html.slice(P) }); return q.pagHtml_(fila(h, 1)) === html && q.pagHtml_(f) === html; }), 'una página explicativa en dos trozos sale igual al leerla');
  ok(cortes.every(x => { html = arma(x, P).slice(0, 2 * P); q.vozReportePagina_({ email: 'a@ejemplo.test' }); return q.pagHtml_(fila(h)) === html; }), 'el reporte de la voz híbrida en dos trozos sale igual al leerlo'); }
if (fallos) { console.log('::error::Textos en la hoja: ' + fallos + ' fallo(s). Mira celdaSegura_ en apps-script/Código.js.'); process.exit(1); }
console.log('Textos en la hoja: bien.');
