/* Casa: el puente a Google Home (apps-script/casa.js, trabajos/puente-casa/, alma/casa.html, la pantalla Casa del Kindle;
   #1132), con dobles de Google: sin internet, sin hojas reales y sin el puente de verdad. Revisa:
   1. una sola regla de frases: CASA_REGLAS_ del Hub es la misma que trabajos/puente-casa/frases.json, y sus ejemplos dan
      lo mismo en el Hub; la firma del Hub es la misma que la del puente (el vector de test_main.py);
   2. lista cerrada: un comando que no está en la hoja CASA no sale, y la frase que se firma es SIEMPRE la de la hoja
      (nunca la que llega en el pedido, en el chat ni en el Kindle); una frase prohibida no se puede guardar;
   3. solo el administrador principal: ver, guardar, probar, autorizar y la prueba de vida, sin sesión, con otro
      administrador o con alguien que no es administrador, no hacen nada (y no van al puente);
   4. el chat (casa_comando): solo con el principal, solo comandos de la lista; un texto libre no se manda;
   5. el Kindle: la pantalla Casa trae botones grandes con el boleto de botones de ese mismo Kindle, sin la frase; el
      mismo boleto no manda dos veces, el de otro Kindle no sirve y un Kindle que no aprobó el principal no tiene botones;
   6. la prueba de vida semanal va a /vida (nunca a /comando), los lunes desde las 10, una vez, y avisa a Juan una sola
      vez si la llave dejó de servir;
   7. ningún secreto escrito: ni en el puente, ni en el Hub, ni en la página, ni en la guía ni en el workflow; el puente
      lee sus llaves solo de Secret Manager;
   8. los dispositivos (casadispositivos.js, Ronda 6 · Casa C): se arman solos con los comandos de la hoja CASA (que no
      cambia: Alma sigue igual), cada orden sale SOLO de una plantilla con el nombre de la hoja y un número acotado y pasa
      las reglas, un nombre con palabra prohibida no se guarda, el estado se recuerda y se corrige con /estado (solo
      preguntas de plantilla, firmadas igual que en el puente), y sin /estado queda «sin confirmar»; los colores de la
      luz (Ronda 7): solo la paleta fija de 8 con la plantilla «pon {n} en {c}», por número, solo en una luz con color
      (Playroom Lights lo trae de fábrica, también en una hoja de antes sin la columna «color»).
   node .github/casa.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(f, 'utf8');
const PUENTE = path.join(RAIZ, 'trabajos', 'puente-casa');

const sacar = (archivo, nombres) => { const s = leer(path.join(DIR, archivo)); return nombres.map(n => {
  const m = s.match(new RegExp('function ' + n + '\\([^)]*\\) \\{[^\\n]*\\}\\n|function ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}')); if (!m) throw new Error('no encontré ' + n + ' en ' + archivo); return m[0]; }).join('\n'); };
const vars = (archivo, nombres) => { const s = leer(path.join(DIR, archivo)); return nombres.map(n => { const m = s.match(new RegExp('var ' + n + ' = [^\\n]*')); if (!m) throw new Error('no encontré ' + n + ' en ' + archivo); return m[0]; }).join('\n'); };
const TABLERO = sacar('tarjeta.js', ['tvTxt_', 'tvDia_', 'tvFecha_', 'tvSecreto_', 'tvTapar_', 'tvSinTel_']) + '\n' + sacar('tablero.js', ['tdTxt_']) + '\n'
  + vars('tarjeta.js', ['TV_DIAS_', 'TV_MESES_', 'TV_SECRETO_CAMPO_', 'TV_SECRETO_TEXTO_', 'TV_TEL_', 'TV_CORREO_']).replace(/, TV_LETRA_ = [^;]*;/, ';');
const PRINCIPAL = sacar('paraclaude.js', ['esAdminPrincipal_', 'paraClaudePrincipalSes_']) + '\n' + sacar('llaves.js', ['llavesAdmin_']) + '\n' + leer(path.join(DIR, 'puertaadmin.js'));

const JUAN = { email: 'juan@prueba.test', nombre: 'Juan', principal: true, alternos: [], tels: ['50255550101'] };
const ANA = { email: 'ana@prueba.test', nombre: 'Ana', principal: false, alternos: [], tels: ['50255550102'] };
const URL_P = 'https://puente-casa-abc123-uc.a.run.app', TOKEN_P = 'llave-de-prueba-' + 'x'.repeat(32);
const LISTA = [{ etiqueta: 'Luz', sala: 'Sala', frase: 'enciende la luz de la sala' }, { etiqueta: 'Apagar luz', sala: 'Sala', frase: 'apaga la luz de la sala' },
  { etiqueta: 'Ventilador', sala: 'Cuarto', frase: 'apaga el enchufe del ventilador' }];

function hojaDoble(cab) {
  const filas = [cab.slice()];
  const sh = {
    filas,
    getLastRow: () => filas.length,
    appendRow: r => { filas.push(r.slice()); },
    deleteRows: (i, n) => { filas.splice(i - 1, n); },
    getRange: (r, c, nr, nc) => ({
      getValues: () => { const out = []; for (let i = 0; i < (nr || 1); i++) { const row = filas[r - 1 + i] || []; out.push(Array.from({ length: nc || 1 }, (_, j) => row[c - 1 + j] === undefined ? '' : row[c - 1 + j])); } return out; },
      getDisplayValues() { return this.getValues().map(x => x.map(String)); },
      setValues: vs => { vs.forEach((row, i) => row.forEach((v, j) => { filas[r - 1 + i] = filas[r - 1 + i] || []; filas[r - 1 + i][c - 1 + j] = v; })); },
      clearContent: () => { for (let i = 0; i < nr; i++) if (filas[r - 1 + i]) filas[r - 1 + i] = filas[r - 1 + i].map(() => ''); }
    })
  };
  return sh;
}
function caja(o) {
  o = o || {};
  const props = Object.assign({}, o.props || {}), cache = {}, hojas = {}, red = [], avisos = [], log = [];
  let respuesta = o.respuesta || (() => ({ code: 200, body: { ok: true, resultado: 'hecho', respuesta: 'Encendiendo la luz.' } }));
  const ahora = o.ahora || Date.parse('2026-11-30T17:30:00Z');   // lunes 30-nov, 11:30 en Guatemala
  let tic = 0;
  const sha = s => Array.from(crypto.createHash('sha256').update(String(s), 'utf8').digest()).map(b => (b > 127 ? b - 256 : b));
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, JSON, Math, String, Number, Object, Array, RegExp, isFinite, parseInt, Boolean,
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(ahora); } static now() { return ahora + (tic++); } },   // cada llamada, 1 ms más (dos Kindle aprobados no comparten id)
    CFG: { TZ: 'America/Guatemala', TAB_LOG: 'ALMA_LOG' },
    Utilities: { getUuid: () => crypto.randomUUID(), computeDigest: (alg, s) => sha(s), DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeHmacSha256Signature: (v, k) => Array.from(crypto.createHmac('sha256', Buffer.from(String(k), 'utf8')).update(String(v), 'utf8').digest()).map(b => (b > 127 ? b - 256 : b)),
      formatDate: (d, tz, f) => { const g = new Date(new Date(d).getTime() - 6 * 3600e3), x = g.toISOString(); return f === 'u' ? String(g.getUTCDay() || 7) : f === 'H' ? String(g.getUTCHours()) : f === 'yyyy-MM-dd' ? x.slice(0, 10) : f === 'H:mm' ? x.slice(11, 16) : x.slice(0, 19).replace('T', ' '); } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, putAll: (m) => { Object.keys(m).forEach(k => { cache[k] = String(m[k]); }); }, remove: k => { delete cache[k]; } }) },
    hojaCrear_: (n, cab) => hojas[n] || (hojas[n] = hojaDoble(cab)),
    hoja_: () => ({ appendRow: r => log.push(r) }),
    celdaSegura_: x => x, celdaTexto_: x => { const t = String(x == null ? '' : x); return /^\s*[=+\-@]/.test(t) ? "'" + t : t; },
    uf_: (url, op) => { const b = JSON.parse(op.payload); red.push({ url, b }); const r = respuesta(url, b); return { getResponseCode: () => r.code, getContentText: () => JSON.stringify(r.body) }; },
    adminsOp_: () => o.admins || [JUAN, ANA],
    adminPorEmail_: e => { e = String(e || '').trim().toLowerCase(); return (o.admins || [JUAN, ANA]).find(a => a.email === e) || (e ? { email: e, nombre: e, tels: [], principal: false } : null); },
    vozWebAdmin_: () => null,
    pendAvisar_: (adm, t, op) => { avisos.push({ adm, t, op }); return true; },
    cupoCanal_: () => {}, cupoFuncion_: () => {},
    ContentService: { MimeType: { JAVASCRIPT: 'js' }, createTextOutput: t => ({ t, setMimeType(m) { this.m = m; return this; } }) },
    tvLugar_: n => String(n || '')
  };
  vm.createContext(ctx);
  vm.runInContext(TABLERO + '\n' + PRINCIPAL + '\n' + leer(path.join(DIR, 'horapantalla.js')) + '\n' + leer(path.join(DIR, 'kindle.js')) + '\n' + leer(path.join(DIR, 'kindlemusica.js')) + '\n' + leer(path.join(DIR, 'casa.js')) + '\n' + leer(path.join(DIR, 'casadispositivos.js')), ctx);
  Object.assign(ctx, { props, cache, hojas, red, avisos, log, ponerRespuesta: f => { respuesta = f; } });
  ctx.run = (src, extra) => { Object.assign(ctx, extra || {}); return vm.runInContext(src, ctx); };
  return ctx;
}
const SES = { email: 'juan@prueba.test' };
const api = (c, fn, ses, b) => c.run(fn + '(SES_, B_)', { SES_: ses, B_: b });
const listo = () => ({ props: { CASA_PUENTE_URL: URL_P, CASA_PUENTE_TOKEN: TOKEN_P } });
const conLista = (o) => { const c = caja(Object.assign(listo(), o || {})); const r = api(c, 'casaGuardarApi_', SES, { comandos: LISTA }); if (!r.ok) throw new Error('no guardó la lista: ' + r.error); return c; };
const firmaDe = (b) => crypto.createHmac('sha256', TOKEN_P).update(['v1', 'comando', b.ts, b.nonce, b.comando_id, b.sala, b.frase].join('\n'), 'utf8').digest('hex');

/* 1 · Una sola regla y una sola firma */
{ const j = JSON.parse(leer(path.join(PUENTE, 'frases.json'))), c = caja();
  const hub = c.run('CASA_REGLAS_');
  ok(JSON.stringify(hub.verbos) === JSON.stringify(j.verbos) && JSON.stringify(hub.prohibidas) === JSON.stringify(j.prohibidas) && hub.largo_min === j.largo_min && hub.largo_max === j.largo_max,
    '1 · CASA_REGLAS_ (Hub) es la misma copia que trabajos/puente-casa/frases.json (si cambias una, cambia la otra)');
  const malSi = j.ejemplos.si.filter(f => c.run('casaFraseMotivo_(F_)', { F_: f })), malNo = j.ejemplos.no.filter(f => !c.run('casaFraseMotivo_(F_)', { F_: f }));
  ok(!malSi.length && !malNo.length, '1 · los ejemplos de frases.json dan lo mismo en el Hub que en el puente' + (malSi.length ? ' (rechaza: ' + malSi.join(' · ') + ')' : '') + (malNo.length ? ' (deja pasar: ' + malNo.join(' · ') + ')' : ''));
  const t = leer(path.join(PUENTE, 'test_main.py')), v = (/^VECTOR_FIRMA = "([a-f0-9]{64})"/m.exec(t) || [])[1];
  const f = c.run('casaFirma_("clave-de-prueba", ["comando", 1700000000, "' + 'ab'.repeat(8) + '", "sala_luz_on", "Sala", "enciende la luz de la sala"])');
  ok(v && f === v, '1 · la firma del Hub (casaFirma_) es la misma que la del puente (VECTOR_FIRMA de test_main.py)'); }

/* 2 · Lista cerrada */
{ const c = conLista();
  const l = c.run('casaLeer_(true)');
  ok(l.length === 3 && l[0].comando_id === 'sala_luz' && l[2].comando_id === 'cuarto_ventilador', '2 · guardar arma un comando_id por sala y etiqueta (' + l.map(x => x.comando_id).join(', ') + ')');
  let r = api(c, 'casaComandoApi_', SES, { comando_id: 'no_existe', frase: 'enciende la luz de la sala' });
  ok(r.ok === false && /no está en la lista/.test(r.error) && !c.red.length, '2 · un comando que no está en la hoja CASA no sale (ni con una frase buena en el pedido)');
  r = api(c, 'casaComandoApi_', SES, { comando_id: 'sala_luz', frase: 'abre la puerta principal', sala: 'Todo' });
  const b = (c.red[0] || {}).b || {};
  ok(r.ok === true && c.red.length === 1 && c.red[0].url === URL_P + '/comando' && b.frase === 'enciende la luz de la sala' && b.sala === 'Sala', '2 · la frase que se firma es la de la hoja, nunca la que llega en el pedido');
  ok(b.firma === firmaDe(b) && /^[a-f0-9]{32}$/.test(b.nonce) && Math.abs(b.ts - Date.parse('2026-11-30T17:30:00Z') / 1000) < 2, '2 · el pedido lleva su hora, un número de un solo uso y la firma que revisa el puente');
  ok(JSON.stringify(c.red).indexOf(TOKEN_P) < 0, '2 · la llave del puente nunca viaja en el pedido');
  const reg = c.hojas.CASA_REGISTRO.filas;
  ok(reg.length === 2 && reg[1][1] === 'Juan' && reg[1][2] === 'app' && reg[1][3] === 'sala_luz' && reg[1][4] === 'hecho', '2 · queda en CASA_REGISTRO: quién, canal, comando y resultado');
  for (const [frase, que] of [['llama a mamá', 'una llamada'], ['abre la puerta principal', 'la puerta'], ['manda un mensaje a Pedro', 'un mensaje'], ['enciende la luz | rm', 'un signo raro'], ['qué hora es', 'una pregunta'], ['activa la alarma', 'la alarma']]) {
    const g = api(c, 'casaGuardarApi_', SES, { comandos: LISTA.concat([{ etiqueta: 'Otro', sala: 'Sala', frase }]) });
    ok(g.ok === false && c.run('casaLeer_(true)').length === 3, '2 · no se puede guardar una frase con ' + que + ' (y no se guarda nada de esa lista)');
  }
  const viejo = c.red.length; c.run('CacheService.getScriptCache().remove("casa_freno")');
  c.hojas.CASA.filas.push(['sala_libre', 'Libre', 'llama a mamá', 'Sala']); c.run('CacheService.getScriptCache().remove(CASA_CACHE_K_)');
  r = api(c, 'casaComandoApi_', SES, { comando_id: 'sala_libre' });
  ok(r.ok === false && c.red.length === viejo, '2 · una fila escrita a mano en la hoja con una frase prohibida tampoco sale');
  c.ponerRespuesta(() => ({ code: 503, body: { ok: false, error: 'sin_autorizar' } })); c.run('CacheService.getScriptCache().remove("casa_freno")');
  r = api(c, 'casaComandoApi_', SES, { comando_id: 'sala_luz' });
  ok(r.ok === false && /autorizar/.test(r.error), '2 · sin la cuenta de la casa autorizada lo dice en simple');
  const c2 = caja(); api(c2, 'casaGuardarApi_', SES, { comandos: LISTA });
  r = api(c2, 'casaComandoApi_', SES, { comando_id: 'sala_luz' });
  ok(r.ok === false && /Ajustes → Llaves/.test(r.error) && !c2.red.length, '2 · sin la dirección y la llave del puente no va a ningún lado');
  const c3 = caja({ props: { CASA_PUENTE_URL: 'https://otro-sitio.example.com', CASA_PUENTE_TOKEN: TOKEN_P } }); api(c3, 'casaGuardarApi_', SES, { comandos: LISTA });
  ok(api(c3, 'casaComandoApi_', SES, { comando_id: 'sala_luz' }).ok === false && !c3.red.length, '2 · una dirección que no es un puente-casa-….run.app no recibe la llave'); }

/* 3 · Solo el principal */
{ const c = conLista();
  for (const [ses, como] of [[null, 'sin sesión (la llave vieja del Hub o un robot)'], [{}, 'con una sesión sin correo'], [{ email: 'ana@prueba.test' }, 'con otro administrador'], [{ email: 'nadie@prueba.test' }, 'con alguien que no es administrador']]) {
    const res = ['casaListaApi_', 'casaGuardarApi_', 'casaComandoApi_', 'casaAutorizarApi_', 'casaVidaApi_'].map(fn => [fn, api(c, fn, ses, { comandos: [], comando_id: 'sala_luz' })]);
    ok(res.every(([, r]) => r.ok === false) && !c.red.length && c.run('casaLeer_(true)').length === 3, '3 · ' + como + ': no ve, no guarda, no prueba, no autoriza ni prueba la llave');
  }
  const a = api(c, 'casaAutorizarApi_', SES);
  const m = /^https:\/\/puente-casa-abc123-uc\.a\.run\.app\/autorizar\?p=(\d+)\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(a.url || '');
  ok(a.ok && m && crypto.createHmac('sha256', TOKEN_P).update(['v1', 'autorizar', m[1], m[2]].join('\n')).digest('hex') === m[3] && a.url.indexOf(TOKEN_P) < 0, '3 · el principal recibe el enlace a /autorizar firmado (con su hora), sin la llave');
  const robot = c.run('casaEstadoRobot_()');
  ok(robot.listo === true && robot.comandos === 3 && JSON.stringify(robot).indexOf(TOKEN_P) < 0 && JSON.stringify(robot).indexOf('run.app') < 0, '3 · el robot casa_estado dice si está listo y cuántos comandos hay, sin llave ni dirección');
  const cod = leer(path.join(DIR, 'Código.js'));
  ok(['casaLista\': return json_(casaListaApi_(ses))', 'casaGuardar\': return json_(casaGuardarApi_(ses, body))', 'casaComando\': return json_(casaComandoApi_(ses, body))', 'casaAutorizar\': return json_(casaAutorizarApi_(ses))', 'casaVida\': return json_(casaVidaApi_(ses))'].every(x => cod.indexOf("case '" + x) >= 0),
    '3 · el Hub pasa la sesión verificada a cada acción de Casa');
  const pag = leer(path.join(RAIZ, 'alma', 'casa.html')), ini = leer(path.join(RAIZ, 'alma', 'inicio.html'));
  ok(/session: ses/.test(pag) && !/localStorage|sessionStorage/.test(pag) && ['casaLista', 'casaGuardar', 'casaComando', 'casaAutorizar', 'casaVida'].every(x => pag.indexOf('pedir("' + x + '"') >= 0), '3 · alma/casa.html pide todo con la sesión y no guarda nada en el teléfono');
  ok(!/window\.open\(/.test(pag) && /x-safari-/.test(pag) && /id="c-ir"/.test(pag), '3b · Autorizar es un enlace que Juan toca (Safari en la app), nunca una ventana vacía que luego cambia de dirección (en la app dejaba la página en blanco)');
  ok(/pedir\("casaComando", \{ comando_id: f\.dataset\.id \}\)/.test(pag), '3 · «Probar» manda solo el comando_id (nunca la frase)');
  ok(/id="p-casa-f" hidden><a href="casa\.html"/.test(ini) && /\$\("p-casa-f"\)\.hidden = \$\("p-health-f"\)\.hidden/.test(ini), '3 · Ajustes → Casa, solo con el administrador principal'); }

/* 4 · El chat */
{ const c = conLista(), H = (adm, inp) => { c.run('CacheService.getScriptCache().remove("casa_freno")'); return c.run('casaHerramienta_(A_, I_)', { A_: adm, I_: inp }); };
  ok(H(ANA, { comando: 'luz sala' }).ok === false && !c.red.length, '4 · con otro administrador, casa_comando no hace nada');
  const lista = H(JUAN, {});
  ok(lista.ok && lista.comandos.length === 3 && !c.red.length, '4 · sin comando, la lista (no manda nada)');
  let r = H(JUAN, { comando: 'apaga todo y llama a Pedro' });
  ok(r.ok === false && r.opciones && !c.red.length, '4 · un texto libre que no es un comando de la lista no se manda (y dice cuáles hay)');
  r = H(JUAN, { comando: 'luz' });
  ok(r.ok === true && c.red.length === 1 && c.red[0].b.comando_id === 'sala_luz', '4 · «luz» es el botón «Luz» de la Sala');
  r = H(JUAN, { comando: 'ventilador' });
  ok(r.ok === true && c.red[1].b.frase === 'apaga el enchufe del ventilador', '4 · por la etiqueta, con la frase de la hoja');
  r = H(JUAN, { comando: 'sala' });
  ok(r.ok === false && /más de un/.test(r.error) && c.red.length === 2, '4 · si hay más de uno, pregunta cuál');
  const ag = leer(path.join(DIR, 'agente.js'));
  ok(/T\('casa_comando', '[^']+', \{ comando: s\('[^']+'\) \}\)/.test(ag) && /case 'casa_comando': \{ var rCa = casaHerramienta_\(adm, inp\);/.test(ag), '4 · la herramienta casa_comando del chat solo tiene «comando» y va a casaHerramienta_');
  const voz = leer(path.join(RAIZ, 'playbooks', 'alma.json'));
  ok(voz.indexOf('casa_comando') < 0, '4 · el prompt de voz de ElevenLabs no cambia (casa_comando vive solo en el chat)'); }

/* 5 · El Kindle */
{ const c = conLista(), LL = n => 'kdl_' + crypto.createHash('sha256').update('prueba-casa-' + n).digest('hex');
  const huella = l => crypto.createHash('sha256').update(l, 'utf8').digest('hex');
  const disp = (n, o) => Object.assign({ id: 'k' + n, nombre: 'Kindle ' + n, huella: huella(LL(n)), equipo: 'Kindle', creado: 1, vence: Date.parse('2027-02-01'), revocado: 0, por: 'juan@prueba.test' }, o || {});
  c.props.KINDLE_DISPOSITIVOS = JSON.stringify([disp(1), disp(2), disp(3, { por: 'ana@prueba.test' }), disp(4, { pantallas: ['alma', 'mi', 'hola', 'todo', 'musica'] })]);
  const pagina = (n, campos) => c.run('kdlPagina_(B_)', { B_: Object.assign({ op: 'ver', llave: LL(n), alto: '1024', ancho: '758' }, campos) });
  ok(/kindle\/\?ver=casa"/.test(pagina(1, { ver: 'menu' })) && />Casa</.test(pagina(1, { ver: 'menu' })), '5 · el menú del Kindle trae Casa');
  ok(!/ver=casa/.test(pagina(4, { ver: 'menu' })) && !/k-casa-/.test(pagina(4, { ver: 'casa' })), '5 · un Kindle aprobado antes de Casa no la ve hasta que Juan se la deja (Ajustes → Kindle)');
  const p = pagina(1, { ver: 'casa' });
  const bot = [...p.matchAll(/id="k-casa-(\d+)" href="https:\/\/hub\.spacioam\.com\/kindle\/\?ver=casa&amp;i=(\d+)&amp;t=([a-f0-9]{8})"/g)].map(m => ({ i: m[2], t: m[3] }));
  ok(bot.length === 3 && (p.match(/class="btn"/g) || []).length === 3 && /class="sec">Sala</.test(p) && /class="sec">Cuarto</.test(p), '5 · Casa: un botón grande por comando, agrupados por sala');
  ok(!/enciende la luz|apaga el enchufe/.test(p) && p.indexOf(LL(1)) < 0 && !/<script|on(click|load)=|javascript:/i.test(p), '5 · la pantalla no trae la frase, ni la llave, ni JavaScript');
  ok([...p.matchAll(/href="([^"]*)"/g)].every(m => /^https:\/\/hub\.spacioam\.com\/kindle\/(\?[a-z0-9=&;]*)?$/.test(m[1].replace(/&amp;/g, '&'))), '5 · todos los enlaces vuelven a hub.spacioam.com/kindle');
  const t1 = pagina(1, { ver: 'casa', i: bot[0].i, t: bot[0].t });
  ok(c.red.length === 1 && c.red[0].b.comando_id === 'sala_luz' && /Luz \(Sala\): Listo\./.test(t1), '5 · tocar un botón manda ese comando y lo dice arriba');
  c.run('CacheService.getScriptCache().remove("casa_freno")');
  const t2 = pagina(1, { ver: 'casa', i: bot[1].i, t: bot[0].t });
  ok(c.red.length === 1 && /ya se usó/.test(t2), '5 · el mismo boleto no manda dos veces (recargar o «atrás» no repite el comando)');
  ok(c.hojas.CASA_REGISTRO.filas[1][1] === 'Kindle · Kindle 1' && c.hojas.CASA_REGISTRO.filas[1][2] === 'kindle', '5 · el registro dice que fue el Kindle');
  const p2 = pagina(1, { ver: 'casa' }), t3 = (/&amp;t=([a-f0-9]{8})"/.exec(p2) || [])[1];
  c.run('CacheService.getScriptCache().remove("casa_freno")');
  pagina(2, { ver: 'casa', i: '0', t: t3 });
  ok(c.red.length === 1, '5 · el boleto de un Kindle no sirve en otro');
  pagina(1, { ver: 'casa', i: '9', t: t3 });
  ok(c.red.length === 1, '5 · un número de botón que la pantalla no mostró no manda nada');
  ok(/no la usa/.test(pagina(3, { ver: 'casa' })) && !/k-casa-/.test(pagina(3, { ver: 'casa' })), '5 · un Kindle que no aprobó el administrador principal de hoy no tiene botones');
  pagina(5, { ver: 'casa', i: '0', t: t3 });
  ok(c.red.length === 1, '5 · una llave que no es de un Kindle emparejado no manda nada');
  const js = leer(path.join(RAIZ, 'kindle', 'kindle.js'));
  ok(/q\('t'\) && q\('ver'\) === 'casa'\) history\.replaceState\(null, '', '\.\/\?ver=casa'\)/.test(js), '5 · después de un botón, la dirección vuelve a ?ver=casa'); }

/* 6 · La prueba de vida semanal */
{ const c = conLista(); c.ponerRespuesta(() => ({ code: 200, body: { ok: true, autorizado: false, error: 'llave_vencida' } }));
  ok(c.run('casaVidaSiToca_()') === true && c.red.length === 1 && c.red[0].url === URL_P + '/vida' && !('frase' in c.red[0].b) && !('comando_id' in c.red[0].b), '6 · el lunes desde las 10 va a /vida, sin frase ni comando');
  ok(c.avisos.length === 1 && c.avisos[0].adm.email === 'juan@prueba.test' && /dejó de servir/.test(c.avisos[0].t) && c.avisos[0].op.clasif.tipo === 'atencion', '6 · si la llave dejó de servir, se lo dice a Juan en Pendientes');
  ok(c.run('casaVidaSiToca_()') === false && c.red.length === 1, '6 · una sola vez el mismo día');
  c.props.CASA_VIDA_DIA = 'otro'; c.run('casaVidaSiToca_()');
  ok(c.avisos.length === 1, '6 · no repite el aviso mientras siga sin servir');
  c.ponerRespuesta(() => ({ code: 200, body: { ok: true, autorizado: true, error: '' } }));
  const v = api(c, 'casaVidaApi_', SES);
  ok(v.ok === true && !c.props.CASA_VIDA_AVISADO, '6 · «Probar la llave» con la llave buena: sirve, y el próximo fallo vuelve a avisar');
  const martes = caja(Object.assign(listo(), { ahora: Date.parse('2026-12-01T17:30:00Z') })), temprano = caja(Object.assign(listo(), { ahora: Date.parse('2026-11-30T14:30:00Z') })), sin = caja({});
  ok(martes.run('casaVidaSiToca_()') === false && temprano.run('casaVidaSiToca_()') === false && sin.run('casaVidaSiToca_()') === false && !martes.red.length && !temprano.red.length && !sin.red.length, '6 · ni otro día, ni antes de las 10, ni sin el puente configurado');
  const cod = leer(path.join(DIR, 'Código.js')), apr = cod.slice(cod.indexOf('function aprender() {'), cod.indexOf('if (!cupoPermite_(\'fondo\'))', cod.indexOf('function aprender() {')));
  ok(/try \{ casaVidaSiToca_\(\); \}/.test(apr), '6 · aprender() (cada hora) la corre antes de la pausa por cupo'); }

/* 7 · Ningún secreto escrito */
{ const MALOS = [/GOC[S]PX-[\w-]{10,}/, /1\/\/0[\w-]{20,}/, /ya29\.[\w-]{20,}/, /AIza[0-9A-Za-z_-]{30,}/, /-----BEGIN [A-Z ]*PRIVATE KEY/, /"client_secret"\s*:\s*"(?![^"]*prueba)[^"]{8,}"/, /client_secret=(?!\$|\{)[\w-]{8,}/];
  const archivos = fs.readdirSync(PUENTE).map(f => path.join(PUENTE, f)).concat([path.join(DIR, 'casa.js'), path.join(RAIZ, 'alma', 'casa.html'), path.join(RAIZ, 'docs', 'infra', 'puente-casa-setup.sh'), path.join(RAIZ, '.github', 'workflows', 'cloud-run-casa.yml')]);
  const con = archivos.filter(f => fs.existsSync(f) && fs.statSync(f).isFile()).filter(f => MALOS.some(re => re.test(leer(f))));
  ok(archivos.every(f => fs.existsSync(f)) && !con.length, '7 · ningún secreto escrito en el puente, el Hub, la página, la guía ni el workflow' + (con.length ? ': ' + con.map(f => path.relative(RAIZ, f)).join(', ') : ''));
  const py = leer(path.join(PUENTE, 'main.py'));
  ok(!/os\.environ(\.get)?\(["'](PUENTE_TOKEN|CASA_TOKEN|REFRESH|CLIENT_SECRET)/.test(py) && /def secreto\(clave\)/.test(py) && /secretmanager\.googleapis\.com/.test(py), '7 · el puente lee sus llaves solo de Secret Manager (ninguna en variables de entorno)');
  const wf = leer(path.join(RAIZ, '.github', 'workflows', 'cloud-run-casa.yml'));
  ok(!/--set-secrets|--update-secrets/.test(wf) && /--min-instances 0/.test(wf) && /--max-instances 1/.test(wf), '7 · el despliegue no pone secretos en el servicio, con min-instances 0 y una sola instancia');
  ok(/Dockerfile/.test(fs.readdirSync(PUENTE).join(' ')) && /^gassist-text==0\.1\.0$/m.test(leer(path.join(PUENTE, 'requirements.txt'))) && leer(path.join(PUENTE, 'requirements.txt')).split('\n').filter(l => l.trim() && !/^#/.test(l)).every(l => /^[\w.-]+==[\w.]+$/.test(l.trim())), '7 · requirements.txt con versiones fijas (gassist-text 0.1.0)'); }

/* 8 · Los dispositivos (casadispositivos.js) */
{ const COM = [['Juego', 'Luces del cuarto de juego: encender', 'enciende Luz Juego'], ['Juego', 'Luces del cuarto de juego: apagar', 'apaga Luz Juego'], ['Juego', 'Luces del cuarto de juego al 50 %', 'pon Luz Juego al 50 %'],
    ['Juego', 'Aire del cuarto de juego a 22°', 'pon Aire Uno a 22 grados'], ['Juego', 'Aire del cuarto de juego: apagar', 'apaga Aire Uno'], ['Entrada', 'Ventilador: encender', 'enciende Enchufe Ce'],
    ['Entrada', 'Ventilador: apagar', 'apaga Enchufe Ce'], ['Música', 'Poner música', 'pon música tranquila en Bocinas'], ['Música', 'Pausar', 'pausa la música en Bocinas'],
    ['Música', 'Subir volumen', 'sube el volumen de Bocinas'], ['Música', 'Parar toda la casa', 'para la música en Toda Casa']].map(([sala, etiqueta, frase]) => ({ sala, etiqueta, frase }));
  const c = caja(listo()); api(c, 'casaGuardarApi_', SES, { comandos: COM });
  const d = c.run('casaDispLeer_(true)'), por = id => d.find(x => x.id === id) || {};
  ok(d.length === 5 && c.hojas.CASA_DISPOSITIVOS.filas.length === 6 && JSON.stringify(d.map(x => [x.nombre, x.tipo, x.sala, x.etiqueta])) === JSON.stringify([['Luz Juego', 'luz', 'Juego', 'Luces del cuarto de juego'], ['Aire Uno', 'aire', 'Juego', 'Aire del cuarto de juego'],
    ['Enchufe Ce', 'enchufe', 'Entrada', 'Ventilador'], ['Bocinas', 'musica', 'Música', 'Bocinas'], ['Toda Casa', 'musica', 'Música', 'Toda la casa']]) && d[0].regulable && d[4].toda && !d[3].toda,
    '8 · la primera vez, los dispositivos se arman solos con las frases de la hoja CASA (luz con brillo, aire, enchufe, música y toda la casa): ' + d.map(x => x.id).join(', '));
  ok(c.run('casaLeer_(true)').length === COM.length && c.run('casaHerramienta_(J_, { comando: "ventilador encender" })', { J_: JUAN }).ok === true, '8 · la hoja CASA no cambia: Alma (casa_comando) sigue con sus comandos');
  const frases = [], manda = (id, l) => { c.run('CacheService.getScriptCache().remove("casa_freno")'); const n = c.red.length, r = c.run('casaDispEjecutar_("Juan", "kindle", I_, L_)', { I_: id, L_: l }); if (c.red.length > n) frases.push(c.red[c.red.length - 1].b.frase); return r; };
  const ids = d.map(x => x.id);
  manda(ids[0], 'e'); manda(ids[0], 's'); manda(ids[0], 'a'); manda(ids[1], 'e'); manda(ids[1], 's'); manda(ids[1], 'm'); manda(ids[1], 'm'); manda(ids[2], 'e'); manda(ids[3], 'z'); manda(ids[3], 'r'); manda(ids[3], 's'); manda(ids[4], 'x');
  ok(JSON.stringify(frases) === JSON.stringify(['enciende Luz Juego', 'pon Luz Juego al 60 %', 'apaga Luz Juego', 'enciende Aire Uno', 'pon Aire Uno a 23 grados', 'pon Aire Uno a 22 grados', 'pon Aire Uno a 21 grados', 'enciende Enchufe Ce',
    'pausa la música en Bocinas', 'reanuda la música en Bocinas', 'pon el volumen de Bocinas al 40 %', 'para la música en Toda Casa']) && frases.every(f => !c.run('casaFraseMotivo_(F_)', { F_: f })),
    '8 · cada orden sale SOLO de su plantilla (encender, apagar, brillo, temperatura, volumen, pausa, seguir, parar) y pasa las reglas: ' + frases.length + ' frases');
  const dv = c.red.filter(r => /^dv_/.test(r.b.comando_id));
  ok(dv.length === 12 && dv.every(r => r.url === URL_P + '/comando' && r.b.firma === firmaDe(r.b) && /^dv_[a-z0-9_]+$/.test(r.b.comando_id)) && c.hojas.CASA_REGISTRO.filas.filter(f => /^dv_/.test(f[3])).length === 12, '8 · van firmadas al puente como cualquier comando y quedan en CASA_REGISTRO');
  const e = c.run('casaDispEstados_()');
  ok(e[ids[0]].on === false && e[ids[0]].brillo === 60 && e[ids[1]].on === true && e[ids[1]].temp === 21 && e[ids[3]].on === false && e[ids[3]].vol === 40 && e[ids[0]].conf === false && !e[ids[0]].pend, '8 · el estado se recuerda por dispositivo (prendido, brillo, temperatura, volumen; «parar toda la casa» deja la música en pausa), sin confirmar y sin orden en camino');
  const n0 = c.red.length;
  ok(manda(ids[0], 'x').ok === false && manda(ids[2], 's').ok === false && manda('no_existe', 'e').ok === false && c.red.length === n0, '8 · un control que no es del dispositivo, o un dispositivo que no está, no mandan nada');
  c.run('casaDispEstadoPoner_({ ' + ids[0] + ': { brillo: 100 } })'); manda(ids[0], 's');
  ok(frases[frases.length - 1] === 'pon Luz Juego al 100 %', '8 · el brillo no pasa de 100 (ni el aire de 16 a 30)');
  c.ponerRespuesta(() => ({ code: 200, body: { ok: true, resultado: 'no_cumplido', respuesta: 'No encontré ese dispositivo.' } }));
  const nc = manda(ids[2], 'a'), en = c.run('casaDispEstados_()')[ids[2]];
  ok(nc.ok && nc.resultado === 'no_cumplido' && en.on === true && en.err === 'no pudo' && !en.pend, '8 · si el Asistente dijo que no pudo, el estado no cambia y la tarjeta dirá «No respondió»');
  c.ponerRespuesta(() => ({ code: 200, body: { ok: true, resultado: 'hecho', respuesta: 'Listo.' } }));
  c.cache.casa_freno = '1'; const fr = c.run('casaDispEjecutar_("Juan", "kindle", I_, "a")', { I_: ids[2] }), ef = c.run('casaDispEstados_()')[ids[2]];
  ok(fr.ok === false && /un segundo/.test(fr.error) && !ef.pend && ef.err === 'no pudo', '8 · con el freno de 1 s no sale nada y no queda «Prendiendo…» colgado');
  delete c.cache.casa_freno;
  /* Nombres que no se pueden guardar */
  for (const [nombre, que] of [['Puerta principal', 'puerta'], ['Luz; llama a mamá', 'signos raros'], ['Cámara sala', 'cámara'], ['X', 'muy corto']]) {
    const g = c.run('casaDispGuardarRobot_(B_)', { B_: { dispositivos: d.concat([{ nombre, etiqueta: 'Otro', sala: 'Sala', tipo: 'luz' }]) } });
    ok(g.ok === false && c.run('casaDispLeer_(true)').length === 5, '8 · no se guarda un dispositivo con ' + que + ' en el nombre (y no se guarda nada de esa lista)');
  }
  ok(c.run('casaDispGuardarRobot_(B_)', { B_: { dispositivos: [{ nombre: 'Luz Nueva', etiqueta: 'Luz', sala: 'Sala', tipo: 'ventana' }] } }).ok === false, '8 · un tipo que no es luz, aire, música ni enchufe no se guarda');
  /* El estado real: /estado solo con preguntas de plantilla, firmadas; sin /estado queda «sin confirmar» */
  c.ponerRespuesta((url) => (/\/estado$/.test(url) ? { code: 404, body: { ok: false, error: 'ruta' } } : { code: 200, body: { ok: true, resultado: 'hecho' } }));
  const vis = [ids[0], ids[1]], nr = c.red.length;
  ok(c.run('casaDispRevisarToca_(V_)', { V_: vis }) === false, '8 · a un dispositivo que acaba de recibir una orden se le deja medio minuto antes de preguntar');
  c.run('casaDispEstadoPoner_(C_)', { C_: { [ids[0]]: { t: 1 }, [ids[1]]: { t: 1 } } });
  ok(c.run('casaDispRevisarToca_(V_)', { V_: vis }) === true, '8 · con el estado sin confirmar, el Hub pide corregirlo');
  const s1 = c.run('casaDispRevisar_(V_, false)', { V_: vis });
  ok(s1.ok && s1.sin_estado && c.red.length === nr + 1 && c.cache.casa_sin_estado && c.run('casaDispRevisarToca_(V_)', { V_: vis }) === false && c.run('casaDispRevisar_(V_, false)', { V_: vis }).sin_estado && c.red.length === nr + 1,
    '8 · un puente sin /estado (404): queda el estado recordado «sin confirmar» y no se vuelve a preguntar en 6 h');
  delete c.cache.casa_sin_estado; delete c.cache.casa_rev; delete c.cache.casa_rev_f;
  c.ponerRespuesta((url) => (/\/estado$/.test(url) ? { code: 200, body: { ok: true, respuestas: [{ id: ids[0], encendido: true, brillo: 30, temperatura: null }, { id: ids[1], encendido: false, temperatura: 24 }, { id: 'otro', encendido: true }] } } : { code: 200, body: { ok: true, resultado: 'hecho' } }));
  const s2 = c.run('casaDispRevisar_(V_, true)', { V_: vis.concat([ids[3]]) }), pq = c.red[c.red.length - 1].b, e2 = c.run('casaDispEstados_()');
  const fq = crypto.createHmac('sha256', TOKEN_P).update(['v1', 'consulta', pq.ts, pq.nonce].concat(...pq.preguntas.map(q => [q.id, q.nombre, q.pregunta])).join('\n'), 'utf8').digest('hex');
  ok(s2.ok && s2.cambio && c.red[c.red.length - 1].url === URL_P + '/estado' && JSON.stringify(pq.preguntas) === JSON.stringify([{ id: ids[0], nombre: 'Luz Juego', pregunta: 'encendida' }, { id: ids[1], nombre: 'Aire Uno', pregunta: 'temperatura' }]) && pq.firma === fq && !('frase' in pq),
    '8 · «Actualizar» va a /estado solo con id, nombre y la pregunta de plantilla de los que se ven (la música no se pregunta), firmado como lo revisa el puente');
  ok(e2[ids[0]].on === true && e2[ids[0]].brillo === 30 && e2[ids[0]].conf === true && e2[ids[1]].on === false && e2[ids[1]].temp === 24 && !e2.otro, '8 · lo que dijo Google corrige el estado y queda confirmado (lo de un id que no se preguntó no entra)');
  ok(c.run('casaDispRevisarToca_(V_)', { V_: vis }) === false && c.run('casaDispRevisar_(V_, false)', { V_: vis }).espera === true, '8 · recién confirmado (o preguntado hace menos de 2 min) no se vuelve a preguntar');
  const t = leer(path.join(PUENTE, 'test_main.py')), v = (/^VECTOR_CONSULTA_FIRMA = "([a-f0-9]{64})"/m.exec(t) || [])[1];
  ok(v && c.run('casaFirma_("clave-de-prueba", ["consulta", 1700000000, "' + 'cd'.repeat(8) + '", "luces_juego", "Luces de Juego", "encendida", "aire_juego", "Aire Juego", "temperatura"])') === v, '8 · la firma de /estado del Hub es la misma que la del puente (VECTOR_CONSULTA_FIRMA de test_main.py)');
  const py = leer(path.join(PUENTE, 'main.py')), q = JSON.stringify(c.run('CASA_PREGUNTAS_'));
  ok(Object.values(JSON.parse(q)).every(p => new RegExp('"' + p + '": "¿').test(py)) && /CASA_NOMBRE_RX_ = \/\^\[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ \.'\\-\]\{2,40\}\$\/;/.test(leer(path.join(DIR, 'casadispositivos.js'))) && /NOMBRE_RX = re\.compile\(r"\^\[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ \.'-\]\{2,40\}\$"\)/.test(py),
    '8 · las preguntas del Hub existen en el puente (PREGUNTAS) y el nombre se revisa igual en los dos');
  const cod = leer(path.join(DIR, 'Código.js'));
  ok(/case 'casa_dispositivos': return json_\(casaDispRobot_\(\)\);/.test(cod) && /case 'casa_dispositivos_guardar': return json_\(casaDispGuardarRobot_\(body\)\);/.test(cod), '8 · el robot lee (casa_dispositivos) y guarda (casa_dispositivos_guardar) la lista con las mismas reglas'); }

/* 8 · Colores de la luz (Ronda 7): paleta fija, plantilla fija, por número; Playroom Lights de fábrica */
{ const COM = [['Playroom', 'Luces del Playroom: encender', 'enciende Playroom Lights'], ['Playroom', 'Luces del Playroom: apagar', 'apaga Playroom Lights'],
    ['Playroom', 'Luces del Playroom al 50 %', 'pon Playroom Lights al 50 %'], ['Sala', 'Lámpara: encender', 'enciende Luz Dos'], ['Sala', 'Lámpara en rojo', 'pon Luz Dos en rojo'],
    ['Sala', 'Foco: encender', 'enciende Luz Tres'], ['Sala', 'Foco: apagar', 'apaga Luz Tres']].map(([sala, etiqueta, frase]) => ({ sala, etiqueta, frase }));
  const c = caja(listo()); api(c, 'casaGuardarApi_', SES, { comandos: COM });
  const pal = c.run('CASA_COLORES_'), d = c.run('casaDispLeer_(true)'), h = c.hojas.CASA_DISPOSITIVOS.filas;
  ok(pal.length === 8 && JSON.stringify(pal.map(x => x.frase)) === JSON.stringify(['blanco cálido', 'blanco frío', 'amarillo', 'naranja', 'rojo', 'rosa', 'morado', 'azul']) && new Set(pal.map(x => x.gris)).size === 8
    && pal.every(x => x.gris % 17 === 0 && x.gris >= 0 && x.gris <= 255) && c.run('CASA_PLANTILLAS_.color') === 'pon {n} en {c}',
    '8 · la paleta fija tiene 8 colores en español, cada uno con un gris distinto de los 16 del Kindle, y una sola plantilla: «pon {n} en {c}»');
  ok(JSON.stringify(d.map(x => [x.nombre, x.tipo, !!x.regulable, !!x.color, x.etiqueta])) === JSON.stringify([['Playroom Lights', 'luz', true, true, 'Luces del Playroom'], ['Luz Dos', 'luz', false, true, 'Lámpara'], ['Luz Tres', 'luz', false, false, 'Foco']])
    && h[0][9] === 'color' && h[1][9] === 'si' && h[3][9] === '',
    '8 · la semilla: Playroom Lights trae color de fábrica, «pon X en rojo» también marca color, y la hoja guarda la columna «color»');
  ok(c.run('casaDispControles_(D_)', { D_: d[0] }).join('') === 'eamsc' && c.run('casaDispControles_(D_)', { D_: d[1] }).join('') === 'eac' && c.run('casaDispControles_(D_)', { D_: d[2] }).join('') === 'ea',
    '8 · solo una luz con color tiene el control «c»');
  const frases = [], manda = (id, l) => { c.run('CacheService.getScriptCache().remove("casa_freno")'); const n = c.red.length, r = c.run('casaDispEjecutar_("Juan", "kindle", I_, L_)', { I_: id, L_: l }); if (c.red.length > n) frases.push(c.red[c.red.length - 1].b.frase); return r; };
  const r4 = manda(d[0].id, 'c4'), e4 = c.run('casaDispEstados_()')[d[0].id];
  ok(r4.ok && r4.control === 'color' && r4.valor === 4 && r4.color === 'Rojo' && frases[0] === 'pon Playroom Lights en rojo' && e4.color === 4 && e4.on === true && !e4.pend && e4.conf === false,
    '8 · «c4» manda «pon Playroom Lights en rojo» y el estado recuerda el color 4 (prendida, sin confirmar)');
  for (let k = 0; k < 8; k++) manda(d[0].id, 'c' + k);
  ok(JSON.stringify(frases.slice(1)) === JSON.stringify(pal.map(x => 'pon Playroom Lights en ' + x.frase)) && frases.every(f => !c.run('casaFraseMotivo_(F_)', { F_: f })) && c.red.slice(-8).every(r => r.b.firma === firmaDe(r.b)),
    '8 · los 8 colores salen de la plantilla con la frase de la paleta, pasan las reglas y van firmados');
  const n0 = c.red.length;
  ok(['c8', 'c', 'cc', 'c-1', 'c44', 'rojo'].every(l => manda(d[0].id, l).ok === false) && manda(d[2].id, 'c0').ok === false && c.red.length === n0,
    '8 · un color fuera de la paleta (c8), sin número, en texto o en una luz sin color no manda nada');
  c.run('casaDispGuardarRobot_(B_)', { B_: { dispositivos: [{ nombre: 'Luz Tres', etiqueta: 'Foco', sala: 'Sala', tipo: 'luz', color: 'si' }, { nombre: 'Aire Uno', etiqueta: 'Aire', sala: 'Sala', tipo: 'aire', color: 'si' }] } });
  const g = c.run('casaDispRobot_()');
  ok(g.dispositivos[0].color === true && g.dispositivos[1].color === false && JSON.stringify(g.colores) === JSON.stringify(pal.map(x => x.etiqueta)),
    '8 · casa_dispositivos_guardar marca el color con «color»: «si» (solo en una luz) y casa_dispositivos dice la paleta');
  /* Una hoja de antes (sin la columna «color»): Playroom Lights la trae en sí; al guardar, la hoja recibe la columna */
  const v = caja(listo()), hv = v.run('casaDispHoja_()');
  hv.filas.length = 0; hv.filas.push(['id', 'nombre', 'etiqueta', 'sala', 'tipo', 'regulable', 'toda', 'actualizado', 'por']);
  hv.filas.push(['luces_playroom', 'Playroom Lights', 'Luces del Playroom', 'Playroom', 'luz', 'si', '', '2026-11-29 10:00', 'Juan'], ['foco', 'Luz Tres', 'Foco', 'Sala', 'luz', '', '', '2026-11-29 10:00', 'Juan']);
  const dv = v.run('casaDispLeer_(true)');
  ok(dv.length === 2 && dv[0].color === true && dv[1].color === false, '8 · en una hoja de antes, sin la columna «color», Playroom Lights cambia de color de fábrica (y las demás no)');
  v.run('casaDispEscribir_(L_, "prueba")', { L_: dv });
  ok(hv.filas[0][9] === 'color' && hv.filas[1][9] === 'si' && hv.filas[2][9] === '', '8 · al guardar, la hoja de antes recibe la columna «color»'); }

process.exit(fallo);
