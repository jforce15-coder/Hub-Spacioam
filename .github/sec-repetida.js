/* Prueba de la secretaria que no repite un encargo (guardia 7-dic-2026, pc1796658549005, #1444; apps-script/vozficha.js)
   con dobles. En una llamada, tres secretaria en segundo plano volvieron a ElevenLabs como «abandoned» (Juan siguió
   hablando), Alma las volvió a llamar y Claudio se lanzó dos veces. Revisa que:
   1. una segunda secretaria con el mismo pedido mientras la primera todavía trabaja sale con ya_pedido (el candado se pone
      al empezar);
   2. un encargo en segundo plano (o para Claudio) casi igual a uno de hace menos de 2 min sale con ya_pedido sin llamar
      a vozSecretaria_; otro encargo distinto sí sale, y uno de otra llamada también;
   3. pasados 2 min, o si el primero falló (ok: false), se puede pedir otra vez; una pregunta normal repetida se contesta;
   4. la regla de la voz dice que una secretaria cortada ya llegó al Hub.
   node .github/sec-repetida.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

function caja() {
  let desfase = 0; const RealDate = Date;
  const FakeDate = function (...a) { return a.length ? new RealDate(...a) : new RealDate(RealDate.now() + desfase); };
  FakeDate.now = () => RealDate.now() + desfase; FakeDate.parse = RealDate.parse; FakeDate.UTC = RealDate.UTC; FakeDate.prototype = RealDate.prototype;
  const cache = {}, log = { sec: [] };
  const ctx = { console: { log() {}, error() {}, warn() {} }, Date: FakeDate, JSON, Math, Object, String, Number, Array, RegExp, Error,
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    Utilities: { DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }, computeDigest: (a, v) => Array.from(crypto.createHash(a).update(String(v)).digest()),
      base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64') },
    normTel_: t => String(t || '').replace(/\D/g, ''), vozSecFinGuardar_() {}, adminPorTel_: () => null, vozSigueMarcar_() {}, VOZ_ESPERA_REGLA_: '',
    vozSecretaria_: b => { log.sec.push(b.pedido); if (ctx.mientras) ctx.mientras(); return ctx.respuesta ? ctx.respuesta(b) : { ok: true, resultado: 'Listo.' }; } };
  vm.createContext(ctx);
  vm.runInContext(leer('vozficha.js'), ctx, { filename: 'vozficha.js' });
  vm.runInContext(require('./parecido-fuente.js')(DIR), ctx, { filename: 'parecido' });
  return { ctx, log, tarda: ms => { desfase += ms; } };
}
const P1 = 'Claudio, cambia el color del botón de guardar en la página de reservas';
const P2 = 'Claudio, cambia el color del botón de guardar en la página de reservas a verde';

// 1. Mientras la primera trabaja
{
  const { ctx, log } = caja(); let r2 = null;
  ctx.mientras = () => { ctx.mientras = null; r2 = ctx.vozSecretariaGuardada_({ conv_id: 'conv_1', pedido: P1 }); };
  const r1 = ctx.vozSecretariaGuardada_({ conv_id: 'conv_1', pedido: P1 });
  ok(r1.ok && r2 && r2.ya_pedido && log.sec.length === 1, '1. la segunda mientras la primera trabaja: ya_pedido (una sola vez)');
}
// 2. Casi igual dentro de 2 min
{
  const { ctx, log, tarda } = caja();
  ctx.vozSecretariaGuardada_({ conv_id: 'conv_1', pedido: P1, modo: 'segundo_plano' });
  tarda(20000);
  const r = ctx.vozSecretariaGuardada_({ conv_id: 'conv_1', pedido: P2, modo: 'segundo_plano' });
  ok(r.ya_pedido && /Ya lo tengo/.test(r.decir) && log.sec.length === 1, '2. casi igual a 20 s: ya_pedido sin llamar a vozSecretaria_');
  const r3 = ctx.vozSecretariaGuardada_({ conv_id: 'conv_1', pedido: 'Recuérdame mañana a las nueve llamar al banco por el leasing', modo: 'segundo_plano' });
  ok(!r3.ya_pedido && log.sec.length === 2, '2. un encargo distinto sí sale');
  const r4 = ctx.vozSecretariaGuardada_({ conv_id: 'conv_2', pedido: P2, modo: 'segundo_plano' });
  ok(!r4.ya_pedido && log.sec.length === 3, '2. el mismo en otra llamada sí sale');
  const r5 = ctx.vozSecretariaGuardada_({ conv_id: 'conv_3', pedido: P1 });
  tarda(5000);
  const r6 = ctx.vozSecretariaGuardada_({ conv_id: 'conv_3', pedido: P2 });
  ok(!r5.ya_pedido && r6.ya_pedido && log.sec.length === 4, '2. para Claudio (sin modo) también');
}
// 3. Pasado el tiempo, si falló, o una pregunta
{
  const { ctx, log, tarda } = caja();
  ctx.vozSecretariaGuardada_({ conv_id: 'conv_1', pedido: P1, modo: 'segundo_plano' });
  tarda(130000);
  ok(!ctx.vozSecretariaGuardada_({ conv_id: 'conv_1', pedido: P2, modo: 'segundo_plano' }).ya_pedido && log.sec.length === 2, '3. pasados 2 min, sí sale');
  const f = caja();
  f.ctx.respuesta = () => ({ ok: false, error: 'sin cupo' });
  f.ctx.vozSecretariaGuardada_({ conv_id: 'conv_1', pedido: P1, modo: 'segundo_plano' });
  f.ctx.respuesta = null; f.tarda(10000);
  ok(!f.ctx.vozSecretariaGuardada_({ conv_id: 'conv_1', pedido: P1, modo: 'segundo_plano' }).ya_pedido && f.log.sec.length === 2, '3. si el primero falló, se puede pedir otra vez');
  const q = caja(), Q = '¿Qué dice la app de las limpiezas de hoy en la torre?';
  q.ctx.vozSecretariaGuardada_({ conv_id: 'conv_1', pedido: Q }); q.tarda(15000);
  q.ctx.respuesta = () => ({ ok: true, a_la_mano: true, resultado: 'x' });
  ok(!q.ctx.vozSecretariaGuardada_({ conv_id: 'conv_1', pedido: 'Dime otra vez ' + Q }).ya_pedido && q.log.sec.length === 2, '3. una pregunta normal repetida se contesta');
}
// 4. La regla de la voz
ok(/Si secretaria vuelve cortada \(abandoned, sin respuesta\), el pedido igual llegó al Hub: NO la vuelvas a llamar con lo mismo/.test(leer('voz.js')), '4. la regla de segundo plano: una secretaria cortada ya llegó al Hub');
process.exit(fallo);
