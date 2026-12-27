// El portero del Navegador de la casa: todo lo que pide Chromium sale por aquí (proxy en 127.0.0.1, puerto al azar).
// Decisión 210 (docs/decisiones/210-navegador-de-la-casa.md). Cubre lo que la regla de cada pedido no ve: las redirecciones,
// los websockets y un nombre que cambia de dirección a medio camino (DNS rebinding). Solo los puertos 80 y 443; cada conexión va
// a la dirección ya revisada por ipSegura, nunca a una de la casa. Sin dependencias: la revisión del repo lo prueba (parte 7).
import http from 'node:http';
import net from 'node:net';
import { ipSegura } from './regla.mjs';

const PUERTOS = new Set([80, 443]);
const no = (s, c) => { try { s.end('HTTP/1.1 403 Solo mira\r\nConnection: close\r\n\r\n'); } catch { /* ya cerrado */ } if (c) c.n++; };

export function abrirPortero() {
  const cortados = { n: 0 };
  const srv = http.createServer(async (req, res) => {   // http:// sin cifrar: forma absoluta (http://host/ruta)
    let u; try { u = new URL(req.url); } catch { res.writeHead(400).end(); return; }
    const puerto = Number(u.port || 80), ip = u.protocol === 'http:' && PUERTOS.has(puerto) && (req.method === 'GET' || req.method === 'HEAD') ? await ipSegura(u.hostname) : '';
    if (!ip) { cortados.n++; res.writeHead(403).end('Solo mira'); return; }
    const cab = { ...req.headers, host: u.host }; delete cab['proxy-connection']; delete cab['proxy-authorization'];
    const sale = http.request({ host: ip, port: puerto, path: u.pathname + u.search, method: req.method, headers: cab }, (r) => { res.writeHead(r.statusCode || 502, r.headers); r.pipe(res); });
    sale.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
    sale.end();
  });
  srv.on('connect', async (req, socket, cabeza) => {   // https y wss: un túnel CONNECT host:puerto
    socket.on('error', () => {});
    const m = /^(\[[^\]]+\]|[^:]+):(\d+)$/.exec(String(req.url || '')), puerto = m ? Number(m[2]) : 0;
    const ip = m && PUERTOS.has(puerto) ? await ipSegura(m[1]) : '';
    if (!ip) return no(socket, cortados);
    const sale = net.connect(puerto, ip, () => { socket.write('HTTP/1.1 200 Connection Established\r\n\r\n'); if (cabeza && cabeza.length) sale.write(cabeza); sale.pipe(socket); socket.pipe(sale); });
    sale.on('error', () => socket.destroy());
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ puerto: srv.address().port, cortados, cerrar: () => srv.close() })));
}
