// La regla del Navegador de la casa: qué puede pedir el navegador. Sin dependencias, para que la revisión del repo la pruebe
// (.github/mac-ia-local.js, parte 7). Decisión 210 (docs/decisiones/210-navegador-de-la-casa.md).
import dns from 'node:dns/promises';
import net from 'node:net';

export const METODOS_SI = new Set(['GET', 'HEAD']);   // solo mirar: ningún formulario se envía
/* Quién convierte un nombre en direcciones (la revisión del repo pone uno de mentira, sin red). */
export const resolver = { buscar: (h) => dns.lookup(h, { all: true }) };

/* ¿Esta dirección IP es de la casa, de esta Mac o reservada? (IPv4 e IPv6) */
export function ipPrivada(ip) {
  if (net.isIPv4(ip)) {
    const [a, b, c] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224 ||
      (a === 192 && b === 0 && (c === 0 || c === 2)) || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113);
  }
  if (net.isIPv6(ip)) {
    const x = ip.toLowerCase();
    if (x === '::' || x === '::1') return true;
    const m = /^::(?:ffff:)?(\d+\.\d+\.\d+\.\d+)$/.exec(x); if (m) return ipPrivada(m[1]);
    const h = /^::(?:ffff:)?([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(x);   // una IPv4 metida en IPv6, en hexadecimal (así la deja URL)
    if (h) { const n = (parseInt(h[1], 16) << 16 >>> 0) + parseInt(h[2], 16); return ipPrivada([n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.')); }
    return /^(fc|fd|fe[89a-f]|ff|64:ff9b:|2002:|2001:db8:|2001:0?:)/.test(x);   // únicas locales, enlace, multicast, NAT64, 6to4, Teredo, ejemplo
  }
  return true;   // lo que no se entiende, no sale
}
/* ¿Este nombre se queda en la casa? Sin preguntarle a nadie. */
export function nombreDeCasa(host) {
  const h = String(host || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!h || net.isIP(h)) return !h || ipPrivada(h);
  return h === 'localhost' || !h.includes('.') || /\.(local|localhost|internal|lan|home|arpa|corp|intranet)$/.test(h);
}
/* La dirección revisada de un nombre: la primera, si ninguna es de la casa; '' si no sale. El portero se conecta a ESA dirección
   (no vuelve a preguntar el nombre): así un nombre que cambia de dirección a medio camino (DNS rebinding) no llega a la casa. */
export async function ipSegura(host) {
  const h = String(host || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (nombreDeCasa(h)) return '';
  if (net.isIP(h)) return h;
  try { const l = await resolver.buscar(h); return l.length && !l.some((d) => ipPrivada(d.address)) ? l[0].address : ''; } catch { return ''; }
}
/* La regla de cada pedido del navegador (antes de salir al portero): '' si puede salir; si no, por qué. */
export async function porQueNo(url, metodo) {
  if (!METODOS_SI.has(String(metodo || '').toUpperCase())) return 'solo mira (' + metodo + ')';
  let u; try { u = new URL(url); } catch { return 'dirección rara'; }
  if (u.protocol === 'data:' || u.protocol === 'blob:' || u.protocol === 'about:') return '';
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return 'esquema ' + u.protocol;
  if (u.username || u.password) return 'dirección con usuario';
  if (u.port && u.port !== '80' && u.port !== '443') return 'puerto ' + u.port;
  return (await ipSegura(u.hostname)) ? '' : 'red de la casa';
}
