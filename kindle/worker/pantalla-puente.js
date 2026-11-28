/* Worker de Cloudflare «kindle-pantalla»: la puerta de la pantalla de bloqueo del Kindle (#1128 T4).
   Apps Script no puede leer los encabezados de un pedido, y la llave del Kindle va en un encabezado, nunca en la URL.
   Este Worker solo hace de puerta: lee la llave del encabezado X-Kindle-Llave, se la pasa al Hub en el CUERPO de un POST
   de formulario (kpant=1; apps-script/kindlepantalla.js la revisa y dibuja la imagen) y devuelve el PNG. No guarda nada,
   no tiene llaves escritas y no necesita variables. Se pega tal cual en Cloudflare (pasos en kindle/extension/pantalla-spacio/README.md).
   Rutas:
     GET /                  camino A (extensión KUAL): encabezados X-Kindle-Llave, X-Kindle-Bateria, X-Kindle-Cargando,
                            X-Kindle-Modo (opcional), y ?ancho=758&alto=1024 → 200 image/png, o 204 si el modo no lleva imagen
                            (Portada del libro, Apagado). Encabezados de vuelta: X-Modo, X-Actualizado.
     GET /api/display       camino B (KOReader con el plugin de TRMNL apuntando a este Worker, «BYOS»): la llave en el
                            encabezado Access-Token → JSON { image_url, filename, refresh_rate }. La imagen se baja de
     GET /imagen/<boleto>.png  con un boleto de un solo uso que vence a los 2 minutos (nunca con la llave). */
const HUB = 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec';
const LLAVE_OK = /^kdl_[a-f0-9]{64}$/;

async function alHub(campos) {
  const r = await fetch(HUB, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(Object.assign({ kpant: '1' }, campos)).toString(), redirect: 'follow' });
  try { return await r.json(); } catch (e) { return { ok: false, estado: 502, error: 'El Hub no respondió bien (' + r.status + ').' }; }
}
function texto(t, status, extra) { return new Response(t + '\n', { status, headers: Object.assign({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, extra || {}) }); }
function png(b64, extra) {
  const bin = atob(b64), b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return new Response(b, { status: 200, headers: Object.assign({ 'Content-Type': 'image/png', 'Cache-Control': 'no-store' }, extra || {}) });
}
const num = (v, def) => (/^\d{1,4}$/.test(String(v || '')) ? String(v) : def);

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method !== 'GET') return texto('Solo GET.', 405);
    // La llave nunca viaja en la URL: si alguien la pone ahí, no se usa y se avisa.
    if (/kdl_|llave|token/i.test(url.search)) return texto('La llave va en el encabezado X-Kindle-Llave, nunca en la URL.', 400);

    const boleto = /^\/imagen\/([a-f0-9]{32})\.png$/.exec(url.pathname);
    if (boleto) {
      const j = await alHub({ op: 'recoger', boleto: boleto[1] });
      return j.ok && j.png ? png(j.png) : texto(j.error || 'No está.', j.estado || 404);
    }

    if (url.pathname === '/api/display') {
      const llave = request.headers.get('Access-Token') || request.headers.get('X-Kindle-Llave') || '';
      if (!LLAVE_OK.test(llave)) return Response.json({ status: 500, error: 'Falta la llave de la pantalla en Access-Token.' }, { status: 401 });
      const j = await alHub({ op: 'boleto', llave, ancho: num(request.headers.get('Width'), '758'), alto: num(request.headers.get('Height'), '1024'),
        bateria: num(request.headers.get('X-Kindle-Bateria'), ''), cargando: request.headers.get('X-Kindle-Cargando') === '1' ? '1' : '0' });
      if (!j.ok) return Response.json({ status: 500, error: j.error || 'No se pudo.' }, { status: j.estado || 502 });
      const cada = (j.renovar && j.renovar.bateria ? j.renovar.bateria : 30) * 60;
      if (!j.boleto) return Response.json({ status: 202, refresh_rate: cada, modo: j.modo });
      return Response.json({ status: 0, image_url: url.origin + '/imagen/' + j.boleto + '.png', filename: 'spacio-' + j.modo + '-' + String(j.actualizado || '').replace(':', ''), refresh_rate: cada, update_firmware: false });
    }

    if (url.pathname === '/' || url.pathname === '/pantalla') {
      const llave = request.headers.get('X-Kindle-Llave') || '';
      if (!LLAVE_OK.test(llave)) return texto('Falta la llave de la pantalla en el encabezado X-Kindle-Llave.', 401);
      const modo = String(request.headers.get('X-Kindle-Modo') || '');
      const j = await alHub({ llave, ancho: num(url.searchParams.get('ancho'), '758'), alto: num(url.searchParams.get('alto'), '1024'),
        bateria: num(request.headers.get('X-Kindle-Bateria'), ''), cargando: request.headers.get('X-Kindle-Cargando') === '1' ? '1' : '0',
        modo: /^[a-z]{3,10}$/.test(modo) ? modo : '' });
      if (!j.ok) return texto(j.error || 'No se pudo.', j.estado || 502);
      const extra = { 'X-Modo': j.modo || '', 'X-Actualizado': j.actualizado || '' };
      return j.png ? png(j.png, extra) : new Response(null, { status: 204, headers: Object.assign({ 'Cache-Control': 'no-store' }, extra) });
    }
    return texto('No existe.', 404);
  }
};
