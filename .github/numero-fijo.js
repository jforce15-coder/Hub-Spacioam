/* Prueba del Número fijo: ¿listo para la llamada de prueba? (apps-script/vozlinea.js, vozNumeroFijoPasos_) con dobles.
   La línea fija llega de la central (PBX) a ElevenLabs por SIP y contesta Alma; la central solo entra si Alma necesita a
   alguien (transfer_to_number) o si no contesta. La revisión es de solo lectura y nunca devuelve números completos.
   1. Sin línea fija (solo la de WhatsApp): el primer paso que falta es importarla, y no está lista.
   2. Línea fija sin anotar, sin agente, sin destino: dice anotarla y la deja lista para anotar (solo ella).
   3. Todo listo: lista_para_probar y el siguiente paso es la llamada de prueba.
   4. Sin leer el agente: pasa_a_alguien queda sin ok (null), nunca «listo».
   5. Nada de números ni destinos completos en la respuesta (solo 4 dígitos y el tipo).
   node .github/numero-fijo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const ctx = { JSON, Math, Object, String, Number, Array, RegExp, console: { log() {}, error() {} },
  fin8_: t => String(t || '').replace(/\D/g, '').slice(-8), normTel_: t => String(t || '').replace(/\D/g, ''), s_: x => String(x == null ? '' : x) };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(DIR, 'vozlinea.js'), 'utf8'), ctx);
const P = ctx.vozNumeroFijoPasos_;
const WA = { phone_number: '+50255550100', label: 'WhatsApp ALMA', provider: 'sip_trunk', phone_number_id: 'wa1', assigned_agent: { agent_id: 'ag' } };
const FIJA = { phone_number: '+50255550199', label: 'Fijo', provider: 'sip_trunk', phone_number_id: 'f1' };
const DEST = { transfer_to_number: { params: { transfers: [{ transfer_destination: { type: 'sip_uri', sip_uri: 'sip:200@central.ejemplo' }, condition: 'urgencia' }] } } };

{ const r = P([WA], [], 'wa1', 'ag', {});
  ok(!r.lista_para_probar && r.fijas === 0 && r.pasos[0].id === 'en_elevenlabs' && r.pasos[0].ok === false && /Importa/.test(r.siguiente), '1. sin línea fija: falta importarla'); }

{ const r = P([WA, FIJA], [], 'wa1', 'ag', {});
  ok(r.pasos[0].ok === true && r.pasos[1].ok === false && /Línea sin confianza/.test(r.siguiente), '2. línea fija sin anotar: lo siguiente es anotarla');
  ok(r._anotar === '50255550199' && r.pasos[2].ok === false && r.pasos[3].ok === false, '2. queda lista para anotar solo ella; sin agente ni destino'); }

{ const r = P([WA, Object.assign({}, FIJA, { assigned_agent: { agent_id: 'ag' } })], ['50255550199'], 'wa1', 'ag', DEST);
  ok(r.lista_para_probar === true && r.pasos.every(x => x.ok === true) && /llamada de prueba/.test(r.siguiente) && r._anotar === '', '3. todo listo: sigue la llamada de prueba');
  ok(r.destinos.length === 1 && r.destinos[0] === 'sip' && r.linea.termina === '0199', '3. un destino SIP y la línea por sus 4 dígitos');
  ok(JSON.stringify(r).indexOf('55550199') < 0 && JSON.stringify(r).indexOf('central.ejemplo') < 0, '5. sin número ni destino completo en la respuesta'); }

{ const r = P([Object.assign({}, FIJA, { assigned_agent: { agent_id: 'ag' } })], ['50255550199'], '', 'ag', null);
  ok(r.lista_para_probar === false && r.pasos[3].ok === null && /No pude leer/.test(r.siguiente), '4. sin leer el agente: pasa_a_alguien sin ok, no está lista'); }

{ const r = P([WA, Object.assign({}, FIJA, { label: 'Fijo 50255550199' })], [], 'wa1', 'ag', {});
  ok(r.linea.nombre.indexOf('55550199') < 0, '5. la etiqueta no deja ver un número completo'); }
ok(/if \(anotar && waId && o\._anotar/.test(fs.readFileSync(path.join(DIR, 'vozlinea.js'), 'utf8')), '2. sin ELEVENLABS_PHONE_ID no se anota nada');

{ const r = P([WA, FIJA, Object.assign({}, FIJA, { phone_number: '+50255550198' })], [], 'wa1', 'ag', {});
  ok(r._anotar === '' && r.fijas === 2, '2. con dos líneas fijas sin anotar no se anota ninguna sola'); }

if (fallo) { console.log('::error::Número fijo: la revisión de «lista para probar» no cumple (vozlinea.js, vozNumeroFijoPasos_).'); process.exit(1); }
console.log('OK');
