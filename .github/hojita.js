/* Lo de hoy en el teléfono y los accesos en el teléfono (apps-script/hojita.js y hojitaaccesos.js; Juan, 22 y 23-dic-2026).
   Carga TODO el Apps Script con dobles, sin red ni Google; todos los datos son inventados. Comprueba:
   1. La puerta: sin sesión, otro rol o apagado = no, sin leer ninguna hoja.
   2. Lo que sale: las 10 partes, solo los campos permitidos, solo lo confirmado de la semana y las salidas de 2 días.
   3. Conversaciones: nada de lo que escribió el huésped (tema de lista cerrada y frase revisada). 3b. El filtro del texto de
      trabajo: códigos, claves, teléfonos, correos, enlaces, tarjetas y montos, sin borrar las frases normales.
   4. Una parte rota no tumba las otras y su error no cuenta nada. 5. Los topes. 6. «Sin cambios» y la caché sin texto.
   7. Los accesos: solo lo permanente, el equipo de limpieza y el wifi; un código de huésped o sin tipo nunca sale.
   8. Los accesos no dejan rastro: ni caché, ni registro, ni error; equipo aprobado, sesión y rol frescos, tope por hora.
   Decisión 173 (docs/decisiones/173-lo-de-hoy-en-el-telefono.md)
     node .github/hojita.js [raíz del repo]
     node .github/hojita.js [raíz] --mutar   quita cada arreglo, uno por uno, y exige que su caso caiga */
const fs = require('fs'), path = require('path'), vm = require('vm'), cripto = require('crypto');
const args = process.argv.slice(2).filter(a => !/^--/.test(a)), RAIZ = args[0] || path.join(__dirname, '..'), DIR = path.join(RAIZ, 'apps-script');
const FUENTES = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).map(f => [f, fs.readFileSync(path.join(DIR, f), 'utf8')]);

const firmados = b => Array.from(Buffer.from(b)).map(x => (x > 127 ? x - 256 : x)), buf = b => Buffer.from(Array.from(b).map(x => x & 255));
const LLAVE = 'ab'.repeat(32), U = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const DIA = 86400000, dia = n => new Date(Date.now() - 6 * 3600e3 + n * DIA).toISOString().slice(0, 10), hace = h => new Date(Date.now() - h * 3600e3).toISOString();
const A = 'Z10 - Torre Ejemplo - 101', B = 'Z10 - Torre Ejemplo - 102', C = 'Antigua - Casa Ejemplo', D = 'Z14 - Edificio Prueba - 7', NADIE = 'Casa Vieja Ejemplo';
/* Los valores secretos inventados: ninguno puede verse donde no toca. */
const S = { wifi: 'ClaveWifiEjemplo77', perm: '7391', equipo: '4826', viejo: '6057', suelto: '9143', huesped: '8264', programado: '3572', huerfano: '2918', permViejo: '5630' };

function mundo(mut) {
  const props = { RED_DISPOSITIVOS_ENCENDIDA: '1', RDIS_LLAVE_d1: LLAVE, RDIS_EQUIPOS: JSON.stringify([{ id: 'd1', nombre: 'iPhone de ejemplo', tipo: 'telefono', etapa: 'propios', estado: 'activo', alta_t: Date.now() }]), HOJITA_SIN_INTERNET: '1', HOJITA_RESUMEN: '1', HOJITA_ACCESOS: '1', HUB_TOKEN: 'llave-de-ejemplo' }, cache = {}, log = [], consola = [], n = { hojas: 0, red: 0, login: 0 };
  const di = t => (...a) => { consola.push(t + ' ' + a.map(String).join(' ')); };
  const c = { console: { log: di('log'), info: di('info'), warn: di('warn'), error: di('error') } };
  vm.createContext(c);
  c.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; }, getProperties: () => Object.assign({}, props) }) };
  const cs = { get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } };
  c.CacheService = { getScriptCache: () => cs, getUserCache: () => cs };
  const lock = { tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => false };
  c.LockService = { getScriptLock: () => lock, getUserLock: () => lock };
  c.UrlFetchApp = { fetch: () => { n.red++; throw new Error('red'); }, fetchAll: () => { n.red++; throw new Error('red'); } };
  c.Utilities = { DigestAlgorithm: { SHA_256: 'sha256', MD5: 'md5' }, Charset: { UTF_8: 'utf8' }, sleep() {},
    computeDigest: (a, s) => Array.from(cripto.createHash(a).update(String(s)).digest()),
    base64EncodeWebSafe: b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
    computeHmacSha256Signature: (v, k) => firmados(cripto.createHmac('sha256', buf(k)).update(buf(v)).digest()), getUuid: () => cripto.randomUUID(),
    newBlob: x => ({ getBytes: () => firmados(Buffer.from(String(x), 'utf8')), getDataAsString: () => buf(x).toString('utf8') }),
    base64Encode: b => buf(b).toString('base64'), base64Decode: s => firmados(Buffer.from(s, 'base64')),
    formatDate: (d, tz, f) => { const x = new Date(d.getTime() - 6 * 3600e3).toISOString(); return f === 'yyyy-MM-dd' ? x.slice(0, 10) : x.slice(0, 19).replace('T', ' '); } };
  FUENTES.forEach(([f, t]) => { if (mut && mut.archivo === f) { if (t.split(mut.quita).length !== 2) throw new Error('la mutación no encuentra su texto en ' + f + ': ' + mut.quita); t = t.replace(mut.quita, () => mut.pon); } vm.runInContext(t, c, { filename: f }); });

  /* Las hojas de mentira */
  const q0 = c.cdQuincena_(dia(0)), q1 = c.cdQuincena_(c.sumarDias_(q0.hasta, 1)), k = x => c.cdNorm_(x);
  const d = {
    PropiedadesInfo: [['property_name', 'info_json'],
      [A, JSON.stringify({ wifiNet: 'Red Ejemplo', wifiPass: S.wifi, wifiNetBk: 'Red Alterna', wifiPassBk: 'AlternaEjemplo1', doorCode: S.suelto, zipCode: '01010', notas: 'nada' })],
      [B, JSON.stringify({ wifiNet: 'Red B' })], [C, '{ roto ' + S.suelto], [D, JSON.stringify({ gate: { pin: S.suelto }, lock: 'Caja ' + S.suelto })], ['__manual__', JSON.stringify({ doorCode: S.suelto })]],
    epi: { __cfg: { [k(A)]: { mode: 'permanent', permCode: S.perm }, [k(C)]: { mode: 'none', permCode: S.permViejo }, [k(B)]: { mode: 'permanent', permCode: '' } },
      '2025-01-06': { [k(B)]: S.viejo }, [q0.key]: { [k(B)]: S.equipo, [k(NADIE)]: S.huerfano }, [q1.key]: { [k(B)]: '1597' } },
    reservas: [['code', 'checkin_date', 'checkout_date', 'guest_first_name', 'guest_last_name', 'guest_phone', 'property_name', 'guest_count', 'status', 'platform', 'payout', 'door_code'],
      ['HMEJEMPLO1', dia(-1), dia(3), 'Ana', 'Apellidoinventado', '+502 5555 0101', A, 2, 'accepted', 'airbnb', 4321.5, S.huesped],
      ['HMEJEMPLO2', dia(2), dia(5), '+50255550102', '', '', B, 3, 'accepted', 'airbnb', 900, ''],
      ['HMEJEMPLO3', dia(1), dia(2), 'Cancelada', '', '', B, 1, 'cancelled', 'airbnb', 0, ''],
      ['HMEJEMPLO4', dia(1), dia(2), 'Solicitud', '', '', B, 1, 'request', 'airbnb', 0, ''],
      ['HMEJEMPLO5', dia(20), dia(22), 'Lejana', '', '', B, 1, 'accepted', 'airbnb', 0, ''],
      ['HMEJEMPLO6', dia(-5), dia(-1), 'Salida', '', '', C, 4, 'accepted', 'booking', 0, ''],
      ['HMEJEMPLO7', dia(-9), dia(-4), 'Vieja', '', '', C, 4, 'accepted', 'booking', 0, '']]
  };
  const hoja = v => ({ getLastRow: () => v.length, getDataRange: () => ({ getValues: () => { n.hojas++; return v; } }), getRange: (f, col, filas, cols) => ({ getValues: () => { n.hojas++; return v.slice(f - 1, f - 1 + filas).map(r => r.slice(col - 1, col - 1 + cols)); } }) });
  c.__CFG = vm.runInContext('CFG', c);
  c.hoja_ = nom => nom === c.__CFG.TAB_LOG ? { appendRow: r => { log.push(r); } } : nom === c.__CFG.TAB_PROPIEDADES ? hoja(d.PropiedadesInfo) : nom === c.__CFG.TAB_RESERVAS ? hoja(d.reservas) : hoja([]);
  /* La bandeja: Ana cambió de fechas (la hoja va atrasada), una reserva nueva que la hoja no trae y una cancelada hace 3 días. */
  const fila = (n, cod, prop, ci, co, o) => Object.assign({ conv_id: U(n), codigo: cod, huesped: 'Nueva Apellidoinventado', propiedad: prop, checkin: ci, checkout: co, canal: 'airbnb', actualizado: hace(1) }, o);
  d.inbox = [fila(1, 'HMEJEMPLO1', A, dia(-1), dia(3))];
  d.vinculos = {}; d.momentos = [];
  c.hubInbox_ = () => { n.bandeja = (n.bandeja || 0) + 1; return d.inbox; };
  c.hojaCrear_ = nom => nom === 'ALMA_MOMENTOS' ? hoja([['persona']].concat(d.momentos)) : hoja([['clave', 'valor', 'x']].concat(Object.keys(d.vinculos).map(x => [x, JSON.stringify(d.vinculos[x]), ''])));
  d.fila = fila;
  c.SpreadsheetApp = { openById: () => ({ getSheetByName: () => hoja([['otra', 'x'], ['codigos', typeof d.epi === 'string' ? d.epi : JSON.stringify(d.epi)]]) }) };
  c.adminsOp_ = () => [{ email: 'principal@ejemplo.test', nombre: 'Principal', tels: ['0'], principal: true }, { email: 'socio@ejemplo.test', nombre: 'Socio', tels: ['1'], principal: false }];
  c.sesionLoginRemota_ = (s, k) => { n.login++; if (d.sesiones[s]) cache[k] = JSON.stringify(d.sesiones[s]); return d.sesiones[s] || null; };
  const PRI = { email: 'principal@ejemplo.test', apps: { hub: 'admin_principal', epi: 'admin_principal' } };
  d.sesiones = { 'p.1': PRI, 's.1': { email: 'socio@ejemplo.test', apps: { hub: 'admin_principal', epi: 'admin' } }, 'x.1': { email: 'nadie@ejemplo.test' }, 'e.1': { email: 'socio@ejemplo.test', apps: { hub: 'admin', epi: 'admin_principal' } } };

  /* Las fuentes que ya tienen sus propias pruebas */
  d.agenda = [{ t: 'Reunión de ejemplo', ini: hace(-2), fin: hace(-3), todo: false, lugar: 'Oficina', eid: 'https://calendario.test/x' }];
  c.diaAgenda_ = () => ({ hoy: dia(0), zona: 'Europe/Madrid', eventos: d.agenda });
  const persona = (nombre, o) => Object.assign({ nombre, carpeta: 'huesped', estado: 'esperando', ultimo_ts: hace(3), ultimo_canal: 'airbnb', telefono: '+502 5555 0103', convs: [{ conv_id: 'c-' + nombre, propiedad: A }], momento: { n: 'Hospedado' } }, o);
  d.personas = [persona('Ana Apellidoinventado'), persona('Beto Otro', { convs: [{ conv_id: 'c-Beto', propiedad: B }] }), persona('Antigua', { ultimo_ts: hace(24 * 9) })];
  c.bandejaPersonas_ = q => { d.bandejaPide = q; return { personas: d.personas }; };
  d.dicho = 'Pregunta por la cuna. El código de la puerta es ' + S.huesped + '. Su teléfono es +502 5555 0104 y la clave del wifi es ' + S.wifi + '. Llega a las 3.';
  d.personas.forEach((p, i) => { p.id = 'p:' + i; p.texto = d.dicho; });
  d.personas[0].momento = { n: 'Pide una cuna para gatoazul', ia: true, necesita: true };
  const ts0 = d.personas[0].ultimo_ts; d.frase = 'Pide una cuna y el equipo ya la lleva';
  d.momentos = [['p:0', '[]', 'v2|' + ts0 + '|x', 'm', 'true', 2, Date.now(), d.frase], ['p:1', '[]', 'v2|' + hace(30) + '|x', 'm', 'true', 2, Date.now(), 'Frase vieja de antes de su último mensaje']];
  const pj = o => Object.assign({ id: '1', origen: 'sesion', nombre: 'Proyecto de ejemplo', estado: 'en trabajo', que_falta: 'Terminarlo', quien_espera: 'claude', actualizado: Date.now(), tipo: 'en marcha', ruta: { texto: 'Alma › Voz' }, accion: null, ultimo: null, quien: '' }, o);
  d.proyectos = [pj(), pj({ nombre: 'Elegir color', tipo: 'decidir', quien_espera: 'juan', accion: { preguntas: [{ k: 'a', p: '¿Cuál color?', o: ['Verde', 'Azul'], r: 1 }] } }),
    pj({ nombre: 'Pedido de ejemplo', origen: vm.runInContext('REG_ORIGEN_APP_', c), ultimo: { de: 'claude', texto: 'Quedó publicado', ts: 1 } }),
    pj({ nombre: 'Terminado ayer', estado: 'unido', tipo: 'hecho', actualizado: Date.now() - DIA }), pj({ nombre: 'Terminado hace un mes', estado: 'cerrado', tipo: 'hecho', actualizado: Date.now() - 30 * DIA })];
  c.regLista_ = () => d.proyectos;
  c.notasMias_ = () => [{ email: 'principal@ejemplo.test', texto: 'Una idea de ejemplo. Con más detalle', tema: 'Alma', estado: 'nueva', creada: 2 }, { texto: 'Quitada', estado: 'quitada', creada: 1 }];
  const sobre = (o) => { o = o || {}; return c.rdisSellar_(o.llave || LLAVE, 'pide', o.disp || 'd1', o.op || 'accesos', {}, ''); };
  const pedir = (s, b) => c.hojitaApi_(d.sesiones[s] || null, Object.assign({ action: 'hojita', session: s }, b));
  /* Lo que haría la app: manda su sobre y abre el de la respuesta, que solo sirve para ese pedido. */
  const yo = { c, d, props, cache, log, consola, n, pedir, sobre, acc: (s, b) => {
    b = Object.assign({ que: 'accesos', sobre: sobre() }, b); const r = pedir(s, b); yo.pedido = b.sobre; yo.crudo = r;
    if (!r.sobre) return r;
    const a = c.rdisAbrir_(LLAVE, 'responde', r.sobre, undefined, b.sobre.n); return a.ok ? Object.assign({ ok: true }, a.objeto) : { ok: false, error: 'la app no pudo abrirlo: ' + a.error };
  } };
  return yo;
}

function probar(mut) {
  const fallas = [], buenas = [], ok = (x, m) => { (x ? buenas : fallas).push(m); };
  const J = x => JSON.stringify(x), CODIGOS = Object.keys(S).map(k => S[k]);
  let m = mundo(mut), r;

  /* 1 · La puerta */
  r = m.pedir('no.existe'); ok(r.ok === false && r.error === 'session' && !m.n.hojas, '1 · sesión inválida (o la llave vieja): no, sin leer nada');
  r = m.pedir('s.1'); ok(r.ok === false && r.error === 'rol' && !r.partes && !m.n.hojas, '1 · otro administrador: no, sin leer nada');
  r = m.pedir('x.1'); ok(r.ok === false && r.error === 'rol' && !r.partes, '1 · alguien que no es administrador: no');
  delete m.props.HOJITA_SIN_INTERNET; r = m.pedir('p.1'); ok(r.apagado === true && !r.partes && !m.n.hojas && !Object.keys(m.cache).length, '1 · apagado de fábrica: no lee nada');
  m.props.HOJITA_SIN_INTERNET = '1';

  /* 2 · Lo que sale */
  r = m.pedir('p.1'); const P = r.partes || {}, it = k => (P[k] && P[k].items) || [];
  ok(r.ok && ['agenda', 'casas', 'reservas', 'salidas', 'conversaciones', 'proyectos', 'terminados', 'decisiones', 'pedidos', 'notas'].every(k => P[k] && P[k].hecho_a && P[k].vale_h > 0 && !P[k].error && P[k].items.length), '2 · las 10 partes, con su hora, cuánto valen y algo adentro');
  ok(J(it('reservas')) === J([{ casa: A, huesped: 'Ana', llegada: dia(-1), salida: dia(3), personas: 2, canal: 'airbnb' }, { casa: B, huesped: 'Sin nombre', llegada: dia(2), salida: dia(5), personas: 3, canal: 'airbnb' }]), '2 · reservas: solo confirmadas de la semana, con casa, nombre de pila, fechas, personas y canal');
  ok(it('salidas').length === 1 && it('salidas')[0].huesped === 'Salida', '2 · salidas: solo las de ayer y antier');
  ok(J(it('casas')) === J([{ casa: C, zona: 'Antigua' }, { casa: A, zona: 'Z10' }, { casa: B, zona: 'Z10' }, { casa: D, zona: 'Z14' }]), '2 · casas: nombre y zona, sin la fila interna');
  const cv = it('conversaciones');
  ok(cv.length === 2 && cv[0].nombre === 'Ana' && m.d.bandejaPide.principal === false && m.d.bandejaPide.filas === m.d.inbox && m.n.bandeja === 1, '2 · conversaciones: últimos 7 días, nombre de pila, sin lo privado y con la bandeja leída una sola vez');
  ok(r.hoy === dia(0) && r.zona_reservas === 'America/Guatemala' && r.zona, '2 · dice qué día es «hoy» y en qué zona van las reservas');
  ok(J(it('terminados').map(x => x.nombre + ' ' + x.estado)) === J(['Terminado ayer unido']) && !it('proyectos').some(x => /Terminado/.test(x.nombre)), '2 · lo terminado en 7 días va en su propia parte, con su estado, y no llena la de proyectos');
  ok(it('decisiones').length === 1 && it('decisiones')[0].recomendada === 'Azul' && it('pedidos')[0].resultado === 'Quedó publicado' && J(it('notas')) === J([{ titulo: 'Una idea de ejemplo', tema: 'Alma', estado: 'nueva' }]), '2 · desarrollo: decisiones con su recomendada, pedidos con su resultado, notas por su primera frase');
  ok(!/Apellidoinventado|HMEJEMPLO|4321\.5|https?:|5555/.test(J(r)), '2 · ni apellidos, ni códigos de reserva, ni montos, ni enlaces, ni teléfonos');
  ok(m.n.red === 0, '2 · cero llamadas a internet');
  ok(CODIGOS.every(x => J(r).indexOf(x) < 0) && !r.casas && !/wifi_|"clave"|permanente/.test(J(r)), '2 · la hojita nunca trae un código ni el wifi, aunque los accesos estén encendidos');

  /* 3 · Conversaciones: nada del huésped */
  ok(J(cv[0]) === J({ nombre: 'Ana', tipo: 'huesped', casa: A, canal: 'airbnb', tema: 'Otro tema', necesita: true, estado: 'esperando', fecha: m.d.personas[0].ultimo_ts, resumen: m.d.frase }), '3 · con frase guardada: tema de la lista, estado, fecha y esa frase');
  ok(cv[1].resumen === undefined && cv[1].tema === 'Wifi o internet' && cv[1].estado === 'esperando' && !!cv[1].fecha, '3 · con una frase de antes de su último mensaje: solo tema, estado y fecha');
  ok(!/gatoazul|cuna\. |Llega a las|teléfono es|puerta/.test(J(cv)), '3 · ni una palabra de lo que escribió el huésped, ni el nombre libre del momento');
  const R = t => m.c.hojitaResumenOk_(t);
  ok(R(m.d.frase) === m.d.frase && R('Quiere llegar temprano y el equipo lo está viendo') !== '' && R('Agradece la estancia de dos noches') !== '', '3 · una frase normal pasa');
  ['Pide entrar al 482', 'Tiene el número ４８２ anotado', 'Pide entrar al ٤٨٢ hoy', 'El número es 4️⃣8️⃣', 'Quedó en el 🔟 de la lista', 'Dice que es cuatro ocho dos', 'Dice treinta y cinco cosas', 'Escribe a ana@interno hoy', 'Ver https://ejemplo.test ya', 'Mira ejemplo.com para verlo', 'Pregunta por la clave gato', 'Quiere el código nuevo', 'La red se llama gato', 'El wifi no le sirve bien', 'Su contraseña es gato', 'El cod es gato azul', 'El psw es gato azul', 'Se entra con gatoazul siempre', 'Dice que es CasaAzul siempre', 'Le escribe a Pedro por algo', 'Dijo «gato azul» al llegar', 'El c\u200Bódigo es gato azul', 'La palabra es gato azul', 'La secreta es gato azul', 'Dice que abre con gato azul', 'Quiere abrir con gato azul', 'Todo bien. '.repeat(20)]
    .forEach(t => ok(R(t) === '', '3 · la frase se rechaza entera: ' + t.slice(0, 60)));

  const K = (f, t) => m.c.hojitaCopia_(f, [].concat(t));
  ok(K('Dice que es gato azul verde', 'Hola, gato  AZUL, verde por favor') && K('Pide algo de gato azúl', ['nada', 'es de Gato-azul']), '3 · una frase que repite 3 palabras seguidas de la persona es copia');
  ok(!K('Pregunta por la hora de llegada', 'Hola, cuál es la hora de llegada?') && !K('Quiere salir más tarde el día de salida', 'puedo salir mas tarde el dia de salida') && !K('Pide una cuna para gato', 'gato para una cuna'), '3 · «la hora de llegada» se dice igual y no es copia');
  { const w = mundo(mut); delete w.props.HOJITA_RESUMEN; const x = w.pedir('p.1'); ok(x.ok && x.partes.conversaciones.items.length === 2 && J(x).indexOf(w.d.frase) < 0, '3 · con la frase apagada tampoco salen las ya guardadas'); }

  /* 3b · El filtro del trabajo */
  const L = t => m.c.hojitaLimpio_(t, 300);
  [['la clave es gatoazul', /gatoazul/], ['La pregunta por la clave. Es: gato azul de la casa', /gato|azul/], ['La clave cambió. Desde ayer todos escriben gato azul de la casa al llegar por la noche', /gato/], ['el nombre de la red es CasaAzul y se entra con gatoazul', /CasaAzul|gatoazul/], ['Se abre con gatoazul', /gatoazul/], ['Uno entra con gatoazul', /gatoazul/], ['Dile que es 482', /482/],
    ['el cod: gatoazul', /gatoazul/], ['psw gatoazul', /gatoazul/], ['La red es CasaAzul', /CasaAzul/], ['internet: CasaAzul', /CasaAzul/], ['Dile 48 21', /48|21/], ['Dile 4-8-2', /4-8-2/], ['Usa a4b7 al llegar', /a4b7/], ['llave x9k2', /x9k2/], ['Usa 482 al llegar', /482/], ['Vale hasta 4821-12-99', /4821/], ['Vale 31/02/2026 4821', /4821|31\/02/], ['Revisar el código gatoazul', /gatoazul/], ['Es ٤٨٢١ al llegar', /٤٨٢١|4821/], ['¿La contraseña? gatoazul. Gracias', /gatoazul/], ['Entra por la puerta con 4 8 2 1', /4 8 2 1/], ['Pon 4821 para subir', /4821/], ['habla con ana＠interno', /interno/], ['Dile que es 4\u200B82', /4\u200B?82/], ['Marca 4821# y listo', /4821/], ['El pin es cuatro ocho dos uno', /ocho/], ['usa cuatro, ocho, dos, uno al llegar', /ocho/],
    ['escribe a ana@ejemplo.test hoy', /ejemplo/], ['ana arroba ejemplo punto com', /ana|ejemplo/], ['escribe a ana@interno hoy', /interno/], ['llámala al 5555-0104', /0104/], ['llámala al 55/55/01/04', /55/], ['llámala al +34 600 11 22 33', /600|33/], ['Mira https://firmado.test/a?firma=zz9', /firma/], ['entra a hola.ejemplo.com/abc', /ejemplo/],
    ['pagó Q1,250.00 ayer', /250/], ['pagó 300 dólares', /300/], ['pagó $45', /45/], ['tarjeta 4111 1111 1111 1111', /4111/], ['Reserva HMABCD1234 lista', /HMABCD/], ['el c\u200Bódigo es 48\u200B21', /48/], ['la red usa Gato2024azul', /Gato2024/], ['el token es gatoazul', /gatoazul/],
    ['The door code is 4821', /4821/], ['Código:\n4821', /4821/], ['５５５５ ０１０４ es su número', /0104|０１０４/]].forEach(([t, malo]) => ok(!malo.test(L(t)), '3 · el filtro limpia: ' + t.replace(/\s/g, ' ')));
  ok(L('Llega el 2026-12-24 a las 15:00 con 3 personas al 502, año 2026') === 'Llega el 2026-12-24 a las 15:00 con 3 personas al 502, año 2026', '3 · una frase normal, con su fecha, su hora y su apartamento, queda igual');
  ok(L('Revisar el código y unir el PR 2093. Decisión 173, issue #1329.') === 'Revisar el código y unir el PR 2093. Decisión 173, issue #1329.' && L('Falta probar el código de la app.') === 'Falta probar el código de la app.', '3 · en el trabajo, «revisar el código» y el número de un PR, un issue o una Decisión se quedan');
  ok(L('Red de dispositivos: falta la pantalla sin internet') === 'Red de dispositivos: falta la pantalla sin internet', '3 · «Red de dispositivos» y «sin internet» no son un secreto');
  ok(m.c.hojitaCasa_('Casa Ejemplo - puerta 4821') === 'Casa Ejemplo' && m.c.hojitaCasa_('Casa Ejemplo (código 4821)') === 'Casa Ejemplo' && m.c.hojitaCasa_('Casa Ejemplo entrada 482') === 'Casa Ejemplo' && m.c.hojitaCasa_(A) === A, '3 · una casa con cómo se entra en el nombre sale sin esa parte');
  ok(L('a'.repeat(299) + '😀😀').length <= 300 && !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(L('b '.repeat(149) + '😀😀')), '3 · al recortar no parte un emoji');

  /* 4 · Una parte rota */
  m = mundo(mut); m.c.regLista_ = () => { throw new Error('se cayó con ' + S.huesped); }; 
  try { r = m.pedir('p.1'); } catch (e) { r = { partes: {} }; }
  ok(r.ok && r.partes.proyectos.error && r.partes.pedidos.error && r.partes.reservas.items.length === 2 && r.partes.notas.items.length === 1, '4 · una parte rota lleva su error y las demás salen');
  const parte = m; m = mundo(mut); r = m.pedir('p.1', { solo: ['proyectos', 'inventada'], hash: 'x' });
  ok(J(Object.keys(r.partes)) === J(['proyectos']) && r.hash === '' && !m.n.hojas && !m.n.bandeja, '4 · se puede pedir solo la parte que falló, sin rehacer las sanas');
  m = parte; Object.keys(m.cache).forEach(k => delete m.cache[k]); try { r = m.pedir('p.1'); } catch (e) { r = {}; }
  ok(r.hash === '' && !Object.keys(m.cache).some(k => /^hojita_/.test(k)), '4 · con una parte rota no hay huella: la app vuelve a pedir');
  ok(J(r).indexOf(S.huesped) < 0 && m.consola.join('\n').indexOf(S.huesped) < 0, '4 · el error no repite lo que traía la falla');

  ok(m.consola.some(x => /hojita ms: \{.*"reservas":\d+/.test(x)), '4 · anota cuánto tardó cada parte, sin contenido');

  /* 5 · Los topes */
  m = mundo(mut); const largo = 'Ñandú 😀 '.repeat(60);
  for (let i = 0; i < 400; i++) {
    m.d.reservas.push(['HOST-' + i, dia(0), dia(1), 'Nombre', '', '', 'Z10 - Torre Ñ Ejemplo Muy Larga Para Probar El Tope - ' + i, 2, 'accepted', 'airbnb', 0, '']); m.d.PropiedadesInfo.push(['Z10 - Torre Ñ Ejemplo Muy Larga - ' + i, '{}']);
    m.d.personas.push(Object.assign({}, m.d.personas[0])); m.d.agenda.push({ t: largo, ini: hace(1), lugar: largo });
    m.d.proyectos.push(Object.assign({}, m.d.proyectos[1], { nombre: largo, que_falta: largo }), Object.assign({}, m.d.proyectos[2], { nombre: largo }));
  }
  r = m.pedir('p.1');
  const bytes = Buffer.byteLength(J(r)), T = vm.runInContext('HOJITA_PARTES_', m.c);
  ok(bytes <= vm.runInContext('HOJITA_TOPE_', m.c) && Object.keys(T).reduce((a, k) => a + T[k].b, 0) < 59000, '5 · con 400 de todo, la respuesta cabe en 60 KB');
  ok(Object.keys(T).every(k => r.partes[k].items.length <= T[k].n && Buffer.byteLength(J(r.partes[k].items)) <= T[k].b + 2) && r.partes.reservas.total > r.partes.reservas.items.length, '5 · cada parte respeta su tope y dice cuántas había');

  /* 5b · Reservas: la hoja y la bandeja */
  m = mundo(mut); m.d.inbox = [m.d.fila(1, 'HMEJEMPLO1', B, dia(1), dia(6)), m.d.fila(8, 'HMEJEMPLO8', C, dia(2), dia(4)), m.d.fila(9, 'HMEJEMPLO9', C, dia(2), dia(4)), m.d.fila(2, 'HMEJEMPLO2', B, dia(2), dia(5))];
  m.d.vinculos = { ['rsnap_' + U(1)]: { estado: 'accepted', huespedes: 4 }, ['rsnap_' + U(8)]: { estado: 'accepted', huespedes: 3 }, ['rsnap_' + U(9)]: { estado: 'request' }, ['rsnap_' + U(2)]: { estado: 'cancelled' } };
  r = m.pedir('p.1'); const rs = r.partes.reservas.items;
  ok(J(rs[0]) === J({ casa: B, huesped: 'Ana', llegada: dia(1), salida: dia(6), personas: 4, canal: 'airbnb' }), '5 · cambió de fechas, casa y personas: manda la bandeja, que es más reciente');
  ok(rs.some(x => x.casa === C && x.huesped === 'Nueva' && x.personas === 3) && rs.length === 2, '5 · una reserva nueva que la hoja no trae sale; una solicitud no');
  ok(!rs.some(x => x.llegada === dia(2) && x.casa === B), '5 · una cancelada hace 3 días no reaparece aunque la hoja diga aceptada');
  m = mundo(mut); m.d.inbox[0].checkout = dia(9); m.d.reservas[0].push('updated_at'); m.d.reservas[1].push(new Date()); r = m.pedir('p.1');
  ok(r.partes.reservas.items[0].salida === dia(3), '5 · si la fila de la hoja es más nueva, manda la hoja');

  /* 6 · Sin cambios */
  m = mundo(mut); r = m.pedir('p.1'); const h = r.hash, leidas = m.n.hojas;
  ok(/^[\w-]{24}$/.test(h) && J(m.cache).indexOf('cuna') < 0 && J(m.cache).indexOf('Ana') < 0 && J(m.cache).indexOf('principal@') < 0, '6 · la caché del Hub guarda la huella, nunca el texto ni el correo');
  r = m.pedir('p.1', { hash: h }); ok(r.sin_cambios === true && !r.partes && m.n.hojas === leidas, '6 · con la misma huella: «sin cambios», sin leer ninguna hoja');
  Object.keys(m.cache).forEach(k => delete m.cache[k]); r = m.pedir('p.1', { hash: h }); ok(r.sin_cambios === true && !r.partes, '6 · pasada la caché, si nada cambió: «sin cambios»');
  Object.keys(m.cache).forEach(k => delete m.cache[k]); m.d.reservas[1][7] = 5; r = m.pedir('p.1', { hash: h }); ok(!!r.partes && r.hash !== h, '6 · si algo cambió, llega completa con otra huella');

  m = mundo(mut); const doce = Array.from({ length: 12 }, () => m.pedir('p.1').ok); r = m.pedir('p.1');
  ok(doce.every(Boolean) && r.error === 'tope' && r.espera_min >= 1 && r.espera_min <= 60 && !r.partes, '6 · 12 por hora; después, «tope» y cuánto esperar');
  m = mundo(mut); m.c.candadoTomar_ = () => null; ok(m.pedir('p.1').error === 'reintenta', '6 · con el candado ocupado: «reintenta», no «tope»');

  /* 7 · Los accesos */
  m = mundo(mut); r = m.acc('p.1'); const casa = x => (r.casas || []).filter(y => y.casa === x)[0] || {};
  ok(r.ok && J(casa(A)) === J({ casa: A, wifi: [{ cual: 'principal', red: 'Red Ejemplo', clave: S.wifi }, { cual: 'alterna', red: 'Red Alterna', clave: 'AlternaEjemplo1' }], permanente: S.perm }), '7 · la casa con permanente: su wifi y su código permanente');
  ok(casa(B).equipo && casa(B).equipo.length === 2 && casa(B).equipo[0].codigo === S.equipo && casa(B).equipo[0].desde <= dia(0) && casa(B).equipo[0].hasta >= dia(0) && !casa(B).permanente, '7 · la casa con rotación: el código del equipo de hoy y el que sigue, con sus fechas');
  ok([S.suelto, S.huerfano, S.permViejo, S.viejo, S.huesped, S.programado].every(x => J(r).indexOf(x) < 0), '7 · un código de huésped, viejo o sin tipo claro nunca sale');
  ok(J(r.sin_clasificar.map(x => x.casa + ':' + x.n).sort()) === J([A + ':1', C + ':1', D + ':2', c0(NADIE) + ':1'].sort()), '7 · lo que no dice su tipo se cuenta por casa, sin su valor');
  ok(r.hash === undefined && r.partes === undefined && r.borrar_h === 168, '7 · respuesta aparte, sin huella, y se borra a los 7 días');
  m.d.epi = '{ "roto": ' + S.equipo; r = m.acc('p.1'); ok(r.ok === false && J(r).indexOf(S.equipo) < 0 && m.consola.join('\n').indexOf(S.equipo) < 0, '7 · con la tabla de Epi dañada no sale nada, ni el error la repite');

  m = mundo(mut); m.d.PropiedadesInfo.push(['Casa Duda', JSON.stringify({ wifiNet: 'Puerta 4821', wifiPass: 'x', wifiNetBk: 'Casa clave gatoazul', wifiPassBk: 'x', wifiNetBk2: 'codigo_4821', phoneCode: '4821', wifiDoorCode: '4821', keypad: '4821', acceso: 'marca 4821', puerta: '4821' })]);
  r = m.acc('p.1'); ok(!(r.casas || [{}]).some(x => x.casa === 'Casa Duda') && (r.sin_clasificar || []).some(x => x.casa === 'Casa Duda' && x.n === 8) && !/4821|gatoazul/.test(J(r)), '7 · una red con un código o una clave en el nombre, y los campos keypad, acceso, puerta, phoneCode y wifiDoorCode: no van y se cuentan');

  ['Huéspedes', 'Guest', 'Casa Guest 5G', 'Puerta Verde', 'Acceso 2.4GHz', 'Huéspedes 1001'].forEach(x => { m = mundo(mut); m.d.PropiedadesInfo.push(['Casa Red', JSON.stringify({ wifiNet: x, wifiPass: 'codigo-guest-77' })]); r = m.acc('p.1'); ok(J((r.casas || []).filter(y => y.casa === 'Casa Red')) === J([{ casa: 'Casa Red', wifi: [{ cual: 'principal', red: x, clave: 'codigo-guest-77' }] }]), '7 · la red «' + x + '» sí sale'); });
  ['Puerta cuatro ocho', 'Gate A4B7', 'Guest pin gato'].forEach(x => ok(m.c.hojitaRedConCodigo_(x), '7 · la red «' + x + '» trae un código o una clave: no sale'));

  /* 8 · Sin rastro */
  m = mundo(mut); r = m.acc('p.1'); const rastro = J(m.cache) + J(m.log) + m.consola.join('\n');
  ok(r.ok && CODIGOS.every(x => rastro.indexOf(x) < 0) && !('epi_codigos_v1' in m.cache), '8 · ningún código en la caché, el registro ni la consola');
  ok(m.log.length === 1 && /ACCESOS/.test(J(m.log)) && /iPhone de ejemplo/.test(J(m.log)), '8 · queda anotado quién los pidió, cuándo y desde qué equipo');
  m = mundo(mut); m.c.hoja_ = (o => nom => nom === m.c.__CFG.TAB_LOG ? null : o(nom))(m.c.hoja_); r = m.acc('p.1'); ok(r.ok === false && !r.casas, '8 · si no se pudo anotar, no sale nada');
  m = mundo(mut); r = m.acc('p.1'); const cr = m.crudo, pn = m.pedido.n, ab = (s, n, k) => m.c.rdisAbrir_(k || LLAVE, s, cr.sobre, undefined, n).ok;
  // t, n, c y m traen cifras al azar: ahí un código de 4 cifras puede salir por casualidad; lo sellado se mira por palabras largas.
  ok(r.ok && J(Object.keys(cr)) === J(['ok', 'sobre']) && CODIGOS.concat(A, 'casas').every(x => J(Object.assign({}, cr.sobre, { t: 0, n: '', c: '', m: '' })).indexOf(x) < 0) && !/^[\[{]/.test(cr.sobre.c) && [S.wifi].concat(A, 'casas').every(x => Buffer.from(cr.sobre.c, 'base64').toString('utf8').indexOf(x) < 0), '8 · la respuesta va sellada: por fuera no se ve ni una casa ni un código');
  ok(ab('responde', pn) && !ab('responde', 'f'.repeat(32)) && !ab('pide', '') && !ab('responde', pn, 'cd'.repeat(32)) && cr.sobre.n !== pn, '8 · la respuesta sellada solo la abre ese equipo y para ese pedido');
  ['tableta', 'computadora', 'servidor', '', undefined].forEach(t => { m = mundo(mut); const q = JSON.parse(m.props.RDIS_EQUIPOS); q[0].tipo = t; m.props.RDIS_EQUIPOS = J(q); r = m.acc('p.1'); ok(t === 'tableta' ? r.ok : r.error === 'equipo' && !m.crudo.sobre && !m.n.hojas && !m.log.length, '8 · equipo de tipo «' + t + '»: ' + (t === 'tableta' ? 'sí' : 'no')); });
  m = mundo(mut); r = m.acc('e.1'); ok(r.error === 'rol' && !m.crudo.sobre && !m.log.length, '8 · principal en Epi pero no en el Hub: no');
  m = mundo(mut); r = m.acc('s.1'); ok(r.error === 'rol' && !r.casas && !m.n.hojas, '8 · otro administrador: no');
  r = m.acc('no.existe'); ok(r.error === 'session' && !r.casas && !m.n.hojas, '8 · sin sesión: no');
  m = mundo(mut); delete m.props.HOJITA_ACCESOS; r = m.acc('p.1'); ok(r.apagado === true && !r.casas && !m.n.hojas && !m.n.login && !m.log.length, '8 · apagado de fábrica, aunque lo de hoy esté encendido: no lee nada');
  m = mundo(mut); m.c.sesionLogin_('p.1'); const ses = m.d.sesiones['p.1']; m.d.sesiones = {}; r = m.c.hojitaApi_(ses, { que: 'accesos', session: 'p.1', sobre: m.sobre() });
  ok(r.error === 'session' && !r.casas, '8 · una sesión ya cerrada no sirve aunque el Hub la tuviera guardada');
  m = mundo(mut); m.d.sesiones['p.1'] = Object.assign({ firma_local: true }, m.d.sesiones['p.1']); r = m.acc('p.1'); ok(r.ok === false && r.error !== 'session' && !r.casas, '8 · si el login no contesta, no se entregan (y la app no borra lo suyo)');
  m = mundo(mut); r = m.acc('p.1', { sobre: undefined }); ok(r.error === 'equipo' && !r.casas && !m.n.hojas, '8 · sin equipo aprobado: no');
  r = m.acc('p.1', { sobre: m.sobre({ llave: 'cd'.repeat(32) }) }); ok(r.error === 'sello' && !r.casas, '8 · con la llave de otro equipo: no');
  r = m.acc('p.1', { sobre: m.sobre({ op: 'latido' }) }); ok(r.error === 'equipo' && !r.casas, '8 · un sobre hecho para otra cosa no sirve');
  const unSobre = m.sobre(); m.acc('p.1', { sobre: unSobre }); r = m.acc('p.1', { sobre: unSobre }); ok(r.error === 'sello' && !r.casas, '8 · el mismo sobre no sirve dos veces');
  m.c.rdisHubApi_({ email: 'principal@ejemplo.test' }, { op: 'quitar', id: 'd1' }); r = m.acc('p.1'); ok(r.error === 'equipo' && !r.casas, '8 · Juan quita el equipo desde el Hub y deja de recibir');
  m = mundo(mut); delete m.props.RED_DISPOSITIVOS_ENCENDIDA; r = m.acc('p.1'); ok(r.error === 'red_apagada' && !r.casas, '8 · con la Red de dispositivos apagada: no');
  m = mundo(mut); const antes = m.d.sesiones['p.1']; m.c.sesionLogin_('p.1'); m.d.sesiones['p.1'] = { email: antes.email, apps: { hub: 'admin_principal', epi: 'admin' } };
  r = m.c.hojitaApi_(antes, { que: 'accesos', session: 'p.1', sobre: m.sobre() }); ok(r.error === 'rol' && !r.casas, '8 · dejó de ser principal hace un minuto: no, aunque la lista guardada diga que sí');
  m = mundo(mut); m.c.SpreadsheetApp = { openById: () => ({ getSheets: () => [{ getDataRange: () => ({ getDisplayValues: () => [['Email', 'perm_hub', 'perm_epi', 'Estado'], ['a@ejemplo.test', 'admin_principal', 'admin', 'activo'], ['b@ejemplo.test', '', 'admin_principal', 'activo'], ['c@ejemplo.test', '', 'admin_principal', 'inactivo']] }) }] }) };
  ok(J(m.c.hojitaAccesosCuantos_()) === J({ ok: true, cumplen: 1 }), '8 · el robot dice cuántos cumplen, solo el número');
  m = mundo(mut); m.c.candadoTomar_ = () => null; m.c.sesionLogin_ = () => m.d.sesiones['p.1']; ok(m.acc('p.1').error === 'reintenta', '8 · con el candado ocupado: «reintenta»');
  m = mundo(mut);
  const seis = [1, 2, 3, 4, 5, 6].map(() => m.acc('p.1').ok); r = m.acc('p.1'); ok(seis.every(Boolean) && r.error === 'tope' && !r.casas, '8 · 6 por hora; el séptimo espera');

  /* 9 · La pasada de cada hora */
  m = mundo(mut); let pide = null; m.c.claude_ = (mo, tk, sis) => { pide = { n: (pide ? pide.n : 0) + 1, tk, sis }; return '[{"i":1,"momento":"Pide una cuna","necesita":true,"urgencia":2,"resumen":"Pide una cuna y ya se la llevan"},{"i":2,"momento":"Pide una cama","necesita":true,"urgencia":2,"resumen":"La clave es 4821"},{"i":3,"momento":"Pide una silla","necesita":true,"urgencia":2,"resumen":"Habla de algo de la familia"}]'; };
  const gente = [0, 1, 2].map(i => Object.assign({}, m.d.personas[0], { id: 'x' + i, personal: i === 2, ultimo_ts: hace(1), momento: null })); m.c.bandejaPersonas_ = () => ({ personas: gente });
  let guardadas = {}; m.c.momFilasLeer_ = () => ({}); m.c.momFilasGuardar_ = f => { guardadas = f; }; delete m.props.HOJITA_RESUMEN;
  m.c.momentosPasada_({ forzar: true }); ok(pide.n === 1 && !/resumen/.test(pide.sis) && pide.tk === 1800 && !guardadas.x0.resumen, '9 · apagado de fábrica: la pasada pide y guarda lo mismo que antes');
  m.props.HOJITA_RESUMEN = '1'; pide = null; m.c.momentosPasada_({ forzar: true });
  ok(pide.n === 1 && /resumen: una frase de hasta 12 palabras/.test(pide.sis) && guardadas.x0.resumen === 'Pide una cuna y ya se la llevan', '9 · encendido: la frase viene en la misma llamada, sin otra');
  ok(guardadas.x1.resumen === '' && guardadas.x2.resumen === '', '9 · una frase con clave o de una conversación personal no se guarda');
  const guarda = (frase, x) => m.c.momResumenDe_(Object.assign({ ultimo_ts: 't', texto: '', convs: [] }, x), { resumen: frase }, null);
  ok(guarda('Dice que es gato azul verde', { texto: 'es gato azul verde' }) === '' && guarda('Dice que es gato azul verde', { convs: [{ ultimo_texto: 'gato azul verde' }] }) === '' && guarda('Pregunta por la hora de llegada', { texto: 'cuál es la hora de llegada' }) !== '', '9 · una frase que copia a la persona, en cualquiera de sus conversaciones, no se guarda');
  m = mundo(mut); m.c.momFilasLeer_(); m.c.momentosLeer_(); ok(J(m.cache).indexOf('cuna') < 0 && 'momentos_v1' in m.cache, '9 · la frase no queda en la caché');

  /* 10 · Conectado */
  const COD = FUENTES.filter(x => x[0] === 'Código.js')[0][1], CRE = FUENTES.filter(x => x[0] === 'creator.js')[0][1];
  ok((COD.match(/case 'hojita':/g) || []).length === 1 && /case 'hojita': return json_\(hojitaApi_\(ses, body\)\)/.test(COD) && !/['"]hojita['"]|\bhojita:/.test(CRE), '10 · la acción está una vez, con la sesión, y ni el robot ni el modo Creator la tienen');
  ok(['HOJITA_SIN_INTERNET', 'HOJITA_RESUMEN', 'HOJITA_ACCESOS'].every(k => m.c.llavePermitida_(k)), '10 · los tres interruptores están en Ajustes › Llaves');
  return { fallas, buenas };
  function c0(x) { return m.c.cdNorm_(x); }
}

const H = 'hojita.js', X = 'hojitaaccesos.js';
const MUTACIONES = [
  [H, "if (!ses || !ses.email) return { ok: false, error: 'session' };", '', '1 · sesión inválida'],
  [H, "var adm = llavesAdmin_(ses); if (!adm) return { ok: false, error: 'rol' };", 'var adm = ses;', '1 · otro administrador'],
  [H, "if (!hojitaEncendida_('HOJITA_SIN_INTERNET'))", 'if (false)', '1 · apagado'],
  [H, 'AMLS_FUERA_RE_.test(e) ||', '', '2 · reservas'],
  [H, '/solicitud|pendiente', '/pendiente', '2 · reservas'],
  [H, "bandeja.forEach(function (o) {", '[].forEach(function (o) {', '5 · cambió de fechas'],
  [H, "if (vistos[cod]) return;", 'return;', '5 · una reserva nueva'],
  [H, "if (!/^(confirmada|confirmed)$/.test(est) || fuera(String(f.estado || ''))) return;", '', '5 · una reserva nueva'],
  [H, ", String(f.estado || '')].some(fuera)", '].some(fuera)', '5 · una cancelada'],
  [H, 'ms(amlsCol_(r, HOJITA_COL_HORA_)) > ms(o.actualizado)', 'false', '5 · si la fila'],
  [H, "return hojitaTerminado_(p) && p.actualizado >= corte;", 'return hojitaTerminado_(p);', '2 · lo terminado'],
  [H, 'hoy: x.hoy, zona_reservas: CFG.TZ, ', '', '2 · dice qué día'],
  [H, "momFirmaTs_(g.firma) === String(p.ultimo_ts || '')", 'true', '3 · con una frase de antes'],
  [H, "/[\\p{Nd}\\p{Nl}\\p{No}\\u20E3\\u{1F51F}\\u{1F522}]/u.test(s) || /\\d/.test(p) || ", '', '3 · la frase se rechaza entera: Pide entrar al ٤'],
  [H, "|| HOJITA_NUMS_RX_.test(p)) return '';", ") return '';", '3 · la frase se rechaza entera: Dice que es cuatro'],
  [H, "\\bentran? con\\b|\\bentrar", '\\bentrar', '3 · la frase se rechaza entera: Se entra con'],
  [H, "/[\\p{L}]\\p{Lu}/u.test(s) || s.split(' ')", "s.split('~')", '3 · la frase se rechaza entera: Dice que es CasaAzul'],
  [H, ".replace(HOJITA_NORMALES_RX_, ' ')", '', '3 · en el trabajo'],
  [H, ".replace(/\\b(?:PR|issue|Decisi[oó]n)\\s?#?\\d{1,5}\\b(?![\\s.\\-]?\\d)/gi, aparta)", '', '3 · en el trabajo'],
  [H, "return hojitaFechaReal_(a, b, c) ? aparta(m) : m;", 'return aparta(m);', '3 · el filtro limpia: Vale hasta 4821'],
  [H, "return m.replace(/\\D/g, '').length >= 3 ? HOJITA_QUITADO_ : m;", 'return m;', '3 · el filtro limpia: Dile 48'],
  [H, "return a + HOJITA_QUITADO_;", 'return m;', '3 · el filtro limpia: Dile que es 482'],
  [H, "|nombre de (?:la )?red|\\b(?:red|internet)\\s*(?:es\\b|son\\b|:|=|se llama)", '', '3 · el filtro limpia: La red es'],
  [H, "if (/\\b(?:us[ae]r?|entra", "if (/\\bnada\\b/.test(p) && /\\b(?:us[ae]r?|entra", '3 · el filtro limpia: Usa a4b7'],
  [H, "p.slice(0, i).replace", 'p.replace', '3 · una casa con'],
  [H, "return !solo.length || solo.indexOf(k) >= 0;", 'return true;', '4 · se puede pedir'],
  [H, "console.log('hojita ms: ' + JSON.stringify(tardo));", '', '4 · anota'],
  [H, "var no = hojitaCupo_('hojcupo', adm, HOJITA_POR_HORA_);", "var no = '';", '6 · 12 por hora'],
  [H, "if (!soltar) return 'reintenta';", "if (!soltar) return 'tope';", '6 · con el candado'],
  ['momentos.js', "var s = hojitaResumenOk_(r && r.resumen);", 'var s = r && r.resumen;', '9 · una frase con clave'],
  ['momentos.js', "if (p.personal || !momResumenOn_()) return '';", "if (!momResumenOn_()) return '';", '9 · una frase con clave'],
  ['momentos.js', "return PropertiesService.getScriptProperties().getProperty('HOJITA_RESUMEN') === '1';", 'return true;', '9 · apagado'],
  ['momentos.js', "delete f[k].resumen;", '', '9 · la frase no queda'],
  [H, "huesped: 'pila', llegada: 'dia', salida: 'dia', personas: 'num', canal: 'canal' } },\n  salidas", "huesped: 't40', llegada: 'dia', salida: 'dia', personas: 'num', canal: 'canal' } },\n  salidas", '2 · reservas'],
  [H, 'r.salida >= ini && ', '', '2 · salidas'],
  [H, 'bandejaPersonas_({ principal: false,', 'bandejaPersonas_({ principal: true,', '2 · conversaciones'],
  [H, 'HOJITA_SECRETO_RX_.test(p) ||', '', '3 · el filtro limpia: la clave es gatoazul'],
  [H, 'var fuera = malo || tras;', 'var fuera = malo;', '3 · el filtro limpia: La clave cambió'],
  [H, '.replace(HOJITA_CIFRAS_RX_, HOJITA_QUITADO_)', '', '3 · el filtro limpia: usa cuatro'],
  [H, ".replace(/[\\u00AD\\u200B-\\u200F\\u202A-\\u202E\\u2060-\\u2064\\uFEFF\\uFE0F\\u20E3]/g, '')", '', '3 · el filtro limpia: Dile que es 4\u200B'],
  [H, "function hojitaLimpio_(t, n) {\n  var s = String(t == null ? '' : t).normalize('NFKC')", "function hojitaLimpio_(t, n) {\n  var s = String(t == null ? '' : t)", '3 · el filtro limpia: habla con ana'],
  [H, '/^20[23]\\d$/.test(m) ? m : HOJITA_QUITADO_', 'm', '3 · el filtro limpia: Pon 4821'],
  [H, '.replace(/\\S+@\\S+/g, HOJITA_QUITADO_)', '', '3 · el filtro limpia: escribe a ana@interno'],
  [H, "s = s.replace(/\\+?\\(?\\d(?:[\\s().\\-\\u2010-\\u2015\\/_]{0,3}\\d){6,}/g, HOJITA_QUITADO_)", 's = s', '3 · el filtro limpia: llámala al 55/55'],
  [H, "p = { error: 'No se pudo leer esta parte.' }; limpio = false;", 'throw e;', '4 · una parte rota'],
  [H, "p = { error: 'No se pudo leer esta parte.' }; limpio = false;", "p = { error: String(e) }; limpio = false;", '4 · el error'],
  [H, "limpio ? hojitaHuella_", 'true ? hojitaHuella_', '4 · con una parte rota'],
  [H, 'if (b + t > P.b) break;', '', '5 · '],
  [H, 'JSON.stringify({ h: r.hash, t: r.hecho_a })', 'JSON.stringify({ h: r.hash, t: r.hecho_a, r: r })', '6 · la caché'],
  [H, 'if (pide && g && g.h === pide)', 'if (false)', '6 · con la misma'],
  [H, 'if (pide && r.hash === pide)', 'if (false)', '6 · pasada'],
  [X, "if (perm && g.mode !== 'permanent') n++;", '', '7 · lo que no dice'],
  [X, 'n += hojitaCodigosSueltos_(j);', '', '7 · lo que no dice'],
  [X, 'if (!vistas[k] && hojitaAccTexto_(win[k], 40))', 'if (false)', '7 · lo que no dice'],
  [X, 'tabla = cdTablaLeer_()', 'tabla = cdTabla_()', '8 · ningún código'],
  [X, 'if (!filas.length || !tabla) return no;', "if (!tabla) throw new Error('x'); console.log(JSON.stringify(tabla));", '8 · ningún código'],
  [X, "if (!hojitaEncendida_('HOJITA_ACCESOS'))", "if (!hojitaEncendida_('HOJITA_SIN_INTERNET'))", '8 · apagado'],
  [X, 'var f = sesionFresca_(b.session);', 'var f = sesionLogin_(b.session);', '8 · una sesión ya cerrada'],
  [X, 'if (f.firma_local) return no;', '', '8 · si el login'],
  [X, "if (!hojitaAccRol_(f) || !llavesAdmin_(f)) return { ok: false, error: 'rol' };", '', '8 · otro administrador'],
  [X, "|| !llavesAdmin_(f)", '', '8 · principal en Epi'],
  [X, "|| HOJITA_ACC_TIPOS_.indexOf(x.q.tipo) < 0", '', '8 · equipo de tipo «computadora»'],
  [X, "sobre: rdisSellar_(x.llave, 'responde', x.q.id, 'accesos', dentro, s.n) }", "v: dentro.v, hecho_a: dentro.hecho_a, borrar_h: dentro.borrar_h, casas: dentro.casas, sin_clasificar: dentro.sin_clasificar }", '8 · la respuesta va sellada'],
  [X, "'accesos', dentro, s.n)", "'accesos', dentro)", '8 · la respuesta sellada solo'],
  [X, 'HOJITA_RED_CLAVE_RX_.test(p) ||', '', '7 · la red «Guest pin'],
  [X, "|| HOJITA_NUMS_RX_.test(p)));", '));', '7 · la red «Puerta cuatro'],
  [X, "HOJITA_RED_PUERTA_RX_ = /", "HOJITA_RED_PUERTA_RX_ = /huesped|guest|", '7 · la red «Huéspedes 1001'],
  [X, ".replace(/\\b(?:2[.,]?4|5)\\s*g(?:hz)?\\b/g, ' ')", '', '7 · la red «Acceso 2.4GHz»'],
  [H, 'momResumenOn_() ? momFilasLeer_() : {}', 'momFilasLeer_()', '3 · con la frase apagada'],
  [H, "\\bpalabra|", '', '3 · la frase se rechaza entera: La palabra'],
  [H, "\\bsecret|", '', '3 · la frase se rechaza entera: La secreta'],
  [H, "\\babr(?:en?|ir) con\\b|", '', '3 · la frase se rechaza entera: Dice que abre'],
  [H, "\\b(?:abre|entra)n? con\\b|", '', '3 · el filtro limpia: Se abre con'],
  [H, "if (tres.every(function (w) { return HOJITA_COMUNES_.indexOf(' ' + w + ' ') >= 0; })) continue;", '', '3 · «la hora de llegada»'],
  ['momentos.js', "if (s && hojitaCopia_(s, [p.texto].concat((p.convs || []).map(function (c) { return c.ultimo_texto; })))) s = '';", '', '9 · una frase que copia'],
  ['momentos.js', ".concat((p.convs || []).map(function (c) { return c.ultimo_texto; }))", '', '9 · una frase que copia'],
  [X, "if (!hojitaAccRol_(f) ||", "if (", '8 · dejó de ser'],
  [X, "perfil.apps && perfil.apps.epi)", "perfil.apps && (perfil.apps.epi === 'admin' ? perfil.apps.hub : perfil.apps.epi))", '8 · dejó de ser'],
  [X, "if (x.no) return { ok: false, error: x.no.pendiente ? 'equipo' : 'sello' };", "if (x.no) x = { q: { nombre: 'x', etapa: 'propios' } }; s = { op: 'accesos' };", '8 · sin equipo'],
  [X, "s.op !== 'accesos' ||", '', '8 · un sobre hecho'],
  [X, "if (!rdisEncendida_()) return { ok: false, error: 'red_apagada' };", '', '8 · con la Red'],
  [X, "var cupo = hojitaCupo_('hojacc', f, HOJITA_ACC_POR_HORA_);", "var cupo = '';", '8 · 6 por hora'],
  [X, 'if (hojitaRedConCodigo_(', 'if (false && hojitaRedConCodigo_(', '7 · una red con'],
  [X, '/^wifi(?:Net|Pass)(?:Bk2?)?$|zip', '/^wifi|phone|zip', '7 · una red con'],
  [X, 'if (HOJITA_CAMPO_ENTRADA_RX_.test(k) &&', 'if (false &&', '7 · una red con'],
  ['reddispositivos.js', "c.put('rdisn_' + b.n, '1', RDIS_NONCE_S_);", '', '8 · el mismo sobre'],
  ['codigos.js', 'return null; }   // sin anotar el error: trae un pedazo de la tabla', "console.error(e + fila[1]); return null; }", '7 · con la tabla']
];

let mal = 0;
const base = probar();
base.buenas.forEach(x => console.log('✓ ' + x));
base.fallas.forEach(x => { mal = 1; console.log('::error::' + x + '. Arréglalo en apps-script/hojita.js o hojitaaccesos.js (Decisión 173)'); });
if (process.argv.includes('--mutar') && !mal) MUTACIONES.forEach(([archivo, quita, pon, caso]) => {
  let f; try { f = probar({ archivo, quita, pon }).fallas; } catch (e) { f = /la mutación no/.test(e.message) ? ['?? ' + e.message] : [caso + ' (se cayó: ' + e.message + ')']; }
  if (f.some(x => x.indexOf(caso) === 0)) console.log('✓ mutación: sin su arreglo cae «' + caso + '»');
  else { mal = 1; console.log('::error::mutación: se quitó «' + quita.slice(0, 60) + '» y «' + caso + '» no cayó → ' + JSON.stringify(f).slice(0, 200)); }
});
console.log(mal ? '✗ hojita: hay fallas' : 'OK hojita (' + base.buenas.length + ' casos)');
process.exit(mal);
