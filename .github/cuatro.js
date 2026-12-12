/* Prueba del motor de Los 4 Fantásticos (apps-script/cuatro.js; Juan, 12-dic-2026; specs/2026-12-12-cuatro-fantasticos, T1).
   Con dobles, sin red y sin gastar:
   1. Topes de fábrica (30 US$ al día, 3 US$ por tarea, 1 h) y los de las propiedades solo si están en su rango.
   2. La bandera: encender, «una hora más», vence sola (sin disparador) y apagar todo de golpe deja lo pendiente como
      informe, cancela lo que esperaba en el navegador y ningún agente da otro paso.
   3. Máximo 4: 4 fijos, uno por rol y con su color; un encargo para un rol ocupado espera en la cola.
   4. Foco: cada paso dice cómo sirve al objetivo; lo que no sirve se niega; 3 seguidos → trabado. Pagar y mandar un
      mensaje nunca son un paso.
   5. Topes: al llegar al de la tarea o al del día, el agente entrega y se cierra.
   6. Modo descanso: duerme con nota, despierta con la nota (no con el historial) y cuenta el ahorro.
   7. Aprobar pago: qué, sitio y monto; nunca datos de tarjeta.
   8. Hora loca: con ella, el mensaje va por la guardia de envíos y queda en el informe; sin ella, propuesta; vence sola.
   9. La píldora: estado, progreso, paso y color de cada uno; la app solo para el principal; el robot en seco.
   10. El motor no lanza nada: ni red ni IA en cuatro.js.
   11. Ajustes (T2: rangos, tope por pedido ≤ del día, solo el principal) y lo que T4 le pide al motor: tope propio del
       pedido, cuatroAlcanza_ antes de llamar, cuatroGastar_ y cuatroCerrarPedido_.
   node .github/cuatro.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const SRC = leer('cuatro.js');
const H = 3600000, MIN = 60000, T0 = 1765560000000;

function caja(props) {
  props = props || {};
  const hojas = {};
  const ctx = { console, JSON, String, Number, Object, Array, RegExp, Date, Math, isFinite, Error,
    CFG: { TZ: 'America/Guatemala', MODELO_REDACTOR: 'modelo-mediano', MODELO_CLASIFICADOR: 'modelo-chico' },
    precioIA_: m => m === 'modelo-mediano' ? [3, 15] : [1, 5],
    Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    conCandado_: fn => fn(),
    hojaCrear_: (n, cab) => { const f = hojas[n] = hojas[n] || [cab]; return { getLastRow: () => f.length, getRange: (r, c, nr) => ({ setValues: v => { v.forEach((x, i) => { f[r - 1 + i] = x; }); }, getValues: () => f.slice(r - 1, r - 1 + nr) }) }; },
    adminPorEmail_: e => e === 'principal@ejemplo.test' ? { email: e, nombre: 'Principal', principal: true } : { email: e, nombre: 'Otro', principal: false },
    esAdminPrincipal_: a => !!(a && a.principal), vozWebAdmin_: () => null,
    navdepHerramienta_: (adm, inp) => { ctx._cancelados.push(inp.id); return { ok: true }; }, _cancelados: [] };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx, { filename: 'cuatro.js' });
  ctx._props = props; ctx._hojas = hojas;
  return ctx;
}
const top = c => c.cuatroTopesDe_(() => null);

/* ── 1. Topes ── */
{
  const c = caja();
  const t = top(c);
  ok(t.tope_dia_usd === 30 && t.tope_tarea_usd === 3 && t.horas === 1, 'de fábrica: 30 US$ al día, 3 US$ por tarea y 1 h');
  const p = { CUATRO_TOPE_DIA: '45', CUATRO_TOPE_TAREA: '4,5', CUATRO_HORAS: '2' };
  const t2 = c.cuatroTopesDe_(k => p[k]);
  ok(t2.tope_dia_usd === 45 && t2.tope_tarea_usd === 4.5 && t2.horas === 2, 'los de las propiedades (CUATRO_TOPE_DIA, CUATRO_TOPE_TAREA, CUATRO_HORAS) mandan, con coma o punto');
  const mal = { CUATRO_TOPE_DIA: '9999', CUATRO_TOPE_TAREA: 'mucho', CUATRO_HORAS: '0' };
  const t3 = c.cuatroTopesDe_(k => mal[k]);
  ok(t3.tope_dia_usd === 30 && t3.tope_tarea_usd === 3 && t3.horas === 1, 'fuera de rango o sin número: vuelven los de fábrica');
}

/* ── 2. La bandera ── */
{
  const c = caja(), t = top(c), e = c.cuatroNuevo_();
  c.cuatroAlDia_(e, T0, '2026-12-12');
  ok(!c.cuatroPedir_(e, T0, 'Buscar hoteles en Antigua para el sábado', 'x').ok, 'apagados no aceptan pedidos');
  const r = c.cuatroEncender_(e, T0, t, 'Principal');
  ok(r.ok && e.encendido.hasta === T0 + H, 'encender: 1 h de fábrica');
  c.cuatroUnaHoraMas_(e, T0 + 10 * MIN, t, 'Principal');
  ok(e.encendido.hasta === T0 + 2 * H, '«una hora más» suma 1 h a lo que queda');
  c.cuatroPedir_(e, T0, 'Buscar hoteles en Antigua para el sábado', 'x');
  const inf = c.cuatroAlDia_(e, T0 + 2 * H + 1, '2026-12-12');
  ok(!c.cuatroEncendido_(e, T0 + 2 * H + 1) && e.encendido === null, 'vence sola al leerla (sin disparador)');
  ok(inf.some(i => i.tipo === 'apagado' && i.rol === 'coordinador' && /tiempo/.test(i.motivo)), 'al vencer, lo pendiente queda como informe');
  const p = c.cuatroPaso_(e, T0 + 2 * H + 2, t, 'coordinador', { paso: 'Buscar hoteles', porque: 'Sirve a buscar hoteles en Antigua', progreso: 10 });
  ok(!p.seguir && /Apagados/.test(p.motivo), 'apagados: el agente revisa la bandera antes del paso y no sigue');
  const e2 = c.cuatroNuevo_(); c.cuatroEncender_(e2, T0, t, 'P');
  c.cuatroUnaHoraMas_(e2, T0, t, 'P'); for (let i = 0; i < 20; i++) c.cuatroUnaHoraMas_(e2, T0, t, 'P');
  ok(e2.encendido.hasta <= T0 + 12 * H, '«una hora más» nunca pasa de 12 h');
  /* apagar de golpe */
  const e3 = c.cuatroNuevo_(); c.cuatroEncender_(e3, T0, t, 'P');
  c.cuatroPedir_(e3, T0, 'Buscar hoteles en Antigua para el sábado', 'x');
  c.cuatroPedir_(e3, T0, 'Revisar la ficha del apartamento de Torre A', 'x');
  c.cuatroAsignar_(e3, T0, 'navegador', 'Ver disponibilidad de hoteles en Antigua en Booking');
  c.cuatroEsperar_(e3, T0 + MIN, 'navegador', { que: 'pagina', ref: 'T121226-101500-ab', nota: 'Pedí la disponibilidad al Safari; al volver comparo precios.' });
  const ap = c.cuatroApagar_(e3, T0 + 2 * MIN, 'Principal', 'Lo apagó Principal.');
  ok(ap.informes.length === 3, 'apagar: un informe por agente activo y por encargo en la cola (' + ap.informes.length + ')');
  ok(ap.informes.some(i => i.rol === 'navegador' && /Safari/.test(i.pendiente)), 'el informe guarda lo pendiente (la nota de descanso)');
  ok(ap.cancelar.length === 1 && ap.cancelar[0].ref === 'T121226-101500-ab', 'apagar devuelve la tarea del navegador para cancelarla');
  ok(e3.cola.length === 0 && Object.values(e3.agentes).every(a => a.estado === 'terminado' || a.estado === 'libre'), 'después de apagar nadie queda trabajando ni en la cola');
}

/* ── 3. Máximo 4 ── */
{
  const c = caja(), t = top(c);
  ok(c.CUATRO_ROLES_.length === 4, 'son 4 fijos');
  ok(JSON.stringify(c.CUATRO_ROLES_.map(r => r.rol + ':' + r.color)) === JSON.stringify(['coordinador:naranja', 'buscador:verde', 'navegador:azul', 'revisor:blanco']), 'uno por rol, con su color (naranja, verde, azul, blanco)');
  const e = c.cuatroNuevo_(); c.cuatroEncender_(e, T0, t, 'P');
  const a = c.cuatroPedir_(e, T0, 'Buscar hoteles en Antigua para el sábado', 'x');
  const b = c.cuatroPedir_(e, T0, 'Revisar la ficha del apartamento de Torre A', 'x');
  ok(a.ok && !a.en_cola && b.ok && b.en_cola && b.posicion === 1, 'el segundo pedido espera en la cola si el Coordinador está ocupado');
  ['buscador', 'navegador', 'revisor'].forEach(r => c.cuatroAsignar_(e, T0, r, 'Buscar hoteles en Antigua: parte ' + r));
  const extra = c.cuatroAsignar_(e, T0, 'buscador', 'Buscar más hoteles en Antigua');
  const trabajando = Object.values(e.agentes).filter(x => x.estado === 'trabajando').length;
  ok(trabajando === 4 && extra.en_cola, 'nunca más de 4 trabajando: el quinto encargo espera (' + trabajando + ')');
  ok(!c.cuatroAsignar_(e, T0, 'buscador', 'Leer noticias de fútbol del domingo').ok, 'la parte que no sirve al pedido no se asigna (foco)');
  ok(!c.cuatroTerminar_(e, T0, 'coordinador', {}).ok, 'el Coordinador no cierra mientras los otros trabajan en su pedido');
  const fin = c.cuatroTerminar_(e, T0 + MIN, 'buscador', { hecho: 'Tabla con 3 hoteles' });
  ok(fin.ok && e.agentes.buscador.estado === 'trabajando' && /más hoteles/.test(e.agentes.buscador.objetivo), 'al terminar, empieza el siguiente encargo de su rol en la cola');
  for (let i = 0; i < 10; i++) c.cuatroPedir_(e, T0, 'Buscar hoteles en Antigua número ' + i, 'x');
  ok(e.cola.length <= c.CUATRO_COLA_MAX_, 'la cola tiene tope (' + c.CUATRO_COLA_MAX_ + ')');
}

/* ── 4. Foco ── */
{
  const c = caja(), t = top(c);
  const obj = ['Buscar 3 hoteles en Antigua para el sábado'];
  ok(c.cuatroFoco_(obj, 'Buscar hoteles en Antigua', 'Junta precios para el sábado').ok, 'un paso que nombra el objetivo pasa');
  ok(!c.cuatroFoco_(obj, 'Buscar hoteles', '').ok, 'sin porqué, no pasa');
  ok(!c.cuatroFoco_(obj, 'Leer noticias de fútbol', 'Me pareció interesante').ok, 'lo que no sirve al objetivo se niega');
  ok(/pago/.test(c.cuatroFoco_(obj, 'Pagar el hotel de Antigua', 'Asegurar el hotel del sábado').motivo || ''), 'pagar nunca es un paso (Aprobar pago)');
  ok(/mensaje/.test(c.cuatroFoco_(obj, 'Enviar mensaje al hotel de Antigua', 'Preguntar por el sábado').motivo || ''), 'mandar un mensaje nunca es un paso (va por la acción mensaje)');
  ok(/Te toca a ti/.test(c.cuatroFoco_(obj, 'Escribir la contraseña de Booking', 'Para ver hoteles de Antigua').motivo || ''), 'contraseñas: «Te toca a ti»');
  const e = c.cuatroNuevo_(); c.cuatroEncender_(e, T0, t, 'P'); c.cuatroPedir_(e, T0, obj[0], 'x');
  const n1 = c.cuatroPaso_(e, T0 + MIN, t, 'coordinador', { paso: 'Leer noticias', porque: 'Me pareció interesante' });
  ok(!n1.ok && n1.negado && n1.seguir, 'un paso negado: sigue trabajando, sin cambiar su paso');
  c.cuatroPaso_(e, T0 + MIN, t, 'coordinador', { paso: 'Ver fotos de gatos', porque: 'Me pareció bonito' });
  const n3 = c.cuatroPaso_(e, T0 + MIN, t, 'coordinador', { paso: 'Leer el clima de Tokio', porque: 'Curiosidad nada más' });
  ok(n3.trabado && e.agentes.coordinador.estado === 'trabado' && n3.informes[0].tipo === 'trabado', '3 negados seguidos: trabado, lo dice (informe) y espera en descanso');
  const e2 = c.cuatroNuevo_(); c.cuatroEncender_(e2, T0, t, 'P'); c.cuatroPedir_(e2, T0, obj[0], 'x');
  const okp = c.cuatroPaso_(e2, T0 + MIN, t, 'coordinador', { paso: 'Buscar hoteles en Antigua', porque: 'Junta opciones para el sábado', progreso: 40, gasto_usd: 0.1 });
  ok(okp.ok && e2.agentes.coordinador.progreso === 40 && e2.agentes.coordinador.paso === 'Buscar hoteles en Antigua', 'un paso bueno: progreso y paso actual para la barra');
  c.cuatroPaso_(e2, T0 + 2 * MIN, t, 'coordinador', { paso: 'Comparar hoteles de Antigua', porque: 'Ordenar por precio para el sábado', progreso: 20 });
  ok(e2.agentes.coordinador.progreso === 40, 'la barra nunca va para atrás');
  const inf = c.cuatroAlDia_(e2, T0 + 2 * MIN + 10 * MIN, '2026-12-12');
  ok(e2.agentes.coordinador.estado === 'trabado' && inf.some(i => i.tipo === 'trabado'), '10 min sin un paso nuevo: trabado');
}

/* ── 5. Topes de gasto ── */
{
  const c = caja(), t = top(c);
  const e = c.cuatroNuevo_(); c.cuatroEncender_(e, T0, t, 'P'); c.cuatroPedir_(e, T0, 'Buscar hoteles en Antigua para el sábado', 'x');
  c.cuatroAsignar_(e, T0, 'buscador', 'Buscar hoteles en Antigua con precio');
  c.cuatroPaso_(e, T0, t, 'buscador', { paso: 'Buscar hoteles en Antigua', porque: 'Junta precios de hoteles', gasto_usd: 2 });
  const r = c.cuatroPaso_(e, T0, t, 'coordinador', { paso: 'Revisar hoteles en Antigua', porque: 'Ver lo que encontró el buscador', gasto_usd: 1.2 });
  ok(!r.seguir && r.tope === 'tarea' && e.agentes.coordinador.estado === 'terminado', 'el tope de la tarea suma lo de los 4 en el pedido: al pasarlo, entrega y se cierra');
  ok(r.informes[0].tipo === 'tope' && /US\$3/.test(r.informes[0].motivo), 'el informe dice que llegó al tope');
  const e2 = c.cuatroNuevo_(); c.cuatroEncender_(e2, T0, t, 'P'); e2.gasto_dia = 29.9; e2.dia = '2026-12-12';
  c.cuatroPedir_(e2, T0, 'Buscar hoteles en Antigua para el sábado', 'x');
  const r2 = c.cuatroPaso_(e2, T0, t, 'coordinador', { paso: 'Buscar hoteles en Antigua', porque: 'Junta precios de hoteles', gasto_usd: 0.2 });
  ok(!r2.seguir && r2.tope === 'dia', 'el tope del día también cierra');
  c.cuatroAlDia_(e2, T0 + 24 * H, '2026-12-13');
  ok(e2.gasto_dia === 0, 'el día nuevo empieza en 0');
  const e3 = c.cuatroNuevo_(); c.cuatroEncender_(e3, T0, t, 'P'); c.cuatroPedir_(e3, T0, 'Buscar hoteles en Antigua para el sábado', 'x');
  c.cuatroPaso_(e3, T0, t, 'coordinador', { paso: 'Buscar hoteles en Antigua', porque: 'Junta precios de hoteles', gasto_usd: 9999 });
  ok(e3.gasto_dia <= c.CUATRO_PASO_USD_MAX_, 'un gasto absurdo en un paso se recorta');
}

/* ── 6. Modo descanso ── */
{
  const c = caja(), t = top(c);
  const e = c.cuatroNuevo_(); c.cuatroEncender_(e, T0, t, 'P'); c.cuatroPedir_(e, T0, 'Buscar hoteles en Antigua para el sábado', 'x');
  c.cuatroAsignar_(e, T0, 'navegador', 'Ver hoteles de Antigua en Booking');
  ok(!c.cuatroEsperar_(e, T0, 'navegador', { que: 'pagina', ref: 'x' }).ok, 'sin nota no duerme');
  ok(!c.cuatroEsperar_(e, T0, 'navegador', { que: 'siesta', nota: 'Una nota suficientemente larga' }).ok, 'solo espera lo que está en la lista (página, aprobación, pago, persona, agente)');
  const d = c.cuatroEsperar_(e, T0, 'navegador', { que: 'pagina', ref: 'T1', nota: 'Pedí 3 hoteles al Safari; al volver comparo precios.', contexto_tokens: 80000 });
  ok(d.ok && e.agentes.navegador.estado === 'durmiendo', 'duerme con su nota');
  ok(!c.cuatroDespertar_(e, T0 + MIN, { que: 'pagina', ref: 'otra' }, 1).ok, 'no despierta con lo que no esperaba');
  const w = c.cuatroDespertar_(e, T0 + 5 * MIN, { que: 'pagina', ref: 'T1', dato: { hecha: true } }, () => 1);
  ok(w.ok && w.encargo.nota.indexOf('Safari') >= 0 && w.encargo.objetivo_del_pedido && !('historial' in w.encargo), 'despierta con la nota, su objetivo y lo que llegó; no con el historial');
  ok(w.ahorro_usd > 0.09 && e.ahorro_dia === w.ahorro_usd && e.agentes.navegador.ahorro === w.ahorro_usd, 'cuenta el ahorro (no recargar ~80 mil tokens) en el agente y en el día: ' + w.ahorro_usd);
  ok(Math.abs(c.cuatroAhorro_(100000, '', 1) - 0.125) < 1e-9, 'el ahorro estimado: tokens × precio de entrada × 1,25 (escribir en la caché)');
  c.cuatroEsperar_(e, T0 + 6 * MIN, 'navegador', { que: 'aprobacion', ref: 'p1', nota: 'Espero el sí de Juan a la propuesta del hotel.' });
  c.cuatroApagar_(e, T0 + 7 * MIN, 'P', 'apagado');
  ok(!c.cuatroDespertar_(e, T0 + 8 * MIN, { que: 'aprobacion', ref: 'p1' }, 1).ok, 'apagados: lo que llega no despierta a nadie');
}

/* ── 7. Aprobar pago ── */
{
  const c = caja(), t = top(c);
  const e = c.cuatroNuevo_(); c.cuatroEncender_(e, T0, t, 'P'); c.cuatroPedir_(e, T0, 'Reservar una noche de hotel en Antigua', 'x');
  c.cuatroAsignar_(e, T0, 'navegador', 'Llegar al pago de la noche de hotel en Antigua');
  ok(!c.cuatroEsperar_(e, T0, 'navegador', { que: 'pago', nota: 'Llegué al pago del hotel de Antigua.', pago: { que: 'Hotel', sitio: 'nada', monto: 0 } }).ok, 'Aprobar pago pide qué, sitio y monto');
  ok(/tarjeta/.test(c.cuatroEsperar_(e, T0, 'navegador', { que: 'pago', nota: 'La tarjeta 4111 1111 1111 1111 está guardada', pago: { que: 'Hotel', sitio: 'booking.com', monto: 120 } }).error || ''), 'un número de tarjeta en la nota se niega');
  ok(/tarjeta/.test(c.cuatroEsperar_(e, T0, 'navegador', { que: 'pago', nota: 'Llegué al pago del hotel de Antigua.', pago: { que: 'Hotel', sitio: 'booking.com', monto: 120, cvv: '123', numero: '4111111111111111' } }).error || ''), 'datos de tarjeta en el pago se niegan');
  const r = c.cuatroEsperar_(e, T0, 'navegador', { que: 'pago', ref: 'pago-1', nota: 'Llegué al pago del hotel de Antigua; si paga, lo anoto.', pago: { que: 'Una noche en Antigua', sitio: 'https://www.booking.com/hotel/x', monto: '120,50', moneda: 'USD' } });
  ok(r.ok && r.aviso && r.aviso.tipo === 'aprobar_pago' && r.aviso.sitio === 'www.booking.com' && r.aviso.monto === 120.5, 'llega al pago y se detiene: aviso «Aprobar pago» con qué, sitio y monto');
  ok(!c.cuatroDespertar_(e, T0 + MIN, { que: 'pago', ref: 'pago-1' }, 1).ok, 'el pago despierta solo sabiendo si Juan pagó');
  ok(c.cuatroDespertar_(e, T0 + MIN, { que: 'pago', ref: 'pago-1', dato: { pagado: true } }, 1).ok, 'con dato.pagado, despierta');
  ok(!/applePay|PKPayment|tarjeta_numero|card_number/i.test(SRC.replace(/\/\*[\s\S]*?\*\//g, '')), 'el motor no tiene campos de tarjeta');
}

/* ── 8. Hora loca ── */
{
  const props = {};
  const c = caja(props), t = top(c);
  const e = c.cuatroNuevo_(); c.cuatroEncender_(e, T0, t, 'P'); c.cuatroPedir_(e, T0, 'Avisar a los huéspedes de Torre A del corte de agua', 'x');
  const m = { a: 'Huésped de Torre A', texto: 'Mañana hay corte de agua de 9 a 11.', porque: 'El edificio avisó del corte' };
  const sin = c.cuatroMensaje_(e, T0, 'coordinador', { encendida: false }, m);
  ok(sin.ok && sin.via === 'propuesta' && !sin.informe, 'sin Hora loca: propuesta para el sí de Juan al texto exacto');
  const con = c.cuatroMensaje_(e, T0, 'coordinador', { encendida: true }, m);
  ok(con.ok && con.via === 'guardia' && con.informe.tipo === 'mensaje' && con.informe.a && con.informe.texto && con.informe.porque, 'con Hora loca: va por la guardia de envíos y queda en el informe con a quién, qué y por qué');
  ok(!c.cuatroMensaje_(e, T0, 'coordinador', { encendida: true }, { a: 'Huésped', texto: 'Tu código de acceso es 4455', porque: 'Pidió el código' }).ok, 'con Hora loca tampoco salen códigos, contraseñas ni tarjetas');
  ok(!c.cuatroMensaje_(e, T0, 'coordinador', { encendida: true }, { a: 'Huésped', texto: 'Hola' }).ok, 'sin porqué no hay mensaje');
  c.cuatroHoraLocaPoner_(T0, t, true, 'Principal');
  ok(c.cuatroHoraLoca_(T0 + 30 * MIN).encendida, 'Hora loca dura el tiempo configurado (1 h de fábrica)');
  ok(!c.cuatroHoraLoca_(T0 + H + 1).encendida && !props.HORA_LOCA, 'Hora loca vence sola: vencida, se borra al leerla');
  ok(/cuatroHoraLoca_\(ahora\)/.test(SRC) && /HORA_LOCA/.test(SRC), 'la bandera Hora loca se lee del Hub (propiedad HORA_LOCA)');
  ok(/Decisión 038 \(docs\/decisiones\/038-hora-loca-los-cuatro\.md\)/.test(SRC), 'cuatroMensaje_ apunta a la Decisión 038');
}

/* ── 9. La píldora, la app y el robot ── */
{
  const props = {};
  const c = caja(props), t = top(c);
  const e = c.cuatroNuevo_(); c.cuatroEncender_(e, T0, t, 'P'); c.cuatroPedir_(e, T0, 'Buscar hoteles en Antigua para el sábado', 'x');
  c.cuatroPaso_(e, T0 + MIN, t, 'coordinador', { paso: 'Repartir la búsqueda de hoteles', porque: 'Partir el pedido de hoteles en Antigua', progreso: 15 });
  const p = c.cuatroPildora_(e, T0 + MIN, t, { encendida: false });
  ok(p.encendido && p.vence_en_min === 59 && p.agentes.length === 4, 'la píldora: encendida, cuánto falta y los 4');
  ok(p.agentes.every(a => a.rol && a.color && a.estado && typeof a.progreso === 'number' && 'paso' in a), 'de cada uno: rol, color, estado, progreso y paso');
  ok(p.agentes[0].estado === 'trabajando' && p.agentes[0].progreso === 15 && p.agentes[1].estado === 'libre', 'el Coordinador trabajando al 15 %, los otros libres');
  const panel = c.cuatroPanel_(e, T0 + MIN, t, { encendida: false });
  ok(panel.agentes[0].objetivo && panel.pedidos.length === 1 && 'aprobar_pago' in panel.agentes[0], 'el panel: objetivo, pedidos y Aprobar pago');
  ok(c.cuatroApi_({ email: 'otro@ejemplo.test' }, {}).ok === false, 'la app: solo el administrador principal');
  const on = c.cuatroApi_({ email: 'principal@ejemplo.test' }, { encender: true });
  ok(on.encendido && on.hecho && on.hecho.ok, 'la app enciende y devuelve la píldora');
  const hl = c.cuatroApi_({ email: 'principal@ejemplo.test' }, { hora_loca: 'encender' });
  ok(hl.hora_loca.encendida, 'la app enciende Hora loca (solo el principal)');
  const off = c.cuatroApi_({ email: 'principal@ejemplo.test' }, { apagar: true, detalle: true });
  ok(!off.encendido && Array.isArray(off.informes), 'la app apaga a los 4 y el panel trae los informes');
  /* el robot: solo el simulacro */
  const antes = props.CUATRO_ESTADO;
  const s1 = c.cuatroRobot_({ action: 'cuatro_seco', paso: 'encender' });
  c.cuatroRobot_({ action: 'cuatro_seco', paso: 'pedir', objetivo: 'Buscar hoteles en Antigua para el sábado' });
  const s3 = c.cuatroRobot_({ action: 'cuatro_seco', avanzar_min: 61 });
  ok(s1.pildora.encendido && !s3.pildora.encendido && s3.informes.some(i => i.tipo === 'apagado'), 'el robot en seco: enciende, pide y al adelantar el reloj se apaga solo');
  ok(props.CUATRO_ESTADO === antes && props.CUATRO_SECO, 'el robot nunca toca el estado real (solo CUATRO_SECO)');
  const sim = c.cuatroRobot_({ action: 'cuatro_simulacro' });
  ok(sim.ok && sim.linea.length >= 14 && sim.ahorro_usd > 0 && sim.informes.some(x => /^tope/.test(x)) && sim.informes.some(x => /^mensaje/.test(x)), 'el simulacro completo corre en memoria (' + sim.linea.length + ' pasos, ahorro ' + sim.ahorro_usd + ')');
  /* cabe en una propiedad: el peor caso */
  const w = c.cuatroNuevo_(); c.cuatroEncender_(w, T0, t, 'P'.repeat(80));
  const larga = 'Buscar hoteles en Antigua '.repeat(20).slice(0, 280);
  c.cuatroPedir_(w, T0, larga, 'x'); ['buscador', 'navegador', 'revisor'].forEach(r => c.cuatroAsignar_(w, T0, r, larga));
  for (let i = 0; i < 12; i++) c.cuatroAsignar_(w, T0, 'buscador', larga);
  Object.values(w.agentes).forEach(a => { a.nota = 'n'.repeat(500); a.paso = 'p'.repeat(120); a.espera = { que: 'pago', ref: 'r'.repeat(80), desde: T0, pago: { que: 'q'.repeat(120), sitio: 'booking.com', monto: 1, moneda: 'USD' } }; });
  for (let i = 0; i < 6; i++) w.pedidos.push({ id: 'c4p' + i, objetivo: larga, creado: T0, origen: 'x', estado: 'en_curso', gasto: 1, ahorro: 1 });
  w.pedidos = w.pedidos.slice(-c.CUATRO_PEDIDOS_MAX_);
  const partes = c.cuatroPartes_(w).map(x => x.length);
  ok(Math.max(...partes) < c.CUATRO_PROP_LETRAS_ && c.CUATRO_PROP_LETRAS_ <= 9000, 'el peor caso cabe en sus dos propiedades del script (' + partes.join(' y ') + ' letras)');
}

/* ── 10. El motor no lanza nada; está conectado al Hub; prefijo propio ── */
{
  const codigo = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/\buf_\(|UrlFetchApp|claudeTools_|claude_\(|iaMensajes_|routines|repository_dispatch|create_session|paraClaudeDisparar_|claudioApiDisparar_/.test(codigo), 'cuatro.js no llama a la red ni a la IA: el motor no lanza agentes (eso es T4)');
  const nombres = [...codigo.matchAll(/^(?:function|var)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
  ok(nombres.every(n => /^(cuatro|CUATRO_)/.test(n)), 'todo lo de cuatro.js empieza con cuatro o CUATRO_ (Apps Script junta todos los archivos)');
  const cod = leer('Código.js');
  ok(/case 'cuatro': return json_\(cuatroApi_\(ses, body\)\)/.test(cod), 'la app lee la píldora con la acción «cuatro» (hubApi_)');
  ok(/case 'cuatro_estado': case 'cuatro_seco': case 'cuatro_simulacro': return json_\(cuatroRobot_\(body\)\)/.test(cod), 'el robot tiene cuatro_estado, cuatro_seco y cuatro_simulacro');
  const glo = fs.readFileSync(path.join(DIR, '..', 'docs', 'GLOSARIO.md'), 'utf8');
  ok(/\*\*Los 4 Fantásticos\*\*/.test(glo) && /\*\*Modo descanso\*\*/.test(glo) && /\*\*Hora loca\*\*/.test(glo), 'el glosario tiene Los 4 Fantásticos, Modo descanso y Hora loca');
}

/* ── 11. Ajustes y lo que T4 le pide al motor (T2 y T4, 12-dic-2026) ── */
{
  const props = {};
  const c = caja(props), F = c.CUATRO_FABRICA_;
  const v = c.cuatroAjustesValidar_({ horas: '2,3', tope_dia_usd: '45.678', tope_tarea_usd: 4 }, F);
  ok(v.ok && v.valores.horas === 2.25 && v.valores.tope_dia_usd === 45.68 && v.valores.tope_tarea_usd === 4, 'Ajustes: las horas van de a 15 min y los US$ con 2 decimales (coma o punto)');
  ok(!c.cuatroAjustesValidar_({ tope_dia_usd: 301 }, F).ok && !c.cuatroAjustesValidar_({ tope_tarea_usd: 0.1 }, F).ok && !c.cuatroAjustesValidar_({ horas: 13 }, F).ok && !c.cuatroAjustesValidar_({ horas: 'mucho' }, F).ok, 'Ajustes: fuera de rango o sin número, el Hub no lo guarda');
  ok(!c.cuatroAjustesValidar_({ tope_tarea_usd: 20 }, { tope_dia_usd: 10, tope_tarea_usd: 3, horas: 1 }).ok, 'Ajustes: el tope por pedido nunca pasa el del día');
  ok(!c.cuatroAjustesValidar_({}, F).ok, 'Ajustes: sin nada, no guarda');
  const g = c.cuatroAjustesGuardar_({ horas: 2, tope_dia_usd: 50, tope_tarea_usd: 5 });
  ok(g.ok && props.CUATRO_HORAS === '2' && props.CUATRO_TOPE_DIA === '50' && props.CUATRO_TOPE_TAREA === '5', 'guardar escribe CUATRO_HORAS, CUATRO_TOPE_DIA y CUATRO_TOPE_TAREA');
  const f = c.cuatroAjustesGuardar_({ fabrica: true });
  ok(f.ok && props.CUATRO_HORAS == null && props.CUATRO_TOPE_DIA == null, '«Volver a los de fábrica» borra las tres propiedades');
  ok(c.cuatroApi_({ email: 'otro@ejemplo.test' }, { guardar: { horas: 3 } }).ok === false && props.CUATRO_HORAS == null, 'Ajustes: otro administrador no guarda nada');
  const a = c.cuatroApi_({ email: 'principal@ejemplo.test' }, { guardar: { tope_tarea_usd: 2.5 } });
  ok(a.hecho.ok && a.ajustes.topes.tope_tarea_usd === 2.5 && a.ajustes.limites.horas[1] === 12, 'Ajustes: el principal guarda y la respuesta trae topes, de fábrica y límites');
  ok(c.cuatroApi_({ email: 'principal@ejemplo.test' }, { guardar: { tope_tarea_usd: 99 } }).hecho.ok === false, 'Ajustes: un número fuera de rango vuelve con el error');
  /* el tope propio de un pedido, cuatroAlcanza_, cuatroGastar_ y cuatroCerrarPedido_ */
  const t = top(c), e = c.cuatroNuevo_(); c.cuatroEncender_(e, T0, t, 'P');
  c.cuatroPedir_(e, T0, 'Buscar el horario del museo de arqueología', 'robot', { tope_usd: 0.3, roles: ['buscador', 'coordinador'], prueba: true });
  const ped = e.pedidos[0];
  ok(ped.tope === 0.3 && ped.prueba === 1 && ped.roles.join() === 'buscador' && c.cuatroTopeTarea_(ped, t) === 0.3, 'un pedido con tope propio (0,30), solo al Buscador y sin mensajes');
  ok(!c.cuatroAsignar_(e, T0, 'navegador', 'Ver el horario del museo de arqueología en su página').ok, 'en ese pedido no se reparte al Navegador');
  ok(c.cuatroAlcanza_(e, T0, t, 'coordinador', 0.29).ok && !c.cuatroAlcanza_(e, T0, t, 'coordinador', 0.31).ok, 'cuatroAlcanza_: cabe 0,29 y no cabe 0,31 en un tope de 0,30');
  c.cuatroGastar_(e, 'coordinador', 0.2, 5000);
  const al = c.cuatroAlcanza_(e, T0, t, 'coordinador', 0.11);
  ok(!al.ok && al.tope === 'tarea' && ped.gasto === 0.2 && e.gasto_dia === 0.2, 'cuatroGastar_ suma al agente, al pedido y al día; lo que queda no alcanza → tope del pedido');
  ok(c.cuatroAlcanza_(e, T0, t, 'buscador', 0).ok === false, 'cuatroAlcanza_: un agente que no trabaja no llama al modelo');
  c.cuatroAsignar_(e, T0, 'buscador', 'Buscar el horario del museo de arqueología en la web');
  const cp = c.cuatroCerrarPedido_(e, T0 + MIN, ped.id, 'tope', 'No alcanza el tope del pedido.');
  ok(ped.estado === 'tope' && e.agentes.coordinador.estado === 'terminado' && e.agentes.buscador.estado === 'terminado' && cp.informes.length === 2, 'cuatroCerrarPedido_: cierra el pedido y cada agente en él entrega su informe');
  const e2 = c.cuatroNuevo_(); c.cuatroEncender_(e2, T0, t, 'P'); c.cuatroPedir_(e2, T0, 'Buscar hoteles en Antigua para el sábado', 'x');
  c.cuatroApagar_(e2, T0 + MIN, 'P', 'apagado');
  c.cuatroGastar_(e2, 'coordinador', 0.05, 0);
  ok(e2.gasto_dia === 0.05, 'cuatroGastar_ anota lo gastado aunque ya estén apagados (el modelo ya contestó)');
  ok(c.cuatroGastar_(e2, 'coordinador', 999, 0) === c.CUATRO_PASO_USD_MAX_, 'cuatroGastar_ nunca anota más del máximo por paso');
}

if (fallo) { console.log('::error::Los 4 Fantásticos: algo del motor no cumple (apps-script/cuatro.js).'); process.exit(1); }
console.log('Los 4 Fantásticos: el motor cumple.');
