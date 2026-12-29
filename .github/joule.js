/* El Joule en el Hub (Juan, 12-dic-2026; apps-script/joule.js) con dobles: sin hoja ni Google.
   1. El registro del Joule («Mandar el registro a Claude»): solo con la sesión del administrador principal; se guarda en la
      hoja privada ALMA_JOULE, sin correos, enlaces ni teléfonos (los bytes en hex se quedan), y el robot lo lee con
      «joule_registro_ver» { ultimos }.
   2. Un Joule, dos aparatos: el dueño late, el otro manda órdenes de la lista cerrada, dentro de los límites del Joule;
      el dueño las toma una sola vez; caducan a los 30 s; «soltar» borra al dueño.
   3. Los ganchos: los casos en Código.js (hubApi_ y el robot), el cupo y Cocina sin «Copiar el registro».
   4. El paro forzado (Juan, 29-dic-2026): «Cerrar de todos modos» en un aparato se guarda (jouleCierre) y llega al otro
      en el latido y en jouleEstado, por el inicio de la cocción; vence a las 12 h; una cocción más nueva lo borra; nadie
      cierra nada solo (Cocina pregunta solo cuando la app lo pide). Decisión 243 (docs/decisiones/243-paro-forzado-del-joule.md)
   5. La página: el guion de Ajustes del Joule corre aquí con un DOM de mentira: «Parar» con una cocción y sin conexión, la
      pregunta, «Esperar», «Cerrar de todos modos» y lo que dice después.
   node .github/joule.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const JUAN = { email: 'juan@x.com', principal: true }, ANA = { email: 'ana@x.com', principal: false };

function caja() {
  const props = {}, cache = {}, filas = [];
  let reloj = 1.8e12, uuid = 0;
  const hoja = { appendRow: f => filas.push(f), getLastRow: () => filas.length + 1, deleteRows: (d, n) => filas.splice(d - 2, n),
    getRange: (f, c, n) => ({ getValues: () => filas.slice(f - 2, f - 2 + n) }) };
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, isFinite,
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(reloj); } static now() { return reloj; } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); } }) },
    Utilities: { getUuid: () => 'orden-' + (++uuid) },
    candadoTomar_: () => () => {},
    vozWebAdmin_: s => (s && s.email === JUAN.email ? JUAN : s && s.email === ANA.email ? ANA : null),
    esAdminPrincipal_: a => !!a && !!a.principal,
    hojaCrear_: (n) => (n === 'ALMA_JOULE' ? hoja : null),
    ssAlma_: () => ({ getSheetByName: n => (n === 'ALMA_JOULE' && filas.length ? hoja : null) })
  };
  vm.createContext(ctx);
  const an = leer('anillo.js').match(/function anilloBleTexto_[\s\S]*?\n}\n/)[0];
  vm.runInContext(an, ctx);
  vm.runInContext(leer('joule.js'), ctx, { filename: 'joule.js' });
  return { ctx, props, filas, pasar: s => { reloj += s * 1000; } };
}

// 1 · El registro
{
  const { ctx, filas } = caja();
  const reg = { registro: { motivo: 'boton', app: '1.0', firmware: '0.7', aparato: 'ipad', lineas: [
    { t: 1.8e9, que: 'entra', texto: '0a1208ffee0034 · temperatura del agua' },
    { t: 1.8e9, que: 'aviso', texto: 'escríbele a juan@x.com o al +502 5555 1234, mira https://x.com/a' }] } };
  ok(ctx.jouleRegistroGuardar_(null, reg).error === 'session', '1 · sin sesión no se guarda nada (vozWebAdmin_ sin sesión daría el principal)');
  ok(ctx.jouleRegistroGuardar_({ email: ANA.email }, reg).codigo === 'no_principal', '1 · solo el administrador principal');
  const r = ctx.jouleRegistroGuardar_({ email: JUAN.email }, reg);
  ok(r.ok && filas.length === 1, '1 · el principal lo guarda en la hoja privada ALMA_JOULE');
  const l = JSON.parse(filas[0][5]);
  ok(l[0].texto.indexOf('0a1208ffee0034') === 0, '1 · los bytes en hex se quedan (son el diagnóstico)');
  ok(!/@|https?:|5555/.test(l[1].texto), '1 · sin correos, enlaces ni teléfonos');
  const v = ctx.jouleRegistroVer_({ ultimos: 5 });
  ok(v.ok && v.registros.length === 1 && v.registros[0].aparato === 'ipad' && v.registros[0].lineas.length === 2, '1 · el robot lo lee con joule_registro_ver');
  ok(ctx.jouleRegistroVer_({ ultimos: 999 }).registros.length === 1, '1 · ultimos tiene tope');
}

// 2 · Un Joule, dos aparatos
{
  const { ctx, pasar } = caja(), J = { email: JUAN.email };
  ok(ctx.jouleLatido_({ email: ANA.email }, { id: 'a' }).codigo === 'no_principal', '2 · latir: solo el principal');
  ok(ctx.jouleOrdenApi_(J, { id: 'ipad1', orden: { que: 'parar' } }).codigo === 'sin_dueno', '2 · sin dueño no hay a quién mandar órdenes');
  ok(ctx.jouleLatido_(J, { id: 'iphone1', aparato: 'iphone', estado: { activa: true, fase: 'cocinando', receta: 'Hamburguesa', fin: 1.8e9 + 3600, serie: 'X1' }, respuestas: [] }).ok, '2 · el dueño late');
  const e = ctx.jouleEstadoApi_(J, { id: 'ipad1' });
  ok(e.dueno && e.dueno.aparato === 'iphone' && e.dueno.hace_s < 1 && e.dueno.estado.receta === 'Hamburguesa' && !('serie' in e.dueno.estado), '2 · el otro ve al dueño con su estado (solo los campos conocidos)');
  ok(ctx.jouleOrdenApi_(J, { id: 'iphone1', orden: { que: 'parar' } }).codigo === 'es_dueno', '2 · el dueño no se manda órdenes a sí mismo');
  ok(!ctx.jouleOrdenApi_(J, { id: 'ipad1', orden: { que: 'borrar_llave' } }).ok, '2 · solo órdenes de la lista cerrada');
  ok(!ctx.jouleOrdenApi_(J, { id: 'ipad1', orden: { que: 'iniciar', temp_c: 120 } }).ok, '2 · la temperatura fuera de los límites del Joule se rechaza');
  ok(!ctx.jouleOrdenApi_(J, { id: 'ipad1', orden: { que: 'tiempo', minutos: 99999 } }).ok, '2 · el tiempo fuera de los límites se rechaza');
  const o = ctx.jouleOrdenApi_(J, { id: 'ipad1', orden: { que: 'iniciar', temp_c: 56, minutos: 60, receta: 'Hamburguesa' } });
  ok(o.ok && o.id, '2 · una orden válida queda en la cola con su id');
  const l1 = ctx.jouleLatido_(J, { id: 'iphone1', aparato: 'iphone', estado: { activa: true }, respuestas: [] });
  ok(l1.ordenes.length === 1 && l1.ordenes[0].que === 'iniciar' && l1.ordenes[0].temp_c === 56, '2 · el dueño la toma en su latido');
  ok(l1.otro_mira === true, '2 · el latido le dice al dueño que el otro está mirando (late rápido solo entonces)');
  ok(ctx.jouleLatido_(J, { id: 'iphone1', aparato: 'iphone', estado: {}, respuestas: [] }).ordenes.length === 0, '2 · y no la recibe dos veces');
  ctx.jouleLatido_(J, { id: 'iphone1', aparato: 'iphone', estado: {}, respuestas: [{ id: o.id, ok: true, mensaje: 'Listo.' }] });
  ok(ctx.jouleEstadoApi_(J, { id: 'ipad1', orden: o.id }).orden.estado === 'ok', '2 · la respuesta llega al otro con el mismo id');
  const o2 = ctx.jouleOrdenApi_(J, { id: 'ipad1', orden: { que: 'parar' } });
  pasar(31);
  ok(ctx.jouleEstadoApi_(J, { id: 'ipad1', orden: o2.id }).orden.estado === 'error', '2 · una orden que nadie tomó caduca a los 30 s');
  ok(ctx.jouleEstadoApi_(J, {}).dueno.hace_s >= 20, '2 · el dueño que no late queda viejo (el otro toma el relevo)');
  ctx.jouleLatido_(J, { id: 'iphone1', aparato: 'iphone', estado: {}, respuestas: [] });
  ctx.jouleLatido_(J, { id: 'ipad1', soltar: true, respuestas: [] });
  ok(ctx.jouleEstadoApi_(J, {}).dueno, '2 · soltar solo borra al dueño si es el mismo aparato');
  ctx.jouleLatido_(J, { id: 'iphone1', soltar: true, respuestas: [] });
  ok(ctx.jouleEstadoApi_(J, {}).dueno === null, '2 · «Soltar el Joule» lo deja libre');
}

// 3 · Los ganchos
{
  const cod = leer('Código.js'), cupo = leer('cupo.js'), pag = fs.readFileSync(path.join(RAIZ, 'alma', 'cocina.html'), 'utf8');
  ['jouleRegistro', 'jouleLatido', 'jouleEstado', 'jouleOrden'].forEach(a => {
    ok(new RegExp("case '" + a + "':").test(cod), '3 · Código.js atiende ' + a);
    ok(new RegExp('\\b' + a + '\\b').test(cupo), '3 · ' + a + ' cuenta en el cupo');
  });
  const bot = cod.slice(cod.indexOf('function dsBotApi_'));
  ok(/case 'joule_registro_ver': return json_\(jouleRegistroVer_\(body\)\);/.test(bot), '3 · el robot lee el registro con joule_registro_ver (la llave del robot)');
  ok(!/Copiar el registro/.test(pag) && /Mandar el registro a Claude/.test(pag) && /que: "mandarRegistro"/.test(pag), '3 · Cocina manda el registro a Claude en vez de copiarlo');
  ok(/function alInicio\(\)/.test(pag) && /!e\.delOtro\) alInicio\(\)/.test(pag), '3 · tras Iniciar con éxito, Cocina vuelve al inicio (no si la orden vino del otro aparato)');
  ok(/id="k-soltar"/.test(pag) && /que: "soltar"/.test(pag), '3 · «Soltar el Joule» en Cocina');
  const nav = fs.readFileSync(path.join(RAIZ, 'js', 'sa-nav.js'), 'utf8');
  ok((nav.match(/AlmaCoccion\s*=/g) || []).length === 1 && /function coccionJoule\(/.test(nav), '3 · la cocción en la píldora de la hora, detrás de una sola función (sa-nav.js)');
}

// 4 · El paro forzado («Cerrar de todos modos»: lo decide la persona; aquí solo se guarda y se cuenta)
{
  const { ctx, pasar } = caja(), J = { email: JUAN.email }, X = 1.8e9 + 100, Y = 1.8e9 + 9000;
  // Una cocción no empieza en el futuro: 60 s de margen por la hora de cada aparato; más allá, el cierre no se guarda.
  ok(ctx.jouleCierreApi_(J, { id: 'iphone1', empezo: X }).error === 'empezo' && !ctx.jouleEstadoApi_(J, { id: 'ipad1' }).cierre,
    '4 · un cierre con un inicio a más de 60 s en el futuro se rechaza y no se guarda');
  pasar(45);   // ahora X queda a 55 s: dentro del margen
  ok(ctx.jouleCierreApi_(J, { id: 'reloj1', empezo: X }).ok === true, '4 · con el inicio hasta 60 s adelante (la hora de cada aparato) sí se guarda');
  ctx.jouleLatido_(J, { id: 'reloj1', aparato: 'iphone', estado: { activa: true, empezo: X + 5 }, respuestas: [] });   // una cocción más nueva lo borra
  ctx.jouleLatido_(J, { id: 'reloj1', aparato: 'iphone', estado: { activa: false }, respuestas: [] });   // y termina
  ctx.jouleLatido_(J, { id: 'reloj1', aparato: 'iphone', estado: { activa: false }, respuestas: [], soltar: true });
  pasar(155);  // de aquí en adelante X ya pasó
  ok(ctx.jouleCierreApi_(null, { id: 'iphone1', empezo: X }).error === 'session', '4 · sin sesión no se guarda ningún cierre');
  ok(ctx.jouleCierreApi_({ email: ANA.email }, { id: 'iphone1', empezo: X }).codigo === 'no_principal', '4 · cerrar: solo el administrador principal');
  ok(!ctx.jouleCierreApi_(J, { id: 'iphone1' }).ok && !ctx.jouleCierreApi_(J, { id: 'iphone1', empezo: 'ayer' }).ok && !ctx.jouleCierreApi_(J, { empezo: X }).ok, '4 · sin el inicio de la cocción (o sin id) no se guarda');
  ok(!ctx.jouleEstadoApi_(J, { id: 'ipad1' }).cierre, '4 · sin cierre, jouleEstado no cuenta ninguno');
  // El iPad es el dueño y late la cocción X; el iPhone (lejos) la cierra de todos modos.
  ctx.jouleLatido_(J, { id: 'ipad1', aparato: 'ipad', estado: { activa: true, fase: 'cocinando', empezo: X }, respuestas: [] });
  ok(ctx.jouleCierreApi_(J, { id: 'iphone1', aparato: 'iphone', empezo: X, serie: 'X1' }).ok, '4 · «Cerrar de todos modos» se guarda');
  const e1 = ctx.jouleEstadoApi_(J, { id: 'iphone1' });
  ok(e1.cierre && e1.cierre.de === 'iphone1' && e1.cierre.empezo === X && e1.cierre.hace_s < 1 && e1.cierre.id && !('serie' in e1.cierre), '4 · jouleEstado lo cuenta: quién lo decidió, de cuál cocción y hace cuánto (solo eso)');
  ok(e1.dueno.estado.activa === false, '4 · la cocción cerrada deja de verse «activa» en el estado del dueño (no vuelve por un latido viejo)');
  const id1 = e1.cierre.id;
  ok(ctx.jouleCierreApi_(J, { id: 'iphone1', aparato: 'iphone', empezo: X }).repetido === true && ctx.jouleEstadoApi_(J, { id: 'ipad1' }).cierre.id === id1, '4 · repetido (la app reintenta sin internet) no cambia nada');
  const l1 = ctx.jouleLatido_(J, { id: 'ipad1', aparato: 'ipad', estado: { activa: true, fase: 'cocinando', empezo: X }, respuestas: [] });
  ok(l1.cierre && l1.cierre.id === id1 && l1.cierre.empezo === X, '4 · el dueño lo recibe en su latido (cierra la misma cocción y para el Joule)');
  pasar(600);
  ok(ctx.jouleLatido_(J, { id: 'ipad1', aparato: 'ipad', estado: { activa: false }, respuestas: [] }).cierre.hace_s >= 600, '4 · el Hub cuenta hace cuánto se decidió (no importa la hora de cada aparato)');
  // Otra cocción, más nueva: el cierre viejo se borra y no la toca.
  pasar(9000);   // la cocción Y ya empezó (una cocción no empieza en el futuro)
  const l2 = ctx.jouleLatido_(J, { id: 'ipad1', aparato: 'ipad', estado: { activa: true, fase: 'calentando', empezo: Y }, respuestas: [] });
  ok(!l2.cierre && !ctx.jouleEstadoApi_(J, { id: 'iphone1' }).cierre, '4 · si late una cocción más nueva, el cierre de la anterior se borra');
  ok(ctx.jouleCierreApi_(J, { id: 'iphone1', empezo: X }).otra === true && !ctx.jouleEstadoApi_(J, { id: 'iphone1' }).cierre && ctx.jouleEstadoApi_(J, { id: 'iphone1' }).dueno.estado.activa === true,
    '4 · un cierre viejo que llega tarde no se guarda ni toca la cocción nueva');
  // Vence a las 12 h.
  ok(ctx.jouleCierreApi_(J, { id: 'iphone1', empezo: Y }).ok && ctx.jouleEstadoApi_(J, { id: 'ipad1' }).cierre.empezo === Y, '4 · el cierre de la cocción nueva sí se guarda');
  pasar(12 * 3600 - 5);
  ok(ctx.jouleEstadoApi_(J, { id: 'ipad1' }).cierre, '4 · el cierre sigue contándose hasta las 12 h');
  pasar(10);
  ok(!ctx.jouleEstadoApi_(J, { id: 'ipad1' }).cierre && !ctx.jouleLatido_(J, { id: 'ipad1', aparato: 'ipad', estado: {}, respuestas: [] }).cierre, '4 · a las 12 h vence solo');
  // «Soltar el Joule» borra al dueño: el inicio de la cocción que latía se conserva (ultima), para que el paro pendiente
  // de una cocción anterior, en el aparato que toma el Joule, no pare la nueva.
  {
    const b = caja(), V = 1.8e9 - 5000, N = 1.8e9 - 600;   // V: la vieja, ya cerrada en el iPhone; N: la nueva, del iPad
    b.ctx.jouleLatido_(J, { id: 'ipad1', aparato: 'ipad', estado: { activa: true, fase: 'cocinando', empezo: N }, respuestas: [] });
    ok(!b.ctx.jouleEstadoApi_(J, { id: 'iphone1' }).ultima, '4 · con dueño no hace falta «ultima»: la cocción va en su estado');
    b.ctx.jouleLatido_(J, { id: 'iphone1', aparato: 'iphone', estado: {}, respuestas: [], soltar: true });
    ok(b.ctx.jouleEstadoApi_(J, { id: 'iphone1' }).dueno && !('JOULE_ULTIMA' in b.props), '4 · solo el dueño puede soltar: el otro aparato no borra nada');
    b.ctx.jouleLatido_(J, { id: 'ipad1', aparato: 'ipad', estado: {}, respuestas: [], soltar: true });
    const s1 = b.ctx.jouleEstadoApi_(J, { id: 'iphone1' });
    ok(s1.dueno === null && s1.ultima && s1.ultima.empezo === N && s1.ultima.hace_s < 1 && Object.keys(s1.ultima).length === 2,
      '4 · al soltar el Joule con una cocción en curso, jouleEstado conserva su inicio (ultima: { empezo, hace_s })');
    ok(b.ctx.jouleCierreApi_(J, { id: 'iphone1', empezo: V }).otra === true && !b.ctx.jouleEstadoApi_(J, { id: 'ipad1' }).cierre,
      '4 · el cierre de una cocción anterior a la que latía al soltar no se guarda (otra: true)');
    ok(b.ctx.jouleCierreApi_(J, { id: 'iphone1', empezo: N }).ok === true && b.ctx.jouleEstadoApi_(J, { id: 'ipad1' }).cierre.empezo === N,
      '4 · el cierre de esa misma cocción sí se guarda');
    b.pasar(12 * 3600 + 1);
    ok(!b.ctx.jouleEstadoApi_(J, { id: 'iphone1' }).ultima, '4 · «ultima» deja de contarse a las 12 h');
    b.ctx.jouleCierreApi_(J, { id: 'iphone1', empezo: V });
    ok(!('JOULE_ULTIMA' in b.props), '4 · y vencida se borra de verdad');
    const c2 = caja();
    c2.ctx.jouleLatido_(J, { id: 'ipad1', aparato: 'ipad', estado: { activa: false }, respuestas: [] });
    c2.ctx.jouleLatido_(J, { id: 'ipad1', aparato: 'ipad', estado: {}, respuestas: [], soltar: true });
    ok(!c2.ctx.jouleEstadoApi_(J, { id: 'iphone1' }).ultima && !('JOULE_ULTIMA' in c2.props), '4 · soltar sin cocción en curso no guarda nada');
  }
  // Un reloj adelantado: un inicio a más de 60 s en el futuro no pasa por «la cocción más nueva» (taparía los cierres y
  // haría que la app quite un paro pendiente legítimo hasta 12 h).
  {
    const r = caja(), V = 1.8e9 - 5000, F = 1.8e9 + 7200;   // V: la cerrada; F: un inicio dos horas en el futuro
    r.ctx.jouleLatido_(J, { id: 'ipad1', aparato: 'ipad', estado: { activa: true, fase: 'cocinando', empezo: F }, respuestas: [] });
    const c1 = r.ctx.jouleCierreApi_(J, { id: 'iphone1', empezo: V });
    ok(c1.ok === true && c1.otra !== true && r.ctx.jouleEstadoApi_(J, { id: 'ipad1' }).cierre.empezo === V,
      '4 · un dueño que late un inicio en el futuro no cuenta como otra cocción: el cierre se guarda (no responde otra: true)');
    ok(!!r.ctx.jouleLatido_(J, { id: 'ipad1', aparato: 'ipad', estado: { activa: true, fase: 'cocinando', empezo: F }, respuestas: [] }).cierre,
      '4 · ni borra el cierre al latir');
    r.ctx.jouleLatido_(J, { id: 'ipad1', aparato: 'ipad', estado: {}, respuestas: [], soltar: true });
    ok(!('JOULE_ULTIMA' in r.props) && !r.ctx.jouleEstadoApi_(J, { id: 'iphone1' }).ultima, '4 · al soltar, un inicio en el futuro no se guarda en JOULE_ULTIMA');
    r.props.JOULE_ULTIMA = JSON.stringify({ empezo: F, t: 1.8e12 });   // una guardada antes de este arreglo
    ok(!r.ctx.jouleEstadoApi_(J, { id: 'iphone1' }).ultima && r.ctx.jouleCierreApi_(J, { id: 'iphone1', empezo: V + 10 }).otra !== true,
      '4 · y una «ultima» ya guardada con un inicio en el futuro tampoco se cuenta ni se compara');
    const m = caja(), M = 1.8e9 + 60;   // dentro del margen de 60 s
    m.ctx.jouleLatido_(J, { id: 'ipad1', aparato: 'ipad', estado: { activa: true, empezo: M }, respuestas: [] });
    ok(m.ctx.jouleCierreApi_(J, { id: 'iphone1', empezo: V }).otra === true, '4 · hasta 60 s adelante (la hora de cada aparato) sí cuenta como la cocción más nueva');
    m.ctx.jouleLatido_(J, { id: 'ipad1', aparato: 'ipad', estado: {}, respuestas: [], soltar: true });
    ok(m.ctx.jouleEstadoApi_(J, { id: 'iphone1' }).ultima.empezo === M, '4 · y se conserva al soltar');
  }
  // Los ganchos.
  const cod = leer('Código.js'), cupo = leer('cupo.js'), pag = fs.readFileSync(path.join(RAIZ, 'alma', 'cocina.html'), 'utf8'), jo = leer('joule.js');
  ok(/case 'jouleCierre':/.test(cod) && /\bjouleCierre\b/.test(cupo), '4 · Código.js atiende jouleCierre y cuenta en el cupo');
  ok(jo.indexOf("'parar']") > 0 && !/JOULE_ORDENES_OK_ = \[[^\]]*cerrar/.test(jo), '4 · «cerrar» no es una orden remota: la lista cerrada de órdenes no cambia');
  ok(/case "cierre_pregunta":/.test(pag) && /que: "cerrar"/.test(pag) && /id="k-cierre-si"[^>]*>Cerrar de todos modos</.test(pag) && /id="k-cierre-no"[^>]*>Esperar</.test(pag),
    '4 · Cocina pregunta «¿Cerrar la cocción aquí?» con «Cerrar de todos modos» y «Esperar»');
  ok((pag.match(/que: "cerrar"/g) || []).length === 1 && /\$\("k-cierre-si"\)\.onclick = function \(\) \{[^\n]*joule\(\{ que: "cerrar" \}\)/.test(pag),
    '4 · «cerrar» solo sale del botón «Cerrar de todos modos»: la cocción nunca se cierra sola');
  ok((pag.match(/que: "esperar"/g) || []).length === 1 && /function cierreEsperar\(\) \{[\s\S]{0,200}joule\(\{ que: "esperar" \}\)/.test(pag) && /\$\("k-cierre-no"\)\.onclick = cierreEsperar;/.test(pag),
    '4 · «Esperar» le manda «esperar» a la app: para cerrar después hay que tocar «Parar» y que se pregunte otra vez');
  ok(/id="k-cierre"[^>]*role="alertdialog"[^>]*hidden>/.test(pag), '4 · la pregunta empieza escondida: solo sale cuando la app la pide');
  ok(/function hayQueParar\(\) \{ return !!E\.activo \|\| !!\(E\.coccion && E\.coccion\.activa\); \}/.test(pag) && /ini\.disabled = !listo && !parar;/.test(pag),
    '4 · con una cocción en curso «Parar» se puede tocar aunque el Joule no esté conectado');
}

// 5 · La página (alma/cocina.html): el guion de Ajustes del Joule corrido con un DOM de mentira, sin navegador
{
  const h = fs.readFileSync(path.join(RAIZ, 'alma', 'cocina.html'), 'utf8');
  const src = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(s => /window\.AlmaJoule = \{/.test(s))[0] || '';
  const els = {}, enviados = [];
  const doc = { activeElement: null, hidden: false, createTextNode: t => ({ textContent: t }), createElement: () => ({ textContent: '' }),
    getElementById: id => els[id] || (els[id] = { id, hidden: new RegExp('id="' + id + '"[^>]*\\shidden').test(h), textContent: '', className: '', dataset: {}, children: [], disabled: false,
      classList: { toggle() {} }, setAttribute() {}, appendChild: x => x, addEventListener(t, f) { this['al_' + t] = f; }, focus() { doc.activeElement = this; }, firstChild: { textContent: '' }, innerHTML: '' }) };
  const win = { webkit: { messageHandlers: { alma: { postMessage: m => enviados.push(JSON.parse(JSON.stringify(m))) } } }, addEventListener() {} };
  const c5 = { window: win, document: doc, webkit: win.webkit, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, location: { href: '' }, confirm: () => true, Number, String, Math, JSON };
  vm.createContext(c5); vm.runInContext(src, c5, { filename: 'cocina.html (Ajustes del Joule)' });
  const A = win.AlmaJoule, el = doc.getElementById, ini = el('k-iniciar'), caja5 = el('k-cierre');
  const PREG = { tipo: 'cierre_pregunta', mensaje: 'El Joule no responde. ¿Cerrar la cocción aquí?', si: 'Cerrar de todos modos', no: 'Esperar' };
  ok(!!A && caja5.hidden === true, '5 · la pregunta empieza escondida');
  A.evento({ tipo: 'estado', listo: false, activo: false, guardado: true, coccion: { activa: true, fase: 'sin_senal', receta: 'Prueba', objetivo: 56, minutos: 0 } });
  ok(ini.disabled === false && ini.textContent === 'Parar', '5 · sin conexión y con una cocción en curso, el botón es «Parar» y se puede tocar');
  enviados.length = 0; ini.onclick();
  ok(enviados.length === 1 && enviados[0].accion === 'joule' && enviados[0].que === 'parar' && caja5.hidden === true, '5 · «Parar» se lo pide a la app; la página no pregunta ni cierra sola');
  A.evento({ tipo: 'orden', que: 'parar', ok: false, mensaje: 'El Joule no está conectado.' });
  ok(caja5.hidden === true, '5 · un «Parar» que falla no abre la pregunta: la pide la app');
  A.evento(PREG);
  ok(caja5.hidden === false && el('k-cierre-t').textContent === PREG.mensaje && el('k-cierre-si').textContent === 'Cerrar de todos modos' && el('k-cierre-si').hidden === false
    && el('k-cierre-no').textContent === 'Esperar', '5 · con «cierre_pregunta» sale «El Joule no responde. ¿Cerrar la cocción aquí?» con sus dos botones');
  ok(doc.activeElement === el('k-cierre-no'), '5 · el foco cae en «Esperar» (lo seguro)');
  enviados.length = 0; el('k-cierre-no').onclick();
  ok(caja5.hidden === true && enviados.length === 1 && enviados[0].accion === 'joule' && enviados[0].que === 'esperar',
    '5 · «Esperar» cierra la pregunta y se lo dice a la app («esperar»): la pregunta deja de valer; nunca manda «cerrar»');
  A.evento(PREG); enviados.length = 0; caja5.al_keydown({ key: 'Escape', preventDefault() {} });
  ok(caja5.hidden === true && enviados.length === 1 && enviados[0].que === 'esperar', '5 · Escape en la pregunta es «Esperar»');
  A.evento(PREG); enviados.length = 0; el('k-cierre-si').onclick();
  ok(enviados.length === 1 && enviados[0].que === 'cerrar' && caja5.hidden === true, '5 · «Cerrar de todos modos» le manda «cerrar» a la app, una vez');
  A.evento({ tipo: 'orden', que: 'cerrar', ok: true, mensaje: 'Cerré la cocción aquí. Si el Joule sigue encendido, apágalo en el aparato.' });
  ok(caja5.hidden === false && /Si el Joule sigue encendido, apágalo en el aparato\./.test(el('k-cierre-t').textContent) && el('k-cierre-si').hidden === true && el('k-cierre-no').textContent === 'Entendido',
    '5 · después dice «Si el Joule sigue encendido, apágalo en el aparato», con «Entendido»');
  enviados.length = 0; el('k-cierre-no').onclick();
  ok(caja5.hidden === true && enviados.length === 0, '5 · «Entendido», en el aviso de después, no le manda nada a la app');
  A.evento({ tipo: 'estado', listo: false, activo: false, guardado: true, paroPendiente: true, coccion: { activa: false } });
  ok(ini.disabled === true && ini.textContent === 'Iniciar' && /si el Joule vuelve y sigue encendido, lo paro/.test(el('k-detalle').textContent),
    '5 · cerrada la cocción, el botón vuelve a «Iniciar» y dice que si el Joule vuelve y sigue encendido, lo para');
  A.evento({ tipo: 'orden', que: 'paro_pendiente', ok: true, mensaje: 'El Joule seguía encendido: ya lo paré.' });
  ok(caja5.hidden === false && el('k-cierre-t').textContent === 'El Joule seguía encendido: ya lo paré.', '5 · si el Joule volvió y seguía encendido, lo dice');
  el('k-cierre-no').onclick();
  A.evento({ tipo: 'estado', listo: true, activo: false, coccion: { activa: false } });
  const conectado = ini.disabled === false && ini.textContent === 'Iniciar';
  A.evento({ tipo: 'estado', listo: false, activo: false, coccion: { activa: false } });
  ok(conectado && ini.disabled === true, '5 · sin cocción todo sigue como antes: «Iniciar» conectado, apagado sin conexión');
  A.evento({ tipo: 'orden', que: 'parar', ok: true, mensaje: 'Joule parado.' });
  ok(caja5.hidden === true, '5 · un «Parar» normal no abre la caja');
}
process.exit(fallo);
