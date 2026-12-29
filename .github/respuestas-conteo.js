/* Prueba con dobles del conteo diario de respuestas a huéspedes (apps-script/respuestasconteo.js; Registro pjmy0heinc635).
   1) Las «accion» que escribe de verdad la cola (Código.js) siguen siendo las que el conteo reconoce: si alguien cambia una, cae.
   2) Cuenta por día, en hora de Guatemala, enviadas y retenidas con su motivo; lo del equipo y «retenido desde el hub» no cuentan.
   3) Lee del Log solo fecha y accion (nunca textos) y dice si se quedó corto. 4) La sesión: solo el principal.
   node .github/respuestas-conteo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const COD = leer('Código.js'), SRC = leer('respuestasconteo.js');

/* 1 · las acciones reales */
const sinRev = (COD.match(/SIN_REVISION_ = '([^']+)'/) || [])[1];
ok(!!sinRev, 'Código.js define SIN_REVISION_');
ok(/log_\(d, d\.borrador, 'ENVIADO al huésped'/.test(COD), 'la cola sigue anotando «ENVIADO al huésped» al enviar');
ok(/log_\(ctx, borrador, 'RETENIDO por QA \(no enviado\): ' \+ red\.problema\)/.test(COD), 'la cola sigue anotando «RETENIDO por QA (no enviado): <reparo>» cuando el revisor rechaza');
ok(/log_\(ctx, borrador, 'RETENIDO por QA \(no enviado\): ' \+ SIN_REVISION_\)/.test(COD), 'la cola sigue anotando «RETENIDO por QA (no enviado): ' + sinRev + '» cuando el revisor no contesta');
ok(/'ENVIADO por el equipo desde el hub'/.test(COD), 'lo del equipo sigue anotándose «ENVIADO por el equipo desde el hub»');
ok(/case 'respuestas_conteo': return json_\(respConteo_\(body\.dias\)\)/.test(COD), 'el robot tiene respuestas_conteo');
ok(/case 'respuestas_conteo': return json_\(respConteoApi_\(ses, body\)\)/.test(COD), 'la sesión tiene respuestas_conteo');

/* 2 · la cuenta */
const LOG = { cab: ['fecha', 'codigo', 'propiedad', 'nivel', 'razon', 'pregunta', 'respuesta', 'modo', 'corregida', 'accion'], filas: [] };
const leidas = [];
function mundo(principal) {
  const g = {
    console, CFG: { TZ: 'America/Guatemala', TAB_LOG: 'Log' }, SIN_REVISION_: sinRev,
    Utilities: { formatDate: (d, z, f) => f === 'yyyy-MM-dd' ? new Date(d.getTime() - 6 * 3600000).toISOString().slice(0, 10) : '' },
    hoja_: () => ({
      getLastRow: () => LOG.filas.length + 1, getLastColumn: () => LOG.cab.length,
      getRange: (r, c, nr, nc) => { leidas.push({ r, c, nr, nc }); return { getValues: () => r === 1 ? [LOG.cab.slice(c - 1, c - 1 + nc)] : LOG.filas.slice(r - 2, r - 2 + nr).map(f => f.slice(c - 1, c - 1 + nc)) }; }
    }),
    vozWebAdmin_: s => s === 'buena' ? 'adm@prueba' : '', esAdminPrincipal_: () => principal
  };
  vm.createContext(g); new vm.Script(SRC, { filename: 'respuestasconteo.js' }).runInContext(g);
  return g;
}
const fila = (fecha, accion) => { const f = LOG.cab.map(() => 'TEXTO PRIVADO'); f[0] = fecha; f[9] = accion; return f; };
const g = mundo(true);
const T = a => g.respConteoTipo_(a);
ok(T('ENVIADO al huésped') === 'enviada' && T('ENVIADO · respuesta a la consulta · falta pre-aprobar') === 'enviada', 'enviada: lo que Alma mandó, también una consulta');
ok(T('ENVIADO por el equipo desde el hub · Ana') === '', 'lo que mandó el equipo no cuenta');
ok(T('RETENIDO por QA (no enviado): inventa un horario') === 'rechazo', 'retenida: el revisor la rechazó');
ok(T('RETENIDO por QA (no enviado): ' + sinRev) === 'sin_revision', 'retenida: el revisor no contestó');
ok(T('RETENIDO (no enviado): razonamiento interno en el borrador') === 'otra' && T('RETENIDO (no enviado): promesa sin dueño') === 'otra', 'retenida: otra protección del código');
ok(T('retenido desde el hub (no enviado)') === '' && T('SOMBRA: no enviado') === '' && T('') === '' && T(null) === '', 'lo que una persona retuvo, la sombra y lo vacío no cuentan');

const hoyMs = Date.parse('2026-12-24T10:00:00Z');   // 04:00 en Guatemala
LOG.filas = [
  fila('2026-12-20 09:00', 'ENVIADO al huésped'),                                   // fuera de 3 días
  fila('2026-12-22 23:50', 'ENVIADO al huésped'),
  fila('2026-12-22 23:55', 'RETENIDO por QA (no enviado): ' + sinRev),
  fila('2026-12-23 08:00', 'ENVIADO al huésped'),
  fila('2026-12-23 09:00', 'ENVIADO al huésped · seguimiento avisado'),
  fila('2026-12-23 10:00', 'RETENIDO por QA (no enviado): da un precio que no está'),
  fila('2026-12-23 11:00', 'ENVIADO por el equipo desde el hub'),
  fila('2026-12-23 12:00', 'retenido desde el hub (no enviado)'),
  fila('2026-12-24 01:00', 'RETENIDO (no enviado): promesa sin dueño')
];
const RealDate = Date; g.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [hoyMs])); } static now() { return hoyMs; } };
const r = g.respConteo_(3);
ok(r.ok && r.hoy === '2026-12-24' && r.zona === 'America/Guatemala', 'hoy se cuenta en hora de Guatemala (04:00 UTC-6 sigue siendo 24-dic)');
ok(r.dias.map(d => d.dia).join() === '2026-12-24,2026-12-23,2026-12-22', 'un renglón por día, de hoy hacia atrás: ' + r.dias.map(d => d.dia).join());
const [d24, d23, d22] = r.dias;
ok(d23.enviadas === 2 && d23.retenidas === 1 && d23.rechazo === 1 && d23.pct_retenidas === 33, '23-dic: 2 enviadas, 1 retenida por el revisor (33 %): ' + JSON.stringify(d23));
ok(d22.enviadas === 1 && d22.sin_revision === 1 && d22.pct_retenidas === 50, '22-dic: 1 enviada y 1 sin revisión');
ok(d24.enviadas === 0 && d24.otra === 1 && d24.retenidas === 1, '24-dic: 1 retenida por otra protección');
ok(r.total.enviadas === 3 && r.total.retenidas === 3 && r.total.pct_retenidas === 50 && r.incompleto === false, 'el total no cuenta lo de fuera de los días pedidos');
ok(leidas.filter(x => x.r > 1).every(x => x.nc === 1 && (x.c === 1 || x.c === 10)), 'del Log solo se leen las columnas fecha y accion');
ok(!JSON.stringify(r).includes('TEXTO PRIVADO'), 'la respuesta no trae ningún texto del Log');
ok(g.respConteoDias_([], '2026-12-24', 999).dias.length === 31 && g.respConteoDias_([], '2026-12-24', 'x').dias.length === 7, 'como mucho 31 días; sin número, 7');
ok(g.respConteoDias_([], '2026-12-24', 2).dias[0].pct_retenidas === null, 'un día sin respuestas no inventa un porcentaje');
const vieja = g.respConteoDia_(vm.runInContext("new Date('2026-12-23T15:00:00Z')", g));
ok(vieja === '2026-12-23', 'una fecha que Sheets volvió Date se lee como día');

/* 3 · se queda corto: avisa */
LOG.filas = Array.from({ length: 6005 }, () => fila('2026-12-24 02:00', 'ENVIADO al huésped'));
const c = g.respConteo_(3);
ok(c.incompleto === true && c.dias[0].enviadas === 6000, 'si el Log no alcanza al primer día pedido, lo dice (incompleto)');

/* 4 · la sesión */
ok(g.respConteoApi_(null, {}).error === 'sesion' && g.respConteoApi_('mala', {}).error === 'usuario', 'sin sesión o sin usuario, nada');
ok(mundo(false).respConteoApi_('buena', {}).ok === false, 'otro administrador no lo ve: solo el principal');
LOG.filas = [];
ok(mundo(true).respConteoApi_('buena', { dias: 2 }).ok === true, 'el principal lo ve');

process.exit(fallo);
