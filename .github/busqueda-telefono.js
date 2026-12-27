/* Prueba del buscador de la Bandeja por teléfono y de la conversación que abre Alma, con dobles (sin Google ni Meta).
   Repite el 27-nov-2026: Juan buscó un número español con «+» y espacios en la Bandeja del Hub y solo salió otra
   conversación; la de WhatsApp de Alma con ese número (plantilla de primer contacto, la persona respondió, salió un
   audio) no aparecía. Los números y nombres de aquí son de ejemplo. Revisa que:
   1. js/sa-busca.js encuentra la conversación por su número en cualquier formato (+, espacios, guiones, 00, sin prefijo
      de país, solo el final) y no por cifras sueltas de otra conversación («600», una fecha, un monto);
   2. lo de siempre sigue: nombre, propiedad o código, sin importar mayúsculas ni tildes;
   3. el Hub (index.html) y la Bandeja unificada (alma/bandeja.html) usan esa misma regla y le pasan el teléfono; y en el
      Hub la conversación que estaba arriba antes de buscar no se queda pegada en los resultados (la clave del filtro
      lleva la búsqueda: así salía solo Recepción);
   4. lo que Alma envía por contactoRegistrar_ deja la conversación en ALMA_INBOX con nombre, canal y etiqueta, sin
      pisar el nombre de WhatsApp que ya tiene la fila; lo personal de un administrador y un administrador no entran;
      con reserva unida solo se completa la fila de la reserva (no se abre otra);
   5. inboxContactosDe_ (robot inbox_contactos) encuentra las conversaciones que abrió Alma y faltan en la bandeja;
   6. (27-nov, segunda vuelta: Juan buscó el nombre exacto con su emoji y salió «0 conversaciones») el nombre se
      encuentra con o sin emoji, con o sin el selector U+FE0F, y sin importar signos; «Ver todo» pinta la conversación
      de la bandeja aunque tenga filas de cola ya terminadas o log viejo (antes eso la escondía); y el Hub abierto en la
      app se entera de una versión nueva sin que nadie suba BUILD (huella ETag), con BUILD y version.json iguales;
   7. (tercera vuelta) la hora del log que llega de la hoja («2026-11-27 5:37», «2026-11-27 5:37:00», «27/11/2026 5:37:00»)
      se entiende igual en Safari (iPhone y app) que en Chrome: antes Safari la dejaba en 0 y la conversación salía de
      «Ver todo» y de la búsqueda. Una sola función (SABusca.tsHoja, js/sa-busca.js) para todas las horas de la hoja; 7b:
      ninguna página del repo vuelve a parsearlas a mano, y la Bandeja y Conversaciones leen toda hora con ella.
   node .github/busqueda-telefono.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const RAIZ = path.join(__dirname, '..');
const DIR = process.argv[2] ? path.resolve(process.argv[2]) : path.join(RAIZ, 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const COD = leer('Código.js');
const sacar = (nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(COD); if (!m) throw new Error('no encontré ' + nombre + ' en Código.js'); return m[0]; };
const linea = (re) => { const m = re.exec(COD); if (!m) throw new Error('no encontré ' + re + ' en Código.js'); return m[0].replace(/^const /, 'var '); };

/* ── 1 y 2 · la regla de búsqueda ── */
const B = require(path.join(RAIZ, 'js', 'sa-busca.js'));
const LUCIA = { textos: ['Lucía', 'WhatsApp · Posible reserva', 'Okey'], tels: ['34600000123'] };
const RECEP = { textos: ['Recepción Brunelo', 'Recepción · Brunelo', 'Registro de ingreso 600 · 000 · apto 123 · 2026-11-27'], tels: ['50222220101'] };
const busca = (q, c) => B.coincide(q, c.textos, c.tels);
['+34 600 000 123', '+34600000123', '34600000123', '600000123', '600 00 01 23', '(+34) 600-000-123', '0034 600 000 123', '000123', '0123'].forEach((q) =>
  ok(busca(q, LUCIA), '1 · «' + q + '» encuentra wa:34600000123'));
['+34 600 000 123', '600000123', '0123'].forEach((q) => ok(!busca(q, RECEP), '1 · «' + q + '» no encuentra Recepción por cifras sueltas (600, 000, 123, una fecha)'));
ok(B.coincide('+34 600 000 123', ['Nota', 'Su número es +34 600-000-123, escríbele'], []), '1 · encuentra una conversación que menciona el número escrito entero, con otro formato');
ok(!B.coincide('5555 1234', ['Pago de Q5,555 el 12/34'], []), '1 · un monto o una fecha no cuentan como teléfono');
ok(B.coincide('5555 1234', ['Proveedor'], ['50255551234']), '1 · un número de Guatemala sin +502 encuentra la conversación');
ok(B.coincide('brunelo', RECEP.textos, []) && B.coincide('BRUNELO 1808', ['Brunelo 1808'], []), '2 · nombre o propiedad, sin importar mayúsculas');
ok(B.coincide('recepcion', RECEP.textos, []) && B.coincide('huesped', ['Huésped'], []), '2 · sin importar tildes');
ok(B.coincide('1808', ['Z10 - Brunelo - 1808'], []) && B.coincide('HMWM942RSN', ['hmwm942rsn'], []), '2 · número de apartamento o código de reserva, como antes');
ok(B.coincide('', [], []) && B.coincide('   ', ['x'], []), '2 · sin búsqueda entra todo');
ok(!B.coincide('maria 1104', ['Maria', 'Rue 301'], []) && B.coincide('maria 1104', ['Maria', 'Ignacio 1104'], []), '2 · varias palabras: entran todas');

/* ── 3 · las dos pantallas usan la misma regla ── */
const HUB = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'), BAN = fs.readFileSync(path.join(RAIZ, 'alma', 'bandeja.html'), 'utf8');
ok(/<script src="js\/sa-busca\.js\?v=[^"]+"><\/script>/.test(HUB) && /<script src="\.\.\/js\/sa-busca\.js\?v=[^"]+"><\/script>/.test(BAN), '3 · index.html y alma/bandeja.html cargan js/sa-busca.js');
const coincideHub = (/var coincide = function \(c\) \{[\s\S]*?\n    \};/.exec(HUB) || [''])[0];
ok(/SABusca\.coincide\(/.test(coincideHub) && /wa:/.test(coincideHub) && /ib\.wa/.test(coincideHub) && !/indexOf\(busca\)/.test(coincideHub), '3 · el Hub busca con SABusca.coincide y le pasa el teléfono de la conversación (wa: o la fila de la bandeja)');
ok(/SABusca\.coincide\(filtro\.q,[\s\S]{0,400}c\.wa/.test(BAN) && !/\.toLowerCase\(\)\.indexOf\(q\) < 0/.test(BAN), '3 · la Bandeja unificada busca con SABusca.coincide y el teléfono de cada conversación');

ok(/var filtroK = [^\n]*st\.convBusca/.test(HUB) && /this\._convFiltroK !== filtroK/.test(HUB) && /this\._convFiltroK = filtroK;/.test(HUB) && !/_convFiltroK (!==|=) verN \+ "\|" \+ ordenEf[ ;&]/.test(HUB),
  '3 · al buscar, la conversación que estaba arriba no se queda pegada en los resultados (la clave del filtro del Hub lleva la búsqueda)');

/* ── 4 · la conversación que abre Alma queda en la bandeja ── */
function hoja(cab) {
  const rows = [];
  return {
    cab, rows, appendRow: (r) => rows.push(r.slice()), getLastRow: () => rows.length + 1, getLastColumn: () => cab.length,
    getRange: (r, c, nr, nc) => {
      nr = nr || 1; nc = nc || 1;
      const rg = {
        getValues: () => Array.from({ length: nr }, (_, a) => Array.from({ length: nc }, (_, b) => { const v = (rows[r + a - 2] || [])[c + b - 1]; return v === undefined ? '' : v; })),
        setValues: (vals) => vals.forEach((f, a) => f.forEach((v, b) => { const x = rows[r + a - 2]; while (x.length < c + b) x.push(''); x[c + b - 1] = v; })),
        createTextFinder: (t) => { const tf = { matchEntireCell: () => tf, findNext: () => { for (let a = 0; a < nr; a++) if (String((rows[r + a - 2] || [])[c - 1]) === String(t)) return { getRow: () => r + a }; return null; } }; return tf; }
      };
      return rg;
    }
  };
}
function caja(opc) {
  opc = opc || {};
  const ctx = {
    console: { log() {}, warn() {}, error: (m) => { ctx._err = String(m); } }, JSON, Math, String, Number, Object, Array, RegExp, Date, isNaN, Boolean,
    CFG: { WHATSAPP_JUAN: '50211112222', TZ: 'America/Guatemala' },
    candadoTomar_: () => () => {}, vozLecturaOlvidarBandeja_() {}, autoResuelve_: () => false,
    personalDe_: (wa) => (opc.personal && opc.personal.indexOf(wa) >= 0 ? { nombre: 'Lucky' } : null),
    adminPorTel_: (wa) => (opc.admin && opc.admin.indexOf(wa) >= 0 ? { nombre: 'Gabriel' } : null),
    waReserva_: (wa) => (opc.reservas || {})[wa] || null
  };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx);
  vm.runInContext([linea(/const INBOX_CAB_ = \[[^\]]*\];/), linea(/const WA_CAB_ = \[[^\]]*\];/), linea(/const fin8_ = [^\n]*/), sacar('normTel_'), sacar('inboxDia_'), sacar('inboxUpsert_')].join('\n'), ctx, { filename: 'Código.js (extractos)' });
  const inbox = hoja(ctx.INBOX_CAB_.slice()), wa = hoja(ctx.WA_CAB_.slice());
  (opc.inbox || []).forEach((o) => inbox.rows.push(ctx.INBOX_CAB_.map((k) => (o[k] === undefined ? '' : o[k]))));
  Object.assign(ctx, { hojaInbox_: () => inbox, hojaWA_: () => wa });
  const C = leer('contacto.js'), sac = (n) => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(C); if (!m) throw new Error('no encontré ' + n + ' en contacto.js'); return m[0]; };
  const vars = C.match(/\nvar (CONTACTO_BANDEJA_ETIQUETA_|INBOX_CONTACTOS_AUTORES_FUERA_) = [^\n]*/g).join('\n');
  vm.runInContext([vars, sac('contactoRegistrar_'), sac('contactoBandeja_'), sac('contactoBandejaFuera_'), sac('inboxContactosDe_')].join('\n'), ctx, { filename: 'contacto.js (extractos)' });
  return { X: ctx, inbox, wa };
}
const fila = (sh, id) => { const r = sh.rows.find((x) => String(x[0]) === id); if (!r) return null; const o = {}; sh.cab.forEach((k, j) => o[k] = r[j]); return o; };
const T1 = '2026-11-27T11:34:00.000Z', T2 = '2026-11-27T11:35:00.000Z', T3 = '2026-11-27T11:50:00.000Z';
{ const { X, inbox, wa } = caja();
  X.contactoRegistrar_('34600000123', 'Lucía', '[plantilla de primer contacto] · pendiente: Hola, Lucía, soy Alma…', T1, 'wamid.1');
  const f = fila(inbox, 'wa:34600000123');
  ok(wa.rows.length === 1 && wa.rows[0][6] === 'wa:34600000123', '4 · sigue quedando en ALMA_WHATSAPP');
  ok(!!f && f.huesped === 'Lucía' && f.canal === 'whatsapp' && f.wa === '34600000123' && f.propiedad === X.CONTACTO_BANDEJA_ETIQUETA_, '4 · la plantilla de primer contacto abre la conversación en ALMA_INBOX con nombre, canal y etiqueta: ' + JSON.stringify(f && { huesped: f.huesped, canal: f.canal, propiedad: f.propiedad }));
  ok(f && f.ultimo_de === 'host' && f.ultimo_ts === T1 && f.ultimo_host_ts === T1, '4 · con el último mensaje de Alma y su hora');
  /* la persona responde: el webhook de WhatsApp pone su nombre de WhatsApp y el tipo */
  X.inboxUpsert_('wa:34600000123', { huesped: 'Lucía M', propiedad: 'WhatsApp · Posible reserva', tipo: 'reserva', canal: 'whatsapp', wa: '34600000123', ultimo_texto: 'Hola, si dime :)', ultimo_de: 'guest', ultimo_ts: T2, ultimo_guest_ts: T2 });
  X.contactoRegistrar_('34600000123', 'Lucía', 'Hola, Lucía, soy Alma…', T2);
  const g = fila(inbox, 'wa:34600000123');
  ok(inbox.rows.length === 1 && g.huesped === 'Lucía M' && g.propiedad === 'WhatsApp · Posible reserva', '4 · otro envío de Alma no pisa el nombre ni la etiqueta que ya tiene la fila: ' + JSON.stringify({ huesped: g.huesped, propiedad: g.propiedad }));
  ok(g.ultimo_de === 'host' && g.ultimo_guest_ts === T2, '4 · actualiza el último mensaje y conserva la hora del huésped');
}
{ const { X, inbox } = caja({ inbox: [{ conv_id: 'wa:34600000123', wa: '34600000123', ultimo_texto: '🎧 audio', ultimo_de: 'host', ultimo_ts: T3 }] });
  X.contactoRegistrar_('34600000123', '', 'Hola', T1);
  const f = fila(inbox, 'wa:34600000123');
  ok(f.huesped === '+34600000123' && f.canal === 'whatsapp' && f.ultimo_ts === T3, '4 · una fila a medias (la abrió un audio, sin nombre) se completa sin retroceder el último mensaje');
}
{ const { X, inbox } = caja({ personal: ['50233334444'], admin: ['50255556666'] });
  X.contactoRegistrar_('50233334444', 'Lucky', 'Hola Lucky', T1); X.contactoRegistrar_('50255556666', 'Gabriel', 'Hola', T1); X.contactoRegistrar_('50211112222', 'Juan', 'Hola', T1);
  ok(inbox.rows.length === 0, '4 · lo personal de un administrador, un administrador y Juan no entran a la lista del equipo');
}
{ const { X, inbox } = caja({ reservas: { '50277778888': { resId: 'res-1' } }, inbox: [{ conv_id: 'res-1', huesped: 'Oscar', codigo: 'HM1' }] });
  X.contactoRegistrar_('50277778888', 'Oscar', 'Hola Oscar', T1); X.contactoRegistrar_('50299990000', '', 'Hola', T1);
  const r = fila(inbox, 'res-1');
  ok(!fila(inbox, 'wa:50277778888') && r.ultimo_de === 'host' && r.huesped === 'Oscar', '4 · con reserva unida va a la fila de la reserva (no abre otra)');
  ok(!!fila(inbox, 'wa:50299990000'), '4 · sin nombre también entra (con su número)');
}
{ const { X } = caja();
  let err = false; X.inboxUpsert_ = () => { throw new Error('candado'); };
  try { X.contactoRegistrar_('34600000123', 'Lucía', 'Hola', T1); } catch (e) { err = true; }
  ok(!err, '4 · si la bandeja falla, el envío no se cae (solo queda anotado)');
}

/* ── 5 · las que faltan (robot inbox_contactos) ── */
{ const { X } = caja({ admin: ['50255556666'] });
  const r = (ts, wa, nombre, dir, texto, conv, autor) => [ts, wa, nombre, dir, texto, '', conv, 'text', autor, '', ''];
  const filas = [
    r(T1, '34600000123', 'Lucía', 'out', '[plantilla de primer contacto] · pendiente: Hola', 'wa:34600000123', 'alma'),
    r(T2, '34600000123', 'Lucía M', 'in', 'Hola, si dime :)', 'wa:34600000123', ''),
    r(T3, '34600000123', 'Juan', 'out', '🎧 audio.mp3', 'wa:34600000123', 'Juan'),
    r(T1, '50233334444', 'Lucky', 'out', '[plantilla personal]', 'wa:50233334444', 'personal'),
    r(T1, '50211110000', 'Pedro', 'in', 'Hola, ¿precio?', 'wa:50211110000', ''),
    r(T1, '50255556666', 'Gabriel', 'out', 'Archivo', 'wa:50255556666', 'alma'),
    r(T1, '50288880000', 'Ana', 'out', 'Hola', 'wa:50288880000', 'alma'),
    r('2026-11-01T10:00:00.000Z', '50299991111', 'Vieja', 'out', 'Hola', 'wa:50299991111', 'alma')
  ];
  const L = X.inboxContactosDe_(filas, { lim: Date.parse('2026-11-20T00:00:00Z'), hay: { 'wa:50288880000': 1 }, fuera: X.contactoBandejaFuera_ });
  const lu = L.find((c) => c.conv_id === 'wa:34600000123');
  ok(L.length === 1 && !!lu, '5 · encuentra solo la conversación que abrió Alma y falta (no la personal, ni la que empezó el otro, ni la de un administrador, ni la que ya está, ni la vieja): ' + JSON.stringify(L.map((c) => c.conv_id)));
  ok(lu && lu.nombre === "Lucía M" && lu.ultimo_ts === T3 && lu.ultimo_de === "host" && lu.ultimo_guest_ts === T2 && lu.n === 3, '5 · con el nombre de WhatsApp de la persona, su último mensaje (el audio) y la hora de su respuesta');
  ok(X.inboxContactosDe_(filas, { lim: 0, k8: '00000123', hay: {}, fuera: X.contactoBandejaFuera_ }).length === 1, '5 · por número: solo esa');
}
/* ── 6 · nombre con emoji, la conversación en «Ver todo» y la versión nueva ── */
ok(B.coincide('Lucía🤍', ['Lucía🤍'], []) && B.coincide('Lucía\u{1F90D}\uFE0F', ['Lucía🤍'], []) && B.coincide('Lucía🤍', ['Lucía\u{1F90D}\uFE0F'], []), '6 · el nombre con emoji se encuentra con o sin el selector U+FE0F');
ok(B.coincide('Lucía🤍', ['Lucía'], []) && B.coincide('lucia', ['Lucía 🤍✨'], []) && B.coincide('LUCÍA!', ['Lucía🤍'], []), '6 · sin importar emojis, signos, mayúsculas ni tildes');
ok(B.coincide('🤍', ['Lucía🤍'], []) && !B.coincide('🤍', ['Pedro'], []), '6 · una búsqueda que es solo un emoji se compara tal cual (no trae todo)');
ok(!B.coincide('Lucía🤍', ['Pedro Gómez', 'WhatsApp · Posible reserva'], []), '6 · y no trae a otro');
ok(B.coincide('+34 600 000 123', ['Lucía🤍'], ['34600000123']) && B.coincide('brunelo - 1808', ['Z10 - Brunelo - 1808'], []), '6 · teléfono y propiedad con guiones siguen igual');
const conItemHub = (/var conItem = \{\};[\s\S]{0,400}?\n    \(a\.log[^\n]*/.exec(HUB) || [''])[0];
ok(/COLA_FIN\.indexOf\(String\(r\.estado/.test(conItemHub) && /tsFecha\(l\.fecha\) >= limiteIb/.test(conItemHub), '6 · «Ver todo»: la fila de la bandeja solo se omite si la conversación ya sale por la cola viva o por el log de estos días');
ok(/var COLA_FIN = \["silencio", "respondido", "borrador", "sombra", "omitido", "escalado", "error", "agrupado"\]/.test(HUB) && /var FINALES = \["silencio", "respondido", "borrador", "sombra", "omitido", "escalado", "error", "agrupado"\]/.test(HUB), '6 · los estados terminados de la cola son los mismos que no se pintan (FINALES)');
const build = (/\n  BUILD = "([^"]+)";/.exec(HUB) || [])[1], ver = JSON.parse(fs.readFileSync(path.join(RAIZ, 'version.json'), 'utf8')).build;
ok(!!build && build === ver, '6 · BUILD de index.html y version.json son iguales (' + build + ' / ' + ver + ')');
ok(/method: "HEAD", cache: "no-store"/.test(HUB) && /self\._huella0/.test(HUB), '6 · el Hub abierto detecta la versión nueva por la huella de la página (sin depender de BUILD)');
const vb = (/sa-busca\.js\?v=([\w-]+)/.exec(HUB) || [])[1], vbB = (/sa-busca\.js\?v=([\w-]+)/.exec(BAN) || [])[1];
ok(!!vb && vb === vbB, '6 · index.html y alma/bandeja.html cargan la misma versión de sa-busca.js (' + vb + ')');

/* ── 7 · la hora de la hoja, como la entiende Safari ── */
{ const BUS = fs.readFileSync(path.join(RAIZ, 'js', 'sa-busca.js'), 'utf8');
  ok(/function tsHoja\(v\)/.test(BUS) && /tsHoja: tsHoja/.test(BUS), '7 · js/sa-busca.js tiene la regla única SABusca.tsHoja');
  ok(/\n  tsHoja\(v\) \{ return window\.SABusca && SABusca\.tsHoja \? SABusca\.tsHoja\(v\) : 0; \}/.test(HUB), '7 · index.html (self.tsHoja) usa esa misma regla, sin copia propia');
  /* Safari: Date.parse no acepta «aaaa-mm-dd h:mm» con espacio ni «dd/mm/aaaa»; solo ISO con T. */
  const parseSafari = (t) => (/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/.test(String(t)) ? Date.parse(t) : NaN);
  const DateSafari = Object.assign(function () {}, { UTC: Date.UTC, parse: parseSafari });
  const caja = { window: {}, module: undefined, Date: DateSafari }; vm.createContext(caja); vm.runInContext(BUS, caja);
  const tsHoja = caja.window.SABusca && caja.window.SABusca.tsHoja || (() => 0);
  const H = Date.UTC(2026, 10, 27, 11, 37);   // 05:37 en Guatemala
  ['2026-11-27 05:37', '2026-11-27 5:37', '2026-11-27 5:37:00', '27/11/2026 5:37:00', '27/11/2026 05:37'].forEach((f) => ok(tsHoja(f) === H, '7 · «' + f + '» (hora de Guatemala) se entiende en Safari: ' + new Date(tsHoja(f) || 0).toISOString()));
  ok(tsHoja('2026-11-27T11:37:00.000Z') === H && tsHoja('') === 0 && tsHoja('basura') === 0, '7 · ISO sigue igual; vacío o basura dan 0');
  ok(!/Date\.parse\(fL/.test(HUB) && /var tsLog = self\.tsHoja\(l\.fecha\);/.test(HUB) && /var tsFecha = function \(f\) \{ return self\.tsHoja\(f\); \};/.test(HUB) && /return self\.tsHoja\(r\.ts\);/.test(HUB), '7 · el log, la regla de «Ver todo» y las resueltas usan tsHoja (no quedan copias del parseo viejo)');
  /* 7b (#1102): ninguna página del repo vuelve a leer a mano una hora de la hoja (los campos del inbox, la fecha del log
     o lo pospuesto): Date.parse(x.ultimo_ts), new Date(ib.ultimo_guest_ts), Date.parse(String(l.fecha)…). Y las
     pantallas de la Bandeja y de Conversaciones no usan Date.parse ni new Date(texto) para nada: todo por SABusca.tsHoja. */
  const CAMPOS = /(Date\.parse|new Date)\(\s*(?:String\()?[^()]*?\b(ultimo_ts|ultimo_guest_ts|ultimo_host_ts|ultimo_auto_ts|no_requiere|revisado_ts|pospuesto_hasta|l\.fecha)\b/;
  const paginas = cp.execSync('git ls-files "*.html" "js/*.js" "alma/*.js"', { cwd: RAIZ, encoding: 'utf8' }).split('\n').filter((f) => f && f !== 'js/sa-busca.js');
  const aMano = [];
  paginas.forEach((f) => fs.readFileSync(path.join(RAIZ, f), 'utf8').split('\n').forEach((l, i) => { if (CAMPOS.test(l)) aMano.push(f + ':' + (i + 1)); }));
  ok(!aMano.length, '7b · ninguna página parsea a mano una hora de la hoja (usa SABusca.tsHoja)' + (aMano.length ? ': ' + aMano.slice(0, 8).join(', ') : ''));
  ['alma/bandeja.html', 'alma/conversaciones.html'].forEach((f) => {
    const t = fs.existsSync(path.join(RAIZ, f)) ? fs.readFileSync(path.join(RAIZ, f), 'utf8') : '';
    const malos = t.split('\n').map((l, i) => [l, i + 1]).filter(([l]) => /Date\.parse\(/.test(l) || /new Date\(\s*(?!\)|Date\.now\(\)|SABusca\.tsHoja\(|ms\b|[\d])[^)]/.test(l)).map(([, n]) => n);
    ok(!!t && !malos.length, '7b · ' + f + ' lee toda hora con SABusca.tsHoja (sin Date.parse ni new Date(texto); new Date(ms) solo con milisegundos)' + (malos.length ? ': líneas ' + malos.slice(0, 8).join(', ') : ''));
  });
}

const RB = COD.match(/case 'inbox_contactos':[^\n]*/);
ok(!!RB && /aplicar: !!body\.aplicar/.test(RB[0]), '5 · el robot inbox_contactos solo escribe con aplicar (sin él, solo cuenta)');
process.exit(fallo);
