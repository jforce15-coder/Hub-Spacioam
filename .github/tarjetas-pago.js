/* Pago de tarjetas (apps-script/tarjetas.js; Juan, 18-dic-2026), con dobles y textos INVENTADOS (el repo es público:
   ningún monto, fecha ni número de tarjeta de verdad).
   1. El lector de cada banco saca contado y mínimo en Q y en US$, el corte, la fecha límite y solo los últimos 4 dígitos.
      Promerica: el texto del PDF puede venir con la etiqueta antes o después de sus números, y las dos fechas juntas.
   2. Sin los montos o la fecha, el lector no devuelve medias (no se avisa con datos a medias).
   3. Cuándo avisa: al llegar, 3 días y 1 día antes, el día límite, una vez si venció; nada si «Ya pagué» o sin nada que
      pagar; cada uno una sola vez; nunca en el Descanso de Juan.
   4. El aviso: la más urgente primero, contado en Q y US$, mínimo y fecha; «venció el …» si ya pasó; nunca el número
      entero de la tarjeta; «Ya pagué <banco>» como opción; «Ya pagué» marca solo esa tarjeta.
   5. El correo: si el más nuevo de un banco no se lee, no usa los anteriores; guarda el fallo y avisa a la segunda.
   6. Está enganchado: aprender() antes de la compuerta del cupo, el robot, mensajes.js, sa-destino.js y sin IA.
   7. Ningún monto ni 4 dígitos reales en el repo: solo los inventados de esta prueba.
   node .github/tarjetas-pago.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const props = {}, puestos = [];
let ponerNiega = false, gmail = {};
const msj = (id, fecha, cuerpo) => ({ getId: () => id, getDate: () => new Date(fecha), getSubject: () => 'Estado de cuenta', getPlainBody: () => cuerpo, getThread: () => ({ getId: () => 'hilo' + id }), getAttachments: () => [] });
const ctx = { console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, Error,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, hasLock: () => false, releaseLock() {} }) },
  GmailApp: { search: q => (gmail[(/from:(\S+)/.exec(q) || [])[1]] || []).map(m => ({ getMessages: () => [m] })) },
  Utilities: { formatDate: (d, tz, f) => f === 'H' ? '10' : d.toISOString().slice(0, 10) },
  agPrincipal_: () => ({ email: 'juan@x', principal: true }), cupoPermite_: () => true,
  vozAvisoPoner_: (adm, t, id, o) => { if (ponerNiega) return undefined; const n = { t, id, o }; puestos.push(n); return n; } };
vm.createContext(ctx);
vm.runInContext(leer('candado.js') + '\n' + leer('avisotexto.js') + '\n' + leer('tarjetalimite.js') + '\n' + leer('tarjetas.js'), ctx, { filename: 'tarjetas.js' });
const JUANP = { email: 'juan@x', principal: true };
const T = ctx;
const TJ0 = leer('tarjetas.js');

/* ── 1 y 2. Lectores ── */
const BAC = ' Banco X\n| |\n| *Estimado(a) Cliente: *NOMBRE INVENTADO Adjunto encontrará el estado de cuenta de su tarjeta de crédito VISA PRUEBA IN************9876 . * RESUMEN DE ESTADO DE CUENTA Pago mínimo quetzales: Q.111.00 Pago mínimo dólares: $22.00 Pago de contado quetzales: Q.3,210.45 Pago de contado dólares: $1,234.56 Fecha de corte: 05-ENE-2027 Fecha límite de pago: 28-ENE-2027 * |';
const b = T.tarjLeerBac_(BAC);
ok(b && b.qtz.contado === 3210.45 && b.usd.contado === 1234.56 && b.qtz.minimo === 111 && b.usd.minimo === 22 && b.corte === '2027-01-05' && b.limite === '2027-01-28' && b.ultimos === '9876',
  '1 · BAC: contado y mínimo en Q y US$, corte, fecha límite y los últimos 4: ' + JSON.stringify(b));
ok(T.tarjLeerBac_(BAC.replace(/Pago de contado dólares: \$1,234.56/, '')) === null && T.tarjLeerBac_(BAC.replace(/Fecha límite de pago: 28-ENE-2027/, '')) === null, '2 · BAC sin un contado o sin fecha límite: no devuelve medias');

/* Promerica: tres formas en que sale el texto del PDF (fila de la página, columnas sueltas, etiqueta después). */
const P_FILA = 'RESUMEN DE CUENTA NÚMERO DE TARJETA XXXX XXXX XXXX 4321 INFOMACIÓN DE PAGO FECHA DE CORTE 02/01/2027 FECHA DE PAGO 25/01/2027 Qtz.(Q) Dls.($) Pago al Contado 1,111.11 22.22 Pago Mínimo * 150.00 15.00 LÍMITE DE CRÉDITO Límite de crédito 99,000.00 9,000.00 TASA DE INTERÉS Mensual 1.00 1.00';
const P_SUELTO = 'NÚMERO DE TARJETA XXXX XXXX XXXX 4321 2,000.00 3.00 Saldo al Corte DISPONIBLE AL CORTE INFOMACIÓN DE PAGO FECHA DE CORTE FECHA DE PAGO 02/01/2027 25/01/2027 Pago al Contado Qtz.(Q) 1,111.11 Dls.($) 22.22 Pago Mínimo * LÍMITE DE CRÉDITO 150.00 Qtz.(Q) 15.00 Dls.($) Límite de crédito 99,000.00 9,000.00';
const P_DESPUES = 'XXXX XXXX XXXX 4321\nFECHA DE CORTE 02/01/2027\nFECHA DE PAGO 25/01/2027\nQtz.(Q) Dls.($)\nCargos por servicio 9.00 0.00 1,111.11 22.22\nPago al Contado\nIntereses por financiamiento Pago Mínimo * 150.00 15.00\nLÍMITE DE CRÉDITO Qtz.(Q) Dls.($)';
/* El orden en que el PDF real guarda el texto (issue #1999, 23-dic-2026): el cuadro de pago por columnas, primero los tres en Q y
   luego los tres en US$, con el disponible al corte pegado antes de «Saldo al Corte». Montos inventados. */
const P_COLUMNAS = 'NÚMERO DE TARJETA XXXX XXXX XXXX 4321 TOTAL PAGOS Y CRÉDITOS 120.00 1,111.11 2.00 -5.00 9,999.00 99,000.00 2,000.00 9,000.00 Saldo al Corte DISPONIBLE AL CORTE Compras y Retiros INFOMACIÓN DE PAGO FECHA DE CORTE FECHA DE PAGO 02/01/2027 25/01/2027 Pago al Contado Qtz.(Q) 1,111.11 Pago Mínimo * LÍMITE DE CRÉDITO 150.00 Qtz.(Q) Límite de crédito 99,000.00 Dls.($) 22.22 15.00 Dls.($) 9,000.00 TASA DE INTERÉS Qtz.(Q) Dls.($) Mensual 1.00 1.00';
[['en fila', P_FILA], ['en columnas sueltas', P_SUELTO], ['con la etiqueta después', P_DESPUES], ['por columnas, como el PDF real', P_COLUMNAS]].forEach(([n, txt]) => {
  const p = T.tarjLeerPromerica_(txt);
  ok(p && p.qtz.contado === 1111.11 && p.usd.contado === 22.22 && p.qtz.minimo === 150 && p.usd.minimo === 15 && p.corte === '2027-01-02' && p.limite === '2027-01-25' && p.ultimos === '4321',
    '1 · Promerica ' + n + ': ' + JSON.stringify(p));
});
ok(T.tarjLeerPromerica_('FECHA DE PAGO 25/01/2027 Pago Mínimo * 150.00 15.00') === null, '2 · Promerica sin el pago de contado: no devuelve medias');
/* El límite de crédito (tarjLimiteTexto_): la etiqueta también es el título del cuadro, con los montos de otra fila pegados.
   Decisión 146 (docs/decisiones/146-tarjeta-de-datos.md) */
{ const lim = t => { const p = T.tarjLeerPromerica_(t); return p && (p.credito ? p.credito.qtz + '/' + p.credito.usd : p.credito); };
  ok(lim(P_FILA) === '99000/9000' && lim(P_SUELTO) === '99000/9000', '1 · Promerica: el límite de crédito en Q y en US$, sin confundir el mínimo que queda junto al título');
  ok(lim(P_DESPUES) === null, '2 · sin los dos montos del límite: null, y lo demás se lee igual');
  ok(lim(P_COLUMNAS) === '99000/9000', '1 · Promerica por columnas, como el PDF real: el límite en Q y en US$, sin tomar el disponible al corte');
  ok(lim(P_COLUMNAS.replace('Dls.($) 9,000.00', 'Dls.($)')) !== '99000/9000' && T.tarjLeerPromerica_(P_COLUMNAS.replace('Dls.($) 22.22', 'Dls.($)')) === null,
    '2 · por columnas con un monto de menos: no se leen por columnas ni se toma el disponible al corte como contado');
  ok(lim(P_COLUMNAS.replace('99,000.00 Dls.($) 22.22', '99,000.00 22.22')) !== '99000/9000', '2 · seis montos sin «Dls.($)» entre la columna en Q y la de US$: no se leen por columnas');
  ok(lim(P_FILA.replace('99,000.00 9,000.00', '1,111.11 22.22')) === null && lim(P_FILA.replace('99,000.00 9,000.00', '150.00 9,000.00')) === null && lim(P_FILA.replace('99,000.00 9,000.00', '99,000.00')) === null, '2 · un par igual al contado, un límite menor que lo que se debe o un solo monto: null');
  ok(lim(P_FILA.replace('Límite de crédito 99,000.00 9,000.00', 'Límite de crédito Qtz.(Q) 99,000.00 Dls.($) 9,000.00')) === '99000/9000', '1 · con las monedas entre la etiqueta y los montos');
  ok(T.tarjLeerBac_(BAC).credito === undefined && T.TARJ_BANCOS_.map(x => !!x.credito).join() === 'false,true', '1 · BAC no trae el límite: ese lo escribe Juan'); }
ok(T.tarjFecha_('28-ENE-2027') === '2027-01-28' && T.tarjFecha_('3/2/2027') === '2027-02-03' && T.tarjFecha_('x') === '', '1 · fechas de los dos bancos');
ok(T.TARJ_BANCOS_.every(x => typeof T[x.leer] === 'function' && x.de && x.asunto && /^(cuerpo|pdf)$/.test(x.fuente)), '1 · cada banco de la tabla tiene su lector, su remitente y su fuente');

/* Montos dudosos o que no cuadran: null (mejor nada que un aviso equivocado). */
ok(T.tarjNumero_('Q.100.00-') === null && T.tarjNumero_('(Q.100.00)') === null && T.tarjNumero_('$100.00 CR') === null && T.tarjNumero_('Q.1.234,56') === null && T.tarjNumero_('Q.-5.00') === -5,
  '2 · «-» al final, paréntesis, CR o formato europeo: null; «-5.00» es saldo a favor');
ok(T.tarjLeerBac_(BAC.replace('Pago mínimo quetzales: Q.111.00', 'Pago mínimo quetzales: Q.9,999.00')) === null, '2 · un mínimo mayor que su contado no cuadra: null');
const fav = T.tarjLeerBac_(BAC.replace('Pago de contado quetzales: Q.3,210.45', 'Pago de contado quetzales: Q.-5.00').replace('Pago mínimo quetzales: Q.111.00', 'Pago mínimo quetzales: Q.0.00'));
ok(fav && fav.qtz.contado === 0 && T.tarjParaAviso_([Object.assign({ nombre: 'BAC', ultimos: '9876' }, fav)], '2027-01-06')[0].q === '', '2 · saldo a favor: esa moneda no se cobra (no sale en el aviso)');
ok(T.tarjLeerPromerica_('XXXX XXXX XXXX 4321 FECHA DE CORTE 02/01/2027 FECHA DE PAGO 25/01/2027 Compras 9.00 8.00 Cargos 7.00 Pago al Contado Pago Mínimo * 150.00 15.00') === null,
  '2 · Promerica con la fila de contado vacía: no toma montos de otra fila');
ok(T.tarjFecha_('28 de enero de 2027') === '2027-01-28' && T.tarjFecha_('28 JAN 2027') === '2027-01-28' && T.tarjFecha_('28-DEC-2027') === '2027-12-28', '1 · fechas con «de», espacios y meses en inglés');

/* ── 3. Cuándo avisa ── */
const c = (lim, av, pag) => ({ limite: lim, avisos: av || {}, pagada: pag || 0, qtz: { contado: 10 }, usd: { contado: 0 } });
ok(T.tarjToca_(c('2027-01-28'), '2027-01-06') === 'llego', '3 · al llegar el estado de cuenta');
ok(T.tarjToca_(c('2027-01-28', { llego: 1 }), '2027-01-20') === '', '3 · entre medio, nada');
ok(T.tarjToca_(c('2027-01-28', { llego: 1 }), '2027-01-25') === 'd3' && T.tarjToca_(c('2027-01-28', { llego: 1, d3: 1 }), '2027-01-26') === '', '3 · 3 días antes, una sola vez');
ok(T.tarjToca_(c('2027-01-28', { llego: 1, d3: 1 }), '2027-01-27') === 'd1' && T.tarjToca_(c('2027-01-28', { llego: 1, d3: 1, d1: 1 }), '2027-01-27') === '', '3 · 1 día antes, una sola vez');
ok(T.tarjToca_(c('2027-01-28', { llego: 1, d3: 1, d1: 1 }), '2027-01-28') === 'd0' && T.tarjToca_(c('2027-01-28', { llego: 1, d3: 1, d1: 1, d0: 1 }), '2027-01-28') === '', '3 · el mismo día límite, una vez');
ok(T.tarjToca_(c('2027-01-28', { llego: 1, llego_dias: 20, d3: 1, d1: 1 }), '2027-01-29') === 'vencio' && T.tarjToca_(c('2027-01-28', { llego: 1, d1: 1, vencio: 1 }), '2027-01-30') === '', '3 · venció: una vez');
ok(T.tarjToca_(c('2027-01-28', { llego: 1, llego_dias: -2 }), '2027-01-31') === '', '3 · si el primer aviso ya dijo que venció, no repite');
ok(T.tarjToca_(c('2027-01-28', {}, 123), '2027-01-27') === '' && T.tarjToca_(Object.assign(c('2027-01-28'), { qtz: { contado: 0 } }), '2027-01-27') === '', '3 · «Ya pagué» o nada que pagar: nada');
{ const x = c('2027-01-28'); T.tarjMarcar_(x, 'llego', '2027-01-27', 5);
  ok(x.avisos.d3 === 5 && x.avisos.d1 === 5 && !x.avisos.d0 && T.tarjToca_(x, '2027-01-27') === '', '3 · si el estado de cuenta llega a 1 día, el aviso de llegada cubre el de 3 y el de 1 día'); }
ok(/jornadaFase_\(adm, ms\)\.fase !== 'descanso'/.test(leer('tarjetas.js')) && !/TARJ_HORAS_/.test(leer('tarjetas.js')), '3 · la ventana es la de La jornada de Alma (nunca en el Descanso de Juan, en su zona)');

/* ── 4. El aviso ── */
const lista = [
  { clave: 'bac:9876', nombre: 'BAC', ultimos: '9876', qtz: { contado: 3210.45, minimo: 111 }, usd: { contado: 1234.56, minimo: 22 }, corte: '2027-01-05', limite: '2027-01-28', hilo: 'hilobac1' },
  { clave: 'promerica:4321', nombre: 'Promerica', ultimos: '4321', qtz: { contado: 1111.11, minimo: 150 }, usd: { contado: 22.22, minimo: 15 }, corte: '2027-01-02', limite: '2027-01-25', hilo: 'hiloprom1' }
];
const a = T.avisoTexto_('tarjetas_pago', { tarjetas: T.tarjParaAviso_(lista, '2027-01-24') }), todo = a.texto + '\n' + a.datos.join('\n');
ok(/^Tienes 2 tarjetas por pagar; la Promerica 4321 vence mañana\.$/.test(a.texto) && a.texto.length <= 120, '4 · la entrada nombra la más urgente: «' + a.texto + '»');
ok(a.datos.length === 2 && a.datos[0] === 'Promerica 4321: contado Q 1,111.11 + US$ 22.22 · mínimo Q 150.00 + US$ 15.00 · vence mañana' && /^BAC 9876: contado Q 3,210\.45 \+ US\$ 1,234\.56 · mínimo .* · vence el 28-ene$/.test(a.datos[1]) && a.datos.every(l => l.length <= 110),
  '4 · una línea por tarjeta, la más urgente primero, con contado, mínimo y fecha: ' + JSON.stringify(a.datos));
ok(!a.voz && !/\d\.\d\d/.test(a.texto), '4 · al oído sin montos: solo cuántas son y cuál vence');
const v = T.avisoTexto_('tarjetas_pago', { tarjetas: T.tarjParaAviso_(lista, '2027-01-26') });
ok(/venció el 25-ene/.test(v.texto) && v.titulo === 'Tarjeta vencida' && /venció el 25-ene/.test(v.datos[0]), '4 · si ya pasó la fecha lo dice claro: «' + v.texto + '»');
ok(!/\d{5,}|\*{4}|XXXX/.test(todo + v.texto + v.datos.join('')), '4 · nunca el número entero de la tarjeta');

const MJ0 = leer('mensajes.js');
{ const sa = T.tarjMezclar_({}, [lista[0]], {}, '2027-01-24'); T.tarjAvisar_(JUANP, sa, '2027-01-24', 'llego'); const ida = puestos[puestos.length - 1].id;
  T.tarjMezclar_(sa, [lista[1]], {}, '2027-01-24'); T.tarjAvisar_(JUANP, sa, '2027-01-24', 'llego'); const idb = puestos[puestos.length - 1].id;
  ok(ida !== idb && /^tj:20270124:llego:[0-9a-z]{6}$/.test(idb) && !/9876|4321/.test(ida + idb), '4 · una tarjeta que llega más tarde el mismo día tiene su propio aviso (el id lleva sus tarjetas, sin los dígitos): ' + ida + ' · ' + idb);
  const sv = { avisos: {} }; for (let i = 0; i < 25; i++) sv.avisos['z' + i] = { ts: 1000 - i }; sv.avisos.a = { ts: 5000 }; T.tarjGuardar_(sv);
  const av = JSON.parse(props.TARJETAS_PAGO).avisos; delete props.TARJETAS_PAGO;
  ok(Object.keys(av).length === 20 && av.a && av.z0 && !av.z24, '4 · los avisos guardados se recortan por la hora en que se guardaron, no por su nombre'); }
const s = T.tarjMezclar_({}, lista.map(x => Object.assign({ correo: 'm' + x.clave }, x)), {}, '2027-01-24');
ok(T.tarjAvisar_({ email: 'otro@x' }, s, '2027-01-24', 'llego') === '', '4 · solo al administrador principal');
ponerNiega = true; ok(T.tarjAvisar_(JUANP, s, '2027-01-24', 'llego') === '' && !(s.avisos || {})['tj:20270124:llego'], '4 · si el aviso no quedó puesto, no se marca como avisado'); ponerNiega = false;
const txt = T.tarjAvisar_(JUANP, s, '2027-01-24', 'llego'), p = puestos[puestos.length - 1], ops = p.o.contexto.opciones;
ok(txt && p.o.tipo === 'tarjetas_pago' && ops.map(o => o.texto).join('|') === 'Ver el estado de cuenta|Ya pagué Promerica 4321|Ya pagué BAC 9876|Más tarde' && ops[0].ir && ops[0].recomendada && ops[3].despues && /^tj:20270124:/.test(p.id),
  '4 · respuestas rápidas: ver el estado de cuenta (abre), «Ya pagué» por tarjeta y «Más tarde»: ' + JSON.stringify(ops));
T.tarjGuardar_(s);
ok(JSON.stringify(T.tarjDonde_(p.id)) === '{"t":"correo","id":"hiloprom1"}', '4 · «Ver el estado de cuenta» abre el correo de la más urgente');
const r0 = T.tarjYaPague_('ya pagué', p.id);
ok(!r0.ok && /Cuál pagaste/.test(r0.error), '4 · «ya pagué» suelto con dos tarjetas: pregunta cuál');
const n0 = puestos.length, r1 = T.tarjYaPague_('Ya pagué BAC', p.id, JUANP), st = JSON.parse(props.TARJETAS_PAGO), p1 = puestos[puestos.length - 1];
ok(r1.ok && st.tarjetas['bac:9876'].pagada && !st.tarjetas['promerica:4321'].pagada, '4 · «Ya pagué BAC» (sin dígitos, una sola de BAC) marca solo esa: ' + r1.respuesta);
ok(puestos.length === n0 + 1 && !r1.sigue && p1.id !== p.id && p1.o.contexto.opciones.map(o => o.texto).join('|') === 'Ver el estado de cuenta|Ya pagué Promerica 4321|Más tarde' && st.avisos[p1.id].claves.join() === 'promerica:4321',
  '4 · «Ya pagué» de una no deja sin aviso a la otra: sale otro aviso solo con la que falta');
{ const g = props.TARJETAS_PAGO, sx = JSON.parse(g); sx.tarjetas['bac:9876'].pagada = 0; delete sx.tarjetas['bac:9876'].pagadas; T.tarjGuardar_(sx); ponerNiega = true;
  const rs = T.tarjYaPague_('Ya pagué BAC', p.id, JUANP); ponerNiega = false; props.TARJETAS_PAGO = g;
  ok(rs.ok && rs.sigue, '4 · si el aviso con las que faltan no quedó puesto, el que respondió sigue abierto (sigue)'); }
ok(/var sigue = !!\(r && r\.sigue\)/.test(MJ0) && /if \(!sigue\) mensajeLeidoApi_\(/.test(MJ0), '4 · mensajes.js no cierra el aviso si quedan tarjetas sin otro aviso');
const r2 = T.tarjYaPague_('ya pagué', p.id), st2 = JSON.parse(props.TARJETAS_PAGO);
ok(r2.ok && st2.tarjetas['promerica:4321'].pagada, '4 · «ya pagué» suelto con una sola pendiente: esa');
{ const s2 = T.tarjMezclar_({}, [lista[0], Object.assign({}, lista[0], { clave: 'bac:1111', ultimos: '1111' })], {}, '2027-01-24'); T.tarjGuardar_(s2);
  const rr = T.tarjYaPague_('Ya pagué BAC', 'nada'), r4 = T.tarjYaPague_('ya pagué la 1111', 'nada'), s4 = JSON.parse(props.TARJETAS_PAGO);
  ok(!rr.ok && /9876 o 1111/.test(rr.error) && r4.ok && s4.tarjetas['bac:1111'].pagada && !s4.tarjetas['bac:9876'].pagada, '4 · dos de BAC: pregunta cuál; con los 4 dígitos marca esa'); }
const s3 = T.tarjMezclar_(st2, [Object.assign({ correo: 'nuevo' }, lista[0], { corte: '2027-02-05', limite: '2027-02-28' })], {}, '2027-02-06');
ok(!s3.tarjetas['bac:9876'].pagada && !Object.keys(s3.tarjetas['bac:9876'].avisos).length, '4 · el estado de cuenta siguiente empieza de nuevo (sin «Ya pagué» ni avisos)');
const s5 = T.tarjMezclar_(s3, [Object.assign({ correo: 'viejo' }, lista[0])], {}, '2027-02-06');
ok(s5.tarjetas['bac:9876'].corte === '2027-02-05', '4 · uno más viejo no reemplaza al más nuevo');

/* ── 5. El correo: el más nuevo que falla no deja pasar a los anteriores; el fallo se guarda y no se reintenta en seguida ── */
{
  const DE = T.TARJ_BANCOS_[0].de, MALO = 'Estado de cuenta sin montos';
  gmail = { [DE]: [msj('nuevo1', '2027-02-06', MALO), msj('viejo1', '2027-01-06', BAC)] };
  const l1 = T.tarjLeerCorreo_({}, { ahora: 1000 });
  ok(!l1.tarjetas.length && l1.fallos.bac && l1.fallos.bac.hilo === 'hilonuevo1' && l1.vistos.nuevo1.fallo && !l1.vistos.viejo1, '5 · el más nuevo no se pudo leer: no usa el anterior y guarda el fallo');
  const l2 = T.tarjLeerCorreo_({ vistos: l1.vistos }, { ahora: 1000 + 600000 });
  ok(l2.fallos.bac && l2.vistos.nuevo1.veces === 1, '5 · antes de 1 h no lo vuelve a intentar');
  const l3 = T.tarjLeerCorreo_({ vistos: l1.vistos }, { ahora: 1000 + 3700000 });
  ok(l3.vistos.nuevo1.veces === 2 && l3.fallos.bac.veces === 2, '5 · a la hora lo intenta otra vez (segundo fallo)');
  ok(!JSON.stringify(l3.vistos).match(/3210|contado/), '5 · en vistos solo la marca de leído o el fallo, sin montos');
  const sf = {}; const t1 = T.tarjAvisarFallo_(JUANP, sf, 'bac', l3.fallos.bac, '2027-02-06'), t2 = T.tarjAvisarFallo_(JUANP, sf, 'bac', l3.fallos.bac, '2027-02-06');
  ok(t1 && !t2 && puestos[puestos.length - 1].o.tipo === 'tarjetas_error' && JSON.stringify(T.tarjDonde_ ? sf.avisos[puestos[puestos.length - 1].id] : '').indexOf('hilonuevo1') >= 0,
    '5 · a la segunda falla seguida, un aviso a Juan con el enlace a ese correo (una vez)');
  gmail = { [DE]: [msj('nuevo2', '2027-02-06', BAC.replace('05-ENE-2027', '05-FEB-2027').replace('28-ENE-2027', '28-FEB-2027'))] };
  const l4 = T.tarjLeerCorreo_({}, { ahora: 1000 });
  ok(l4.tarjetas.length === 1 && l4.vistos.nuevo2.clave === 'bac:9876' && !l4.vistos.nuevo2.r, '5 · leído: queda la marca con su tarjeta');
  const l5 = T.tarjLeerCorreo_({ vistos: l4.vistos, tarjetas: { 'bac:9876': l4.tarjetas[0] } }, { ahora: 2000 });
  ok(l5.tarjetas.length === 1 && l5.tarjetas[0].correo === 'nuevo2', '5 · ya leído: usa lo guardado sin volver a leerlo');
  /* el cupo frena el PDF a medias: es «espera», no un fallo (ni vistos ni aviso de error) */
  const DP = T.TARJ_BANCOS_[1].de, pdfMsj = Object.assign(msj('pdf1', '2027-02-06', ''), { getAttachments: () => [{ getContentType: () => 'application/pdf', getName: () => 'e.pdf' }] });
  gmail = { [DP]: [pdfMsj] }; const orig = T.tarjPdfTexto_; let convertidos = 0;
  T.CUPO_RESERVA_ERROR_ = 'Cupo de Google en reserva (para entrar): esto vuelve cuando baje el uso.';
  T.tarjPdfTexto_ = () => { convertidos++; throw new Error(T.CUPO_RESERVA_ERROR_); };
  const l6 = T.tarjLeerCorreo_({}, { ahora: 1000 });
  ok(l6.espera.join() === 'Promerica' && !l6.vistos.pdf1 && !l6.fallos.promerica && !l6.errores.length, '5 · si lo que frenó el PDF es el cupo: espera, sin fallo en vistos ni aviso de error');
  convertidos = 0; const en = T.tarjRobot_({ ensayo: true });
  ok(convertidos === 0 && en.espera.join() === 'Promerica', '5 · el ensayo del robot no convierte un PDF (ese banco sale en «espera»)');
  T.tarjPdfTexto_ = orig; delete T.CUPO_RESERVA_ERROR_;
  /* Los leídos antes de que existiera el lector del límite: se vuelven a leer una vez, solo para eso. */
  gmail = { [DP]: [pdfMsj] }; let lecturas = 0, texto = P_FILA; T.tarjPdfTexto_ = () => { lecturas++; if (texto instanceof Error) throw texto; return texto; };
  const g0 = { clave: 'promerica:4321', correo: 'pdf1', qtz: { contado: 7 }, usd: { contado: 0 }, pagadas: { qtz: 5 } }, vuelta = (g, v, o) => T.tarjLeerCorreo_({ vistos: { pdf1: Object.assign({ ts: 1, clave: 'promerica:4321' }, v) }, tarjetas: { 'promerica:4321': g } }, Object.assign({ ahora: 2000 }, o));
  const r1 = vuelta(g0), g1 = r1.tarjetas[0];
  ok(lecturas === 1 && g1.credito.qtz === 99000 && g1.qtz.contado === 7 && g1.pagadas.qtz === 5 && !r1.fallos.promerica, '5 · un estado de cuenta leído antes: saca su límite sin tocar montos ni lo pagado');
  vuelta(g1); vuelta(Object.assign({}, g0, { credito: null })); vuelta(g0, {}, { sinPdf: true }); ok(lecturas === 1, '5 · con el límite leído (o sin él en el PDF), o en un ensayo, no se vuelve a leer');
  texto = new Error('x'); const r2 = vuelta(g0), r3 = vuelta(g0, { lim: 2 });
  ok(r2.vistos.pdf1.lim === 1 && r2.tarjetas[0].credito === undefined && r3.tarjetas[0].credito === null && !r2.fallos.promerica && !r2.errores.length, '5 · si falla, 3 intentos y ya: nunca es un aviso de error');
  T.cupoPermite_ = () => false; lecturas = 0; const r4 = vuelta(g0); ok(lecturas === 0 && r4.tarjetas[0] && !r4.espera.length, '5 · sin cupo no se lee y la tarjeta sigue como estaba'); T.cupoPermite_ = () => true;
  /* dos Promerica por releer: un solo PDF por vuelta (cada uno tarda y gasta cupo) */
  lecturas = 0; texto = P_FILA; gmail = { [DP]: [pdfMsj, Object.assign({}, pdfMsj, { getId: () => 'pdf2' })] };
  const dos = T.tarjLeerCorreo_({ vistos: { pdf1: { ts: 1, clave: 'promerica:4321' }, pdf2: { ts: 1, clave: 'promerica:9876' } }, tarjetas: { 'promerica:4321': g0, 'promerica:9876': Object.assign({}, g0, { clave: 'promerica:9876', correo: 'pdf2' }) } }, { ahora: 2000 });
  ok(dos.tarjetas.length === 2 && lecturas === 1 && dos.tarjetas.filter(x => x.credito).length === 1, '5 · con dos por releer, un solo PDF por vuelta: ' + lecturas);
  /* un mes sin poder leer el límite */
  const mes = (n, x) => Object.assign({ clave: 'promerica:4321', corte: '2027-0' + n + '-02', limite: '2027-0' + n + '-25', correo: 'c' + n, recibido: n * 1000, qtz: { contado: 7 }, usd: { contado: 0 } }, x);
  let sm = T.tarjMezclar_({}, [mes(1, { credito: { qtz: 99000, usd: 9000 } })], {}); sm = T.tarjMezclar_(sm, [mes(2, { credito: null })], {}); const cm = sm.tarjetas['promerica:4321'];
  ok(cm.corte === '2027-02-02' && cm.credito.qtz === 99000 && T.tarjLimiteDe_(cm, {}).qtz === 99000 && T.tarjLimiteDe_(cm, { 'promerica:4321': { q: 9000, d: 0, ts: 1500 } }).qtz === 9000, '5 · si un mes no se puede leer el límite, sigue el último leído, y no le gana a uno escrito después');
  ok(T.tarjMezclar_(sm, [mes(3, { credito: { qtz: 9000, usd: 0 } })], {}).tarjetas['promerica:4321'].credito.qtz === 9000, '5 · y al leerse uno nuevo, manda ese');
  T.tarjPdfTexto_ = orig; gmail = {};
}
ok(/method: 'delete'/.test(TJ0) && /TARJ_CANAL_, true\)/.test(TJ0) && !/setTrashed/.test(TJ0) && /function tarjetasRutina_[\s\S]{0,400}tarjBorrarTemporal_\(''\)/.test(TJ0),
  '5 · el documento temporal se borra de verdad (DELETE esencial, no a la papelera) y cada vuelta empieza borrando lo pendiente');

/* La notificación push (pushapp.js): sin montos ni dígitos de la tarjeta en la pantalla bloqueada ni en OneSignal */
{
  const PS = leer('pushapp.js'), sacar = (src, nombre) => { const i = src.indexOf('function ' + nombre + '('); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } } return src.slice(i, j + 1); };
  const at = T.avisoTexto_('tarjetas_pago', { tarjetas: T.tarjParaAviso_(lista, '2027-01-24') });
  const px = { String, JSON, Number, retLeer_: () => [], pendFilas_: () => [], vozAvisoSalida_: () => ({ texto: at.texto, titulo: at.titulo, lineas: at.datos, nivel: 2 }),
    notifTipo_: () => 'avisos', notifAjustesDe_: () => ({ avisos: { vista: 'siempre' } }), notifLlega_: () => true, mensajeIsla_: () => 'accion',
    pushAppExterno_: () => 'x', pushAppUuid_: () => 'u', pushAppClave_: () => 'k', PUSH_APP_TTL_: 60, NOTIF_GENERICO_: 'Alma', notifGenerico_: () => 'Alma', notifVeTexto_: (a) => a.vista !== 'nunca' };
  vm.createContext(px); vm.runInContext(['avisoSinDatos_', 'avisoFuera_'].map(f => sacar(leer('avisotexto.js'), f)).join('\n') + sacar(PS, 'pushAppCuerpo_'), px);
  /* Decisión 150: ni códigos, teléfonos ni correos en lo que sale, aunque vengan con palabras en medio; el número de un apartamento se queda. */
  [['El código de la puerta es 9876#', /9876/], ['El código es 9876', /9876/], ['código de la puerta: 9876', /9876/], ['The door code is 9876', /9876/],
    ['PIN de la caja 4321', /4321/], ['La clave del wifi es casa9876', /casa9876/], ['Entra con 9876#', /9876/], ['Escribe al +502 5555 0142 o a ana@prueba.test', /5555|ana@/]
  ].forEach(([t, malo]) => ok(!malo.test(px.avisoSinDatos_(t)), '4 · sale limpio: «' + t + '» → «' + px.avisoSinDatos_(t) + '»'));
  ok(px.avisoSinDatos_('Falta el código de la extensión · Edificio 4321') === 'Falta el código de la extensión · Edificio 4321', '4 · el número del apartamento se queda');
  ['function pushA_', 'function pushNuevo_'].forEach(f => { const C = leer('Código.js'), i = C.indexOf(f); ok(/avisoSinDatos_/.test(C.slice(i, C.indexOf('\n}', i))), '4 · la push web también limpia (' + f.slice(9) + ')'); });
  ['tarjetas_pago', 'tarjetas_error'].forEach(tp => {
    const cu = px.pushAppCuerpo_({ email: 'j', nombre: 'J' }, { id: 'tj:1', tipo: tp }, { app: 'a' }), js = JSON.stringify(cu.body);
    ok(!cu.body.data.alma.lineas && !/\d\.\d\d|9876|4321/.test(js) && /Tienes 2 tarjetas por pagar; la Promerica vence mañana/.test(cu.body.contents.es), '4 · push de ' + tp + ': solo el texto de entrada, sin montos ni los 4 dígitos: «' + cu.body.contents.es + '»');
  });
}

/* ── 6. Enganches ── */
const TJ = leer('tarjetas.js'), MJ = leer('mensajes.js'), CO = leer('Código.js');
const ap = CO.slice(CO.indexOf('function aprender()')), iT = ap.indexOf('tarjetasRutina_('), iC = ap.indexOf("if (!cupoPermite_('fondo'))");
ok(iT > 0 && iC > 0 && iT < iC, '6 · corre cada hora en aprender(), ANTES de la compuerta del cupo de fondo');
ok(/cupoPermite_\('pedido'\)/.test(TJ) && /pdfs >= 1/.test(TJ), '6 · el PDF: solo con el cupo de «pedido» y 1 por vuelta');
ok(/case 'tarjetas_pago': return json_\(tarjRobot_\(body\)\)/.test(CO), '6 · robot tarjetas_pago');
ok(/tarjetas_pago:/.test(MJ) && /tarjYaPague_\(/.test(MJ) && /if \(!r\.ok\) return r;/.test(MJ), '6 · mensajes.js: sus respuestas; «Ya pagué» llega a tarjYaPague_ y, si no se sabe cuál, vuelve la pregunta');
ok(/dd\.t === "correo"/.test(fs.readFileSync(path.join(DIR, '..', 'js', 'sa-destino.js'), 'utf8')), '6 · la ventanita abre el correo del banco');
ok(!/claude_\(|correoAdjuntoVer_|gemini/i.test(TJ), '6 · sin IA: ni el modelo ni el lector de adjuntos con visión (Decisión 131)');
ok(!/sendEmail|GmailApp\.send|createDraft|\.reply\(|\.forward\(/.test(TJ), '6 · solo lee y avisa: no manda nada');

/* ── 7. Ningún dato real en el repo (público): solo los montos y los 4 dígitos inventados de esta prueba ── */
{
  const RAIZ = path.join(DIR, '..'), AT = leer('avisotexto.js');
  const archivos = [['apps-script/tarjetas.js', TJ], ['apps-script/avisotexto.js (tarjetas)', AT.slice(AT.indexOf("case 'tarjetas_pago'"), AT.indexOf("default: out ="))], ['.github/tarjetas-pago.js', fs.readFileSync(__filename, 'utf8')]];
  const sp = path.join(RAIZ, 'specs', '2026-12-18-pago-de-tarjetas'); if (fs.existsSync(sp)) fs.readdirSync(sp).forEach(f => archivos.push(['specs/2026-12-18-pago-de-tarjetas/' + f, fs.readFileSync(path.join(sp, f), 'utf8')]));
  const dec = path.join(RAIZ, 'docs', 'decisiones'); fs.readdirSync(dec).filter(f => /tarjetas/.test(f)).forEach(f => archivos.push(['docs/decisiones/' + f, fs.readFileSync(path.join(dec, f), 'utf8')]));
  /* y todo archivo del repo que hable de esto («tarjetas_pago» o «Ya pagué»): las líneas cerca de esas palabras */
  const ya = new Set(archivos.map(x => x[0].split(' ')[0])), recorrer = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const f = path.join(d, e.name); if (e.isDirectory()) { if (!/^(\.git|node_modules|__pycache__)$/.test(e.name)) recorrer(f); return; }
    if (!/\.(js|md|json|ya?ml|html|txt|gs)$/.test(e.name)) return;
    const rel = path.relative(RAIZ, f).split(path.sep).join('/'); if (ya.has(rel)) return;
    const t = fs.readFileSync(f, 'utf8'); if (!/tarjetas_pago|Ya pagu[eé]/i.test(t)) return;
    const ls = t.split('\n'), cerca = []; ls.forEach((l, i) => { if (/tarjetas_|ya pagu|tarjeta|estado de cuenta/i.test(l)) for (let k = Math.max(0, i - 3); k <= Math.min(ls.length - 1, i + 3); k++) cerca[k] = ls[k]; });
    archivos.push([rel, cerca.filter(x => x != null).join('\n'), 'estricto']);
  });
  recorrer(RAIZ);
  const MONTOS = ['3,210.45', '1,234.56', '111.00', '22.00', '1,111.11', '22.22', '150.00', '15.00', '2,000.00', '3.00', '9.00', '0.00', '99,000.00', '9,000.00', '1.00', '120.00', '-5.00', '5.00', '100.00', '9,999.00', '8.00', '7.00', '1.234', '1.23', '2.00'];
  const DIGITOS = ['9876', '4321', '1111'];
  const malos = [];
  /* estricto (los archivos de otras piezas): solo un monto con Q o $ y los dígitos tras XXXX, **** o «termina en» */
  archivos.forEach(([n, t, estricto]) => {
    const bien = MONTOS.map(x => Number(x.replace(/,/g, '')));
    (t.match(estricto ? /(?:Q\.?|US\$|\$)\s?-?\d[\d,]*\.\d{2}(?!\d)/g : /(?<![\d,])-?\d[\d,]*\.\d{2}(?!\d)/g) || []).map(m => m.replace(/^(?:Q\.?|US\$|\$)\s?/, '')).forEach(m => { if (bien.indexOf(Number(m.replace(/,/g, ''))) < 0) malos.push(n + ': monto ' + m); });
    (t.match(estricto ? /(?:[*Xx]{4}[\s*Xx]*|termina(?:da)? en )(\d{4})\b/g : /(?:[*Xx]{4}[\s*Xx]*|termina(?:da)? en |\b[A-Za-z]+ )(\d{4})\b/g) || []).forEach(m => { const d4 = m.slice(-4); if (!/^(19|20)\d\d$/.test(d4) && DIGITOS.indexOf(d4) < 0) malos.push(n + ': 4 dígitos ' + m.trim()); });
  });
  ok(!malos.length, '7 · ningún monto ni 4 dígitos que no sean los inventados (el repo es público; Decisión 131): ' + (malos.slice(0, 6).join(' · ') || 'limpio'));
}

if (fallo) { console.log('::error::Pago de tarjetas: hay fallos'); process.exit(1); }
console.log('OK pago de tarjetas');
