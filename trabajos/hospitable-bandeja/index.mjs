/* Trabajo en la nube «hub-hospitable-bandeja» (Cloud Run Job, cada 5 min; Servidor A, rebanada 1).
   La lectura adelantada del respaldo de la bandeja: hace en Hospitable los mismos GET que haría sincronizarInbox_ del Hub
   y deja las respuestas en la hoja de Alma (pestaña ALMA_JOB_HOSP) con UN solo batchUpdate, más su corrida en ALMA_JOBS.
   El Hub las aplica con su propio código y su candado (apps-script/jobhospitable.js): este trabajo NUNCA escribe en
   ALMA_INBOX. Sin «activo = 1» en ALMA_JOBS (la bandera JOB_HOSPITABLE_ON del Hub) no llama a Hospitable.

   Node 20, sin dependencias. Variables (las pone el despliegue; nada de esto va en el repo):
     HUB_SHEET_ALMA_ID   la hoja de Alma (variable del repo en GitHub)
     HOSPITABLE_TOKEN    la llave de Hospitable (Secret Manager, «hospitable-token»)
     QUIETA_MIN          cada cuánto se relee una conversación quieta (60, como CUPO_RESPALDO_QUIETA_MIN del Hub)
   El acceso a la hoja sale de la cuenta de servicio del trabajo (servidor de metadatos de Cloud Run; sin llave en JSON).
   Prueba con dobles: node .github/job-hospitable.js */

import { pathToFileURL } from 'node:url';

export const HOSP_API = 'https://public.api.hospitable.com/v2';
export const JOB = 'hospitable_bandeja';
export const JOBS_CAB = ['job', 'activo', 'corrida', 'ok', 'resumen', 'error', 'ids', 'estado', 'filas', 'version', 'actualizado'];
export const PARTES = 20, TROZO = 45000;            // como JOBH_PARTES_ del Hub; una celda guarda 50 000 caracteres
export const ACTIVA_H = 2, TOP = 15, VENTANA_H = 48, COLA_ULTIMAS = 150;
export const DETALLE_H = 3;                          // la ficha de la reserva (preContexto_ del Hub) se vuelve a traer cada 3 h
const VERSION = 'r1-2026-11-26';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SOLO_HUB = /^(wa|llamada|ig|fb|mail):/;       // viven solo en las hojas del Hub: no se piden a Hospitable

/* ── Fechas de la hoja ── con UNFORMATTED_VALUE una fecha llega como número de serie (días desde 1899-12-30, en la zona
   de la hoja); un texto ISO llega tal cual. */
export function msDe(x, zona) {
  if (x === '' || x == null) return NaN;
  if (typeof x === 'number') {
    const ingenuo = Math.round((x - 25569) * 86400000);
    return ingenuo - desfase(zona, ingenuo);
  }
  return new Date(String(x)).getTime();
}
function desfase(zona, ms) {   // minutos de la zona en ms (hora local - UTC)
  if (!zona) return 0;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .formatToParts(new Date(ms)).map(o => [o.type, o.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000;
}

/* ── Qué conversaciones (lo mismo que sincronizarInbox_ + respaldoPorLeer_ del Hub) ── */
export function elegir({ inbox, cola, log, zona, marcas, ahora, quietaMin }) {
  const limite = ahora - VENTANA_H * 3600000, ids = {};
  (inbox || []).forEach(v => { const t = msDe(v[10], zona); if (t >= limite) ids[v[0]] = t; });
  [cola, log].forEach(col => (col || []).slice(-COLA_ULTIMAS).forEach(v => { const id = v == null ? '' : String(v); if (id && ids[id] == null) ids[id] = 0; }));
  const top = Object.keys(ids).sort((a, b) => ids[b] - ids[a]).slice(0, TOP);
  const quieta = quietaMin * 60000, nuevas = Object.assign({}, marcas || {});
  const leer = !quieta ? top : top.filter(id => {
    const activa = (Number(ids[id]) || 0) >= ahora - ACTIVA_H * 3600000, ult = Number(nuevas[id] || 0);
    return activa || !ult || ahora - ult >= quieta - 30000;
  });
  leer.forEach(id => { nuevas[id] = ahora; });
  Object.keys(nuevas).forEach(id => { if (ahora - nuevas[id] > 6 * 3600000) delete nuevas[id]; });   // como la caché del Hub (6 h)
  return { leer, marcas: nuevas };
}

/* ── Qué GET haría el Hub por cada conversación (las rutas, letra por letra, de hiloConv_, reservaDeConsulta_,
   preContexto_ e inquiryDatos_ en Código.js). vinc: ALMA_VINCULOS (clave → valor). ── */
export const rutaMensajes = id => '/reservations/' + id + '/messages';
export const rutaReserva = id => '/reservations/' + id + '?include=properties,property,guest';
export const rutaBuscarReserva = cid => '/reservations?conversation_id=' + encodeURIComponent(cid) + '&per_page=5';
export const rutaConsultaMensajes = uid => '/inquiries/' + uid + '?include=messages';
export const rutaConsulta = uid => '/inquiries/' + uid + '?include=properties,listings,guest';

export async function leerConversacion(id, { vinc, detalle, get }) {
  if (SOLO_HUB.test(id)) return;
  if (id.indexOf('inq:') !== 0) {
    await get(rutaMensajes(id));
    if (detalle(id)) await get(rutaReserva(id));
    return;
  }
  const uid = id.slice(4);
  let res = vinc['inqres_' + uid] || '';
  if (!res) {
    const cid = vinc['inqcid_' + uid] || uid;
    const r = await get(rutaBuscarReserva(cid));
    const d = r.code === 200 ? ((r.json && r.json.data) || []).filter(x => x && x.id && String(x.id) !== uid && String(x.id) !== cid) : [];
    if (d.length) res = String(d[0].id);
  }
  if (res) {
    await get(rutaMensajes(res));
    if (detalle(id)) await get(rutaReserva(res));
  } else {
    await get(rutaConsultaMensajes(uid));
    if (detalle(id)) await get(rutaConsulta(uid));
  }
}

/* El JSON de una respuesta, en trozos para las celdas; null si no cabe (el Hub lo pide él mismo). */
export function trozos(texto) {
  if (texto.length > PARTES * TROZO) return null;
  const out = []; for (let i = 0; i < PARTES; i++) out.push(texto.slice(i * TROZO, (i + 1) * TROZO));
  return out;
}

/* ── Hospitable (como hosp_: hasta 2 reintentos con un 429, respetando Retry-After corto) ── */
export function clienteHospitable(token, f = fetch) {
  return async ruta => {
    let r = null;
    for (let k = 0; k < 3; k++) {
      try { r = await f(HOSP_API + ruta, { headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) }); }
      catch (e) { return { code: 0, error: String(e && e.message || e).slice(0, 120) }; }
      if (r.status !== 429 || k === 2) break;
      const ra = Number(r.headers.get('retry-after')) || 0;
      await new Promise(ok => setTimeout(ok, Math.min(6000, ra ? ra * 1000 : 1500 * (k + 1)) + Math.floor(Math.random() * 400)));
    }
    const texto = await r.text(); let json = null; try { json = JSON.parse(texto); } catch (e) {}
    return { code: r.status, json, texto };
  };
}

/* ── Google Sheets (API de valores) con la cuenta de servicio del trabajo ── */
async function tokenGoogle() {
  if (process.env.GOOGLE_OAUTH_ACCESS_TOKEN) return process.env.GOOGLE_OAUTH_ACCESS_TOKEN;   // solo para probar a mano
  const u = 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token?scopes=' + encodeURIComponent('https://www.googleapis.com/auth/spreadsheets');
  const r = await fetch(u, { headers: { 'Metadata-Flavor': 'Google' } });
  if (!r.ok) throw new Error('token de Google: HTTP ' + r.status);
  return (await r.json()).access_token;
}
export function clienteHojas(hojaId, token, f = fetch) {
  const base = 'https://sheets.googleapis.com/v4/spreadsheets/' + encodeURIComponent(hojaId);
  const pedir = async (url, opt = {}) => {
    const r = await f(url, Object.assign({}, opt, { headers: Object.assign({ Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, opt.headers || {}) }));
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('Sheets HTTP ' + r.status + ': ' + String((j.error && j.error.message) || '').slice(0, 200));
    return j;
  };
  return {
    meta: () => pedir(base + '?fields=' + encodeURIComponent('properties.timeZone,sheets.properties(title,gridProperties.rowCount)')),
    leer: rangos => pedir(base + '/values:batchGet?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER&' + rangos.map(r => 'ranges=' + encodeURIComponent(r)).join('&'))
      .then(j => (j.valueRanges || []).map(v => v.values || [])),
    escribir: data => pedir(base + '/values:batchUpdate', { method: 'POST', body: JSON.stringify({ valueInputOption: 'RAW', data }) })
  };
}
const col = n => { let s = ''; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

/* ── Una corrida ── */
export async function correr({ hojas, hospitable, ahora = Date.now(), quietaMin = 60, log = console.log }) {
  const t0 = ahora, corrida = new Date(t0).toISOString();
  const meta = await hojas.meta(), zona = (meta.properties || {}).timeZone || '';
  const filasDe = {}; (meta.sheets || []).forEach(s => { filasDe[s.properties.title] = (s.properties.gridProperties || {}).rowCount || 0; });
  if (!filasDe.ALMA_JOBS || !filasDe.ALMA_JOB_HOSP) throw new Error('faltan las pestañas ALMA_JOBS o ALMA_JOB_HOSP: corre el robot job_estado en el Hub');
  const hay = t => filasDe[t] >= 2;
  const leerVarias = async pares => {   // [[clave, rango]] → { clave: filas }, en una sola lectura; sin pestaña, []
    const con = pares.filter(p => p[1]), out = {};
    const vs = con.length ? await hojas.leer(con.map(p => p[1])) : [];
    pares.forEach(p => { out[p[0]] = []; }); con.forEach((p, i) => { out[p[0]] = vs[i] || []; });
    return out;
  };
  const L1 = await leerVarias([
    ['jobs', 'ALMA_JOBS!A1:' + col(JOBS_CAB.length - 1) + '50'],
    ['inbox', hay('ALMA_INBOX') && 'ALMA_INBOX!A2:K' + filasDe.ALMA_INBOX],
    ['cabCola', hay('ALMA_COLA') && 'ALMA_COLA!1:1'], ['cabLog', hay('ALMA_LOG') && 'ALMA_LOG!1:1'],
    ['vinc', hay('ALMA_VINCULOS') && 'ALMA_VINCULOS!A2:B' + filasDe.ALMA_VINCULOS]]);
  const { jobs, inbox, cabCola, cabLog } = L1, vincV = L1.vinc;
  const fi = jobs.findIndex((v, i) => i > 0 && String(v[0]) === JOB);
  if (fi < 0) throw new Error('falta la fila «' + JOB + '» en ALMA_JOBS: corre el robot job_estado en el Hub');
  const fila = fi + 1, est = {}; JOBS_CAB.forEach((k, i) => { est[k] = (jobs[fi] || [])[i]; });
  const estado = (() => { try { return JSON.parse(String(est.estado || '{}')) || {}; } catch (e) { return {}; } })();
  const filasAntes = Number(est.filas) || 0;
  const guardarEstado = (cambios) => {
    const o = Object.assign({}, est, cambios, { version: VERSION, actualizado: new Date().toISOString() });
    return { range: 'ALMA_JOBS!C' + fila + ':' + col(JOBS_CAB.length - 1) + fila, values: [JOBS_CAB.slice(2).map(k => o[k] == null ? '' : String(o[k]))] };
  };
  if (String(est.activo) !== '1') {   // la bandera del Hub está apagada: no se llama a Hospitable
    await hojas.escribir([guardarEstado({ resumen: 'en espera: JOB_HOSPITABLE_ON no está en 1 en el Hub', error: '' })]);
    return { activo: false };
  }

  /* La cola y el log: la columna reservation_id entera (la API no devuelve las filas vacías del final, así que la última
     es la última con dato); de ahí, las últimas 150 como el Hub. */
  const colDe = (cab, tab) => { const c = ((cab[0] || []).map(x => String(x).trim())).indexOf('reservation_id'); return c < 0 || !hay(tab) ? '' : tab + '!' + col(c) + '2:' + col(c) + filasDe[tab]; };
  const L2 = await leerVarias([['cola', colDe(cabCola, 'ALMA_COLA')], ['log', colDe(cabLog, 'ALMA_LOG')]]);
  const vinc = {}; vincV.forEach(v => { if (v[0]) vinc[String(v[0])] = String(v[1] == null ? '' : v[1]); });

  const { leer, marcas } = elegir({ inbox, cola: L2.cola.map(v => v[0]), log: L2.log.map(v => v[0]), zona, marcas: estado.isync, ahora: t0, quietaMin });
  const sinDatos = {}; inbox.forEach(v => { if (!(v[1] && v[2] && v[4] && v[6])) sinDatos[String(v[0])] = 1; });   // sin código, huésped, propiedad o llegada
  const det = Object.assign({}, estado.detalle || {});
  const detalle = id => { const ok = sinDatos[id] || !det[id] || t0 - det[id] >= DETALLE_H * 3600000; if (ok) det[id] = t0; return ok; };

  const respuestas = {}, errores = [];
  const get = async ruta => {
    if (respuestas[ruta]) return respuestas[ruta];
    const r = await hospitable(ruta); respuestas[ruta] = r;
    if (r.code !== 200) errores.push(r.code + ' ' + ruta.split('?')[0].replace(/[0-9a-f-]{20,}/gi, '…'));
    return r;
  };
  for (const id of leer) { try { await leerConversacion(String(id), { vinc, detalle, get }); } catch (e) { errores.push(String(e.message || e).slice(0, 80)); } }
  Object.keys(det).forEach(id => { if (t0 - det[id] > 12 * 3600000) delete det[id]; });

  /* Las filas: ruta · code · leído · json en trozos. Solo las 200 (lo demás el Hub lo pide él mismo). */
  const filas = [];
  Object.keys(respuestas).forEach(ruta => {
    const r = respuestas[ruta]; if (r.code !== 200 || !r.texto) return;
    const p = trozos(r.texto); if (!p) { errores.push('muy grande ' + ruta.split('?')[0].replace(/[0-9a-f-]{20,}/gi, '…')); return; }
    filas.push([ruta, '200', corrida].concat(p));
  });
  const ancho = 3 + PARTES, alto = Math.max(filas.length, filasAntes);
  while (filas.length < alto) filas.push(Array.from({ length: ancho }, () => ''));   // borra lo que quedó de la corrida anterior
  const data = [];
  if (alto) data.push({ range: 'ALMA_JOB_HOSP!A2:' + col(ancho - 1) + (alto + 1), values: filas });
  const llamadas = Object.keys(respuestas).length, okN = filas.filter(f => f[0]).length;
  data.push(guardarEstado({ corrida, ok: '1', resumen: leer.length + ' conversaciones · ' + llamadas + ' llamadas a Hospitable · ' + okN + ' respuestas guardadas', error: errores.slice(0, 8).join(' | '),
    ids: JSON.stringify(leer), estado: JSON.stringify({ isync: marcas, detalle: det }), filas: String(okN) }));
  await hojas.escribir(data);   // un solo batchUpdate: respuestas + corrida
  log(JSON.stringify({ corrida, conversaciones: leer.length, llamadas, guardadas: okN, errores: errores.length }));
  return { activo: true, leer, llamadas, guardadas: okN, errores };
}

async function main() {
  const hojaId = process.env.HUB_SHEET_ALMA_ID, token = process.env.HOSPITABLE_TOKEN;
  if (!hojaId) throw new Error('falta HUB_SHEET_ALMA_ID');
  const hojas = clienteHojas(hojaId, await tokenGoogle());
  try {
    if (!token) throw new Error('falta HOSPITABLE_TOKEN (Secret Manager «hospitable-token»)');
    await correr({ hojas, hospitable: clienteHospitable(token), quietaMin: Number(process.env.QUIETA_MIN || 60) });
  } catch (e) {
    /* Falla: se anota el intento en ALMA_JOBS sin mover «corrida» (la última buena); el Hub vuelve a sondear a los 30 min. */
    console.error('corrida: ' + (e && e.stack || e));
    try {
      const meta = await hojas.meta(); const filas = (meta.sheets || []).find(s => s.properties.title === 'ALMA_JOBS');
      if (filas) {
        const [jobs] = await hojas.leer(['ALMA_JOBS!A1:A50']), fi = jobs.findIndex((v, i) => i > 0 && String(v[0]) === JOB);
        if (fi >= 0) await hojas.escribir([{ range: 'ALMA_JOBS!D' + (fi + 1) + ':F' + (fi + 1), values: [['0', 'falló', String(e && e.message || e).slice(0, 300)]] },
          { range: 'ALMA_JOBS!J' + (fi + 1) + ':K' + (fi + 1), values: [[VERSION, new Date().toISOString()]] }]);
      }
    } catch (e2) { console.error('no pude anotar la falla: ' + e2); }
    process.exitCode = 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(e => { console.error(e); process.exitCode = 1; });
