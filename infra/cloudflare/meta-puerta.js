/* Puerta de los mensajes de Meta (Worker «meta-puerta»). Decisión 186 (docs/decisiones/186-puerta-de-los-mensajes-de-meta.md)
   Meta (WhatsApp, Instagram y Messenger) manda aquí sus webhooks en vez de al /exec del Hub, porque Apps Script no deja
   leer la cabecera X-Hub-Signature-256. Este Worker no guarda ninguna llave: mete el cuerpo exacto (base64) y la firma en
   un sobre {puertaMeta:1, firma, crudo64} y el Hub la comprueba con el secreto de la app (apps-script/metapuerta.js).
   · GET hub.mode=subscribe: pasa al Hub solo hub.mode, hub.verify_token y hub.challenge (el Verify token sigue en el Hub).
   · POST sin firma con forma de Meta: 401, sin molestar al Hub. Cuerpo vacío o de más de 1 MB: 413.
   · Si el Hub no contesta: 502, para que Meta lo reintente (Meta reintenta todo lo que no es 200). */
const HUB = 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec';
const MAX_BYTES = 1024 * 1024;
const PARAMS_META = ['hub.mode', 'hub.verify_token', 'hub.challenge'];

function base64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
const texto = (t, status) => new Response(t, { status: status || 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === 'GET') {
      if (url.searchParams.get('hub.mode') !== 'subscribe') return texto('puerta de Meta');
      const q = new URLSearchParams();
      PARAMS_META.forEach(k => { if (url.searchParams.has(k)) q.set(k, url.searchParams.get(k)); });
      try {
        const r = await fetch(HUB + '?' + q.toString(), { redirect: 'follow' });
        return texto(await r.text());
      } catch (e) { return texto('hub', 502); }
    }
    if (request.method !== 'POST') return texto('no', 405);
    const firma = String(request.headers.get('x-hub-signature-256') || '').trim().toLowerCase();
    if (!/^sha256=[0-9a-f]{64}$/.test(firma)) return texto('sin firma', 401);
    const crudo = new Uint8Array(await request.arrayBuffer());
    if (!crudo.length || crudo.length > MAX_BYTES) return texto('tamaño', 413);
    try {
      const r = await fetch(HUB, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ puertaMeta: 1, firma, crudo64: base64(crudo) }),
        redirect: 'follow'
      });
      return r.ok ? texto('ok') : texto('hub', 502);
    } catch (e) { return texto('hub', 502); }
  }
};
