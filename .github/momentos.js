/* Momentos de la conversación (#1102 T4) y el abanico del doble toque (T3), con dobles (sin Google ni IA). Juan,
   27-nov-2026: «Promesa vencida es muy amplia… Llega hoy o mañana no me dice nada: si no necesitan nada deberían de
   estar de último… se debe ir actualizando automáticamente con IA cada cierto tiempo». Revisa que:
   1. un nombre amplio («Problema de acceso», «Promesa vencida», «Espera tu decisión», «Llega hoy o mañana»…), con un
      número largo o con el nombre de la persona nunca nombra un momento; uno concreto sí;
   2. la respuesta de la IA se lee aunque traiga texto alrededor y la basura da []; si la IA da un nombre malo se queda
      el de antes; las señales fuertes (decisión abierta, urgente) mandan en la urgencia; lo resuelto no necesita nada;
   3. el orden (momAgrupar_, el único): lo que necesita algo arriba por urgencia, «Por ordenar» después, lo que no
      necesita nada al final; una persona en un solo momento (el más urgente de sus conversaciones);
   4. la pasada corre desde aprender() (sin disparador nuevo), de 7 a 22, solo con lo que cambió y con tope diario; la
      bandeja lee lo guardado al abrirse (momentosPoner_, sin claude_) y su costo se cuenta aparte en IA_USO;
   5. el abanico (momRelevantes_): urgentes con punto rojo y la que espera tu decisión cerca; temas de hoy y otras
      personas más afuera; máximo 7; sin teléfonos;
   6. los robots momentos_hoy (solo lectura) y momentos_pasar existen; la bandeja tiene «relevantes».
   node .github/momentos.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=apps-script/momentos.js::' + m); fallo = 1; } };
const MOM = fs.readFileSync(path.join(DIR, 'momentos.js'), 'utf8'), COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'), BAN = fs.readFileSync(path.join(DIR, 'bandejaunica.js'), 'utf8');
const caja = { console, JSON, Math, Date, String, Number, Object, Array, isNaN, CFG: { TZ: 'America/Guatemala', MODELO_CLASIFICADOR: 'modelo-rapido' } };
vm.createContext(caja); vm.runInContext(MOM, caja);
const C = caja;

/* 1 · nombres */
['Urgente', 'Problema de acceso', 'Promesa vencida', 'Espera tu decisión', 'Llega hoy o mañana', 'Llegadas de mañana', 'Sin respuesta', 'Alma lo lleva', 'Consulta', 'Por ordenar', 'Otros']
  .forEach((n) => ok(C.momNombreOk_(n, 'Laura Méndez') === '', '1 · «' + n + '» es amplio: no nombra un momento'));
['El código de la puerta no abre', 'Pide factura de noviembre', 'Quiere salir más tarde', 'Pregunta por estacionamiento', 'Reembolso de limpieza sin confirmar']
  .forEach((n) => ok(C.momNombreOk_(n, 'Laura Méndez') === n, '1 · «' + n + '» es concreto: sí'));
ok(C.momNombreOk_('Avisar a Juan Francisco sobre urgencia', 'X') === '' && C.momNombreOk_('Escalado sin solución definida', 'X') === '' && C.momNombreOk_('Escalado, equipo revisando', 'X') === '', '1 · sin nombres propios del equipo ni «Escalado…» (primera pasada del 27-nov)');
ok(C.momNombreOk_('Laura pide factura', 'Laura Méndez') === '' && C.momNombreOk_('Llamar al 55551234', 'X') === '' && C.momNombreOk_('«pide factura de mayo».', 'X') === 'Pide factura de mayo', '1 · sin el nombre de la persona ni números largos; comillas y punto final fuera');

/* 2 · respuesta y decisión */
const r = C.momLeerRespuesta_('Claro: [{"i":1,"momento":"El código no abre","necesita":true,"urgencia":1},{"i":2,"momento":"Gracias por todo","necesita":false,"urgencia":3}] listo');
ok(r.length === 2 && r[0].urgencia === 1 && r[1].necesita === false, '2 · la respuesta se lee aunque traiga texto alrededor');
ok(C.momLeerRespuesta_('no sé').length === 0 && C.momLeerRespuesta_('[{oops').length === 0, '2 · la basura da []');
const P = (o) => Object.assign({ id: 'p:1', nombre: 'Ana Ruiz', estado: 'nuevo', prioridad: 3, ultimo_ts: '2026-11-27T10:00:00Z', convs: [{ conv_id: 'c1' }] }, o || {});
let d = C.momDecidir_(P(), { momento: 'Promesa vencida', necesita: true, urgencia: 2 }, { momento: 'Pide factura de noviembre' });
ok(d.momento === 'Pide factura de noviembre' && d.necesita && d.urgencia === 2, '2 · nombre amplio de la IA → se queda el de antes');
d = C.momDecidir_(P({ prioridad: 1, razon: 'Urgente', decision: { id: 'd1' } }), { momento: 'Fuga de agua en el baño', necesita: false, urgencia: 3 }, null);
ok(d.necesita && d.urgencia === 1, '2 · lo que Alma escaló como urgente: necesita y urgencia 1');
d = C.momDecidir_(P({ prioridad: 1, razon: 'Promesa vencida' }), { momento: 'Confirma horario del gimnasio', necesita: true, urgencia: 3 }, null);
ok(d.necesita && d.urgencia === 3, '2 · una promesa vencida o una llegada dicen que necesita algo, pero la urgencia la da la IA (primera pasada: «Confirma horario del gimnasio» salía urgente)');
d = C.momDecidir_(P({ estado: 'resuelto' }), { momento: 'Pregunta por estacionamiento', necesita: true, urgencia: 2 }, null);
ok(!d.necesita && d.urgencia === 4, '2 · lo resuelto no necesita nada (va al final)');
const aj = C.momAjustar_(P({ estado: 'resuelto' }), { momento: 'El código no abre', necesita: true, urgencia: 1 });
ok(!aj.necesita && aj.urg === 4, '2 · al abrir la bandeja, lo que se resolvió después de la pasada baja al final sin IA');

/* 3 · el orden */
const gente = [
  P({ id: 'a', ultimo_ts: '2026-11-27T09:00:00Z', momento: { n: 'Llega sin pendientes hoy', necesita: false, urg: 4, ia: true } }),
  P({ id: 'b', ultimo_ts: '2026-11-27T08:00:00Z', momento: { n: 'Pide factura de noviembre', necesita: true, urg: 3, ia: true } }),
  P({ id: 'c', ultimo_ts: '2026-11-27T07:00:00Z', momento: { n: 'El código de la puerta no abre', necesita: true, urg: 1, ia: true } }),
  P({ id: 'd', ultimo_ts: '2026-11-27T10:00:00Z', estado: 'nuevo', prioridad: 2 }),
  P({ id: 'e', ultimo_ts: '2026-11-27T11:00:00Z', momento: { n: 'Pide factura de noviembre', necesita: true, urg: 2, ia: true } })
];
const g = C.momAgrupar_(gente);
gente.push(P({ id: 'f', ultimo_ts: '2026-11-20T11:00:00Z', estado: 'resuelto' }));
const g2 = C.momAgrupar_(gente); ok(g2[g2.length - 1].n === 'Sin nada pendiente' && !g2[g2.length - 1].necesita, '3 · lo viejo que Alma aún no nombró y no necesita nada va en «Sin nada pendiente», al final');
gente.pop();
ok(g.map((x) => x.n).join(' > ') === 'El código de la puerta no abre > Pide factura de noviembre > Por ordenar > Llega sin pendientes hoy', '3 · urgente arriba, luego por urgencia, «Por ordenar» y al final lo que no necesita nada: ' + g.map((x) => x.n).join(' > '));
ok(g[1].personas.join(',') === 'e,b', '3 · dentro del momento, lo más urgente primero');
const filas = { 'p:viejo': { persona: 'p:viejo', convs: ['c7', 'c8'], momento: 'Pregunta por estacionamiento', necesita: true, urgencia: 3, ts: 1 }, 'x': { persona: 'x', convs: ['c8'], momento: 'El código de la puerta no abre', necesita: true, urgencia: 1, ts: 2 } };
const una = [P({ id: 'p:nuevo', convs: [{ conv_id: 'c7' }, { conv_id: 'c8' }] })];
C.momentosPoner_(una, filas);
ok(una[0].momento.n === 'El código de la puerta no abre', '3 · una persona con dos conversaciones queda en un solo momento: el más urgente');
const vieja = [P({ id: 'p:v', convs: [{ conv_id: 'c9' }] })];
C.momentosPoner_(vieja, { 'p:v': { persona: 'p:v', convs: ['c9'], momento: 'Escalado sin solución definida', necesita: true, urgencia: 1, ts: 3 } });
ok(vieja[0].momento.n === 'Por ordenar' && !vieja[0].momento.ia, '3 · un nombre guardado que las reglas de hoy rechazan no se muestra: va a «Por ordenar»');
ok(C.momDecidir_(P(), { momento: 'Urgente', necesita: true, urgencia: 2 }, { momento: 'Escalado, equipo revisando' }).momento === '', '3 · tampoco se hereda de la pasada anterior');

/* 4 · la pasada y la bandeja */
ok(/momentosPasada_\(\);/.test((COD.match(/function aprender\(\) \{[\s\S]*?\n\}/) || [''])[0]), '4 · la pasada corre desde aprender() (sin disparador nuevo)');
ok(!/newTrigger/.test(MOM), '4 · momentos.js no crea disparadores');
const pas = (MOM.match(/function momentosPasada_\(o\) \{[\s\S]*?\n\}/) || [''])[0];
ok(/MOM_HORAS_\[0\]/.test(pas) && /MOM_TOPE_DIA_/.test(pas) && /f\.firma !== momFirma_\(p\)/.test(pas) && /MOM_LOTE_/.test(pas), '4 · de 7 a 22, con tope diario, solo lo que cambió y en un lote');
const poner = (MOM.match(/function momentosPoner_\([\s\S]*?\n\}/) || [''])[0];
ok(!/claude_|momPreguntar_/.test(poner) && /momentosPoner_\(ps\)/.test(BAN), '4 · abrir la bandeja lee lo guardado (momentosPoner_), nunca llama a la IA');
ok(/momPreguntar_: 'Bandeja · momentos de la conversación'/.test(COD) && /MOM_FUNCION_ = 'Bandeja · momentos de la conversación'/.test(MOM), '4 · su costo se cuenta aparte en IA_USO');
ok(/resumen|último|razón/.test(MOM) && !/bandejaHilo_|hiloConv_/.test(MOM), '4 · usa lo guardado (último mensaje, razón, señales), nunca el hilo completo');

/* 5 · el abanico */
const hoy = Date.parse('2026-11-27T06:00:00Z');
const pers = [
  P({ id: 'u1', nombre: 'Tomás Ibarra', ultimo_canal: 'booking', momento: { n: 'El código no abre', necesita: true, urg: 1, ia: true } }),
  P({ id: 'dec', nombre: 'Gabriel Fuentes', decision: { id: 'd' }, momento: { n: 'Pide descuento por 10 noches', necesita: true, urg: 2, ia: true } }),
  P({ id: 'o1', nombre: 'Carla', momento: { n: 'No le llegó el código', necesita: true, urg: 2, ia: true } }),
  P({ id: 'n1', nombre: 'Nadie', momento: { n: 'Llega sin pendientes', necesita: false, urg: 4, ia: true } })
];
const temas = [{ id: 'tm1', nombre: 'Cupos de Google', esfera: 'Finanzas', ult: '2026-11-27T11:05:00Z', n: 6 }, { id: 'tm0', nombre: 'Viejo', esfera: 'Propósito', ult: '2026-11-20T11:05:00Z', n: 9 }];
const b = C.momRelevantes_(pers, temas, hoy);
ok(b[0].id === 'u1' && b[0].rojo && b[0].anillo === 1 && b[1].id === 'dec' && b[1].decision && b[1].anillo === 1, '5 · cerca: la urgente con punto rojo y la que espera tu decisión');
ok(b.some((x) => x.tipo === 'tema' && x.id === 'tm1' && x.anillo === 2) && !b.some((x) => x.id === 'tm0'), '5 · afuera: los temas que tocaste hoy (no los de otros días)');
ok(!b.some((x) => x.id === 'n1') && b.length <= 7 && b[0].nombre === 'Tomás' && b[0].ini === 'TI', '5 · lo que no necesita nada no entra; máximo 7; solo el nombre de pila e iniciales');

/* 6 · robots y API */
ok(/case 'momentos_hoy': return json_\(momentosHoyRobot_\(\{\}\)\)/.test(COD) && /case 'momentos_pasar': return json_\(momentosHoyRobot_\(\{ pasar: true \}\)\)/.test(COD), '6 · robots momentos_hoy (solo lectura) y momentos_pasar');
ok(/case 'relevantes': return bandejaRelevantes_\(q\)/.test(BAN) && /c\.put\(k, JSON\.stringify\(out\), 60\)/.test(BAN), '6 · la bandeja tiene «relevantes» con caché de 1 min');
process.exit(fallo);
