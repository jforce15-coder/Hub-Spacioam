/* Música en el Kindle (apps-script/kindlemusica.js, kindle.js, musica.js; Juan, 28-nov-2026), con dobles: sin Spotify ni
   Google de verdad. El Kindle es el control remoto del Spotify Premium de Juan (Web API oficial). Revisa:
   1. lista cerrada: solo play, pause, next, previous, transfer, playlist y sugerida; lo demás (volumen, buscar, borrar…) se
      rechaza sin llamar a Spotify, transfer o playlist solo van a un dispositivo o una playlist que Spotify mostró, y
      sugerida solo pone una de MUSICA_SUGERIDAS_ por su número (Juan, 14-dic-2026: la música sugerida de Música);
   2. solo el administrador principal: en la app con su sesión verificada; en el Kindle, solo un Kindle vivo que él aprobó;
   3. los botones del Kindle llevan un boleto de un solo uso atado a ese Kindle: repetido, inventado, de otro Kindle o sin
      boleto no hace nada; el Kindle nunca ve ni manda un id de Spotify;
   4. ningún secreto: ni el permiso, ni el refresh token, ni el Client Secret en las páginas, las respuestas o el repo;
   5. token vencido: si Spotify dice 401, se pide otro con el refresh token una vez y el toque sale bien; si Juan revocó,
      la pantalla dice «Volver a conectar»;
   6. caché corta (dos vistas seguidas no llaman dos veces), la portada solo de i.scdn.co, HTML bien cerrado, sin scripts,
      solo grises, botones de 60 px, enlaces solo a hub.spacioam.com/kindle y la entrada en ES5 que no repite un toque.
   node .github/kindle-musica.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(f, 'utf8');
const sacar = (archivo, nombres) => { const s = leer(path.join(DIR, archivo)); return nombres.map(n => {
  const m = s.match(new RegExp('function ' + n + '\\([^)]*\\) \\{[^\\n]*\\}\\n|function ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}')); if (!m) throw new Error('no encontré ' + n + ' en ' + archivo); return m[0]; }).join('\n'); };
const PRINCIPAL = sacar('paraclaude.js', ['esAdminPrincipal_', 'paraClaudePrincipalSes_']) + '\n' + sacar('llaves.js', ['llavesAdmin_']) + '\n' + leer(path.join(DIR, 'puertaadmin.js'));

const JUAN = { email: 'juan@prueba.test', nombre: 'Juan', principal: true, alternos: [], tels: [] };
const ANA = { email: 'ana@prueba.test', nombre: 'Ana', principal: false, alternos: [], tels: [] };
const SECRETOS = { SPOTIFY_CLIENT_ID: 'id-de-prueba-0001', SPOTIFY_CLIENT_SECRET: 'SECRETO-CLIENTE-PRUEBA', SPOTIFY_REFRESH: 'REFRESH-PRUEBA-SECRETO' };
const TOK_VIEJO = 'PERMISO-VIEJO-SECRETO', TOK_NUEVO = 'PERMISO-NUEVO-SECRETO';
const TEL = { id: 'tel-id-secreto-1', name: 'iPhone de Juan', type: 'Smartphone', is_active: true };
const SALA = { id: 'sala-id-secreto-2', name: 'Bocina sala', type: 'Speaker', is_active: false };
const TV = { id: 'tv-id-3', name: 'Tele', type: 'TV', is_active: false, is_restricted: true };
const PORTADA = 'https://i.scdn.co/image/ab67616d00001e02' + 'a'.repeat(24);
const PLAYER = { is_playing: true, device: TEL, item: { name: 'Clair de Lune', artists: [{ name: 'Debussy' }], album: { images: [{ url: 'https://i.scdn.co/image/ab67616d0000b273' + 'b'.repeat(24), width: 640 }, { url: PORTADA, width: 300 }, { url: 'https://i.scdn.co/image/ab67616d00004851' + 'c'.repeat(24), width: 64 }] } } };
const PLAYLISTS = { total: 2, items: [{ uri: 'spotify:playlist:37i9dQZF1DXcBWIGoYBM5M', name: 'Para leer', items: { total: 40 } }, { uri: 'spotify:playlist:1a2B3c4D5e6F7g8H9i0J', name: 'Mañanas <b>tranquilas</b>', tracks: { total: 12 } }] };

function caja(o) {
  o = o || {};
  const props = Object.assign({}, SECRETOS, { SPOTIFY_PERMISOS: 'user-read-playback-state user-modify-playback-state playlist-read-private' }, o.props || {});
  const cache = o.vencido ? { sp_access: TOK_VIEJO } : { sp_access: TOK_NUEVO }, llamadas = [];
  let player = o.player === undefined ? JSON.parse(JSON.stringify(PLAYER)) : o.player;
  const lista = o.lista || [TEL, SALA, TV];
  const resp = (code, j) => ({ getResponseCode: () => code, getContentText: () => (j ? JSON.stringify(j) : '') });
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, isFinite, parseInt, Boolean, encodeURIComponent,
    CFG: { TZ: 'America/Guatemala', TAB_LOG: 'ALMA_LOG' },
    Utilities: { getUuid: () => crypto.randomUUID(), sleep: () => {}, base64Encode: s => Buffer.from(String(s)).toString('base64'),
      computeDigest: (alg, s) => Array.from(crypto.createHash('sha256').update(String(s), 'utf8').digest()).map(b => (b > 127 ? b - 256 : b)), DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      formatDate: (d) => new Date(d).toISOString().slice(11, 16) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, setProperties: x => { Object.keys(x).forEach(k => { props[k] = String(x[k]); }); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    hoja_: () => ({ appendRow() {} }), cupoCanal_: () => {}, cupoFuncion_: () => {},
    ContentService: { MimeType: { JAVASCRIPT: 'js' }, createTextOutput: t => ({ t, setMimeType(m) { this.m = m; return this; } }) },
    adminsOp_: () => o.admins || [JUAN, ANA],
    adminPorEmail_: e => { e = String(e || '').trim().toLowerCase(); return (o.admins || [JUAN, ANA]).find(a => a.email === e) || null; },
    vozWebAdmin_: () => null,
    uf_: (url, op) => {
      const m = String((op && op.method) || 'get').toLowerCase(), auth = String((op && op.headers && op.headers.Authorization) || '');
      if (/accounts\.spotify\.com\/api\/token/.test(url)) {
        llamadas.push({ m, ruta: 'token', payload: op.payload });
        if (o.revocado) return resp(400, { error: 'invalid_grant', error_description: 'Refresh token revoked' });
        return resp(200, { access_token: TOK_NUEVO, expires_in: 3600 });
      }
      const ruta = url.replace('https://api.spotify.com/v1', ''), cuerpo = op && op.payload ? JSON.parse(op.payload) : null;
      llamadas.push({ m, ruta, cuerpo, auth });
      if (auth === 'Bearer ' + TOK_VIEJO) return resp(401, { error: { status: 401, message: 'The access token expired' } });
      if (o.premium && m !== 'get') return resp(403, { error: { status: 403, message: 'Player command failed: Premium required' } });
      if (m === 'get' && ruta.indexOf('/me/player?') === 0) return player ? resp(200, player) : resp(204);
      if (m === 'get' && ruta === '/me/player/devices') return resp(200, { devices: lista });
      if (m === 'get' && ruta === '/me/player') return player ? resp(200, player) : resp(204);
      if (m === 'get' && ruta.indexOf('/me/playlists') === 0) return resp(200, PLAYLISTS);
      if (m === 'get' && ruta.indexOf('/search?') === 0) return resp(200, { tracks: { items: o.sinPista ? [] : [{ uri: 'spotify:track:4uLU6hMCjMI75M1A2tKUQC', name: 'Cissy Strut' }] } });
      if (m === 'put' && ruta.indexOf('/me/player/pause') === 0) { if (player) player.is_playing = false; return resp(204); }
      if (m === 'put' && ruta.indexOf('/me/player/play') === 0) { if (player) player.is_playing = true; return resp(204); }
      if (m === 'put' && ruta === '/me/player') { const d = lista.find(x => x.id === cuerpo.device_ids[0]); if (d && player) player.device = d; return resp(204); }
      return resp(204);
    }
  };
  vm.createContext(ctx);
  vm.runInContext(PRINCIPAL + '\n' + ['horapantalla.js', 'kindle.js', 'musica.js', 'kindlemusica.js'].map(f => leer(path.join(DIR, f))).join('\n'), ctx);
  ctx.run = (src, extra) => { Object.assign(ctx, extra || {}); return vm.runInContext(src, ctx); };
  return { ctx, props, cache, llamadas, run: ctx.run, ordenes: () => llamadas.filter(x => x.m !== 'get' && x.ruta !== 'token') };
}
const LLAVE = n => 'kdl_' + crypto.createHash('sha256').update('musica-' + n).digest('hex');
const huella = l => crypto.createHash('sha256').update(l, 'utf8').digest('hex');
/* Un Kindle ya aprobado por quien diga «por» (como lo deja kindleAprobarApi_). */
function aprobar(c, llave, por, extra) {
  const l = JSON.parse(c.props.KINDLE_DISPOSITIVOS || '[]');
  l.push(Object.assign({ id: 'k' + l.length, nombre: 'Kindle', huella: huella(llave), equipo: 'Kindle', creado: Date.now(), vence: Date.now() + 864e5, revocado: 0, por }, extra || {}));
  c.props.KINDLE_DISPOSITIVOS = JSON.stringify(l);
}
const pagina = (c, campos) => c.run('kdlPagina_(B_)', { B_: Object.assign({ op: 'ver', ver: 'musica', alto: '1024', ancho: '758' }, campos) });
const boletoDe = html => (/[?&;]t=([a-f0-9]{8})/.exec(html.replace(/&amp;/g, '&')) || [])[1] || '';
const hub = (c, fn, ses, b) => c.run(fn + '(SES_, B_)', { SES_: ses, B_: b });

/* 1 · Lista cerrada */
{ const c = caja();
  ok(JSON.stringify(c.run('MUSICA_CONTROLES_')) === JSON.stringify(['play', 'pause', 'next', 'previous', 'transfer', 'playlist', 'sugerida']), '1 · la lista de controles es exactamente play, pause, next, previous, transfer, playlist y sugerida');
  for (const x of ['volume', 'seek', 'shuffle', 'repeat', 'queue', 'search', 'delete', 'unfollow', '', 'PLAY', 'play ', '__proto__', 'toString']) {
    const antes = c.llamadas.length, r = c.run('musicaControl_(I_)', { I_: { control: x } });
    ok(r.ok === false && c.llamadas.length === antes, '1 · «' + x + '» se rechaza sin llamar a Spotify');
  }
  const r1 = c.run('musicaControl_(I_)', { I_: { control: 'transfer', dispositivo: 'id-inventado' } });
  const r2 = c.run('musicaControl_(I_)', { I_: { control: 'transfer', dispositivo: TV.id } });
  const r3 = c.run('musicaControl_(I_)', { I_: { control: 'playlist', playlist: 'spotify:playlist:000000000000OTRA' } });
  const r4 = c.run('musicaControl_(I_)', { I_: { control: 'playlist', playlist: 'spotify:album:37i9dQZF1DXcBWIGoYBM5M' } });
  ok(!r1.ok && !r2.ok && !r3.ok && !r4.ok && !c.ordenes().length, '1 · transfer a un dispositivo que Spotify no mostró (o restringido) y una playlist ajena o un álbum: no, sin órdenes');
  const r5 = c.run('musicaControl_(I_)', { I_: { control: 'transfer', dispositivo: SALA.id } });
  ok(r5.ok && c.ordenes().some(x => x.m === 'put' && x.ruta === '/me/player' && x.cuerpo.device_ids[0] === SALA.id) && c.props.SPOTIFY_ULTIMO === SALA.id, '1 · transfer a la bocina que Spotify mostró: le pasa la música y queda como el último');
  const c2 = caja(); const r6 = c2.run('musicaControl_(I_)', { I_: { control: 'playlist', playlist: PLAYLISTS.items[0].uri } });
  ok(r6.ok && c2.ordenes().some(x => x.ruta === '/me/player/play?device_id=' + encodeURIComponent(TEL.id) && x.cuerpo.context_uri === PLAYLISTS.items[0].uri), '1 · playlist: la empieza en el dispositivo que suena');
  const c3 = caja(); c3.run('musicaControl_(I_)', { I_: { control: 'next' } }); c3.run('musicaControl_(I_)', { I_: { control: 'previous' } }); c3.run('musicaControl_(I_)', { I_: { control: 'pause' } });
  ok(c3.ordenes().map(x => x.m + ' ' + x.ruta.split('?')[0]).join(',') === 'post /me/player/next,post /me/player/previous,put /me/player/pause' && Number(c3.props.SPOTIFY_PAUSA_ALMA) > 0, '1 · next, previous y pause van a su endpoint (y la pausa de Juan no la retoma «La música vuelve»)');
  const c5 = caja(), n5 = c5.run('MUSICA_SUGERIDAS_.length');
  for (const x of [undefined, '', '-1', String(n5), '1.5', '__proto__', 'Cissy Strut', 'spotify:track:4uLU6hMCjMI75M1A2tKUQC']) {
    const antes = c5.llamadas.length, r = c5.run('musicaControl_(I_)', { I_: { control: 'sugerida', sugerida: x } });
    ok(r.ok === false && c5.llamadas.length === antes, '1 · sugerida «' + x + '» (fuera de la lista cerrada) se rechaza sin llamar a Spotify');
  }
  const r8 = c5.run('musicaControl_(I_)', { I_: { control: 'sugerida', sugerida: 0 } }), bus = c5.llamadas.find(x => x.ruta.indexOf('/search?') === 0);
  ok(r8.ok && bus && /Cissy%20Strut/.test(bus.ruta) && c5.ordenes().some(x => x.ruta === '/me/player/play?device_id=' + encodeURIComponent(TEL.id) && x.cuerpo.uris[0] === 'spotify:track:4uLU6hMCjMI75M1A2tKUQC' && !x.cuerpo.context_uri),
    '1 · sugerida 0: busca esa canción de la lista y la pone en el dispositivo que suena');
  const c6 = caja({ sinPista: true }), r9 = c6.run('musicaControl_(I_)', { I_: { control: 'sugerida', sugerida: 1 } });
  ok(!r9.ok && /Otra/.test(r9.error) && !c6.ordenes().length, '1 · si Spotify no la encuentra, lo dice y no pone nada');
  const c4 = caja({ premium: true }); const r7 = c4.run('musicaControl_(I_)', { I_: { control: 'next' } });
  ok(!r7.ok && /Premium/.test(r7.error), '1 · si Spotify pide Premium, lo dice claro'); }

/* 2 · Solo el principal */
{ const c = caja();
  for (const [ses, como] of [[null, 'sin sesión'], [{}, 'con una sesión sin correo'], [{ email: 'ana@prueba.test' }, 'con otro administrador'], [{ email: 'nadie@prueba.test' }, 'con alguien que no es administrador']]) {
    const a = hub(c, 'musicaEstadoApi_', ses, {}), b = hub(c, 'musicaControlApi_', ses, { control: 'pause' }), z = hub(c, 'musicaAutorizarApi_', ses);
    ok(a.ok === false && b.ok === false && z.ok === false && !a.sonando && !z.url, '2 · musica_estado, musica_control y musica_autorizar ' + como + ': no');
  }
  ok(!c.ordenes().length && !c.llamadas.length, '2 · nada de eso llamó a Spotify');
  const cs = caja({ admins: [Object.assign({}, ANA)] });
  ok(hub(cs, 'musicaEstadoApi_', { email: 'ana@prueba.test' }, {}).ok === false, '2 · sin nadie marcado como principal, un administrador tampoco');
  const e = hub(c, 'musicaEstadoApi_', { email: 'juan@prueba.test' }, {});
  ok(e.ok && e.sonando.titulo === 'Clair de Lune' && e.sonando.artista === 'Debussy' && e.dispositivos.length === 2 && e.playlists.length === 2, '2 · el principal con su sesión ve qué suena, dónde (sin la tele restringida) y sus playlists');
  const u = hub(c, 'musicaAutorizarApi_', { email: 'juan@prueba.test' });
  ok(u.ok && /^https:\/\/accounts\.spotify\.com\/authorize\?/.test(u.url) && /playlist-read-private/.test(decodeURIComponent(u.url)) && /redirect_uri=https%3A%2F%2Fhub\.spacioam\.com%2Falma%2Fconexiones\.html/.test(u.url) && u.url.indexOf(SECRETOS.SPOTIFY_CLIENT_SECRET) < 0, '2 · musica_autorizar: el enlace de Spotify (con permiso de playlists) vuelve a conexiones.html y no lleva el Client Secret');
  ok(hub(c, 'musicaControlApi_', { email: 'juan@prueba.test' }, { control: 'volume', nivel: 100 }).ok === false, '2 · el principal tampoco sale de la lista cerrada');
  // En el Kindle
  const L = LLAVE(1), LA = LLAVE(2), LR = LLAVE(3);
  aprobar(c, L, 'juan@prueba.test'); aprobar(c, LA, 'ana@prueba.test'); aprobar(c, LR, 'juan@prueba.test', { revocado: Date.now() });
  const pj = pagina(c, { llave: L });
  ok(/id="k-ahora"/.test(pj) && /Clair de Lune/.test(pj) && /id="k-m-pause"/.test(pj), '2 · Kindle aprobado por Juan: ve qué suena y los botones');
  const n = c.llamadas.length, pa = pagina(c, { llave: LA }), pr = pagina(c, { llave: LR }), pn = pagina(c, { llave: LLAVE(9) }), pv = pagina(c, { llave: '' });
  ok(!/k-ahora|k-m-/.test(pa + JSON.stringify([pr, pn, pv])) && /no la controla/.test(pa) && pr.aviso === 'revocado' && pn.aviso === 'codigo' && pv.aviso === 'no' && c.llamadas.length === n, '2 · Kindle aprobado por otro, revocado, inventado o sin llave: sin música y sin llamar a Spotify');
  const ct = caja({ admins: [JUAN, ANA] }); aprobar(ct, L, 'juan@prueba.test'); ct.run('adminsOp_ = function () { return [{ email: "juan@prueba.test", principal: false }, { email: "ana@prueba.test", principal: true }]; };');
  ok(/no la controla/.test(pagina(ct, { llave: L })), '2 · si el principal cambia, el Kindle que aprobó el anterior ya no controla la música'); }

/* 3 · El boleto de botones */
{ const c = caja(), L = LLAVE(4), L2 = LLAVE(5); aprobar(c, L, 'juan@prueba.test'); aprobar(c, L2, 'juan@prueba.test');
  const p1 = pagina(c, { llave: L }), t = boletoDe(p1);
  ok(/^[a-f0-9]{8}$/.test(t), '3 · la pantalla trae un boleto de botones');
  const toque = (campos) => { const antes = c.ordenes().length; const h = pagina(c, Object.assign({ llave: L }, campos)); return { h, ordenes: c.ordenes().slice(antes) }; };
  const a = toque({ m: 'next', t });
  ok(a.ordenes.length === 1 && a.ordenes[0].ruta.indexOf('/me/player/next') === 0 && /Siguiente canción/.test(a.h), '3 · Siguiente con su boleto: una orden y lo dice');
  const b = toque({ m: 'next', t });
  ok(b.ordenes.length === 0 && /ya venció/.test(b.h), '3 · el mismo boleto otra vez (atrás, recargar): no repite');
  ok(toque({ m: 'next' }).ordenes.length === 0 && toque({ m: 'next', t: 'zzzzzzzz' }).ordenes.length === 0 && toque({ m: 'next', t: 'abcdef12' }).ordenes.length === 0, '3 · sin boleto, mal escrito o inventado: nada');
  const t2 = boletoDe(pagina(c, { llave: L2 }));
  ok(toque({ m: 'pause', t: t2 }).ordenes.length === 0, '3 · el boleto de otro Kindle: nada');
  const t3 = boletoDe(pagina(c, { llave: L }));
  ok(toque({ m: 'volume', t: t3 }).ordenes.length === 0 && c.cache['kdl_mt_' + t3], '3 · un control fuera de la lista no gasta ni usa el boleto');
  const salaI = c.run('musicaEstado_(false, false)').dispositivos.findIndex(x => x.id === SALA.id);
  const d = toque({ m: 'transfer', i: String(salaI), t: t3 });
  ok(d.ordenes.length === 1 && d.ordenes[0].cuerpo.device_ids[0] === SALA.id, '3 · «Pasar aquí»: el número del botón es el dispositivo que esa pantalla mostró');
  const t4 = boletoDe(d.h), e = toque({ m: 'transfer', i: '7', t: t4 });
  ok(e.ordenes.length === 0 && /ya no está/.test(e.h), '3 · un número que la pantalla no mostró: nada');
  const t5 = boletoDe(e.h), f = toque({ m: 'playlist', i: '1', t: t5 });
  ok(f.ordenes.length === 1 && f.ordenes[0].cuerpo.context_uri === PLAYLISTS.items[1].uri, '3 · tocar una playlist la empieza');
  const todas = [p1, a.h, d.h, f.h].join('');
  ok(![TEL.id, SALA.id, 'spotify:playlist'].some(x => todas.indexOf(x) >= 0), '3 · el Kindle nunca ve un id de Spotify (ni de dispositivo ni de playlist)'); }

/* 4 · Ningún secreto */
{ const c = caja(), L = LLAVE(6); aprobar(c, L, 'juan@prueba.test');
  const salida = [pagina(c, { llave: L }), JSON.stringify(hub(c, 'musicaEstadoApi_', { email: 'juan@prueba.test' }, {})), JSON.stringify(hub(c, 'musicaControlApi_', { email: 'juan@prueba.test' }, { control: 'pause' }))].join('');
  ok(![TOK_NUEVO, TOK_VIEJO, SECRETOS.SPOTIFY_CLIENT_SECRET, SECRETOS.SPOTIFY_REFRESH, SECRETOS.SPOTIFY_CLIENT_ID, L].some(s => salida.indexOf(s) >= 0), '4 · ni el permiso, ni el refresh token, ni el Client ID o Secret, ni la llave del Kindle salen en la pantalla o las respuestas');
  const archivos = ['apps-script/kindlemusica.js', 'apps-script/musica.js', 'apps-script/kindle.js', 'kindle/kindle.js', 'kindle/index.html'].map(f => [f, leer(path.join(RAIZ, f))]);
  for (const [f, s] of archivos) {
    const sinCom = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const malo = [[/\b[a-f0-9]{32}\b/i, 'un Client ID o Secret de Spotify (32 hexadecimales)'], [/\bBQ[A-Za-z0-9_-]{60,}/, 'un permiso de Spotify'], [/\bAQ[A-Za-z0-9_-]{60,}/, 'un refresh token de Spotify'], [/Bearer [A-Za-z0-9_-]{20,}/, 'un Bearer escrito'],
      [/['"]SPOTIFY_(CLIENT_SECRET|REFRESH)['"]\s*[:,]\s*['"][^'"]+['"]/, 'un secreto de Spotify puesto a mano']].filter(([re]) => re.test(sinCom));
    ok(!malo.length, '4 · ' + f + ' no tiene secretos escritos' + (malo.length ? ' (' + malo.map(x => x[1]).join(', ') + ')' : ''));
  }
  const km = leer(path.join(DIR, 'kindlemusica.js'));
  ok(!/SPOTIFY_CLIENT_SECRET|SPOTIFY_REFRESH['"]\s*\)|getProperty\('SPOTIFY_REFRESH|sp_access/.test(km.replace(/\/\*[\s\S]*?\*\//g, '')), '4 · kindlemusica.js no lee el secreto ni el permiso: todo pasa por spotifyApi_ (musica.js)'); }

/* 5 · Token vencido o revocado */
{ const c = caja({ vencido: true }), r = c.run('musicaControl_(I_)', { I_: { control: 'next' } });
  const tok = c.llamadas.filter(x => x.ruta === 'token');
  ok(r.ok && tok.length === 1 && /refresh_token/.test(JSON.stringify(tok[0].payload)) && c.cache.sp_access === TOK_NUEVO && c.ordenes().some(x => x.ruta.indexOf('/me/player/next') === 0 && x.auth === 'Bearer ' + TOK_NUEVO), '5 · el permiso venció (401): pide otro con el refresh token una vez y el toque sale bien');
  const c2 = caja({ vencido: true, revocado: true }), L = LLAVE(7); aprobar(c2, L, 'juan@prueba.test');
  const h = pagina(c2, { llave: L });
  ok(/Volver a conectar/.test(h) && c2.llamadas.filter(x => x.ruta === 'token').length <= 3, '5 · Juan revocó el permiso: la pantalla dice «Volver a conectar», sin vueltas sin fin');
  const c3 = caja({ props: { SPOTIFY_REFRESH: '' } }), L3 = LLAVE(8); aprobar(c3, L3, 'juan@prueba.test'); delete c3.props.SPOTIFY_REFRESH;
  ok(/no está conectado/.test(pagina(c3, { llave: L3 })) && !c3.llamadas.length, '5 · Spotify sin conectar: lo dice y no llama'); }

/* 6 · Caché, portada, e-ink y la entrada */
{ const c = caja(), L = LLAVE(10); aprobar(c, L, 'juan@prueba.test');
  c.run('musicaEstado_(false, false)'); const n = c.llamadas.length; c.run('musicaEstado_(false, false)');
  ok(n === 3 && c.llamadas.length === n, '6 · caché corta: dos vistas seguidas llaman a Spotify una sola vez (qué suena, dispositivos y playlists)');
  c.run('musicaControl_(I_)', { I_: { control: 'pause' } }); const n2 = c.llamadas.length; const e = c.run('musicaEstado_(false, false)');
  ok(c.llamadas.length > n2 && e.sonando.suena === false, '6 · después de un toque se lee fresco (se ve «Play», no lo de antes)');
  ok(c.run('kdlMusicaBotones_(S_, "abcd1234", kdlMedidas_({ alto: "1024", ancho: "758" }))', { S_: { suena: false } }).indexOf('k-m-play') > 0, '6 · en pausa, el botón del medio es Play');
  const h = pagina(c, { llave: L, fresco: '1' });
  ok((h.match(/<img [^>]*>/g) || []).length === 1 && h.indexOf('src="' + PORTADA + '"') > 0, '6 · la portada: una sola, la de unos 300 px, de i.scdn.co');
  ok(c.run('musicaPortada_(I_)', { I_: [{ url: 'https://malo.test/x.jpg', width: 300 }, { url: 'javascript:alert(1)' }] }) === '', '6 · una portada que no es de i.scdn.co no sale');
  ok(/Mañanas &lt;b&gt;tranquilas&lt;\/b&gt;/.test(h) && !/<b>tranquilas/.test(h), '6 · los nombres de Spotify salen escapados');
  const xb = (html) => { const pila = [], re = /<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g; let m; if (/&(?!(amp|lt|gt|quot|#\d+);)/.test(html)) return 'un & suelto'; while ((m = re.exec(html))) { if (m[4]) continue; if (!m[1]) pila.push(m[2]); else if (pila.pop() !== m[2]) return 'cierra </' + m[2] + '> fuera de orden'; } return pila.length ? 'quedan abiertas: ' + pila.join(', ') : ''; };
  const sinCss = h.replace(/<style[\s\S]*?<\/style>/, '');
  ok(!xb(h), '6 · HTML bien cerrado' + (xb(h) ? ' (' + xb(h) + ')' : ''));
  ok(!/<script|on(click|load|error)=|javascript:/i.test(h) && !/animation|transition|@keyframes|(^|[^-])transform\s*:|display:\s*(flex|grid)|\bvar\(|http-equiv|refresh/i.test(h), '6 · sin JavaScript, sin animaciones y sin recargarse sola');
  const col = (h.match(/(?<!&)#[0-9a-f]{3,6}\b/gi) || []).filter(x => { const q = x.length === 4 ? x.slice(1).split('').map(d => d + d) : [x.slice(1, 3), x.slice(3, 5), x.slice(5, 7)]; return !(q[0] === q[1] && q[1] === q[2]); });
  ok(!col.length && !/rgba?\(|hsl/.test(h), '6 · solo blanco, negro y grises');
  const enl = (h.match(/href="([^"]*)"/g) || []).map(x => x.replace(/&amp;/g, '&'));
  ok(enl.length >= 6 && enl.every(x => /^href="https:\/\/hub\.spacioam\.com\/kindle\/(\?[a-z0-9=&]*)?"$/.test(x)), '6 · todos los enlaces vuelven a hub.spacioam.com/kindle');
  const alto = Number((/id="k-m-(pause|play)"[^>]*height:(\d+)px/.exec(h) || [])[2] || 0);
  ok(alto >= 60, '6 · Anterior, Pausa y Siguiente miden ' + alto + ' px (60 o más)');
  ok(/Para leer/.test(h) && /40 canciones/.test(h) && /12 canciones/.test(h) && /Sonando aquí/.test(h) && /Pasar aquí/.test(h), '6 · dónde suena y las playlists con su número de canciones (items y tracks)');
  const menu = pagina(c, { llave: L, ver: 'menu' });
  ok(/href="https:\/\/hub\.spacioam\.com\/kindle\/\?ver=musica"/.test(menu) && />Música</.test(menu), '6 · el menú Pantallas tiene Música');
  const c5 = caja({ props: { SPOTIFY_PERMISOS: 'user-read-playback-state' } }), L5 = LLAVE(11); aprobar(c5, L5, 'juan@prueba.test');
  ok(/vuelve a conectar Spotify/.test([1, 2, 3].map(p => pagina(c5, { llave: L5, p: String(p) })).join('')) && /playlists privadas/.test(JSON.stringify(c5.run('musicaEstado_(false, false)'))), '6 · con la conexión de antes (sin permiso de playlists) dice que hay que volver a conectar para verlas todas');
  const js = leer(path.join(RAIZ, 'kindle', 'kindle.js')), ix = leer(path.join(RAIZ, 'kindle', 'index.html'));
  ok(/poner\('f-m', q\('m'\)\); poner\('f-i', q\('i'\)\); poner\('f-t', q\('t'\)\);/.test(js) && /name="m" id="f-m"/.test(ix) && /name="t" id="f-t"/.test(ix), '6 · la entrada manda el botón en el cuerpo del formulario');
  ok(/q\('m'\)\) history\.replaceState\(null, '', '\.\/\?ver=musica'\)/.test(js), '6 · después de un botón, la dirección vuelve a ?ver=musica (atrás no repite)');
  const limpio = js.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/.*$/gm, '$1').replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, '""');
  ok(![/=>/, /\blet\s/, /\bconst\s/, /`/, /\.\.\./, /\bPromise\b/, /\bfetch\s*\(/, /\bclass\s/].some(re => re.test(limpio)), '6 · kindle/kindle.js sigue en ES5');
  const cod = leer(path.join(DIR, 'Código.js'));
  ok(/case 'musica_estado': return json_\(musicaEstadoApi_\(ses, body\)\)/.test(cod) && /case 'musica_control': return json_\(musicaControlApi_\(ses, body\)\)/.test(cod) && /case 'musica_autorizar': return json_\(musicaAutorizarApi_\(ses\)\)/.test(cod), '6 · el Hub pasa la sesión verificada a musica_estado, musica_control y musica_autorizar'); }

process.exit(fallo);
