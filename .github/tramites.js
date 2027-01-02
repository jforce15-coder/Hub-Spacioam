/* Trámites con paso previo y sus pasos en la isla (Juan, 18-dic-2026; Decisión 124). Con dobles, sin red:
   1. El plan: un paso previo (antecedentes, partida, apostilla, traducción jurada…) se detecta aunque la IA no lo marque y
      SIEMPRE va primero (tramitePasos_ es la única validación); como mucho 3; el texto del plan lo dice.
   2. Los 4: al llegar el pedido, cada previo sale YA como su propia parte (en paralelo con el Coordinador, que todavía
      planea); el plan del Coordinador se suma sin repetirlo; si el pedido se retoma, el previo sin terminar vuelve.
   3. Cada paso con su estado (tramiteVista_, la única): Los 4 · te toca · listo · atorado; «te toca» se avisa una vez.
   4. La isla: progresoEtapa_ convierte el trámite en su etapa («Te toca a ti» es la espera de Juan) y se fija igual.
   5. Estático: el plan aprobado lanza los previos, el aviso trae Abrir · Más tarde · Ya lo hice, el tic revisa los trámites.
   6. Un trámite pedido por voz o chat se TRAMITA (18-dic-2026: Los 4 solo buscaron y cerraron «hecho»): va por el mismo
      flujo que «Empezar», el plan sin Navegador vuelve y, con «necesito», el pedido espera a Juan («Te toca a ti»).
   node .github/tramites.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const T0 = 1766000000000;

const props = {}, avisos = [];
const ctx = { console, JSON, String, Number, Object, Array, RegExp, Date, Math, isFinite, Error, encodeURIComponent, decodeURIComponent,
  CFG: { TZ: 'America/Guatemala', MODELO_CLASIFICADOR: 'chico' },
  Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10), base64EncodeWebSafe: s => Buffer.from(String(s)).toString('base64') },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; }, getProperties: () => Object.assign({}, props) }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put: () => {}, remove: () => {} }) },
  conCandado_: fn => fn() };
vm.createContext(ctx);
['cuatro.js', 'sitioseguro.js', 'tramiteplan.js', 'tramitepasos.js', 'progreso.js', 'avisotexto.js', 'caminos.js', 'cuatrolanzar.js', 'pideclaro.js', 'cuatrooido.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
const c = ctx;

/* 1 · El plan */
const v = c.tramitePasos_([
  { t: 'Abrir la sede electrónica del Ministerio de Justicia', sitio: 'sede.mjusticia.gob.es' },
  { t: 'Pagar la tasa 790 código 026', sitio: 'sede.agenciatributaria.gob.es' },
  { t: 'Pedir los antecedentes penales de Guatemala', sitio: 'antecedentespenales.oj.gob.gt' },
  { t: 'Subir los documentos a la sede', sitio: 'sede.mjusticia.gob.es' },
  { t: 'Sacar la partida de nacimiento', previo: true }]);
ok(v.ok && v.pasos[0].previo && /antecedentes penales/.test(v.pasos[0].t) && v.pasos[1].previo && /partida/.test(v.pasos[1].t), 'los previos van primero: los antecedentes (leído del texto) y la partida (marcada por la IA)');
ok(v.ok && !v.pasos[2].previo && /Abrir la sede/.test(v.pasos[2].t) && v.pasos.length === 5, 'lo demás sigue en su orden después de los previos');
ok(c.tramitePasos_(['Apostillar el título', 'Legalizar la partida', 'Traducción jurada del acta', 'Antecedentes penales de Guatemala', 'Abrir la sede']).pasos.filter(p => p.previo).length === 3, 'como mucho 3 previos');
const txt = c.tramitePlanTexto_(v.pasos);
ok(/^1\. PASO PREVIO \(ya empezó como su propia parte/.test(txt) && !/3\. PASO PREVIO/.test(txt), 'el plan del contexto dice que el previo ya empezó y que no se repite');
const pv = c.tramitePrevios_(v.pasos);
ok(pv.length === 2 && pv[0].i === 0 && pv[0].rol === 'navegador' && pv[1].rol === 'buscador' && pv.every(x => x.objetivo.length <= 160 && /Paso previo/.test(x.objetivo)), 'cada previo es una parte: con página el Navegador, sin ella el Buscador');

/* 2 · Los 4: el previo arranca ya */
const topes = c.cuatroTopesDe_(() => null);
const e = c.cuatroNuevo_(); c.cuatroEncender_(e, T0, topes, 'P');
const pa = c.cuatroPedir_(e, T0, 'Quiero hacer el trámite de la nacionalidad española', 'pagina');
const pp = c.cuatroPreviosPoner_(e, T0, pa.pedido, pv);
const ped = c.cuatroPedido_(e, pa.pedido);
ok(pp.ok && pp.partes === 2 && ped.plan.solo_previos && ped.plan.partes.every(x => x.previo != null), 'al llegar el pedido, los 2 previos ya son partes del plan');
ok(e.agentes.navegador.pedido === pa.pedido && e.agentes.navegador.estado === 'trabajando' && e.agentes.buscador.pedido === pa.pedido && e.agentes.coordinador.estado === 'trabajando', 'el Navegador y el Buscador trabajan los previos mientras el Coordinador planea (en paralelo)');
ok(c.cuatroArrancarToca_(e, T0 + 1000) === true, 'el Coordinador sigue arrancando ya: los previos no le quitan su primer turno');
const pl = c.cuatroPlanPoner_(e, T0 + 2000, pa.pedido, { texto: 'La nacionalidad en la sede', camino: 'navegador', partes: [
  { rol: 'navegador', objetivo: 'Pedir los antecedentes penales de Guatemala' },
  { rol: 'revisor', objetivo: 'Revisar la lista de documentos de la nacionalidad en la sede oficial' }] });
ok(pl.ok && ped.plan.partes.length === 3 && !ped.plan.solo_previos && ped.plan.texto === 'La nacionalidad en la sede', 'el plan del Coordinador se suma a los previos y el previo repetido no entra dos veces');
ok(!c.cuatroPlanPoner_(e, T0 + 3000, pa.pedido, { texto: 'otra', partes: [{ rol: 'buscador', objetivo: 'algo más del trámite de nacionalidad' }] }).ok, 'un segundo plan se niega como antes (para algo más, repartir)');

/* 3 · Cada paso con su estado */
c.tramiteGuardar_({ id: pa.pedido, que: 'Quiero hacer el trámite de la nacionalidad española', pasos: v.pasos, creado: Date.now(), hechos: {} });
const tr = () => c.tramiteCargar_(pa.pedido);
ok(JSON.parse(props.TRAMITEP_IDX).indexOf(pa.pedido) >= 0 && c.tramitesTodos_().length === 1, 'el trámite queda en su índice (no se leen todas las propiedades en cada vuelta)');
let vi = c.tramiteVista_(tr(), ped, e.agentes);
ok(vi.estado === 'los4' && vi.pasos.every(p => p.estado === 'los4') && vi.total === 5 && vi.id === 'tr:' + pa.pedido, 'al empezar: todo lo tienen Los 4');
/* 3b · Sin ningún aparato con Alma abierta (Decisión 083, punto 7): fijo en la isla dice qué falta, sin «te toca» ni otro aviso */
const ag1 = (nadie, otro) => { const a = JSON.parse(JSON.stringify(e.agentes)); Object.keys(a).forEach(r => { if (a[r].pedido === pa.pedido) { a[r].estado = otro && r === 'buscador' ? 'trabajando' : 'durmiendo'; a[r].espera = { que: 'pagina', ref: 'q1', nadie: nadie }; } }); return a; };
const dice = (a) => c.progresoEtapa_({}, { tramite: c.tramiteVista_(tr(), ped, a) }, T0).frase;
ok(dice(ag1(T0)) === 'Abre Alma en tu iPhone o iPad y sigo solo', 'sin Alma abierta: el trámite fijo dice «Abre Alma en tu iPhone o iPad y sigo solo»');
const vn = c.tramiteVista_(tr(), ped, ag1(T0)); ok(vn.estado === 'los4' && !vn.te_toca && c.tramiteAvisoToca_(tr(), vn) === null, '…y sigue siendo de Los 4: no sale un segundo aviso además de «Los 4 te esperan»');
ok(dice(ag1(0)) === vn.pasos[0].t && dice(ag1(T0, true)) === vn.pasos[0].t, 'si espera una página que sí se abre, o si otro del trámite trabaja, dice su paso');
c.sesHayAparato_ = () => true; ok(dice(ag1(T0)) === vn.pasos[0].t, 'al abrir Alma vuelve a decir su paso'); delete c.sesHayAparato_;
c.cuatroEsperar_(e, T0 + 4000, 'navegador', { que: 'persona', ref: '', nota: 'Entra con tu cuenta en la página de antecedentes y avísame' });
vi = c.tramiteVista_(tr(), ped, e.agentes);
ok(vi.estado === 'te_toca' && vi.pasos[0].estado === 'te_toca' && vi.pasos[0].rol === 'navegador' && /Entra con tu cuenta/.test(vi.te_toca.porque) && vi.te_toca.abrir === 'https://antecedentespenales.oj.gob.gt', 'el Navegador espera a Juan en el previo: «te toca» con el porqué y la página oficial');
const av1 = c.tramiteAvisoToca_(tr(), vi);
const t1 = tr(); t1.avisado[av1.clave] = T0; c.tramiteGuardar_(t1);
ok(av1 && av1.i === 0 && c.tramiteAvisoToca_(tr(), vi) === null, 'el «te toca» se avisa una sola vez');
e.agentes.navegador.estado = 'trabajando'; e.agentes.navegador.espera = null;
c.cuatroTerminar_(e, T0 + 5000, 'navegador', { hecho: 'Antecedentes listos para pagar' });
vi = c.tramiteVista_(tr(), ped, e.agentes);
ok(vi.pasos[0].estado === 'listo', 'parte terminada y sin nada de Juan: el previo queda listo');
c.cuatroTrabar_(e, T0 + 6000, 'buscador', 'La página de la partida no abre', '');
vi = c.tramiteVista_(tr(), ped, e.agentes);
ok(vi.pasos[1].estado === 'atorado' && vi.estado === 'atorado', 'el Buscador se trabó en la partida: ese previo está atorado');
ok(/no abre/.test(vi.pasos[1].porque), 'el paso atorado dice por qué (la nota del agente trabado)');
const t2 = tr(); t2.hechos[1] = T0; c.tramiteGuardar_(t2);
vi = c.tramiteVista_(tr(), ped, e.agentes);
ok(vi.pasos[1].estado === 'listo', '«Ya lo hice» deja listo el paso');
const cerrado = JSON.parse(JSON.stringify(ped)); cerrado.estado = 'hecho';
vi = c.tramiteVista_(tr(), cerrado, {});
ok(vi.pasos[2].estado === 'listo' && vi.pasos[3].estado === 'te_toca' && vi.te_toca.i === 3 && /Paga tú/.test(vi.te_toca.porque), 'Los 4 terminaron: lo suyo listo y el pago de la tasa le toca a Juan');
const sinPrevio = JSON.parse(JSON.stringify(tr())); sinPrevio.hechos = {};
ok(c.tramiteVista_(sinPrevio, cerrado, {}).pasos[3].estado !== 'te_toca', 'con un previo sin terminar, el pago no le toca todavía');
const trabado = JSON.parse(JSON.stringify(ped)); trabado.estado = 'trabado';
ok(c.tramiteVista_(tr(), trabado, {}).estado === 'atorado', 'el pedido se cerró trabado: el trámite está atorado');
ok(c.tramiteVista_(tr(), trabado, {}).pasos.filter(p => p.estado === 'atorado').every(p => p.porque === 'Se detuvo: Los 4 lo retoman'), 'atorado sin nota del agente: «Se detuvo: Los 4 lo retoman»');
const cancel = JSON.parse(JSON.stringify(ped)); cancel.estado = 'cancelado';
ok(c.tramiteVista_(tr(), cancel, {}).cancelado === true, 'cancelado: el trámite ya no sale');
ok(c.tramiteDeAviso_('tr:' + pa.pedido + ':3').paso === 3 && c.tramiteDeAviso_('av123') === null, 'el aviso lleva su trámite y su paso en el id');

/* 2b · Retomar sin plan: el previo sin terminar vuelve a salir; el terminado no */
c.cuatroAPendiente_(e, T0 + 7000, ped, 'se retoma', '');
ok(!ped.plan && ped.plan_antes && ped.previos.length === 2, 'retomar guarda el plan aparte y recuerda los previos');
ped.estado = 'en_curso'; c.cuatroEncargar_(e, T0 + 7100, { pedido: ped.id, rol: 'coordinador', objetivo: ped.objetivo, creado: T0 + 7100 });
c.cuatroPlanPoner_(e, T0 + 7200, ped.id, { texto: 'Otra vez', camino: 'navegador', partes: [{ rol: 'revisor', objetivo: 'Revisar la lista de documentos de la nacionalidad en la sede oficial' }] });
ok(ped.plan.partes.filter(x => x.previo === 1).length === 1 && !ped.plan.partes.some(x => x.previo === 0), 'al planear otra vez: vuelve el previo trabado y no el que ya estaba hecho');

/* 4 · La isla */
const vt = c.tramiteVista_(tr(), cerrado, {});
const et = c.progresoEtapa_({}, { tramite: vt }, T0);
ok(et.tono === 'decision' && et.t === 'Te toca a ti' && et.k === 'decision' && /Pagar la tasa/.test(et.frase), 'la etapa del trámite: «Te toca a ti» es la espera de Juan (la Actividad en vivo alerta)');
const ea = c.progresoEtapa_({}, { tramite: { estado: 'los4', total: 5, hechos: 2, ahora: 2, pasos: v.pasos, que: 'x' } }, T0);
ok(ea.tono === 'curso' && ea.t === 'Paso 3 de 5' && ea.n === 2, 'en curso: «Paso 3 de 5» y la línea avanza con los pasos listos');
/* 4b · La línea del trámite (Juan, 18-dic-2026: los pasos al estilo de Progreso; 29-dic-2026: «B · Línea de pasos», la isla se ensancha) */
const R4 = ['coordinador', 'buscador', 'navegador', 'revisor'];
ok(vt.pasos.every(p => R4.indexOf(p.rol) >= 0), 'todo paso de tramiteVista_ trae su rol de Los 4 (la línea dibuja su mini universo)');
ok(c.tramitePasoRol_({ previo: true, sitio: 'x.gob.gt', i: 9 }, null) === 'navegador' && c.tramitePasoRol_({ previo: true, i: 9 }, null) === 'buscador'
  && c.tramitePasoRol_({ ag: 'revisor', previo: true }, null) === 'revisor' && c.tramitePasoRol_({ t: 'Pensar' }, null) === 'coordinador'
  && c.tramitePasoRol_({ previo: true, i: 1 }, { plan: { partes: [{ previo: 1, rol: 'revisor' }] } }) === 'revisor', 'el rol: el agente que espera · su parte del plan · página oficial → Navegador · previo sin página → Buscador');
ok(vt.te_toca.rol === '' && vt.pasos.every(p => p.ag === ''), 'te_toca.rol (y ag) sigue siendo solo el del agente que espera (la clave del aviso no cambia)');
const pi = c.progresoPasosIsla_(vt);
ok(pi.length === 5 && pi[3].e === 't' && pi[0].e === 'l' && pi.every(p => R4.indexOf(p.r) >= 0 && typeof p.t === 'string' && p.t.length <= 34 && 'lw4ta'.indexOf(p.e) >= 0), 'la línea para la isla: una letra por estado y su rol y el paso en 34 letras o menos (la Actividad pesa poco)');
ok(c.progresoTramiteTrabaja_([{ estado: 'listo' }, { estado: 'los4' }, { estado: 'los4' }]) === 1 && c.progresoTramiteTrabaja_([{ estado: 'listo' }, { estado: 'atorado' }, { estado: 'los4' }]) === -1 && c.progresoTramiteTrabaja_([{ estado: 'te_toca' }, { estado: 'los4' }]) === -1, 'el que trabaja: el primero de Los 4; tras un «te toca» o un atorado, nadie (lo decide el Hub)');
const doce = { ahora: 11, pasos: Array.from({ length: 12 }, (_, i) => ({ t: 'Paso ' + i, estado: i < 11 ? 'listo' : 'los4', rol: 'navegador' })) };
const pi12 = c.progresoPasosIsla_(doce);
ok(pi12.length === 8 && pi12[7].e === 'w' && pi12.slice(0, 7).every(p => p.e === 'l'), 'con 12 pasos van 8, los que rodean al de ahora (el que trabaja, al final)');
ok(c.progresoFijar_({ id: 'tr:' + pa.pedido }).ok && JSON.parse(props.PROGRESO_FIJADOS)[0].id === 'tr:' + pa.pedido, 'un trámite se fija en la isla con el mismo botón (progreso_fijar)');
ok(c.progresoFijar_({ id: 'tr:' + pa.pedido, fijar: false }).ok && JSON.parse(props.PROGRESO_FIJADOS).length === 0, 'y se quita igual');
const at = c.avisoTexto_('tramite_te_toca', { titulo: 'Nacionalidad española', paso: 'Pagar la tasa 790', que: 'Paga tú: Los 4 nunca pagan', sitio: 'sede.agenciatributaria.gob.es' });
ok(/te toca a ti/.test(at.texto) && at.datos.length === 3 && at.titulo === 'Te toca a ti', 'el aviso dice qué paso, qué hace Juan y dónde');

/* 5 · Estático */
const CL = leer('cuatrolanzar.js'), MJ = leer('mensajes.js'), PR = leer('progreso.js'), CU = leer('cuatro.js');
ok(/cuatroPreviosPoner_\(e, ahora, p\.pedido, opc\.previos\)/.test(CL), 'los previos salen en el mismo candado que el pedido (lo de «Empezar» se prueba con dobles en el 6)');
ok(/tramiteGuardar_\(\{ id: r\.pedido/.test(CL), 'el trámite guarda sus pasos al empezar');
ok(/tramite_te_toca: \[\{ texto: 'Abrir', ir: true, recomendada: true \}, MENSAJE_LUEGO_, \{ texto: 'Ya lo hice' \}\]/.test(MJ) && /tramiteYaLoHice_\(adm, tram\.pedido, tram\.paso\)/.test(MJ), 'el aviso trae Abrir · Más tarde · Ya lo hice y «Ya lo hice» pasa por tramiteYaLoHice_');
ok(/tramitesRevisar_\(\); \} catch \(e2\)/.test(CL), 'cada tic de Los 4 revisa los trámites (el aviso sale aunque nadie mire)');
ok(/tramitesRevisar_\(\) : \[\]/.test(PR) && /if \(h\.tramite\)/.test(PR), 'progreso_lista incluye los trámites y su etapa sale de progresoEtapa_');
ok(/!\(ped && ped\.plan && !ped\.plan\.solo_previos\)/.test(CL) && /b\.tramite_ya && typeof tramiteYaApi_/.test(CU) && /out\.tramites = tramitesRevisar_\(\)/.test(CU), 'sin el plan del Coordinador no se reparte; la app pide los trámites y dice «Ya lo hice» por cuatro');

/* 6 · Un trámite por voz o chat se tramita (18-dic-2026; Ronda 1 del Consejo) */
const SI = ['Renueva mi DPI', 'Renuévame el pasaporte', 'Búscame la página y tramita los antecedentes', 'Investiga y luego tramita mi visa', 'Dile a Los 4 que tramítame los antecedentes policíacos hoy', 'saca mi certificado de nacimiento', 'Pide los antecedentes penales de Guatemala'];
const NO = ['¿Qué documentos piden para los antecedentes penales?', '¿Ya llegaron los antecedentes de Pilar?', 'Resume el correo del certificado de nacimiento', 'Dime qué necesito para renovar el pasaporte',
  'Pide a Recepción Brunelo el permiso de la piscina', 'Pídele al huésped una copia de su pasaporte', 'Saca una copia del acta de entrega', 'Ponle en el calendario la cita de la apostilla',
  '¿Cómo va el trámite de la nacionalidad?', 'Saca el certificado SSL del hub', 'Pide la licencia de Adobe', 'saca la basura', 'Busca 3 restaurantes cerca de Mónaco'];
const falSi = SI.filter(t => !c.caminoEsTramite_(t)), falNo = NO.filter(t => c.caminoEsTramite_(t));
ok(!falSi.length, 'son trámites (una orden de tramitar gana aunque diga busca o investiga): ' + (falSi.join(' | ') || 'todos'));
ok(!falNo.length, 'no son trámites (preguntas, resúmenes, pedidos a otra persona, copias, SSL, software, la basura): ' + (falNo.join(' | ') || 'ninguno'));
const sg = c.caminoPlan_('tramítame los antecedentes policíacos');
ok(sg.camino === 'navegador' && sg.tramite === true, 'el camino sugerido de un trámite es el Navegador, no el Buscador');
const soloBusca = { texto: 'Buscar los requisitos de los antecedentes', camino: 'navegador', partes: [{ rol: 'buscador', objetivo: 'Buscar los requisitos y el costo de los antecedentes' }] };
ok(!c.caminoRevisar_(soloBusca, {}, sg).ok && /Navegador/.test(c.caminoRevisar_(soloBusca, {}, sg).error) && !c.caminoRevisar_(soloBusca, { tramite: 1 }, c.caminoPlan_('lo de Juan')).ok, 'un plan de trámite sin parte del Navegador vuelve (también con el pedido marcado como trámite)');
ok(c.caminoRevisar_({ texto: 'Abrir la página oficial de antecedentes', camino: 'navegador', partes: [{ rol: 'navegador', objetivo: 'Abrir la página oficial de antecedentes y llegar hasta el pago' }] }, {}, sg).ok
  && c.caminoRevisar_({ texto: 'Revisar lo que ya avanzó el previo', camino: 'navegador', partes: [{ rol: 'revisor', objetivo: 'Revisar que el previo llegue al pago' }] }, { tramite: 1, plan: { partes: [{ rol: 'navegador', previo: 0 }] } }, sg).ok, 'con la parte del Navegador (o su previo ya en marcha), pasa');

/* Voz, chat y «Empezar»: el mismo flujo, con dobles */
const lanzados = [], conReal = c.cuatroCon_, lanzarReal = c.cuatroLanzarPedido_;
let vivos = [];
c.cuatroCon_ = () => ({ estado: { pedidos: vivos, agentes: c.cuatroNuevo_().agentes } });
c.cuatroLanzarPedido_ = (adm, obj, origen, opc) => { lanzados.push({ obj, origen, opc: opc || {} }); return { ok: true, pedido: 'c4pvoz-' + lanzados.length }; };
c.esAdminPrincipal_ = () => true;
const rv = c.cuatroPedidoYa_({ nombre: 'P' }, 'Dile a los cuatro fantásticos que tramitemos los antecedentes policíacos el día de hoy', 'llamada');
const lv = lanzados[0] || { opc: {} };
ok(rv.ok && lv.opc.tramite === true && /TRÁMITE/.test(lv.opc.contexto) && /página oficial/.test(lv.opc.contexto) && /Te toca a ti/.test(rv.dice), 'por voz: sale como trámite (página oficial, «Te toca a ti»), no como búsqueda');
ok(lv.opc.previos.length === 1 && lv.opc.previos[0].rol === 'navegador' && /Abre la página oficial/.test(lv.opc.previos[0].objetivo) && c.tramiteCargar_('c4pvoz-1').pasos[0].previo === true, 'por voz: el previo (antecedentes) sale ya como parte del Navegador y queda en los pasos de la isla');
const rc = c.cuatroHerramienta_({ nombre: 'P' }, { accion: 'pedir', objetivo: 'Saca mi certificado de antecedentes penales', especialista: 'gestor-tramites' });
ok(rc.ok && lanzados[1] && lanzados[1].opc.tramite === true && lanzados[1].origen === 'chat' && lanzados[1].opc.especialista === 'gestor-tramites', 'por chat (los_4 pedir): el mismo flujo de trámite, con el especialista que Alma eligió');
c.cuatroHerramienta_({ nombre: 'P' }, { accion: 'pedir', objetivo: 'Busca 3 restaurantes buenos cerca de Mónaco' });
ok(lanzados[2] && !lanzados[2].opc.tramite, 'lo que no es trámite sale como siempre');
const rp = c.cuatroPaginaPedir_({ nombre: 'P' }, { modo: 'tarea', que: 'Quiero hacer el trámite de la nacionalidad española', pasos: [{ t: 'Abrir la sede', sitio: 'sede.mjusticia.gob.es' }, { t: 'Pedir los antecedentes penales de Guatemala', sitio: 'antecedentespenales.oj.gob.gt' }] });
ok(rp.ok && lanzados[3].opc.tramite === true && lanzados[3].opc.previos.length === 1 && lanzados[3].opc.previos[0].i === 0 && c.tramiteCargar_('c4pvoz-4'), '«Empezar» pasa por el mismo lanzamiento: previos, marca de trámite y pasos guardados');
vivos = [{ id: 'c4pviejo', objetivo: 'tramitemos los antecedentes policíacos el día de hoy', creado: T0 - 5 * 3600000, estado: 'en_curso' }];
const rr = c.cuatroPedidoYa_({ nombre: 'P' }, 'Dile a Los 4 que tramitemos los antecedentes policíacos el día de hoy', 'llamada');
ok(rr.ok && rr.ya && rr.pedido === 'c4pviejo' && lanzados.length === 4 && /^Ya lo tienen/.test(rr.dice), 'un trámite repetido horas después no se lanza otra vez: «Ya lo tienen…»');
c.cuatroCon_ = conReal; c.cuatroLanzarPedido_ = lanzarReal;

/* «necesito»: el trámite espera a Juan, no cierra «hecho» */
const nuevo = (obj, tram) => { const ex = c.cuatroNuevo_(); c.cuatroEncender_(ex, T0, topes, 'P'); const px = c.cuatroPedir_(ex, T0, obj, 'llamada', tram ? { tramite: true } : {}); return { ex, id: px.pedido, pd: c.cuatroPedido_(ex, px.pedido) }; };
const A = nuevo('Tramitar los antecedentes policíacos', true);
c.tramiteGuardar_({ id: A.id, que: 'Tramitar los antecedentes policíacos', pasos: [{ t: 'Tramitar los antecedentes policíacos' }], creado: Date.now(), hechos: {} });
const sinPag = c.cuatroLAccion_(A.ex, T0 + 500, 'coordinador', 'terminar', { hecho: 'Encontré los requisitos' }, A.id);
ok(sinPag.ok === false && /página oficial/.test(sinPag.error) && A.pd.estado === 'en_curso', 'un trámite sin un paso de página del Navegador no se cierra «hecho»');
c.cuatroTramitePagina_(A.pd, T0 + 600, 'https://antecedentespenales.oj.gob.gt/solicitud');
const tA = c.cuatroLAccion_(A.ex, T0 + 1000, 'coordinador', 'terminar', { hecho: 'Llegué a la página oficial', necesito: 'Entra con tu usuario y contraseña del portal' }, A.id);
ok(tA.r && tA.r.ok && tA.fin && tA.afuera.tipo === 'necesito' && A.pd.estado === 'en_curso' && A.ex.agentes.coordinador.espera.ref === 'necesito-' + A.id && A.ex.agentes.coordinador.nota === 'Te toca a ti: Entra con tu cuenta', '«necesito» con «contraseña»: no cierra; el Coordinador espera a Juan con un texto fijo («Entra con tu cuenta»)');
const vA = c.tramiteVista_(c.tramiteCargar_(A.id), A.pd, A.ex.agentes);
ok(vA.estado === 'te_toca' && vA.te_toca.rol === 'coordinador' && vA.te_toca.abrir === 'https://antecedentespenales.oj.gob.gt', 'la isla dice «Te toca a ti» y «Abrir» lleva a la página que abrió el Navegador');
ok(c.tramiteVista_(c.tramiteCargar_(A.id), Object.assign({}, A.pd, { sitio: '' }), A.ex.agentes).te_toca.abrir === c.TRAMITE_ABRIR_LOS4_, 'sin página conocida, «Abrir» va a Los 4 (nunca vacío)');
/* Cede su lugar: un segundo pedido entra mientras el primero espera */
const p2 = c.cuatroPedir_(A.ex, T0 + 2000, 'Busca 3 restaurantes cerca de Mónaco', 'chat');
c.cuatroOcupar_(A.ex, T0 + 2100);
ok(A.pd.aparte && A.pd.aparte.espera && A.ex.agentes.coordinador.pedido === p2.pedido && A.ex.agentes.coordinador.estado === 'trabajando', 'el trámite que espera a Juan cede su lugar: el segundo pedido no se queda en la cola');
ok(c.cuatroNecesitoListo_(A.ex, T0 + 3000).como === 'vuelve' && A.ex.cola[0].pedido === A.id, '«Ya lo hice» con el trámite apartado: vuelve al frente de la cola');
c.cuatroTerminar_(A.ex, T0 + 4000, 'coordinador', { hecho: 'Tres opciones' });
ok(A.ex.agentes.coordinador.pedido === A.id && A.ex.agentes.coordinador.estado === 'trabajando' && !A.pd.aparte && /vuelve a terminar con necesito/.test(A.ex.agentes.coordinador.nota), 'al liberarse el lugar, el trámite sigue despierto con la nota «si falta otra cosa de Juan, vuelve a terminar con necesito»');
const tA2 = c.cuatroTerminar_(A.ex, T0 + 5000, 'coordinador', { hecho: 'Pagado', necesito: 'Firma la solicitud' });
ok(tA2.espera_juan && A.pd.necesito_n === 2, 'otro paso de Juan: vuelve a esperar (contador 2)');
c.cuatroDespertar_(A.ex, T0 + 5500, { que: 'persona', ref: 'necesito-' + A.id, dato: { listo: true } }, 0);
const tA3 = c.cuatroTerminar_(A.ex, T0 + 6000, 'coordinador', { hecho: 'Listo', necesito: 'Firma la solicitud' });
ok(tA3.ok && !tA3.espera_juan && A.pd.estado === 'hecho', 'el mismo «necesito» otra vez: cierra con su tarjeta (sin vueltas)');
const B = nuevo('Tramitar el pasaporte', true); B.pd.pagina = T0; B.pd.necesito_n = 3;
ok(c.cuatroTerminar_(B.ex, T0 + 1000, 'coordinador', { hecho: 'x', necesito: 'Ve a la cita' }).ok && B.pd.estado === 'hecho', 'tope de ' + c.CUATRO_NECESITO_MAX_ + ' esperas por pedido');
/* 24 h sin respuesta */
const D = nuevo('Tramitar la visa', true); c.cuatroTerminar_(D.ex, T0 + 1000, 'coordinador', { hecho: 'x', necesito: 'Paga la tasa' });
const infD = c.cuatroAlDia_(D.ex, T0 + 25 * 3600000, c.cuatroDia_(T0 + 25 * 3600000));
ok(D.pd.estado === 'trabado' && infD.some(i => i.pedido === D.id && i.rol === 'coordinador'), '24 h sin respuesta: cierra con su informe (la tarjeta lleva «Qué necesito»), no se queda esperando para siempre');
/* Apagados: «Ya lo hice» queda guardado para «Seguir» */
const F = nuevo('Tramitar el DPI', true); c.cuatroTerminar_(F.ex, T0 + 1000, 'coordinador', { hecho: 'x', necesito: 'Ve a la cita del RENAP' });
c.cuatroApagar_(F.ex, T0 + 2000, 'Juan', 'Apagado por Juan');
ok(c.cuatroNecesitoListo_(F.ex, T0 + 3000).como === 'apagado' && F.ex.agentes.coordinador.apagado.espera === null, 'apagados: «Ya lo hice» se guarda en a.apagado');
c.cuatroApagadoRestaurar_(F.ex, T0 + 4000, F.pd);
ok(F.ex.agentes.coordinador.estado === 'trabajando', 'y al tocar «Seguir», el Coordinador sigue (no vuelve a esperar)');
/* cuatroListoJuan_ («Listo, sigue» y «Ya lo hice»), con dobles */
const G = nuevo('Tramitar la licencia de conducir', true); G.pd.pagina = T0; c.cuatroTerminar_(G.ex, T0 + 1000, 'coordinador', { hecho: 'x', necesito: 'Paga la boleta' });
const desp = [];
Object.assign(c, { sesCuatroEstado_: () => G.ex, sesLeer_: () => ({ roles: {} }), SES_ROLES_: ['buscador', 'navegador', 'revisor'], sesEsperaSafari_: () => false, sesOp_: () => ({ ok: true }), cuatroLEstadoTexto_: () => '',
  sesDespertar_: (que, ref, dato) => { desp.push({ que, ref, dato }); return { ok: true }; } });
c.cuatroCon_ = (k, fn) => fn(G.ex, T0 + 2000);
const lj = c.cuatroListoJuan_({ nombre: 'P' });
ok(lj.ok && lj.roles.indexOf('coordinador') >= 0 && desp[0].ref === 'necesito-' + G.id && /vuelve a terminar con necesito/.test(desp[0].dato.nota), '«Listo, sigue» despierta al Coordinador que espera a Juan');
const vacio = c.cuatroNuevo_(); c.cuatroCon_ = (k, fn) => fn(vacio, T0); c.sesCuatroEstado_ = () => vacio;
const lj2 = c.cuatroListoJuan_({ nombre: 'P' });
ok(lj2.ok === true && /ya lo tenían/.test(lj2.dice) && desp.length === 1, '«Ya lo hice» sin nadie esperando: ok, «ya lo tenían»');
c.cuatroCon_ = conReal;

process.exit(fallo);
