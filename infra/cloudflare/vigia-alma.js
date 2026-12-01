/* ═══ VIGÍA DE ALMA EN CLOUDFLARE (Juan eligió «A: correo + WhatsApp», 30-nov-2026) ═══════════════════════════════════
   Reemplaza al Vigía de GitHub (.github/workflows/vigia-alma.yml) mientras GitHub no corre sus procesos por horario.
   Cada 10 min (Cron Trigger) le pregunta al Hub si ALMA está viva: POST {"salud":1} al /exec (sin llave; el Hub solo dice
   ok, pulso y pulso_min). Tres intentos con 20 s entre uno y otro antes de decir que está caída, como el de GitHub.

   Tres estados y quién avisa:
     · sano   ALMA contesta y su reloj de cada minuto (procesarCola) corrió hace 10 min o menos. Nada que avisar.
     · reloj  ALMA contesta, pero el reloj no corre (pulso viejo o sin pulso): ALMA misma le escribe al principal por
              WhatsApp (robot del Hub, acción vigia_avisar, apps-script/vigia.js). Si el WhatsApp no sale, va el correo.
     · caida  ALMA no contesta o da error: el correo sale del «Vigía · correo» (vigia-correo/, un Apps Script aparte que
              solo manda correos), porque ALMA no puede avisar.
   Un aviso por caída y uno cuando vuelve, nunca cada 10 min: el estado vive en el KV compartido con el Kindle, en la
   clave «vigia:estado» (prefijo propio, no choca con «h1:»). Si pasa de reloj a caída, sale el correo (es peor); de caída a
   reloj, nada (sigue siendo la misma caída). Un aviso que no salió se reintenta en la siguiente vuelta (hasta 12 veces).
   Al volver: el correo «ALMA volvió» si hubo correo de caída, el WhatsApp si hubo WhatsApp, con cuánto duró; el Hub anota
   la caída en su registro aunque no haya WhatsApp.
   KV: se escribe solo cuando algo cambia y, sin cambios, cada 30 min (el latido que lee GET /estado y el respaldo de
   GitHub); así son ~50 escrituras al día y no 144.

   Secretos del Worker (nunca en el repo): ROBOT_TOKEN (la llave del robot del Hub), VIGIA_LLAVE (la llave compartida con
   el Vigía · correo; allá solo está su huella) y VIGIA_CORREO_URL (el /exec del Vigía · correo). Binding: KV.
   El destinatario del correo no pasa por aquí: el Hub se lo manda al Vigía · correo una vez al día.
   GET /estado devuelve el último estado, sin datos personales ni llaves (lo lee el workflow de GitHub para no avisar doble).
   Check con dobles: .github/vigia-alma.js. */

const HUB = 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec';
const VIGIA_V = 1;
const CLAVE_KV = 'vigia:estado';
const INTENTOS = 3, ESPERA_MS = 20000, PLAZO_MS = 45000, PLAZO_AVISO_MS = 60000;
const PULSO_MAX_MIN = 10;          // el Hub dice «sano» hasta 5 min; aquí hay margen para una vuelta larga de procesarCola
const LATIDO_KV_MIN = 30;
const MAX_INTENTOS_AVISO = 12;
const ERROR_RE = /\b(SyntaxError|TypeError|ReferenceError|RangeError)\b/;
const MOTIVOS = ['no_contesta', 'error'];

export default {
  async scheduled(evento, env, ctx) { ctx.waitUntil(vigiar(env, dependencias())); },
  async fetch(pedido, env) {
    const u = new URL(pedido.url);
    if (pedido.method === 'GET' && u.pathname === '/estado') return estadoPublico(env, Date.now());
    return new Response('Vigía de ALMA', { status: 404 });
  }
};

function dependencias() {
  return { pedir: (url, o) => fetch(url, o), dormir: ms => new Promise(r => setTimeout(r, ms)), ahora: () => Date.now() };
}

/* ── Leer lo que contestó el Hub ── */
function leerSalud(status, texto) {
  let j = null; try { j = JSON.parse(texto); } catch (e) {}
  if (j && j.ok === true) {
    const min = Number(j.pulso_min);
    if (j.pulso_min !== '' && j.pulso_min != null && isFinite(min) && min >= 0 && min <= PULSO_MAX_MIN) return { estado: 'sano', pulso_min: min };
    return { estado: 'reloj', pulso_min: isFinite(min) && j.pulso_min !== '' && j.pulso_min != null ? Math.round(min) : -1 };
  }
  const m = String(texto || '').match(ERROR_RE);
  return { estado: 'caida', motivo: status >= 200 && status < 500 && texto ? 'error' : 'no_contesta', detalle: m ? m[1] : '' };
}

async function preguntarSalud(d) {
  let ultima = { estado: 'caida', motivo: 'no_contesta', detalle: '' };
  for (let i = 0; i < INTENTOS; i++) {
    if (i) await d.dormir(ESPERA_MS);
    try {
      const r = await d.pedir(HUB, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{"salud":1}', redirect: 'follow', signal: AbortSignal.timeout(PLAZO_MS) });
      const lectura = leerSalud(r.status, await r.text());
      if (lectura.estado !== 'caida') return lectura;
      ultima = lectura;
    } catch (e) { ultima = { estado: 'caida', motivo: 'no_contesta', detalle: '' }; }
  }
  return ultima;
}

/* ── Qué avisar (puro: el estado anterior y lo que se leyó ahora) ──
   Estado guardado: { estado, desde, peor, motivo, detalle, pulso_min, avisado: { correo, whatsapp }, intentos, guardado }. */
function decidir(prev, lectura, ahora) {
  const p = prev && prev.estado ? prev : { estado: 'sano' };
  const avisos = [];
  if (lectura.estado === 'sano') {
    if (p.estado === 'sano') return { estado: { estado: 'sano', pulso_min: lectura.pulso_min, ultimo: p.ultimo || null }, avisos };
    const duracion = Math.max(0, Math.round((ahora - (Number(p.desde) || ahora)) / 60000));
    const av = p.avisado || {};
    if (av.correo) avisos.push({ canal: 'correo', tipo: 'volvio', desde: p.desde, duracion_min: duracion });
    avisos.push({ canal: 'hub', tipo: 'volvio', whatsapp: !!av.whatsapp, respaldo: av.whatsapp && !av.correo ? 'correo' : '',
      desde: p.desde, duracion_min: duracion, peor: p.peor || p.estado, motivo: p.motivo || '' });
    return { estado: { estado: 'sano', pulso_min: lectura.pulso_min, ultimo: { desde: p.desde, hasta: ahora, peor: p.peor || p.estado } }, avisos };
  }
  const nuevo = p.estado === 'sano';
  const caida = lectura.estado === 'caida';
  const s = {
    estado: lectura.estado,
    desde: nuevo ? ahora : p.desde,
    peor: caida || p.peor === 'caida' ? 'caida' : 'reloj',
    motivo: caida ? lectura.motivo : (nuevo ? 'reloj' : p.motivo || 'reloj'),
    detalle: caida ? lectura.detalle || '' : (nuevo ? '' : p.detalle || ''),
    pulso_min: lectura.estado === 'reloj' ? lectura.pulso_min : (nuevo ? -1 : p.pulso_min),
    avisado: nuevo ? { correo: false, whatsapp: false } : Object.assign({ correo: false, whatsapp: false }, p.avisado),
    intentos: nuevo ? 0 : Number(p.intentos) || 0,
    ultimo: p.ultimo || null
  };
  if (s.intentos >= MAX_INTENTOS_AVISO) return { estado: s, avisos };
  if (lectura.estado === 'reloj' && !s.avisado.correo && !s.avisado.whatsapp)
    avisos.push({ canal: 'hub', tipo: 'reloj', whatsapp: true, respaldo: 'correo', min: lectura.pulso_min, desde: s.desde });
  if (caida && !s.avisado.correo)
    avisos.push({ canal: 'correo', tipo: 'caida', desde: s.desde, motivo: MOTIVOS.indexOf(s.motivo) >= 0 ? s.motivo : 'no_contesta', detalle: s.detalle });
  return { estado: s, avisos };
}

/* ── Mandar ── */
async function postJson(d, url, cuerpo) {
  const r = await d.pedir(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(cuerpo), redirect: 'follow', signal: AbortSignal.timeout(PLAZO_AVISO_MS) });
  let j = null; try { j = JSON.parse(await r.text()); } catch (e) {}
  return j || { ok: false, error: 'http ' + r.status };
}
async function mandarCorreo(env, d, a) {
  if (!env.VIGIA_CORREO_URL || !env.VIGIA_LLAVE) return { ok: false, error: 'sin_config' };
  try {
    return await postJson(d, env.VIGIA_CORREO_URL, { vigia: 'aviso', llave: env.VIGIA_LLAVE, tipo: a.tipo, desde: a.desde,
      min: a.min, duracion_min: a.duracion_min, motivo: a.motivo || '', detalle: a.detalle || '' });
  } catch (e) { return { ok: false, error: 'no_contesta' }; }
}
async function mandarHub(env, d, a) {
  if (!env.ROBOT_TOKEN) return { ok: false, error: 'sin_config' };
  try {
    return await postJson(d, HUB, { dsBot: 1, token: env.ROBOT_TOKEN, action: 'vigia_avisar', tipo: a.tipo, whatsapp: !!a.whatsapp,
      min: a.min, desde: a.desde, duracion_min: a.duracion_min, peor: a.peor || '', motivo: a.motivo || '' });
  } catch (e) { return { ok: false, error: 'no_contesta' }; }
}

async function avisar(env, d, s, avisos) {
  const hechos = [];
  for (const a of avisos) {
    const r = a.canal === 'correo' ? await mandarCorreo(env, d, a) : await mandarHub(env, d, a);
    const listo = !!(r && r.ok);
    hechos.push(a.canal + ':' + a.tipo + ':' + (listo ? (r.vigente === false ? 'no_vigente' : 'ok') : 'falló ' + String((r && r.error) || '').slice(0, 40)));
    if (a.tipo === 'volvio') {
      if (a.canal === 'hub' && a.whatsapp && a.respaldo === 'correo' && !(listo && (r.whatsapp !== false || r.vigente === false))) {
        const rc = await mandarCorreo(env, d, { tipo: 'volvio', desde: a.desde, duracion_min: a.duracion_min });
        hechos.push('correo:volvio:' + (rc && rc.ok ? 'ok' : 'falló'));
      }
      continue;
    }
    if (listo && r.vigente === false) continue;   // el Hub vio que su reloj ya corre: nada que avisar
    if (listo) { s.avisado[a.canal === 'correo' ? 'correo' : 'whatsapp'] = true; continue; }
    if (a.respaldo === 'correo' && !s.avisado.correo) {
      const rc = await mandarCorreo(env, d, { tipo: a.tipo, desde: a.desde, min: a.min });
      hechos.push('correo:' + a.tipo + ':' + (rc && rc.ok ? 'ok' : 'falló'));
      if (rc && rc.ok) { s.avisado.correo = true; continue; }
    }
    s.intentos = (Number(s.intentos) || 0) + 1;
  }
  return hechos;
}

/* ── Una vuelta ── */
async function vigiar(env, d) {
  const ahora = d.ahora();
  let prev = null;
  try { prev = await env.KV.get(CLAVE_KV, 'json'); }
  catch (e) { console.log('vigía: no pude leer el KV, no aviso nada en esta vuelta'); return { ok: false, error: 'kv' }; }
  const lectura = await preguntarSalud(d);
  const { estado: s, avisos } = decidir(prev, lectura, ahora);
  const hechos = avisos.length ? await avisar(env, d, s, avisos) : [];
  const cambio = !prev || prev.estado !== s.estado || JSON.stringify(prev.avisado || null) !== JSON.stringify(s.avisado || null) ||
    Number(prev.intentos || 0) !== Number(s.intentos || 0) || ahora - (Number(prev.guardado) || 0) >= LATIDO_KV_MIN * 60000;
  if (cambio) {
    s.guardado = ahora;
    try { await env.KV.put(CLAVE_KV, JSON.stringify(s)); } catch (e) { console.log('vigía: no pude guardar el estado'); }
  }
  console.log('vigía: ' + lectura.estado + (lectura.pulso_min != null ? ' pulso ' + lectura.pulso_min + ' min' : '') +
    (lectura.motivo ? ' (' + lectura.motivo + ')' : '') + (hechos.length ? ' · ' + hechos.join(' · ') : '') + (cambio ? ' · guardado' : ''));
  return { ok: true, estado: s.estado, avisos: hechos, guardado: cambio };
}

/* ── GET /estado: solo el estado, sin llaves ni datos personales ── */
async function estadoPublico(env, ahora) {
  let s = null; try { s = await env.KV.get(CLAVE_KV, 'json'); } catch (e) {}
  const iso = t => (t ? new Date(Number(t)).toISOString() : null);
  const cuerpo = s ? { ok: true, v: VIGIA_V, estado: s.estado, desde: s.estado === 'sano' ? null : iso(s.desde), pulso_min: s.pulso_min == null ? null : s.pulso_min,
    revisado: iso(s.guardado), revisado_min: s.guardado ? Math.round((ahora - Number(s.guardado)) / 60000) : null,
    ultimo: s.ultimo ? { desde: iso(s.ultimo.desde), hasta: iso(s.ultimo.hasta), peor: s.ultimo.peor } : null }
    : { ok: true, v: VIGIA_V, estado: 'sin_datos', revisado: null, revisado_min: null };
  return new Response(JSON.stringify(cuerpo), { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
