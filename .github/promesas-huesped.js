/* Prueba de las promesas al huésped (apps-script/promesas.js) con dobles: sin internet ni Google.
   Juan, 6-nov-2026: «La gestión de promesas es fatal. Se acumulan sin sentido.» Del 26-oct al 4-nov, 95 de 147 vencieron
   sin marca porque el equipo contesta directo en Hospitable o WhatsApp. Revisa:
   1. una promesa de código y un mensaje después con el código → cumplida (con su evidencia, sin el número);
   2. el huésped ya entró → cumplida;
   3. WiFi después del checkout → ya no aplica (con el motivo);
   4. una factura después del checkout → sigue abierta; un depósito no (Juan, 9-dic-2026: solo la factura sigue);
   5. la misma promesa dos veces en la conversación → cuenta 1 (al registrarla y en el historial);
   6. reserva activa, plazo vencido y nadie respondió → vencida (la única que se recuerda);
   7. el equipo contestó directo en Hospitable sobre el tema → cumplida; volver a prometer no cuenta;
   8. conversación interna del equipo y consulta para una fecha pasada → ya no aplica;
   9. la limpieza del historial se puede correr otra vez sin cambiar nada;
   10. clase de cada promesa, sin estadía a los 3 días, y la limpieza completa (promesasLimpiar_, Juan 9-dic-2026).
   node .github/promesas-huesped.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const CANDADO_ = fs.readFileSync(path.join(DIR, 'candado.js'), 'utf8') + '\n';   // el candado único (apps-script/candado.js)
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function hoja(cab) {
  const filas = [cab.slice()];
  return {
    filas,
    getLastRow: () => filas.length, getLastColumn: () => Math.max.apply(null, filas.map(r => r.length)),
    appendRow: r => { filas.push(r.slice()); },
    getRange: (r, c, nr, nc) => ({
      getValues: () => { const out = []; for (let i = 0; i < (nr || 1); i++) { const row = filas[r - 1 + i] || []; out.push(Array.from({ length: nc || 1 }, (_, j) => row[c - 1 + j] === undefined ? '' : row[c - 1 + j])); } return out; },
      setValue: v => { filas[r - 1] = filas[r - 1] || []; filas[r - 1][c - 1] = v; },
      setValues: vs => { vs.forEach((row, i) => row.forEach((v, j) => { filas[r - 1 + i] = filas[r - 1 + i] || []; filas[r - 1 + i][c - 1 + j] = v; })); }
    })
  };
}
const H = 3600000, AHORA = Date.parse('2026-11-06T18:00:00Z');   // 12:00 en Guatemala
const iso = ms => new Date(ms).toISOString();
function caja(o) {
  o = o || {};
  const props = {}, inbox = {}, avisos = [];
  let sh = null;
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, isNaN,
    CFG: { TZ: 'America/Guatemala', MODELO_CLASIFICADOR: 'clasificador' },
    Utilities: { formatDate: (d, tz, f) => { const g = new Date(d.getTime() - 6 * H).toISOString(); return f === 'H' ? String(+g.slice(11, 13)) : g.slice(0, 10); } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    hojaCrear_: (n, cab) => (sh = sh || hoja(o.cabVieja || cab)),
    claude_: () => JSON.stringify(o.detectado || { promesa: true, que: 'Confirmar con el equipo si hay televisión en la habitación', canal: 'plataforma', horas: 2 }),
    inboxUpsert_: (id, x) => { inbox[id] = Object.assign(inbox[id] || {}, x); },
    decisionCrear_: () => null,
    hiloConv_: id => ({ code: 200, hilo: (o.hilos || {})[id] || [] }),
    preContexto_: id => (o.reservas || {})[id] || {},
    adminPorTel_: t => (t === '50255550100' ? { nombre: 'Juan' } : null),
    chatPrincipal_: () => 'juan', vozAvisoPoner_: (a, t) => avisos.push(t), escalar_: (t, cuerpo) => avisos.push(t + '\n' + cuerpo)
  };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx); require('./privado-dobles')(ctx);   // la puerta de lo privado: aquí nada es privado (privado.js)
  vm.runInContext(CANDADO_ + fs.readFileSync(path.join(DIR, 'avisotexto.js'), 'utf8'), ctx);   // las notificaciones humanas (#509)
  vm.runInContext(fs.readFileSync(path.join(DIR, 'horaalma.js'), 'utf8'), ctx);   // la hora con su zona para el modelo
  vm.runInContext(fs.readFileSync(path.join(DIR, 'promesas.js'), 'utf8'), ctx);
  vm.runInContext(/\nfunction inboxDia_\([^)]*\) \{[\s\S]*?\n\}/.exec(fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'))[0], ctx);   // las fechas de la bandeja, en la zona de la hoja
  return { ctx, inbox, avisos, props, hoja: () => sh };
}
/* Una promesa guardada (como las que ya hay en la hoja). */
function fila(c, p) {
  const CAB = c.ctx.PROM_CAB_, sh = c.ctx.hojaProm_();
  const r = Object.assign({ id: 'pr' + (sh.filas.length + 100), creada: iso(AHORA - 30 * H), conv_id: 'res-1', huesped: 'Huésped', propiedad: 'Z10 - Prueba - 101', canal: 'plataforma', vence: iso(AHORA - 28 * H), estado: 'abierta', origen: 'texto', texto: 'Lo confirmo con el equipo y te escribimos por aquí mismo.', avisos: 1 }, p);
  sh.appendRow(CAB.map(k => (r[k] === undefined ? '' : r[k])));
  return r.id;
}
const est = (c, id) => c.ctx.promFilas_().filas.find(f => f.id === id);
const repasar = c => c.ctx.promesasRepasar_({ todas: true, ahora: AHORA, max: 100 });
const activa = { checkin: '2026-11-04', checkout: '2026-11-09', status: 'accepted', tipo: 'reserva' };
const salio = { checkin: '2026-11-01', checkout: '2026-11-04', status: 'accepted', tipo: 'reserva' };
const msg = (tipo, horasAntes, texto, auto) => ({ tipo, texto, created: iso(AHORA - horasAntes * H), auto: !!auto });

/* 1. Código prometido y después enviado (por un automático de Hospitable) → cumplida, con la evidencia sin el número. */
{ const c = caja({ reservas: { 'res-1': Object.assign({}, activa, { checkin: '2026-11-06' }) }, hilos: { 'res-1': [msg('host', 29, 'Tu código de la puerta es 482913. ¡Bienvenido!', true)] } });
  const id = fila(c, { que: 'Enviar el código de la cerradura del apartamento si no ha llegado por la plataforma' });
  repasar(c); const f = est(c, id);
  ok(f.estado === 'cumplida', 'código y luego un mensaje con el código → cumplida (quedó ' + f.estado + ')');
  ok(f.tipo === 'acceso' && /acceso/.test(f.motivo), 'guarda el tipo y el motivo (' + f.tipo + ' · ' + f.motivo + ')');
  ok(/automático/.test(f.evidencia) && !/482913/.test(f.evidencia), 'la evidencia dice qué mensaje fue, sin el código');
  ok(c.inbox['res-1'].promesa_estado === 'cumplida', 'la bandeja ya no la muestra como abierta');
}
/* 2. El huésped ya entró. */
{ const c = caja({ reservas: { 'res-1': Object.assign({}, activa, { checkin: '2026-11-06' }) }, hilos: { 'res-1': [msg('guest', 20, 'Listo, ya entramos, todo perfecto')] } });
  const id = fila(c, { que: 'Enviar el código de acceso directamente si no llega por la plataforma' });
  repasar(c);
  ok(est(c, id).estado === 'cumplida' && /entró/.test(est(c, id).motivo), 'el huésped ya entró → cumplida (' + est(c, id).motivo + ')');
}
/* 3. WiFi después del checkout → ya no aplica, con el motivo. */
{ const c = caja({ reservas: { 'res-1': salio } });
  const id = fila(c, { que: 'Confirmar la contraseña del WiFi y escribir al huésped' });
  repasar(c); const f = est(c, id);
  ok(f.estado === 'ya no aplica', 'WiFi después del checkout → ya no aplica (quedó ' + f.estado + ')');
  ok(/estadía terminó el 2026-11-04/.test(f.motivo), 'el motivo dice por qué (' + f.motivo + ')');
}
/* 4. Factura después del checkout → sigue viva. */
{ const c = caja({ reservas: { 'res-1': salio } });
  const id = fila(c, { que: 'Enviar la factura dentro de 5 días hábiles posteriores a la salida', vence: iso(AHORA + 48 * H) });
  const vieja = fila(c, { conv_id: 'res-2', que: 'Confirmar cuando se haya realizado el depósito de la multa', vence: iso(AHORA - 48 * H) });
  c.ctx.preContexto_ = () => salio;
  repasar(c);
  ok(est(c, id).estado === 'abierta', 'factura después del checkout → sigue abierta (quedó ' + est(c, id).estado + ')');
  ok(est(c, vieja).estado === 'ya no aplica', 'un depósito después de la salida ya no aplica: solo la factura sigue (quedó ' + est(c, vieja).estado + ')');
}
/* 5. Repetidas: al registrarla y en el historial. */
{ const c = caja({ reservas: { 'res-1': activa } });
  const a = c.ctx.promesaRegistrar_({ resId: 'res-1', huesped: 'H' }, 'Lo confirmo con el equipo y te escribimos por aquí mismo.', 'texto');
  c.ctx.hojaProm_().filas[1][1] = iso(Date.now() - 2 * H);   // la primera es de hace 2 h (fuera de la ventana de 30 min)
  const b = c.ctx.promesaRegistrar_({ resId: 'res-1', huesped: 'H' }, 'Ya le pregunté al equipo; te confirmamos en cuanto tengamos respuesta.', 'texto');
  ok(a && b && b.repetida && b.id === a.id, 'la misma promesa otra vez → devuelve la que ya estaba');
  ok(c.ctx.promFilas_().filas.length === 1, 'al registrar: 1 fila (hay ' + c.ctx.promFilas_().filas.length + ')');
  const c2 = caja({ reservas: { 'res-1': activa } });
  const x = fila(c2, { que: 'Confirmar con el equipo si se puede agregar una persona más y escribir la respuesta', creada: iso(AHORA - 10 * H), vence: iso(AHORA + 10 * H) });
  const y = fila(c2, { que: 'Confirmar con el equipo si se puede agregar una persona más y comunicar la respuesta', creada: iso(AHORA - 6 * H), vence: iso(AHORA + 10 * H) });
  repasar(c2);
  const vivas = c2.ctx.promFilas_().filas.filter(f => f.estado === 'abierta' || f.estado === 'vencida');
  ok(vivas.length === 1 && vivas[0].id === x, 'historial con dos iguales → queda 1 viva (quedan ' + vivas.length + ')');
  ok(/repetida: es la misma que /.test(est(c2, y).motivo), 'la repetida dice cuál es la original');
}
/* 6. Reserva activa, sin respuesta y con el plazo vencido → vencida, y es lo único que se recuerda. */
{ const c = caja({ reservas: { 'res-1': activa, 'res-2': salio }, hilos: { 'res-1': [msg('guest', 25, '¿Me confirman lo de las toallas?')] } });
  const id = fila(c, { que: 'Confirmar con el equipo sobre las toallas y escribir mañana temprano' });
  fila(c, { conv_id: 'res-2', que: 'Revisar el problema de internet y escribir al huésped' });
  c.ctx.promesasRevisar_ = c.ctx.promesasRevisar_;   // la pasada periódica de procesarCola
  c.props.PROM_LIMPIEZA_V1 = '';
  const realNow = Date.now; Date.now = () => AHORA;
  try { c.ctx.promesasRevisar_(); } finally { Date.now = realNow; }
  ok(est(c, id).estado === 'vencida', 'reserva activa y nadie respondió → vencida (quedó ' + est(c, id).estado + ')');
  /* lo que le llega a Juan es UNA promesa por mensaje (promesauna.js, .github/promesas-dueno.js sección 8): ningún resumen con el número */
  ok(c.avisos.length === 0, 'ya no sale el resumen con el número de vencidas (Decisión 094)');
  ok(!!c.props.PROM_LIMPIEZA_V1, 'la primera pasada limpia el historial y lo anota (PROM_LIMPIEZA_V1)');
}
/* 7. El equipo contestó directo en Hospitable; volver a prometer no cuenta. */
{ const c = caja({ reservas: { 'res-1': activa, 'res-2': activa }, hilos: {
    'res-1': [msg('host', 20, 'Hola, sí: hay televisión en las dos habitaciones.')],
    'res-2': [msg('host', 20, 'Gracias por tu paciencia, el equipo te confirma en cuanto tengamos respuesta sobre la televisión.')] } });
  const a = fila(c, { que: 'Confirmar con el equipo si hay televisión en la habitación y escribir la respuesta' });
  const b = fila(c, { conv_id: 'res-2', que: 'Confirmar con el equipo si hay televisión en la habitación y escribir la respuesta' });
  repasar(c);
  ok(est(c, a).estado === 'cumplida' && /respondió/.test(est(c, a).motivo), 'respuesta del equipo en Hospitable sobre el tema → cumplida');
  ok(est(c, b).estado === 'vencida', 'un mensaje que solo vuelve a prometer no la cumple (quedó ' + est(c, b).estado + ')');
}
/* 7b. «AC» contesta «aire acondicionado»; una respuesta de otro tema no; el acceso «al confirmar la reserva» no es promesa. */
{ const que = 'Confirmar con el equipo si las unidades disponibles tienen aire acondicionado';
  const c = caja({ detectado: { promesa: true, que: 'Enviar detalles de acceso a la propiedad una vez confirmada la reserva', canal: 'plataforma', horas: 2 }, hilos: { 'res-1': [{ tipo: 'host', created: iso(AHORA - 20 * H), texto: 'Fíjate que ninguno tiene AC' }], 'res-2': [{ tipo: 'host', created: iso(AHORA - 20 * H), texto: 'Internet: RED_PRUEBA, contraseña abcd' }] } });
  const a = fila(c, { que }), b = fila(c, { conv_id: 'res-2', que: 'Confirmar con el equipo si hay batas disponibles' });
  const d = fila(c, { conv_id: 'res-3', que: 'Enviar detalles de acceso una vez confirmada la reserva' }), e = fila(c, { conv_id: 'res-4', que: 'Enviar el código de acceso al huésped' });
  repasar(c);
  ok(est(c, a).estado === 'cumplida', '«ninguno tiene AC» contesta la del aire acondicionado');
  ok(est(c, b).estado === 'vencida', 'mandar el WiFi no contesta la de las batas');
  ok(est(c, d).estado === 'ya no aplica', 'el acceso «al confirmar la reserva» no queda debiendo');
  ok(est(c, e).estado === 'vencida', 'el código que sí se debe sigue contando');
  const n = c.ctx.promFilas_().filas.length, t = 'Una vez que confirmes la reserva, te enviamos los detalles de acceso por aquí mismo.', r = c.ctx.promesaAsegurar_({ resId: 'inq:x9' }, t);
  ok(r.ok && r.texto === t && c.ctx.promFilas_().filas.length === n, 'la frase sale igual y no se anota una promesa');
}
/* 8. Conversación interna del equipo y consulta de una fecha pasada → ya no aplica; lo interno ni se registra. */
{ const c = caja({ reservas: { 'inq:q1': { checkin: '2026-11-02', checkout: '2026-11-05', status: 'inquiry', tipo: 'consulta' } } });
  const a = fila(c, { conv_id: 'wa:50255550100', huesped: 'Equipo · Juan', propiedad: 'Llamada del equipo', que: 'Avisar cuando llegue la respuesta' });
  const b = fila(c, { conv_id: 'inq:q1', que: 'Confirmar con el equipo si la piscina es climatizada' });
  repasar(c);
  ok(est(c, a).estado === 'ya no aplica' && /interna/.test(est(c, a).motivo), 'conversación interna del equipo → ya no aplica');
  ok(est(c, b).estado === 'ya no aplica' && /consulta era para el 2026-11-02/.test(est(c, b).motivo), 'consulta para una fecha pasada → ya no aplica');
  const n = c.ctx.promFilas_().filas.length;
  c.ctx.promesaRegistrar_({ resId: 'wa:50255550100', huesped: 'Juan' }, 'Te aviso cuando llegue la respuesta.', 'texto');
  ok(c.ctx.promFilas_().filas.length === n, 'lo que Alma le promete a alguien del equipo no se registra como promesa al huésped');
}
/* 9. Limpieza del historial: hoja vieja (14 columnas), se puede correr otra vez. */
{ const vieja = ['id', 'creada', 'conv_id', 'huesped', 'propiedad', 'canal', 'que', 'vence', 'estado', 'origen', 'texto', 'avisos', 'cerrada_por', 'cerrada_ts'];
  const c = caja({ cabVieja: vieja, reservas: { 'res-1': salio, 'res-2': activa } });
  fila(c, { que: 'Revisar el problema de internet y escribir al huésped', estado: 'vencida' });
  fila(c, { conv_id: 'res-2', que: 'Revisar la lavadora y confirmar al huésped', estado: 'vencida' });
  ok(c.hoja().filas[0].length === c.ctx.PROM_CAB_.length, 'la hoja vieja recibe las columnas nuevas (tipo, motivo, evidencia, revisada)');
  const realNow = Date.now; Date.now = () => AHORA;
  let r1, r2; try { r1 = c.ctx.promesasLimpiarHistorial(); r2 = c.ctx.promesasLimpiarHistorial(); } finally { Date.now = realNow; }
  ok(r1.antes.vencida === 2 && r1.despues.vencida === 1, 'limpieza: 2 vencidas antes, 1 después (' + JSON.stringify(r1.despues) + ')');
  ok(JSON.stringify(r2.antes) === JSON.stringify(r2.despues), 'correrla otra vez no cambia nada');
}
{ /* Cada promesa dice su tipo al repasarla (Juan, 2-dic-2026): una sola función, promTipoNombre_. */
  const c = caja(), N = c.ctx.promTipoNombre_;
  ok(N({ que: 'Enviar la factura de noviembre' }) === 'Factura' && N({ que: 'Validar si las llaves fueron encontradas' }) === 'Objeto olvidado' && N({ que: 'el código de la puerta' }) === 'Acceso', 'tipo: se dice en palabras (Factura, Objeto olvidado, Acceso)');
  ok(N({ tipo: 'wifi', que: 'otra cosa' }) === 'WiFi' && N('dinero') === 'Dinero' && N({ que: 'si hay televisión' }) === 'Confirmación' && N('raro') === 'Confirmación', 'tipo: usa el guardado, acepta el tipo suelto y lo demás es Confirmación');
}
/* Solo la factura sigue después de la salida y la limpieza completa: Decisión 024 (docs/decisiones/024-promesas-solo-factura-despues.md) */
{ /* 10. Clases (Juan, 9-dic-2026): Factura · Estadía · Información · Dinero, y «Clase · tipo». */
  const c = caja(), C = c.ctx.promClaseNombre_, E = c.ctx.promEtiqueta_, T = c.ctx.promTipo_;
  ok(T('Enviar al técnico para que revise el aire acondicionado') === 'reparacion' && T('El técnico revisa el internet') === 'reparacion' && T('Confirmar si la ducha no calienta') === 'reparacion', 'reparación: técnico, aire, ducha que no calienta');
  ok(T('Enviar el código de la cerradura') === 'acceso' && T('Enviar la factura de noviembre') === 'factura' && T('Llevar toallas extra') === 'insumo', 'los demás tipos no cambian');
  ok(C({ que: 'Enviar la factura' }) === 'Factura' && C({ que: 'Llevar toallas extra' }) === 'Estadía' && C({ que: 'Mandar la clave del WiFi' }) === 'Información' && C('dinero') === 'Dinero' && C('raro') === 'Información', 'clase: Factura, Estadía, Información, Dinero (y lo demás es Información)');
  ok(E({ que: 'Enviar la factura' }) === 'Factura' && E({ que: 'Mandar la clave del WiFi' }) === 'Información · WiFi' && E({ que: 'Revisar la fuga del baño' }) === 'Estadía · Reparación', 'etiqueta: «Clase · tipo», una vez si se llaman igual');
}
{ /* 10b. Sin estadía (WhatsApp): lo que no es factura deja de aplicar a los 3 días; la factura sigue. */
  const c = caja({ reservas: {} });
  const a = fila(c, { conv_id: 'wa:50255551234', que: 'Confirmar con el equipo si hay cuna', creada: iso(AHORA - 4 * 24 * H), vence: iso(AHORA - 3 * 24 * H) });
  const b = fila(c, { conv_id: 'wa:50255551234', que: 'Enviar la factura de la estadía', creada: iso(AHORA - 10 * 24 * H), vence: iso(AHORA - 9 * 24 * H) });
  const n = fila(c, { conv_id: 'wa:50255551234', que: 'Confirmar con el equipo si hay plancha', creada: iso(AHORA - 30 * H), vence: iso(AHORA + 2 * H) });
  repasar(c);
  ok(est(c, a).estado === 'ya no aplica' && /3 días/.test(est(c, a).motivo), 'WhatsApp sin estadía, 4 días → ya no aplica (' + est(c, a).estado + ' · ' + est(c, a).motivo + ')');
  ok(est(c, b).estado !== 'ya no aplica', 'la factura sin estadía sigue (quedó ' + est(c, b).estado + ')');
  ok(est(c, n).estado === 'abierta', 'la de hace 30 h sigue abierta (quedó ' + est(c, n).estado + ')');
}
{ /* 10d. Sin fechas de Hospitable, las de la bandeja; consulta que no se volvió reserva en 3 días → ya no aplica. */
  const c = caja({ reservas: { 'inq:q9': { checkin: '2026-12-28', checkout: '2027-01-01', status: '', tipo: 'consulta' } } });
  c.ctx.INBOX_CAB_ = ['conv_id', 'codigo', 'huesped', 'foto', 'propiedad', 'tipo', 'checkin', 'checkout'];
  c.ctx.ssAlma_ = () => ({ getSheetByName: () => ({ getLastRow: () => 2, getRange: () => ({ getValues: () => [['res-9', 'X', 'H', '', 'P', 'reserva', new Date('2026-11-01T12:00:00Z'), '2026-11-04']] }) }) });
  const sinF = fila(c, { conv_id: 'res-9', que: 'Confirmar si hay plancha' });
  const q = fila(c, { conv_id: 'inq:q9', que: 'Confirmar si hay parqueo', creada: iso(AHORA - 5 * 24 * H) });
  const qn = fila(c, { conv_id: 'inq:q9', que: 'Confirmar si aceptan mascotas', creada: iso(AHORA - 20 * H), vence: iso(AHORA + 5 * H) });
  const r = c.ctx.promesasLimpiar_({ ahora: AHORA });
  ok(est(c, sinF).estado === 'ya no aplica' && /2026-11-04/.test(est(c, sinF).motivo), 'sin fechas de Hospitable usa las de la bandeja (' + est(c, sinF).motivo + ')');
  ok(est(c, q).estado === 'ya no aplica' && /consulta no se volvió reserva/.test(est(c, q).motivo) && est(c, qn).estado === 'abierta', 'consulta de hace 5 días → ya no aplica; la de ayer sigue');
}
{ /* 10c. Limpieza completa: simular solo cuenta; de verdad deja la factura y la de la estadía en curso. */
  const c = caja({ reservas: { 'res-1': salio, 'res-2': activa, 'res-3': salio } });
  const fac = fila(c, { conv_id: 'res-1', que: 'Enviar la factura dentro de 5 días hábiles', vence: iso(AHORA + 48 * H) });
  const wifi = fila(c, { conv_id: 'res-1', que: 'Confirmar la contraseña del WiFi' });
  const rep = fila(c, { conv_id: 'res-2', que: 'Enviar al técnico a revisar el calentador', vence: iso(AHORA + 5 * H) });
  const olv = fila(c, { conv_id: 'res-3', que: 'Validar si las llaves fueron encontradas', estado: 'vencida' });
  const s = c.ctx.promesasLimpiar_({ simular: true, ahora: AHORA });
  ok(s.antes.total === 4 && s.despues.total === 2 && est(c, wifi).estado === 'abierta', 'simular: cuenta 4 → 2 y no cambia nada (' + JSON.stringify(s.despues) + ')');
  ok(s.antes.Factura === 1 && s.antes['Estadía'] === 2 && s.antes['Información'] === 1, 'cuenta por clase (' + JSON.stringify(s.antes) + ')');
  ok(!JSON.stringify(s).match(/WiFi|llaves|calentador|Huésped/), 'el resumen no trae textos ni nombres');
  ok(s.sigue_por['Factura · factura · menos de 2 días'] === 1 && s.sigue_por['Estadía · estadía en curso · menos de 2 días'] === 1, 'dice por qué sigue cada una (' + JSON.stringify(s.sigue_por) + ')');
  const r = c.ctx.promesasLimpiar_({ ahora: AHORA });
  ok(est(c, fac).estado === 'abierta' && est(c, rep).estado === 'abierta', 'quedan la factura y la reparación de la estadía en curso');
  ok(est(c, wifi).estado === 'ya no aplica' && est(c, olv).estado === 'ya no aplica' && /estadía terminó/.test(est(c, olv).motivo), 'el WiFi y el objeto olvidado de estadías terminadas → ya no aplica');
  ok(est(c, wifi).cerrada_por === 'Alma (limpieza)' && r.despues.total === 2, 'quien la cerró: Alma (limpieza)');
  const r2 = c.ctx.promesasLimpiar_({ ahora: AHORA });
  ok(r2.antes.total === 2 && !Object.keys(r2.cerradas).length, 'correrla otra vez no cambia nada');
}
process.exit(fallo);
