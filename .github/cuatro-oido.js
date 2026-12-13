/* Los 4 por voz (apps-script/cuatrooido.js; guardia 13-dic-2026, #1660). Con dobles: nada sale a la red.
   1. «los 40», «los cuarenta», «los cuatro» tras «a/para» se leen como Los 4 («para los 40 apartamentos» no cambia).
   2. «dile a Los 4 que ya está listo» es el «Listo, sigue» de la app (y nada más lo es).
   3. La corrección que repite el mismo destinatario sobra: no abre otro encargo.
   4. El atajo despierta solo al de Los 4 que espera a Juan (pantalla privada o Safari); solo el principal.
   5. Estático: voz.js lo llama antes del bucle; el guion dice que Los 4 no son Claudio; «estoy bien» no cuelga con un
      encargo en espera; los_4 tiene la acción listo.
   node .github/cuatro-oido.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const SRC = leer('cuatrooido.js'), SES = leer('sesiones.js');
const espSaf = (SES.match(/function sesEsperaSafari_\([\s\S]*?\n}\n/) || [''])[0];
ok(!!espSaf, 'sesEsperaSafari_ se lee de sesiones.js');
const PRINCIPAL = { email: 'p@ejemplo.test', principal: true }, OTRO = { email: 'o@ejemplo.test', principal: false };

function caja(roles, agentes) {
  const x = { ops: [], guardados: [], recibos: [] };
  const ctx = {
    console, JSON, String, Number, Object, Array, RegExp, Date, Math,
    esAdminPrincipal_: a => !!(a && a.principal),
    sesCuatroEstado_: () => ({ agentes: agentes || {} }),
    sesLeer_: () => ({ roles: roles || {} }),
    sesOp_: (adm, b, r) => { x.ops.push(b); return { ok: true }; },
    SES_ROLES_: ['coordinador', 'buscador', 'navegador', 'revisor'],
    CUATRO_ROLES_: [{ rol: 'coordinador', nombre: 'Coordinador' }, { rol: 'buscador', nombre: 'Buscador' }, { rol: 'navegador', nombre: 'Navegador' }, { rol: 'revisor', nombre: 'Revisor' }],
    cuatroLEstadoTexto_: () => 'Encendidos',
    opGuardar_: (a, de, c, t) => x.guardados.push(t),
    reciboRapido_: (a, p, c, paso) => x.recibos.push(paso),
    VOZ_MS_: {}
  };
  vm.createContext(ctx); vm.runInContext(espSaf + '\n' + SRC, ctx);
  ctx.x = x; return ctx;
}

const c = caja();
const N = c.cuatroOidoNorm_;
ok(N('No, a los 40') === 'No, a Los 4', '«No, a los 40» → «No, a Los 4»');
ok(N('corrige el pedido anterior: va para los cuarenta, no para Los 4 Fantásticos').indexOf('para Los 4,') >= 0, '«para los cuarenta,» → «para Los 4,»');
ok(N('para los 40 apartamentos') === 'para los 40 apartamentos', '«para los 40 apartamentos» no cambia');
ok(N('dile a los cuatro que sigan') === 'dile a Los 4 que sigan', '«a los cuatro que sigan» → «a Los 4 que sigan»');

ok(c.cuatroEsListo_('dile a Los 4 Fantásticos que ya está listo para que puedan seguir navegando') === true, '«ya está listo» para Los 4 es el Listo, sigue');
ok(c.cuatroEsListo_('pon a los 4 a buscar hoteles') === false, '«pon a los 4 a…» no es listo');
ok(c.cuatroEsListo_('¿cómo van los 4?') === false, '«¿cómo van los 4?» no es listo');
ok(c.cuatroEsListo_('dile a Gabriel que ya está listo') === false, 'otro destinatario no es listo');

ok(c.cuatroCorreccionSobra_(N('Corrige el pedido anterior: va para Los 40, no para Los 4 Fantásticos')) === true, 'la corrección «Los 40 / Los 4 Fantásticos» sobra');
ok(c.cuatroCorreccionSobra_(N('Corrige el pedido anterior: va para Gabriel, no para Jorge')) === false, 'una corrección de verdad no sobra');

const LISTO = 'dile a Los 4 que ya está listo';
let k = caja({ buscador: { pausa: { motivo: 'login', sitio: 'x' } } });
let r = k.cuatroVozAtajo_(PRINCIPAL, LISTO);
ok(k.x.ops.length === 1 && k.x.ops[0].op === 'listo' && k.x.ops[0].rol === 'buscador', 'con pantalla privada: un sesOp_ listo para ese rol');
ok(r && r.ok && /^HECHO:/.test(r.resultado) && /Buscador/.test(r.resultado), 'devuelve HECHO con el nombre del rol');
ok(k.VOZ_MS_.via === 'los 4: listo directo', 'voz_traza: via «los 4: listo directo»');

k = caja({}, { navegador: { estado: 'durmiendo', espera: { que: 'pagina', ref: 'nav1', desde: 0 } } });
r = k.cuatroVozAtajo_(PRINCIPAL, LISTO);
ok(k.x.ops.length === 1 && k.x.ops[0].rol === 'navegador' && r.ok && /^HECHO:/.test(r.resultado), 'con el Navegador esperando el Safari: también');

k = caja();
r = k.cuatroVozAtajo_(PRINCIPAL, LISTO);
ok(k.x.ops.length === 0 && r.ok && /Ninguno de Los 4/.test(r.resultado), 'sin nadie esperando: ok y «Ninguno de Los 4»');

k = caja({ buscador: { pausa: {} } });
ok(k.cuatroVozAtajo_(OTRO, LISTO) === null && k.x.ops.length === 0, 'un administrador que no es el principal: null');

k = caja({ buscador: { pausa: {} } });
r = k.cuatroVozAtajo_(PRINCIPAL, N('corrige el pedido anterior: va para Los 40, no para Los 4 Fantásticos'));
ok(r && /^NO HAY NADA QUE CORREGIR/.test(r.resultado) && k.x.ops.length === 0, 'la corrección que sobra: no se llama sesOp_ ni se abre otro encargo');
ok(caja().cuatroVozAtajo_(PRINCIPAL, 'pon a los 4 a buscar hoteles') === null, 'un pedido normal para Los 4 sigue por el bucle (null)');

/* Estático */
const VOZ = leer('voz.js'), AG = leer('agente.js'), CL = leer('cuatrolanzar.js');
const fn = (VOZ.match(/function vozSecretaria_\([\s\S]*?\n}\n/) || [''])[0];
const iConf = fn.indexOf('var conf = vozEsConferencia_'), iAt = fn.indexOf('cuatroVozAtajo_('), iNorm = fn.indexOf('cuatroOidoNorm_(');
ok(iAt > 0 && iAt < iConf, 'vozSecretaria_ llama cuatroVozAtajo_ antes del bucle (vozEsConferencia_)');
ok(iNorm > 0 && iNorm < iAt, 'vozSecretaria_ normaliza «los 40» antes del atajo');
const quien = (VOZ.match(/function vozQuienBloque_\([\s\S]*?\n}\n/) || [''])[0];
ok(/NO Claudio/.test(quien), 'vozQuienBloque_: Los 4 Fantásticos son NO Claudio');
const desc = (VOZ.match(/var VOZ_SECRETARIA_DESC_ = '[^\n]*/) || [''])[0];
ok(desc.indexOf('ya le estoy escribiendo') >= 0 && desc.indexOf('no es Claudio') >= 0, 'VOZ_SECRETARIA_DESC_: sin «ya le estoy escribiendo» y Los 4 no es Claudio');
const espera = (VOZ.match(/var VOZ_ESPERA_REGLA_ = '[^\n]*/) || [''])[0];
ok(espera.indexOf('¿Cuelgo o esperas el resultado?') >= 0, 'VOZ_ESPERA_REGLA_: «estoy bien» no cuelga, pregunta');
ok(/T\('los_4'[\s\S]{0,600}enum: \[[^\]]*'listo'/.test(AG), 'agente.js: los_4 tiene la acción listo');
ok(CL.indexOf("acc === 'listo'") >= 0, 'cuatrolanzar.js: cuatroHerramienta_ atiende listo');

if (fallo) process.exit(1);
console.log('OK · Los 4 por voz');
