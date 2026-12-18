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
['cuatro.js', 'sitioseguro.js', 'tramiteplan.js', 'tramitepasos.js', 'progreso.js', 'avisotexto.js', 'caminos.js', 'cuatrolanzar.js', 'cuatrooido.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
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
ok(c.progresoFijar_({ id: 'tr:' + pa.pedido }).ok && JSON.parse(props.PROGRESO_FIJADOS)[0].id === 'tr:' + pa.pedido, 'un trámite se fija en la isla con el mismo botón (progreso_fijar)');
ok(c.progresoFijar_({ id: 'tr:' + pa.pedido, fijar: false }).ok && JSON.parse(props.PROGRESO_FIJADOS).length === 0, 'y se quita igual');
const at = c.avisoTexto_('tramite_te_toca', { titulo: 'Nacionalidad española', paso: 'Pagar la tasa 790', que: 'Paga tú: Los 4 nunca pagan', sitio: 'sede.agenciatributaria.gob.es' });
ok(/te toca a ti/.test(at.texto) && at.datos.length === 3 && at.titulo === 'Te toca a ti', 'el aviso dice qué paso, qué hace Juan y dónde');

/* 5 · Estático */
const CL = leer('cuatrolanzar.js'), MJ = leer('mensajes.js'), PR = leer('progreso.js'), CU = leer('cuatro.js');
ok(/var previos = tp \? tramitePrevios_\(tp\.pasos\)/.test(CL) && /previos: previos, tramite: true \}\)/.test(CL) && /cuatroTramiteLanzar_\(adm, objetivo, que, tp, .pagina./.test(CL) && /cuatroPreviosPoner_\(e, ahora, p\.pedido, opc\.previos\)/.test(CL), '«Empezar» con el plan lanza los previos en el mismo candado que el pedido');
ok(/tramiteGuardar_\(\{ id: r\.pedido/.test(CL), 'el trámite guarda sus pasos al empezar');
ok(/tramite_te_toca: \[\{ texto: 'Abrir', ir: true, recomendada: true \}, MENSAJE_LUEGO_, \{ texto: 'Ya lo hice' \}\]/.test(MJ) && /tramiteYaLoHice_\(adm, tram\.pedido, tram\.paso\)/.test(MJ), 'el aviso trae Abrir · Más tarde · Ya lo hice y «Ya lo hice» pasa por tramiteYaLoHice_');
ok(/tramitesRevisar_\(\); \} catch \(e2\)/.test(CL), 'cada tic de Los 4 revisa los trámites (el aviso sale aunque nadie mire)');
ok(/tramitesRevisar_\(\) : \[\]/.test(PR) && /if \(h\.tramite\)/.test(PR), 'progreso_lista incluye los trámites y su etapa sale de progresoEtapa_');
ok(/!\(ped && ped\.plan && !ped\.plan\.solo_previos\)/.test(CL) && /b\.tramite_ya && typeof tramiteYaApi_/.test(CU) && /out\.tramites = tramitesRevisar_\(\)/.test(CU), 'sin el plan del Coordinador no se reparte; la app pide los trámites y dice «Ya lo hice» por cuatro');

/* 6 · Un trámite por voz o chat se tramita */
ok(c.caminoEsTramite_('Dile a Los 4 que tramítame los antecedentes policíacos hoy') && c.caminoEsTramite_('saca mi certificado de nacimiento') && c.caminoEsTramite_('Pide los antecedentes penales de Guatemala'), '«tramítame», «saca el certificado» y «pide los antecedentes» son trámites');
ok(!c.caminoEsTramite_('Busca 3 restaurantes cerca de Mónaco') && !c.caminoEsTramite_('¿Cuáles son los requisitos de los antecedentes penales?'), 'buscar o preguntar requisitos no es un trámite');
const sg = c.caminoPlan_('tramítame los antecedentes policíacos');
ok(sg.camino === 'navegador' && sg.tramite === true, 'el camino sugerido de un trámite es el Navegador, no el Buscador');
const soloBusca = { texto: 'Buscar los requisitos de los antecedentes', camino: 'navegador', partes: [{ rol: 'buscador', objetivo: 'Buscar los requisitos y el costo de los antecedentes' }] };
ok(!c.caminoRevisar_(soloBusca, {}, sg).ok && /Navegador/.test(c.caminoRevisar_(soloBusca, {}, sg).error), 'un plan de trámite sin parte del Navegador vuelve');
ok(!c.caminoRevisar_(soloBusca, { tramite: 1 }, c.caminoPlan_('lo de Juan')).ok, 'también si el pedido está marcado como trámite');
ok(c.caminoRevisar_({ texto: 'Abrir la página oficial de antecedentes', camino: 'navegador', partes: [{ rol: 'navegador', objetivo: 'Abrir la página oficial de antecedentes y llegar hasta el pago' }] }, {}, sg).ok, 'con la parte del Navegador, pasa');
const lanzados = [], conReal = c.cuatroCon_, lanzarReal = c.cuatroLanzarPedido_;
c.cuatroCon_ = () => ({ estado: { pedidos: [] } });
c.cuatroLanzarPedido_ = (adm, obj, origen, opc) => { lanzados.push({ obj, origen, opc: opc || {} }); return { ok: true, pedido: 'c4pvoz-' + lanzados.length }; };
c.esAdminPrincipal_ = () => true;
const rv = c.cuatroPedidoYa_({ nombre: 'P' }, 'Dile a los cuatro fantásticos que tramitemos los antecedentes policíacos el día de hoy', 'llamada');
const lv = lanzados[0] || { opc: {} };
ok(rv.ok && lv.opc.tramite === true && /TRÁMITE/.test(lv.opc.contexto) && /página oficial/.test(lv.opc.contexto) && /Te toca a ti/.test(rv.dice), 'por voz: sale como trámite (Navegador, página oficial, «Te toca a ti»), no como búsqueda');
ok(c.tramiteCargar_('c4pvoz-1') && c.tramiteCargar_('c4pvoz-1').pasos.length === 1 && !c.tramiteCargar_('c4pvoz-1').pasos[0].previo, 'por voz: el trámite guarda su paso para la isla (sin previo: el trámite entero empieza ya)');
const rc = c.cuatroHerramienta_({ nombre: 'P' }, { accion: 'pedir', objetivo: 'Saca mi certificado de antecedentes penales' });
ok(rc.ok && lanzados[1] && lanzados[1].opc.tramite === true && lanzados[1].origen === 'chat', 'por chat (los_4 pedir): el mismo flujo de trámite');
c.cuatroHerramienta_({ nombre: 'P' }, { accion: 'pedir', objetivo: 'Busca 3 restaurantes buenos cerca de Mónaco' });
ok(lanzados[2] && !lanzados[2].opc.tramite, 'lo que no es trámite sale como siempre');
c.cuatroCon_ = conReal; c.cuatroLanzarPedido_ = lanzarReal;
/* Con «necesito», el trámite no cierra «hecho» */
const e6 = c.cuatroNuevo_(); c.cuatroEncender_(e6, T0, topes, 'P');
const p6 = c.cuatroPedir_(e6, T0, 'Tramitar los antecedentes policíacos', 'llamada', { tramite: true }), ped6 = c.cuatroPedido_(e6, p6.pedido);
c.tramiteGuardar_({ id: p6.pedido, que: 'Tramitar los antecedentes policíacos', pasos: [{ t: 'Tramitar los antecedentes policíacos' }], creado: Date.now(), hechos: {} });
const t6 = c.cuatroTerminar_(e6, T0 + 1000, 'coordinador', { hecho: 'Llegué a la página oficial', necesito: 'Entra con tu cuenta y paga la boleta' });
ok(t6.ok && t6.espera_juan && ped6.estado === 'en_curso' && e6.agentes.coordinador.espera.que === 'persona', 'con «necesito», el pedido de trámite NO cierra «hecho»: el Coordinador espera a Juan');
const v6 = c.tramiteVista_(c.tramiteCargar_(p6.pedido), ped6, e6.agentes);
ok(v6.estado === 'te_toca' && v6.te_toca.rol === 'coordinador' && /paga la boleta/.test(v6.te_toca.porque), 'y la isla dice «Te toca a ti» con lo que falta');
c.cuatroDespertar_(e6, T0 + 2000, { que: 'persona', ref: 'necesito-' + p6.pedido, dato: { listo: true } }, 0);
const t6b = c.cuatroTerminar_(e6, T0 + 3000, 'coordinador', { hecho: 'Listo', necesito: 'Guarda el PDF' });
ok(t6b.ok && !t6b.espera_juan && ped6.estado === 'hecho', 'tras «Ya lo hice», al terminar otra vez cierra con su tarjeta (sin vueltas)');
const e7 = c.cuatroNuevo_(); c.cuatroEncender_(e7, T0, topes, 'P');
const p7 = c.cuatroPedir_(e7, T0, 'Busca 3 restaurantes', 'chat');
const t7 = c.cuatroTerminar_(e7, T0 + 1000, 'coordinador', { hecho: 'Tres opciones', necesito: 'Elige una' });
ok(t7.ok && c.cuatroPedido_(e7, p7.pedido).estado === 'hecho', 'un pedido que no es trámite cierra como siempre (su tarjeta lleva Qué necesito)');
ok(/necesito: inp\.necesito/.test(CL) && /t\.espera_juan\) return/.test(CL) && /sesDespertar_\('persona', coRef/.test(leer('cuatrooido.js')), 'el Coordinador pasa «necesito» al terminar y «Listo, sigue» / «Ya lo hice» lo despiertan');

process.exit(fallo);
