/* Prueba de «lo que una regla fija ya responde no se le pregunta a Juan» (apps-script/early.js y decisiones.js), con dobles.
   27-nov-2026 (#1120): un huésped pidió early check-in con salida de otro huésped el mismo día y a Juan le llegó la
   decisión A/B/C. Juan: «Eso ni siquiera me lo tuviste que haber preguntado… ya tenemos unas reglas preestablecidas». Revisa:
   1. early check-in con salida el mismo día (o noche anterior ocupada) → no se abre decisión; la regla dice «solo maletas»;
   2. early check-in sin salida → tampoco: lo confirma sola la revisión de las 21:15;
   3. guardar maletas y late checkout → regla fija, sin decisión;
   4. noche adicional, precio o sin datos de ocupación → sí se abre la decisión del equipo;
   5. un caso rojo o escalado nunca se salta, aunque hable de early check-in;
   6. el aviso de seguimiento resuelto por regla llega como «para organizar», sin «Pregunta».
   16-dic-2026 (#1764, Decisión 073): «si no hubo reserva la noche anterior y es el día de hoy, el early check-in se habilita
   de inmediato sin requerir autorización de Juan»:
   7. llegada hoy y noche anterior libre → aprobado, sin decisión;
   8. llegada hoy con salida el mismo día → sigue «no es posible»;
   9. llegada mañana y libre → sigue la revisión de las 21:15;
   10. EARLY_AUTO = 0 → no se aprueba solo (decide el equipo);
   11. earlyAprobarHoy_ dos veces → una sola fila «confirmado» y un solo aviso «para organizar».
   node .github/early-regla.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function caja(disp, hoy = '2026-11-27') {
  const props = {}, filas = [], avisos = [];
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = String(v); } }) },
    CFG: { HUB_URL: 'https://hub.prueba', TZ: 'America/Guatemala', WHATSAPP_JUAN: 'juan' },
    Utilities: { formatDate: () => hoy }, notificar_: (...a) => { avisos.push(a); }, s_: v => (v == null || typeof v === 'object') ? '' : String(v),
    fecha_: x => String(x || '').slice(0, 10), sumarDias_: (f, n) => f,
    disponibilidad_: () => { if (disp === 'error') throw new Error('sin hoja'); return disp; },
    candadoTomar_: () => () => {},
    hojaCrear_: (n, cab) => ({ getLastRow: () => filas.length + 1, getLastColumn: () => cab.length, getMaxColumns: () => cab.length, appendRow: r => filas.push(r),
      getRange: () => ({ getValues: () => filas.map(r => r.slice()), setValue() {}, setValues() {} }) })
  };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'early.js'), 'utf8') + '\n' + fs.readFileSync(path.join(DIR, 'decisiones.js'), 'utf8'), ctx);
  return { ctx, filas, avisos, props };
}
const HUESPED = { resId: 'res-1', huesped: 'Huésped', propiedad: 'Z10 - Prueba - 101', codigo: 'HMPRUEBA', checkin: '2026-11-28', checkout: '2026-11-30', texto: '¿Podemos llegar a las 10 am?' };
const SALIDA = { salidaMismoDia: true, nocheAnteriorOcupada: false, llegadaMismoDia: false };
const LIBRE = { salidaMismoDia: false, nocheAnteriorOcupada: false, llegadaMismoDia: false };

{ const c = caja(SALIDA);
  const r = c.ctx.decisionCrear_(HUESPED, 'promesa', 'Confirmar si puede hacer early check-in a las 10:00');
  ok(r && r.sinPregunta && /no es posible/.test(r.regla) && /maletas/.test(r.regla) && c.filas.length === 0, '1 · early check-in con salida el mismo día: sin decisión, la regla dice solo maletas');
  const r2 = c.ctx.decisionCrear_(HUESPED, 'seguimiento', 'Guardar maletas desde las 12:00 y recibirlo al llegar');
  ok(r2 && r2.sinPregunta && c.filas.length === 0, '3 · guardar maletas: sin decisión');
  const r3 = c.ctx.decisionCrear_(HUESPED, 'promesa', 'Confirmar si puede hacer late checkout a las 13:00');
  ok(r3 && r3.sinPregunta && /no se concede/.test(r3.regla) && c.filas.length === 0, '3 · late checkout: sin decisión');
}
{ const c = caja(Object.assign({}, LIBRE, { nocheAnteriorOcupada: true }));
  const r = c.ctx.decisionCrear_(HUESPED, 'seguimiento', 'El huésped quiere entrar antes de las 15:00');
  ok(r && r.sinPregunta && /noche anterior/.test(r.regla), '1 · early check-in con la noche anterior ocupada: sin decisión');
}
{ const c = caja(LIBRE);
  const r = c.ctx.decisionCrear_(HUESPED, 'seguimiento', 'Confirmar early check-in a las 21:00 del día previo');
  ok(r && r.sinPregunta && /21:15/.test(r.regla) && c.filas.length === 0, '2 · early check-in sin salida: lo confirma la revisión de las 21:15, sin decisión');
  const n = c.ctx.decisionCrear_(HUESPED, 'seguimiento', 'Reservar noche adicional para el early check-in');
  ok(n && !n.sinPregunta && c.filas.length === 1, '4 · noche adicional: sí decide el equipo');
}
{ const c = caja(LIBRE);
  const p = c.ctx.decisionCrear_(HUESPED, 'promesa', 'Confirmar el precio del early check-in');
  ok(p && !p.sinPregunta && c.filas.length === 1, '4 · precio: sí decide el equipo');
}
{ const c = caja('error');
  const r = c.ctx.decisionCrear_(HUESPED, 'promesa', 'Confirmar si puede hacer early check-in');
  ok(r && !r.sinPregunta && c.filas.length === 1, '4 · sin datos de ocupación: sí decide el equipo');
}
{ const c = caja(SALIDA);
  const r = c.ctx.decisionCrear_(HUESPED, 'escalado', 'Pide early check-in, está afuera');
  ok(r && !r.sinPregunta && c.filas.length === 1, '5 · escalado: nunca se salta');
}
/* 7-11. Early check-in del día (Decisión 073) */
{ const c = caja(LIBRE, '2026-11-28');
  const r = c.ctx.decisionCrear_(HUESPED, 'seguimiento', 'El huésped quiere entrar antes de las 15:00');
  ok(r && r.sinPregunta && /aprobado/.test(r.regla) && c.filas.length === 0, '7 · llegada hoy y noche anterior libre: aprobado, sin decisión');
}
{ const c = caja(SALIDA, '2026-11-28');
  const r = c.ctx.decisionCrear_(HUESPED, 'seguimiento', 'El huésped quiere entrar antes de las 15:00');
  ok(r && r.sinPregunta && /no es posible/.test(r.regla), '8 · llegada hoy con salida el mismo día: sigue «no es posible»');
}
{ const c = caja(LIBRE, '2026-11-28');
  const r = c.ctx.decisionCrear_(Object.assign({}, HUESPED, { checkin: '2026-11-29' }), 'seguimiento', 'El huésped quiere entrar antes de las 15:00');
  ok(r && r.sinPregunta && /21:15/.test(r.regla) && !/aprobado/.test(r.regla), '9 · llegada mañana y libre: sigue la revisión de las 21:15');
}
{ const c = caja(LIBRE, '2026-11-28'); c.props.EARLY_AUTO = '0';
  ok(c.ctx.earlyReglaResuelve_(HUESPED, 'El huésped quiere entrar antes de las 15:00') === null, '10 · EARLY_AUTO = 0: no se aprueba solo, decide el equipo');
}
{ const c = caja(LIBRE, '2026-11-28');
  c.ctx.earlyAprobarHoy_(HUESPED); const r2 = c.ctx.earlyAprobarHoy_(HUESPED);
  const conf = c.filas.filter(f => f[10] === 'confirmado');
  ok(conf.length === 1 && r2 && r2.ya && c.avisos.length === 1 && /para organizar/.test(c.avisos[0][1]) && /no tienes que decidir nada/.test(c.avisos[0][2]), '11 · earlyAprobarHoy_ dos veces: una sola fila «confirmado» y un solo aviso «para organizar»');
}
/* 6. El aviso de seguimiento (Código.js) usa la regla y no pregunta. */
{ const COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
  const m = COD.match(/function avisarSeguimiento_\(c\) \{[\s\S]*?\n\}/);
  ok(m && /dc && dc\.sinPregunta\) return notificar_\([^;]*no tienes que decidir nada[^;]*dc\.regla/.test(m[0]), '6 · seguimiento resuelto por regla: aviso «para organizar», sin pregunta');
}
process.exit(fallo);
