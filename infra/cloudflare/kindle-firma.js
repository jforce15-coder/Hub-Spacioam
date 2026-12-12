// kindle-firma: firma y publica la Actualización automática (Kindle) sin que una sesión guarde la llave (Juan, 9-dic-2026:
// «sí, llave nueva» y «sí, kindle-firma»; la llave anterior vivía en la computadora de una sesión y se perdió).
// Decisión 004 (docs/decisiones/004-kindle-ota-firmada.md).
//
// POST /publicar (sin llave a propósito: solo publica lo que YA está en main y solo una versión mayor):
//   1. lee el commit de main de Hub-Spacioam en la API de GitHub (nunca un commit que le pasen: un fork comparte los
//      objetos de git, y un commit de un fork se podría bajar con el mismo nombre de repo);
//   2. baja de ese commit tablero_version.lua; si su versión no es mayor que la publicada (KV), no hace nada;
//   3. baja los archivos del paquete (los mismos que kindle/ota/empacar.js, en el mismo orden) y revisa que su huella
//      sea la de tablero_version.lua (así nada queda mezclado de dos commits) y que la llave pública de tablero_ota.lua
//      sea la pareja de la suya (si no, el Kindle lo rechazaría);
//   4. arma el aviso y el paquete byte por byte como empacar.js, firma el aviso (RSA PKCS #1 v1.5, SHA-256) y sube a
//      KV primero el paquete y después el aviso (el aviso nunca apunta a un paquete que falta).
// Enlaces: P = el KV «hub-paginas», V = el prefijo del Hub (h1) y FIRMA = la llave privada (secreto de Cloudflare, PKCS #8
// en PEM). La llave nunca sale de aquí: nadie la puede leer, ni las sesiones. El Hub lo llama cuando ve una versión nueva
// en main (apps-script/publicarkindle.js).
const REPO = 'jforce15-coder/Hub-Spacioam';
const PLUG = 'kindle/koreader/tablero.koplugin/', EXT = 'kindle/extension/pantalla-spacio/';
const PLUG_REL = 'koreader/plugins/tablero.koplugin/', EXT_REL = 'extensions/pantalla-spacio/';
const EXT_ARCHIVOS = ['bin/tablero.sh', 'bin/pantalla.sh', 'menu.json'];
// Las mismas rutas y topes que acepta el Kindle (Ota.RUTAS de tablero_ota.lua y empacar.js).
const RUTAS = [/^koreader\/plugins\/tablero\.koplugin\/[a-z_][a-z0-9_]*\.lua$/, /^extensions\/pantalla-spacio\/bin\/[a-z][a-z0-9_-]*\.sh$/, /^extensions\/pantalla-spacio\/menu\.json$/];
const MAX_ARCHIVO = 2 * 1024 * 1024, MAX_PAQUETE = 6 * 1024 * 1024, MAX_ARCHIVOS = 64;
const REQUERIDOS = ['_meta.lua', 'main.lua', 'tablero_ota.lua', 'tablero_version.lua'].map((f) => PLUG_REL + f).concat([EXT_REL + 'bin/tablero.sh']);
const AVISO = '/kindle/ota/tablero.txt';

const rutaOk = (r) => typeof r === 'string' && r.length <= 120 && !r.includes('..') && !r.includes('//') && !r.startsWith('/') && !/[^a-z0-9_.\-/]/.test(r) && RUTAS.some((x) => x.test(r));
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (d) => hex(await crypto.subtle.digest('SHA-256', typeof d === 'string' ? new TextEncoder().encode(d) : d));
const juntar = (l) => { const t = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of l) { t.set(x, i); i += x.length; } return t; };
const b64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

class Falla extends Error {}

/** Versión y huella de tablero_version.lua (como leerVersion de empacar.js). */
export function leerVersion(t) {
  const v = /version\s*=\s*(\d+)/.exec(t || ''), h = /huella\s*=\s*"([0-9a-f]{64})"/.exec(t || '');
  return { version: v ? Number(v[1]) : 0, huella: h ? h[1] : '' };
}
/** La versión del aviso publicado (su 4.ª línea: «version N»), 0 si no hay. */
export function versionPublicada(txt) { const m = /\nversion (\d+)\n/.exec(txt || ''); return m ? Number(m[1]) : 0; }

/** Arma el aviso (sin firma) y el paquete con los archivos [{ ruta, datos: Uint8Array }] (cuerpo de empacar.js). */
export async function armar(version, l) {
  const paq = juntar(l.map((a) => a.datos));
  const lineas = ['TABLERO-OTA 1', 'producto tablero-spacio', 'version ' + version, 'paquete tablero-' + version + '.paq ' + paq.length + ' ' + await sha(paq)];
  for (const a of l) lineas.push('archivo ' + a.ruta + ' ' + a.datos.length + ' ' + await sha(a.datos));
  lineas.push('fin');
  return { texto: lineas.join('\n') + '\n', paquete: paq };
}
/** La huella de empacar.js: lo del paquete menos tablero_version.lua. */
export async function huella(l) {
  let s = '';
  for (const a of l) if (a.ruta !== PLUG_REL + 'tablero_version.lua') s += a.ruta + ' ' + await sha(a.datos) + '\n';
  return sha(s);
}

async function llave(pem) {
  const der = Uint8Array.from(atob(String(pem || '').replace(/-----[A-Z ]+-----/g, '').replace(/\s+/g, '')), (c) => c.charCodeAt(0));
  const privada = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, true, ['sign']);
  const jwk = await crypto.subtle.exportKey('jwk', privada);
  return { privada, n: hex(b64url(jwk.n)).replace(/^(00)+/, ''), e: hex(b64url(jwk.e)) };
}

/** Todo el trabajo. f = fetch (las pruebas pasan uno de mentira). → { ok, version, igual? , archivos? } */
export async function publicar(env, f = fetch) {
  if (!env.FIRMA) throw new Falla('falta la llave (secreto FIRMA)');
  const gh = async (url, tipo) => {
    const r = await f(url, { headers: { 'User-Agent': 'kindle-firma (Spacio AM)', Accept: tipo === 'raw' ? '*/*' : 'application/vnd.github+json' } });
    if (!r.ok) throw new Falla('GitHub ' + r.status + ' en ' + url.replace(/^https:\/\/[^/]+/, ''));
    return tipo === 'raw' ? new Uint8Array(await r.arrayBuffer()) : r.json();
  };
  const raw = (s, p) => gh('https://raw.githubusercontent.com/' + REPO + '/' + s + '/' + p, 'raw');
  const c = await gh('https://api.github.com/repos/' + REPO + '/commits/main');
  const s = String((c && c.sha) || '');
  if (!/^[0-9a-f]{40}$/.test(s)) throw new Falla('GitHub no dio el commit de main');
  const v = leerVersion(new TextDecoder().decode(await raw(s, PLUG + 'tablero_version.lua')));
  if (!(v.version >= 1)) throw new Falla('tablero_version.lua sin versión');
  const pub = versionPublicada(await env.P.get(env.V + ':' + AVISO));
  if (v.version <= pub) return { ok: true, igual: true, version: pub };
  const arbol = await gh('https://api.github.com/repos/' + REPO + '/git/trees/' + s + '?recursive=1');
  if (!arbol || !Array.isArray(arbol.tree) || arbol.truncated) throw new Falla('GitHub no dio el árbol entero');
  const plug = arbol.tree.filter((x) => x.type === 'blob' && x.path.startsWith(PLUG) && !x.path.slice(PLUG.length).includes('/') && !x.path.slice(PLUG.length).startsWith('.'))
    .map((x) => x.path.slice(PLUG.length)).sort();
  const l = [];
  for (const n of plug) l.push({ ruta: PLUG_REL + n, datos: await raw(s, PLUG + n) });
  for (const n of EXT_ARCHIVOS) l.push({ ruta: EXT_REL + n, datos: await raw(s, EXT + n) });
  const mala = l.find((a) => !rutaOk(a.ruta));
  if (mala) throw new Falla('ruta que el Kindle no acepta: ' + mala.ruta);
  const total = l.reduce((t, a) => t + a.datos.length, 0);
  if (l.length > MAX_ARCHIVOS || total > MAX_PAQUETE || l.some((a) => a.datos.length > MAX_ARCHIVO)) throw new Falla('el paquete es demasiado grande para el Kindle');
  const falta = REQUERIDOS.find((r) => !l.some((a) => a.ruta === r));
  if (falta) throw new Falla('falta ' + falta);
  if (await huella(l) !== v.huella) throw new Falla('la huella de los archivos no es la de tablero_version.lua (¿main cambió a medias?)');
  const k = await llave(env.FIRMA);
  const otaLua = new TextDecoder().decode(l.find((a) => a.ruta === PLUG_REL + 'tablero_ota.lua').datos);
  const pn = /Ota\.PUBLICA = \{\s*n = "([0-9a-f]+)",\s*e = (\d+),\s*\}/.exec(otaLua);
  if (!pn || pn[1] !== k.n || k.e !== '010001' || pn[2] !== '65537') throw new Falla('la llave de FIRMA no es la pareja de Ota.PUBLICA: el Kindle la rechazaría');
  const a = await armar(v.version, l);
  const firma = hex(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', k.privada, new TextEncoder().encode(a.texto)));
  await env.P.put(env.V + ':/kindle/ota/tablero-' + v.version + '.paq', a.paquete, { metadata: { ct: 'application/octet-stream' } });
  await env.P.put(env.V + ':' + AVISO, 'firma ' + firma + '\n' + a.texto, { metadata: { ct: 'text/plain; charset=utf-8' } });
  return { ok: true, version: v.version, antes: pub, archivos: l.length, bytes: a.paquete.length, commit: s.slice(0, 7) };
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname !== '/publicar') return new Response('kindle-firma', { status: 404 });
    if (req.method !== 'POST') return new Response('usa POST', { status: 405 });
    let r;
    try { r = await publicar(env); } catch (e) { r = { ok: false, error: e instanceof Falla ? e.message : 'falló: ' + String(e && e.message || e).slice(0, 200) }; }
    return new Response(JSON.stringify(r), { status: r.ok ? 200 : 500, headers: { 'content-type': 'application/json; charset=utf-8' } });
  },
};
