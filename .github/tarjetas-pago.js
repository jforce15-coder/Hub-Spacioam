/* Pago de tarjetas (apps-script/tarjetas.js; Juan, 18-dic-2026), con dobles y textos INVENTADOS (el repo es público:
   ningún monto, fecha ni número de tarjeta de verdad).
   1. El lector de cada banco saca contado y mínimo en Q y en US$, el corte, la fecha límite y solo los últimos 4 dígitos.
      Promerica: el texto del PDF puede venir con la etiqueta antes o después de sus números, y las dos fechas juntas.
   2. Sin los montos o la fecha, el lector no devuelve medias (no se avisa con datos a medias).
   3. Cuándo avisa: al llegar, 3 días y 1 día antes, una vez si venció; nada si «Ya pagué»; cada uno una sola vez.
   4. El aviso: la más urgente primero, contado en Q y US$, mínimo y fecha; «venció el …» si ya pasó; nunca el número
      entero de la tarjeta; «Ya pagué <banco>» como opción; «Ya pagué» marca solo esa tarjeta.
   5. Está enganchado: la rutina de cada hora, el robot, mensajes.js y sin IA (no llama al modelo).
   node .github/tarjetas-pago.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const props = {}, puestos = [];
const ctx = { console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, Error,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
  vozAvisoPoner_: (adm, t, id, o) => puestos.push({ t, id, o }) };
vm.createContext(ctx);
vm.runInContext(leer('candado.js') + '\n' + leer('avisotexto.js') + '\n' + leer('tarjetas.js'), ctx, { filename: 'tarjetas.js' });
const T = ctx;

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
[['en fila', P_FILA], ['en columnas sueltas', P_SUELTO], ['con la etiqueta después', P_DESPUES]].forEach(([n, txt]) => {
  const p = T.tarjLeerPromerica_(txt);
  ok(p && p.qtz.contado === 1111.11 && p.usd.contado === 22.22 && p.qtz.minimo === 150 && p.usd.minimo === 15 && p.corte === '2027-01-02' && p.limite === '2027-01-25' && p.ultimos === '4321',
    '1 · Promerica ' + n + ': ' + JSON.stringify(p));
});
ok(T.tarjLeerPromerica_('FECHA DE PAGO 25/01/2027 Pago Mínimo * 150.00 15.00') === null, '2 · Promerica sin el pago de contado: no devuelve medias');
ok(T.tarjFecha_('28-ENE-2027') === '2027-01-28' && T.tarjFecha_('3/2/2027') === '2027-02-03' && T.tarjFecha_('x') === '', '1 · fechas de los dos bancos');
ok(T.TARJ_BANCOS_.every(x => typeof T[x.leer] === 'function' && x.de && x.asunto && /^(cuerpo|pdf)$/.test(x.fuente)), '1 · cada banco de la tabla tiene su lector, su remitente y su fuente');

/* ── 3. Cuándo avisa ── */
const c = (lim, av, pag) => ({ limite: lim, avisos: av || {}, pagada: pag || 0 });
ok(T.tarjToca_(c('2027-01-28'), '2027-01-06') === 'llego', '3 · al llegar el estado de cuenta');
ok(T.tarjToca_(c('2027-01-28', { llego: 1 }), '2027-01-20') === '', '3 · entre medio, nada');
ok(T.tarjToca_(c('2027-01-28', { llego: 1 }), '2027-01-25') === 'd3' && T.tarjToca_(c('2027-01-28', { llego: 1, d3: 1 }), '2027-01-26') === '', '3 · 3 días antes, una sola vez');
ok(T.tarjToca_(c('2027-01-28', { llego: 1, d3: 1 }), '2027-01-27') === 'd1' && T.tarjToca_(c('2027-01-28', { llego: 1, d3: 1, d1: 1 }), '2027-01-28') === '', '3 · 1 día antes, una sola vez');
ok(T.tarjToca_(c('2027-01-28', { llego: 1, llego_dias: 20, d3: 1, d1: 1 }), '2027-01-29') === 'vencio' && T.tarjToca_(c('2027-01-28', { llego: 1, d1: 1, vencio: 1 }), '2027-01-30') === '', '3 · venció: una vez');
ok(T.tarjToca_(c('2027-01-28', { llego: 1, llego_dias: -2 }), '2027-01-31') === '', '3 · si el primer aviso ya dijo que venció, no repite');
ok(T.tarjToca_(c('2027-01-28', {}, 123), '2027-01-27') === '', '3 · «Ya pagué»: nada');

/* ── 4. El aviso ── */
const lista = [
  { clave: 'bac:9876', nombre: 'BAC', ultimos: '9876', qtz: { contado: 3210.45, minimo: 111 }, usd: { contado: 1234.56, minimo: 22 }, corte: '2027-01-05', limite: '2027-01-28' },
  { clave: 'promerica:4321', nombre: 'Promerica', ultimos: '4321', qtz: { contado: 1111.11, minimo: 150 }, usd: { contado: 22.22, minimo: 15 }, corte: '2027-01-02', limite: '2027-01-25' }
];
const a = T.avisoTexto_('tarjetas_pago', { tarjetas: T.tarjParaAviso_(lista, '2027-01-24') }), todo = a.texto + '\n' + a.datos.join('\n');
ok(/^Tienes 2 tarjetas por pagar; Promerica 4321 vence mañana\.$/.test(a.texto) && a.texto.length <= 120, '4 · la entrada nombra la más urgente: «' + a.texto + '»');
ok(a.datos.length === 2 && /^Promerica 4321: Q 1,111\.11 y US\$ 22\.22 de contado \(mín\. Q 150\.00 y US\$ 15\.00\), vence mañana$/.test(a.datos[0]) && /^BAC 9876: Q 3,210\.45 y US\$ 1,234\.56 .*vence el 28-ene$/.test(a.datos[1]) && a.datos.every(l => l.length <= 110),
  '4 · una línea por tarjeta, la más urgente primero, con contado, mínimo y fecha: ' + JSON.stringify(a.datos));
const v = T.avisoTexto_('tarjetas_pago', { tarjetas: T.tarjParaAviso_(lista, '2027-01-26') });
ok(/venció el 25-ene/.test(v.texto) && v.titulo === 'Tarjeta vencida' && /venció el 25-ene/.test(v.datos[0]), '4 · si ya pasó la fecha lo dice claro: «' + v.texto + '»');
ok(!/\d{5,}|\*{4}|XXXX/.test(todo + v.texto + v.datos.join('')), '4 · nunca el número entero de la tarjeta');

T.tarjMezclar_(JSON.parse(JSON.stringify({})), [], {}, '2027-01-24');
const s = T.tarjMezclar_({}, lista.map(x => Object.assign({ correo: 'm' + x.clave }, x)), {}, '2027-01-24');
const txt = T.tarjAvisar_({ email: 'juan@x' }, s, '2027-01-24', 'llego'), p = puestos[puestos.length - 1];
ok(txt && p.t === txt && p.o.tipo === 'tarjetas_pago' && p.o.contexto.opciones.map(o => o.texto).join('|') === 'Ya pagué todas|Ya pagué Promerica 4321|Ya pagué BAC 9876' && /^tj:20270124:/.test(p.id),
  '4 · el aviso lleva «Ya pagué» por tarjeta y un id por día: ' + JSON.stringify(p.o.contexto.opciones));
T.tarjGuardar_(s);
const r1 = T.tarjYaPague_('Ya pagué BAC 9876', p.id), st = JSON.parse(props.TARJETAS_PAGO);
ok(r1.ok && st.tarjetas['bac:9876'].pagada && !st.tarjetas['promerica:4321'].pagada && /BAC/.test(r1.respuesta), '4 · «Ya pagué BAC» marca solo esa: ' + r1.respuesta);
const r2 = T.tarjYaPague_('Ya pagué todas', p.id), st2 = JSON.parse(props.TARJETAS_PAGO);
ok(r2.ok && st2.tarjetas['promerica:4321'].pagada, '4 · «Ya pagué todas» marca las del aviso');
const s3 = T.tarjMezclar_(st2, [Object.assign({ correo: 'nuevo' }, lista[0], { corte: '2027-02-05', limite: '2027-02-28' })], {}, '2027-02-06');
ok(!s3.tarjetas['bac:9876'].pagada && !Object.keys(s3.tarjetas['bac:9876'].avisos).length, '4 · el estado de cuenta siguiente empieza de nuevo (sin «Ya pagué» ni avisos)');

/* ── 5. Enganches ── */
const TJ = leer('tarjetas.js'), MJ = leer('mensajes.js'), RH = leer('rutinahora.js'), CO = leer('Código.js');
ok(/tarjetasRutina_\(/.test(RH), '5 · corre en la Rutina de cada hora (sin disparador nuevo)');
ok(/case 'tarjetas_pago': return json_\(tarjRobot_\(body\)\)/.test(CO), '5 · robot tarjetas_pago');
ok(/tarjetas_pago:/.test(MJ) && /tarjYaPague_\(/.test(MJ), '5 · mensajes.js: tiene sus respuestas y «Ya pagué» llega a tarjYaPague_');
ok(!/claude_\(|correoAdjuntoVer_|gemini/i.test(TJ), '5 · sin IA: ni el modelo ni el lector de adjuntos con visión (Decisión 130)');
ok(!/sendEmail|GmailApp\.send|createDraft|\.reply\(|\.forward\(/.test(TJ), '5 · solo lee y avisa: no manda nada');

if (fallo) { console.log('::error::Pago de tarjetas: hay fallos'); process.exit(1); }
console.log('OK pago de tarjetas');
