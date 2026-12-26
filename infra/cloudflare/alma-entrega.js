/* Alma · entrega privada (Worker «alma-entrega»; Juan, 26-dic-2026): entrega una versión especial de Alma a UN iPhone.
   A) /a/<boleto>  el iPhone manda su identificador con el «Profile Service» de Apple (un perfil que solo lee y no se queda).
   B) /robot/…     el robot de alma-app (version-especial.yml), con el pase OIDC de GitHub, sin llaves: lee el identificador y sube la app.
   C) /i/<boleto>  la página para instalarla, su manifiesto y la app.
   Los boletos los crea y los borra la sesión de Claude con el permiso de Cloudflare: aquí no hay forma de pedir uno.
   KV «alma-entrega» (binding K), todo caduca: a:<hash> {reto} · aparato {udid} · p:<sha>:<n> trozo · app {…} · i:<hash> {sha}.
   Nunca escribe en registros el boleto ni el identificador. Prueba: node .github/alma-entrega.mjs */
const ROBOT = { iss: 'https://token.actions.githubusercontent.com', aud: 'alma-entrega', repository: 'jforce15-coder/alma-app',
  event_name: 'workflow_dispatch', ref: 'refs/heads/claude/alma-control' };
const ROBOT_ARCHIVO = 'jforce15-coder/alma-app/.github/workflows/version-especial.yml@refs/heads/claude/alma-control';
const DIA = 86400, TROZO = 20 * 1024 * 1024, PARTES_MAX = 40;
const FIJOS = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff' };
const responde = (cuerpo, tipo, estado = 200, mas = {}) => new Response(cuerpo, { status: estado, headers: { ...FIJOS, 'content-type': tipo, ...mas } });
const json = (o, estado = 200) => responde(JSON.stringify(o), 'application/json', estado);
const nada = () => pagina('Este enlace ya no sirve', '<p>Ya se usó o se venció. Pídele uno nuevo a Claudio.</p>', 404);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const huella = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const xml = t => String(t).replace(/[<>&"']/g, c => '&#' + c.charCodeAt(0) + ';');
const BOLETO = /^[A-Za-z0-9_-]{43}$/;

function pagina(titulo, cuerpo, estado = 200) {
  return responde(`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${titulo}</title>
<style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#F5F3F0;color:#3E3F3F;font:17px/1.5 -apple-system,system-ui,sans-serif}main{max-width:22rem;padding:32px 24px}h1{font:400 32px/1.15 ui-serif,Georgia,serif;margin:0 0 16px}ol{padding-left:1.2em}li{margin:8px 0}a.b{display:block;text-align:center;background:#3E3F3F;color:#FAFAFA;text-decoration:none;border-radius:999px;padding:16px;margin-top:24px;font-weight:600}</style>
<main><h1>${titulo}</h1>${cuerpo}</main></html>`, 'text/html; charset=utf-8', estado, { 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'" });
}

async function aparato(req, env, partes, origen) {
  if (partes[0] === 'listo' && partes.length === 1) return pagina('Listo', '<p>Ya tengo lo que necesitaba de este iPhone. No quedó nada instalado. Vuelve con Claudio y dile «listo».</p>');
  const boleto = partes[0] || ''; if (!BOLETO.test(boleto) || partes.length > 2) return nada();
  const clave = 'a:' + await huella(boleto), dato = await env.K.get(clave, 'json'); if (!dato) return nada();
  if (partes.length === 1 && req.method === 'GET') return pagina('Registrar este iPhone',
    `<ol><li>Toca «Empezar» y luego «Permitir».</li><li>Abre Ajustes y toca «Perfil descargado», arriba.</li><li>Toca «Instalar» y pon tu código. Dirá «No verificado»: es normal, es nuestro.</li></ol><p>Solo lee el número de este iPhone. No se queda instalado.</p><a class="b" href="/a/${boleto}/perfil">Empezar</a>`);
  if (partes[1] === 'perfil' && req.method === 'GET') return responde(`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>PayloadContent</key><dict><key>URL</key><string>${origen}/a/${boleto}/recibe</string><key>DeviceAttributes</key><array><string>UDID</string><string>PRODUCT</string><string>VERSION</string></array><key>Challenge</key><string>${xml(dato.reto)}</string></dict>
<key>PayloadOrganization</key><string>Spacio AM</string><key>PayloadDisplayName</key><string>Alma: registrar este iPhone</string><key>PayloadDescription</key><string>Solo lee el identificador de este iPhone. No se queda instalado.</string><key>PayloadVersion</key><integer>1</integer><key>PayloadUUID</key><string>${crypto.randomUUID().toUpperCase()}</string><key>PayloadIdentifier</key><string>com.spacioam.alma.registrar</string><key>PayloadType</key><string>Profile Service</string></dict></plist>`,
    'application/x-apple-aspen-config', 200, { 'content-disposition': 'attachment; filename="alma.mobileconfig"' });
  if (partes[1] === 'recibe' && req.method === 'POST') {
    if (Number(req.headers.get('content-length') || 0) > 65536) return json({ ok: false }, 413);
    const b = await req.arrayBuffer(); if (b.byteLength > 65536) return json({ ok: false }, 413);
    const t = new TextDecoder('latin1').decode(b), i = t.indexOf('<?xml'), f = t.indexOf('</plist>', i), p = i >= 0 && f > i ? t.slice(i, f) : '';
    const de = k => (new RegExp('<key>' + k + '</key>\\s*<string>([^<]*)</string>').exec(p) || [])[1] || '';
    const udid = de('UDID');
    if (!dato.reto || de('CHALLENGE') !== dato.reto && de('Challenge') !== dato.reto || !/^iPhone/.test(de('PRODUCT')) || !/^([0-9A-Fa-f]{8}-[0-9A-Fa-f]{16}|[0-9A-Fa-f]{40})$/.test(udid)) return json({ ok: false }, 400);
    await env.K.put('aparato', JSON.stringify({ udid, producto: de('PRODUCT'), version: de('VERSION') }), { expirationTtl: 2 * DIA });
    await env.K.delete(clave);
    return new Response(null, { status: 301, headers: { ...FIJOS, location: origen + '/a/listo' } });
  }
  return nada();
}

let LLAVES = null;
const b64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
/* El pase OIDC de GitHub: firmado por GitHub y solo de ese robot, en esa rama, lanzado a mano. */
export async function paseValido(req, ahora = Date.now()) {
  try {
    const [h, c, f, ...sobra] = (req.headers.get('authorization') || '').replace(/^Bearer /, '').split('.'); if (!f || sobra.length) return false;
    const cab = JSON.parse(new TextDecoder().decode(b64(h))), d = JSON.parse(new TextDecoder().decode(b64(c)));
    if (cab.alg !== 'RS256' || !cab.kid) return false;
    if (Object.keys(ROBOT).some(k => d[k] !== ROBOT[k]) || d.workflow_ref !== ROBOT_ARCHIVO) return false;
    if (!(d.exp * 1000 > ahora) || (d.nbf && d.nbf * 1000 > ahora + 60000)) return false;
    if (!LLAVES || LLAVES.ts < ahora - 600000 || !LLAVES.keys.some(x => x.kid === cab.kid)) LLAVES = { ts: ahora, keys: (await (await fetch(ROBOT.iss + '/.well-known/jwks')).json()).keys };
    const k = LLAVES.keys.find(x => x.kid === cab.kid && x.kty === 'RSA'); if (!k) return false;
    const pub = await crypto.subtle.importKey('jwk', { kty: k.kty, n: k.n, e: k.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', pub, b64(f), new TextEncoder().encode(h + '.' + c));
  } catch (e) { return false; }
}
async function robot(req, env, partes) {
  if (!await paseValido(req)) return json({ ok: false }, 403);
  if (partes[0] === 'aparato' && req.method === 'GET') { const a = await env.K.get('aparato', 'json'); return a ? json({ udid: a.udid }) : json({ ok: false }, 404); }
  if (partes[0] !== 'app') return json({ ok: false }, 404);
  if (partes.length === 3 && req.method === 'PUT') {
    const n = Number(partes[2]); if (!/^[0-9a-f]{64}$/.test(partes[1]) || !/^\d{1,2}$/.test(partes[2]) || n >= PARTES_MAX) return json({ ok: false }, 400);
    if (Number(req.headers.get('content-length') || 0) > TROZO) return json({ ok: false }, 413);
    const b = await req.arrayBuffer(); if (!b.byteLength || b.byteLength > TROZO) return json({ ok: false }, 413);
    await env.K.put(`p:${partes[1]}:${n}`, b, { expirationTtl: 3 * DIA, metadata: { bytes: b.byteLength } });
    return json({ ok: true });
  }
  if (partes.length === 1 && req.method === 'POST') {
    const d = await req.json().catch(() => ({})), n = Number(d.partes);
    if (!/^[0-9a-f]{64}$/.test(d.subida || '') || !(n >= 1 && n <= PARTES_MAX) || !/^[A-Za-z0-9.-]{3,120}$/.test(d.bundle || '')) return json({ ok: false }, 400);
    const l = await env.K.list({ prefix: `p:${d.subida}:` }), tam = [];
    for (let i = 0; i < n; i++) { const x = l.keys.find(k => k.name === `p:${d.subida}:${i}`); if (!x) return json({ ok: false, falta: i }, 409); tam.push(x.metadata.bytes); }
    const total = tam.reduce((a, b) => a + b, 0); if (Number(d.bytes) !== total) return json({ ok: false, error: 'tamaño' }, 409);
    await env.K.put('app', JSON.stringify({ sha: d.subida, tam, total, bundle: d.bundle, version: String(d.version || '1').slice(0, 20), numero: String(d.numero || '').slice(0, 20), titulo: String(d.titulo || 'Alma').slice(0, 40) }), { expirationTtl: 3 * DIA });
    return json({ ok: true });
  }
  return json({ ok: false }, 404);
}

/* «bytes=a-b» → [a, b] inclusive, null sin rango, false si no se puede. */
export function rango(t, total) {
  if (!t) return null; const m = /^bytes=(\d*)-(\d*)$/.exec(t); if (!m || (!m[1] && !m[2])) return false;
  const a = m[1] ? Number(m[1]) : Math.max(0, total - Number(m[2])), b = m[1] && m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
  return a <= b && a < total ? [a, b] : false;
}
async function instalar(req, env, partes, origen) {
  const boleto = partes[0] || ''; if (!BOLETO.test(boleto) || partes.length > 2 || !/^(GET|HEAD)$/.test(req.method)) return nada();
  const i = await env.K.get('i:' + await huella(boleto), 'json'), app = i && await env.K.get('app', 'json'); if (!app || app.sha !== i.sha) return nada();
  const base = `${origen}/i/${boleto}`;
  if (partes.length === 1) return pagina(xml(app.titulo),
    `<p>Una versión especial, solo para tu iPhone (${xml(app.version)}).</p><ol><li>Toca «Instalar» y confirma.</li><li>Vuelve a tu pantalla de inicio: ahí se ve cómo baja.</li><li>Cuando termine, vuelve aquí y toca «Comprobar»: Alma te dice «Versión especial ${xml(app.version)}».</li></ol><a class="b" href="itms-services://?action=download-manifest&amp;url=${encodeURIComponent(base + '/manifest.plist')}">Instalar</a><a class="b" href="alma://control">Comprobar</a>`);
  if (partes[1] === 'manifest.plist') return responde(`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>items</key><array><dict><key>assets</key><array><dict><key>kind</key><string>software-package</string><key>url</key><string>${base}/alma.ipa</string></dict></array><key>metadata</key><dict><key>bundle-identifier</key><string>${xml(app.bundle)}</string><key>bundle-version</key><string>${xml(app.version)}</string><key>kind</key><string>software</string><key>title</key><string>${xml(app.titulo)}</string></dict></dict></array></dict></plist>`, 'application/xml');
  if (partes[1] !== 'alma.ipa') return nada();
  const r = rango(req.headers.get('range'), app.total); if (r === false) return responde(null, 'application/octet-stream', 416, { 'content-range': `bytes */${app.total}` });
  const [a, b] = r || [0, app.total - 1], largo = b - a + 1;
  const cab = { 'content-length': String(largo), 'accept-ranges': 'bytes', ...(r ? { 'content-range': `bytes ${a}-${b}/${app.total}` } : {}) };
  if (req.method === 'HEAD') return responde(null, 'application/octet-stream', r ? 206 : 200, cab);
  const { readable, writable } = new FixedLengthStream(largo);
  const paso = (async () => {
    const w = writable.getWriter();
    try {
      let en = 0;
      for (let n = 0; n < app.tam.length; n++) {
        const de = Math.max(a, en), hasta = Math.min(b, en + app.tam[n] - 1);
        if (de <= hasta) { const t = await env.K.get(`p:${app.sha}:${n}`, 'arrayBuffer'); if (!t) throw new Error('falta un trozo'); await w.write(new Uint8Array(t, de - en, hasta - de + 1)); }
        en += app.tam[n];
      }
      await w.close();
    } catch (e) { await w.abort(e).catch(() => {}); }
  })();
  if (env.espera) env.espera(paso);
  return responde(readable, 'application/octet-stream', r ? 206 : 200, cab);
}
export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), [puerta, ...partes] = u.pathname.split('/').filter(Boolean), e = { K: env.K, espera: ctx && ctx.waitUntil ? p => ctx.waitUntil(p) : null };
    if (u.protocol !== 'https:') return nada();
    if (puerta === 'a') return aparato(req, e, partes, u.origin);
    if (puerta === 'robot') return robot(req, e, partes);
    if (puerta === 'i') return instalar(req, e, partes, u.origin);
    return nada();
  }
};
