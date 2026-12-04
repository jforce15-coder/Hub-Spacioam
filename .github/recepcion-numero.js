/* El WhatsApp nuevo de una recepción (apps-script/recepcionnumero.js, 4-dic-2026): cambia en Hola solo el teléfono viejo de
   las estaciones del edificio, nunca el otro ni otro edificio; «probar» no guarda; la respuesta no trae números enteros.
   node .github/recepcion-numero.js [carpeta apps-script] — números ficticios (+502 0000 000x). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
const normTel = /\nfunction normTel_\([^)]*\) \{[\s\S]*?\n\}/.exec(COD)[0];
const VIEJO = '50200001234', OTRO = '50200005678', NUEVO = '+502 0000 9999';
function caja(caidos) {
  const estaciones = [
    { propertyId: 'p1', propertyName: 'Z12 - Edificio Prueba - 1003', email1: '', email2: '', phone1: VIEJO, phone2: OTRO },
    { propertyId: 'p2', propertyName: 'Z12 - Edificio Prueba - 1101', email1: 'r@prueba', email2: '', phone1: OTRO, phone2: VIEJO },
    { propertyId: 'p3', propertyName: 'Z1 - Otro Edificio - 201', email1: '', email2: '', phone1: VIEJO, phone2: '' }];
  const guardadas = [], cache = { recep_nums: '{}' }, quitados = [];
  const ctx = { JSON, String, Object, Array, Number, console,
    llaveRobot_: () => 'r', holaUrl_: () => 'https://hola.prueba', fin8_: x => String(x || '').replace(/\D/g, '').slice(-8),
    waCaido_: n => (caidos || []).includes(n) ? { ts: 1 } : null, waCaidoQuitar_: n => quitados.push(n),
    CacheService: { getScriptCache: () => ({ remove: k => { delete cache[k]; } }) },
    uf_: (u, op) => { const b = JSON.parse(op.payload); const r = o => ({ getContentText: () => JSON.stringify(o) });
      if (b.robot !== 'r') return r({ ok: false, error: 'forbidden' });
      if (b.action === 'listStations') return r({ ok: true, stations: JSON.parse(JSON.stringify(estaciones)) });
      if (b.action === 'saveStation') { guardadas.push(b); return r({ ok: true }); } return r({ ok: false }); } };
  vm.createContext(ctx); vm.runInContext(normTel + '\n' + fs.readFileSync(path.join(DIR, 'recepcionnumero.js'), 'utf8'), ctx);
  return { ctx, guardadas, cache, quitados };
}
let c = caja(), r = c.ctx.recepcionNumeroCambiar_({ propiedad: 'edificio prueba', nuevo: NUEVO, viejo: '1234' });
ok(r.ok && r.cambiadas.length === 2 && c.guardadas.length === 2, 'cambia las dos estaciones del edificio');
ok(c.guardadas[0].phone1 === '50200009999' && c.guardadas[0].phone2 === OTRO, 'solo el teléfono viejo (phone1); el otro queda');
ok(c.guardadas[1].phone1 === OTRO && c.guardadas[1].phone2 === '50200009999', '… y si el viejo es phone2, cambia phone2');
ok(!c.guardadas.some(g => g.propertyName.includes('Otro')), 'otro edificio con el mismo número no se toca');
ok(!('recep_nums' in c.cache) && c.quitados[0] === '50200009999', 'olvida la caché de números y el nuevo no queda caído');
ok(!/0000(1234|9999)/.test(JSON.stringify(r)), 'la respuesta no trae números enteros (solo …4 cifras)');
c = caja(); r = c.ctx.recepcionNumeroCambiar_({ propiedad: 'edificio prueba', nuevo: NUEVO, viejo: '1234', probar: true });
ok(r.cambiadas.length === 2 && c.guardadas.length === 0 && r.probar, '«probar» dice qué cambiaría y no guarda');
c = caja([VIEJO]); r = c.ctx.recepcionNumeroCambiar_({ propiedad: 'edificio prueba', nuevo: NUEVO });
ok(r.ok && c.guardadas.length === 2, 'sin «viejo», cambia el número caído');
c = caja(); r = c.ctx.recepcionNumeroCambiar_({ propiedad: 'edificio prueba', nuevo: NUEVO });
ok(!r.ok && c.guardadas.length === 0 && /no cambié nada/.test(r.error), 'sin «viejo» y sin número caído, no cambia nada');
ok(!caja().ctx.recepcionNumeroCambiar_({ propiedad: 'ed', nuevo: NUEVO }).ok, 'una propiedad de menos de 3 letras no vale');
ok(!caja().ctx.recepcionNumeroCambiar_({ propiedad: 'edificio', nuevo: '123' }).ok, 'un número nuevo no válido no vale');
process.exit(fallo);
