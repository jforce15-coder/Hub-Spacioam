/* Los 4 no se apagan con trabajo (Decisión 104; Juan, 18-dic-2026: «Los 4 no se deberían de apagar. Si yo les mandé algo,
   deberían quedarse encendidos todo el tiempo que sea necesario, a menos de que la apagada sea por algún motivo»).
   Antes: al vencer la hora, cuatroApagar_ convertía lo pendiente en informe «apagado» y el pedido moría (4 pedidos del
   trámite, uno sin haber empezado). Con dobles, sin red; cada punto falla con el código viejo:
   1. La hora vencida con un pedido sin terminar no los apaga (siguen otra hora); sin nada pendiente, duermen solos.
   2. Apagar (Juan) deja los pedidos «pendiente» con su nota (no «apagado»), también el que esperaba en la cola.
   3. Al encender retoman solos desde donde iban: cada uno vuelve a lo suyo, la parte del plan sin dueño vuelve a la cola
      y el pedido que nunca empezó recibe su Coordinador con la nota.
   4. Solo «Cancelar» cierra un pendiente; un pendiente nunca se olvida ni saca la tarjeta de cerrado.
   5. La migración: los «apagado» de los últimos días pasan a «pendiente» y el repetido se une al que queda.
   6. La píldora y la isla lo dicen claro: «Los 4 están apagados con N pedidos pendientes: toca Encender».
   7. Pirámide: cuatroAlDia_ nunca llama a cuatroApagar_ (la hora no es motivo para apagar).
   Decisión 104 (docs/decisiones/104-los-4-no-se-apagan-con-trabajo.md)
   node .github/cuatro-pendiente.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), R = path.resolve(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const H = 3600000, MIN = 60000, T0 = 1766040000000, DIA = '2026-12-18';

const c = { console, JSON, String, Number, Object, Array, RegExp, Date, Math, isFinite, Error,
  CFG: { TZ: 'America/Guatemala', MODELO_REDACTOR: 'm', MODELO_CLASIFICADOR: 'c' }, precioIA_: () => [1, 5],
  Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10) } };
vm.createContext(c);
vm.runInContext(leer('cuatro.js'), c, { filename: 'cuatro.js' });
vm.runInContext(leer('cuatrobase.js'), c, { filename: 'cuatrobase.js' });
const topes = c.cuatroTopesDe_(() => null);
const ped = (e, id) => c.cuatroPedido_(e, id);

/* 1. La hora vencida */
{
  const e = c.cuatroNuevo_(); c.cuatroAlDia_(e, T0, DIA); c.cuatroEncender_(e, T0, topes, 'Juan');
  const p = c.cuatroPedir_(e, T0, 'Pedido de trámite: buscar el certificado y los requisitos', 'chat').pedido;
  const inf = c.cuatroAlDia_(e, T0 + H + 1, DIA);
  ok(c.cuatroEncendido_(e, T0 + H + 1) && ped(e, p).estado === 'en_curso' && !inf.some(i => i.tipo === 'apagado'), '1 · con un pedido sin terminar, la hora vencida no los apaga ni mata el pedido');
  c.cuatroAlDia_(e, T0 + 5 * H, DIA);
  ok(c.cuatroEncendido_(e, T0 + 5 * H) && e.encendido.sigue >= 2, '1 · siguen encendidos todo el tiempo que haga falta (una hora más cada vez que vence)');
  c.cuatroTerminar_(e, T0 + 5 * H + 1, 'coordinador', { hecho: 'Listo' });
  c.cuatroAlDia_(e, T0 + 7 * H, DIA);
  ok(!c.cuatroEncendido_(e, T0 + 7 * H) && e.ultimo_apagado.dormir === 1 && !c.cuatroApagadoCabecera_(e), '1 · sin nada pendiente, duermen solos (sin gastar) y no hay nada que avisar');
}

/* 2 y 3. Apagar y retomar */
{
  const e = c.cuatroNuevo_(); c.cuatroAlDia_(e, T0, DIA); c.cuatroEncender_(e, T0, topes, 'Juan');
  const p1 = c.cuatroPedir_(e, T0, 'Pedido de trámite: buscar los requisitos en la página oficial', 'chat').pedido;
  const p2 = c.cuatroPedir_(e, T0 + 1, 'Pedido de trámite: revisar la lista de antecedentes', 'chat').pedido;   // espera en la cola
  c.cuatroPlanPoner_(e, T0 + 2, p1, { texto: 'Buscador y Revisor', camino: 'api', partes: [{ rol: 'buscador', objetivo: 'Buscar los requisitos del trámite en la página oficial' }, { rol: 'revisor', objetivo: 'Revisar los requisitos del trámite encontrados' }] });
  c.cuatroPaso_(e, T0 + 3, topes, 'buscador', { paso: 'Leo la página oficial de requisitos del trámite', porque: 'Sirve a buscar los requisitos del trámite', progreso: 30 });
  e.agentes.buscador.nota = 'Ya tengo 3 de 5 requisitos del trámite.';
  c.cuatroEsperar_(e, T0 + 4, 'coordinador', { que: 'agente', ref: p1, nota: 'Espero al equipo con los requisitos del trámite.' });
  const ap = c.cuatroApagar_(e, T0 + 5, 'Juan', 'Lo apagó Juan.');
  ok(ped(e, p1).estado === 'pendiente' && ped(e, p2).estado === 'pendiente', '2 · apagar deja los pedidos «pendiente» (también el que esperaba en la cola), nunca muertos');
  ok(/3 de 5 requisitos/.test(ped(e, p1).pend.hecho) && ap.pendientes === 2 && /retoman al encender/.test(ap.que), '2 · el pendiente guarda su nota (lo que ya hizo) y Juan lo lee al apagar');
  const pil = c.cuatroPildora_(e, T0 + 6, topes, null);
  ok(pil.pendientes === 2 && /apagados \(Juan\) con 2 pedidos pendientes: toca Encender/.test(pil.apagado), '6 · la píldora: «Los 4 están apagados (Juan) con 2 pedidos pendientes: toca Encender…»');
  const g = JSON.parse(c.cuatroPartes_(e)[1]).filter(x => x.id === p1)[0];
  ok(g.plan && Array.isArray(g.plan.partes), '4 · un pendiente guarda su plan entero (se retoma con él)');
  const en = c.cuatroEncender_(e, T0 + H, topes, 'Juan');
  const b = e.agentes.buscador, co = e.agentes.coordinador;
  ok(/Retoman 2 pedidos pendientes/.test(en.que) && ped(e, p1).estado === 'en_curso' && ped(e, p2).estado === 'en_curso', '3 · al encender retoman los dos solos');
  ok(b.estado === 'trabajando' && b.pedido === p1 && /^Retoma: Leo la página oficial/.test(b.paso) && /3 de 5/.test(b.nota), '3 · el Buscador vuelve a lo suyo, con su nota: no empieza de cero');
  ok(co.pedido === p1 && co.estado === 'durmiendo' && co.espera && co.espera.que === 'agente', '3 · el Coordinador vuelve dormido esperando a su equipo, como estaba');
  ok(e.cola.some(x => x.pedido === p1 && x.parte === 'pt2') || e.agentes.revisor.pedido === p1, '3 · la parte del plan sin dueño vuelve a la cola (o ya la toma su rol)');
  ok(e.cola.some(x => x.pedido === p2 && x.rol === 'coordinador' && /Retoma un pedido que quedó pendiente/.test(x.nota)), '3 · el pedido que nunca empezó recibe su Coordinador con la nota «retoma, no empieces de cero»');
  /* 4. Solo Cancelar cierra */
  c.cuatroApagar_(e, T0 + H + 1, 'Juan', 'Lo apagó Juan.');
  const ca = c.cuatroCancelarPedido_(e, T0 + H + 2, p2, 'Juan');
  ok(ca.ok && ped(e, p2).estado === 'cancelado' && ped(e, p1).estado === 'pendiente', '4 · «Cancelar» cierra el pendiente; el otro sigue pendiente');
  for (let i = 0; i < 9; i++) { c.cuatroEncender_(e, T0 + 2 * H + i, topes, 'J'); c.cuatroPedir_(e, T0 + 2 * H + i, 'Buscar el horario del museo número ' + i, 'x'); c.cuatroCancelarPedido_(e, T0 + 2 * H + i, e.pedidos[e.pedidos.length - 1].id, 'J'); c.cuatroApagar_(e, T0 + 2 * H + i, 'J', 'x'); }
  ok(!!ped(e, p1), '4 · un pendiente nunca se olvida aunque lleguen muchos pedidos después');
}

/* 5. La migración */
{
  const e = c.cuatroNuevo_(); c.cuatroAlDia_(e, T0, DIA);
  const mk = (id, creado, extra) => Object.assign({ id, objetivo: 'Pedido de trámite ' + id, creado, origen: 'chat', estado: 'apagado', gasto: 0, ahorro: 0, tj: 1 }, extra || {});
  e.pedidos = [mk('viejo', T0 - 5 * 24 * H), mk('a', T0 - 3 * H, { plan: { texto: 'x', hechas: 1, total: 3 }, gasto: 0.28 }), mk('b', T0 - 2 * H), mk('hecho1', T0 - H, { estado: 'hecho' })];
  const m = c.cuatroPendientesMigrar_(e, T0, 2, { b: 'a' });
  ok(m.pendientes.join() === 'a' && ped(e, 'a').estado === 'pendiente' && !ped(e, 'a').tj, '5 · los «apagado» de los últimos 2 días pasan a «pendiente» (y su tarjeta vuelve a ser posible al cerrar)');
  ok(ped(e, 'b').estado === 'unido' && ped(e, 'b').unido_a === 'a' && m.unidos.length === 1, '5 · el repetido se une al que queda');
  ok(ped(e, 'viejo').estado === 'apagado' && ped(e, 'hecho1').estado === 'hecho', '5 · lo más viejo y lo terminado no cambian');
  const m2 = c.cuatroPendientesMigrar_(e, T0 + 1, 2, { b: 'a' });
  ok(m2.pendientes.join() === 'a' && !m2.unidos.length, '5 · correrla dos veces no cambia nada');
  c.cuatroEncender_(e, T0 + MIN, topes, 'Juan');
  ok(ped(e, 'a').estado === 'en_curso' && e.agentes.coordinador.pedido === 'a' && ped(e, 'a').plan_antes && !ped(e, 'a').plan, '5 · al encender, el migrado retoma con su Coordinador (el plan guardado sin partes queda como antes: planea otra vez con la nota)');
}

/* 6. La isla */
{
  const REG = require(path.join(R, 'js/alma-isla-reglas.js'));
  const v = { ok: true, encendido: false, pendientes: 2, apagado: 'Los 4 están apagados (Juan) con 2 pedidos pendientes: toca Encender y retoman donde iban', agentes: [] };
  const a = REG.avisosDe(null, v);
  ok(a.length === 1 && a[0].tipo === 'apagados' && a[0].fijo && /toca Encender/.test(a[0].texto), '6 · la isla: apagados con pendientes sale un aviso fijo «… toca Encender»');
  ok(!REG.avisosDe(v, v).length && !REG.avisosDe(null, Object.assign({}, v, { pendientes: 0 })).length, '6 · una vez por cambio; sin pendientes, nada');
  const I = fs.readFileSync(path.join(R, 'js/alma-isla.js'), 'utf8');
  ok(/x\.tipo === "apagados"/.test(I) && /S\.actual\.tipo !== "apagados"/.test(I), '6 · la isla no recoge ese aviso mientras sigan apagados');
}

/* 7. Pirámide */
{
  const K = leer('cuatro.js'), L = leer('cuatrolanzar.js');
  const al = K.slice(K.indexOf('function cuatroAlDia_'), K.indexOf('function cuatroVivo_'));
  ok(al.length > 50 && !/cuatroApagar_\(/.test(al), '7 · cuatroAlDia_ nunca llama a cuatroApagar_: la hora vencida no es motivo para apagar (Decisión 104)');
  ok(/!cuatroVivo_\(p\) && !p\.tj/.test(L), '7 · la tarjeta de cerrado nunca sale para un pedido vivo (pendiente)');
  ok(fs.existsSync(path.join(R, 'docs/decisiones/104-los-4-no-se-apagan-con-trabajo.md')), '7 · la Decisión 104 existe');
}

/* 8. Retomar lanza el turno real (Decisión 110 (docs/decisiones/110-retomar-lanza-el-turno-real.md); Juan, 18-dic-2026: «Los 4 fantásticos atorados nuevamente»). Antes: al
   encender, el Coordinador quedaba «trabajando · Empezando» sin que nadie corriera su turno, y a los 10 min «Espera algo de
   ti» sin pregunta. Con dobles del candado, las propiedades y el disparador. */
{
  const props = {}, tics = [];
  c.conCandado_ = fn => fn();
  c.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) };
  c.cuatroInformesEscribir_ = () => {};
  c.cuatroTicProgramar_ = ms => { tics.push(ms); return ''; };
  const P = 'CUATRO_PRUEBA', ahora = Date.now();
  /* Un pedido pendiente (apagado a medias) y Los 4 apagados */
  c.cuatroCon_(P, e => { e.pedidos.push({ id: 'p1', objetivo: 'Pedido de trámite: averiguar los requisitos, solo leyendo', creado: ahora - H, origen: 'chat', estado: 'pendiente', gasto: 0, ahorro: 0, pend: { ts: ahora - H, motivo: 'x', hecho: '' } }); return {}; });
  ok(tics.length === 0, '8 · apagados, nadie trabaja: no se lanza nada');
  const r = c.cuatroCon_(P, (e, t, tp) => c.cuatroEncender_(e, t, tp, 'Juan'));
  ok(r.estado.agentes.coordinador.estado === 'trabajando' && tics.length === 1, '8 · encender con un pendiente lanza el turno real del Coordinador (se programa el tic)');
  c.cuatroCon_(P, () => ({}));
  ok(tics.length === 1, '8 · leer sin cambios no vuelve a lanzar');
  c.CUATRO_EN_TIC_ = true; c.cuatroCon_(P, e => { e.agentes.coordinador.desde = 1; return {}; }); c.CUATRO_EN_TIC_ = false;
  ok(tics.length === 1, '8 · dentro del tic no se reprograma (el tic sigue solo)');
  /* Sin avance: primero se relanza solo; la segunda vez se traba con el motivo, sin «Espera algo de ti» */
  const e = c.cuatroNuevo_(); c.cuatroAlDia_(e, T0, DIA); c.cuatroEncender_(e, T0, topes, 'Juan');
  c.cuatroPedir_(e, T0, 'Pedido de trámite: buscar los requisitos', 'chat');
  const f0 = c.cuatroFirmaCorre_(e);
  c.cuatroAlDia_(e, T0 + 11 * MIN, DIA);
  ok(e.agentes.coordinador.estado === 'trabajando' && e.agentes.coordinador.reintento === 1 && c.cuatroLanzaToca_(f0, c.cuatroFirmaCorre_(e)), '8 · sin un paso en 10 min (atasco técnico): se relanza solo una vez');
  c.cuatroAlDia_(e, T0 + 22 * MIN, DIA);
  const co = e.agentes.coordinador;
  const MAPA = {}; vm.runInNewContext(fs.readFileSync(path.join(R, 'js/alma-cuatro-mapa.js'), 'utf8'), { window: MAPA });
  ok(co.estado === 'trabado' && co.espera.que !== 'persona' && !c.cuatroEsperaJuan_(co) && /^Se trabó: No arrancó/.test(co.paso), '8 · la segunda vez se traba con el motivo a la vista, sin pedirle nada a Juan');
  ok(MAPA.AlmaCuatroMapa.necesita({ estado: co.estado, espera: co.espera.que }) === '', '8 · el mapa ya no dice «Espera algo de ti» por un atasco técnico');
  const f1 = c.cuatroFirmaCorre_(e), rr = c.cuatroCoordRelanzar_(e, T0 + 23 * MIN);
  ok(rr.ok && co.estado === 'trabajando' && !co.espera && c.cuatroLanzaToca_(f1, c.cuatroFirmaCorre_(e)), '8 · reiniciar al Coordinador lo relanza con su nota (y se lanza su turno)');
  /* Unir repetidos en curso: el que queda conserva las restricciones y el Coordinador toma lo siguiente */
  const u = c.cuatroNuevo_(); c.cuatroAlDia_(u, T0, DIA); c.cuatroEncender_(u, T0, topes, 'Juan');
  const a1 = c.cuatroPedir_(u, T0, 'Pedido de trámite A, solo leyendo', 'chat').pedido, a2 = c.cuatroPedir_(u, T0 + 1, 'Pedido de trámite A otra vez', 'chat').pedido, a3 = c.cuatroPedir_(u, T0 + 2, 'Pedido de trámite A con el certificado', 'chat').pedido;
  c.cuatroPendientesMigrar_(u, T0 + 3, 2, { [a1]: a3, [a2]: a3 }, { [a3]: 'Solo leer.' });
  ok(ped(u, a1).estado === 'unido' && ped(u, a2).estado === 'unido' && /Solo leer\.$/.test(ped(u, a3).objetivo) && u.agentes.coordinador.pedido === a3 && u.agentes.coordinador.estado === 'trabajando' && !u.cola.length, '8 · unir repetidos en curso: queda uno, con sus restricciones, y su Coordinador trabaja');
  const K = leer('cuatro.js');
  ok(/function cuatroTrabar_[\s\S]{0,400}que: 'tecnico'/.test(K), '8 · pirámide: cuatroTrabar_ nunca pone «persona» (eso solo lo pone el agente con su pregunta)');
}

/* 9. El Coordinador que no cierra su turno no mata el pedido si su equipo ya trabaja (18-dic-2026: el pedido se cerró
   «trabado» y el Buscador y el Navegador se cortaron en «Empezando»). */
{
  const e = c.cuatroNuevo_(); c.cuatroAlDia_(e, T0, DIA); c.cuatroEncender_(e, T0, topes, 'Juan');
  const p = c.cuatroPedir_(e, T0, 'Pedido de trámite: buscar los requisitos, solo leyendo', 'chat').pedido;
  c.cuatroPlanPoner_(e, T0 + 1, p, { texto: 'Buscador', camino: 'api', partes: [{ rol: 'buscador', objetivo: 'Buscar los requisitos del trámite en la página oficial' }] });
  const r = c.cuatroCoordAlEquipo_(e, T0 + 2, 'No cerró su turno en 4 vueltas.');
  ok(r && r.durmio && ped(e, p).estado === 'en_curso' && e.agentes.coordinador.estado === 'durmiendo' && e.agentes.coordinador.espera.que === 'agente' && e.agentes.buscador.estado === 'trabajando', '9 · con su equipo trabajando, el Coordinador espera al equipo: el pedido sigue vivo');
  const e2 = c.cuatroNuevo_(); c.cuatroAlDia_(e2, T0, DIA); c.cuatroEncender_(e2, T0, topes, 'Juan'); c.cuatroPedir_(e2, T0, 'Pedido de trámite: otro', 'chat');
  ok(c.cuatroCoordAlEquipo_(e2, T0 + 2, 'x') === null, '9 · sin equipo, se cierra como antes (con su tarjeta)');
  const L = leer('cuatrolanzar.js');
  ok((L.match(/cuatroCoordNoSigue_\(/g) || []).length >= 2 && !/cuatroCerrarPedido_\([^)]*'trabado'/.test(L), '9 · los dos caminos que cerraban el pedido del Coordinador pasan por cuatroCoordNoSigue_ (equipo → retoma → cierre)');
}

/* 10. Lo trabado de Juan se retoma solo y se puede reabrir (Decisión 115 (docs/decisiones/115-los-4-retoman-lo-trabado.md); Juan, 18-dic-2026: «se están quedando
   atorados y ya no avanzan»). */
{
  const e = c.cuatroNuevo_(); c.cuatroAlDia_(e, T0, DIA); c.cuatroEncender_(e, T0, topes, 'Juan');
  const p = c.cuatroPedir_(e, T0, 'Pedido de trámite: buscar los requisitos, solo leyendo', 'chat').pedido;
  e.agentes.coordinador.paso = 'Plan: buscar requisitos';
  const r = c.cuatroCoordNoSigue_(e, T0 + 1, 'Coordinador usó sus 4 llamadas al modelo (texto sin herramienta) sin dejar a su equipo trabajando ni cerrar el pedido.');
  const co = e.agentes.coordinador;
  ok(r.retoma === 1 && ped(e, p).estado === 'en_curso' && co.estado === 'trabajando' && co.pedido === p && /La vez anterior se trabó: Coordinador usó sus 4 llamadas/.test(co.nota) && /Ya tenía: Plan: buscar requisitos/.test(co.nota) && r.informe.tipo === 'retoma', '10 · sin equipo, el pedido de Juan no muere: se retoma solo con el motivo y lo que ya tenía en la nota');
  c.cuatroCoordNoSigue_(e, T0 + 2, 'x otra vez');
  const fin = c.cuatroCoordNoSigue_(e, T0 + 3, 'el modelo no contestó');
  ok(ped(e, p).estado === 'trabado' && ped(e, p).retomas === 2 && fin.informes.some(i => /^Se trabó 3 veces \(se retomó solo 2\)\. La última: el modelo no contestó/.test(i.motivo)), '10 · con tope: después de 2 retomas se cierra «trabado» y el motivo lo dice');
  /* El Buscador y el Navegador cortados por el Coordinador ya no heredan su motivo */
  const e2 = c.cuatroNuevo_(); c.cuatroAlDia_(e2, T0, DIA); c.cuatroEncender_(e2, T0, topes, 'Juan');
  const q = c.cuatroPedir_(e2, T0, 'Pedido de trámite: buscar los requisitos', 'chat').pedido;
  c.cuatroPlanPoner_(e2, T0 + 1, q, { texto: 'Buscador', camino: 'api', partes: [{ rol: 'buscador', objetivo: 'Buscar los requisitos del trámite en la página oficial' }] });
  const cr = c.cuatroCerrarPedido_(e2, T0 + 2, q, 'trabado', 'X.');
  ok(cr.informes.filter(i => i.rol === 'buscador').every(i => /^Se cortó porque el Coordinador se trabó: X\./.test(i.motivo)) && cr.informes.some(i => i.rol === 'coordinador' && i.motivo === 'X.'), '10 · al cerrar trabado, los demás dicen que se cortaron por el Coordinador (no heredan su motivo)');
  /* Reabrir: solo un pedido trabado, de Juan, reciente; retoma ya (dormidos, se encienden) */
  ok(c.cuatroReabrir_(e2, T0 + 3, topes, 'nada').ok === false, '10 · reabrir un pedido que no existe se niega');
  const vivo = c.cuatroPedir_(e2, T0 + 3, 'Pedido de trámite: otro distinto', 'chat').pedido;
  ok(/Solo se reabre un pedido trabado/.test(c.cuatroReabrir_(e2, T0 + 4, topes, vivo).error || ''), '10 · reabrir uno en curso se niega (no crea ni toca otros)');
  e2.encendido = null;
  const ra = c.cuatroReabrir_(e2, T0 + 5, topes, q);
  ok(ra.ok && ped(e2, q).estado === 'en_curso' && !ped(e2, q).plan && c.cuatroEncendido_(e2, T0 + 6) && (e2.agentes.coordinador.pedido === q || e2.cola.some(x => x.pedido === q && x.rol === 'coordinador')), '10 · reabrir un trabado de Juan: vuelve en curso, planea otra vez y se encienden');
  ok(/plazo|más de 3 días/.test(c.cuatroReabrir_(e, T0 + 4 * 24 * H, topes, p).error || ''), '10 · uno de hace más de 3 días no se reabre: que Juan lo pida otra vez');
  ok(fs.existsSync(path.join(R, 'docs/decisiones/115-los-4-retoman-lo-trabado.md')), '10 · la Decisión 115 existe');
}

if (fallo) { console.log('::error::Los 4 no se apagan con trabajo: algo no cumple (Decisión 104).'); process.exit(1); }
console.log('Los 4 no se apagan con trabajo: todo bien.');
