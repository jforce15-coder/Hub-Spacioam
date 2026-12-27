/* Prueba del Bloqueo de calendario (apps-script/bloqueocal.js; Decisión 057 (docs/decisiones/057-bloqueo-calendario-con-si.md); pedido pc1797192138474, #1680). Con dobles:
   Hospitable, el catálogo, las hojas, las propiedades y los disparadores son de mentira; nada sale a la red.
   a. bcalDelEdificio_: «Mónaco» toma Monaco y Mónaco, nunca Brunelo.
   b. Solo las noches libres van en el PUT (lo reservado o bloqueado no).
   c. El cuerpo es {dates:[{date, available:false}]}, sin precio ni estadía mínima.
   d. Sin el sí de Juan (CONSULTA_APROBADA_) no hay ningún PUT; un admin no principal se niega.
   e. Si el primer PUT no se acepta (403), no hay más PUT y devuelve el error.
   f. Una fila por apartamento en ALMA_CAL_BLOQUEOS, con sus rangos.
   g. Con la guardia de tiempo agotada guarda lo que falta y programa bcalSeguir; bcalSeguir termina y limpia.
   h. desde en el pasado se corrige a hoy.
   node .github/bloqueo-calendario.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const HOY = new Date().toISOString().slice(0, 10);
const PRINCIPAL = { email: 'principal@ejemplo.test', principal: true }, OTRO = { email: 'otro@ejemplo.test', principal: false };
const CATALOGO = [{ id: 'p1', nombre: 'Z10 - Monaco - D4' }, { id: 'p2', nombre: 'Z10 - Mónaco - B2' }, { id: 'p3', nombre: 'Z10 - Brunelo - 1203' }];
const sumar = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

function caja(o) {
  o = o || {};
  const x = { gets: [], puts: [], filas: [], props: {}, disparadores: [], borrados: 0, reloj: 0 };
  const bloqueadas = {};   // lo que el PUT ya cerró (para la relectura)
  const ctx = { console, JSON, String, Number, Object, Array, RegExp, Date, Math,
    CFG: { TZ: 'America/Guatemala' },
    Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10) },
    s_: v => (v == null || typeof v === 'object') ? '' : String(v),
    calpCatalogo_: () => CATALOGO,
    esAdminPrincipal_: a => !!(a && a.principal),
    CONSULTA_APROBADA_: false,
    celdaSegura_: x => x, hojaCrear_: () => ({ appendRow: r => x.filas.push(r) }),
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => x.props[k] == null ? null : x.props[k], setProperty: (k, v) => { x.props[k] = String(v); }, deleteProperty: k => { delete x.props[k]; } }) },
    ScriptApp: { getProjectTriggers: () => x.disparadores.map(fn => ({ getHandlerFunction: () => fn })), deleteTrigger: t => { x.borrados++; x.disparadores = x.disparadores.filter(f => f !== t.getHandlerFunction()); },
      newTrigger: fn => ({ timeBased: () => ({ after: () => ({ create: () => { x.disparadores.push(fn); } }) }) }) },
    hosp_: (metodo, ruta, payload) => {
      const m = ruta.match(/^\/properties\/([^/?]+)\/calendar(?:\?start_date=(\d{4}-\d{2}-\d{2})&end_date=(\d{4}-\d{2}-\d{2}))?$/);
      if (metodo === 'put') { x.puts.push({ ruta, payload }); const code = o.putCode ? o.putCode(x.puts.length) : 200; if (code < 300) payload.dates.forEach(d => { bloqueadas[m[1] + d.date] = 1; }); return { code, json: code < 300 ? {} : { message: 'Forbidden' } }; }
      x.gets.push(ruta); if (o.reloj) x.reloj += o.reloj;
      const dias = []; for (let d = m[2]; d <= m[3]; d = sumar(d, 1)) {
        const dia = Number(d.slice(8, 10));
        const reservado = dia % 3 === 0, cerrado = dia % 7 === 0 || bloqueadas[m[1] + d];
        dias.push({ date: d, price: { amount: 9900 }, min_stay: 2, status: { available: !reservado && !cerrado, reason: reservado ? 'RESERVED' : cerrado ? 'BLOCKED' : 'AVAILABLE' } });
      }
      return { code: 200, json: { data: { days: dias } } };
    } };
  if (o.reloj) { const D = Date; ctx.Date = class extends D { static now() { return D.now() + x.reloj; } }; }
  vm.createContext(ctx);
  vm.runInContext(leer('calprops.js'), ctx, { filename: 'calprops.js' });
  vm.runInContext(leer('bloqueocal.js'), ctx, { filename: 'bloqueocal.js' });
  ctx.calpCatalogo_ = () => CATALOGO;   // calprops.js trae el de verdad (con caché y red)
  ctx._x = x;
  return ctx;
}

/* a. El edificio */
{
  const c = caja();
  const L = c.bcalDelEdificio_(CATALOGO, 'Mónaco').map(p => p.id).join();
  ok(L === 'p1,p2', '«Mónaco» toma «Z10 - Monaco - D4» y «Z10 - Mónaco - B2», y no «Z10 - Brunelo - 1203»');
  ok(c.bcalDelEdificio_(CATALOGO, 'Mo').length === 0 && c.bcalDelEdificio_(CATALOGO, 'Torre X').length === 0, 'un edificio corto o que no existe no toma nada');
  ok(c.bcalRangos_(['2026-12-13', '2026-12-14', '2026-12-15', '2027-01-02']) === '2026-12-13..2026-12-15, 2027-01-02', 'los rangos de la hoja son cortos («ini..fin, suelta»)');
  const T = c.bcalTramos_('2026-12-13', 730, 90);
  ok(T.length === 9 && T[0].ini === '2026-12-13' && T[0].fin === '2027-03-12' && T[1].ini === '2027-03-13' && T[8].fin === sumar('2026-12-13', 729), '730 días en tramos de 90, sin huecos ni días repetidos');
  const pr = c.bcalPreparar_('Mónaco', '');
  ok(pr.ok && pr.desde === HOY && pr.propiedades.length === 2 && pr.total > 0 && c._x.puts.length === 0, 'preparar solo lee: cuenta noches libres de 2 apartamentos, sin ningún PUT');
  const no = c.bcalPreparar_('Torre X', HOY);
  ok(!no.ok && /Edificios: .*Monaco/.test(no.error), 'un edificio que no existe dice cuáles hay');
}

/* d. Sin el sí no hay PUT; solo el principal */
{
  const c = caja();
  const r1 = c.bcalEjecutar_(PRINCIPAL, { edificio: 'Monaco', desde: HOY, motivo: 'Transición de venta' }, {});
  ok(r1.ok === false && r1.falta_confirmar && c._x.puts.length === 0, 'sin el sí de Juan (CONSULTA_APROBADA_) no hay ningún PUT');
  c.CONSULTA_APROBADA_ = true;
  const r2 = c.bcalEjecutar_(OTRO, { edificio: 'Monaco', desde: HOY, motivo: 'Transición de venta' }, {});
  ok(r2.ok === false && /administrador principal/.test(r2.error) && c._x.puts.length === 0, 'un admin que no es el principal se niega');
}

/* b, c, f, h. Con el sí: solo libres, cuerpo limpio, una fila por apartamento, desde del pasado → hoy */
{
  const c = caja(); c.CONSULTA_APROBADA_ = true;
  const r = c.bcalEjecutar_(PRINCIPAL, { edificio: 'Mónaco', desde: '2020-01-01', motivo: 'Transición de venta' }, {});
  const x = c._x, todas = [].concat(...x.puts.map(p => p.payload.dates));
  ok(r.ok && r.propiedades === 2 && r.noches === todas.length && !r.sigue && r.revisar.length === 0, 'con el sí bloquea los 2 apartamentos de Mónaco y comprueba que quedaron cerrados');
  ok(x.puts.every(p => /^\/properties\/p[12]\/calendar$/.test(p.ruta)) && !x.puts.some(p => /p3/.test(p.ruta)), 'Brunelo no se toca');
  ok(todas.length > 0 && todas.every(d => { const n = Number(d.date.slice(8, 10)); return n % 3 !== 0 && n % 7 !== 0; }), 'solo las noches libres van en el PUT (lo reservado y lo bloqueado no)');
  ok(x.puts.every(p => Object.keys(p.payload).join() === 'dates' && p.payload.dates.every(d => Object.keys(d).join() === 'date,available' && d.available === false)), 'el cuerpo es {dates:[{date, available:false}]}, sin precio ni estadía mínima');
  ok(todas.every(d => d.date >= HOY) && todas.every(d => d.date <= sumar(HOY, 729)), 'desde en el pasado se corrige a hoy; nada más allá de 2 años');
  ok(x.filas.length === 2 && x.filas.every(f => f[10] === 'bloqueado' && f[2] === 'Mónaco' && Number(f[7]) > 0 && /^\d{4}-\d{2}-\d{2}/.test(f[8]) && f[5] === HOY), 'una fila por apartamento en ALMA_CAL_BLOQUEOS, con sus noches y sus rangos');
}

/* e. El primer PUT rechazado: se detiene */
{
  const c = caja({ putCode: () => 403 }); c.CONSULTA_APROBADA_ = true;
  const r = c.bcalEjecutar_(PRINCIPAL, { edificio: 'Monaco', desde: HOY, motivo: 'Transición de venta' }, {});
  ok(r.ok === false && /no aceptó el bloqueo \(código 403\)/.test(r.error) && c._x.puts.length === 1, 'si Hospitable no acepta el primer PUT, no hay más PUT y devuelve el error');
  ok(c._x.filas.length === 1 && c._x.filas[0][10] === 'error', 'queda anotado el error');
}

/* g. La guardia de tiempo */
{
  const c = caja({ reloj: 130000 }); c.CONSULTA_APROBADA_ = true;   // cada lectura «tarda» 130 s
  const r = c.bcalEjecutar_(PRINCIPAL, { edificio: 'Monaco', desde: HOY, motivo: 'Transición de venta' }, {});
  const x = c._x, st = JSON.parse(x.props[c.BCAL_PROP_] || '{}');
  ok(r.ok && r.sigue && x.disparadores.join() === 'bcalSeguir' && st.pendientes && st.pendientes.length === 1 && st.pendientes[0].id === 'p2', 'con la guardia de tiempo agotada guarda lo que falta y programa bcalSeguir');
  x.reloj = 0; const c2 = c; c2.CONSULTA_APROBADA_ = false;
  // bcalSeguir sigue sola (con el sí que ya tenía) y al terminar limpia
  const antes = x.filas.length; x.reloj = -1e12;   // ya sin apuro
  c2.bcalSeguir();
  ok(x.filas.length === antes + 1 && !x.props[c.BCAL_PROP_] && x.disparadores.length === 0 && c2.CONSULTA_APROBADA_ === false, 'bcalSeguir termina lo que faltaba, borra su nota y su disparador, y cierra CONSULTA_APROBADA_');
}

/* Estático */
{
  const src = leer('bloqueocal.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const nombres = [...src.matchAll(/^(?:function|var)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
  ok(nombres.every(n => /^(bcal|BCAL_)/.test(n)), 'todo lo de bloqueocal.js empieza con bcal o BCAL_ (Apps Script junta todos los archivos)');
  ok(!/price|min_stay/.test(src.replace(/calpDia_/g, '')), 'bloqueocal.js nunca escribe precio ni estadía mínima');
  const ag = leer('agente.js');
  ok(/case 'bloquear_calendario': return bcalEjecutar_\(adm, inp, ctx\);/.test(ag) && !/T\('bloquear_calendario'/.test(ag), 'agEjecutar_ ejecuta bloquear_calendario, pero Alma no la tiene como herramienta (solo por propuesta aprobada)');
  ok(/case 'calendario_bloqueo_seco': return json_\(bcalPreparar_\(/.test(leer('Código.js')), 'el robot tiene calendario_bloqueo_seco (solo lee)');
}

if (fallo) { console.log('::error::Bloqueo de calendario: algo no cumple (apps-script/bloqueocal.js).'); process.exit(1); }
console.log('Bloqueo de calendario: cumple.');
