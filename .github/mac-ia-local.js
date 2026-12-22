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
ok(!p.ok && p.necesita_si, 'Juan pide «actuar» que envía: primero su sí');
p = F('escHubApi_({ email: "principal@x" }, { action: "escritorioPedir", texto: "Envía el correo a recepción", modo: "actuar", aprobada: true })');
ok(p.ok && p.tarea.riesgo === 'envía', 'Con su sí, la tarea entra marcada');
const grande = mac('Mac A', 'tomar');
ok(grande.tarea && mac('Mac A', 'entregar', { id: grande.tarea.id, ok: true, resumen: 'Terminó.', salida: 'ñ'.repeat(9000) }).ok, 'Una salida enorme no rompe la cola (cada tarea en su propiedad, bajo 9 kB)');
for (let i = 0; i < 14; i++) { const t = F('escRobot_({ action: "escritorio_pedir", texto: "Prueba ' + i + ': dime qué app está al frente" })'); const m = mac('Mac A', 'tomar'); if (t.ok && m.tarea) mac('Mac A', 'entregar', { id: m.tarea.id, ok: true, salida: 'é'.repeat(3000) }); }
e = F('escRobot_({ action: "escritorio_estado" })');
const idsCola = JSON.parse(props.ESC_COLA), tareas = Object.keys(props).filter((k) => k.startsWith('ESC_T_'));
ok(e.cola.length <= 11 && tareas.length === idsCola.length, 'La cola guarda pocas tareas y borra las propiedades de las que salen (' + tareas.length + ')');
props.ESCRITORIO_LLAVE = 'b'.repeat(64);
ok(mac('Mac A', 'tomar').error === 'llave incorrecta', 'Llave revocada (Juan guardó otra): la Mac vieja ya no toma nada');

process.exit(fallo);
