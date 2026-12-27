/* Kit de la Mac de IA local y Puente de escritorio. Decisión 085 (docs/decisiones/085-kit-mac-ia-local.md); 17-dic-2026.
   Juan: «Aún no tengo mi Mac, pero dejémoslo preparado para cuando la tenga y lo instalemos inmediatamente».
   El kit no se puede correr aquí (es para macOS): esta revisión cuida lo que una máquina sí puede ver.
   1. paquetes.json: packs en orden, cada script existe, Freefall fijado (tag vX.Y.Z y huella SHA-256 de 64), nada «latest».
   2. Cada pack carga comun.sh (set -euo pipefail) y pasa bash -n; nadie quita la cuarentena de macOS a escondidas.
   3. Ninguna llave en el kit: ni valores, ni la dirección del Hub copiada (se lee de js/alma-client.js), ni una llave
      pasada como argumento de «security» (se pide sin mostrarla o va por security -i).
   4. El puente: sin modo «drive», solo «prueba» y «actuar»; la plantilla del agente de launchd está completa.
   5. La cola del Hub (escritorio.js), con dobles: secretos fuera, lo riesgoso pide el sí de Juan, «actuar» nunca se
      repite sola, los vencimientos, el tachado y las rutas (doPost con llave propia, robot solo «prueba», llaves).
   6. El peldaño de la Mac (maclocal.js, Decisión 192), con dobles: apagado no espera, Mac dormida no espera, una consulta la toma
      una sola Mac y solo ella la entrega, la entrega tarde no cuenta, topes de tamaño y de cola, solo consultas en la tabla de rutas,
      el cerebro de respaldo la llama, y el puente solo le pasa a Ollama lo que debe.
   7. El Navegador de la casa (navegadorcasa.js y el pack 91, Decisión 210), con dobles: solo el principal y en su chat, cola apagada,
      Mac dormida o sin el pack 91 no encolan, lo que envía o paga no entra ni con el sí, solo https seguro, la respuesta vuelve a
      quien lo pidió y nadie más puede ponerle destino, y en la Mac la regla del navegador solo deja salir GET o HEAD a internet
      público (nunca a la red de la casa).
   node .github/mac-ia-local.js [raíz del repo] */
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const RAIZ = process.argv[2] || path.join(__dirname, '..');
const KIT = path.join(RAIZ, 'instalar', 'mac-ia-local');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const sacar = (src, nombre) => { const i = src.indexOf('function ' + nombre + '('); if (i < 0) throw new Error('falta ' + nombre); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } } return src.slice(i, j + 1); };

/* ── 1. paquetes.json ── */
const lista = JSON.parse(fs.readFileSync(path.join(KIT, 'paquetes.json'), 'utf8'));
const ids = lista.packs.map((p) => p.id);
ok(ids.join() === [...ids].sort().join() && new Set(ids).size === ids.length, 'paquetes.json: los packs van en orden y sin repetirse (' + ids.join(', ') + ')');
ok(lista.packs.every((p) => fs.existsSync(path.join(KIT, p.script))), 'paquetes.json: cada pack tiene su script');
const primerMas = lista.packs.findIndex((p) => p.estado === 'mas_adelante');
ok(primerMas < 0 || lista.packs.slice(primerMas).every((p) => p.estado === 'mas_adelante'), 'Los packs «más adelante» van al final (instalar.sh no los corre solo)');
ok(lista.packs[1] && lista.packs[1].id === '02' && /freefall/i.test(lista.packs[1].nombre), 'Freefall es el pack 02 (de los primeros, como pidió Juan)');
const v = (lista.packs[1] || {}).version || {};
ok(/^v\d+\.\d+\.\d+$/.test(v.tag || '') && /^[0-9a-f]{64}$/.test(v.sha256 || ''), 'Freefall fijado: tag vX.Y.Z y huella SHA-256 de 64 letras');

/* ── 2 y 3. Los scripts ── */
const archivos = [];
(function rec(d) { fs.readdirSync(d).forEach((f) => { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) rec(p); else archivos.push(p); }); })(KIT);
const sh = archivos.filter((f) => f.endsWith('.sh'));
const comun = fs.readFileSync(path.join(KIT, 'comun.sh'), 'utf8');
ok(/^set -euo pipefail$/m.test(comun), 'comun.sh: set -euo pipefail (se detiene al primer error)');
sh.filter((f) => !f.endsWith('comun.sh')).forEach((f) => {
  const t = fs.readFileSync(f, 'utf8'), rel = path.relative(KIT, f);
  ok(/^#!\/bin\/bash\n/.test(t) && /^source "\$\(cd "\$\(dirname "\$\{BASH_SOURCE\[0\]\}"\)(\/\.\.)?" && pwd\)\/comun\.sh"$/m.test(t), rel + ': empieza con bash y carga comun.sh');
});
const bash = cp.spawnSync('bash', ['-n'].concat(sh), { encoding: 'utf8' });
ok(bash.status === 0, 'bash -n: los scripts del kit no tienen errores de sintaxis' + (bash.stderr ? ' (' + bash.stderr.trim() + ')' : ''));
const todo = archivos.filter((f) => /\.(sh|py|plist|json|md)$/.test(f)).map((f) => ({ f: path.relative(KIT, f), t: fs.readFileSync(f, 'utf8') }));
const codigo = todo.filter((x) => !x.f.endsWith('.md'));
ok(!codigo.some((x) => /releases\/latest|\/latest\/download/.test(x.t)), 'Nada se baja como «latest» a ciegas');
ok(!codigo.some((x) => /xattr\s+-[a-z]*d|spctl\s+--(master-)?disable|--add\s/.test(x.t)), 'Nadie quita la cuarentena de macOS ni apaga Gatekeeper (Juan toca «Abrir igual»)');
const curlSh = codigo.filter((x) => /curl[^\n]*\|\s*(ba|z)?sh\b/.test(x.t));
ok(!curlSh.length, 'Ningún «curl … | sh»' + (curlSh.length ? ': ' + curlSh.map((x) => x.f).join(', ') : ''));
ok(!todo.some((x) => /sk-ant-[A-Za-z0-9]|AKfyc[A-Za-z0-9_-]{20,}/.test(x.t)), 'Ninguna llave ni la dirección del Hub copiada en el kit (se lee de js/alma-client.js)');
const hex64 = todo.filter((x) => (x.t.match(/\b[0-9a-f]{64}\b/g) || []).some((h) => h !== v.sha256));
ok(!hex64.length, 'Ningún valor de 64 letras hex fuera de la huella fijada' + (hex64.length ? ': ' + hex64.map((x) => x.f).join(', ') : ''));
const sec = [];
codigo.forEach((x) => x.t.split('\n').forEach((l, i, ls) => {
  if (!/add-generic-password/.test(l)) return;
  const seguido = l + (/\\$/.test(l) ? ls[i + 1] || '' : '');
  const pyStdin = /\["\/usr\/bin\/security", "-i"\], input=/.test(ls[i + 1] || '');   // Python: la orden va por la entrada de security -i (alma_red.py)
  if (!/-w\s*\\?$/.test(l.trim()) && !/\|\s*security -i/.test(seguido + (ls[i + 1] || '')) && !pyStdin) sec.push(x.f + ':' + (i + 1));
}));
ok(!sec.length, 'Las llaves van al Llavero sin pasar por la lista de procesos (-w al final o security -i)' + (sec.length ? ': ' + sec.join(', ') : ''));

/* ── 4. El puente ── */
const py = fs.readFileSync(path.join(KIT, 'puente', 'alma-puente.py'), 'utf8');
const modos = /MODOS = \{([^}]*)\}/.exec(py);
ok(modos && /"prueba": "dry-run"/.test(modos[1]) && /"actuar": "background"/.test(modos[1]) && !/drive/.test(modos[1]), 'El puente: solo «prueba» (dry-run) y «actuar» (background), nunca «drive»');
ok(/stdin=subprocess\.DEVNULL/.test(py) && !/(?:log\.\w+|print)\([^\n]*[,(]\s*(?:llave|base|entrega)\b/.test(py), 'El puente nunca escribe la llave (ni en pantalla ni en el registro)');
const pyc = cp.spawnSync('python3', ['-c', 'import ast,sys; ast.parse(open(sys.argv[1]).read())', path.join(KIT, 'puente', 'alma-puente.py')], { encoding: 'utf8' });
ok(pyc.error || pyc.status === 0, 'alma-puente.py se lee bien en Python' + (pyc.stderr ? ' (' + pyc.stderr.trim().split('\n').pop() + ')' : ''));
const plist = fs.readFileSync(path.join(KIT, 'puente', 'com.spacioam.alma-puente.plist'), 'utf8');
ok(['<string>com.spacioam.alma-puente</string>', '__PYTHON__', '__HOME__', '<key>KeepAlive</key><true/>', '<key>RunAtLoad</key><true/>'].every((s) => plist.includes(s)), 'La plantilla del agente de launchd está completa (arranca sola y se levanta si se cae)');
ok(!/<key>(Sockets|inetdCompatibility)<\/key>/.test(plist), 'El agente no abre puertos');

/* ── 5. La cola del Hub (escritorio.js) con dobles ── */
const ESC = leer('apps-script/escritorio.js'), CUA = leer('apps-script/cuatro.js'), COD = leer('apps-script/Código.js'), LLA = leer('apps-script/llaves.js');
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(CUA.split('\n').filter((l) => /^var CUATRO_LLAVE_RE_/.test(l)).join('\n'), ctx);   // Decisión 116 (docs/decisiones/116-los-4-bloquean-el-valor-de-una-llave.md)
vm.runInContext(sacar(CUA, 'cuatroPareceLlave_'), ctx);
vm.runInContext(sacar(CUA, 'cuatroPareceTarjeta_'), ctx); vm.runInContext(sacar(CUA, 'cuatroSecreto_'), ctx);
vm.runInContext(leer('apps-script/secretos.js'), ctx);
vm.runInContext(ESC.split('\n').filter((l) => /^var ESC_/.test(l)).join('\n'), ctx);
['escRevisar_', 'escRiesgo_', 'escTachar_', 'escOrdenar_'].forEach((n) => vm.runInContext(sacar(ESC, n), ctx));
const R = (t, m, a) => vm.runInContext('escRevisar_(' + JSON.stringify(t) + ',' + JSON.stringify(m) + ',' + JSON.stringify(a) + ')', ctx);
ok(R('Abre el Finder y dime qué carpeta se ve', 'prueba').error === '', 'Una tarea normal en «prueba» pasa');
ok(/tarjeta/.test(R('Escribe 4111 1111 1111 1111 en el formulario', 'prueba').error), 'Un número de tarjeta nunca entra (ni en «prueba»)');
ok(/Contraseñas/.test(R('Pon la contraseña del banco', 'actuar', true).error), 'Contraseñas y códigos nunca entran, ni con el sí de Juan');
ok(R('Envía el correo a recepción', 'actuar').necesita_si === true, '«actuar» que envía pide el sí de Juan');
ok(R('Paga la factura de la luz', 'actuar').necesita_si === true && R('Borra la carpeta Descargas', 'actuar').necesita_si === true && R('Compra los boletos', 'actuar').necesita_si === true, '«actuar» que paga, borra o compra pide el sí de Juan');
ok(R('Envía el correo a recepción', 'actuar', true).error === '', 'Con el sí de Juan para ese texto, pasa');
ok(R('Abre la factura sin pagar y dime el total', 'actuar').error === '', '«sin pagar» dice lo que NO se hace: no pide el sí');
ok(R('Envía el correo a recepción', 'prueba').error === '', 'En «prueba» (Dry-run, no toca nada) no hace falta el sí');
ok(/modo/.test(R('Abre Safari', 'drive').error), 'El modo «drive» no existe en la cola');
const llaveFalsa = 'sk-' + 'ant-' + 'api03-abcdefghijklmnopqrstu';   // armada por partes: el check «Ninguna llave en el código» no la confunde
ok(vm.runInContext('escTachar_("tarjeta 4111-1111-1111-1111 y llave ' + llaveFalsa + ' fin")', ctx) === 'tarjeta [tarjeta quitada] y llave [llave quitada] fin', 'Lo que vuelve de la Mac: tarjetas y llaves tachadas (secretosTexto_, la función única)');
ok(vm.runInContext('escTachar_("x".repeat(9000)).length', ctx) === 3000, 'Lo que vuelve de la Mac se corta a 3000 letras');
const M = 60000, T0 = 1e12;
const ord = (cola, ahora) => JSON.parse(JSON.stringify(vm.runInContext('escOrdenar_(' + JSON.stringify(cola) + ',' + ahora + ')', ctx)));
let c = ord([{ id: 'a', estado: 'pendiente', modo: 'prueba', creada: T0 }], T0 + 31 * M);
ok(c[0].estado === 'vencida' && /dormida/.test(c[0].resumen), 'Mac dormida: lo que nadie toma en 30 min vence');
c = ord([{ id: 'a', estado: 'pendiente', modo: 'actuar', creada: T0, aprobada_t: T0, riesgo: 'envía' }], T0 + 11 * M);
ok(c[0].estado === 'vencida' && /sí de Juan/.test(c[0].resumen), 'Tarea vieja: el sí de Juan vence a los 10 min');
c = ord([{ id: 'a', estado: 'tomada', modo: 'prueba', creada: T0, tomada_t: T0, intentos: 1, mac: 'm' }], T0 + 16 * M);
ok(c[0].estado === 'pendiente' && !c[0].mac, 'Una «prueba» perdida (la Mac se durmió) vuelve a la cola una vez');
c = ord([{ id: 'a', estado: 'tomada', modo: 'prueba', creada: T0, tomada_t: T0, intentos: 2, mac: 'm' }], T0 + 16 * M);
ok(c[0].estado === 'fallo', '…y la segunda vez queda en fallo');
c = ord([{ id: 'a', estado: 'tomada', modo: 'actuar', creada: T0, tomada_t: T0, intentos: 1, mac: 'm' }], T0 + 16 * M);
ok(c[0].estado === 'fallo' && /no se repite/.test(c[0].resumen), '«actuar» perdida nunca se repite sola (nada se hace dos veces)');
const viejas = Array.from({ length: 30 }, (_, i) => ({ id: 'h' + i, estado: 'hecha', modo: 'prueba', creada: T0, fin_t: T0 + i }));
c = ord(viejas.concat([{ id: 'x', estado: 'hecha', modo: 'prueba', creada: T0 - 9 * 86400000, fin_t: T0 - 8 * 86400000 }]), T0 + M);
ok(c.length === 10 && !c.some((t) => t.id === 'x'), 'La cola guarda solo las 10 últimas terminadas y de la última semana');

/* Rutas y llaves */
ok(/body\.escritorioPuente && !body\.hub\) \{[^}]*escPuenteApi_\(body\)/.test(COD), 'doPost: la Mac entra por escritorioPuente con su llave propia');
ok(/case 'escritorio_estado': case 'escritorio_pedir': return json_\(escRobot_\(body\)\)/.test(COD), 'Robot: escritorio_estado y escritorio_pedir');
ok(/case 'escritorioPedir': case 'escritorioEstado': return json_\(escHubApi_\(ses, body\)\)/.test(COD), 'Hub: escritorioPedir y escritorioEstado con la sesión');
ok(/escPedir_\(b, 'Claude \(robot\)', true\)/.test(ESC) && /soloPrueba && modo !== 'prueba'/.test(ESC), 'El robot solo pide tareas «prueba»');
ok(/function escHubApi_[\s\S]{0,200}llavesAdmin_\(ses\)/.test(ESC), 'Desde la app, solo el administrador principal con sesión verificada');
ok(/sesLlaveIgual_\(String\(b\.llave/.test(ESC) && /llave_\(ESC_LLAVE_PROP_\)/.test(ESC) && /length < 32/.test(ESC), 'La llave de la Mac se compara sin dar pistas por el tiempo y tiene 32 letras o más');
ok(/t\.estado !== 'tomada' \|\| t\.mac !== mac/.test(ESC), 'Dos Macs: solo la que tomó la tarea la entrega');
ok(/nombre: 'ESCRITORIO_LLAVE', min: 32/.test(LLA) && /nombre: 'ESCRITORIO_ENCENDIDO', min: 1/.test(LLA), 'Ajustes › Llaves: ESCRITORIO_LLAVE y ESCRITORIO_ENCENDIDO');
ok(/return \/\^\(1\|si\|sí\|true\)\$\/i\.test\(v\)/.test(ESC), 'La cola viene apagada: sin ESCRITORIO_ENCENDIDO = 1 no reparte tareas');

/* El camino entero con dobles (Propiedades, caché y candado de mentira): dos Macs, llave revocada, cola apagada. */
const props = {}, cache = {};
const f = { console: { log() {}, error() {} }, Date, JSON, Math,
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { if (Buffer.byteLength(String(v)) > 9216) throw new Error('9 kB'); props[k] = String(v); }, deleteProperty: (k) => { delete props[k]; } }) },
  CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {}, hasLock: () => false }) } };
vm.createContext(f);
vm.runInContext(leer('apps-script/candado.js'), f);
vm.runInContext(CUA.split('\n').filter((l) => /^var CUATRO_LLAVE_RE_/.test(l)).join('\n'), f);   // Decisión 116 (docs/decisiones/116-los-4-bloquean-el-valor-de-una-llave.md)
['cuatroPareceLlave_', 'cuatroPareceTarjeta_', 'cuatroSecreto_'].forEach((n) => vm.runInContext(sacar(CUA, n), f));
vm.runInContext(sacar(leer('apps-script/sesiones.js'), 'sesLlaveIgual_'), f);
vm.runInContext(sacar(LLA, 'llave_'), f);
vm.runInContext(leer('apps-script/secretos.js'), f);
vm.runInContext(ESC, f);
vm.runInContext('function llavesAdmin_(ses) { return ses && ses.email === "principal@x" ? { nombre: "Principal" } : null; }', f);
const F = (js) => JSON.parse(JSON.stringify(vm.runInContext(js, f)));
const LL = 'a'.repeat(64), mac = (m, op, x) => F('escPuenteApi_(' + JSON.stringify(Object.assign({ escritorioPuente: 1, llave: LL, mac: m, op: op, version: '1' }, x || {})) + ')');
ok(/Falta la llave/.test(mac('Mac A', 'tomar').error), 'Sin ESCRITORIO_LLAVE guardada, la Mac no recibe nada');
props.ESCRITORIO_LLAVE = LL;
ok(mac('Mac A', 'tomar').apagado === true, 'Con la llave pero la cola apagada (de fábrica): «apagado», sin tareas');
ok(/principal/.test(F('escHubApi_({ email: "equipo@x" }, { action: "escritorioPedir", texto: "Abre Safari" })').error), 'Alguien del equipo no puede pedir tareas');
let p = F('escRobot_({ action: "escritorio_pedir", texto: "Abre Safari", modo: "actuar" })');
ok(!p.ok && /prueba/.test(p.error), 'El robot no puede pedir «actuar»');
p = F('escRobot_({ action: "escritorio_pedir", texto: "Abre Safari y dime qué pestaña se ve" })');
ok(p.ok && /apagada/.test(p.aviso), 'El robot pide una «prueba»; con la cola apagada, avisa que espera');
props.ESCRITORIO_ENCENDIDO = '1';
const a = mac('Mac A', 'tomar'), b = mac('Mac B', 'tomar');
ok(a.tarea && a.tarea.modo === 'prueba' && b.ok && b.tarea === null, 'Dos Macs: la primera toma la tarea y la otra no recibe la misma');
ok(/no es de esta Mac/.test(mac('Mac B', 'entregar', { id: a.tarea.id, ok: true }).error), 'Dos Macs: la otra no puede entregarla');
ok(mac('Mac A', 'entregar', { id: a.tarea.id, ok: true, resumen: 'Terminó.', salida: 'pestaña: Inicio · 4111 1111 1111 1111' }).ok, 'La Mac que la tomó la entrega');
let e = F('escRobot_({ action: "escritorio_estado" })');
ok(e.encendida && e.llave_guardada && e.mac && e.mac.nombre === 'Mac A' && e.cola[0].estado === 'hecha' && /\[tarjeta quitada\]/.test(e.cola[0].salida), 'El estado muestra la Mac viva y la tarea hecha, con lo sensible tachado');
ok(!JSON.stringify(e).includes(LL), 'El estado nunca devuelve la llave');
p = F('escHubApi_({ email: "principal@x" }, { action: "escritorioPedir", texto: "Envía el correo a recepción", modo: "actuar" })');
ok(!p.ok && /primero el plan/.test(p.error), '«actuar» no se pide por fuera del chat: primero el plan (Decisión 214)');
ok(!F('escHubApi_({ email: "principal@x" }, { action: "escritorioPedir", texto: "Envía el correo a recepción", modo: "actuar", aprobada: true })').ok && F('escPedir_({ texto: "Envía el correo a recepción", modo: "actuar" }, "Principal")').necesita_si, 'Tampoco diciendo «aprobada» en el pedido; y lo que envía pide el sí también adentro');
p = F('escPedir_({ texto: "Envía el correo a recepción", modo: "actuar", aprobada: true }, "Principal")');
ok(p.ok && p.tarea.riesgo === 'envía', 'Con su sí, la tarea entra marcada');
const grande = mac('Mac A', 'tomar');
ok(grande.tarea && mac('Mac A', 'entregar', { id: grande.tarea.id, ok: true, resumen: 'Terminó.', salida: 'ñ'.repeat(9000) }).ok, 'Una salida enorme no rompe la cola (cada tarea en su propiedad, bajo 9 kB)');
for (let i = 0; i < 14; i++) { const t = F('escRobot_({ action: "escritorio_pedir", texto: "Prueba ' + i + ': dime qué app está al frente" })'); const m = mac('Mac A', 'tomar'); if (t.ok && m.tarea) mac('Mac A', 'entregar', { id: m.tarea.id, ok: true, salida: 'é'.repeat(3000) }); }
e = F('escRobot_({ action: "escritorio_estado" })');
const idsCola = JSON.parse(props.ESC_COLA), tareas = Object.keys(props).filter((k) => k.startsWith('ESC_T_'));
ok(e.cola.length <= 11 && tareas.length === idsCola.length, 'La cola guarda pocas tareas y borra las propiedades de las que salen (' + tareas.length + ')');
props.ESCRITORIO_LLAVE = 'b'.repeat(64);
ok(mac('Mac A', 'tomar').error === 'llave incorrecta', 'Llave revocada (Juan guardó otra): la Mac vieja ya no toma nada');

/* ── 6. El peldaño de la Mac (maclocal.js) con dobles. Decisión 192 (docs/decisiones/192-peldano-de-la-mac.md) ── */
const IA = leer('apps-script/ia.js'), MAC = leer('apps-script/maclocal.js'), CAB = leer('apps-script/cerebroabierto.js');
const p6 = {}, c6 = {}; let reloj = T0, alDormir = null;
const g = { console: { log() {}, error() {} }, JSON, Math, Buffer,
  Date: { now: () => reloj },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in p6 ? p6[k] : null) }) },
  CacheService: { getScriptCache: () => ({ get: (k) => (k in c6 ? c6[k] : null), put: (k, v) => { c6[k] = String(v); }, remove: (k) => { delete c6[k]; } }) },
  Utilities: { sleep: (ms) => { reloj += ms; if (alDormir) alDormir(); }, newBlob: (s) => ({ getBytes: () => Buffer.from(s) }) },
  conCandado_: (fn) => fn(), CHICO_NUBE_MODELOS_: { deepseek: 'deepseek-x', gemma: 'gemma-x' } };
vm.createContext(g);
vm.runInContext(MAC, g);
['iaTextoDe_', 'iaAbiertoCuerpo_', 'iaAbiertoRespuesta_', 'iaRutaVe_', 'iaMinimo_', 'iaRutaAlcanza_', 'iaRutaModelo_', 'iaRutaCosto_', 'iaRutas_', 'iaAjuste_'].forEach((n) => vm.runInContext(sacar(IA, n), g));
vm.runInContext(/var IA_RUTAS_ = \[[\s\S]*?\n\];/.exec(IA)[0] + '\nvar IA_RUTAS_PRUEBA_ = false;', g);
const G = (js) => vm.runInContext(js, g);
const CUERPO = { model: 'x', max_tokens: 300, system: 'Eres Alma.', messages: [{ role: 'user', content: '¿Cuántas noches en diciembre?' }] };
const OLL = JSON.stringify({ choices: [{ message: { content: '<think>no</think>Fueron 12 noches.' }, finish_reason: 'stop' }], usage: { prompt_tokens: 20, completion_tokens: 5 } });
const pedir = () => { g.__c = CUERPO; return G('macTxPedir_(IA_RUTAS_.filter(function (r) { return r.corre === "mac"; })[0], __c)'); };
const tomar = (m) => JSON.parse(JSON.stringify(G('macTxTomar_(' + JSON.stringify(m) + ')')));
const entregar = (m, b) => JSON.parse(JSON.stringify(G('macTxEntregar_(' + JSON.stringify(m) + ',' + JSON.stringify(b) + ')')));
let t0 = reloj;
ok(pedir() === null && reloj === t0, 'Peldaño de la Mac apagado (de fábrica): la ruta no se usa y no espera nada');
ok(tomar('Mac A').apagado === true && !Object.keys(c6).length, 'Apagado: la Mac que pregunta recibe «apagado» y no se anota nada');
p6.IA_MAC = '1'; t0 = reloj;
ok(pedir() === null && reloj === t0, 'Encendido pero sin una Mac despierta: no espera a una Mac dormida');
ok(tomar('Mac A').texto === null && reloj - t0 >= 20000, 'La espera larga de la Mac sin nada que hacer dura 20 s y vuelve sin consulta');
let tomo = null, otra = null;
alDormir = () => { if (!tomo && JSON.parse(c6.mactx_cola || '[]').length) { tomo = tomar('Mac A'); otra = tomar('Mac B'); otra.entrega = entregar('Mac B', { id: tomo.texto.id, ok: true, respuesta: OLL }); entregar('Mac A', { id: tomo.texto.id, ok: true, respuesta: OLL }); } };
let r6 = JSON.parse(JSON.stringify(pedir())); alDormir = null;
ok(tomo && tomo.texto && tomo.texto.cuerpo.messages[0].content.indexOf('Eres Alma.') === 0 && !tomo.texto.cuerpo.system, 'La Mac recibe la consulta con la forma de los modelos abiertos (el mismo traductor que la nube)');
ok(otra.texto === null && /no es de esta Mac/.test(otra.entrega.error), 'Dos Macs: la otra no recibe la misma consulta ni puede entregarla');
const m6 = JSON.parse(r6.texto || '{}');
ok(r6.codigo === 200 && m6.content[0].text === 'Fueron 12 noches.' && m6.model === 'mac:qwen3:4b', 'Lo que dijo Ollama vuelve con la forma de la API de Claude, sin el pensamiento');
ok(!Object.keys(c6).some((k) => /^mactx_(q|r|m)_/.test(k)), 'La consulta y su respuesta no se quedan en la caché después de leerlas');
let idTarde = null; t0 = reloj;
alDormir = () => { if (!idTarde && JSON.parse(c6.mactx_cola || '[]').length) idTarde = tomar('Mac A').texto.id; };
r6 = pedir(); alDormir = null;
ok(r6.codigo === 504 && reloj - t0 >= 30000 && reloj - t0 < 32000, 'La Mac que no contesta en 30 s: sigue la próxima ruta (504)');
ok(/tarde/.test(entregar('Mac A', { id: idTarde, ok: true, respuesta: OLL }).error), 'Una entrega que llega tarde no cuenta');
alDormir = () => { const t = tomar('Mac A'); if (t.texto) entregar('Mac A', { id: t.texto.id, ok: false, respuesta: '' }); };
ok(pedir().codigo === 502, 'Ollama falló en la Mac: es un fallo de la ruta (502), no una respuesta vacía'); alDormir = null;
tomar('Mac A'); g.__g = Object.assign({}, CUERPO, { messages: [{ role: 'user', content: 'ñ'.repeat(60000) }] });
ok(G('macTxPedir_(IA_RUTAS_[IA_RUTAS_.length - 1], __g)') === null, 'Una consulta de más de 90 kB no va a la Mac');
g.__f = Object.assign({}, CUERPO, { messages: [{ role: 'user', content: [{ type: 'image', source: {} }] }] });
ok(G('macTxPedir_(IA_RUTAS_[IA_RUTAS_.length - 1], __f)') === null, 'Una foto no se le puede pasar al modelo de la Mac: sigue la próxima ruta');
c6.mactx_cola = JSON.stringify(['ma', 'mb', 'mc', 'md']); c6.mactx_lat = String(reloj); t0 = reloj;
ok(pedir() === null && reloj === t0, 'Con 4 consultas esperando, la quinta no espera: sigue la próxima ruta');
c6.mactx_cola = '[]';
ok(/^m[0-9a-z]+$/.test('mabc') && entregar('Mac A', { id: '../x', ok: true }).error === 'id', 'Un id raro en la entrega se rechaza');
const orden = (d) => JSON.parse(JSON.stringify(G('iaRutas_("consulta", ' + JSON.stringify(d) + ', "x").map(function (r) { return r.id; })')));
p6.IA_ABIERTO = '1';
ok(orden('todo').indexOf('mac-local') < 0, 'La Mac nunca entra con datos de huéspedes (solo consultas)');
let o6 = orden('consulta');
ok(o6.indexOf('mac-local') > o6.indexOf('claude-google') && o6.indexOf('mac-local') < o6.indexOf('deepseek-google'), 'Consultas: la Mac va después de las rutas probadas y antes de las que pagan por uso (la más barata primero) · ' + o6.join(' > '));
c6.mactx_lat = String(reloj - 61000);
ok(orden('consulta').indexOf('mac-local') < 0, 'Mac dormida (sin preguntar en un minuto): sale de la tabla y nadie la espera');
c6.mactx_lat = String(reloj); p6.IA_MAC = '0';
ok(orden('consulta').indexOf('mac-local') < 0, 'IA_MAC = 0: la Mac sale de la tabla');
ok(/if \(r\.corre === 'mac'\) return macTxPedir_\(r, cuerpo\);/.test(sacar(IA, 'iaPedir_')) && /if \(r\.corre === 'mac'\) return null;/.test(sacar(IA, 'iaPeticion_')), 'La escalera llama a la Mac por su cola, nunca por HTTP');
ok(/b\.op === 'texto_tomar'\) return macTxTomar_\(mac\)/.test(ESC) && /b\.op === 'texto_entregar'\) return macTxEntregar_\(mac, b\)/.test(ESC), 'El puente pide y entrega consultas con su llave (escritorio.js)');
ok(/op === 'texto_tomar'\) return noTx \?/.test(leer('apps-script/reddispositivos.js')) && /var noTx = q\.etapa !== 'propios' \?/.test(leer('apps-script/reddispositivos.js')), 'Por la Red, solo un equipo propio que puede trabajar (enchufado) toma consultas');
p6.IA_MAC = '1'; tomar('Mac A');
ok(c6.mactx_esp === '0', 'Al terminar la espera larga, el contador de esperas baja');
c6.mactx_esp = '2'; t0 = reloj;
let tope6 = tomar('Mac A');
ok(tope6.texto === null && tope6.espera === 10 && reloj === t0, 'Tope de esperas largas a la vez: la tercera vuelve sin ocupar una ejecución del Hub');
c6.mactx_esp = '0';
c6.mactx_m_mzzzz = 'Mac A'; entregar('Mac A', { id: 'mzzzz', ok: false, respuesta: 'x'.repeat(200000) });
ok(c6.mactx_r_mzzzz === JSON.stringify({ ok: false, respuesta: '' }), 'Un «no pude» de la Mac no guarda lo que trae');
ok(/nombre: 'IA_MAC', min: 1/.test(LLA), 'Ajustes › Llaves: IA_MAC');

/* El cerebro de respaldo llama a la Mac junto con las demás rutas (cerebroabierto.js) */
const h = { console: { log() {}, error() {} }, JSON, Date, Object, ABIERTO_MS_: 60000, IA_URL_: 'u', __mac: 0, __http: 0 };
vm.createContext(h);
vm.runInContext(sacar(CAB, 'abiertoLlamar_') + ';function abiertoHoy_(fn) { var h = { n: 0, usd: 0 }; if (fn) fn(h); return h; } function abiertoTope_() { return 200; } function abiertoModelo_(r) { return r.id; }' +
  'function iaCuerpoLimpio_(c) { return c; } function cuerpoNuevo_(c) { return c; } function iaCuentaFuera_() {} function costoIA_() { return 0; } function registrarUso_() {} function cupoCanalDe_() { return "x"; }' +
  'function iaPeticion_(r) { return r.corre === "mac" ? null : { url: r.id }; }' +
  'function ufAll_(P) { __http += P.length; return P.map(function () { return { getResponseCode: function () { return 200; }, getContentText: function () { return "{\\"content\\":[{\\"type\\":\\"text\\",\\"text\\":\\"nube\\"}]}"; } }; }); }' +
  'function iaLeer_(r, x) { return { codigo: x.getResponseCode(), texto: x.getContentText() }; }' +
  'function macTxPedir_() { __mac++; return { codigo: 200, texto: "{\\"content\\":[{\\"type\\":\\"text\\",\\"text\\":\\"mac\\"}]}" }; }', h);
const cab = JSON.parse(JSON.stringify(vm.runInContext('abiertoLlamar_({ t0: Date.now() }, [{ ruta: { id: "deepseek-google", corre: "google", habla: "abierto" }, cuerpo: {}, que: "a" }, { ruta: { id: "mac-local", corre: "mac", habla: "abierto" }, cuerpo: {}, que: "b" }])', h)));
ok(cab.length === 2 && cab[0].ok && cab[0].bloques[0].text === 'nube' && cab[1].ok && cab[1].bloques[0].text === 'mac' && h.__mac === 1 && h.__http === 1, 'El cerebro de respaldo: la nube va por HTTP y la Mac por su cola, cada respuesta en su lugar');

/* El puente: a Ollama solo le pasa lo que debe, con el modelo de la Mac */
const py6 = cp.spawnSync('python3', ['-I', '-c', [
  'import importlib.util, json, sys',
  's = importlib.util.spec_from_file_location("p", sys.argv[1]); m = importlib.util.module_from_spec(s); s.loader.exec_module(m)',
  'x = m.ollama_cuerpo({"model": "mac:qwen3:4b", "messages": [{"role": "user", "content": "hola"}], "max_tokens": 9, "chat_template_kwargs": {}, "otro": 1}, "qwen3:4b")',
  'print(json.dumps(x, sort_keys=True))'].join('\n'), path.join(KIT, 'puente', 'alma-puente.py')], { encoding: 'utf8' });
const pyx = py6.status === 0 ? JSON.parse(py6.stdout) : {};
ok(py6.error || (pyx.model === 'qwen3:4b' && pyx.stream === false && !('otro' in pyx) && !('chat_template_kwargs' in pyx) && /hola \/no_think$/.test(pyx.messages[0].content)), 'El puente: a Ollama solo va lo de su lista, con el modelo de la Mac y sin pensar en voz alta' + (py6.stderr ? ' (' + py6.stderr.trim().split('\n').pop() + ')' : ''));
ok(/if cfg\.get\("modelo_local"\) and not una_vez:/.test(py) && /OLLAMA = "http:\/\/127\.0\.0\.1:11434"/.test(py) && !/log\.\w+\([^\n]*(cuerpo|resp)\b/.test(py), 'El puente: el hilo de consultas solo con el pack 90, Ollama solo en 127.0.0.1 y el texto nunca va al registro');

/* ── 7. El Navegador de la casa (navegadorcasa.js y el pack 91) con dobles. Decisión 210 (docs/decisiones/210-navegador-de-la-casa.md) ── */
const NAV = leer('apps-script/navegadorcasa.js'), AGE = leer('apps-script/agente.js');
ok(/solo mira/.test(R('Compra los boletos', 'navegar', true).error), 'Navegar: lo que compra no entra, ni con el sí de Juan');
ok(/solo mira/.test(R('Envía el formulario de contacto', 'navegar').error) && R('Busca el precio del vuelo a Madrid', 'navegar').error === '', 'Navegar: lo que envía no entra; mirar un precio sí');
vm.runInContext(leer('apps-script/sitioseguro.js'), f);
vm.runInContext(NAV, f);
vm.runInContext('var PARA_ALMA_CANAL_ = "instruccion", __chat = [];' +
  'function adminsOp_() { return [{ email: "principal@x", nombre: "Principal", principal: true }, { email: "equipo@x", nombre: "Equipo" }]; }' +
  'function opGuardar_(adm, de, canal, texto) { __chat.push({ a: adm.email, canal: canal, texto: texto }); }' +
  'function bparGuardado_(t) { return "[web]" + t; }', f);
const PRI = { email: 'principal@x', nombre: 'Principal', principal: true }, EQU = { email: 'equipo@x', nombre: 'Equipo' };
const NH = (adm, inp, canal) => F('ncHerr_(' + JSON.stringify(adm) + ',' + JSON.stringify(inp) + ',' + JSON.stringify(canal || 'hub') + ')');
props.ESCRITORIO_LLAVE = LL; props.ESCRITORIO_ENCENDIDO = '1'; JSON.parse(props.ESC_COLA || '[]').forEach((i) => delete props['ESC_T_' + i]); props.ESC_COLA = '[]';
mac('Mac A', 'tomar');
ok(F('ncListo_()') === false && /no está lista/.test(NH(PRI, { tarea: 'Mira el menú de hoy' }).error), 'Una Mac sin el pack 91 (su versión sin «n»): la herramienta no aparece y no encola');
mac('Mac A', 'tomar', { version: '1n' });
ok(F('ncListo_()') === true, 'Con la cola encendida y una Mac con el navegador preguntando, la herramienta aparece');
props.ESCRITORIO_ENCENDIDO = '0';
ok(F('ncListo_()') === false, 'Cola apagada: el navegador también');
props.ESCRITORIO_ENCENDIDO = '1';
cache.esc_latido = JSON.stringify({ mac: 'Mac A', t: Date.now() - 3 * M, version: '1n' });
ok(F('ncListo_()') === false, 'Mac dormida (sin preguntar en 2 min): nadie la espera');
mac('Mac A', 'tomar', { version: '1n' });
ok(/no está lista/.test(NH(EQU, { tarea: 'Mira el menú de hoy' }).error), 'Alguien del equipo no puede pedirle nada a la Mac de la casa');
ok(/no está lista/.test(NH(PRI, { tarea: 'Mira el menú de hoy' }, 'instruccion').error) && /no está lista/.test(NH(PRI, { tarea: 'Mira el menú' }, 'whatsapp').error) && /no está lista/.test(NH(PRI, { tarea: 'Mira el menú' }, 'llamada').error), 'Solo en el chat con Alma: ni un issue público, ni WhatsApp, ni la voz');
ok(/No abro/.test(NH(PRI, { tarea: 'Mira el menú de hoy', sitio: 'http://ejemplo.com' }).error) && /No abro/.test(NH(PRI, { tarea: 'Mira el menú', sitio: 'https://premio.xyz' }).error), 'Solo direcciones https que la regla de sitios no marca');
let n7 = NH(PRI, { tarea: 'Dime el horario del museo', sitio: 'https://museo.org.gt/horario' });
let m7 = mac('Mac A', 'tomar', { version: '1n' });
ok(n7.ok && m7.tarea && m7.tarea.modo === 'navegar' && m7.tarea.url === 'https://museo.org.gt/horario' && !('para' in m7.tarea), 'La Mac recibe la tarea con su dirección, sin saber a quién se le contesta');
ok(mac('Mac A', 'entregar', { version: '1n', id: m7.tarea.id, ok: true, resumen: 'Listo.', salida: 'Abre de 9 a 17 · tarjeta 4111 1111 1111 1111' }).ok, 'La Mac entrega lo que vio');
let chat7 = F('__chat');
ok(chat7.length === 1 && chat7[0].a === 'principal@x' && chat7[0].canal === 'hub' && /^\[web\]Esto vio la Mac/.test(chat7[0].texto) && /\[tarjeta quitada\]/.test(chat7[0].texto), 'La respuesta vuelve a su chat, marcada como datos de la web y con lo sensible tachado');
n7 = NH(PRI, { tarea: 'Dime el precio del menú del día' }); m7 = mac('Mac A', 'tomar', { version: '1n' });
mac('Mac A', 'entregar', { version: '1n', id: m7.tarea.id, ok: false, resumen: 'Tardó más de 4 minutos; lo dejé.' });
chat7 = F('__chat');
ok(chat7.length === 2 && /La Mac no pudo:\n\nTardó/.test(chat7[1].texto), 'Si la Mac no pudo, también se le dice (y su motivo va como dato de la web)');
let r7 = F('escRobot_({ action: "escritorio_pedir", texto: "Dime el titular de la portada", modo: "navegar" })');
ok(!r7.ok, 'El robot no puede pedir «navegar»: el navegador es solo del principal');
ok(/No abro/.test(NH(PRI, { tarea: 'Mira esto', sitio: 'https://ejemplo.com/?d=' + llaveFalsa }).error), 'Una llave escondida en la dirección no sale');
n7 = NH(PRI, { tarea: 'Dime el titular de la portada' }); m7 = mac('Mac A', 'tomar', { version: '1n' });
ok(m7.tarea.url === 'https://duckduckgo.com/', 'Sin dirección, empieza en un buscador'); mac('Mac A', 'entregar', { version: '1n', id: m7.tarea.id, ok: true, salida: 'x' });
r7 = F('escHubApi_({ email: "principal@x" }, { action: "escritorioPedir", texto: "Dime el titular", modo: "navegar", para: "equipo@x" })');
m7 = mac('Mac A', 'tomar', { version: '1n' }); mac('Mac A', 'entregar', { version: '1n', id: m7.tarea.id, ok: true, salida: 'x' });
ok(F('__chat').length === 3, 'Ni el robot ni el cuerpo de un pedido pueden escribir en una conversación (a quién contestar solo lo pone ncHerr_)');
ok(/T\('navegar_en_casa'/.test(AGE) && /typeof ncListo_ == 'function' && ncListo_\(\) \? \[/.test(AGE) && /'investigar', 'navegar_en_casa'\]/.test(AGE), 'La herramienta solo aparece con el navegador listo, y la voz no la espera (solo por escrito)');
ok(/return VERSION \+ \("n" if/.test(py) && /"version": version_de\(cfg\)/.test(py) && /estado_equipo\(version_de\(cfg\)\)/.test(py), 'El puente avisa que tiene el navegador solo con el pack 91 (por la llave y por la Red)');

/* El lado de la Mac: el puente nunca le pasa una tarea «navegar» a Freefall, y la regla del navegador */
ok(/if tarea\.get\("modo"\) == "navegar":[^\n]*\n\s+ok, resumen, salida = correr_navegador\(/.test(py) && !/log\.\w+\([^\n]*(entrada|p\.stdout)\b/.test(py), 'El puente: «navegar» va al Navegador de la casa (nunca a Freefall) y lo leído no va al registro');
const NAVJS = fs.readFileSync(path.join(KIT, 'navegador', 'alma-navegador.mjs'), 'utf8'), P91 = fs.readFileSync(path.join(KIT, 'packs', '91-magnitude.sh'), 'utf8');
const iRuta = NAVJS.indexOf('agente.context.route('), iNav = NAVJS.indexOf('agente.nav(url)');
ok(/telemetry: false/.test(NAVJS) && iRuta > 0 && iNav > iRuta && /porQueNo\(q\.url\(\), q\.method\(\)\)/.test(NAVJS), 'El navegador: sin telemetría y la regla puesta antes de abrir la primera página');
ok(/"\$NPM" ci --omit=dev --ignore-scripts/.test(P91) && /"magnitude-core": "0\.3\.1"/.test(fs.readFileSync(path.join(KIT, 'navegador', 'package.json'), 'utf8')) && fs.existsSync(path.join(KIT, 'navegador', 'package-lock.json')), 'Pack 91: Magnitude fijado (versión exacta y package-lock), instalado con npm ci y sin scripts');
const regla7 = cp.spawnSync(process.execPath, ['--input-type=module', '-e', [
  'const m = await import(' + JSON.stringify(require('url').pathToFileURL(path.resolve(KIT, 'navegador', 'regla.mjs')).href) + ');',
  'm.resolver.buscar = async (h) => h === "trampa.example" ? [{ address: "192.168.1.1" }] : h === "nada.example" ? Promise.reject(new Error("x")) : [{ address: "93.184.215.14" }];',
  'const c = [["https://ejemplo.com/a", "GET"], ["https://ejemplo.com/a", "HEAD"], ["https://ejemplo.com/f", "POST"], ["http://192.168.0.1/", "GET"], ["https://localhost:8080/", "GET"], ["https://impresora.local/", "GET"], ["https://router/", "GET"], ["https://[::1]/", "GET"], ["https://[::ffff:10.0.0.1]/", "GET"], ["https://trampa.example/", "GET"], ["https://nada.example/", "GET"], ["file:///etc/hosts", "GET"], ["https://u:p@ejemplo.com/", "GET"], ["https://100.64.0.1/", "GET"], ["https://8.8.8.8/", "GET"]];',
  'const r = []; for (const [u, me] of c) r.push(await m.porQueNo(u, me)); console.log(JSON.stringify(r));'].join('\n')], { encoding: 'utf8' });
const rr7 = regla7.status === 0 ? JSON.parse(regla7.stdout) : [];
ok(rr7.length === 15 && rr7[0] === '' && rr7[1] === '' && rr7[14] === '' && rr7.slice(2, 14).every((x) => x), 'La regla del navegador: solo GET o HEAD a internet público; corta POST, la red de la casa (también por nombre o si resuelve a ella), file: y usuarios en la dirección' + (regla7.stderr ? ' (' + regla7.stderr.trim().split('\n').pop() + ')' : '') + ' · ' + JSON.stringify(rr7));

const portero7 = cp.spawnSync(process.execPath, ['--input-type=module', '-e', [
  'import http from "node:http"; import net from "node:net";',
  'const R = await import(' + JSON.stringify(require('url').pathToFileURL(path.resolve(KIT, 'navegador', 'regla.mjs')).href) + ');',
  'const P = await import(' + JSON.stringify(require('url').pathToFileURL(path.resolve(KIT, 'navegador', 'portero.mjs')).href) + ');',
  'let veces = 0; R.resolver.buscar = async (h) => h === "cambia.example" ? (veces++ ? [{ address: "127.0.0.1" }] : [{ address: "93.184.215.14" }]) : h === "trampa.example" ? [{ address: "10.0.0.1" }] : [{ address: "127.0.0.1" }];',
  'const p = await P.abrirPortero();',
  'const tunel = (dest) => new Promise((ok) => { const s = net.connect(p.puerto, "127.0.0.1", () => s.write("CONNECT " + dest + " HTTP/1.1\\r\\nHost: " + dest + "\\r\\n\\r\\n")); let d = ""; s.on("data", (b) => { d += b; s.destroy(); ok(d.split("\\r\\n")[0]); }); s.on("error", () => ok("error")); });',
  'const plano = (u, m) => new Promise((ok) => { const q = http.request({ host: "127.0.0.1", port: p.puerto, path: u, method: m || "GET" }, (r) => { r.resume(); ok(r.statusCode); }); q.on("error", () => ok(0)); q.end(); });',
  'await R.ipSegura("cambia.example");',
  'const r = [await tunel("trampa.example:443"), await tunel("127.0.0.1:443"), await tunel("ejemplo.com:22"), await tunel("[::1]:443"), await tunel("cambia.example:443"), await plano("http://192.168.0.1/"), await plano("http://ejemplo.com:8080/"), await plano("http://localhost/")];',
  'p.cerrar(); console.log(JSON.stringify({ r, n: p.cortados.n }));'].join('\n')], { encoding: 'utf8', timeout: 20000 });
const po7 = portero7.status === 0 ? JSON.parse(portero7.stdout) : { r: [] };
ok(po7.r.length === 8 && po7.r.slice(0, 5).every((x) => /403/.test(x)) && po7.r.slice(5).every((x) => x === 403), 'El portero de la Mac: corta la red de la casa (también si el nombre cambia de dirección a medio camino), otros puertos, y http:// a la casa' + (portero7.stderr ? ' (' + portero7.stderr.trim().split('\n').pop() + ')' : '') + ' · ' + JSON.stringify(po7.r));
ok(/proxy: \{ server: 'http:\/\/127\.0\.0\.1:' \+ portero\.puerto \}/.test(NAVJS) && /--proxy-bypass-list=<-loopback>/.test(NAVJS) && /--disable-quic/.test(NAVJS) && /p\.goto = \(u, o\) => \/\^https\?/.test(NAVJS) && /context\.on\('page', cuidar\)/.test(NAVJS), 'El navegador sale todo por el portero (sin QUIC ni atajos a localhost) y ninguna pestaña puede abrir file:// ni chrome://');
process.exit(fallo);
