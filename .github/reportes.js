/* Centro de mando › Reportes (Juan, 7-dic-2026; apps-script/reportes.js · js/sa-nav.js pvReportes). Con dobles de la hoja:
   1. «Proyecto › Tema» se lee bien; sin tema, «General».
   2. Un reporte de Alma (explicar_en_pagina con reporte) queda como único, con su entrega, y su página ya no vence (para siempre).
   3. La lista trae los de siempre (Gasto de Alma, Cupos y Calidad de las llamadas con sus semanas) y los de la hoja, la entrega
      más nueva primero; uno borrado no sale.
   4. Hacerlo recurrente: diaria, semanal o mensual (a las 7 de Guatemala); los de siempre ya llegan solos.
   5. Cada hora, el recurrente que toca va a la cola de Alma con su pedido (sin escribirle a nadie) y su próxima vez avanza.
   6. Solo el administrador principal; el robot reporte_guardar pide el HTML y guarda la página sin vencer.
   7. Cableado: acciones, herramienta, la vuelta de cada hora, la pestaña y la fila de Ajustes.
   node .github/reportes.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] || path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(R, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const filas = [], paginas = {}, cola = [];
let n = 0;
const ctx = { console, JSON, Object, Array, String, Number, Date, Math, RegExp, encodeURIComponent, isNaN,
  CFG: { TZ: 'America/Guatemala', HUB_URL: 'https://hub.example' }, PAG_TROZO_: 45000,
  Utilities: { getUuid: () => 'u' + (++n), formatDate: (d, tz, f) => new Date(d.getTime() - 6 * 3600e3).toISOString().slice(0, 10) },
  progFecha_: t => new Date(t.replace(' ', 'T') + ':00-06:00'),
  hojaCrear_: () => ({}),
  agFilas_: () => filas.map((f, i) => Object.assign({ fila: i + 2 }, f)),
  agGuardar_: (sh, cab, o) => { const c = {}; cab.forEach(k => { c[k] = o[k] != null ? String(o[k]) : ''; }); if (o.fila) filas[o.fila - 2] = c; else { filas.push(c); o.fila = filas.length + 1; } return o; },
  pagFila_: id => paginas[id] ? Object.assign({ id }, paginas[id]) : null,
  pagPoner_: (f, c) => Object.assign(paginas[f.id], c),
  pagHoja_: () => ({ appendRow: r => { paginas[r[0]] = { vence: r[2], tema: r[5], estado: r[7], html1: r[13] }; } }),
  pagHtmlSeguro_: h => ({ html: h, quitados: 0 }), pagHuella_: t => 'h' + t, celdaSegura_: x => x, celdaTrozo_: x => x, celdaTexto_: t => t,
  rllReportes_: () => [{ id: 'rll-2026-11-23', semana: '23 nov – 29 nov 2026', creado: '2026-11-30T13:00:00.000Z' }, { id: 'rll-2026-11-30', semana: '30 nov – 6 dic 2026', creado: '2026-12-07T13:00:00.000Z' }],
  paraClaudePrincipalSes_: s => (s && s.principal ? { principal: true, email: 'p@x' } : null),
  chatPrincipal_: () => ({ email: 'p@x', principal: true }), agPrincipal_: () => ({ email: 'p@x', principal: true }),
  iaColaPoner_: (adm, pedido, canal) => { cola.push({ adm, pedido, canal }); return true; } };
vm.createContext(ctx);
vm.runInContext(leer('apps-script/reportes.js'), ctx, { filename: 'reportes.js' });
const C = ctx;

/* 1 */
const pt = C.repProyectoTema_('Alma app › Navegación'), pt2 = C.repProyectoTema_('Spacio AM');
ok(pt.proyecto === 'Alma app' && pt.tema === 'Navegación' && pt2.proyecto === 'Spacio AM' && pt2.tema === 'General' && C.repProyectoTema_('Alma app > Voz').tema === 'Voz',
  '1 · «Proyecto › Tema» (también con >); sin tema, «General»');

/* 2 */
paginas.pg1 = { vence: '2026-12-14T00:00:00.000Z', estado: 'lista' };
const r1 = C.repDesdePagina_({ email: 'p@x' }, { tema: 'Cómo va la navegación de la app', reporte: 'Alma app › Navegación' }, 'pg1');
ok(r1.tipo === 'unico' && r1.proyecto === 'Alma app' && r1.tema === 'Navegación' && JSON.parse(r1.entregas).length === 1 && r1.origen === 'alma',
  '2 · un reporte de Alma entra como único, con su clasificación y su entrega');
ok(paginas.pg1.vence === C.REP_NUNCA_ && C.repEsFija_(C.REP_NUNCA_) && !C.repEsFija_('2026-12-14T00:00:00.000Z'), '2 · su página ya no vence (los reportes se guardan para siempre)');
paginas.pg2 = { vence: '2026-12-15T00:00:00.000Z', estado: 'lista' };
const r1b = C.repDesdePagina_({}, { tema: 'otra vez', reporte: r1.id }, 'pg2');
ok(r1b.id === r1.id && JSON.parse(filas[0].entregas).length === 2 && filas.length === 1, '2 · con su id, Alma agrega otra entrega al mismo reporte (no crea otro)');

/* 3 */
paginas.pg9 = { vence: 'x' }; const rb = C.repEntregar_({ titulo: 'Borrado', proyecto: 'X', tema: 'Y' }, 'pg9'); rb.estado = 'borrado'; C.repGuardar_(rb);
const L = C.repListaDe_(C.repFilas_(), C.rllReportes_());
const ids = L.map(x => x.id), ll = L.find(x => x.id === 'llamadas'), mio = L.find(x => x.id === r1.id);
ok(['gasto', 'cupos', 'llamadas'].every(i => ids.includes(i)) && L.find(x => x.id === 'gasto').abrir === 'gasto.html' && L.find(x => x.id === 'cupos').abrir === 'uso.html',
  '3 · los de Ajustes están en la lista: Gasto de Alma (gasto.html), Cupos (uso.html) y Calidad de las llamadas');
ok(ll.tipo === 'recurrente' && ll.cada === 'cada lunes' && ll.proyecto === 'Alma app' && ll.tema === 'Voz' && ll.entregas.length === 2 && /rll-2026-11-30/.test(ll.entregas[0].abrir) && /^Semana del/.test(ll.entregas[0].nombre),
  '3 · Calidad de las llamadas: Alma app › Voz, cada lunes, sus semanas con la más nueva primero');
ok(mio && mio.entregas.length === 2 && mio.abrir === mio.entregas[0].abrir && /^pagina\.html\?id=pg/.test(mio.abrir) && mio.puede && !ids.includes(rb.id),
  '3 · uno de la hoja abre su entrega más nueva en pagina.html; uno borrado no sale');

/* 4 */
ok(!C.repRecurrente_(r1.id, 'cada rato').ok && /llega solo/.test(C.repRecurrente_('gasto', 'semanal').error), '4 · solo diaria, semanal o mensual; los de siempre ya llegan solos');
const rr = C.repRecurrente_(r1.id, 'semanal');
ok(rr.ok && rr.tipo === 'recurrente' && rr.cada === 'cada semana' && /T13:00:00\.000Z$/.test(rr.proxima) && Date.parse(rr.proxima) > Date.now() + 5 * 864e5,
  '4 · semanal: en una semana, a las 7:00 de Guatemala');
ok(/T13:00:00\.000Z$/.test(C.repProxima_('mensual', Date.parse('2026-01-31T18:00:00Z'))) && C.repProxima_('mensual', Date.parse('2026-01-31T18:00:00Z')).slice(0, 10) === '2026-02-28',
  '4 · mensual: el 31 de enero pasa al 28 de febrero (no se salta el mes)');
const v = C.repListaDe_(C.repFilas_(), []).find(x => x.id === r1.id);
ok(v.tipo === 'recurrente' && v.cada === 'cada semana', '4 · en la lista sale «Recurrente · cada semana»');

/* 5 */
ok(C.repRecurrentesSiToca_(Date.now()) === null && !cola.length, '5 · si no toca, nada va a la cola');
const antes = filas[0].proxima, hecho = C.repRecurrentesSiToca_(Date.parse(antes) + 1000);
ok(hecho === r1.id && cola.length === 1 && cola[0].canal === 'reportes' && cola[0].pedido.includes('reporte = «' + r1.id + '»') && /no le escribas a nadie/.test(cola[0].pedido) && /Cómo va la navegación/.test(cola[0].pedido),
  '5 · el que toca va a la cola de Alma con su pedido, su id y sin escribirle a nadie');
ok(Date.parse(filas[0].proxima) > Date.parse(antes), '5 · su próxima vez avanza antes de encolar (un fallo no lo repite cada hora)');
C.repRecurrente_(r1.id, '');
ok(filas[0].tipo === 'unico' && !filas[0].proxima, '5 · «Dejar de repetir» lo vuelve único');

/* 6 */
ok(!C.reportesApi_({ principal: false }, 'lista', {}).ok && C.reportesApi_({ principal: true }, 'lista', {}).reportes.length >= 4, '6 · solo el administrador principal ve la lista');
ok(/html/.test(C.reportesRobot_({ titulo: 'X', reporte: 'Alma app › Voz' }).error), '6 · robot: sin HTML no guarda');
const rg = C.reportesRobot_({ titulo: 'Voz de la semana', reporte: 'Alma app › Voz', html: '<!doctype html><html><body>ok</body></html>', frecuencia: 'mensual' });
const fg = filas.find(f => f.id === rg.id);
ok(rg.ok && paginas[rg.pagina].vence === C.REP_NUNCA_ && paginas[rg.pagina].estado === 'lista' && fg.origen === 'sesion' && fg.tipo === 'recurrente' && fg.frecuencia === 'mensual',
  '6 · robot reporte_guardar: la página lista y sin vencer, origen sesión, y recurrente si se pide');
ok(C.reportesRobot_({ borrar: rg.id }).ok && !C.reportesRobot_({ lista: true }).reportes.some(x => x.id === rg.id), '6 · robot borrar: sale de la pestaña');

/* 7 · cableado */
const COD = leer('apps-script/Código.js'), AG = leer('apps-script/agente.js'), PAG = leer('apps-script/paginaexplicativa.js'), NAV = leer('js/sa-nav.js'),
  CLI = leer('js/alma-client.js'), INI = leer('alma/inicio.html'), VH = leer('apps-script/vozhibrida.js');
ok(/case 'reportes': return json_\(reportesApi_\(ses, 'lista', body\)\)/.test(COD) && /case 'reporteRecurrente': return json_\(reportesApi_\(ses, 'recurrente', body\)\)/.test(COD) &&
  /case 'reporte_guardar': return json_\(reportesRobot_\(body\)\)/.test(COD), '7 · acciones reportes y reporteRecurrente (con sesión) y robot reporte_guardar');
ok(/try \{ repRecurrentesSiToca_\(\); \}/.test(COD.slice(COD.indexOf('function aprender'))), '7 · cada hora (aprender) mira los recurrentes');
ok(/T\('explicar_en_pagina', '[^']+', \{ tema: AG_S_, datos: AG_S_, reporte: AG_S_ \}/.test(AG) && /esRep \? REP_NUNCA_ :/.test(PAG) && /repDesdePagina_\(adm, inp, id, 'alma'\)/.test(PAG),
  '7 · explicar_en_pagina con reporte: la página no vence y entra a Reportes');
ok(/vozReporteGuardar_\(r\.id\)/.test(VH) && !/function vozReportePagina_[^]*?repEntregar_[^]*?\n\}/.test(VH.slice(VH.indexOf('function vozReportePagina_'), VH.indexOf('function vozReporteGuardar_'))),
  '7 · el reporte de la voz híbrida que deja Alma entra a Reportes (el robot de prueba no)');
ok(/reportes: function \(\) \{ return call\('reportes', \{\}\); \}/.test(CLI) && /reporteRecurrente: function/.test(CLI), '7 · ALMA.reportes y ALMA.reporteRecurrente');
ok(/\["reportes", "Reportes", /.test(NAV) && /reportes: repHay\(\)/.test(NAV) && /b\.hidden = k in hay && !hay\[k\]/.test(NAV) && /if \(PV\.vista === "reportes"\) \{ pvReportes\(l\)/.test(NAV) &&
  /tab === "reportes" && repHay\(\)/.test(NAV), '7 · la pestaña Reportes junto a Mapas, solo donde la página sabe abrirlos; SANav.pendientes("reportes") la abre');
ok(/reportes: ALMA\.reportes && esPrincipalYa\(\) \?/.test(INI) && /location\.hash[\s\S]{0,200}#reportes/.test(INI.slice(INI.indexOf('#reportes (la fila'))) || /h === "#reportes"/.test(INI),
  '7 · inicio: cfg.reportes solo para el principal, e inicio.html#reportes abre la pestaña');
['alma/gasto.html', 'alma/uso.html', 'alma/reporte.html'].forEach(f => ok(/href="inicio\.html#reportes" aria-label="Volver a Reportes"/.test(leer(f)), '7 · ' + f + ' vuelve a Reportes'));

/* 8 · repGrupos (pura, de js/sa-nav.js): proyecto › tema, el del reporte más nuevo primero */
const m = NAV.match(/function repGrupos\(L\) \{[\s\S]*?\n  \}\n/);
ok(!!m, '8 · repGrupos existe');
if (m) {
  const g = vm.runInNewContext('(' + m[0].replace('function repGrupos', 'function') + ')')([
    { id: 'a', proyecto: 'Alma app', tema: 'Voz', ultima: 5 }, { id: 'b', proyecto: 'Spacio AM', tema: 'Finanzas', ultima: 9 },
    { id: 'c', proyecto: 'Alma app', tema: 'Navegación', ultima: 7 }, { id: 'd', proyecto: 'Alma app', tema: 'Voz', ultima: 8 }]);
  ok(g.length === 2 && g[0].proyecto === 'Spacio AM' && g[1].proyecto === 'Alma app' && g[1].n === 3 && g[1].temas.map(t => t.tema).join() === 'Voz,Navegación' && g[1].temas[0].items.map(x => x.id).join() === 'd,a',
    '8 · un grupo por proyecto y, adentro, uno por tema (Alma app › Voz, Alma app › Navegación), lo más nuevo primero');
}
process.exit(fallo);
