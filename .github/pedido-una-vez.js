/* Un pedido, una sola vez (apps-script/pedidounavez.js, Decisión 171 (docs/decisiones/171-pedido-guardado-una-sola-vez.md)), con dobles: sin Google ni IA.
   node .github/pedido-una-vez.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const FUENTE = ['candado.js', 'pedidounavez.js'].map(f => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n');

function caja() {
  const e = { prop: {}, cache: {}, ahora: 1e12, ocupado: false, candados: 0, sinProp: false, veces: 0, yo: { email: 'ana@ejemplo.com' } };
  const F = class extends Date { static now() { return e.ahora; } };
  const ctx = { console: { log() {}, error() {} }, Date: F, JSON, Math, String, Number, Array, Object, RegExp, Error,
    chatSesAdm_: () => e.yo, fluidaPedido_: t => t.replace(/\(Nota de la app:[^)]*\)/g, '').trim(),
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in e.prop ? e.prop[k] : null), setProperty: (k, v) => { if (e.sinProp) throw new Error('lleno'); e.prop[k] = v; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in e.cache ? e.cache[k] : null), put: (k, v) => { e.cache[k] = v; }, remove: k => { delete e.cache[k]; } }) },
    LockService: { getScriptLock: () => ({ hasLock: () => false, tryLock: () => { if (e.ocupado) return false; e.candados++; return true; }, releaseLock() {} }) },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, s) => require('crypto').createHash('sha256').update(s).digest(), base64EncodeWebSafe: b => Buffer.from(b).toString('base64url') } };
  vm.createContext(ctx); vm.runInContext(FUENTE, ctx);
  e.da = r => () => { e.veces++; return typeof r === 'function' ? r() : JSON.parse(JSON.stringify(r)); };
  e.pide = (b, r) => ctx.pedidoUnaVez_({}, b, e.da(r || { ok: true, hablar: 'Anotado.', conversar: false, audio: 'x' }));
  return e;
}
const ID = 'pedido-0001', G = { pedido_id: ID, texto: 'Anota jabón', guardado: true };

{ const e = caja(); const r = e.pide({ texto: 'Anota jabón' }); e.pide({ texto: 'Anota jabón' }); e.pide({ texto: 'x', pedido_id: 'mal id!' });
  ok(e.veces === 3 && !('pedido_id' in r) && !Object.keys(e.cache).length, 'sin id (apps de antes) o con uno mal escrito: como siempre'); }
{ const e = caja(); const a = e.pide(G), b = e.pide(G);
  ok(e.veces === 1 && a.hablar === b.hablar && b.ok && b.repetido && !b.audio && a.pedido_id === ID && b.pedido_id === ID, 'el mismo id dos veces: se hace una y contesta lo mismo');
  e.cache = {}; ok(e.pide(G).repetido && e.veces === 1, 'aunque la caché se haya borrado'); }
{ const e = caja(); e.pide({ pedido_id: ID, texto: 'Anota jabón' });
  ok(e.candados === 0 && !Object.keys(e.prop).length, 'en vivo: solo la caché, sin candado ni propiedades');
  ok(e.pide(G).repetido && e.veces === 1, 'se hizo en vivo, se perdió la respuesta y la cola lo manda: no se repite'); }
{ const e = caja(); let dentro; e.pide(G, () => { dentro = e.pide(G); return { ok: true, hablar: 'Listo.' }; });
  ok(e.veces === 1 && dentro.ok === false && dentro.error === 'en_curso' && dentro.pedido_id === ID, 'mientras se hace, el segundo espera: en_curso'); }
{ const e = caja(); let r; try { e.pide(G, () => { throw new Error('se cortó'); }); } catch (x) {}
  r = e.pide(G); ok(e.veces === 1 && r.ok && r.incierto && r.hablar.includes('Anota jabón') && r.hablar.includes('no sé si quedó'), 'si se cortó a la mitad, no se repite y lo dice'); }
{ const e = caja(); let k; e.pide(G, () => { k = JSON.stringify([e.cache, e.prop]); return { ok: true, hablar: '' }; });
  [e.cache, e.prop] = JSON.parse(k); e.ahora += 7 * 60000;   // Google mató la ejecución: quedó «en curso» para siempre
  ok(e.pide(G).incierto && e.veces === 1, '«en curso» de hace más de 6 min ya no está en curso: en duda'); }
{ const e = caja(); e.pide(G, { ok: false, error: 'x', hizo: false }); ok(e.pide(G).hablar === 'Anotado.' && e.veces === 2, 'falló sin haber hecho nada: se puede volver a pedir'); }
{ const e = caja(); const a = e.pide(G, { ok: false, error: 'x', hizo: true }); ok(a.ok === false && e.pide(G).incierto && e.veces === 1, 'falló después de usar una herramienta: no se repite'); }
{ const e = caja(); e.pide({ pedido_id: ID, texto: 'a' }, { ok: true, omitido: true, hablar: '' }); ok(!e.pide({ pedido_id: ID, texto: 'a' }).repetido && e.veces === 2, 'la secretaria en paralelo que se fue sin hacer nada (omitido) suelta el id'); }
{ const e = caja(); e.pide(G); e.yo = { email: 'beto@ejemplo.com' }; ok(!e.pide(G).repetido && e.veces === 2, 'el id de una persona no toca lo de otra');
  e.yo = null; const r = e.pide(G); ok(r.error === 'session' && r.ok === false && e.veces === 2, 'sin sesión no se hace ni se cuenta como hecho'); }
{ const e = caja(); e.ocupado = true; ok(e.pide(G).error === 'en_curso' && e.veces === 0, 'candado ocupado: no se hace; la app lo intenta después');
  e.ocupado = false; e.sinProp = true; ok(e.pide(G).ok === false && e.veces === 0, 'si no se puede anotar, no se hace: podría salir dos veces');
  e.sinProp = false; ok(!e.pide(G).repetido && e.veces === 1, 'y cuando ya se puede, se hace'); }
{ const e = caja(); for (let i = 0; i < 40; i++) e.pide({ pedido_id: 'pedido-10' + i, texto: 'ñ', guardado: true }, { ok: true, hablar: 'á"'.repeat(200) });
  const v = Object.values(e.prop); ok(v.length === 1 && Buffer.byteLength(v[0]) < 9000 && JSON.parse(v[0]).slice(-1)[0].id === 'pedido-1039', 'la lista guardada cabe en una propiedad y conserva los últimos'); }
{ const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'), cal = fs.readFileSync(path.join(DIR, 'calle.js'), 'utf8');
  ok(cod.includes("case 'calle': return json_(pedidoUnaVez_(ses, body, calle_));"), 'la acción calle pasa por pedidoUnaVez_');
  ok(/if \(!r \|\| !r\.ok\) return \{ ok: false[^\n]*hizo: ms\.nh > 0/.test(cal), 'calle_ dice si ya había usado una herramienta cuando falla'); }
process.exit(fallo);
