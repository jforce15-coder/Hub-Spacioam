/* Red de dispositivos de Alma. Decisión 164 (docs/decisiones/164-red-de-dispositivos.md); 22-dic-2026.
   Juan: «empezar con nuestros propios equipos… el cifrado, hagámoslo mientras tanto con nuestros equipos, pero preparemos
   la infraestructura para un rollout, eventualmente». Esta revisión cuida, con dobles de Apps Script:
   1. El cifrado v1: lo que sella el Hub lo abre Python (alma_red.py) y al revés; una letra cambiada, otra llave, otro
      sentido, una hora vieja o un nonce repetido no pasan; el contenido no viaja en claro.
   2. Quién trabaja: solo computadoras enchufadas y aprobadas; celulares y tabletas nunca reciben tareas.
   3. El despliegue por etapas: de fábrica «propios»; «publico» cerrado en el código (RDIS_PUBLICO_LISTO_ = false).
   4. El camino entero: apagada de fábrica, alta con huella, aprobar solo el principal y con la huella justa, la cola
      del Puente de escritorio detrás, la llave nunca en el estado, y las rutas.
   node .github/red-dispositivos.js [raíz del repo] */
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process'), crypto = require('crypto');
const RAIZ = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const sacar = (src, nombre) => { const i = src.indexOf('function ' + nombre + '('); if (i < 0) throw new Error('falta ' + nombre); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } } return src.slice(i, j + 1); };

/* Dobles: bytes con signo como Apps Script; base64Encode se niega a un byte fuera de -128..127 (como Java). */
const conSigno = (buf) => Array.from(buf, (b) => (b > 127 ? b - 256 : b));
const aBuf = (arr) => { if (arr.some((b) => b < -128 || b > 127 || b !== Math.floor(b))) throw new Error('byte fuera de rango'); return Buffer.from(arr.map((b) => b & 255)); };
const Utilities = {
  newBlob: (x) => ({ getBytes: () => conSigno(Buffer.from(String(x), 'utf8')), getDataAsString: () => aBuf(x).toString('utf8') }),
  computeHmacSha256Signature: (v, k) => conSigno(crypto.createHmac('sha256', aBuf(k)).update(aBuf(v)).digest()),
  base64Encode: (b) => aBuf(b).toString('base64'),
  base64Decode: (s) => conSigno(Buffer.from(s, 'base64')),
  getUuid: () => crypto.randomUUID()
};
const props = {}, cache = {};
const f = { console: { log() {}, error() {} }, Date, JSON, Math, Utilities,
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: (k) => { delete props[k]; } }) },
  CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, getAll: (ks) => { const o = {}; ks.forEach((k) => { if (cache[k]) o[k] = cache[k]; }); return o; }, put: (k, v) => { cache[k] = v; } }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {}, hasLock: () => false }) } };
vm.createContext(f);
const CUA = leer('apps-script/cuatro.js'), RDD = leer('apps-script/reddispositivos.js'), COD = leer('apps-script/Código.js'), LLA = leer('apps-script/llaves.js');
vm.runInContext(leer('apps-script/candado.js'), f);
vm.runInContext(CUA.split('\n').filter((l) => /^var CUATRO_LLAVE_RE_/.test(l)).join('\n'), f);   // Decisión 116 (docs/decisiones/116-los-4-bloquean-el-valor-de-una-llave.md)
['cuatroPareceLlave_', 'cuatroPareceTarjeta_', 'cuatroSecreto_'].forEach((n) => vm.runInContext(sacar(CUA, n), f));
vm.runInContext(sacar(leer('apps-script/sesiones.js'), 'sesLlaveIgual_'), f);
vm.runInContext(sacar(LLA, 'llave_'), f);
vm.runInContext(leer('apps-script/secretos.js'), f);
vm.runInContext(leer('apps-script/escritorio.js'), f);
vm.runInContext(RDD, f);
vm.runInContext('function llavesAdmin_(ses) { return ses && ses.email === "principal@x" ? { nombre: "Principal" } : null; }', f);
const F = (js) => JSON.parse(JSON.stringify(vm.runInContext(js, f)));
const J = JSON.stringify;
const PY = path.join(RAIZ, 'instalar', 'mac-ia-local', 'puente', 'alma_red.py');
const py = (op, datos) => { const r = cp.spawnSync('python3', ['-I', PY, op], { input: J(datos), encoding: 'utf8' }); if (r.error || r.status !== 0) return { error: String(r.error || r.stderr) }; return op === 'huella' ? r.stdout.trim() : JSON.parse(r.stdout); };
const hayPy = !cp.spawnSync('python3', ['--version']).error;

/* ── 1. Cifrado ── */
const LL = crypto.randomBytes(32).toString('hex'), OTRA = crypto.randomBytes(32).toString('hex');
const ahora = Date.now(), N = crypto.randomBytes(16).toString('hex');
const obj = { texto: 'Abre el Finder y dime qué carpeta se ve · ñandú ' + 'x'.repeat(100), corriente: true };
const RE = crypto.randomBytes(16).toString('hex');   // el nonce de la pregunta que contesta
const s1 = F('rdisSellar_(' + J(LL) + ', "responde", "d1", "tomar", ' + J(obj) + ', ' + J(RE) + ', ' + ahora + ', ' + J(N) + ')');
ok(!s1.c.includes('Finder') && !Buffer.from(s1.c, 'base64').toString('utf8').includes('Finder') && /^[0-9a-f]{64}$/.test(s1.m), 'El contenido va cifrado (no se lee en el sobre) y firmado');
const a1 = F('rdisAbrir_(' + J(LL) + ', "responde", ' + J(s1) + ', ' + ahora + ', ' + J(RE) + ')');
ok(a1.ok && J(a1.objeto) === J(obj), 'El Hub abre lo que sella (con acentos y más de un bloque)');
const abrirHub = (s, llave, sentido, t, re) => F('rdisAbrir_(' + J(llave || LL) + ', ' + J(sentido || 'responde') + ', ' + J(s) + ', ' + (t || ahora) + ', ' + J(re === undefined ? RE : re) + ')');
const cambiada = Object.assign({}, s1, { c: (s1.c[0] === 'A' ? 'B' : 'A') + s1.c.slice(1) });
ok(abrirHub(cambiada).error === 'firma', 'Una letra cambiada en el contenido: la firma no pasa');
ok(abrirHub(Object.assign({}, s1, { op: 'entregar' })).error === 'firma' && abrirHub(Object.assign({}, s1, { disp: 'd2' })).error === 'firma', 'Cambiar la operación o el equipo: la firma no pasa');
ok(abrirHub(s1, OTRA).error === 'firma', 'Con otra llave no se abre');
ok(abrirHub(s1, LL, 'responde', ahora, crypto.randomBytes(16).toString('hex')).error === 'firma', 'Una respuesta vieja no sirve para otra pregunta (va atada a su nonce)');
ok(abrirHub(Object.assign({}, s1, { t: s1.t + 0.5 })).error !== undefined && /hora/.test(abrirHub(Object.assign({}, s1, { t: s1.t + 0.5 })).error), 'Una hora con decimales no pasa (los dos lados la leen igual)');
ok(abrirHub(Object.assign({}, s1, { op: 'tomar|x' })).error === 'forma', 'Una operación con «|» no llega a la firma');
ok(abrirHub(s1, LL, 'pide', ahora, '').error === 'firma', 'Una respuesta del Hub no sirve como pregunta (el sentido va firmado)');
ok(/hora/.test(abrirHub(s1, LL, 'responde', ahora + 6 * 60000).error), 'Un sobre de hace más de 5 min no pasa');
ok(/versión/.test(abrirHub(Object.assign({}, s1, { v: 2 })).error), 'Otra versión del protocolo se nombra, no se adivina');
ok(/^[A-HJ-KM-NP-Z2-9]{6}$/.test(F('rdisHuella_(' + J(LL) + ')')), 'La huella: 6 letras sin 0/O ni 1/I/L');
if (hayPy) {
  const p1 = py('abrir', { llave: LL, sentido: 'responde', sobre: s1, ahora, re: RE });
  ok(p1.ok && J(p1.objeto) === J(obj), 'Python (alma_red.py) abre lo que sella el Hub');
  const s2 = py('sellar', { llave: LL, sentido: 'pide', disp: 'd1', op: 'entregar', objeto: obj, t: ahora, n: N });
  const a2 = abrirHub(s2, LL, 'pide', ahora, '');
  ok(a2.ok && J(a2.objeto) === J(obj) && s2.m === F('rdisSellar_(' + J(LL) + ', "pide", "d1", "entregar", ' + J(obj) + ', "", ' + ahora + ', ' + J(N) + ')').m, 'El Hub abre lo que sella Python, con la misma firma byte por byte');
  ok(py('abrir', { llave: OTRA, sentido: 'responde', sobre: s1, ahora, re: RE }).error === 'firma', 'Python tampoco abre con otra llave');
  ok(py('abrir', { llave: LL, sentido: 'responde', sobre: s1, ahora, re: N }).error === 'firma', 'Python tampoco acepta una respuesta de otra pregunta');
  ok(py('abrir', { llave: LL, sentido: 'responde', sobre: Object.assign({}, s1, { t: s1.t + 0.5 }), ahora, re: RE }).ok === false, 'Python tampoco acepta una hora con decimales');
  const sinRed = cp.spawnSync('python3', ['-I', '-c', 'import sys; sys.path.insert(0, sys.argv[1]); import alma_red\ntry:\n  alma_red._post("http://127.0.0.1:9/", {}, timeout=3)\nexcept alma_red.SinRed:\n  print("sinred")', path.dirname(PY)], { encoding: 'utf8' });
  ok(sinRed.stdout.trim() === 'sinred', 'Un corte de red en la Red es «SinRed»: el puente reintenta la entrega como en el camino de siempre');
  ok(py('huella', { llave: LL }) === F('rdisHuella_(' + J(LL) + ')'), 'La huella que muestra el equipo es la que espera el Hub');
} else ok(false, 'Falta python3 para cruzar el cifrado con alma_red.py');

/* ── 2. Quién trabaja ── */
const P = (q, e, a) => F('rdisPuedeTrabajar_(' + J(q) + ', ' + J(e) + ', ' + J(a) + ')');
const mac = { estado: 'activo', etapa: 'propios', tipo: 'computadora' };
ok(P(mac, { corriente: true }, 'propios') === '', 'Una computadora propia, aprobada y enchufada: trabaja');
ok(/corriente/.test(P(mac, { corriente: false }, 'propios')), 'Con batería: no trabaja hasta que se enchufe');
ok(/celulares/.test(P(Object.assign({}, mac, { tipo: 'telefono' }), { corriente: true }, 'propios')) && /celulares/.test(P(Object.assign({}, mac, { tipo: 'tableta' }), { corriente: true }, 'propios')), 'Un celular o una tableta nunca recibe tareas (ni enchufado)');
ok(/aprobado/.test(P(Object.assign({}, mac, { estado: 'pendiente' }), { corriente: true }, 'propios')), 'Sin aprobar: no trabaja');

/* ── 3. Etapas ── */
ok(F('rdisEtapaAbierto_(null)') === 'propios' && F('rdisEtapaAbierto_("cualquiera")') === 'propios', 'De fábrica (o con un valor raro), solo «propios»');
ok(F('rdisEtapaAbierto_("publico")') === 'asociados' && F('rdisEtapaAbierto_("público")') === 'asociados', '«publico» por propiedad no abre: se queda en «asociados»');
ok(/var RDIS_PUBLICO_LISTO_ = false;/.test(RDD), 'El público está cerrado en el código (abrirlo es un PR que Juan une)');
ok(!F('rdisEtapaDeja_("equipo", "propios")') && F('rdisEtapaDeja_("propios", "equipo")'), 'Un equipo de un etapa cerrado no trabaja; abrir el siguiente deja pasar los de antes');
ok(/no está abierto/.test(P(Object.assign({}, mac, { etapa: 'asociados' }), { corriente: true }, 'propios')), 'Un equipo «asociados» con la red en «propios»: no recibe nada');

/* ── 4. El camino entero ── */
const red = (b) => F('rdisPuenteApi_(' + J(b) + ')');
const alta = { redDispositivos: 1, op: 'solicitar', v: 1, nombre: 'Mac del estudio', tipo: 'computadora', llave: LL };
ok(red(alta).apagado === true, 'Apagada de fábrica: ni el alta entra');
props.RED_DISPOSITIVOS_ENCENDIDA = '1';
ok(/64 letras/.test(red(Object.assign({}, alta, { llave: 'corta' })).error), 'Una llave que no es de 64 letras hex no entra');
const r1 = red(alta);
ok(r1.ok && r1.huella === F('rdisHuella_(' + J(LL) + ')') && r1.trabaja === true, 'Alta pedida: el Hub responde la huella de la llave');
const id = r1.id;
ok(!props.RDIS_EQUIPOS.includes(LL) && props['RDIS_LLAVE_' + id] === LL, 'La lista de equipos no guarda la llave (va en su propia propiedad)');
let ultimoN = '';
const pedir = (op, o, llave, t, n) => { const s = F('rdisSellar_(' + J(llave || LL) + ', "pide", ' + J(id) + ', ' + J(op) + ', ' + J(o) + ', "", ' + (t || Date.now()) + (n ? ', ' + J(n) : '') + ')'); ultimoN = s.n; return Object.assign({ redDispositivos: 1 }, s); };
const resp = (r) => (r.ok ? F('rdisAbrir_(' + J(LL) + ', "responde", ' + J(r.sobre) + ', null, ' + J(ultimoN) + ')').objeto : r);
const pend = red(pedir('latido', { corriente: true }));
ok(pend.pendiente === true, 'Sin aprobar, el equipo no recibe nada');
ok(red(Object.assign(pedir('latido', {}), { disp: 'dnoexiste' })).error === pend.error, 'Un id que no existe y uno sin aprobar responden igual (desde afuera no se distinguen)');
ok(/ya está en la red/.test(red(alta).error), 'La misma llave no pide dos altas (una alta nueva lleva llave nueva)');
ok(/principal/.test(F('rdisHubApi_({ email: "equipo@x" }, { op: "aprobar", id: ' + J(id) + ', huella: ' + J(r1.huella) + ' })').error), 'Solo el principal aprueba equipos');
ok(/huella no coincide/.test(F('rdisHubApi_({ email: "principal@x" }, { op: "aprobar", id: ' + J(id) + ', huella: "AAAAAA" })').error), 'Con otra huella, no se aprueba');
ok(/no está abierto/.test(F('rdisHubApi_({ email: "principal@x" }, { op: "aprobar", id: ' + J(id) + ', huella: ' + J(r1.huella) + ', etapa: "equipo" })').error), 'No se aprueba en un etapa que no está abierto');
const ap = F('rdisHubApi_({ email: "principal@x" }, { op: "aprobar", id: ' + J(id) + ', huella: ' + J(r1.huella.toLowerCase()) + ' })');
ok(ap.ok && ap.equipos[0].estado === 'activo' && ap.equipos[0].etapa === 'propios', 'Con la huella justa, el principal lo aprueba en «propios»');
let l = resp(red(pedir('latido', { corriente: false, bateria: 80 })));
ok(l.ok && l.trabaja === false && /corriente/.test(l.por_que), 'Latido con batería: la respuesta (sellada) dice que no trabaja y por qué');
const n1 = crypto.randomBytes(16).toString('hex');
l = resp(red(pedir('latido', { corriente: true }, LL, null, n1)));
ok(l.trabaja === false && /ESCRITORIO_ENCENDIDO/.test(l.por_que) && l.etapa_abierta === 'propios', 'Enchufada pero con la cola de escritorio apagada: dice cuál encender');
ok(/nonce repetido/.test(red(pedir('latido', { corriente: true }, LL, null, n1)).error), 'Un mensaje grabado y mandado otra vez no pasa (nonce repetido)');
ok(/sello: firma/.test(red(pedir('latido', { corriente: true }, OTRA)).error), 'Alguien con otra llave no puede hablar por este equipo');
const apag = resp(red(pedir('tomar', { corriente: true })));
ok(apag.tarea === null && /ESCRITORIO_ENCENDIDO/.test(apag.por_que), 'Con la cola de escritorio apagada, la respuesta dice cuál encender (ESCRITORIO_ENCENDIDO)');
props.ESCRITORIO_ENCENDIDO = '1';
F('escRobot_({ action: "escritorio_pedir", texto: "Abre Safari y dime qué pestaña se ve" })');
ok(resp(red(pedir('tomar', { corriente: false }))).tarea === null, 'Con batería no toma la tarea, aunque haya');
const t1 = resp(red(pedir('tomar', { corriente: true })));
ok(t1.ok && t1.tarea && /Safari/.test(t1.tarea.texto), 'Enchufada, toma la tarea de la cola (cifrada en el camino)');
ok(resp(red(pedir('entregar', { id: t1.tarea.id, ok: true, resumen: 'Terminó.', salida: 'pestaña: Inicio · 4111 1111 1111 1111' }))).ok, 'La entrega va sellada y la cola la acepta');
const est = F('escRobot_({ action: "escritorio_estado" })');
ok(est.cola[0].estado === 'hecha' && est.cola[0].mac === 'red:' + id && /\[tarjeta quitada\]/.test(est.cola[0].salida), 'En la cola aparece «red:<id>», con lo sensible tachado');
const e2 = F('rdisEstado_()');
ok(F('escRobot_({ action: "escritorio_estado" })').mac && /^red:/.test(F('escRobot_({ action: "escritorio_estado" })').mac.nombre), 'El estado del Puente de escritorio ve viva a la Mac que habla por la Red');
ok(e2.encendida && e2.etapa_abierta === 'propios' && e2.publico_listo === false && e2.equipos[0].corriente === true, 'El estado: encendida, etapa, público cerrado y el último latido');
ok(!J(e2).includes(LL) && !J(e2).includes(r1.huella), 'El estado nunca devuelve la llave ni la huella');
props.RED_DISPOSITIVOS_ETAPA = 'publico';
ok(F('rdisEstado_()').etapa_abierta === 'asociados', 'Con la propiedad en «publico», el Hub abre solo hasta «asociados»');
const tel = red(Object.assign({}, alta, { tipo: 'telefono', nombre: 'iPhone', llave: OTRA }));
ok(tel.ok && tel.trabaja === false, 'Un celular se puede dar de alta (para verse), avisando que no trabaja');
red(Object.assign({}, alta, { nombre: 'B', llave: crypto.randomBytes(32).toString('hex') }));
red(Object.assign({}, alta, { nombre: 'C', llave: crypto.randomBytes(32).toString('hex') }));
Object.keys(cache).filter((k) => k.startsWith('rdis_altas_')).forEach((k) => delete cache[k]);   // el tope por minuto se prueba aparte
ok(/esperando a Juan/.test(red(Object.assign({}, alta, { nombre: 'D', llave: crypto.randomBytes(32).toString('hex') })).error), 'Como mucho 3 altas esperando a Juan (nadie llena la lista desde afuera)');
const pendB = F('rdisEstado_()').equipos.filter((x) => x.estado === 'pendiente' && x.nombre === 'B')[0];
const qp = F('rdisHubApi_({ email: "principal@x" }, { op: "quitar", id: ' + J(pendB.id) + ' })');
ok(qp.ok && !qp.equipos.some((x) => x.id === pendB.id) && !('RDIS_LLAVE_' + pendB.id in props), 'Juan puede quitar una alta pendiente (y su llave)');
const listaAntes = JSON.parse(props.RDIS_EQUIPOS);
listaAntes.forEach((x) => { if (x.estado === 'pendiente') x.alta_t -= 25 * 3600000; });
props.RDIS_EQUIPOS = J(listaAntes);
const vencidas = listaAntes.filter((x) => x.estado === 'pendiente').map((x) => x.id);
ok(!F('rdisEstado_()').equipos.some((x) => vencidas.includes(x.id)) && props.RDIS_EQUIPOS === J(listaAntes), 'Una alta de más de 24 h ya no se ve, y leer no escribe nada');
ok(/no está en la red/.test(F('rdisHubApi_({ email: "principal@x" }, { op: "aprobar", id: ' + J(vencidas[0]) + ', huella: "AAAAAA" })').error) && !vencidas.some((v) => ('RDIS_LLAVE_' + v) in props) && !JSON.parse(props.RDIS_EQUIPOS).some((x) => vencidas.includes(x.id)), 'Lo vencido se borra (con su llave) la próxima vez que Juan cambia algo, dentro del candado');
props.RDIS_EQUIPOS = '{roto';
ok(/No pude leer/.test(F('rdisHubApi_({ email: "principal@x" }, { op: "quitar", id: ' + J(id) + ' })').error) && props.RDIS_EQUIPOS === '{roto', 'Si la lista no se puede leer, no se guarda una vacía encima');
props.RDIS_EQUIPOS = J(listaAntes.filter((x) => !vencidas.includes(x.id)));
const q = F('rdisHubApi_({ email: "principal@x" }, { op: "quitar", id: ' + J(id) + ' })');
ok(q.ok && !q.equipos.some((x) => x.id === id) && !('RDIS_LLAVE_' + id in props), 'Quitar un equipo borra también su llave');
ok(/no está aprobado/.test(red(pedir('latido', { corriente: true })).error), 'Un equipo quitado ya no habla con el Hub');

/* Rutas y llaves */
ok(/body\.redDispositivos && !body\.hub\) \{[^}]*rdisPuenteApi_\(body\)/.test(COD), 'doPost: el equipo entra por redDispositivos');
ok(/case 'redDispositivos': return json_\(rdisHubApi_\(ses, body\)\)/.test(COD), 'Hub: redDispositivos con la sesión (solo el principal)');
ok(/case 'red_dispositivos_estado': return json_\(rdisEstado_\(\)\)/.test(COD), 'Robot: red_dispositivos_estado, solo leer');
ok(/nombre: 'RED_DISPOSITIVOS_ENCENDIDA', min: 1/.test(LLA) && /nombre: 'RED_DISPOSITIVOS_ETAPA', min: 6/.test(LLA), 'Ajustes › Llaves: RED_DISPOSITIVOS_ENCENDIDA y RED_DISPOSITIVOS_ETAPA');
const PUENTE = leer('instalar/mac-ia-local/puente/alma-puente.py');
ok(/import alma_red/.test(PUENTE) && /alma_red\.pedir\(/.test(PUENTE) && /install -m 600 "\$KIT_DIR\/puente\/alma_red\.py"/.test(leer('instalar/mac-ia-local/packs/03-puente.sh')), 'El puente de la Mac habla por la Red cuando está dada de alta (el pack 03 instala alma_red.py)');

Object.keys(cache).filter((k) => k.startsWith('rdis_altas_')).forEach((k) => delete cache[k]);
const rafaga = Array.from({ length: 7 }, (_, i) => red(Object.assign({}, alta, { nombre: 'R' + i, llave: crypto.randomBytes(32).toString('hex') })));
ok(rafaga.slice(5).every((r) => /Demasiadas altas/.test(r.error)), 'Una ráfaga de altas se corta antes del candado (5 por minuto)');

process.exit(fallo);
