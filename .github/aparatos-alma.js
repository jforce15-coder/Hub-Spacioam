/* Aparatos de la app en la voz y la secretaria (guardia 12-dic-2026, Hub #1594): Alma oyó «Yool», habló del anillo y
   luego inventó que el Joule se conecta en la app de Breville. Este check cuida que la lista única (apps-script/aparatos.js)
   reconozca el Joule por como lo oye la voz, no lo confunda con el anillo ni con «julio», vaya en la ficha de la voz solo
   en la app de Alma y la secretaria la reciba cuando el pedido nombra un aparato. Sin red, con los dobles de recorte-voz.js.
   node .github/aparatos-alma.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = path.resolve(process.argv[2] || path.join(__dirname, '..', 'apps-script'));
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const p = require('./prompts-armados.js').armar(DIR), ctx = p._ctx, R = c => vm.runInContext(c, ctx);
const bloque = R('aparatosBloque_');

['¿Cómo conecto el Yool?', 'el yul no conecta', 'Joule', 'mi sous vide'].forEach(t => {
  const b = bloque(t); ok(/Ajustes → Cocina/.test(b) && /sin la app/.test(b), 'la secretaria recibe el Joule con «' + t + '»');
});
ok(bloque('Escríbele a Gabriel') === '', 'un pedido sin aparato no trae el bloque');
ok(bloque('el 15 de julio') === '', '«julio» no es el Joule');
const an = bloque('¿cómo está mi anillo?');
ok(/QRing/.test(an) && !/Ajustes → Cocina/.test(an), 'el anillo es el QRing, no el Joule');
ok(!/(?:en|desde|dentro de) la app(?:licaci[oó]n)? de (?:Breville|Joule|ChefSteps)/i.test(R('aparatosFicha_')()), 'el Joule nunca se conecta «en la app de Breville»');

/* La ficha de la voz: mismos dobles que recorte-voz.js */
const PPAL = { email: 'p@x', nombre: 'Juan', principal: true, tels: ['50200000001'] };
Object.assign(ctx, { contextoReciente_: () => null, mfBloque_: () => '', amanoFicha_: () => '', encargoAbierto_: () => null, vozMarcaPara_: () => '',
  fichaVozBloque_: () => '', paraClaudeNovedades_: () => '', opFilas_: () => [], adminsOp_: () => [PPAL], claudioResumen_: () => '', personalidadFicha_: () => null,
  adminPorTel_: t => (PPAL.tels[0] === String(t) ? PPAL : null), normTel_: t => String(t || '').replace(/\D/g, ''), vozLookup_: () => ({ caller_type: 'juan', caller_name: 'Juan' }) });
const ficha = R('vozInicio_')({ caller_id: '50200000001' }).dynamic_variables.quien_llama;
const wApp = R('vozFichaWeb_')(PPAL, 'Juan', true, ficha), wHub = R('vozFichaWeb_')(PPAL, 'Juan', false, ficha);
ok(/APARATOS DE LA APP/.test(wApp) && /no inventes pasos/.test(wApp), 'la ficha de la voz en la app trae los aparatos y la regla de no inventar');
ok(!/APARATOS DE LA APP/.test(wHub), 'fuera de la app no van');
ok(/aparatosBloque_\(/.test(fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8')), 'la secretaria (agente.js) arma el bloque de aparatos');
process.exit(fallo);
