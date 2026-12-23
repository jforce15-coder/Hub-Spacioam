// ontai.app: la página y su lista de espera. La lista vive en un Durable Object (no en el KV, que comparte cupo con el Hub).
// Leerla pide el secreto LISTA_LLAVE (solo en Cloudflare).
import { DurableObject } from 'cloudflare:workers';
import PAGINA from './index.html';
import NUEVA from './nueva.html';
import f0 from './f/cierre-1200.webp';
import f1 from './f/cierre-720.webp';
import f2 from './f/comedor-1200.webp';
import f3 from './f/comedor-720.webp';
import f4 from './f/compartir.jpg';
import f5 from './f/emprendedor-1200.webp';
import f6 from './f/emprendedor-720.webp';
import f7 from './f/negocios-1200.webp';
import f8 from './f/negocios-720.webp';
import f9 from './f/panaderia-1200.webp';
import f10 from './f/panaderia-720.webp';
import f11 from './f/tienda-1200.webp';
import f12 from './f/tienda-720.webp';
import f13 from './f/veterinaria-1200.webp';
import f14 from './f/veterinaria-720.webp';
const FOTOS = { '/f/cierre-1200.webp': f0, '/f/cierre-720.webp': f1, '/f/comedor-1200.webp': f2, '/f/comedor-720.webp': f3, '/f/compartir.jpg': f4, '/f/emprendedor-1200.webp': f5, '/f/emprendedor-720.webp': f6, '/f/negocios-1200.webp': f7, '/f/negocios-720.webp': f8, '/f/panaderia-1200.webp': f9, '/f/panaderia-720.webp': f10, '/f/tienda-1200.webp': f11, '/f/tienda-720.webp': f12, '/f/veterinaria-1200.webp': f13, '/f/veterinaria-720.webp': f14 };
const SEG = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'" };
const js = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SEG } });
const limpio = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().slice(0, n);
const CUANTAS = ['', 'Hasta 50', 'De 51 a 150', 'De 151 a 300', 'Más de 300'];
export class Lista extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.q = ctx.storage.sql;
    this.q.exec('CREATE TABLE IF NOT EXISTS lista (contacto TEXT PRIMARY KEY, negocio TEXT, cuantas TEXT, ts INTEGER)');
    this.q.exec('CREATE TABLE IF NOT EXISTS freno (k TEXT PRIMARY KEY, n INTEGER, hasta INTEGER)'); }
  pasa(k, tope, ms) { const t = Date.now(); this.q.exec('DELETE FROM freno WHERE hasta < ?', t);
    const r = [...this.q.exec('SELECT n FROM freno WHERE k = ?', k)][0]; if (r && r.n >= tope) return false;
    this.q.exec('INSERT INTO freno VALUES (?, 1, ?) ON CONFLICT(k) DO UPDATE SET n = n + 1', k, t + ms); return true; }
  apuntar(d, quien) { if (!this.pasa('ip:' + quien, 5, 3600000) || !this.pasa('dia', 500, 86400000)) return false;
    this.q.exec('INSERT INTO lista VALUES (?, ?, ?, ?) ON CONFLICT(contacto) DO UPDATE SET negocio = excluded.negocio, cuantas = excluded.cuantas', d.contacto, d.negocio, d.cuantas, Date.now()); return true; }
  todos() { return [...this.q.exec('SELECT * FROM lista ORDER BY ts')]; }
  borrar(c) { this.q.exec('DELETE FROM lista WHERE contacto = ?', c); return true; }
}
const huella = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
async function apuntar(req, env, u) {
  if (req.headers.get('origin') !== u.origin) return js({ ok: false, error: 'Abre la página otra vez.' }, 403);
  const t = await req.text(); if (t.length > 2000) return js({ ok: false, error: 'Son demasiados datos.' }, 413);
  let b; try { b = JSON.parse(t); } catch (e) { b = null; } if (!b || typeof b !== 'object') return js({ ok: false, error: 'No se entendió.' }, 400);
  if (b.web) return js({ ok: true });   // casilla escondida: la llenan los robots
  const d = { negocio: limpio(b.negocio, 80), contacto: limpio(b.contacto, 120).toLowerCase(), cuantas: CUANTAS.includes(b.cuantas) ? b.cuantas : '' };
  const correo = /^\S+@\S+\.\S+$/.test(d.contacto), tel = d.contacto.replace(/\D/g, '');
  if (!d.negocio || !(correo || (tel.length >= 8 && tel.length <= 15))) return js({ ok: false, error: 'Escribe tu negocio y un correo o WhatsApp completo.' }, 400);
  if (!correo) d.contacto = tel;
  const quien = await huella((req.headers.get('cf-connecting-ip') || '') + env.LISTA_LLAVE);
  if (!await env.LISTA.get(env.LISTA.idFromName('espera')).apuntar(d, quien)) return js({ ok: false, error: 'Hay muchos intentos. Prueba más tarde.' }, 429);
  return js({ ok: true });
}
export default { async fetch(req, env) {
  const u = new URL(req.url);
  if (u.hostname === 'www.ontai.app') return Response.redirect('https://ontai.app' + u.pathname + u.search, 301);
  if (u.pathname === '/avisame') return req.method === 'POST' ? apuntar(req, env, u) : js({ ok: false }, 405);
  if (u.pathname === '/lista') {
    const dado = await huella(req.headers.get('authorization') || ''), bueno = await huella('Bearer ' + env.LISTA_LLAVE);
    if (!env.LISTA_LLAVE || dado !== bueno) return js({ ok: false }, 404);
    const l = env.LISTA.get(env.LISTA.idFromName('espera'));
    if (req.method === 'DELETE') return js({ ok: await l.borrar(u.searchParams.get('contacto') || '') });
    return js({ ok: true, lista: await l.todos() });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return js({ ok: false }, 405);
  if (u.pathname === '/robots.txt') return new Response(u.hostname === 'ontai.app' ? 'User-agent: *\nAllow: /\n' : 'User-agent: *\nDisallow: /\n', { headers: SEG });
  if (Object.hasOwn(FOTOS, u.pathname)) return new Response(req.method === 'HEAD' ? null : FOTOS[u.pathname], { headers: { 'content-type': u.pathname.endsWith('.jpg') ? 'image/jpeg' : 'image/webp', 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' } });
  if (u.pathname !== '/' && u.pathname !== '/nueva') return Response.redirect(u.origin + '/', 302);
  const h = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate', ...SEG };
  if (u.hostname !== 'ontai.app' || u.pathname !== '/') h['x-robots-tag'] = 'noindex';
  return new Response(req.method === 'HEAD' ? null : u.pathname === '/nueva' ? NUEVA : PAGINA, { headers: h });
} };
