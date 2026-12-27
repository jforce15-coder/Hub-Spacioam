/* Los 4 por voz (apps-script/cuatrooido.js; guardia 13-dic-2026, #1660). Con dobles: nada sale a la red.
   1. «los 40», «los cuarenta», «los cuatro» tras «a/para» se leen como Los 4 («para los 40 apartamentos» no cambia).
   2. «dile a Los 4 que ya está listo» es el «Listo, sigue» de la app (y nada más lo es).
   3. La corrección que repite el mismo destinatario sobra: no abre otro encargo.
   4. El atajo despierta solo al de Los 4 que espera a Juan (pantalla privada o Safari); solo el principal.
   5. Estático: voz.js lo llama antes del bucle; el guion dice que Los 4 no son Claudio; «estoy bien» no cuelga con un
      encargo en espera; los_4 tiene la acción listo.
   6. Guardia 16-dic-2026 (specs/2026-12-16-alma-promete-y-los4-no): un pedido de trabajo para Los 4 se lanza en el servidor
      antes del modelo (voz y chat), con el id del pedido; si no se puede, el error en el momento; nunca dos veces lo mismo.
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
  const x = { ops: [], guardados: [], recibos: [], lanzados: [] };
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
    VOZ_MS_: {}, CUATRO_PROP_: 'CUATRO', CUATRO_OBJ_MAX_: 280, pedidos: [], guardia: true, lanzarMal: '',
    cuatroCon_: (k, fn) => ({ estado: { pedidos: ctx.pedidos } }),
    cuatroLanzarPedido_: (adm, obj, origen) => { if (ctx.lanzarMal) return { ok: false, error: ctx.lanzarMal }; x.lanzados.push({ obj, origen }); ctx.pedidos.push({ id: 'c4p' + x.lanzados.length, objetivo: obj, estado: 'en_curso', creado: Date.now() }); return { ok: true, pedido: 'c4p' + x.lanzados.length, encendio: 'Encendidos.' }; },
    envioGuardiaAplica_: () => ctx.guardia
  };
  vm.createContext(ctx); vm.runInContext(espSaf + '\n' + SRC, ctx);
  const c4 = leer('cuatro.js'); ['var CUATRO_LLAVE_RE_ =', 'function cuatroPareceLlave_(', 'function cuatroPareceTarjeta_(', 'function cuatroSecreto_('].forEach(x => { const i = c4.indexOf('\n' + x) + 1, j = /;[ \t]*(\/\/.*)?\n/.exec(c4.slice(i)), k = c4.indexOf('\n}\n', i) + 2, l = c4.slice(i, c4.indexOf('\n', i)); vm.runInContext(c4.slice(i, /^var/.test(x) ? i + j.index + 1 : /\}\s*$/.test(l) ? i + l.length : k), ctx); });   // las de verdad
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
['Dile a Los 4 que ya está listo, que sigan', 'Los 4, ya está listo', 'Los 4 ya pueden seguir', 'Listo, Los 4, sigan', 'Sí, dile a Los 4 que sigan'].forEach(t => ok(c.cuatroEsListo_(t), 'es «listo»: ' + t));
['Dile a Los 4 que todavía no está listo', 'Dile a Los 4 que no sigan', 'Ya no hace falta más, Los 4 sigan', 'Dile a Los 4 que aún está cargando, que sigan luego', 'Los 4, esperen, ya está listo el correo', 'Que Los 4 esperen a que sigan los demás', '¿Los 4 ya están listos?', 'Los 4 ya están listos', 'Los 4 ya está listo?', 'Cuando esté listo, que Los 4 sigan', 'Si ya está listo, que Los 4 sigan', 'Falta poco, Los 4 sigan', 'Dile a Los 4 que no busquen más, que sigan']
  .forEach(t => ok(!c.cuatroEsListo_(t) && !c.cuatroPideTrabajo_(t), 'ni «listo» ni un pedido nuevo: ' + t));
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
/* 6. Lo que Alma promete de Los 4 existe (guardia 16-dic-2026). Frases inventadas con la forma de la llamada real. */
const P = c.cuatroPideTrabajo_;
ok(N('Poner a los 40 agentes a gestionar unos trámites') === 'Poner a Los 4 a gestionar unos trámites', '«a los 40 agentes» → «a Los 4»');
[['Poner a los 40 agentes a gestionar unos documentos de otro país', '«poner a los 40 agentes a gestionar…» (lo que escribió el oído)'],
 ['Averiguar unos requisitos y poner a los 40 agentes a trabajar en gestionar los documentos', 'un pedido mixto que nombra a los 40 agentes'],
 ['pon a los 4 a buscar hoteles', '«pon a los 4 a buscar…»'],
 ['pídele a los cuatro fantásticos que busquen vuelos baratos', '«pídele a los cuatro fantásticos que busquen…»'],
 ['que Los 4 Fantásticos revisen los precios de la competencia', '«que Los 4 Fantásticos revisen…»']]
  .forEach(([t, m]) => ok(P(t) === true, 'pide trabajo: ' + m));
[['¿cómo van los 4?', 'estado'], ['apaga a los cuatro', 'apagar'], ['dile a los 4 que sigan', 'el Listo, sigue'], ['enciende a los 4 fantásticos', 'encender'],
 ['revisa los 4 apartamentos de Mónaco', 'cuatro apartamentos'], ['para los 40 apartamentos revisa la limpieza', 'cuarenta apartamentos'], ['¿qué son los 4 fantásticos?', 'una pregunta']]
  .forEach(([t, m]) => ok(P(t) === false, 'no es un pedido de trabajo: ' + m));
const largo = 'Primero averigua con calma todo lo que haga falta sobre unos requisitos de un país, los plazos, los costos, las oficinas, los horarios, lo que piden en cada ventanilla y lo que hay que llevar impreso o en digital, y después pon a los 40 agentes a gestionar los documentos que salgan de eso y me dices';
ok(c.cuatroObjetivoDe_(largo).length <= 280 && /Los 4 a gestionar/.test(c.cuatroObjetivoDe_(largo)), 'un pedido largo se recorta a 280 sin perder a Los 4');

k = caja();
r = k.cuatroVozAtajo_(PRINCIPAL, 'Poner a los 40 agentes a gestionar unos documentos de otro país');
ok(k.x.lanzados.length === 1 && k.x.lanzados[0].origen === 'llamada' && /Los 4 a gestionar/.test(k.x.lanzados[0].obj), 'voz: el pedido se lanza en el servidor (origen llamada), ya con «Los 4»');
ok(r && r.ok && /^HECHO \(pedido c4p1\)/.test(r.resultado) && /resultado sale en tu pantalla/.test(r.resultado), 'voz: devuelve HECHO con el id del pedido y que el resultado sale en pantalla');
ok(k.VOZ_MS_.via === 'los 4: pedido directo', 'voz_traza: via «los 4: pedido directo»');
r = k.cuatroVozAtajo_(PRINCIPAL, 'Pedido de una llamada que no había salido: poner a los 40 agentes a gestionar unos documentos de otro país');
ok(k.x.lanzados.length === 1 && r.ok && /ya tienen ese pedido/.test(r.resultado), 'el mismo pedido otra vez (la guardia al colgar) no se lanza dos veces');
k.pedidos[0].estado = 'trabado';
r = k.cuatroVozAtajo_(PRINCIPAL, 'Poner a los 40 agentes a gestionar unos documentos de otro país');
ok(k.x.lanzados.length === 2 && r.ok && /^HECHO \(pedido c4p2\)/.test(r.resultado), 'si el pedido anterior ya cerró (trabado), pedirlo otra vez lo lanza otra vez');
k = caja(); k.lanzarMal = 'Llegaron al tope del día.';
r = k.cuatroVozAtajo_(PRINCIPAL, 'pon a los 4 a buscar hoteles en la costa');
ok(r && r.ok === false && /^NO SE HIZO NADA/.test(r.error) && /tope del día/.test(r.error), 'voz: si no se puede crear, el error en el momento (nunca «lo hago»)');
k = caja();
ok(k.cuatroVozAtajo_(OTRO, 'pon a los 4 a buscar hoteles en la costa') === null && !k.x.lanzados.length, 'otro administrador: no lanza nada');

k = caja();
r = k.cuatroChatAtajo_(PRINCIPAL, 'pídele a los cuatro fantásticos que busquen vuelos baratos a Madrid');
ok(k.x.lanzados.length === 1 && k.x.lanzados[0].origen === 'chat' && r && r.hechas[0].tipo === 'cuatro' && /^Encendí a Los 4/.test(r.respuesta), 'chat: lanza, deja la acción «cuatro» y lo dice');
ok(r.noPudo.length === 0, 'chat: nada se escala a Desarrollo');
k = caja(); k.guardia = false;
ok(k.cuatroChatAtajo_(PRINCIPAL, 'pídele a los cuatro fantásticos que busquen vuelos baratos a Madrid') === null && !k.x.lanzados.length, 'fuera del canal de Juan (un texto que Alma leyó): no lanza nada');
ok(caja().cuatroChatAtajo_(PRINCIPAL, '¿cómo van los 4?') === null, 'chat: el estado sigue por el bucle');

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
const opA = (AG.match(/function opAgente_\([\s\S]*?\n}\n/) || [''])[0];
const iC4 = opA.indexOf('cuatroChatAtajo_('), iBucle = opA.indexOf('opAgenteBucle_('), iRec = opA.indexOf('recetaIntentar_(');
ok(iC4 > 0 && iC4 < iRec && iC4 < iBucle, 'opAgente_ lanza el pedido de Los 4 antes de las recetas y del modelo');

ok(/aviso: av \}/.test(CL) && /cuatro_necesita/.test(CL) && /o\.aviso \|\| \{\}/.test(leer('pendientes.js')), 'el resultado de Los 4 llega a la app con su tipo, título y líneas (pendCrear_ o.aviso)');
ok(/cuatro_listo: 'termino', cuatro_necesita: 'accion'/.test(leer('almaabre.js')), 'Alma abre reconoce el resultado de Los 4');

if (fallo) process.exit(1);
console.log('OK · Los 4 por voz');
