/* Respaldo de las notas de voz (Juan, 26-nov-2026, «A»: ElevenLabs primero y, solo cuando no se puede, el «Ver video» de
   GitHub). Prueba con dobles (sin WhatsApp, Drive, GitHub ni IA) apps-script/notarespaldo.js, el webhook de Código.js
   (waEntrante_) y el trozo de vervideo.js:
   1. Una nota que ninguna vía en vivo transcribe y quedó en Drive no entra ni se responde: se anota y se lanza el workflow
      «Ver video» con tipo «nota». Si GitHub no lo lanza, entra como siempre («no se pudo transcribir»).
   2. El trozo del audio sale solo para una nota que espera y que es un audio de la carpeta de WhatsApp; nunca otro id.
   3. El texto que vuelve entra UNA vez por el mismo camino del webhook («[nota de voz] …», a la cola de Alma); dos veces el
      resultado, una sola entrada; sin la llave, nada.
   4. Si el flujo falla, entra enseguida con el texto de siempre; si en 10 min no hay texto, también (la pasada de cada
      minuto), y lo que llega tarde ya no entra. Sin notas esperando, la pasada no lee la hoja.
   5. El robot stt_respaldo manda una nota sin entrarla a ninguna conversación; stt_respaldo_estado devuelve su texto.
   6. Privado: el workflow valida el tipo y el id, y el script nunca imprime el texto de la nota.
   node .github/nota-respaldo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=apps-script/notarespaldo.js::' + m); fallo = 1; } };
const COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
const sacar = nombre => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(COD); if (!m) throw new Error('no encontré ' + nombre + ' en Código.js'); return m[0]; };

const HUESPED = '50255550142', LLAVE = 'llave-de-prueba', WA_CARPETA = 'carpeta-wa', NOTA = '1NotaDeVozAbCdEfGhIjKlMnOpQrStUv', FOTO = '1FotoDeHuespedAbCdEfGhIjKlMnOpQr';
function hoja(cab) {
  const filas = cab ? [cab.slice()] : [];
  return {
    filas, lecturas: 0,
    getLastRow: () => filas.length, getLastColumn: () => 99,
    appendRow(r) { filas.push(r.slice()); },
    getRange(r, c, nr, nc) {
      const self = this;
      return {
        getValues: () => { self.lecturas++; return filas.slice(r - 1, r - 1 + nr).map(f => Array.from({ length: nc }, (_, j) => f[c - 1 + j] ?? '')); },
        setValues: v => { v.forEach((f, i) => { filas[r - 1 + i] = f.slice(); }); }
      };
    }
  };
}
function caja(o) {
  o = o || {};
  const props = { PARA_ALMA_AVISO_KEY: LLAVE, WA_CARPETA }, cache = {}, gh = [], hojas = {}, cola = hoja(['ts']), wa = hoja(['ts']), inbox = [];
  let lanzar = o.lanzar || 204, vivo = o.vivo || '';
  const archivos = {
    [NOTA]: { nombre: '20261126-125300 · Huésped.ogg', tipo: 'audio/ogg', padres: [WA_CARPETA], creada: '2026-11-26T18:53:00Z', bytes: [7, 7, 7] },
    [FOTO]: { nombre: '20261126-125000 · Huésped.jpg', tipo: 'image/jpeg', padres: [WA_CARPETA], creada: '2026-11-26T18:50:00Z', bytes: [1] }
  };
  const archivo = id => { const a = archivos[id]; if (!a) throw new Error('no existe');
    return { getId: () => id, getName: () => a.nombre, getMimeType: () => a.tipo, getSize: () => a.bytes.length, getDateCreated: () => new Date(a.creada),
      getBlob: () => ({ getBytes: () => a.bytes }), getParents: () => { let i = 0; return { hasNext: () => i < a.padres.length, next: () => ({ getId: () => a.padres[i++] }) }; } }; };
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, Buffer,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }), getUserLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    CFG: { WHATSAPP_JUAN: '50255550100', TAB_COLA: 'ALMA_COLA', TZ: 'America/Guatemala' },
    s_: v => (v === null || v === undefined || typeof v === 'object') ? '' : String(v),
    fin8_: x => String(x || '').replace(/\D/g, '').slice(-8),
    celdaSegura_: x => x, celdaTexto_: x => String(x),
    hojaCrear_: (n, cab) => (hojas[n] = hojas[n] || hoja(cab)),
    hojaWA_: () => wa, hoja_: () => cola,
    waPendienteSoltar_() {}, extensionWaEntrante_: () => false, decisionWaEntrante_: () => false,
    waMedia_: () => (o.sinDrive ? { url: '', ver: '', id: '', mime: 'audio/ogg', blob: {} } : { url: '', ver: 'https://drive.google.com/file/d/' + NOTA + '/view', id: NOTA, mime: 'audio/ogg', blob: {} }),
    transcribir_: () => vivo,
    waCfg_: () => ({ equipo: [] }), waPropietarios_: () => [], socioSeguro_: () => null, vSet_() {}, waReserva_: () => null, waCategoria_: () => 'reserva',
    personalDe_: () => null, recepcionDe_: () => null, encargoAbierto_: () => null, adminPorTel_: () => null, opActivo_: () => true, adminsOp_: () => [],
    contactoEncolar_() {}, preContexto_: () => ({}), RUTA_NOMBRE_: {}, log_() {},
    inboxUpsert_: (id, d) => inbox.push(d), pushNuevo_() {}, programarPronto_() {},
    paraAlmaAvisoLlave_: () => LLAVE, paraAlmaLlaveIgual_: (a, b) => a === b, PARA_ALMA_REPO_: 'jforce15-coder/Hub-Spacioam',
    paraAlmaGh_: (m, ruta, cuerpo) => { gh.push(cuerpo); return { code: lanzar }; },
    vvFilas_: () => [],
    uf_: () => ({ getResponseCode: () => 206, getContent: () => [7, 7, 7] }),
    ScriptApp: { getOAuthToken: () => 'tok' },
    Utilities: { base64Encode: b => Buffer.from(b).toString('base64') },
    DriveApp: { getFileById: archivo, getFolderById: () => ({ getFiles: () => { const l = Object.keys(archivos).map(archivo); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; } }) }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'candado.js'), 'utf8'), ctx, { filename: 'candado.js' });
  vm.runInContext(fs.readFileSync(path.join(DIR, 'notarespaldo.js'), 'utf8'), ctx, { filename: 'notarespaldo.js' });
  const vv = fs.readFileSync(path.join(DIR, 'vervideo.js'), 'utf8');
  vm.runInContext(['vvLanzar_', 'vvApi_', 'vvTrozo_'].map(n => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(vv); if (!m) throw new Error('no encontré ' + n); return m[0]; }).join('\n')
    + '\nvar VV_TROZO_ = 6 * 1024 * 1024;', ctx, { filename: 'vervideo.js (extracto)' });
  vm.runInContext(['waEntrante_'].map(sacar).join('\n'), ctx, { filename: 'Código.js (extracto)' });
  return { ctx, props, gh, hojas, cola, wa, inbox, notas: () => hojas.ALMA_NOTAS_VOZ, set vivo(v) { vivo = v; } };
}
let seq = 0;
const nota = () => ({ from: HUESPED, id: 'wamid.nota' + (++seq), type: 'audio', audio: { id: 'media' + seq, mime_type: 'audio/ogg; codecs=opus', voice: true }, timestamp: String(Math.floor(Date.parse('2026-11-26T18:53:00Z') / 1000)) });
const fila = (c, k) => { const h = c.notas(), cab = h.filas[0], f = h.filas[h.filas.length - 1]; return f[cab.indexOf(k)]; };
const enCola = c => c.cola.filas.slice(1).map(f => String(f[5]));

/* 1 · Llega una nota que nadie pudo transcribir en vivo */
let c = caja();
c.ctx.waEntrante_(nota(), 'Huésped');
const p1 = c.gh[0] && c.gh[0].client_payload;
ok(c.gh.length === 1 && c.gh[0].event_type === 'ver-video' && p1.tipo === 'nota' && p1.drive === NOTA && /^nv\d{6,20}$/.test(p1.id), '1 · lanza el workflow «Ver video» con tipo «nota», el id nv… y el archivo de la nota');
ok(c.cola.filas.length === 1 && c.wa.filas.length === 1 && c.inbox.length === 0, '1 · mientras tanto no entra a la conversación ni a la cola de Alma (nadie responde «no pude escuchar»)');
ok(fila(c, 'estado') === 'esperando' && fila(c, 'modo') === 'whatsapp' && /wamid\.nota1/.test(fila(c, 'msg')) && c.props.NOTA_RESPALDO_PEND, '1 · queda anotada con el mensaje de Meta para retomarlo y la marca para la pasada');
let c2 = caja({ lanzar: 403 });
c2.ctx.waEntrante_(nota(), 'Huésped');
ok(enCola(c2).length === 1 && /no se pudo transcribir/.test(enCola(c2)[0]) && c2.ctx.nrRobot_({ action: 'stt_respaldo_estado' }).notas[0].estado === 'error', '1 · si GitHub no lo lanza, entra como siempre («no se pudo transcribir») y la nota queda en error');
c2 = caja({ sinDrive: true });
c2.ctx.waEntrante_(nota(), 'Huésped');
ok(c2.gh.length === 0 && /no se pudo transcribir/.test(enCola(c2)[0] || ''), '1 · si la nota no quedó en Drive, no hay respaldo: entra como siempre');
c2 = caja({ vivo: 'Hola, ya llegué' });
c2.ctx.waEntrante_(nota(), 'Huésped');
ok(c2.gh.length === 0 && enCola(c2)[0] === '[nota de voz] Hola, ya llegué', '1 · si una vía en vivo la transcribe, el respaldo ni se lanza');
c2 = caja(); c2.props.NOTA_RESPALDO = '0';
c2.ctx.waEntrante_(nota(), 'Huésped');
ok(c2.gh.length === 0 && /no se pudo transcribir/.test(enCola(c2)[0] || ''), '1 · NOTA_RESPALDO = 0 lo apaga');

/* 2 · El trozo del audio */
let r = c.ctx.vvApi_({ verVideo: 'trozo', llave: LLAVE, id: NOTA, desde: 0 });
ok(r.ok && r.total === 3 && r.datos === Buffer.from([7, 7, 7]).toString('base64'), '2 · da el audio de la nota que espera');
ok(!c.ctx.vvApi_({ verVideo: 'trozo', llave: LLAVE, id: FOTO, desde: 0 }).ok && !c.ctx.vvApi_({ verVideo: 'trozo', llave: LLAVE, id: '1CualquierOtroIdAbCdEfGhIjKlMn', desde: 0 }).ok, '2 · otro archivo de la carpeta o cualquier otro id, no');
ok(!c.ctx.vvApi_({ verVideo: 'trozo', llave: 'otra', id: NOTA, desde: 0 }).ok, '2 · sin la llave, nada');

/* 3 · Vuelve el texto */
const id1 = p1.id;
ok(c.ctx.vvApi_({ verVideo: 'nota', llave: 'otra', id: id1, texto: 'x' }).ok === false && c.cola.filas.length === 1, '3 · sin la llave, no entra nada');
r = c.ctx.vvApi_({ verVideo: 'nota', llave: LLAVE, id: id1, texto: '  Hola, ¿a qué hora\n puedo entrar?  ', idioma: 'es', duracion: 6.4 });
ok(r.ok && r.entro && enCola(c).length === 1 && enCola(c)[0] === '[nota de voz] Hola, ¿a qué hora puedo entrar?', '3 · entra a la cola de Alma como «[nota de voz] …», igual que una transcrita al instante');
ok(c.wa.filas.length === 2 && String(c.wa.filas[1][5]) === 'wamid.nota1' && c.inbox.length === 1 && /^\[nota de voz\]/.test(c.inbox[0].ultimo_texto), '3 · queda en la conversación con el id del mensaje de Meta');
ok(fila(c, 'estado') === 'entrada' && fila(c, 'por') === 'respaldo' && fila(c, 'texto') === '', '3 · la nota queda «entrada» y su texto no se copia en la hoja del respaldo');
r = c.ctx.vvApi_({ verVideo: 'nota', llave: LLAVE, id: id1, texto: 'Hola, ¿a qué hora puedo entrar?' });
ok(r.ya && enCola(c).length === 1 && c.wa.filas.length === 2, '3 · el resultado dos veces: entra una sola vez');
ok(!c.ctx.vvApi_({ verVideo: 'trozo', llave: LLAVE, id: NOTA, desde: 0 }).ok, '3 · ya cerrada, el trozo no sale más');

/* 4 · Si falla o no llega */
c = caja();
c.ctx.waEntrante_(nota(), 'Huésped');
c.ctx.vvApi_({ verVideo: 'nota', llave: LLAVE, id: c.gh[0].client_payload.id, error: 'el Hub no dio el archivo' });
ok(enCola(c).length === 1 && /no se pudo transcribir; hay que escucharla en WhatsApp/.test(enCola(c)[0]) && fila(c, 'por') === 'fallo', '4 · si el flujo falla, entra enseguida con el texto de siempre');
c = caja();
c.ctx.waEntrante_(nota(), 'Huésped');
const id4 = c.gh[0].client_payload.id;
c.ctx.nrRevisar_();
ok(enCola(c).length === 0 && fila(c, 'estado') === 'esperando', '4 · antes de 10 min, la pasada la deja esperar');
const h = c.notas(), ic = h.filas[0].indexOf('creado'); h.filas[h.filas.length - 1][ic] = new Date(Date.now() - 11 * 60000).toISOString();
c.ctx.nrRevisar_();
ok(enCola(c).length === 1 && /no se pudo transcribir/.test(enCola(c)[0]) && fila(c, 'por') === 'plazo' && !c.props.NOTA_RESPALDO_PEND, '4 · a los 10 min sin texto entra con el texto de siempre y se quita la marca');
r = c.ctx.vvApi_({ verVideo: 'nota', llave: LLAVE, id: id4, texto: 'llegó tarde' });
ok(r.ya && enCola(c).length === 1 && fila(c, 'estado') === 'tarde', '4 · lo que llega después del plazo ya no entra (queda «tarde» en la hoja)');
const antes = c.notas().lecturas; c.ctx.nrRevisar_();
ok(c.notas().lecturas === antes, '4 · sin notas esperando, la pasada no lee la hoja');

/* 5 · El robot */
c = caja();
r = c.ctx.nrRobot_({ action: 'stt_respaldo', listar: true });
ok(r.ok && r.notas.length === 1 && r.notas[0].archivo === NOTA && c.gh.length === 0, '5 · listar: solo las notas de voz de la carpeta, sin lanzar nada');
r = c.ctx.nrRobot_({ action: 'stt_respaldo', n: 1 });
const idr = r.pedidos && r.pedidos[0].id;
ok(r.ok && /^nv\d+$/.test(idr || '') && c.gh[0].client_payload.tipo === 'nota' && c.gh[0].client_payload.drive === NOTA, '5 · stt_respaldo n=1 manda la última nota por el respaldo');
c.ctx.vvApi_({ verVideo: 'nota', llave: LLAVE, id: idr, texto: 'Buenas tardes, soy Ana', idioma: 'es', duracion: 12 });
r = c.ctx.nrRobot_({ action: 'stt_respaldo_estado', id: idr });
ok(r.ok && r.nota.estado === 'listo' && r.nota.texto === 'Buenas tardes, soy Ana' && r.nota.idioma === 'es' && r.nota.duracion_s === '12', '5 · stt_respaldo_estado devuelve el texto, el idioma y la duración');
ok(enCola(c).length === 0 && c.wa.filas.length === 1 && c.inbox.length === 0, '5 · lo del robot no entra a ninguna conversación ni a la cola de Alma');
ok(!c.ctx.nrRobot_({ action: 'stt_respaldo', archivo: FOTO }).ok, '5 · un archivo que no es una nota de voz de la carpeta, no');

/* 6 · Privado */
const wf = fs.readFileSync(path.join(__dirname, 'workflows', 'ver-video.yml'), 'utf8'), py = fs.readFileSync(path.join(__dirname, 'ver-video', 'ver_video.py'), 'utf8');
ok(/VV_TIPO: \$\{\{ github\.event\.client_payload\.tipo \|\| github\.event\.inputs\.tipo \}\}/.test(wf) && /\^\(vv\|nv\)\[0-9\]\{6,20\}\$/.test(wf) && /"\$VV_TIPO" != "nota"/.test(wf), '6 · el workflow toma el tipo por variable de entorno y valida el id y el tipo');
const fnNota = (py.split('\ndef nota(')[1] || '').split('\ndef ')[0];
ok(fnNota && /'verVideo': 'nota'/.test(fnNota) && !/(log|print)\([^)]*\btexto\b/.test(fnNota) && !/(log|print)\([^)]*segs\b(?!\))/.test(fnNota.replace(/len\(segs\)/g, '')), '6 · el script de la nota nunca imprime el texto');
const src = fs.readFileSync(path.join(DIR, 'notarespaldo.js'), 'utf8');
ok(!/console\.(log|error)\([^)]*texto/.test(src), '6 · el Hub no escribe el texto de la nota en los registros');

console.log(fallo ? 'Respaldo de notas de voz: FALLA' : 'Respaldo de notas de voz: OK');
process.exit(fallo);
