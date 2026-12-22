/* LO QUE PIENSO EN DOS FASES Y UNA SOLA FORMA DE PREGUNTAR (Juan, 8-dic-2026)
   Juan: «La pantalla de Hear My Thoughts tiene 2 fases» (la librería de las órbitas: las 5 más recientes en proceso y las
   3 últimas ejecutadas; al elegir una en proceso, quien la hace narra los títulos de sus últimos 5 pasos y se queda en el
   de ahora; luego Conversar, estilo chat) y «esos 3 botones que están abajo [micrófono, campo, Enviar] … los deberíamos de
   usar en otras pantallas». Y en la captura de Conversar, «Descartar. Ya se resolvió» solo recibió «Gracias»: el pedido
   siguió abierto en desarrollo 3 días. Esta revisión, sin navegador y en segundos, con dobles:
   1. apps-script/piensa.js: la lista trae 5 en curso (los más recientes) y 3 terminados (los últimos); el detalle trae los
      títulos de sus últimos 5 pasos, el último el de ahora (de Alma y de Claudio).
   2. Una orden de cerrar en Conversar cierra de verdad (Claudio: la escalación queda descartada y su microproyecto cerrado;
      Alma: sale de la órbita), lo confirma y ya no sale en la lista. Una pregunta o una negación nunca cierran. Un solo
      camino para descartar una escalación (escalarDescartar_, apps-script/escalar.js): lo usan microCerrar_, micro_estado
      del robot (regMicroEstado_), piensaCerrar_ y el robot escalar_cerrar; el cierre de cuando Claudio responde no.
   3. js/alma-piensa.js: narracion da una línea por paso (máximo 5), la última «ahora» si sigue en curso; uno terminado cierra
      con «quedó listo» y dice qué punto del resumen suena (una sola lista). En el detalle están Narrar y Conversar, y la nube ya no (vive solo en el inicio).
   4. La barra «Pregúntame lo que quieras de esto» es una sola pieza (js/sa-pregunta.js, SAPregunta.montar): Lo que pienso
      la usa y no arma la suya; ninguna otra página copia su texto; el campo va en 16 px o más (con menos, el iPhone agranda
      la página al tocarlo); alma/inicio.html la carga antes de alma-piensa.js.
   5. js/alma-piensa.js: escuchando o conversando, la roca de arriba no tapa la primera burbuja (la pila empieza debajo de
      su hueco).
   node .github/lo-que-pienso.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const raiz = path.resolve(process.argv[2] || '.');
const leer = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');
const fallas = [];
const mal = (m) => fallas.push(m);

/* ── El Hub, con dobles ── */
const AHORA = Date.now(), MIN = 60000;
const cache = {}, llamadas = { claude: 0 };
let micros = [];
const props = {};
const ctx = {
  console: { error: () => {}, log: () => {} }, Date, JSON, Math, String, Number, Array, Object, RegExp,
  CFG: { TZ: 'America/Guatemala', MODELO_REDACTOR: 'redactor' },
  Utilities: { base64EncodeWebSafe: (b) => 'k' + String(b), computeDigest: (_, s) => s, DigestAlgorithm: { MD5: 1 }, formatDate: () => '8 dic 10:00' },
  CacheService: { getScriptCache: () => ({ get: (k) => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = v; }, remove: (k) => { delete cache[k]; } }) },
  candadoTomar_: () => () => {},
  vozWebAdmin_: () => ({ email: 'principal@ejemplo.test' }), esAdminPrincipal_: () => true,
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: (k) => { delete props[k]; } }) },
  microFilas_: () => micros.map((m) => Object.assign({}, m)),
  microCerrar_: (id, motivo) => { const m = micros.find((x) => String(x.id) === String(id)); if (!m) return { ok: false }; m.estado = 'cerrado'; ctx.escalarDescartar_(m.id, motivo); return { ok: true }; },
  MICRO_ESTADOS_: { trabajo: 'en trabajo', pregunta: 'Claude pregunta', listo: 'listo para unir', unido: 'unido', cerrado: 'cerrado' },
  claude_: () => { llamadas.claude++; return 'Voy bien, todavía no termino.'; }
};
vm.createContext(ctx);
for (const f of ['apps-script/escalar.js', 'apps-script/orbita.js', 'apps-script/pasosresumen.js', 'apps-script/piensa.js']) {
  try { vm.runInContext(leer(f), ctx, { filename: f }); } catch (e) { mal(f + ' no carga con dobles: ' + e.message); }
}
const H = ctx;
function sembrar() {
  const l = [];
  for (let i = 0; i < 7; i++) l.push({ id: 'obc' + i, nombre: 'Pedido en curso ' + i, estado: 'en_curso', desde: AHORA - (i + 1) * MIN, paso: 'Agendando', pasos: ['Revisando', 'Buscando', 'Redactando', 'Agendando'], fuente: 'segundo_plano' });
  for (let i = 0; i < 5; i++) l.push({ id: 'obh' + i, nombre: 'Pedido hecho ' + i, estado: 'listo', desde: AHORA - 60 * MIN, fin: AHORA - (i + 1) * MIN, paso: 'Listo', resultado: 'Hecho.', fuente: 'segundo_plano' });
  cache[H.orbitaClave_('principal@ejemplo.test')] = JSON.stringify(l);
  const escalar = [{ id: 'z9', micro: 'm9', email: 'principal@ejemplo.test', nombre: 'Bloquear un apartamento de prueba', para_entregar: 'Bloquear un apartamento de prueba', t: AHORA - 30 * MIN, estado: 'por_unir', prs: [], unidos: [] },
    { id: 'z8', micro: 'm8', email: 'principal@ejemplo.test', nombre: 'Otro de prueba', para_entregar: 'Otro de prueba', t: AHORA - 20 * MIN, estado: 'pedido', prs: [], unidos: [] }];
  props[H.ESCALAR_PROP_] = JSON.stringify(escalar);
  micros = [{ id: 'm9', quien: 'principal@ejemplo.test', nombre: 'Bloquear un apartamento de prueba', estado: 'en trabajo', creado: AHORA - 30 * MIN, actualizado: AHORA - 2 * MIN, ajustes: [{ de: 'juan', texto: 'Bloquear un apartamento de prueba', ts: AHORA - 30 * MIN }] }];
}
if (typeof H.piensaApi_ === 'function') {
  sembrar();
  /* 1. La librería */
  const L = H.piensaApi_({}, {});
  const ps = (L && L.procesos) || [];
  const curso = ps.filter((p) => p.estado === 'en_curso'), hechos = ps.filter((p) => p.estado !== 'en_curso');
  if (curso.length !== 5) mal('apps-script/piensa.js: «En proceso» trae ' + curso.length + ' pedidos; Juan pidió los 5 más recientes (PIENSA_CURSO_).');
  if (hechos.length !== 3) mal('apps-script/piensa.js: «Con resultado» trae ' + hechos.length + '; Juan pidió los 3 últimos ejecutados (PIENSA_HECHOS_).');
  if (curso.some((p, i) => i && p.desde > curso[i - 1].desde)) mal('apps-script/piensa.js: «En proceso» va del más reciente al más viejo.');
  if (!curso.some((p) => p.id === 'obc0') || curso.some((p) => p.id === 'obc6')) mal('apps-script/piensa.js: «En proceso» deja fuera a los más recientes (debe quedarse con los 5 más nuevos).');
  if (!hechos.some((p) => p.id === 'obh0') || hechos.some((p) => p.id === 'obh4')) mal('apps-script/piensa.js: «Con resultado» debe quedarse con los 3 que terminaron de último.');
  /* el detalle: los títulos de sus pasos */
  const dA = H.piensaApi_({}, { id: 'obc0' }), tA = ((dA && dA.linea && dA.linea.pasos) || []);
  if (!tA.length || !tA[tA.length - 1].ahora || tA.length > 5 || (dA && dA.pasos)) mal('apps-script/piensa.js: el detalle trae UNA lista de pasos (linea, máximo 5) que termina en el de ahora; trajo ' + JSON.stringify(tA) + '.');
  const dC = H.piensaApi_({}, { id: 'esz9' }), tC = ((dC && dC.linea && dC.linea.pasos) || []).map((p) => p.t);
  if (dC && dC.quien !== 'claudio') mal('apps-script/piensa.js: lo escalado lo hace Claudio (quien: claudio).');
  if (tC[0] !== 'Recibí tu pedido' || tC.length < 2) mal('apps-script/piensa.js: los pasos de Claudio van desde tu pedido hasta el de ahora; trajo ' + JSON.stringify(tC) + '.');
  /* 2. Cerrar de verdad */
  const q0 = llamadas.claude;
  const pr = H.piensaApi_({}, { id: 'esz9', pregunta: '¿Por qué no lo has cerrado?' });
  if (llamadas.claude !== q0 + 1 || (pr && pr.cerrado)) mal('apps-script/piensa.js: una pregunta («¿Por qué no lo has cerrado?») se contesta; nunca cierra el pedido.');
  const c1 = H.piensaApi_({}, { id: 'esz9', pregunta: 'Descartar. Ya se resolvió' });
  if (!c1 || !c1.ok || !c1.cerrado || !/cerr/i.test(c1.respuesta || '')) mal('apps-script/piensa.js: «Descartar. Ya se resolvió» debe cerrar el pedido y confirmarlo («Listo, lo cerré…»); devolvió ' + JSON.stringify(c1) + '.');
  if (llamadas.claude !== q0 + 1) mal('apps-script/piensa.js: una orden de cerrar no se le pasa al modelo (contestaba «Gracias» y no hacía nada).');
  const esc = () => H.escalarEntregas_();
  if ((esc().find((e) => e.id === 'z9') || {}).estado !== 'descartada') mal('apps-script/piensa.js: al cerrar lo de Claudio, su entrega queda «descartada» (escalar.js ya no la une ni la entrega).');
  if ((micros.find((m) => m.id === 'm9') || {}).estado !== 'cerrado') mal('apps-script/piensa.js: al cerrar lo de Claudio, su microproyecto se cierra (microCerrar_).');
  const c2 = H.piensaApi_({}, { id: 'obc1', pregunta: 'ciérralo, ya no hace falta' });
  if (!c2 || !c2.cerrado) mal('apps-script/piensa.js: «ciérralo» cierra también un pedido de Alma.');
  const L2 = (H.piensaApi_({}, {}).procesos || []).map((p) => p.id);
  if (L2.indexOf('esz9') >= 0 || L2.indexOf('obc1') >= 0) mal('apps-script/piensa.js / orbita.js: un pedido cerrado ya no sale en la lista ni en la órbita; siguen ' + JSON.stringify(L2.filter((x) => x === 'esz9' || x === 'obc1')) + '.');
  if (H.orbitaDesarrollo_({ email: 'principal@ejemplo.test' }, true).some((x) => x.id === 'esz9' || x.mid === 'm9')) mal('apps-script/orbita.js: orbitaDesarrollo_ no muestra lo descartado ni el microproyecto cerrado.');
  /* el único camino: un micro cerrado a mano (o con el robot) cierra su escalación; el robot escalar_cerrar pide motivo */
  if (H.escalarDescartar_('m8', 'prueba') !== 1 || (esc().find((e) => e.id === 'z8') || {}).estado !== 'descartada') mal('apps-script/escalar.js, escalarDescartar_: descarta la escalación por el id de su microproyecto.');
  if (H.escalarDescartar_('m8', 'otra vez') !== 0) mal('apps-script/escalar.js, escalarDescartar_: una ya descartada no se vuelve a tocar.');
  if (H.orbitaDesarrollo_({ email: 'principal@ejemplo.test' }, true).some((x) => x.id === 'esz8')) mal('apps-script/orbita.js: una escalación descartada no sale en la órbita.');
  const rb = H.escalarCerrarRobot_({ micro: 'm8' });
  if (!rb || rb.ok || !/motivo/i.test(rb.error || '')) mal('apps-script/escalar.js, escalarCerrarRobot_: sin motivo no cierra nada.');
  const fuente = (f) => { try { return leer(f); } catch (e) { return ''; } };
  const fnDe = (t, nom) => (t.match(new RegExp('function ' + nom + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}')) || [''])[0];
  if (!/escalarDescartar_\(/.test(fnDe(fuente('apps-script/microproyectos.js'), 'microCerrar_'))) mal('apps-script/microproyectos.js, microCerrar_: cerrar a mano también descarta su escalación (escalarDescartar_); si no, sigue en la órbita como «En desarrollo».');
  if (!/escalarDescartar_\(/.test(fnDe(fuente('apps-script/registro.js'), 'regMicroEstado_'))) mal('apps-script/registro.js, regMicroEstado_: micro_estado cerrado también descarta su escalación (escalarDescartar_), aunque el micro ya estuviera cerrado.');
  if (/escalarDescartar_\(/.test(fnDe(fuente('apps-script/microproyectos.js'), 'microRespuesta_'))) mal('apps-script/microproyectos.js, microRespuesta_: cuando Claudio responde, la escalación se entrega (escalarAlResponder_); no la descartes ahí.');
  if (!/case 'escalar_cerrar': return json_\(escalarCerrarRobot_\(body\)\)/.test(fuente('apps-script/Código.js'))) mal('apps-script/Código.js: falta la acción del robot escalar_cerrar (escalarCerrarRobot_).');
  /* las órdenes, una por una */
  const si = ['Descartar. Ya se resolvió', 'ciérralo', 'Cancélalo por favor', 'ya no hace falta', 'Dalo por resuelto', 'Olvídalo', 'descártalo, ya lo resolví yo'];
  const no = ['¿Ya lo cerraste?', 'No lo canceles todavía', 'El cierre de mes salió bien', 'cuéntame qué falta', 'revisa las cerraduras del apartamento', 'se me olvidó decirte la hora', 'todavía no lo cierres'];
  si.forEach((t) => { if (!H.piensaOrdenCerrar_(t)) mal('apps-script/piensa.js, piensaOrdenCerrar_: «' + t + '» es una orden de cerrar.'); });
  no.forEach((t) => { if (H.piensaOrdenCerrar_(t)) mal('apps-script/piensa.js, piensaOrdenCerrar_: «' + t + '» no es una orden de cerrar.'); });
} else mal('apps-script/piensa.js: falta piensaApi_.');

/* ── 3. La pantalla ── */
const piensa = leer('js/alma-piensa.js');
const caja = { window: { matchMedia: () => ({ matches: false }) }, document: {} };
caja.window.window = caja.window;
try { vm.runInNewContext(piensa, Object.assign(caja, { window: caja.window, document: caja.document }), { filename: 'alma-piensa.js' }); }
catch (e) { mal('js/alma-piensa.js no carga sin página: ' + e.message); }
const AP = caja.window.AlmaPiensa;
if (!AP || typeof AP.narracion !== 'function' || typeof AP.narrar !== 'function') mal('js/alma-piensa.js: faltan AlmaPiensa.narrar y AlmaPiensa.narracion.');
else {
  const siete = ['Recibí tu pedido', 'Revisé tu agenda', 'Revisé las reservas', 'Le escribí por WhatsApp', 'Quedé esperando su respuesta', 'Me respondió', 'Estoy haciendo el cambio'].map((t) => ({ t, a: /^(Le|Me|Quedé)/.test(t) ? 'Limpieza' : '' }));
  const n1 = AP.narracion(siete, true);
  if (n1.length !== 5) mal('js/alma-piensa.js, narracion: narra los últimos 5 pasos; dio ' + n1.length + '.');
  if (!n1[4] || !n1[4].ahora || n1.slice(0, 4).some((x) => x.ahora) || n1.map((x) => x.punto).join() !== '0,1,2,3,4') mal('js/alma-piensa.js, narracion: cada línea dice qué punto suena y se queda en el último, el de ahora.');
  const esperado = 'Primero revisé las reservas.|Luego le escribí por WhatsApp a Limpieza.|Luego quedé esperando la respuesta de Limpieza.|Luego me respondió Limpieza.|Y ahora estoy haciendo el cambio.';
  if (n1.map((x) => x.dicho).join('|') !== esperado) mal('js/alma-piensa.js, narracion: lee los títulos del resumen con a quién; dijo «' + n1.map((x) => x.dicho).join(' ') + '».');
  const n2 = AP.narracion([{ t: 'Te respondí', a: 'Tú' }], false);
  if (n2.length !== 2 || !n2[1].fin || n2[1].punto !== -1 || n2.some((x) => x.ahora)) mal('js/alma-piensa.js, narracion: uno terminado no tiene «ahora» y cierra con «quedó listo».');
  const n4 = AP.narracion([{ t: 'Recibí tu pedido', a: 'Tú' }, { t: 'No pude terminar', error: true }], false, true);
  if (n4.length !== 2 || n4[1].dicho !== 'Y al final no pude terminar.') mal('js/alma-piensa.js, narracion: si el último paso ya dice que no se pudo, no lo repite.');
  if (/ap-pasos/.test(piensa)) mal('js/alma-piensa.js: una sola lista de pasos, la del resumen (js/sa-pasos.js); Narrar marca su punto con SAPasos.suena.');
  const n3 = AP.narracion([], true);
  if (n3.length !== 1 || !n3[0].ahora) mal('js/alma-piensa.js, narracion: sin pasos todavía, una sola línea en curso («Apenas estoy empezando»).');
}
/* la primera burbuja nunca queda debajo de la roca (Juan, 8-dic-2026): con las reglas como cascada (la última que aplica gana,
   igual que el navegador), escuchando o conversando el hueco de la roca (.ap-roca: su alto, su top y su escala) termina antes
   de que empiece la pila de burbujas (.ap-pila), con aire para el borde de la roca viva */
if (AP && typeof AP.estilos === 'function') {
  const reglas = [];
  String(AP.estilos()).replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/([^{}]+)\{([^{}]*)\}/g, (_, sel, cuerpo) => {
    sel.split(',').forEach((x) => reglas.push({ sel: x.trim(), cuerpo }));
  });
  const valor = (estado, pieza, prop) => {
    let v = null;
    reglas.forEach((r) => {
      const m = r.sel.match(/^(?:\.ap((?:\.[\w-]+)*) )?\.(ap-[\w-]+)$/);
      if (!m || m[2] !== pieza || !(m[1] || '').split('.').filter(Boolean).every((c) => estado.includes(c))) return;
      const d = r.cuerpo.match(new RegExp('(?:^|;)' + prop + ':([^;]+)')); if (d) v = d[1];
    });
    return v;
  };
  const px = (t) => { const m = String(t || '').match(/\+ ?(-?[\d.]+)px\)\s*$/); return m ? +m[1] : NaN; };
  [['pedido', 'oye', 'habla'], ['pedido', 'oye'], ['pedido', 'oye', 'abierta']].forEach((cl) => {
    const estado = ['on'].concat(cl), nom = '.ap.' + cl.join('.');
    const alto = parseFloat(valor(estado, 'ap-roca', 'height')), arriba = px(valor(estado, 'ap-roca', 'top'));
    const esc = +((String(valor(estado, 'ap-roca', 'transform') || '').match(/scale\(([\d.]+)\)/) || [0, 1])[1]);
    const fin = arriba + alto / 2 + (alto * esc) / 2, pila = px(valor(estado, 'ap-pila', 'top'));
    if (!(pila >= fin + 8)) mal('js/alma-piensa.js: en ' + nom + ' la roca (hueco .ap-roca) termina en +' + Math.round(fin) + ' px y la pila de burbujas (.ap-pila) empieza en +' + pila + ' px: la roca tapa la primera burbuja. Deja la pila al menos 8 px debajo del hueco (o la roca más arriba); no escondas la roca.');
  });
} else mal('js/alma-piensa.js: falta AlmaPiensa.estilos() (las reglas de la pantalla, para revisar que la roca no tape la primera burbuja).');
if (/ap-nubeb/.test(piensa)) mal('js/alma-piensa.js: la nube «Escucha lo que pienso» ya no va dentro del pedido (ocupaba el lugar de Narrar); vive solo en el inicio.');
if (!/class="ap-oir narrar"/.test(piensa) || !/class="ap-oir otro conversar"/.test(piensa)) mal('js/alma-piensa.js: el detalle lleva abajo «Narrar» y «Conversar».');
if (!/if \(A\.dato\.en_curso !== false\) narrar\(\)/.test(piensa)) mal('js/alma-piensa.js, abrir(): uno en proceso empieza a narrar solo al llegar sus pasos.');

/* ── 4. Una sola forma de preguntar ── */
if (!/SAPregunta\.montar\(/.test(piensa)) mal('js/alma-piensa.js: Conversar usa la barra única SAPregunta.montar (js/sa-pregunta.js).');
if (/<input|getUserMedia|MediaRecorder/.test(piensa)) mal('js/alma-piensa.js: no armes otro campo ni otro micrófono; usa SAPregunta.montar (js/sa-pregunta.js).');
let sp = '';
try { sp = leer('js/sa-pregunta.js'); } catch (e) { mal('Falta js/sa-pregunta.js (la barra «Pregúntame lo que quieras de esto»).'); }
if (sp) {
  const fz = +((sp.match(/\.sap-campo\{[^"]*?font:\d+ (\d+)px/) || [])[1]);
  if (!(fz >= 16)) mal('js/sa-pregunta.js: el campo (.sap-campo) va en 16 px o más: con menos, el iPhone agranda la página al tocarlo y todo se sale por la derecha.');
  const c2 = { window: {}, document: {} }; c2.window.window = c2.window;
  try { vm.runInNewContext(sp, Object.assign(c2, { window: c2.window, document: c2.document }), { filename: 'sa-pregunta.js' }); } catch (e) { mal('js/sa-pregunta.js no carga sin página: ' + e.message); }
  if (!c2.window.SAPregunta || typeof c2.window.SAPregunta.montar !== 'function') mal('js/sa-pregunta.js: falta SAPregunta.montar(contenedor, { alEnviar }).');
  if (!/ALMA\.dictar/.test(sp)) mal('js/sa-pregunta.js: el micrófono dicta con ALMA.dictar (como las notas de voz).');
}
const inicio = leer('alma/inicio.html');
const iP = inicio.indexOf('js/sa-pregunta.js?v='), iA = inicio.indexOf('js/alma-piensa.js?v=');
if (iP < 0 || iA < 0 || iP > iA) mal('alma/inicio.html: carga js/sa-pregunta.js (con su ?v=) antes de js/alma-piensa.js.');
/* nadie copia la barra: su texto, en una cadena o en el HTML, solo en js/sa-pregunta.js */
(function buscar(dir) {
  for (const f of fs.readdirSync(path.join(raiz, dir), { withFileTypes: true })) {
    const rel = path.join(dir, f.name);
    if (f.isDirectory()) { if (!/^(\.|node_modules|docs|specs|kits|apps-script|ds)/.test(f.name)) buscar(rel); continue; }
    if (!/\.(js|html)$/.test(f.name) || rel === path.join('js', 'sa-pregunta.js')) continue;
    const t = fs.readFileSync(path.join(raiz, rel), 'utf8');
    if (/["'>]Pregúntame lo que quieras/.test(t)) mal(rel + ': la barra «Pregúntame lo que quieras de esto» es una sola pieza: usa SAPregunta.montar (js/sa-pregunta.js) en lugar de copiarla.');
  }
})('.');

if (fallas.length) { fallas.forEach((f) => console.log('::error::' + f)); console.log('✗ Lo que pienso: ' + fallas.length + ' falla(s).'); process.exit(1); }
console.log('✓ Lo que pienso: la librería (5 en curso · 3 terminados), narra sus últimos pasos y se queda en el de ahora, cerrar de verdad desde Conversar y una sola barra para preguntar; la roca no tapa la primera burbuja.');
