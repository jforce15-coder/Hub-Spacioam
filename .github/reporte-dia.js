/* Reporte del día: gasto + llamadas (Juan, 12-dic-2026; apps-script/reportedia.js). Con dobles y montos inventados:
   1. Prorrateo: un plan del mes ÷ los días de ese mes (31 en diciembre, 30 en noviembre), el del año ÷ 12 ÷ los días; un pago
      único cuenta el día de su fecha; la suma de los días del mes da lo mismo que Gasto de Alma (gastoPlanEnMes_).
   2. Sin monto = «falta» y el día queda incompleto (nunca un cero); otra moneda sin USD va aparte y no suma a los dólares.
   3. Medido: los tokens de IA_USO por día; un día que ya no se leyó entero dice sin dato; un día sin filas es un cero medido.
   4. El plan de Claude solo prorrateado; Claudio por la API se mide por día desde que se cuenta (antes, sin dato).
   5. Total de todo, por clase (alma, desarrollo, operación) y por proveedor, de mayor a menor.
   6. Llamadas: cuántas, minutos, cómo terminaron, cortes, cortas, por agente y canal; ElevenLabs caído = sin dato.
   7. El mes suma los días y proyecta; el histórico deja hueco donde no hay día; qué días armar (relleno y huecos).
   8. Cableado: aprender lo programa, su propio disparador, el robot reporte_dia, Claudio cuenta por día; no le escribe a
      nadie ni llama a la IA.
   node .github/reporte-dia.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] && fs.existsSync(path.join(process.argv[2], 'apps-script')) ? process.argv[2] : path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(R, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const RDD = leer('apps-script/reportedia.js'), COD = leer('apps-script/Código.js'), CAPI = leer('apps-script/claudioapi.js');
const ctx = { console, JSON, Object, Array, String, Number, Date, Math, RegExp, encodeURIComponent, isNaN, isFinite,
  CFG: { TZ: 'America/Guatemala', HUB_URL: 'https://hub.example' } };
vm.createContext(ctx);
['apps-script/gasto.js', 'apps-script/reporte_llamadas.js', 'apps-script/reporteoperacion.js', 'apps-script/reportedia.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
const C = ctx;
const cerca = (a, b) => Math.abs(a - b) < 0.011;

/* Una tabla de planes inventada (montos de ejemplo, nunca los reales). */
const planes = [
  { id: 'a', prov: 'elevenlabs', nombre: 'Plan de voz', tipo: 'mes', usd: 31, moneda: 'USD', monto: null, desde: '2026-10-01', hasta: '', fecha: '' },
  { id: 'b', prov: 'elevenlabs', nombre: 'Recarga', tipo: 'una_vez', usd: 20, moneda: 'USD', monto: null, desde: '', hasta: '', fecha: '2026-12-05' },
  { id: 'c', prov: 'claude_plan', nombre: 'Plan de Claude', tipo: 'mes', usd: 62, moneda: 'USD', monto: null, desde: '', hasta: '', fecha: '' },
  { id: 'd', prov: 'apple', nombre: 'Desarrollador', tipo: 'año', usd: 372, moneda: 'USD', monto: null, desde: '', hasta: '', fecha: '' },
  { id: 'e', prov: 'higgsfield', nombre: 'Plan de imágenes', tipo: 'mes', usd: null, moneda: 'USD', monto: null, desde: '', hasta: '', fecha: '' },
  { id: 'f', prov: 'hospitable', nombre: 'Reservas', tipo: 'mes', usd: null, moneda: 'EUR', monto: 93, desde: '', hasta: '', fecha: '' },
  { id: 'g', prov: 'google', nombre: 'Workspace', tipo: 'mes', usd: 0, moneda: 'USD', monto: null, desde: '', hasta: '', fecha: '' },
  { id: 'h', prov: 'onesignal', nombre: 'Avisos', tipo: 'mes', usd: 3, moneda: 'USD', monto: null, desde: '', hasta: '', fecha: '' },
  { id: 'i', prov: 'dominio', nombre: 'Dominio', tipo: 'año', usd: 0, moneda: 'USD', monto: null, desde: '', hasta: '', fecha: '' },
  { id: 'j', prov: 'elevenlabs', nombre: 'Plan viejo', tipo: 'mes', usd: 10, moneda: 'USD', monto: null, desde: '', hasta: '2026-11-30', fecha: '' },
  { id: 'k', prov: 'higgsfield', nombre: 'Futuro', tipo: 'mes', usd: 40, moneda: 'USD', monto: null, desde: '2027-01-01', hasta: '', fecha: '' }
];
const g = (hm, d) => d + 'T' + hm + ':00-06:00';
const iaFilas = [
  [g('09:00', '2026-12-05'), 'ALMA', 'Redactar', '', '', 'm', 0, 0, 0, 0, 1.25],
  [g('23:59', '2026-12-05'), 'ALMA', 'Chat', '', '', 'm', 0, 0, 0, 0, 0.75],
  [g('00:01', '2026-12-06'), 'ALMA', 'Chat', '', '', 'm', 0, 0, 0, 0, 0.5],    // ya es otro día en Guatemala
  [new Date(Date.parse(g('10:00', '2026-12-04'))), 'ALMA', 'Chat', '', '', 'm', 0, 0, 0, 0, 2]
];

/* 1 */
const p1 = C.rddPlanEnDia_(planes[0], '2026-12-05'), p2 = C.rddPlanEnDia_(planes[0], '2026-11-05'), p3 = C.rddPlanEnDia_(planes[3], '2026-12-05');
ok(cerca(p1.usd, 1) && p1.como === 'prorrateado' && cerca(p2.usd, 31 / 30) && cerca(p3.usd, 1), '1 · el plan del mes ÷ 31 en diciembre y ÷ 30 en noviembre; el del año ÷ 12 ÷ los días');
ok(C.rddPlanEnDia_(planes[1], '2026-12-05').usd === 20 && C.rddPlanEnDia_(planes[1], '2026-12-05').como === 'pago' && C.rddPlanEnDia_(planes[1], '2026-12-06') === undefined &&
  C.rddPlanEnDia_(planes[9], '2026-12-01') === undefined && C.rddPlanEnDia_(planes[10], '2026-12-31') === undefined, '1 · el pago único cuenta solo el día de su fecha; lo que terminó o todavía no empieza no cuenta');
const sumaMes = (pl, mes) => C.rddDias_(mes + '-01', C.ropMasDias_(mes + '-01', C.rddDiasMes_(mes) - 1)).reduce((s, d) => { const v = C.rddPlanEnDia_(pl, d); return s + (v && v.usd ? v.usd : 0); }, 0);
ok(['2026-12', '2026-11', '2027-02'].every(m => [0, 1, 2, 3].every(i => { const v = C.gastoPlanEnMes_(planes[i], m); return cerca(sumaMes(planes[i], m), v || 0); })),
  '1 · la suma de los días del mes da lo mismo que Gasto de Alma cuenta para ese mes (gastoPlanEnMes_)');

/* 2 · 3 · 4 · 5 */
const ia = C.rddIaUsoPorDia_(iaFilas, false), claudio = { _desde: '2026-12-07', '2026-12-07': 4.5 };
const F = { planes, ia, claudio, convs: null };
const d5 = C.rddGasto_('2026-12-05', planes, { ia, claudio });
const P = (rep, id) => rep.proveedores.find(p => p.id === id);
ok(P(d5, 'higgsfield').estado === 'falta' && P(d5, 'higgsfield').usd === 0 && d5.total.incompleto && d5.total.faltan.includes('Higgsfield'),
  '2 · un plan sin monto queda «falta»: el día sale incompleto y la falta se nombra (no suma un cero inventado como dato)');
ok(d5.total.sin_usd.length === 1 && d5.total.sin_usd[0].moneda === 'EUR' && cerca(d5.total.sin_usd[0].monto, 3) && P(d5, 'hospitable').usd === 0 && P(d5, 'hospitable').lineas[0].sin === 'falta el monto en USD',
  '2 · un monto en euros sin USD se ve aparte, prorrateado, y no suma a los dólares');
ok(cerca(P(d5, 'anthropic').usd, 2) && P(d5, 'anthropic').estado === 'medido' && P(d5, 'anthropic').lineas[0].n === 2 && cerca(C.rddGasto_('2026-12-06', planes, { ia }).proveedores.find(p => p.id === 'anthropic').usd, 0.5) &&
  C.rddGasto_('2026-12-01', planes, { ia }).proveedores.find(p => p.id === 'anthropic').usd === 0 && C.rddGasto_('2026-12-01', planes, { ia }).proveedores.find(p => p.id === 'anthropic').estado === 'medido',
  '3 · los tokens de IA_USO se suman por día de Guatemala (las 00:01 ya es otro día); un día sin filas es un cero medido');
const iaCorta = C.rddIaUsoPorDia_(iaFilas, true);
ok(iaCorta.desde === '2026-12-05' && C.rddGasto_('2026-12-04', planes, { ia: iaCorta }).proveedores.find(p => p.id === 'anthropic').estado === 'falta' && C.rddGasto_('2026-12-05', planes, { ia: null }).proveedores.find(p => p.id === 'anthropic').estado === 'falta',
  '3 · si la lectura de IA_USO se cortó, los días que no se leyeron enteros dicen sin dato; IA_USO caído también');
ok(P(d5, 'claude_plan').lineas.every(l => l.como === 'prorrateado') && cerca(P(d5, 'claude_plan').usd, 2) && !/precio de lista|list_price|lista_usd/.test(RDD.replace(/\/\*[\s\S]*?\*\//g, '')),
  '4 · el plan de Claude cuenta solo prorrateado (lo de precio de lista nunca se suma)');
const c4 = C.rddGasto_('2026-12-04', planes, { ia, claudio }), c6 = C.rddGasto_('2026-12-06', planes, { ia, claudio }), c7 = C.rddGasto_('2026-12-07', planes, { ia, claudio }), c8 = C.rddGasto_('2026-12-08', planes, { ia, claudio });
ok(!P(c4, 'claudio_api') && P(c6, 'claudio_api').estado === 'falta' && P(c7, 'claudio_api').usd === 4.5 && P(c7, 'claudio_api').clase === 'desarrollo' && P(c8, 'claudio_api').usd === 0 && P(c8, 'claudio_api').estado === 'medido',
  '4 · Claudio por la API: antes del 6-dic no existe, sin contar por día es «falta», desde que se cuenta se mide (y un día sin pedidos es cero)');
const tot = d5.proveedores.reduce((s, p) => s + p.usd, 0);
ok(cerca(d5.total.usd, tot) && cerca(d5.total.usd, d5.clases.alma.usd + d5.clases.desarrollo.usd + d5.clases.operacion.usd) && cerca(d5.clases.alma.usd, 1 + 20 + 2 + 3 / 31) &&
  cerca(d5.clases.desarrollo.usd, 2 + 1) && d5.clases.operacion.usd === 0 && cerca(d5.total.medido, 2) && cerca(d5.total.pagos, 20) && cerca(d5.total.prorrateado, d5.total.usd - 22),
  '5 · el total del día es todo (alma + desarrollo + operación) y se parte en medido, prorrateado y pagos');
ok(d5.proveedores[0].id === 'elevenlabs' && d5.proveedores.every((p, i, a) => !i || a[i - 1].usd >= p.usd || a[i - 1].estado !== 'falta') && !d5.proveedores.some(p => /otros/.test(p.id)),
  '5 · los proveedores van de mayor a menor; «Otros» solo sale si tiene algo');

/* 6 */
const cv = (hm, d, seg, fin, fuente, agente, exito) => ({ inicio: Date.parse(g(hm, d)) / 1000, seg, fin, fuente, agente, exito });
const convs = [cv('09:00', '2026-12-05', 125, 'end_call tool', 'swift_sdk', 'Alma', 'success'), cv('10:00', '2026-12-05', 5, 'Client disconnected: 1000', 'unknown', 'Alma', 'failure'),
  cv('11:00', '2026-12-05', 300, 'Client disconnected: 1006', 'twilio', 'Claudio', ''), cv('23:30', '2026-12-05', 60, 'end_call', 'react_sdk', 'Alma', 'success'), cv('00:10', '2026-12-06', 30, 'end_call', 'swift_sdk', 'Alma', 'success')];
const porDia = C.rddConvsPorDia_(convs, false), L5 = C.rddDia_('2026-12-05', Object.assign({}, F, { convs: porDia }), 0).llamadas;
ok(L5.n === 4 && cerca(L5.minutos, 8.2) && L5.cortas_10s === 1 && L5.cortes === 1 && L5.pct_cortes === 25 && L5.exito.si === 2 && L5.exito.no === 1 && L5.exito.sin_dato === 1,
  '6 · llamadas del día: cuántas, minutos, cortas, cortes (25 %) y cuántas salieron bien');
ok(L5.por_agente[0].nombre === 'Alma' && L5.por_agente[0].n === 3 && L5.por_canal.some(c => c.nombre === 'Teléfono y WhatsApp' && c.n === 1) && L5.por_canal.some(c => c.nombre === 'App de Alma' && c.n === 2) &&
  L5.fines.some(f => f.k === 'Alma colgó al terminar' && f.n === 2) && L5.fines.some(f => f.k === 'Se cortó la conexión'),
  '6 · por agente, por canal y cómo terminaron (las mismas palabras que el reporte de llamadas)');
ok(C.rddDia_('2026-12-05', F, 0).llamadas.n === null && /ElevenLabs/.test(C.rddDia_('2026-12-05', F, 0).llamadas.sin) && C.rddDia_('2026-12-07', Object.assign({}, F, { convs: porDia }), 0).llamadas.n === 0 &&
  C.rddDia_('2026-12-05', Object.assign({}, F, { convs: C.rddConvsPorDia_(convs, true) }), 0).llamadas.n === null,
  '6 · ElevenLabs caído (o ese día ya no se leyó entero) = sin dato; un día sin llamadas es cero');

/* 7 */
const dias = C.rddDias_('2026-12-01', '2026-12-10').map(d => C.rddDia_(d, Object.assign({}, F, { convs: porDia }), 0));
const mes = C.rddMes_('2026-12', dias, '2026-12-11');
const sTot = dias.reduce((s, d) => s + d.gasto.total.usd, 0), sPr = dias.reduce((s, d) => s + d.gasto.total.prorrateado, 0), sMe = dias.reduce((s, d) => s + d.gasto.total.medido, 0);
ok(mes.dias_con_dato === 10 && mes.dias_mes === 31 && cerca(mes.total, sTot) && cerca(mes.proyeccion, sPr / 10 * 31 + sMe / 10 * 31 + 20) && mes.incompleto && mes.faltan.includes('Higgsfield') &&
  cerca(mes.clases.alma + mes.clases.desarrollo + mes.clases.operacion, mes.total) && mes.llamadas.n === 5,
  '7 · el mes suma sus días, proyecta (lo fijo por 31 días, lo medido a su ritmo, el pago único una vez) y dice qué falta');
ok(C.rddMes_('2026-11', dias, '2026-12-11').total === null && C.rddHistorico_(dias, '2026-12-12', 14).length === 14 && C.rddHistorico_(dias, '2026-12-12', 14)[13].usd === null &&
  C.rddHistorico_(dias, '2026-12-12', 14)[0].dia === '2026-11-29' && cerca(C.rddHistorico_(dias, '2026-12-12', 14)[6].usd, dias[4].gasto.total.usd),
  '7 · un mes sin días dice sin dato; el histórico trae 14 días con hueco (null) donde no hay fila');
ok(C.rddPorArmar_([], '2026-12-11').length === C.RDD_RELLENO_DIAS_ && C.rddPorArmar_(['2026-12-09', '2026-12-08'], '2026-12-11').join() === C.rddDias_(C.ropMasDias_('2026-12-11', -C.RDD_HUECOS_MAX_ + 1), '2026-12-11').filter(d => d !== '2026-12-09' && d !== '2026-12-08').join() &&
  C.rddDiaCelda_('2026-12-05') === '2026-12-05' && C.rddDiaCelda_(new Date(Date.parse('2026-12-05T00:00:00-06:00'))) === '2026-12-05' && C.rddDiaCelda_('2026-12-05T06:00:00.000Z') === '2026-12-05',
  '7 · la primera vez reconstruye 45 días hacia atrás; después, solo los huecos; el día se lee aunque Sheets lo haya vuelto fecha');
const fila = C.rddFila_(dias[4], 7);
ok(fila.dia === "'2026-12-05" && fila.fila === 7 && JSON.parse(fila.datos).dia === '2026-12-05' && fila.incompleto === 'sí' && fila.total_usd === dias[4].gasto.total.usd && C.RDD_CAB_.every(k => k in fila || k === 'fila'),
  '7 · la fila de la hoja: el día como texto, los totales en columnas y todo el día en JSON');

/* 7b · La página A · Cifra grande (rddHtml_) y su entrega en Reportes (T3) */
const pag = C.rddHtml_(dias[4], mes, C.rddMes_('2026-11', dias, '2026-12-11'), C.rddHistorico_(dias, '2026-12-05', 14));
ok(pag.indexOf('<small>US$</small>' + C.rddNum_(dias[4].gasto.total.usd, 2) + '</div>') > 0 && /Últimos 14 días/.test(pag) && (pag.match(/stroke-dasharray/g) || []).length === 9 && /Diciembre <span>10 de 31 días/.test(pag),
  '7b · la página A: el total de ayer en grande, 14 días (hueco punteado donde no hay día) y el mes con sus días');
ok(/Incompleto: sin dato de/.test(pag) && /Higgsfield/.test(pag) && /sin dato todavía/.test(pag) && /EUR 3,00/.test(pag) && /Por proveedor/.test(pag) && /Llamadas de ayer/.test(pag) && !/<script/i.test(pag),
  '7b · lo que falta dice «sin dato» (nunca cero), la otra moneda va aparte, por proveedor y llamadas; sin scripts');
ok(/Sin dato todavía: ElevenLabs no contestó\. No es cero/.test(C.rddHtml_(C.rddDia_('2026-12-05', F, 0), null, null, [])) && C.rddUsd_(1234.5) === 'US$ 1.235' && C.rddUsd_(7.1) === 'US$ 7,10',
  '7b · sin llamadas dice «sin dato todavía», nunca un cero; montos en español');
const REPJS = leer('apps-script/reportes.js');
ok(/id: 'gasto-dia'[^\n]*hoja: true/.test(REPJS) && /try \{ rddEntregar_\(ayer\); \}/.test(RDD) && /repEntregar_\(\{ id: RDD_ID_REP_/.test(RDD) && C.RDD_ID_REP_ === 'gasto-dia',
  '7b · cada mañana la página de ayer llega a Reportes («Gasto y llamadas de ayer», como la Operación)');

/* 8 */
const apr = (COD.match(/function aprender\(\) \{[\s\S]*?\n\}/) || [''])[0];
ok(/rddSiToca_\(\)/.test(apr) && /case 'reporte_dia': return json_\(rddRobot_\(body\)\)/.test(COD), '8 · aprender lo programa y el robot reporte_dia lo arma o lo lee');
ok(/function reporteDia\(\)/.test(leer('apps-script/reportespuerta.js')) && /newTrigger\('reporteDia'\)/.test(leer('apps-script/reportespuerta.js')) && /function rddCorrida_\(\)/.test(RDD) && C.RDD_HORA_ === C.ROP_HORA_ && !/\b(notificar_|enviar[A-Z]\w*_|pushApp\w*_|waEnviar\w*_|hospEnviar\w*_|correo_|pendCrear_|sendEmail|claude_|claudeChat_)\s*\(/.test(RDD),
  '8 · corre en su propio disparador a las 7 y no le escribe a nadie ni llama a la IA');
ok(/claudioApiDiaSumar_\(usd\)/.test(CAPI) && /CLAUDIO_API_DIAS/.test(CAPI) && /uf_\(/.test(RDD) && !/UrlFetchApp/.test(RDD), '8 · Claudio por la API anota lo de cada día; ElevenLabs se pide con uf_ (cuenta en el cupo)');
ok(!/\b\d{2,}(?:[.,]\d+)?\s*(US\$|USD|EUR|€)/i.test(RDD) && !/usd\s*:\s*\d{2,}/.test(RDD), '8 · ningún monto en el código (los montos viven en GASTO_PLANES)');

process.exit(fallo);
