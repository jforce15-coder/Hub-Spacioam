/* Prueba con dobles del Resumen de pasos (Juan, 18-dic-2026: «sus últimos cinco pasos, qué hizo, qué asignó, a
   quién se lo mandó, y que desde ahí se le pueda dar seguimiento»). Corre las funciones reales del Hub y de la pantalla, sin
   Google ni navegador:
   1. lo que Alma hizo, dicho con las palabras de Juan y a quién; nunca el nombre de una herramienta, un código ni un teléfono;
   2. el turno: la hora de cada paso, lo que solo revisó y que se guarda una sola vez, con el mensaje de ese turno;
   3. el chat: la respuesta en vivo, un saludo sin resumen, lo que sigue en segundo plano y el cierre de una solicitud anterior;
   4. Lo que pienso: Claudio y Alma, en curso, terminado, con falla, detenido y sin pasos;
   5. «Seguir»: a la misma solicitud, solo si es de quien escribe, y no como pregunta de estado;
   6. la pantalla (js/sa-pasos.js): 5 puntos, el detalle, ampliar, seguir, vacío y error, siempre como texto;
   7. el cableado y que nadie más pinte ni arme el resumen.
   Decisión 147 (docs/decisiones/147-el-resumen-de-pasos.md)
   node .github/resumen-pasos.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] && !/apps-script/.test(process.argv[2]) ? process.argv[2] : path.join(__dirname, '..');
let fallo = 0; const ok = (c, m, x) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + (x === undefined ? '' : ' · salió ' + JSON.stringify(x))); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const AG = leer('apps-script/agente.js'), CHAT = leer('apps-script/chat.js'), COD = leer('apps-script/Código.js'), PIENSA = leer('apps-script/piensa.js');
const sacar = (src, n) => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{(?:[^\\n]*\\}\\n|[\\s\\S]*?\\n\\})').exec(src); if (!m) throw new Error('no encontré ' + n); return m[0]; };

const cache = {}, temas = {}, errores = [];
const H = { console: { log() {}, error: (e) => errores.push(String(e)) }, JSON, Date, Math, String, Number, Object, Array, RegExp, isNaN,
  CFG: { TZ: 'America/Guatemala' }, MICRO_ESTADOS_: { trabajo: 'en trabajo', listo: 'listo', pregunta: 'pregunta', unido: 'unido', cerrado: 'cerrado' },
  CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: (k) => { delete cache[k]; } }) },
  Utilities: { base64EncodeWebSafe: (x) => 'c' + x, computeDigest: (a, t) => t, DigestAlgorithm: {}, formatDate: () => '18 dic' },
  candadoTomar_: () => () => {}, esAdminPrincipal_: () => true, escalarEntregas_: () => [], microFilas_: () => H.micros || [], temaLeer_: (id) => temas[id] || null, abrePedido_() {},
  progresoMemLeer_: (id) => ({ l: (H.logs || {})[id] || [] }),
  USOM_ESFERAS_: ['Propósito'], chatEsfera_: (x) => x || '', chatNorm_: (x) => String(x || ''), chatZona_: () => 'America/Guatemala', tvConLinea_: (m) => m };
vm.createContext(H);
vm.runInContext([leer('apps-script/orbita.js'), leer('apps-script/pasosresumen.js'), leer('apps-script/chatdicho.js'), sacar(CHAT, 'chatPagina_'), sacar(CHAT, 'chatConZona_')].join('\n'), H);
const T0 = Date.now() - 30 * 60000, iso = (min) => new Date(T0 + min * 60000).toISOString(), min = 60000;

/* 1 · las palabras */
const de = (h) => H.pasoDeHecha_(h, T0);
let p = de({ tipo: 'mensaje', canal: 'whatsapp', nombre: 'Recepción', resumen: 'WhatsApp a Recepción · entregado · Ya llegó el huésped', ts: T0 });
ok(p.t === 'Le escribí por WhatsApp' && p.a === 'Recepción' && p.d === 'Ya llegó el huésped' && p.ts === T0, '1 · un WhatsApp: qué, a quién, qué decía y cuándo', p);
p = de({ tipo: 'encargo', nombre: 'Limpieza', resumen: 'Encargo · esperar respuesta de Limpieza' });
ok(p.t === 'Quedé esperando su respuesta' && p.a === 'Limpieza', '1 · un encargo dice de quién espera respuesta', p);
p = de({ tipo: 'encargo', resumen: 'Encargo cumplido · Limpieza' });
ok(p.t === 'Me respondió' && p.a === 'Limpieza', '1 · y cuando se cumple, quién respondió', p);
p = de({ tipo: 'epi', resumen: 'Limpieza · Torre 5 · 2026-12-20 10:00 · Equipo A' });
ok(p.t === 'Agendé en Epi: Limpieza' && p.a === 'Equipo A' && /Torre 5/.test(p.d), '1 · lo que asignó en Epi, a quién', p);
p = de({ tipo: 'pedido_desarrollo', resumen: 'Pedido a Claude · Cambiar el botón' });
ok(p.a === 'Claudio' && !/claude/i.test(JSON.stringify(p)), '1 · lo que le pasó a Claudio', p);
p = de({ tipo: 'cambio', resumen: 'Unido 123 · El botón' });
ok(!/unido|123/i.test(p.t), '1 · «Unido» y el número son de GitHub: no se ven (Decisión 143)', p);
p = de({ tipo: 'mensaje', canal: 'whatsapp', nombre: 'Taller', resumen: 'WhatsApp a Taller · hola', error: 'sin conexión' });
ok(p.error && p.t === 'Quise escribirle por WhatsApp' && p.d === 'No se pudo: sin conexión', '1 · lo que falló no se cuenta como hecho y dice por qué', p);
p = de({ tipo: 'mensaje', canal: 'whatsapp', nombre: 'Taller', en_espera: true, resumen: '⏳ Sale en 2 min · WhatsApp a Taller · hola' });
ok(p.t === 'Preparé un mensaje' && p.a === 'Taller', '1 · lo que todavía no sale no se cuenta como enviado', p);
const priv = [{ tipo: 'consulta', resumen: 'Código · Torre 5: 4821 (puerta)' }, { tipo: 'dato', resumen: 'Amenidad · Torre 5 · wifi · secreta77' },
  { tipo: 'mensaje', canal: 'whatsapp', nombre: 'Taller', resumen: 'WhatsApp a Taller · llama al 5555 1234 o a https://x.co/abc' }, { tipo: 'correo', resumen: 'Correo a uno@dos.com · Factura' }].map(de);
ok(!/4821|secreta77|5555|x\.co|@/.test(JSON.stringify(priv)), '1 · sin códigos, claves, teléfonos, enlaces ni correos', priv);
ok(de({ tipo: 'pedido_claude', interno: true, instruccion: 'x' }) === null && de({ tipo: 'x', resumen: '' }) === null, '1 · lo interno y lo vacío no cuentan');
const casos = [...new Set((AG.match(/case '[a-z_0-9]+':/g) || []).map((x) => x.slice(6, -2)))];
ok(casos.length > 80 && casos.every((n) => { const t = H.pasoDeLectura_(n); return !t || (!/_/.test(t) && /^[A-ZÁÉÍÓÚ]/.test(t)); }), '1 · ninguna herramienta se ve por su nombre');
ok(['enviar_a_huesped', 'escribir_a_equipo', 'crear_evento', 'crear_tarea', 'cerrar_encargo', 'una_nueva'].every((n) => H.pasoDeLectura_(n) === ''), '1 · una herramienta que hace algo no se cuenta como «revisé»');

/* 2 · el turno */
const ctx = { hechas: [] };
H.pasosAnota_(ctx, 'ver_agenda', 0, { ok: true }); H.pasosAnota_(ctx, 'ver_agenda', 0, { ok: true }); H.pasosAnota_(ctx, 'leer_correo', 0, { error: 'x' }); H.pasosAnota_(ctx, 'herramienta_rara', 0, {});
ctx.hechas.push({ tipo: 'mensaje', canal: 'whatsapp', nombre: 'Recepción', resumen: 'WhatsApp a Recepción · hola' }); H.pasosAnota_(ctx, 'escribir_a_equipo', 0, { ok: true });
ok(ctx.hechas.length === 1 && ctx.hechas[0].ts > 0, '2 · lo que hizo queda con su hora y sus hechas no crecen');
ok(H.pasosConTurno_([{ tipo: 'nota' }]).length === 1, '2 · otro mensaje que se guarda en medio no se lleva los pasos');
const guard = H.pasosConTurno_(ctx.hechas), int = guard[guard.length - 1];
ok(guard.length === 2 && int.interno === true && int.pasos.length === 1 && int.pasos[0].t === 'Revisé tu agenda', '2 · lo que revisó se guarda una vez, como acción interna; lo que falló o no se conoce, no', guard);
ok(H.pasosConTurno_(ctx.hechas) === ctx.hechas, '2 · y una sola vez');
const fila = H.pasosDeFila_({ ts: iso(0), acciones: guard });
ok(fila.length === 2 && fila.map((x) => x.t).join() === 'Revisé tu agenda,Le escribí por WhatsApp', '2 · el mensaje guardado devuelve sus pasos en orden', fila);

/* 3 · el chat */
const msj = (quien, d) => ({ tipo: 'mensaje', canal: 'whatsapp', nombre: quien, resumen: 'WhatsApp a ' + quien + ' · hola', ts: T0 + d * min });
const filas = [
  { id: 'a', de: 'yo', texto: 'Avísale a Limpieza', tema: 'tm1', ts: iso(0) },
  { id: 'b', de: 'alma', texto: 'Ya le escribí.', tema: 'tm1', ts: iso(1), acciones: [msj('Limpieza', 1), { tipo: 'encargo', nombre: 'Limpieza', resumen: 'Encargo · esperar respuesta de Limpieza', ts: T0 + min }, { tipo: 'pasos', interno: true, pasos: [{ t: 'Revisé las reservas', ts: T0 + 30000 }] }] },
  { id: 'c', de: 'yo', texto: 'Hola', tema: 'tm2', ts: iso(5) },
  { id: 'd', de: 'alma', texto: 'Hola, Juan.', tema: 'tm2', ts: iso(6), acciones: [] },
  { id: 'e', de: 'alma', texto: 'Limpieza ya terminó.', tema: 'tm1', ts: iso(9), acciones: [{ tipo: 'encargo', resumen: 'Encargo cumplido · Limpieza' }] },
  { id: 'f', de: 'yo', texto: 'Busca el vuelo', tema: 'tm3', ts: iso(27) },
  { id: 'g', de: 'alma', texto: 'Esto toma un rato: lo sigo trabajando en segundo plano y te aviso cuando esté.', tema: 'tm3', ts: iso(28), acciones: [] }
];
const foto = JSON.stringify(filas), pag = (f, b) => { const o = {}; H.chatPagina_(f, b || { n: 40 }).mensajes.forEach((m) => { o[m.id] = m; }); return o; };
let v = pag(filas);
ok(v.b.pasos.pasos.map((x) => x.t).join('|') === 'Revisé las reservas|Le escribí por WhatsApp|Quedé esperando su respuesta' && v.b.pasos.estado === 'cerrado' && v.b.pasos.seguir === 'tm1', '3 · tu solicitud: solo los pasos de ese turno, y su id para seguir', v.b.pasos);
ok(!v.b.acciones.some((a) => a.interno), '3 · la acción interna no llega a la pantalla');
ok(!v.d.pasos && !v.a.pasos, '3 · un saludo y lo tuyo no llevan resumen');
ok(v.e.pasos.pasos.map((x) => x.t + '>' + x.a).join('|') === 'Recibí tu pedido>Tú|Revisé las reservas>|Le escribí por WhatsApp>Limpieza|Quedé esperando su respuesta>Limpieza|Me respondió>Limpieza', '3 · al cerrar una solicitud anterior: desde tu pedido, a quién y quién respondió', v.e.pasos);
ok(v.g.pasos.estado === 'en_curso' && v.g.pasos.pasos[v.g.pasos.pasos.length - 1].ahora, '3 · lo que sigue en segundo plano está en curso', v.g.pasos);
ok(JSON.stringify(filas) === foto, '3 · lo guardado no cambia');
const filas2 = filas.concat([{ id: 'h', de: 'alma', texto: 'Tu vuelo sale a las 8.', tema: 'tm3', ts: iso(29), acciones: [{ tipo: 'pasos', interno: true, pasos: [{ t: 'Busqué el vuelo', ts: T0 + 29 * min }] }] }]);
v = pag(filas2, { n: 2 });
ok(!v.g.pasos && v.h.pasos.estado === 'cerrado' && v.h.pasos.pasos.map((x) => x.t).join('|') === 'Recibí tu pedido|Busqué el vuelo', '3 · y al terminar, el de antes ya no está en curso (aunque la página traiga pocos mensajes)', v.h.pasos);
ok(!pag(filas.concat([{ id: 'z', de: 'alma', texto: 'Un aviso.', tema: 'tm1', ts: iso(29), acciones: [] }])).z.pasos, '3 · un aviso sin nada hecho no lleva resumen');
ok(H.pasosArmar_({ pasos: Array.from({ length: 9 }, (_, i) => ({ t: 'P' + i, a: '', ts: i })) }).pasos.map((x) => x.t).join() === 'P4,P5,P6,P7,P8', '3 · nunca más de cinco: los últimos');
const vivo = H.chatConZona_({ ok: true, yo: {}, alma: { id: 'x', de: 'alma', texto: 'Listo.', tema: 'tm1', ts: iso(1), acciones: guard } }, {});
ok(vivo.alma.pasos.pasos.length === 2 && !vivo.alma.acciones.some((a) => a.interno), '3 · la respuesta en vivo trae su resumen');
ok(H.pasosEnVivo_({ alma: { de: 'alma', texto: 'Listo.', ts: iso(1), acciones: [Object.assign(msj('Taller', 1), { error: 'x' })] } }).alma.pasos.estado === 'error', '3 · si lo último falló, el estado es error');

/* 4 · Lo que pienso */
const cla = (o) => H.pasosDePedido_(Object.assign({ id: 'mpx', mid: 'x', fuente: 'desarrollo', estado: 'en_curso', desde: T0, det: {} }, o)), ts = (r) => r.pasos.map((x) => x.t).join('|');
let c = cla({});
ok(c.de === 'claudio' && c.estado === 'en_curso' && ts(c) === 'Recibí tu pedido|Estoy haciendo el cambio' && c.seguir === 'mpx', '4 · Claudio recién empezado', c);
H.logs = { x: [['recibido', T0, ''], ['construyendo', T0 + min, ''], ['probando', T0 + 2 * min, ''], ['choco', T0 + 3 * min, ''], ['adaptando', T0 + 4 * min, '']] };
c = cla({ det: { hablaron: [{ de: 'juan', ts: T0 + 90000 }] } });
ok(c.pasos.length === 5 && ts(c) === 'Hice el cambio|Sumé lo que agregaste|Lo puse a prueba|Chocó con otro cambio|Lo estoy adaptando' && c.pasos[4].ahora && c.pasos[4].ts === T0 + 4 * min, '4 · con la historia del Progreso: cada paso con su hora, sin adornos', c);
H.logs = { x: [['construyendo', T0 + min, ''], ['detenido', T0 + 2 * min, 'Falló una revisión']] };
c = cla({}); ok(c.estado === 'error' && /Falló una revisión/.test(c.pasos[c.pasos.length - 1].d), '4 · detenido se ve como error, con su motivo', c);
H.logs = {};
c = cla({ estado: 'listo', fin: T0 + min, det: { micro: { pregunta: '¿Lo pongo arriba?' }, hablaron: [{ de: 'claude', ts: T0 + min }] } });
ok(c.estado === 'cerrado' && c.pasos[c.pasos.length - 1].a === 'Tú' && /arriba/.test(c.pasos[c.pasos.length - 1].d), '4 · si Claudio te pregunta, el último paso eres tú', c);
ok(cla({ estado: 'fallo', fin: T0 }).estado === 'error', '4 · uno que falló');
const adm = { email: 'j@p' }, id = H.orbitaEmpieza_(adm.email, 'Avisa a Limpieza', 'segundo_plano', '', 'ob1234', 'tm1');
H.ORBITA_ACTUAL_ = { email: adm.email, ids: [id] };
const c2 = { hechas: [] }; H.pasosAnota_(c2, 'ver_agenda', 0, {}); c2.hechas.push(msj('Limpieza', 1)); H.pasosAnota_(c2, 'escribir_a_equipo', 0, {});
let a = H.pasosDePedido_(H.orbitaLeer_(adm.email, true)[0]);
ok(a.estado === 'en_curso' && ts(a) === 'Recibí tu pedido|Revisé tu agenda|Le escribí por WhatsApp|Sigo trabajando en esto', '4 · Alma en segundo plano: los pasos salen mientras trabaja', a);
H.orbitaTermina_(adm.email, [id], '', { respuesta: 'Listo', hechas: c2.hechas }); H.ORBITA_ACTUAL_ = null;
a = H.pasosDePedido_(H.orbitaLeer_(adm.email, true)[0]);
ok(a.estado === 'cerrado' && a.pasos[a.pasos.length - 1].t === 'Te respondí' && a.pasos[2].a === 'Limpieza', '4 · y al terminar', a);
ok(H.pasosDePedido_({ id: 'ob1', fuente: 'segundo_plano', estado: 'en_curso' }).pasos.length === 1 && H.pasosArmar_({ pasos: [] }).estado === 'vacio', '4 · sin pasos guardados');

/* 5 · seguir */
temas.tm1 = { id: 'tm1', admin: 'j@p', titulo: 'Aviso a limpieza', estado: 'abierto' };
temas.tm9 = { id: 'tm9', admin: 'otra@p', titulo: 'Ajeno', estado: 'abierto' };
ok(H.ORBITA_ID_RE_.test('tm1x'), '5 · los ids de tema sirven para seguir');
temas.tm1x = Object.assign({}, temas.tm1, { id: 'tm1x' }); temas.tm9x = Object.assign({}, temas.tm9, { id: 'tm9x' });
const s = H.pasosSeguir_(adm, 'tm1x');
ok(s && s.o.tema === 'tm1x' && s.o.por === 'tarjeta' && !s.o.estado && /SIGUE CON ESTA SOLICITUD/.test(s.nota), '5 · el mensaje va a esa solicitud y no es una pregunta de estado', s);
ok(H.pasosSeguir_(adm, 'tm9x') === null && H.pasosSeguir_(adm, '../x') === null && H.pasosSeguir_(null, 'tm1x') === null, '5 · nunca a la de otra persona');

/* 6 · la pantalla */
class El {
  constructor(t) { this.tag = t; this.hijos = []; this.attr = {}; this._c = new Set(); this._t = ''; this.style = { setProperty() {} }; this.hidden = false; this.value = '';
    const c = this._c; this.classList = { add: (x) => c.add(x), remove: (x) => c.delete(x), contains: (x) => c.has(x), toggle: (x, on) => { on = on === undefined ? !c.has(x) : on; if (on) c.add(x); else c.delete(x); return on; } }; }
  set className(v) { this._c.clear(); String(v).split(/\s+/).filter(Boolean).forEach((x) => this._c.add(x)); } get className() { return [...this._c].join(' '); }
  set textContent(v) { this._t = String(v); this.hijos = []; } get textContent() { return this._t + this.hijos.map((h) => h.textContent).join(' '); }
  set innerHTML(v) { throw new Error('innerHTML'); }
  get childNodes() { return this.hijos; } appendChild(x) { this.hijos.push(x); return x; } setAttribute(k, x) { this.attr[k] = String(x); } getAttribute(k) { return this.attr[k]; } focus() { El.foco = this; }
  todos() { return this.hijos.reduce((l, h) => l.concat(h, h.todos()), []); } querySelectorAll(q) { return this.todos().filter((e) => q.split('.').filter(Boolean).every((k) => e._c.has(k))); } querySelector(q) { return this.querySelectorAll(q)[0] || null; }
}
const doc = { head: new El('head'), createElement: (t) => new El(t), getElementById: (i) => doc.head.hijos.find((x) => x.id === i) || null };
require(path.resolve(R, 'js/sa-hora.js'));
const S = require(path.resolve(R, 'js/sa-pasos.js'));
let env = '';
const X = { de: 'alma', estado: 'en_curso', seguir: 'tm1', pasos: [1, 2, 3, 4, 5].map((i) => ({ t: 'Paso ' + i, a: i === 2 ? 'Recepción' : i === 5 ? 'Tú' : '', ts: Date.now() - (6 - i) * min, ahora: i === 5 || undefined })) };
let e = S.pintar(X, { doc, alSeguir: (t) => { env = t; } }), pts = e.querySelectorAll('.sa-pasos-pt');
ok(pts.length === 5 && /Últimos 5 pasos/.test(e.textContent) && /Recepción/.test(pts[1].textContent) && /Alma/.test(pts[0].textContent), '6 · cinco puntos, con a quién (o quién lo hizo)');
ok(pts[4].attr['aria-pressed'] === 'true' && /Paso 5/.test(e.querySelector('.sa-pasos-det').textContent) && /A ti · ahora/.test(e.querySelector('.sa-pasos-det').textContent), '6 · plegado: el detalle del último, siempre a la vista');
pts[1].onclick(); ok(/Paso 2.*A Recepción · hace 4 min/.test(e.querySelector('.sa-pasos-det').textContent) && pts[4].attr['aria-pressed'] === 'false', '6 · tocar un punto muestra ese paso');
const ver = e.querySelector('.sa-pasos-ver'); ver.onclick(); ok(e.classList.contains('abierto') && ver.textContent === 'Ver menos' && ver.attr['aria-expanded'] === 'true', '6 · se amplía'); ver.onclick(); ok(!e.classList.contains('abierto'), '6 · y se pliega');
const f = e.querySelector('.sa-pasos-f'), campo = f.hijos[0], boton = f.hijos[1]; ok(f.hidden && boton.disabled, '6 · el campo sale con «Seguir»; Enviar, apagado sin texto');
e.querySelector('.sa-pasos-seg').onclick(); campo.value = ' Dile que gracias '; campo.oninput(); ok(!f.hidden && !boton.disabled && El.foco === campo, '6 · «Seguir» abre el campo listo para escribir');
f.onsubmit({ preventDefault() {} }); ok(env === 'Dile que gracias' && f.hidden, '6 · y entrega lo que escribiste', env);
S.apagar(e); ok(!e.querySelectorAll('.ahora').length, '6 · deja de latir cuando llega otro resumen');
ok(!S.pintar(X, { doc }).querySelector('.sa-pasos-seg'), '6 · sin a dónde seguir, no hay botón');
ok(S.pintar({ de: 'alma', pasos: [] }, { doc }) === null && /Todavía no hay pasos/.test(S.pintar({ de: 'claudio', estado: 'vacio', pasos: [] }, { doc, vacio: true }).textContent), '6 · sin pasos: nada en el chat, y dicho en Lo que pienso');
e = S.pintar({ de: 'alma', estado: 'error', pasos: [{ t: 'Le escribí <b>x</b>', a: 'Taller', d: 'No se pudo: sin conexión', error: true, ts: T0 }] }, { doc });
ok(/Último paso/.test(e.textContent) && e.querySelector('.sa-pasos-pt').hijos[0].textContent === '!' && /<b>x<\/b>/.test(e.textContent) && e.querySelector('.mal'), '6 · el error se marca con «!» (no solo con color) y todo entra como texto');
ok(S.pintar({ pasos: [{}] }, { doc }) === null && S.pintar(null, { doc }) === null, '6 · algo mal formado no tumba el chat');
ok(!/\d{2}:\d{2}/.test(S.cuando(Date.UTC(2026, 11, 1, 20, 5), Date.UTC(2026, 11, 2, 20, 5)).replace(/\d:\d{2}\s[ap]/, '')) && S.cuando(0) === '', '6 · la hora en 12 horas; sin hora guardada, no inventa');
const css = S.estilos(); ok(/font:500 16px/.test(css) && /prefers-reduced-motion/.test(css), '6 · el campo en 16 px (el iPhone no agranda) y quieto con reducir movimiento');

/* 7 · el cableado */
const busca = (f, re, m) => ok(re.test(leer(f)), '7 · ' + m);
ok(/pasosAnota_\(ctx, u\.name, nH, res\)/.test(AG) && /acciones = pasosConTurno_\(acciones\);[\s\S]{0,400}secretosDatos_\(acciones\)/.test(COD), '7 · el bucle del agente anota y opGuardar_ guarda (antes de tachar lo secreto)');
ok(/pasosDePagina_\(filas, vista\)[\s\S]{0,300}vista\.map\(chatDicho_\)/.test(CHAT) && /b\.seguir && typeof pasosSeguir_/.test(CHAT) && /linea: typeof pasosDePedido_/.test(PIENSA), '7 · el chat, «Seguir» y Lo que pienso usan la misma pieza');
busca('apps-script/ui.js', /chatConZona_\(ra, adm\)/, 'elegir una opción también trae su resumen');
busca('js/alma-client.js', /if \(o\.seguir\) q\.seguir/, 'alma-client manda «seguir»');
busca('js/sa-nav.js', /if \(o\.seguir\) q\.seguir = o\.id/, 'sa-nav lo lleva desde Lo que pienso');
busca('js/alma-piensa.js', /SAPasos\.pintar\(x\.linea/, 'Lo que pienso lo pinta sin tocar Narrar');
busca('js/sa-chat.js', /P\.pintar\(x, \{ doc: doc/, 'el chat lo pinta');
['index.html', 'alma/index.html', 'alma/conversaciones.html'].forEach((h) => { const t = leer(h), i = t.indexOf('js/sa-pasos.js?v='); ok(i > 0 && i < t.indexOf('js/sa-chat.js?v='), '7 · ' + h + ' carga sa-pasos.js antes del chat'); });
{ const t = leer('alma/inicio.html'), i = t.indexOf('js/sa-pasos.js?v='); ok(i > 0 && i < t.indexOf('js/alma-piensa.js?v='), '7 · el inicio lo carga antes de Lo que pienso'); }
const otros = fs.readdirSync(path.join(R, 'js')).filter((n) => /\.js$/.test(n) && n !== 'sa-pasos.js' && /["'.]sa-pasos-(pt|linea|det)/.test(leer('js/' + n)));
ok(!otros.length, '7 · nadie más pinta la línea de tiempo: usa SAPasos.pintar (js/sa-pasos.js)', otros);
ok(!errores.length, '7 · sin errores en el camino', errores);
process.exit(fallo);
