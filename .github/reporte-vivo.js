/* Reporte vivo y «Alma en vivo» (Juan, 27-dic-2026; Decisión 228 (docs/decisiones/228-reporte-vivo.md)). Con dobles:
   1. Solo el administrador principal: sin sesión o con otra, el Hub no da nada, ni siquiera lo que ya estaba en la caché.
   2. El uso de la IA se junta por día, y por hora los últimos 3 días; un registro cortado dice desde cuándo está completo.
   3. Lo que no se leyó es null («sin dato»), nunca un cero; si una fuente falla, las demás siguen. Nada privado sale.
   4. Las cifras: el total del día, sin contar dos veces; por horas, lo medido; un día sin leer se cuenta aparte.
   5. Los avisos salen de lo normal de sus días anteriores y nunca dicen que un cambio fue la causa.
   6. La barra de un tema son pasos cumplidos con la etapa del Hub: ningún archivo de aquí vuelve a calcular la etapa.
   7. Pendientes, Pruebas y Proyectos: cada cosa una sola vez, con quién la tiene.
   8. Todo lo que manda algo al Hub pide un segundo sí; un enlace raro no se abre.
      Lo que le llega a otra persona, o no se sabe, no se contesta aquí: se abre en su tarjeta. El detalle se lee entero.
   9. REGLA: un reporte nuevo es un Reporte vivo (un gráfico que se toca, su lista y una acción). Los de antes están en VIEJOS,
      que solo puede bajar.
   node .github/reporte-vivo.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] || path.join(__dirname, '..'), leer = f => fs.readFileSync(path.join(R, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const H = 36e5, AHORA = Date.UTC(2026, 11, 28, 18);   // mediodía en Guatemala

/* ── El Hub, con dobles ── */
const cache = {}; let hojas = {}, gastos = [], gh = null, consultas = [];
class Reloj extends Date { constructor(...a) { super(...(a.length ? a : [AHORA])); } static now() { return AHORA; } }
const ctx = { console: { log() {}, warn() {}, error() {} }, JSON, Object, Array, String, Number, Date: Reloj, Math, RegExp, encodeURIComponent, isNaN, CFG: { TZ: 'America/Guatemala' }, UNIR_DUENO_: 'ejemplo',
  CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; } }) }, PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) },
  Utilities: (z => ({ newBlob: x => ({ b: Buffer.isBuffer(x) ? x : Buffer.from(x) }), gzip: x => ({ getBytes: () => z.gzipSync(x.b) }), ungzip: x => ({ getDataAsString: () => z.gunzipSync(x.b).toString() }), base64Encode: x => x.toString('base64'), base64Decode: s => Buffer.from(s, 'base64') }))(require('zlib')),
  ssAlma_: () => ({ getSheetByName: n => hojas[n] ? { getLastRow: () => hojas[n].length + 1, getRange: (f, c, n2) => ({ getValues: () => hojas[n].slice(f - 2, f - 2 + n2) }) } : null }),
  USO_CAB_: new Array(13).fill(''), RECIBOS_HOJA_: 'ALMA_RECIBOS', RECIBOS_CAB_: new Array(13).fill(''), rddFilas_: () => gastos.map(g => ({ datos: g })), rddDeFila_: f => f.datos,
  paraClaudeGh_: u => { consultas.push(u); return gh; }, microFilasTodas_: () => [{ id: 'm1', nombre: 'Uno', prueba: { estado: 'funciono', ts: AHORA - 5 * H } }, { id: 'm2', nombre: 'Dos', prueba: { estado: 'fallo', ts: AHORA } }], regVista_: () => ({ ruta: { texto: 'Alma App › Voz' } }),
  paraClaudePrincipalSes_: s => s && s.principal ? { principal: true } : null };
vm.createContext(ctx);
const quita = (f, n) => { const s = leer('apps-script/' + f), i = s.indexOf('function ' + n + '('); let d = 0, j = s.indexOf('{', i); for (let k = j; k < s.length; k++) { if (s[k] === '{') d++; if (s[k] === '}' && !--d) return s.slice(i, k + 1); } };
vm.runInContext(leer('apps-script/reporteoperacion.js').match(/^var ROP_ZONA_MS_.*$/m)[0] + '\n' + ['ropDiaDe_', 'ropHoraDe_', 'ropDiaIni_', 'ropTs_', 'ropMasDias_'].map(n => quita('reporteoperacion.js', n)).join('\n') + '\n' + quita('reportedia.js', 'rddDias_'), ctx);
vm.runInContext(leer('apps-script/proyectoruta.js'), ctx); vm.runInContext(leer('apps-script/reportevivo.js'), ctx);

const uso = (t, f, usd, ms, bien) => [new Date(t).toISOString(), 'ALMA', f, '', '', 'x', 0, 0, 0, 0, usd, ms, bien];
const dia = (d, alma, ia, n) => ({ dia: d, gasto: { clases: { alma: { usd: alma, faltan: [] }, desarrollo: { usd: 9 }, operacion: { usd: 1 } }, proveedores: [{ id: 'anthropic', nombre: 'Claude', clase: 'alma', usd: ia || 0, lineas: [ia == null ? { usd: null, como: 'falta' } : { usd: ia, como: 'medido' }] }] }, llamadas: n == null ? { n: null, sin: 'x' } : { n, minutos: 3, cortes: 1 } });
hojas = { IA_USO: [uso(AHORA - 2 * H, 'voz', 1, 2000, 'si'), uso(AHORA - 2 * H, 'voz', .5, '', 'no'), uso(AHORA - 10 * 24 * H, 'correo', 2, 1000, 'si')],
  ALMA_RECIBOS: [[new Date(AHORA - 3 * H).toISOString(), 'whatsapp', 'QUIEN-PRIVADO', 1, '', 'PEDIDO-PRIVADO', 'contestó', '', 0, 4000, 'RESPUESTA-PRIVADA', '', 0], [new Date(AHORA - 3 * H).toISOString(), 'whatsapp', 'x', 1, '', 'x', 'error', '', 0, 6000, '', '', 0]] };
gastos = [dia('2026-12-27', 10, 6, 4), dia('2026-12-26', 5, null, null)];
gh = { total_count: 1, items: [{ title: 'La voz contesta antes', number: 7, repository_url: 'https://api.github.com/repos/ejemplo/Hub', pull_request: { merged_at: new Date(AHORA - 30 * H).toISOString() } }] };

const S = { principal: true }, r = ctx.reporteVivoApi_(S, {});
ok(r.ok && Object.keys(cache).length === 1 && JSON.stringify(ctx.reporteVivoApi_(S, {})) === JSON.stringify(r) && consultas.length === 1, '1 · el administrador principal recibe el reporte y queda 20 minutos en la caché');
ok([null, undefined, {}, { principal: false }, { usuario: 'otra' }].every(s => { const x = ctx.reporteVivoApi_(s, {}); return x.ok === false && Object.keys(x).join() === 'ok,error'; }), '1 · sin sesión o con otra persona, nada (tampoco lo de la caché)');
const cod = leer('apps-script/Código.js'); ok(/case 'reporteVivo': return json_\(reporteVivoApi_\(ses, body\)\);/.test(cod), '1 · la acción «reporteVivo» pasa la sesión a la función que comprueba');
const U = r.ia.uso, iv = r.ia.subs.findIndex(s => /Voz$/.test(s)), v = U.filter(x => x[2] === iv)[0];
ok(r.dias.length === 35 && r.dias[34] === '2026-12-28' && v.join() === [34, 10, iv, 1.5, 2, 2000, 1, 1].join(), '2 · hoy, por hora: 2 llamadas, su costo, su tiempo y su falla');
ok(U.some(x => x[0] === 24 && x[1] === -1) && r.ia.desde === r.dias[0], '2 · hace 10 días, por día; el registro completo llega hasta el primer día');
ok(ctx.rvUso_([uso(AHORA - 48 * H, 'voz', 1, 1, 'si')], r.dias, true, x => x).desde === '2026-12-27', '2 · un registro cortado: completo desde el día siguiente al primero que se leyó');
ok(r.gasto[33].alma === 10 && r.gasto[33].ia === 6 && r.gasto[32].ia === null && r.gasto[34] === null && r.gasto[0] === null && r.gasto[32].llamadas === null, '3 · un día sin fila, sin tokens leídos o sin llamadas leídas es null');
ok(!/PRIVAD/.test(JSON.stringify(r)) && r.recibos[0].join() === '34,9,whatsapp,2,10000,1', '3 · de los recibos salen solo el canal, el tiempo y las fallas');
ok(r.cambios.lista.length === 1 && r.cambios.desde === 0 && r.comprobados.length === 1, '3 · los cambios que entraron, y comprobado solo lo que alguien vio funcionar');
gh = null; const r2 = ctx.reporteVivoApi_(S, { fresco: true }); ok(r2.ok && r2.cambios === null && r2.sin.join() === 'cambios' && r2.gasto[33].alma === 10, '3 · si GitHub no contesta, solo falta eso');
ok(ctx.reporteVivoApi_(S, {}).sin.length === 0, '3 · una respuesta a medias no se guarda en la caché');

/* ── La página, sin navegador ── */
const w = { console, JSON, Object, Array, String, Number, Date, Math, RegExp, Promise, encodeURIComponent, isNaN, Infinity }; w.window = w; vm.createContext(w);
vm.runInContext(leer('js/reporte-vivo.js'), w); vm.runInContext(leer('js/reporte-vivo-alma.js'), w);
const V = w.SAReporteVivo, A = w.SAReporteVivoAlma, D = A.datosAlma(JSON.parse(JSON.stringify(r)));
ok(Math.abs(A.gasto(D, 33 * 24, 34 * 24, '').usd - 10) < 1e-9 && Math.abs(A.gasto(D, 33 * 24, 35 * 24, '').usd - 11.5) < 1e-9, '4 · el día cerrado, su total; hoy, lo medido encima');
ok(Math.abs(A.gasto(D, 33 * 24 + 12, 35 * 24, '').usd - 6.5) < 1e-9, '4 · con el dedo a medio día, la mitad de ese día (el cambio es continuo)');
ok(A.gasto(D, 0, 24 * 3, '').usd === null && A.gasto(D, 0, 72, '').sin === 3 && A.gasto(D, 31 * 24, 34 * 24, '').sin === 1, '4 · días sin leer: null y contados, nunca cero');
ok(Math.abs(A.gasto(D, 34 * 24 + 10, 34 * 24 + 11, '').usd - 1.5) < 1e-9 && A.gasto(D, 34 * 24 + 10, 34 * 24 + 11, '').medido, '4 · por hora, solo lo medido');
const D0 = A.datosAlma({ ahora: AHORA, dias: r.dias, gasto: null, ia: null, recibos: null, cambios: null, comprobados: null, sin: [] }), alma0 = A.alma(() => Promise.resolve({ ok: true })), E0 = Object.assign({}, alma0.estado, { a: 0, b: 840 });
ok(alma0.cifras(E0, D0).every(c => c.v === '—') && alma0.tabla(E0, D0).filas.length === 35 && alma0.tabla(E0, D0).filas.every(f => f.slice(1).every(c => c === 'sin dato')), '4 · sin ninguna fuente, la pantalla dice «sin dato» en todo');
const raro = A.raros([5, 5, 6, 5, null, 20, 5, 1], 2.2, 1); ok(Object.keys(raro).join() === '5' && Object.keys(A.raros([1, 1, 9], 2, 1)).length === 0 && !A.raros([.1, .1, .1, .1, .5], 2.2, 1)[4], '5 · avisa solo lo que se sale de sus 7 días, con historia y sobre un mínimo');
const dG = JSON.parse(JSON.stringify(r)); dG.gasto = r.dias.map((d, i) => i === 34 ? null : { alma: i === 33 ? 30 : 5, desarrollo: 0, operacion: 0, ia: 2, llamadas: null }); const DG = A.datosAlma(dG), EG = { a: 0, b: 840, sub: '', vistos: {} }, av = A.avisos(EG, DG);
ok(av.some(a => a.k === 'gasto' && a.dia === 33 && /6\.0 veces lo normal/.test(a.s)) && !/porque|causa|por culpa/i.test(JSON.stringify(av)), '5 · dice cuánto subió y qué coincidió, nunca que fue la causa');
const L7 = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
ok(A.pasosDe({ etapa: { n: 2, t: 'X' }, grupo: 'trabajando' }, L7).hechos === 2 && A.pasosDe({ etapa: { hecho: true, n: 6 } }, L7).hechos === 7 && A.pasosDe({ etapa: { n: 6 } }, L7).hechos === 6 && A.pasosDe({ etapa: {}, tramite: { pasos: [{ estado: 'listo' }, { estado: 'los4' }] } }, L7).total === 2, '6 · la barra: solo pasos cumplidos; llena solo cuando el Hub dice que terminó');
const mios = ['js/reporte-vivo.js', 'js/reporte-vivo-alma.js', 'alma/vivo.html'], etapas = [...leer('apps-script/progreso.js').match(/var PROGRESO_ETAPAS_ = \[[\s\S]*?\];/)[0].matchAll(/k: '(\w+)'/g)].map(m => m[1]).filter(k => k !== 'decision');
ok(mios.every(f => !etapas.some(k => new RegExp("['\"]" + k + "['\"]").test(leer(f)))), '6 · la etapa la da progresoEtapa_: sus claves no aparecen aquí');
ok(!/<em>'[^;]*%/.test(leer('js/reporte-vivo.js')) && /' de ' \+ o\.total/.test(leer('js/reporte-vivo.js')), '6 · dice «3 de 7», no un porcentaje');
const T = (id, tipo, q, h, x) => Object.assign({ id, rid: 'pj:' + id, nombre: id, ruta: { texto: 'Alma App › Voz' }, tipo, quien_espera: q, actualizado: AHORA - h * H, preguntas: [], pasos: [], donde: [] }, x);
const PV = { tarjetas: [T('a', 'decidir', 'Juan', 80, { preguntas: [{ k: 'q1', p: '¿?', o: ['Uno', 'Dos'], r: 1 }, { k: 'q2', p: '¿?', o: ['Tres'], r: 0 }] }), T('b', 'probar', 'Juan', 2, { prueba_url: 'https://hub.example/x' }), T('b2', 'probar', 'Juan', 2), T('c', 'en marcha', 'Claudio', 9), T('d', 'hecho', '', 1), T('e', 'en marcha', 'externo', 30), T('f', 'desbloquear', 'Juan', 1, { url: 'javascript:alert(1)' }), T('g', 'revisar', 'Juan', 1)] };
const env = (id, origen, x) => Object.assign({ id, titulo: id, resumen: 'RESUMEN', detalle: 'TEXTO QUE SALE', fuente: 'alma', origen, ts: AHORA - H, resolver: true, acciones: [{ url: 'https://hub.example/c' }], tarjeta: { opciones: ['Sí', 'No'] } }, x);
const ENV = [env('e1', 'promesa'), env('e2', 'amenidad'), env('e3', 'resenas'), env('e4', 'vara', { tarjeta: { opciones: ['Sí', 'No'], envio: {} } }), env('e5', 'algo_nuevo'), env('e6', '', { fuente: undefined }), env('e7', '', { fuente: 'claude', tarjeta: { opciones: ['Sí, mándalo', 'No'] } })];
const PE = { atencion: [{ id: 'pj:a~q2', titulo: 'repetida', ts: AHORA }, { id: 'k1', titulo: 'De Alma', fuente: 'alma', origen: 'vara', detalle: 'DETALLE <b>entero</b>', ts: AHORA - H, tarjeta: { opciones: ['La primera', 'La segunda'] }, recomendada: 'La segunda', resolver: true }, ...ENV], pruebas: { lista: [{ id: 'pr:b', titulo: 'repetida' }, { id: 'pv:9', titulo: 'Elegir' }] } };
const J = A.juntar(PV, PE, AHORA), por = {}; J.forEach(x => { por[x.id] = x; });
ok(J.length === 9 + ENV.length && !por['pr:b'] && !por['pj:d'] && por['pj:a'].preguntas[0].id === 'pj:a~q1', '7 · cada cosa una sola vez; lo hecho no sale; cada pregunta con su id');
ok(por['pj:a'].fila === 'juan' && por['pj:a'].mal && por['pj:c'].fila === 'claudio' && por['pj:e'].fila === 'fuera' && por['pj:b'].fila === 'juan' && por['pj:b2'].fila === 'sesion' && por['pv:9'].sin, '7 · quién la tiene (a Juan solo las pruebas de elegir), y sin fecha se dice «sin fecha»');

/* La pieza montada con lo mínimo de un navegador: cada nodo guarda su HTML y sus oyentes; el reloj lo mueve la prueba. */
function hojaMontada() {
  let t = AHORA; class Rj extends Date { static now() { return t; } }
  const nada = () => {}, nodo = n => { const c = new Set(), hijos = {}, el = { innerHTML: '', oy: {}, style: {}, firstChild: null, nextSibling: null };
    Object.assign(el, { classList: { add: k => c.add(k), remove: k => c.delete(k), toggle: nada, contains: k => c.has(k) }, addEventListener: (k, f) => (el.oy[k] = el.oy[k] || []).push(f), setAttribute: nada, getAttribute: () => null, focus: nada, contains: () => true, insertAdjacentHTML: nada,
      querySelectorAll: () => [], querySelector: s => hijos[s] || (hijos[s] = nodo(s)), appendChild: y => { el.innerHTML = y.html; } });
    if (n === '.rv-brindis') { el.firstChild = nodo(''); el.lastChild = nodo(''); } return el; };
  const plantilla = () => { const p = { content: { firstChild: null } }; Object.defineProperty(p, 'innerHTML', { set: x => { p.content.firstChild = { html: x, nextSibling: null }; } }); return p; };
  const m = { console, JSON, Object, Array, String, Number, Date: Rj, Math, RegExp, Promise, Error, isNaN, Infinity, setTimeout: () => 0, clearTimeout: nada, requestAnimationFrame: () => 1, cancelAnimationFrame: nada, addEventListener: nada, document: { createElement: plantilla, addEventListener: nada, querySelectorAll: () => [], activeElement: null } }; m.window = m;
  vm.createContext(m); vm.runInContext(leer('js/reporte-vivo.js'), m);
  const host = nodo('host'), R = m.SAReporteVivo.montar(host, { reportes: [{ id: 'x', titulo: 'x', cifras: nada, tabla: nada, secciones: [{ id: 's' }], acciones: { a: nada }, grafico: { svg: nada, gestos: false }, cargar: () => new Promise(nada) }] });
  const html = () => host.querySelector('.rv-ficha').querySelector('.rv-fc').innerHTML;
  /* Un toque de verdad: solo si el botón está pintado y encendido. */
  const toca = (k, v, clics) => { const q = html().match(new RegExp('<button[^>]* data-' + k + (v ? '="' + v + '"' : '(?=[ >])') + '[^>]*>')); if (!q || / disabled/.test(q[0])) return; const b = { getAttribute: a => a === 'data-' + k ? v : null }; host.oy.click.forEach(f => f({ target: { closest: () => b }, detail: clics || 1, stopPropagation: nada, preventDefault: nada })); };
  return { R, html, toca, pasa: ms => { t += ms; } };
}
(async () => {
  /* 8 · se recorren todas las hojas: lo que llama al Hub al elegirlo tiene que llevar segundo sí */
  const P = [], pedir = (a, x) => { P.push(a); return Promise.resolve({ ok: true }); }, malas = []; let hojasV = 0, mandan = 0;
  const al = A.alma(pedir), pe = A.pendientes(pedir), Dv = Object.assign(DG, { linea: L7, nombres: {}, prog: [{ id: 'mo:1', nombre: 'Video', ruta: 'x', etapa: { n: 1, t: 'X' }, grupo: 'frenada', motion: { reintentar: true }, actualizado: 1 }, { id: 'p', nombre: 'P', ruta: 'x', etapa: { n: 1, t: 'X', frase: 'y' }, grupo: 'trabajando', actualizado: 1 }] });
  const fichas = [], Rf = { ficha: f => fichas.push(f), pide() {}, lleva() {}, ir() {}, seccion() {}, cierra() {}, avisa() {} };
  A.avisos(EG, Dv).forEach(a => al.acciones.aviso(EG, Dv, a.id, Rf)); ['mo:1', 'p'].forEach(i => al.acciones.pedido(EG, Dv, i, Rf)); al.acciones.cambio(EG, Dv, 0, Rf); al.acciones.canal(EG, Dv, 'whatsapp', Rf); al.acciones.llamadas(EG, Dv, '', Rf); al.acciones.planes(EG, Dv, '', Rf); al.acciones.aparte(EG, Dv, '', Rf);
  const EP = pe.estado; J.forEach(x => pe.acciones.abre(EP, { l: J.slice() }, x.id, Rf));
  for (const f of fichas) { hojasV++; for (const o of f.opciones) { const n = P.length; if (o.hacer) await o.hacer(); if (P.length > n) { mandan++; if (!V.segundoSi(o)) malas.push(f.titulo + ' › ' + o.t); } } if (!f.opciones.length) malas.push(f.titulo + ' sin opciones'); }
  const deEnvio = J.filter(x => x.envio), hojaDe = id => { fichas.length = 0; pe.acciones.abre(EP, { l: J.slice() }, id, Rf); return fichas[0]; };
  ok(deEnvio.map(x => x.id).sort().join() === ENV.map(x => x.id).sort().join() && !por.k1.envio && !por['pj:a'].envio, '8 · lo que le llega a otra persona, o no se sabe, se reconoce: ' + deEnvio.length + ' de ' + ENV.length);
  ok(A.esEnvio({}, []) && A.esEnvio({ fuente: 'proyecto', tarjeta: { envio: {} } }, []) && A.esEnvio({ fuente: 'proyecto' }, ['Publicarla']) && !A.esEnvio({ fuente: 'proyecto' }, ['Uno', 'Dos']), '8 · sin saber de qué tipo es, se trata como un envío');
  ok(A.juntar({ tarjetas: [T('z', 'decidir', 'Juan', 1, { preguntas: [{ k: 'q1', p: '¿?', o: ['Uno', 'Dos'], r: 0 }] })] }, { atencion: [env('pj:z', '', { fuente: 'proyecto', tarjeta: { opciones: ['Uno'], envio: {} } })] }, AHORA)[0].envio, '8 · si la copia de un proyecto le escribe a alguien, tampoco se contesta aquí');
  ok(deEnvio.every(x => { const f = hojaDe(x.id), o = f.opciones; return o.length === 1 && !o[0].hacer && o[0].t === 'Abrirla para verla completa' && o[0].enlace === 'inicio.html?ver=pend:' + x.id && V.soloEnlace(o) && /RESUMEN/.test(f.texto) && !f.detalle; }), '8 · un envío: su resumen y un solo botón que abre su tarjeta');
  fichas.length = 0; const vistas = []; pe.acciones.todos(EP, { l: J.slice() }, '', { cierra() {}, ficha: f => { vistas.push(f.titulo); if (f.luego) f.luego(); } });
  ok(vistas.length === J.filter(x => x.fila === 'juan' && !x.envio).length && !vistas.some(t => /^e\d$/.test(t)), '8 · «Resolver N, uno tras otro» no pasa por ningún envío');
  ok(hojaDe('k1').detalle === 'DETALLE <b>entero</b>' && [hojaDe('k1'), hojaDe('pj:a')].every(f => f.i === undefined), '8 · las demás llevan su detalle entero y ninguna opción escogida');
  /* La hoja de verdad, montada con un documento de mentira: qué se pinta y qué pasa con cada toque */
  const h = hojaMontada(); let mando = 0; const manda = () => ({ titulo: 'T', detalle: 'DETALLE <b>entero</b>', opciones: [{ t: 'Uno', recomendada: true, confirma: 'Seguro', hacer() { mando++; return { ok: true }; } }, { t: 'Dos', enlace: 'gasto.html' }], despues: () => h.R.ficha(manda()) });
  const listo = () => new Promise(z => setTimeout(z, 5)), enHoja = () => /DETALLE &lt;b&gt;entero&lt;\/b&gt;/.test(h.html());
  h.R.ficha(manda()); ok(enHoja() && !/aria-checked="true"/.test(h.html()) && /data-sigue disabled/.test(h.html()), '8 · la hoja: el detalle entero, como texto, y nada escogido');
  h.toca('opc', '0'); h.toca('sigue', ''); ok(enHoja() && /data-si/.test(h.html()) && !mando, '8 · el segundo sí también lleva el detalle');
  h.toca('si', '', 1); h.pasa(599); h.toca('si', '', 1); h.pasa(600); h.toca('si', '', 2); await listo(); ok(mando === 0, '8 · un doble toque no manda nada: ni antes de 600 ms ni como segundo clic');
  h.toca('si', '', 1); h.toca('si', '', 1); await listo(); ok(mando === 1, '8 · el sí de verdad manda una sola vez');
  h.toca('opc', '0'); h.toca('sigue', ''); h.toca('si', ''); await listo(); ok(mando === 1 && !/aria-checked="true"/.test(h.html()) && !/data-si\b/.test(h.html()), '8 · al pasar a la siguiente, los toques que sobran no cuentan');
  ok(hojasV >= 14 && mandan >= 12 && !malas.length, '8 · ' + hojasV + ' hojas, ' + mandan + ' opciones que mandan algo, todas con segundo sí' + (malas.length ? ': falta en ' + malas.join(', ') : ''));
  ok(new Set(P).size && [...new Set(P)].every(a => ['claudioEscribir', 'progreso_reintentar', 'pendienteResponder', 'pendienteResolver'].includes(a)), '8 · solo usan acciones que ya existían: ' + [...new Set(P)].join(', '));
  ok(V.enlace('javascript:alert(1)') === '' && V.enlace('//x.com') === '' && V.enlace('http://x.com') === '' && V.enlace('gasto.html#a') && V.enlace('https://hub.spacioam.com/x'), '8 · un enlace de los datos: https o una página de aquí');
  ok(/&lt;b&gt;/.test(V.renglon({ t: '<b>x</b>', s: '', ac: 'a', d: '"' })) && !/[^&]"" /.test(V.renglon({ t: 'x', s: '', ac: 'a', d: '"' })), '8 · los nombres que vienen de los datos se escriben como texto');
  ok(mios.slice(0, 2).every(f => !/localStorage|sessionStorage|fetch\(|XMLHttp/.test(leer(f))), '8 · la pieza no guarda nada ni habla con la red por su cuenta');

  /* 9 · la regla */
  const falta = [al, pe].map(d => V.revisar(d)); ok(falta.every(f => !f.length), '9 · los reportes de Alma en vivo están completos ' + JSON.stringify(falta));
  ok(V.revisar({ id: 'x', titulo: 'x', cifras() {}, secciones: [1] }).length === 3 && V.revisar({ id: 'x', titulo: 'x', cifras() {}, tabla() {}, secciones: [1], acciones: { a: 1 }, grafico: { svg() {} } }).length === 1, '9 · sin gráfico, sin lista, sin acción o con un gráfico que no se mueve, la pieza se niega');
  /* Los que ya estaban antes de la Decisión 228. Esta lista solo baja: al pasar uno a la pieza, quítalo de aquí. */
  const VIEJOS = ['gasto', 'cupos', 'llamadas', 'navegacion', 'cambios', 'operacion-dia', 'operacion-mes', 'gasto-dia'];
  const c3 = { Object, String, JSON }; vm.createContext(c3); vm.runInContext(leer('apps-script/reportes.js').match(/var REP_FIJOS_ = \[[\s\S]*?\n\];/)[0], c3);
  const fijos = c3.REP_FIJOS_, vivos = fijos.filter(x => { const p = String(x.abrir || '').split(/[?#]/)[0]; return p && fs.existsSync(path.join(R, 'alma', p)) && /js\/reporte-vivo\.js/.test(leer('alma/' + p)); }).map(x => x.id), nuevos = fijos.map(x => x.id).filter(i => !vivos.includes(i) && !VIEJOS.includes(i));
  ok(vivos.includes('vivo') && !nuevos.length, '9 · todo reporte nuevo es un Reporte vivo' + (nuevos.length ? '. «' + nuevos.join('», «') + '» no lo es: descríbelo con SAReporteVivo (js/reporte-vivo.js; ejemplo: js/reporte-vivo-alma.js)' : ''));
  const sobran = VIEJOS.filter(i => vivos.includes(i) || !fijos.some(x => x.id === i)); ok(!sobran.length, '9 · la lista de los viejos está al día' + (sobran.length ? ': quita ' + sobran.join(', ') : ''));
  process.exit(fallo);
})();
