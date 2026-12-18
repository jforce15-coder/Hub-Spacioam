/* Esfera › Tema (#1102 T2) y la reclasificación de noche (T6), con dobles (sin Google ni IA). Juan, 27-nov-2026:
   microtema = el Tema que Alma ya lleva (sin «Sueltos»); dentro de cada esfera, lo de hoy arriba por hora y debajo el tema
   con más mensajes; cada mensaje de Alma dice «esfera · tema»; Alma reclasifica de noche sin borrar nada. Revisa que:
   1. chatTemasDe_ arma los temas del chat (esfera del mensaje más reciente, cuántos, el último y lo último de Alma) y deja
      fuera lo que no tiene nombre; chatPagina_ filtra por tema; opHilo pasa tema y temas;
   2. SAChat.ordenTemas: hoy arriba (lo más nuevo primero), luego el que más mensajes tiene, en sus 6 esferas;
   3. el chat (sa-chat.js e index.html) dice «Esfera · tema» y la respuesta de opEnviar trae tema_nombre;
   4. la reclasificación (torPlan_): nunca junta un tema consigo mismo ni con uno que también se va; liga solo a proyectos
      y equipos que existen; «quedar» no hace nada; corre de noche desde aprender() con tope; solo nombres a la IA;
   5. nunca borra: deja «Alma lo movió de A a B», se deshace (solo el principal) y el robot temas_movidos solo lee;
   6. Conversaciones (alma/conversaciones.html) tiene las dos pestañas, el buscador, la vista B y escribe en el tema
      elegido (orbita = su id).
   node .github/temas-vista.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
const DIR = process.argv[2] ? path.resolve(process.argv[2]) : path.join(RAIZ, 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const CHAT = leer('chat.js'), TOR = leer('temasorden.js'), MOM = leer('momentos.js'), COD = leer('Código.js'), BAN = leer('bandejaunica.js');
const caja = { console, JSON, Math, Date, String, Number, Object, Array, isNaN, USOM_ESFERAS_: ['Propósito', 'Relaciones', 'Finanzas', 'Health', 'Comunidad', 'Esencia'], tvConLinea_: (x) => x, CFG: { TZ: 'America/Guatemala' } };
vm.createContext(caja); vm.runInContext(leer('proyectoruta.js'), caja); vm.runInContext(leer('chatdicho.js'), caja); vm.runInContext(CHAT, caja); vm.runInContext(MOM, caja); vm.runInContext(TOR, caja);

/* 1 · los temas del chat */
const filas = [
  { id: 'o1', ts: '2026-11-26T10:00:00.000Z', de: 'yo', texto: 'Bájalo a 70 %', tema: 'tmA', esfera: '' },
  { id: 'o2', ts: '2026-11-26T10:01:00.000Z', de: 'alma', texto: 'Vamos en 78 % del cupo. [[tema: tmA]]', tema: 'tmA', esfera: 'Finanzas' },
  { id: 'o3', ts: '2026-11-27T09:00:00.000Z', de: 'alma', texto: 'Listo', tema: 'tmB', esfera: 'proposito' },
  { id: 'o4', ts: '2026-11-27T09:01:00.000Z', de: 'alma', texto: 'Sin nombre', tema: 'tmZ', esfera: 'Finanzas' },
  { id: 'o5', ts: '2026-11-27T09:02:00.000Z', de: 'yo', texto: 'Hola', tema: '', esfera: '' }
];
const T = caja.chatTemasDe_(filas, { tmA: 'Cupos de Google', tmB: 'Llegadas de mañana' });
ok(T.length === 2 && T[0].id === 'tmA' && T[0].n === 2 && T[0].esfera === 'Finanzas' && T[0].ult === '2026-11-26T10:01:00.000Z', '1 · cada tema con su esfera, cuántos mensajes y el último');
ok(T[0].texto === 'Vamos en 78 % del cupo.' && T[1].esfera === 'Propósito', '1 · lo último de Alma, sin la etiqueta [[tema]]; «proposito» → Propósito');
ok(!T.some((t) => t.id === 'tmZ'), '1 · un tema sin nombre no se lista');
const pg = caja.chatPagina_(filas, { tema: 'tmA' });
ok(pg.mensajes.length === 2 && pg.mensajes.every((m) => m.tema === 'tmA'), '1 · chatPagina_ filtra por tema');
ok(/'tema', 'temas'\]/.test(fs.readFileSync(path.join(RAIZ, 'js', 'alma-client.js'), 'utf8')), '1 · ALMA.opHilo pasa tema y temas');
ok(/if \(b\.temas\) \{ try \{ out\.temas = chatTemasDe_\(filas, nom\)/.test(CHAT) && /m\.tema_nombre = nom\[m\.tema\]/.test(CHAT), '1 · opHilo trae los temas y el nombre del tema de cada mensaje');

/* 2 · el orden dentro de cada esfera */
global.window = undefined;
const SAChat = require(path.join(RAIZ, 'js', 'sa-chat.js'));
const ahora = new Date(2026, 10, 27, 15, 0).getTime(), hoyA = new Date(2026, 10, 27, 9, 0).toISOString(), hoyB = new Date(2026, 10, 27, 11, 5).toISOString(), ayer = new Date(2026, 10, 26, 18, 0).toISOString();
const o = SAChat.ordenTemas([
  { id: 'viejoChico', esfera: 'Finanzas', n: 3, ult: ayer }, { id: 'viejoGrande', esfera: 'Finanzas', n: 12, ult: ayer },
  { id: 'hoy9', esfera: 'Finanzas', n: 1, ult: hoyA }, { id: 'hoy11', esfera: 'finanzas', n: 2, ult: hoyB }, { id: 'p', esfera: 'Propósito', n: 1, ult: ayer }
], ahora);
ok(o.Finanzas.map((t) => t.id).join(',') === 'hoy11,hoy9,viejoGrande,viejoChico', '2 · hoy arriba por hora y debajo el que más mensajes tiene: ' + o.Finanzas.map((t) => t.id).join(','));
ok(Object.keys(o).length === 6 && o['Propósito'].length === 1 && o.Esencia.length === 0, '2 · las 6 esferas, cada tema en la suya');

/* 3 · «Esfera · tema» */
const SC = fs.readFileSync(path.join(RAIZ, 'js', 'sa-chat.js'), 'utf8'), HUB = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
ok(/meta\.tema_nombre \|\| meta\.subcategoria/.test(SC) && /tema_nombre: r\.alma\.tema_nombre/.test(SC), '3 · el chat de la roca y Alma aquí dicen «Esfera · tema»');
ok(/subcategoria: m\.tema_nombre \|\| m\.subcategoria/.test(HUB) && /m\.tema_nombre \|\| m\.subcategoria/.test(HUB), '3 · el chat del Hub dice «Esfera · tema»');
ok(/if \(out\.temaChat && alma\) alma\.tema_nombre = out\.temaChat\.nombre;/.test(COD), '3 · la respuesta de opEnviar trae el nombre del tema');

/* 4 · la reclasificación */
const chicos = [{ id: 'c1', nombre: 'Factura luz' }, { id: 'c2', nombre: 'Foto del recibo' }, { id: 'c3', nombre: 'Pintura lobby' }, { id: 'c4', nombre: 'Algo' }];
const temas = [{ id: 'c1', nombre: 'Factura luz' }, { id: 'g1', nombre: 'Pago a proveedores' }, { id: 'c2', nombre: 'Foto del recibo' }];
const proy = [{ id: 'pr1', nombre: 'Remodelación 302' }], eqs = ['Operaciones', 'Finanzas', 'Mantenimiento'];
const plan = caja.torPlan_(caja.torLeerRespuesta_('[{"i":1,"accion":"juntar","a":"1"},{"i":2,"accion":"juntar","a":"2"},{"i":1,"accion":"juntar","a":"2"},{"i":3,"accion":"equipo","a":"mantenimiento"},{"i":4,"accion":"proyecto","a":"9"},{"i":2,"accion":"quedar"}]'), chicos, temas, proy, eqs);
ok(plan.length === 3 && plan[0].de.id === 'c2' && plan[0].a.id === 'g1' && plan[1].de.id === 'c1' && plan[1].a.id === 'g1' && plan.filter((x) => x.de.id === 'c1').length === 1, '4 · junta con otro tema, nunca consigo mismo ni dos veces el mismo: ' + JSON.stringify(plan.map((x) => [x.tipo, x.de.id, x.a.id])));
ok(plan[2].tipo === 'equipo' && plan[2].a.nombre === 'Mantenimiento' && !plan.some((x) => x.tipo === 'proyecto'), '4 · se liga a un equipo de Alma que existe; un proyecto que no existe no');
ok(caja.torPlan_(caja.torLeerRespuesta_('[{"i":1,"accion":"juntar","a":"3"},{"i":2,"accion":"juntar","a":"2"}]'), chicos, temas, proy, eqs).map((x) => x.de.id).join() === 'c2', '4 · no junta con un tema que también se va');
ok(caja.torLeerRespuesta_('[{"i":1,"accion":"borrar"}]').length === 0, '4 · una acción que no existe (borrar) se ignora');
ok(/torSiToca_\(\);/.test((COD.match(/function aprender\(\) \{[\s\S]*?\n\}/) || [''])[0]) && !/newTrigger/.test(TOR) && /TOR_HORAS_ = \[1, 5\]/.test(TOR) && /TOR_TOPE_DIA_ = 1/.test(TOR), '4 · de noche, desde aprender() (sin disparador nuevo) y con tope diario');
const preg = (TOR.match(/function torPreguntar_\([\s\S]*?\n\}/) || [''])[0];
ok(/x\.nombre/.test(preg) && !/\.texto\b|temaHilo_|opFilas_/.test(preg), '4 · a la IA solo van nombres, nunca textos');

/* 5 · nunca borra */
ok(!/deleteRow|deleteRows|clearContent/.test(TOR), '5 · temasorden.js no borra filas');
ok(/Alma lo movió de «/.test(TOR) && /if \(mov\[m\.id\]\) m\.movido = mov\[m\.id\]/.test(CHAT), '5 · cada mensaje movido dice «Alma lo movió de A a B»');
ok(/case 'tema_deshacer':[\s\S]{0,140}if \(!q\.principal\)/.test(BAN) && /function torDeshacer_/.test(TOR) && /t\.estado = 'abierto'/.test(TOR), '5 · se deshace (solo el principal) y el tema vuelve a abrirse');
ok(/case 'temas_movidos': return json_\(torRobot_\(body\)\)/.test(COD) && !/appendRow|setValue/.test((TOR.match(/function torRobot_\([\s\S]*?\n\}/) || [''])[0]), '5 · el robot temas_movidos solo lee');

/* 6 · la pantalla */
const CV = fs.readFileSync(path.join(RAIZ, 'alma', 'conversaciones.html'), 'utf8');
ok(/id="buscar"/.test(CV) && /\["ahora", "Ahora"/.test(CV) && /\["tema", "Por tema"/.test(CV), '6 · Conversaciones: un buscador y las pestañas Ahora y Por tema');
ok(/vista"\) === "todas"/.test(CV) && /function pintarTodas\(\)/.test(CV), '6 · la vista B (?vista=todas) mezcla momentos y temas');
ok(/A\.opEnviar\(\{ texto: t, canal: "hub", orbita: S\.tema \}\)/.test(CV), '6 · lo que escribes en un tema va a ese tema (orbita)');
ok(/SAChat\.ordenTemas\(S\.T\)/.test(CV) && /S\.D\.momentos\.forEach/.test(CV), '6 · usa el orden de los temas (SAChat.ordenTemas) y el de los momentos del servidor');
process.exit(fallo);
