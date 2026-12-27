/* Registro a recepción que nunca se pierde por el candado (13-dic-2026). procesarCola tiene el candado del script toda su
   pasada y recepcionEncolar_ esperaba 10 s: el Hub contestaba «ocupado», Hola no reintenta y el registro no le llegaba
   a la recepción (2 a 4 por día desde el 4-dic). Ahora (apps-script/recepcion.js):
   1. Con el candado ocupado, el aviso de Hola responde ok y queda apartado (RECEP_APARTE_<código>), sin tocar la cola.
   2. La siguiente vuelta de procesarCola lo pasa a la cola y sale a la recepción una sola vez.
   3. Un apartado que ya salió no se repite; con el candado libre todo sigue como antes.
   4. Tope de 30 apartados (la entrada no pide llave).
   node .github/recepcion-sin-perder.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };
const COD = leer('Código.js');
const RECEP = '50200000001';   // ficticio

function caja() {
  const props = { ROBOT_TOKEN: 'r', WA_WABA_ID: 'waba' }, cache = {}, envios = [];
  const est = { ocupado: false };
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, Date,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); },
      deleteProperty: k => { delete props[k]; }, getKeys: () => Object.keys(props) }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    LockService: { getUserLock: () => ({ tryLock: () => true, releaseLock() {} }), getScriptLock: () => ({ tryLock: () => !est.ocupado, releaseLock() {} }) },
    Utilities: { sleep() {}, base64Decode: () => [], newBlob: (b, t, n) => ({ getName: () => n }) },
    fin8_: x => String(x || '').replace(/\D/g, '').slice(-8),
    waCfg_: () => ({ token: 't', phoneId: 'p' }), holaUrl_: () => 'https://hola.prueba', waCaido_: () => null, waEntrega_: () => null,
    hojaWA_: () => ({ appendRow() {} }), ssAlma_: () => ({ getSheetByName: () => ({ appendRow() {} }) }),
    uf_: (url, op) => {
      const r = (code, o) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(o) });
      if (url === 'https://hola.prueba') return r(200, { ok: true, whatsapps: [RECEP], pdfB64: '', filename: 'Registro.pdf', meta: { propiedad: 'Edificio Prueba', ingreso: 'hoy', salida: 'mañana' } });
      if (/message_templates/.test(url)) return r(200, { data: [{ name: 'registro_recepcion', language: 'es', status: 'APPROVED' }] });
      if (/\/media$/.test(url)) return r(200, { id: 'm1' });
      const b = JSON.parse(op.payload); envios.push(b.to); return r(200, { messages: [{ id: 'wamid.x' }] });
    }
  };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx);
  vm.runInContext(['normTel_', 'telsDe_'].map(n => sacar(COD, n)).join('\n'), ctx, { filename: 'Código.js (extracto)' });
  ['candado.js', 'recepcion.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
  return { ctx, props, envios, est };
}
const cola = c => JSON.parse(c.props.RECEP_COLA || '[]');
const apartados = c => Object.keys(c.props).filter(k => k.indexOf('RECEP_APARTE_') === 0);

/* 1 y 2 · candado ocupado: ok, apartado, y en la vuelta siguiente sale una vez */
{
  const c = caja();
  c.est.ocupado = true;
  const r = c.ctx.recepcionEncolar_({ code: 'HMPRUEBA1' });
  ok(r.ok && r.enCola && r.apartado, 'con el candado ocupado Hola recibe ok (no «ocupado»)');
  ok(apartados(c).length === 1 && !!c.props.RECEP_APARTE && !c.props.RECEP_COLA, 'queda apartado en su llave, sin tocar la cola');
  ok((c.ctx.recepcionEstados_(['HMPRUEBA1']).estados.HMPRUEBA1 || {}).e === 'cola', 'el panel de Hola lo ve «en cola»');
  c.ctx.recepcionProcesar_();
  ok(c.envios.length === 0 && apartados(c).length === 1, 'si procesarCola tampoco consigue el candado, sigue apartado');
  c.est.ocupado = false;
  c.ctx.recepcionProcesar_();
  ok(c.envios.length === 1 && c.envios[0] === RECEP, 'la vuelta siguiente lo manda a la recepción');
  ok(apartados(c).length === 0 && !c.props.RECEP_APARTE && cola(c).length === 0, 'no queda nada apartado ni en cola');
  c.ctx.recepcionProcesar_();
  ok(c.envios.length === 1, 'no sale dos veces');
}
/* 3 · un apartado que ya salió no se repite; con el candado libre, igual que antes */
{
  const c = caja();
  ok(c.ctx.recepcionEncolar_({ code: 'HMPRUEBA2' }).enCola && cola(c).length === 1 && apartados(c).length === 0, 'con el candado libre va directo a la cola, como antes');
  c.ctx.recepcionProcesar_();
  c.est.ocupado = true;
  c.ctx.recepcionEncolar_({ code: 'HMPRUEBA2' });
  c.est.ocupado = false;
  c.ctx.recepcionProcesar_();
  ok(c.envios.length === 1 && apartados(c).length === 0, 'el mismo registro apartado después de salir no se manda otra vez');
  ok(c.ctx.recepcionEncolar_({ code: 'HMPRUEBA2' }).ya === true, 'con el candado libre dice «ya» como antes');
}
/* 4 · tope de 30 apartados */
{
  const c = caja();
  c.est.ocupado = true;
  for (let i = 0; i < 30; i++) c.ctx.recepcionEncolar_({ code: 'HMTOPE' + String(i).padStart(3, '0') });
  const r = c.ctx.recepcionEncolar_({ code: 'HMTOPE999' });
  ok(apartados(c).length === 30 && !r.ok && r.error === 'ocupado', 'no aparta más de 30');
  c.est.ocupado = false;
  for (let i = 0; i < 11; i++) c.ctx.recepcionProcesar_();
  ok(c.envios.length === 30 && apartados(c).length === 0, 'los 30 apartados salen todos, 3 por vuelta');
}
process.exit(fallo);
