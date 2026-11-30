const HUB = 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec';

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (!url.searchParams.get('voz')) return new Response('ok', { status: 200 });
    const cuerpo = request.method === 'POST' ? await request.text() : '{}';
    try {
      const r = await fetch(HUB + url.search, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: cuerpo || '{}',
        redirect: 'follow'
      });
      const texto = await r.text();
      return new Response(texto, { status: 200, headers: { 'Content-Type': 'application/json' } });
    } catch (e) {
      return new Response(JSON.stringify({ ok: false, error: 'puente' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
  }
};
