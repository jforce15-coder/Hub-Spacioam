/* Al instante (Juan, 24-dic-2026: «Implementemos esto», los 4 trucos de Instagram; Decisión 195 (docs/decisiones/195-al-instante.md)).
   Con dobles, sin red ni navegador, una función por truco:
     1. LA FOTO BORROSA: el Hub manda con el texto la copia diminuta de cada foto de Alma (fotoborrosa.js), una vez por foto, y si
        Drive falla el chat sale igual; el chat la pinta con SAFotos.fundir; las 3 fotos del bento traen la suya en index.html.
     2. LA ÚLTIMA PANTALLA: SACopia.proyectos guarda números y forma, ni un nombre ni una pregunta; proyectos.html la pinta primero.
     3. TOCAR SIN ESPERAR: ALMA.toque es la única puerta; lo que no se deshace (mensajes, pagos, borrar, permisos, códigos) se
        niega; lo de una conversación de huésped nunca queda en el teléfono; un no vuelve el botón; el Hub no hace dos veces un cid.
     4. SUBIR MIENTRAS ESCRIBE: lo elegido se sube privado; el enlace se abre solo al mandar; la ✕ bota esa subida y solo esa.
   node .github/al-instante.js            revisa
   node .github/al-instante.js --fotos    dice cómo regenerar las copias del bento */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..'), leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
if (process.argv.includes('--fotos')) { console.log('python3 con Pillow: abre assets/hub-<hoy|reviews|mi>-v2.jpg, thumbnail((16, 16)), guarda WEBP quality=40 method=6, y pega el base64 en .bor-<nombre> (index.html, <style id="sa-borrosas">).'); process.exit(0); }
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const espera = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r)); };
const cache = () => { const d = {}; return { d, get: k => (k in d ? d[k] : null), put: (k, v) => { d[k] = v; }, remove: k => { delete d[k]; }, getAll: ks => { const o = {}; ks.forEach(k => { if (k in d) o[k] = d[k]; }); return o; } }; };
const hub = (archivos, extra) => { const c = vm.createContext(Object.assign({ console: { log() {}, error() {} } }, extra)); archivos.forEach(f => vm.runInContext(leer('apps-script/' + f), c, { filename: f })); return c; };

(async () => {
  /* ── 1 · La foto borrosa ── */
  {
    const C = cache(), pedidas = []; let http = 200, bytes = 300;
    const X = hub(['fotoborrosa.js'], { CacheService: { getScriptCache: () => C }, ScriptApp: { getOAuthToken: () => 't' }, Utilities: { base64Encode: b => Buffer.from(b).toString('base64') },
      ufAll_: l => l.map(p => { pedidas.push(p.url); return { getResponseCode: () => http, getBlob: () => ({ getContentType: () => 'image/jpeg', getBytes: () => new Array(bytes).fill(1) }) }; }) });
    const A = 'FOTO_INVENTADA_1', B = 'FOTO_INVENTADA_2', T = '[[fotos]]\nSala | ' + A + '\nCocina | ' + B + '\n[[/fotos]]';
    const L = X.fotoBorrosaPoner_([{ de: 'alma', texto: 'Listo\n' + T }, { de: 'yo', texto: T }, { de: 'alma', texto: 'sin fotos' }]);
    ok(/^data:image\/jpeg;base64,/.test(L[0].borrosas[A]) && L[0].borrosas[B] && !L[1].borrosas && !('borrosas' in L[2]) && L.every(m => !('_fb' in m)), '1 · con el texto viaja la copia diminuta de cada foto de Alma, nunca de lo que escribe una persona');
    ok(pedidas.length === 2 && pedidas.every(u => /&sz=w16$/.test(u)), '1 · son de 16 px y se piden juntas');
    X.fotoBorrosaPoner_([{ de: 'alma', texto: T }]); ok(pedidas.length === 2, '1 · la segunda vez salen de la caché: Drive no se vuelve a pedir');
    http = 500; const M = X.fotoBorrosaPoner_([{ de: 'alma', texto: '[[fotos]]\nx | OTRA_INVENTADA_3\n[[/fotos]]' }]); ok(M.length === 1 && !M[0].borrosas, '1 · si Drive falla, el mensaje sale igual, sin ella');
    http = 200; bytes = 5000; ok(!X.fotoBorrosaPoner_([{ de: 'alma', texto: '[[fotos]]\nx | GRANDE_INVENTADA\n[[/fotos]]' }])[0].borrosas, '1 · una copia que no es diminuta no viaja');
    bytes = 300; ok(X.fotoBorrosaRespuesta_({ alma: { texto: T } }).alma.borrosas[A], '1 · la respuesta en vivo también las trae');
    const CH = leer('apps-script/chat.js');
    ok(/fotoBorrosaPoner_\(p\.mensajes\)/.test(CH) && /fotoBorrosaRespuesta_\(r\)/.test(CH), '1 · el historial (chatHilo_) y la respuesta (chatConZona_) pasan por ahí');
    const S = leer('js/sa-chat.js');
    ok(/SAFotos\.fundir\(im, f\.src, \(\(meta && meta\.borrosas\)/.test(S) && /"borrosas"\]\.forEach/.test(S) && /borrosas: r\.alma\.borrosas/.test(S), '1 · la galería del chat pinta la borrosa y funde la de verdad (SAFotos.fundir)');
    /* SAFotos.fundir con un DOM de mentira */
    const nodo = () => ({ style: {}, hijos: [], oyen: {}, appendChild(x) { this.hijos.push(x); }, addEventListener(k, f) { this.oyen[k] = f; }, complete: false, naturalWidth: 0 });
    const w = { document: { createElement: nodo, addEventListener() {} }, setTimeout() {}, matchMedia: () => ({ matches: false }) }; w.window = w; vm.runInContext(leer('js/sa-fotos.js'), vm.createContext(w));
    const im = nodo(), caja = w.SAFotos.fundir(im, 'https://x/f', 'data:image/webp;base64,UklGRg==');
    ok(/UklGRg/.test(caja.style.backgroundImage) && im.style.opacity === '0' && im.src === 'https://x/f', '1 · fundir: la borrosa se ve ya y la de verdad se pide enseguida');
    im.oyen.load(); ok(im.style.opacity === '' && /opacity/.test(im.style.transition), '1 · fundir: al llegar, aparece encima con un fundido');
    im.oyen.transitionend(); ok(!caja.style.backgroundImage && /\.sa-chat-fotos-item \.sa-funde\{ border-radius:14px/.test(leer('ds/chat.css')), '1 · fundir: después, la borrosa se va (no asoma por el borde) y tiene las mismas esquinas');
    const im2 = nodo(); w.SAFotos.fundir(im2, 'https://x/f', 'javascript:alert(1)'); ok(im2.style.opacity !== '0' && im2.src, '1 · fundir: sin copia válida, la foto sale directo (nunca queda escondida)');
    const H = leer('index.html');
    ['hoy', 'reviews', 'mi'].forEach(k => { const m = new RegExp('\\.bor-' + k + ' \\{ background-image:url\\("(data:image/webp;base64,[^"]+)"').exec(H); ok(m && m[1].length < 400 && (H.match(new RegExp('[" ]bor-' + k + '[" ]', 'g')) || []).length >= 2, '1 · la foto «' + k + '» del bento trae su copia (< 400 letras), en el cascarón y en React'); });
  }
  /* ── 2 · La última pantalla ── */
  {
    const ls = {}, w = { localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = v; } } }; w.window = w; vm.runInContext(leer('js/sa-copia.js'), vm.createContext(w));
    const r = { ok: true, cuentas: { decidir: 2, te_esperan: 2, mas_viejo: { nombre: 'Secreto' } }, tarjetas: [{ id: 'x1', rid: 'pj:x1', tipo: 'decidir', dias: 3, nombre: 'Secreto', pasa: 'Secreto', preguntas: [{ p: 'Secreto' }], donde: [{ url: 'https://secreto' }] }, { tipo: '<b>', dias: 1 }] };
    w.SACopia.guardar('sa_foto:alma:1:proyectos:bot@x', 'proyectos', r); const g = ls['sa_foto:alma:1:proyectos:bot@x'], f = w.SACopia.leer('sa_foto:alma:1:proyectos:bot@x');
    ok(f && f.datos.cuentas.decidir === 2 && f.datos.tarjetas.length === 1 && f.datos.tarjetas[0].dias === 3 && !/secreto|x1/i.test(g), '2 · SACopia.proyectos: números, tipo y días; ni nombres, ni preguntas, ni enlaces, ni ids');
    const P = leer('alma/proyectos.html'), iC = P.lastIndexOf('pintarCopia();'), iG = P.lastIndexOf('  cargar();');
    ok(iC > 0 && iG > iC && /SACopia\.guardar\(k, "proyectos", DATOS\)/.test(P) && /b\.disabled = true; \}\);/.test(P) && /actualizando…/.test(P), '2 · proyectos.html pinta la copia antes de pedir, lo dice («actualizando…») y no deja tocarla');
  }
  /* ── 3 · Tocar sin esperar ── */
  {
    const CLI = leer('js/alma-client.js');
    const mundo = responde => {
      const ls = {}, timers = [], fetches = [], w = { console, JSON, Math, Date, Object, Array, String, Number, RegExp, Promise, Error, TypeError, AbortController, atob: s => Buffer.from(s, 'base64').toString('binary'),
        localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; } }, navigator: { onLine: true }, document: { hidden: false, addEventListener() {} }, addEventListener() {},
        setTimeout: f => { timers.push(f); return timers.length; }, clearTimeout() {}, SAAuth: { session: () => Buffer.from(JSON.stringify({ e: 'bot@x' })).toString('base64') + '.f', checkResponse: r => r },
        fetch: (u, op) => { const b = JSON.parse(op.body); fetches.push(b); const r = responde(b); return r === 'red' ? Promise.reject(new TypeError('sin red')) : Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(r)) }); } };
      w.window = w; vm.runInContext(CLI, vm.createContext(w)); const correr = async n => { for (let i = 0; i < (n || 4); i++) { timers.splice(0).forEach(f => f()); await espera(); } };
      return { A: w.ALMA, ls, fetches, correr };
    };
    let red = false, m = mundo(() => (red ? { ok: true } : 'red')), v = [], l = 0;
    ok(m.A.toque('pendienteHecho', { id: 'mp:1' }, { volver: e => { v.push(e); }, listo: () => l++ }) === true && m.A.cola.pendientes('pendienteHecho').length === 1, '3 · «Ya lo hice» se toma en el acto y queda en el teléfono');
    m.A.toque('pendienteHecho', { id: 'mp:1' }, {}); ok(m.A.cola.pendientes().length === 1, '3 · doble toque: uno solo');
    await m.correr(); ok(!v.length && m.A.cola.pendientes().length === 1, '3 · sin señal no se pierde ni vuelve el botón');
    red = true; m.A.cola.vaciar(); await m.correr(); const cids = m.fetches.map(f => f.cid);
    ok(m.A.cola.pendientes().length === 0 && l === 1 && cids.length >= 2 && new Set(cids).size === 1, '3 · al volver la señal sale, siempre con el mismo cid');
    m = mundo(() => ({ ok: false, definitivo: true, error: 'no existe' })); v = []; m.A.toque('pendienteResolver', { id: 'pj:1' }, { volver: e => { v.push(e); } }); await m.correr();
    ok(v[0] === 'no existe' && !m.A.cola.pendientes().length && !m.A.cola.noLlego().length, '3 · si el Hub dice que no, el botón vuelve con el porqué, una vez');
    m = mundo(() => ({ ok: false, definitivo: true, error: 'no existe' })); m.A.toque('pendienteResolver', { id: 'pj:1' }, { titulo: 'Ya está', volver: () => false }); await m.correr(); ok(m.A.cola.noLlego().length === 1, '3 · si esa pantalla no lo dice (false), queda para el aviso del inicio');
    m = mundo(() => 'red'); v = []; m.A.toque('bandeja', { op: 'resolver', convs: ['wa:50200000000'] }, { volver: e => { v.push(e); } }); await m.correr();
    ok(v.length === 1 && /quedó como estaba/.test(v[0]) && !/50200000000/.test(JSON.stringify(m.ls)), '3 · lo de una conversación de huésped no se guarda en el teléfono: sin señal vuelve y lo dice');
    m = mundo(() => ({ ok: true })); const no = [['bandeja', { op: 'responder' }], ['bandeja', { op: 'decision' }], ['responder', {}], ['unirPr', {}], ['pendienteResponder', {}], ['codigoLiberar', {}], ['mejoraEliminar', {}], ['llaveGuardar', {}]];
    ok(no.every(x => m.A.toque(x[0], x[1], {}) === false) && !m.fetches.length, '3 · mensajes, decisiones, unir, borrar, códigos y llaves NO entran: esperan al servidor');
    const tomadas = (/TOQUE_COLA = (\{[^}]*\}), TOQUE_DIRECTO = (\{[^}]*\})/.exec(CLI) || []).slice(1).join(' ');
    ok(tomadas === "{ pendienteHecho: 1, pendienteResolver: 1 } { 'bandeja:resolver': 1, 'bandeja:posponer': 1, 'bandeja:carpeta': 1 }", '3 · la lista de toques es esta y nada más (si sumas uno, que se pueda deshacer y que el Hub lo reciba por toqueUnaVez_)');
    /* El Hub */
    const C = cache(); let hechas = 0, act = 0; const X = hub(['toque.js'], { CacheService: { getScriptCache: () => C }, microLeer_: () => ({ actualizado: act }) }), S = { email: 'bot@x' };
    const hacer = () => { hechas++; return { ok: true }; };
    X.toqueUnaVez_(S, { cid: 'a1', id: 'pj:1', creada: Date.now() }, hacer); const r2 = X.toqueUnaVez_(S, { cid: 'a1', id: 'pj:1', creada: Date.now() }, hacer); ok(hechas === 1 && r2.ok && r2.repetido, '3 · el Hub no hace dos veces el mismo toque');
    let dentro = null; X.toqueUnaVez_(S, { cid: 'a2' }, () => { dentro = X.toqueUnaVez_(S, { cid: 'a2' }, hacer); return { ok: true }; }); ok(hechas === 1 && !dentro.ok && !dentro.definitivo, '3 · si todavía se está haciendo, el teléfono reintenta después');
    act = Date.now(); const r3 = X.toqueUnaVez_(S, { cid: 'a3', id: 'pj:1~q', creada: Date.now() - 36e5 }, hacer); ok(hechas === 1 && r3.definitivo, '3 · un toque de hace una hora no contesta un proyecto que cambió después');
    ok(X.toqueUnaVez_(S, { cid: 'a4' }, () => ({ ok: false, error: 'no existe' })).definitivo === true && !X.toqueUnaVez_(S, { cid: 'a5' }, () => ({ ok: false, error: 'Solo el administrador principal.' })).definitivo, '3 · un no de verdad es definitivo; la sesión y el Hub ocupado se reintentan');
    const COD = leer('apps-script/Código.js'); ok(/case 'pendienteHecho': return json_\(toqueUnaVez_\(/.test(COD) && /case 'pendienteResolver': return json_\(toqueUnaVez_\(/.test(COD), '3 · las acciones de la cola entran por toqueUnaVez_');
    const NAV = leer('js/sa-nav.js'); ok(!/cfg\.pendientes\.(hecho|resolver)\(/.test(NAV) && (NAV.match(/pendTocar\("(hecho|resolver)", [pm], /g) || []).length === 7 && /r = pendSinTocados\(r\);/.test(NAV), '3 · Pendientes toca solo por pendTocar, y lo tocado no reaparece mientras espera señal');
  }
  /* ── 4 · Subir mientras escribe ── */
  {
    const ses = { email: 'bot@x' }, otro = { email: 'otra@x' }, arch = {}; let n = 0, falla = false;
    const carpeta = id => ({ getId: () => id, createFile: b => { const f = { id: 'ARCHIVO_INVENTADO_000' + (++n), carpeta: id, publico: false, botado: false, desc: '', nacio: Date.now(), getId() { return this.id; }, getName: () => b.nombre, getMimeType: () => b.mime, setSharing(q) { if (falla) throw new Error('no'); this.publico = q === 1; }, setDescription(d) { this.desc = d; }, getDescription() { return this.desc; }, getDateCreated() { return new Date(this.nacio); }, setTrashed() { this.botado = true; },
      getParents() { let q = [this.carpeta]; return { hasNext: () => q.length > 0, next: () => ({ getId: () => q.shift() }) }; } }; arch[f.id] = f; return f; } });
    const P = { ADJ_CARPETA_ID: 'cAdj', ALMA_ARCH_CARPETA_ID: 'cAlma' }, mandadas = []; let codigo = 200;
    const X = hub(['adjuntos.js', 'archivosorbita.js'], { PropertiesService: { getScriptProperties: () => ({ getProperty: k => P[k] || null, setProperty() {} }) }, DriveApp: { Access: { ANYONE_WITH_LINK: 1, PRIVATE: 2 }, Permission: { VIEW: 1, NONE: 2 }, getFolderById: carpeta, getFileById: id => { if (!arch[id]) throw new Error('no'); return arch[id]; } },
      Utilities: { newBlob: (d, mime, nombre) => ({ mime, nombre }), base64Decode: x => x }, hosp_: (a, b, c) => { mandadas.push(Object.values(arch).map(f => f.publico)); return { code: codigo }; } });
    const sube = s => X.adjSubir_(s, { data: 'QUJD', mime: 'image/jpeg', nombre: 'f.jpg' }), a = sube(ses);
    ok(a.ok && !arch[a.id].publico, '4 · al elegirla, la foto para un huésped se sube privada');
    ok(!X.adjDescartar_(otro, { id: a.id }).ok && !arch[a.id].botado && !X.adjDescartar_(null, { id: a.id }).ok, '4 · otra persona no la puede botar');
    ok(X.adjDescartar_(ses, { id: a.id }).ok && arch[a.id].botado, '4 · la ✕ antes de mandar bota esa subida');
    const b = sube(ses), it = X.adjLeer_([b.id]); ok(it.ok && !arch[b.id].publico, '4 · revisar el adjunto todavía no lo publica');
    ok(X.adjEnviarHosp_('R1', 'hola', it.items).code === 200 && arch[b.id].publico && mandadas[0][1] === true, '4 · el enlace se abre solo al mandar, antes de que Hospitable lo lea');
    ok(!X.adjDescartar_(ses, { id: b.id }).ok && !arch[b.id].botado, '4 · lo que ya se mandó no se bota');
    const c = sube(ses); falla = true; ok(X.adjEnviarHosp_('R1', 'hola', X.adjLeer_([c.id]).items).error && mandadas.length === 1, '4 · si el enlace no se abre, no se manda un mensaje con la foto rota'); falla = false;
    const no = sube(ses); codigo = 422; X.adjEnviarHosp_('R1', 'hola', X.adjLeer_([no.id]).items); ok(!arch[no.id].publico && X.adjDescartar_(ses, { id: no.id }).ok, '4 · si el canal la rechaza, vuelve a privada y la ✕ la bota');
    X.adjEnviarHosp_('R1', 'hola', X.adjLeer_([b.id]).items); ok(arch[b.id].publico, '4 · la que ya recibió un huésped no se cierra aunque falle un envío nuevo'); codigo = 200;
    const v = sube(ses); arch[v.id].nacio -= 2 * 864e5; ok(!X.adjDescartar_(ses, { id: v.id }).ok, '4 · una subida de otro día no se toca');
    const ch = carpeta('cAlma').createFile({}); ch.desc = 'Foto del chat de Alma de bot@x · hoy'; X.archOrbBotar_(ses, { drive_id: ch.id, n: 0, re: 1 }); X.archOrbBotar_(ses, { drive_id: ch.id, n: 1 }); X.archOrbBotar_(otro, { drive_id: ch.id, n: 0 }); const sigue = !ch.botado; X.archOrbBotar_(ses, { drive_id: ch.id, n: 0 });
    ok(sigue && ch.botado, '4 · en el chat con Alma, igual: solo la tuya, sin usar y que no venía de la carpeta');
    ok((leer('apps-script/adjuntos.js').match(/setSharing\(DriveApp\.Access\.ANYONE/g) || []).length === 2, '4 · el enlace se abre en dos lugares: al mandar (adjPublicar_) y en la copia que manda Alma (adjAlmaPreparar_)');
    const NAV = leer('js/sa-nav.js'), HUB = leer('index.html');
    ok(/descarta: a\.yaLeido \? 0 : 1/.test(NAV) && /a\.mandado = true/.test(NAV) && /a\.alTerminar = function/.test(NAV), '4 · chat con Alma: la ✕ descarta, y mandar antes de que termine de subir espera a que termine');
    ok(/if \(x\.id && !x\.intento && ALMA\.subidaDescartar\)/.test(HUB) && /la quitó mientras subía/.test(HUB) && /subidaDescartar\(\{ orbita/.test(leer('alma/index.html')), '4 · la bandeja del Hub y alma/index.html descartan con la misma función');
  }
  process.exit(fallo);
})().catch(e => { console.log('::error::' + (e && e.stack || e)); process.exit(1); });
