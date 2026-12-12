/* El Joule en el Hub (Juan, 12-dic-2026; apps-script/joule.js) con dobles: sin hoja ni Google.
   1. El registro del Joule («Mandar el registro a Claude»): solo con la sesión del administrador principal; se guarda en la
      hoja privada ALMA_JOULE, sin correos, enlaces ni teléfonos (los bytes en hex se quedan), y el robot lo lee con
      «joule_registro_ver» { ultimos }.
   2. Un Joule, dos aparatos: el dueño late, el otro manda órdenes de la lista cerrada, dentro de los límites del Joule;
      el dueño las toma una sola vez; caducan a los 30 s; «soltar» borra al dueño.
   3. Los ganchos: los casos en Código.js (hubApi_ y el robot), el cupo y Cocina sin «Copiar el registro».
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
process.exit(fallo);
