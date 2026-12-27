/* Puerta de Los 4 (Worker «los4-puerta»). Decisión 218 (docs/decisiones/218-los-4-con-dos-cerebros.md)
   Lo único que la sesión de Claude Code de Los 4 puede abrir en la red. Pasa al Hub sus tres pedidos y nada más:
   · la dirección del Hub es fija: nada de lo que llega (ruta, parámetros, cuerpo o cabeceras) la cambia;
   · solo POST con un JSON de cuatro_sigue, cuatro_usar o cuatro_devolver, con su id y su llave, y solo los campos de cada uno;
   · él mismo sigue las redirecciones y devuelve solo JSON: ni cabeceras, ni enlaces, ni páginas de otro sitio.
   No guarda nada, no escribe registros y no lleva llaves: la llave la comprueba el Hub (apps-script/cuatrocerebro.js).
   Check con dobles: .github/cuatro-cerebro.js (sección 10). */
const HUB = 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec';
const MAX_BYTES = 40000;
const CAMPOS = { cuatro_sigue: [], cuatro_usar: ['n', 'u', 'herramienta', 'entrada'], cuatro_devolver: ['n', 'motivo'] };

const json = (o, status) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status: status || 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const no = (error, status) => json({ ok: false, error }, status);

export default {
  async fetch(request) {
    if (request.method !== 'POST') return no('no', 405);
    if (Number(request.headers.get('content-length')) > MAX_BYTES) return no('tamaño', 413);
    const crudo = await request.text();
    if (!crudo || new TextEncoder().encode(crudo).length > MAX_BYTES) return no('tamaño', 413);
    let b = null;
    try { b = JSON.parse(crudo); } catch (e) { return no('json', 400); }
    if (!b || typeof b !== 'object' || Array.isArray(b) || !Object.prototype.hasOwnProperty.call(CAMPOS, String(b.action))) return no('acción', 403);
    if (!/^c4\d{6,20}$/.test(String(b.id || '')) || !/^[\w-]{20,200}$/.test(String(b.llave || ''))) return no('llave', 403);
    const pedido = { mejora: 1, action: String(b.action), id: String(b.id), llave: String(b.llave) };
    CAMPOS[pedido.action].forEach(k => { if (b[k] !== undefined) pedido[k] = b[k]; });
    try {
      const r = await fetch(HUB, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pedido), redirect: 'follow' });
      const t = await r.text();
      if (!r.ok) return no('hub', 502);
      JSON.parse(t);   // una página de error de Google no es una respuesta del Hub
      return json(t);
    } catch (e) { return no('hub', 502); }
  }
};
