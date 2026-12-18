/* Prueba del puente de copias (apps-script/correocopias.js) con dobles: sin internet ni Gmail de verdad.
   1. Una copia dirigida a la cuenta entra por correoPuente_ con su llave; lo que mandó la cuenta misma no.
   2. Responder sin «Enviar como»: no sale nada (ni desde alma@) y el hilo vuelve a borrador.
   3. Con «Enviar como»: .reply() en el último mensaje de afuera, con from = la cuenta.
   4. Spam y Archivar se hacen en la copia.
   node .github/correo-copias.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const CTA = 'buzon@ejemplo.test';
function msg(o) { const m = { replies: [], getId: () => o.id, getFrom: () => o.from, getTo: () => o.to || CTA, getCc: () => '', getSubject: () => o.asunto || 'Hola',
  getPlainBody: () => 'texto', getDate: () => new Date(o.t), getHeader: () => '', reply: (t, op) => m.replies.push({ t, op: op || {} }) }; return m; }
function prueba(alias) {
  const props = { CORREO_COPIAS: JSON.stringify([CTA]) }, hilosG = {}, puente = [], guardados = [];
  const t0 = Date.now() - 3600000;
  const m1 = msg({ id: 'm1', from: 'Ana <ana@socio.test>', t: t0 }), m2 = msg({ id: 'm2', from: CTA, t: t0 + 1000 });
  const h = { getId: () => 'h1', getMessages: () => [m1, m2], spam: 0, arch: 0, moveToSpam() { this.spam++; }, moveToArchive() { this.arch++; } }; hilosG.h1 = h;
  let acciones = [];
  const ctx = { console, Date, JSON, Math, String, Number, Object, Array,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    GmailApp: { search: () => [h], getThreadById: id => hilosG[id] || null, getAliases: () => alias ? [CTA] : [] },
    correoCuenta_: d => d === CTA ? { cuenta: CTA, llave: 'L', nombre: 'Buzón' } : null,
    correoPuente_: b => { puente.push(b); const a = acciones; acciones = []; return { ok: b.llave === 'L', guardados: b.correos.length, acciones: a }; },
    correoHilo_: () => null, agGuardar_: (sh, cab, o) => guardados.push(o), hojaCorreoHilos_: () => ({}), CORREO_HILOS_CAB_: [], hojaCorreoCuentas_: () => ({}), CORREO_CUENTAS_CAB_: [],
    Utilities: { getUuid: () => 'u-u' } };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(DIR, 'correocopias.js'), 'utf8'), ctx);
  return { ctx, h, m1, puente, guardados, props, poner: a => { acciones = a; } };
}
let p = prueba(false);
p.ctx.correoCopiasRevisar_(true);
ok(p.puente.length === 1 && p.puente[0].cuenta === CTA && p.puente[0].correos.length === 1 && p.puente[0].correos[0].id === 'm1', '1. la copia entra con la llave de su cuenta; lo que mandó la cuenta misma no');
p = prueba(false); p.poner([{ hilo: 'h1', accion: 'responder', texto: 'Gracias' }]); p.ctx.correoCopiasRevisar_(true);
ok(!p.m1.replies.length && p.guardados.some(g => g.estado === 'borrador' && g.borrador === 'Gracias'), '2. sin «Enviar como» no sale nada y queda de borrador');
p = prueba(true); p.poner([{ hilo: 'h1', accion: 'responder', texto: 'Gracias' }]); p.ctx.correoCopiasRevisar_(true);
ok(p.m1.replies.length === 1 && p.m1.replies[0].op.from === CTA, '3. con «Enviar como» responde al de afuera desde la cuenta');
p = prueba(true); p.poner([{ hilo: 'h1', accion: 'spam' }, { hilo: 'h1', accion: 'archivar' }]); p.ctx.correoCopiasRevisar_(true);
ok(p.h.spam === 1 && p.h.arch === 1, '4. Spam y Archivar se hacen en la copia');
p = prueba(false); const falta = p.ctx.ccopFaltaEnvio_(CTA);
ok(/Enviar como/.test(falta) && prueba(true).ctx.ccopFaltaEnvio_(CTA) === '' && p.ctx.ccopFaltaEnvio_('otra@ejemplo.test') === '', '5. «Enviar» se niega ya solo para un buzón de copias sin «Enviar como»');
const src = fs.readFileSync(path.join(DIR, 'correocopias.js'), 'utf8');
ok(!/sendEmail|replyAll|forward\(/.test(src), 'el puente de copias no manda correos nuevos, no responde a todos ni reenvía');
process.exit(fallo);
