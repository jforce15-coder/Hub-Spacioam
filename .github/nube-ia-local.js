/* IA local en la nube. Decisión 120 (docs/decisiones/120-ia-local-en-la-nube.md); 18-dic-2026.
   Juan: «Sí: Google Cloud, GPU L4 en modo spot, tope de US$30 al mes, medir un mes».
   La máquina no se puede correr aquí: esta revisión cuida lo que una máquina sí puede ver.
   1. paquetes.json: packs en orden, cada script existe, todo fijado (tag, commit de 40, huella SHA-256 de 64), nada «latest».
   2. Cada pack carga comun.sh (set -euo pipefail) y pasa bash -n; nadie corre «curl | sh»; uai solo por su uai.py fijado,
      nunca su install.sh ni grokbot, phone o code (abren enlaces o le dan herramientas al modelo).
   3. Sin puertos: ComfyUI y Ollama solo en 127.0.0.1; la máquina sin IP pública; la red solo deja SSH por IAP.
   4. La máquina: SPOT, se para (no se borra) al ser reclamada, con tope de horas y la vigía de 15 min.
   5. El Hub (nubeia.js) con dobles: el tope de US$30 nunca sube, se niega a prender sin margen, le dice a la máquina que se
      apague con el tope alcanzado; el texto local solo para canales internos (una sola función elige el modelo) y las listas
      iguales en el Hub y en la máquina; los vencimientos; la puerta de generador.js; el gasto en «Generación · … · local».
   6. Una sola puerta: fuera de nubeia.js nadie llama a Compute Engine ni nombra el modelo local; fuera de nubeia.js y
      generador.js nadie pide trabajos a la IA local.
   7. IA local más rápida (Decisión 194): el pack 07 fijado, nunca detiene el kit, solo deja en uso lo que midió que gana;
      cada pack lee SU parte de paquetes.json por id (de_pack), y cada campo que lee existe.
   node .github/nube-ia-local.js [raíz del repo] */
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const RAIZ = process.argv[2] || path.join(__dirname, '..');
const KIT = path.join(RAIZ, 'instalar', 'nube-ia-local');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const sacar = (src, nombre) => { const i = src.indexOf('function ' + nombre + '('); if (i < 0) throw new Error('falta ' + nombre); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } } return src.slice(i, j + 1); };

/* ── 1. paquetes.json ── */
const lista = JSON.parse(fs.readFileSync(path.join(KIT, 'paquetes.json'), 'utf8'));
const ids = lista.packs.map((p) => p.id);
ok(ids.join() === [...ids].sort().join() && new Set(ids).size === ids.length, 'paquetes.json: los packs van en orden y sin repetirse (' + ids.join(', ') + ')');
ok(lista.packs.every((p) => fs.existsSync(path.join(KIT, p.script))), 'paquetes.json: cada pack tiene su script');
const P = (id) => lista.packs.find((p) => p.id === id) || {};
ok(/^v\d+\.\d+\.\d+$/.test(P('02').version.tag) && /^[0-9a-f]{40}$/.test(P('02').version.commit) && /^\d+\.\d+\.\d+$/.test(P('02').python.torch), 'ComfyUI fijado (tag y commit) y PyTorch fijado');
ok((P('03').modelos || []).length >= 4 && P('03').modelos.every((m) => /^[0-9a-f]{40}$/.test(m.commit) && /^[0-9a-f]{64}$/.test(m.sha256) && m.licencia === 'apache-2.0'), 'Cada modelo de imagen y video: commit de Hugging Face, huella SHA-256 y licencia Apache-2.0');
ok(/^v\d+\.\d+\.\d+$/.test(P('05').version.tag) && /^[0-9a-f]{64}$/.test(P('05').version.sha256), 'Ollama fijado: tag y huella del archivo oficial');
ok(/^[0-9a-f]{40}$/.test(P('04').version.commit) && /==\d/.test(P('04').version.paquete), 'Whisper fijado (paquete y commit del modelo)');
const u = P('90').version || {};
ok(P('90').estado === 'opcional' && u.repo === '51bodila/all-uncensored-ai' && /^[0-9a-f]{40}$/.test(u.commit) && /^[0-9a-f]{64}$/.test(u.sha256_uai_py) && /^[0-9a-f]{64}$/.test(u.sha256_install_sh), 'uai (pack 90): opcional, fijado a su commit y con la huella de uai.py e install.sh');
ok((P('90').licencias_permitidas || []).length && P('90').licencias_permitidas.every((l) => /^(apache-2\.0|mit|bsd-[23]-clause|cc-by-4\.0|cc0-1\.0)$/.test(l)), 'uai: solo licencias de uso comercial abierto');
ok(!/latest/i.test(JSON.stringify(lista)), 'paquetes.json: nada «latest»');
const r7 = P('07'), c7 = r7.chico || {};
ok(r7.estado === 'listo' && r7.grande === P('05').modelo.nombre && /^[0-9a-f]{40}$/.test(c7.commit) && /^[0-9a-f]{64}$/.test(c7.sha256) && /\.gguf$/.test(c7.archivo) && c7.licencia === 'apache-2.0', 'IA local más rápida (pack 07): el grande es el mismo del pack 05 y el chico va fijado (commit, huella, Apache-2.0)');
ok(Number(r7.mejora_minima) >= 1.05 && Number(r7.palabras_por_vuelta) >= 1 && Number(r7.palabras_por_vuelta) <= 8, 'Pack 07: solo queda en uso si gana al menos 5 % y adelanta de 1 a 8 palabras por vuelta');

/* ── 2. Los scripts ── */
const archivos = [];
(function rec(d) { fs.readdirSync(d).forEach((f) => { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) rec(p); else archivos.push(p); }); })(KIT);
const sh = archivos.filter((f) => f.endsWith('.sh'));
ok(/^set -euo pipefail$/m.test(fs.readFileSync(path.join(KIT, 'comun.sh'), 'utf8')), 'comun.sh: set -euo pipefail');
sh.filter((f) => /\/packs\//.test(f)).forEach((f) => {
  const t = fs.readFileSync(f, 'utf8'), rel = path.relative(KIT, f);
  ok(/^#!\/bin\/bash\n/.test(t) && /^source "\$\(cd "\$\(dirname "\$\{BASH_SOURCE\[0\]\}"\)\/\.\." && pwd\)\/comun\.sh"$/m.test(t), rel + ': empieza con bash y carga comun.sh');
});
const bash = cp.spawnSync('bash', ['-n'].concat(sh, [path.join(RAIZ, 'docs/infra/nube-ia-setup.sh')]), { encoding: 'utf8' });
ok(bash.status === 0, 'Todos los .sh pasan bash -n' + (bash.stderr ? ': ' + bash.stderr.slice(0, 300) : ''));
const todo = archivos.filter((f) => /\.(sh|py|json)$/.test(f)).map((f) => [path.relative(KIT, f), fs.readFileSync(f, 'utf8')]);
const tubo = todo.filter(([, t]) => /curl[^\n|]*\|\s*(sudo\s+)?(ba)?sh\b|wget[^\n|]*\|\s*(ba)?sh\b/.test(t)).map(([f]) => f);
ok(!tubo.length, 'Nadie corre «curl | sh» en el kit' + (tubo.length ? ': ' + tubo.join(', ') : ''));
const uaiSh = fs.readFileSync(path.join(KIT, 'packs/90-uai.sh'), 'utf8') + fs.readFileSync(path.join(KIT, 'puente/uai_elegir.py'), 'utf8');
ok(!/(bash|sh)\s+["']?\$?\{?CLON\}?["']?\/install\.sh|install\.ps1/.test(uaiSh) && !/["'](grokbot|phone|code|chat)["']/.test(uaiSh), 'uai: nunca su install.sh ni grokbot, phone, code o chat');
ok(/python3 -I/.test(uaiSh) && /UAI_MODELS=/.test(uaiSh), 'uai: se corre con python3 -I y con la lista del clon fijado (UAI_MODELS)');
const llaves = todo.filter(([, t]) => /(sk-ant-|AIza[0-9A-Za-z_-]{20}|ghp_[0-9A-Za-z]{20}|-----BEGIN [A-Z ]*PRIVATE KEY)/.test(t) || /script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}/.test(t)).map(([f]) => f);
ok(!llaves.length, 'Ninguna llave ni dirección del Hub copiada en el kit (la dirección va por metadato)' + (llaves.length ? ': ' + llaves.join(', ') : ''));

/* Cada pack lee su parte por id: un índice («dato packs.5…») leía el pack de al lado cuando la lista crecía. Decisión 194. */
const porIndice = sh.filter((f) => /\/packs\//.test(f) && /dato\s+"?packs\.\d|\["packs"\]\[\d/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(KIT, f));
ok(!porIndice.length, 'Los packs leen paquetes.json por id con de_pack, nunca por su lugar en la lista' + (porIndice.length ? ': ' + porIndice.join(', ') + '. En su lugar: de_pack NN campo' : ''));
const campo = (id, c) => c.split('.').reduce((d, k) => (d == null ? d : d[/^\d+$/.test(k) ? Number(k) : k]), P(id));
const lecturas = [];
sh.filter((f) => /\/packs\//.test(f)).forEach((f) => { for (const x of fs.readFileSync(f, 'utf8').matchAll(/de_pack (\d\d) "?([\w.$]+)"?/g)) lecturas.push([path.relative(KIT, f), x[1], x[2].replace('$i', '0')]); });
const faltan = lecturas.filter(([, id, c]) => campo(id, c) == null).map(([f, id, c]) => f + ' lee ' + id + '.' + c);
ok(lecturas.length >= 20 && !faltan.length, 'Cada campo que lee un pack existe en paquetes.json (' + lecturas.length + ' lecturas)' + (faltan.length ? ': ' + faltan.join(', ') : ''));
const p07 = fs.readFileSync(path.join(KIT, 'packs/07-rapido.sh'), 'utf8');
ok(!/^\s*falla\b|\|\|\s*falla\b/m.test(p07) && /sin_rapido\(\)[^\n]*exit 0/.test(p07) && /\( bajar_con_huella[^\n]*\) \|\| sin_rapido/.test(p07), 'Pack 07: si algo falla no detiene el kit (sigue Qwen3 4B y el estado dice por qué)');
ok(/LLAMA_ARG_SPEC_TYPE=draft-simple/.test(p07) && /grep -q '\^DRAFT '/.test(p07) && /rapido_medir\.py" medir/.test(p07), 'Pack 07: Ollama usa de verdad el modelo chico (draft-simple), alma-rapido lo trae y se mide antes de usarlo');
const pyr = cp.spawnSync('python3', ['-I', '-c', [
  'import importlib.util, json, sys',
  's = importlib.util.spec_from_file_location("r", sys.argv[1]); m = importlib.util.module_from_spec(s); s.loader.exec_module(m)',
  'print(json.dumps([m.decidir([40, 42, 41], [60, 58, 61], 1.15), m.decidir([40, 42, 41], [44, 43, 45], 1.15), m.decidir([40, 42, 41], [30, 31, 29], 1.15),',
  '  m.decidir([40, 42], [80, 80, 80], 1.15), m.decidir([40, 42, 41], [42, 42, 42], 0.5), m.decidir([0, 0, 0], [50, 50, 50], 1.15)]))'].join('\n'), path.join(KIT, 'puente', 'rapido_medir.py')], { encoding: 'utf8' });
const dr = pyr.status === 0 ? JSON.parse(pyr.stdout) : [];
ok(dr.length === 6 && dr[0].activo && dr[0].veces > 1.4 && !dr[1].activo && !dr[2].activo && !dr[3].activo && !dr[4].activo && !dr[5].activo, 'rapido_medir: queda en uso solo si gana; más lento, apenas igual, medido a medias, sin medida o con la mejora mínima bajada a mano, no' + (pyr.stderr ? ' (' + pyr.stderr.trim().split('\n').pop() + ')' : ''));

/* ── 3 y 4. Sin puertos; la máquina ── */
const p06 = fs.readFileSync(path.join(KIT, 'packs/06-puente.sh'), 'utf8'), p05 = fs.readFileSync(path.join(KIT, 'packs/05-ollama.sh'), 'utf8');
ok(/--listen 127\.0\.0\.1/.test(p06) && !/--listen 0\.0\.0\.0|--listen\s*$/m.test(p06), 'ComfyUI solo en 127.0.0.1');
ok(/OLLAMA_HOST=127\.0\.0\.1:11434/.test(p05) && !/OLLAMA_HOST=0\.0\.0\.0/.test(p05), 'Ollama solo en 127.0.0.1');
const wf = leer('.github/workflows/nube-ia-local.yml'), setup = leer('docs/infra/nube-ia-setup.sh');
ok(/no-address/.test(wf) && !/--address|access-config/.test(wf), 'La máquina sin IP pública (no-address)');
ok(/--provisioning-model SPOT/.test(wf) && /--instance-termination-action STOP/.test(wf) && /auto-delete=no/.test(wf), 'SPOT, se para al ser reclamada y el disco de datos nunca se borra solo');
ok(/max-horas=\$MAX_HORAS/.test(wf) && /^\s*MAX_HORAS: "[1-6]"$/m.test(wf), 'Tope de horas por sesión en los metadatos (máximo 6)');
const reglas = setup.match(/firewall-rules create[^\n]*(\n[^\n]*\\?)?/g) || [];
ok(reglas.length === 1 && /--allow tcp:22 --source-ranges 35\.235\.240\.0\/20/.test(setup) && !/0\.0\.0\.0\/0/.test(setup), 'La red solo deja entrar SSH por IAP (35.235.240.0/20); nada abierto a internet');
ok(/PRESUPUESTO_USD:-30/.test(setup) && /PREEMPTIBLE_NVIDIA_L4_GPUS/.test(setup) && /exit 2/.test(setup), 'La guía: presupuesto de US$30, revisa el cupo de L4 spot y se detiene sin él');
const vigia = fs.readFileSync(path.join(KIT, 'puente/nube-vigia.sh'), 'utf8');
ok(/NUBE_INACTIVA_MIN:-15/.test(vigia) && /systemctl poweroff/.test(vigia) && /OnUnitActiveSec=1min/.test(p06), 'La vigía apaga a los 15 min sin trabajo, cada minuto, sin depender del Hub');
const arr = fs.readFileSync(path.join(KIT, 'arranque.sh'), 'utf8');
ok(/kit-commit/.test(arr) && /\[0-9a-f\]\{40\}/.test(arr) && /systemctl poweroff/.test(arr), 'El arranque trae el kit en su commit exacto y se apaga si la instalación falla');

/* ── 5. El Hub con dobles ── */
const N = leer('apps-script/nubeia.js'), GEN = leer('apps-script/generador.js'), GASTO = leer('apps-script/gasto.js'), PY = fs.readFileSync(path.join(KIT, 'puente/nube-puente.py'), 'utf8');
const listaJs = (n) => JSON.parse(N.match(new RegExp('var ' + n + ' = (\\[[^\\]]*\\])'))[1].replace(/'/g, '"'));
const listaPy = (n) => JSON.parse(PY.match(new RegExp('^' + n + ' = (\\[[^\\]]*\\])', 'm'))[1]);
ok(JSON.stringify(listaJs('NUBE_CANALES_INTERNOS_')) === JSON.stringify(listaPy('CANALES_INTERNOS')) && JSON.stringify(listaJs('NUBE_MODELOS_TEXTO_')) === JSON.stringify(listaPy('MODELOS_TEXTO')), 'Los canales internos y los modelos de texto son los mismos en el Hub y en la máquina');
ok(listaJs('NUBE_CANALES_INTERNOS_').every((c) => !/huesped|equipo|whatsapp|correo|mensaje|chat|voz|tercer|resena|reseña|externo/.test(c)), 'Ningún canal interno es de afuera');
const P0 = {}, filas = [];
const ctx = { console, JSON, Object, Array, String, Number, Date, Math, RegExp, encodeURIComponent,
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (P0[k] == null ? null : P0[k]), setProperty: (k, v) => { P0[k] = String(v); }, deleteProperty: (k) => { delete P0[k]; } }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
  Utilities: { formatDate: (d, tz, f) => f === 'yyyy-MM' ? d.toISOString().slice(0, 7) : d.toISOString() },
  llave_: (k) => (k === 'NUBE_IA_LLAVE' ? 'x'.repeat(64) : ''), cerConfig_: () => null, cuatroSecreto_: (t) => (/contraseña/i.test(t) ? 'sin secretos' : ''),
  conCandado_: (fn) => fn(), sesLlaveIgual_: (a, b) => a === b, secretosTexto_: (t) => t,
  genAnotar_: (o) => filas.push(o), genSlug_: (s) => s, genGuardar_: () => ({ id: 'd1' }), uf_: () => { throw new Error('sin internet'); } };
vm.createContext(ctx);
vm.runInContext(N, ctx);
vm.runInContext(sacar(GASTO, 'gastoGenFuncion_') + sacar(GASTO, 'gastoGen_') + '\nvar GASTO_GEN_ = "Generación · ";' + GASTO.match(/var GASTO_GEN_TIPOS_ = [^\n]*/)[0], ctx);
const C = vm.runInContext;
P0.NUBE_IA_TOPE = '100';
ok(C('nubeConfig_().tope', ctx) === 30, 'El tope nunca pasa de US$30 aunque la propiedad diga 100');
P0.NUBE_IA_TOPE = '20';
ok(C('nubeConfig_().tope', ctx) === 20, 'La propiedad NUBE_IA_TOPE sí puede bajarlo');
delete P0.NUBE_IA_TOPE;
const cfg = '({ tarifa: 0.30, discos: 10, tope: 30 })';
const g1 = C('nubeGastoDe_({ mes: "2026-12", usd: 19.9 }, null, Date.parse("2026-12-20T00:00:00Z"), ' + cfg + ', "2026-12")', ctx);
ok(g1.total_usd === 29.9 && C('nubePuedePrender_(' + JSON.stringify(g1) + ', ' + cfg + ')', ctx) !== '', 'Con US$29.90 gastados (discos incluidos) se niega a prender');
const g2 = C('nubeGastoDe_({ mes: "2026-11", usd: 25 }, null, Date.parse("2026-12-02T00:00:00Z"), ' + cfg + ', "2026-12")', ctx);
ok(g2.total_usd === 10 && C('nubePuedePrender_(' + JSON.stringify(g2) + ', ' + cfg + ')', ctx) === '', 'El mes nuevo empieza con solo los discos y deja prender');
const g3 = C('nubeGastoDe_({ mes: "2026-12", usd: 10 }, { inicio: Date.parse("2026-12-20T00:00:00Z") }, Date.parse("2026-12-20T10:00:00Z"), ' + cfg + ', "2026-12")', ctx);
ok(Math.abs(g3.horas_usd - 13) < 0.01, 'La sesión que corre cuenta en el gasto del mes (10 h × 0,30)');
const m = (c, cr, hay, rap) => JSON.stringify(C('nubeModeloTexto_(' + JSON.stringify(c) + ', ' + cr + ', ' + hay + ', ' + !!rap + ')', ctx));
ok(['huesped', 'whatsapp', 'equipo', 'correo', '', 'Guion '.repeat(2)].every((c) => /error/.test(m(c, true, true))), 'El texto local se niega para huéspedes, WhatsApp, equipo, correo o sin canal');
ok(/alma-creativo/.test(m('guion', true, true)) && /qwen3/.test(m('guion', true, false)) && /qwen3/.test(m('prompt', false, true)), 'Para un canal interno elige alma-creativo solo si se pide y existe; si no, Qwen3 4B');
ok(/alma-rapido/.test(m('guion', false, true, true)) && /alma-creativo/.test(m('guion', true, true, true)) && /qwen3/.test(m('guion', false, false, false)) && /error/.test(m('huesped', false, false, true)), 'IA local más rápida: con alma-rapido medido, lo de siempre va por él; el creativo pedido manda; afuera sigue negado');
ok(/error/.test(JSON.stringify(C('nubeRevisar_({ tipo: "texto", texto: "hola", para: "x", canal: "huesped" }, true, true)', ctx))) && C('nubeRevisar_({ tipo: "texto", texto: "hola", para: "x", canal: "prompt" }, false, true)', ctx).modelo === 'alma-rapido', 'nubeRevisar_ pasa el rápido a nubeModeloTexto_');
ok(/error/.test(JSON.stringify(C('nubeRevisar_({ tipo: "texto", texto: "hola", para: "x", canal: "huesped" }, true)', ctx))), 'nubeRevisar_ pasa por nubeModeloTexto_ (no hay otro camino al texto local)');
ok(/error/.test(JSON.stringify(C('nubeRevisar_({ tipo: "imagen", texto: "la contraseña es 1234", para: "x" }, false)', ctx))), 'Un prompt con una contraseña no entra');
const rv = C('nubeRevisar_({ tipo: "video", texto: "mar", para: "x", segundos: 60, aspecto: "4:3" }, false)', ctx);
ok(rv.segundos === 5 && rv.aspecto === '9:16', 'Un video se queda en 5 s como mucho y con un aspecto que Wan sabe hacer');
const ahora = Date.parse('2026-12-20T10:00:00Z');
const cola = C('nubeOrdenar_([{ id: "a", estado: "pendiente", creada: ' + (ahora - 80 * 60000) + ' }, { id: "b", estado: "tomada", creada: ' + (ahora - 60 * 60000) + ', tomada_t: ' + (ahora - 55 * 60000) + ' }, { id: "c", estado: "pendiente", creada: ' + (ahora - 5 * 60000) + ' }], ' + ahora + ')', ctx);
ok(cola.find((t) => t.id === 'a').estado === 'vencida' && cola.find((t) => t.id === 'b').estado === 'fallo' && cola.find((t) => t.id === 'c').estado === 'pendiente', 'Vencimientos: sin tomar en 75 min se vence; tomada sin noticias en 50 min es fallo y no se repite');
P0.NUBE_IA_MES = JSON.stringify({ mes: new Date().toISOString().slice(0, 7), usd: 25 });
ok(C('nubeTomar_()', ctx).apagar === true, 'Con el tope alcanzado, la máquina que pregunta por trabajo recibe «apágate»');
delete P0.NUBE_IA_MES;
C('nubePuenteApi_({ llave: "' + 'x'.repeat(64) + '", op: "hola", maquina: "ia-local", modelo_rapido: { ollama: "otro-modelo", veces: 1.6, motivo: "m".repeat(500) } })', ctx);
const mq = JSON.parse(P0.NUBE_IA_MAQUINA || '{}').modelo_rapido || {};
ok(mq.ollama === '' && mq.veces === 1.6 && mq.motivo.length === 200, 'hola: la máquina solo puede decir «alma-rapido» (otro nombre no cuenta) y el motivo se recorta');
ok(C('nubePuenteApi_({ llave: "mala", op: "tomar" })', ctx).error === 'llave incorrecta', 'Sin la llave correcta la máquina no toma nada');
ok(C('gastoGen_(gastoGenFuncion_("maquina", "local"))', ctx).tipo === 'maquina' && C('gastoGen_(gastoGenFuncion_("video", "local"))', ctx).ruta === 'local' && C('gastoGenFuncion_("x", "google")', ctx) === 'Generación · imagen · google', 'Gasto: «Generación · maquina|video|texto · local» se lee de vuelta y lo raro sigue siendo imagen');
const gu = C('nubeGuia_("mi-proyecto-1", "cerebro@mi-proyecto-1.iam.gserviceaccount.com", false, 0)', ctx), gu2 = C('nubeGuia_("x; rm", "a$(b)@c", true, 403)', ctx);
ok(gu.hace_falta && /PROJECT_ID=mi-proyecto-1 CUENTA_HUB=cerebro@mi-proyecto-1\.iam\.gserviceaccount\.com bash ~\/hub-spacioam\/docs\/infra\/nube-ia-setup\.sh$/.test(gu.linea_datos) && gu2.hace_falta && gu2.linea_datos === gu2.linea && !C('nubeGuia_("", "", true, 404)', ctx).hace_falta, 'La guía: hace falta sin llave o con permiso negado; la línea con datos solo lleva un proyecto y una cuenta bien formados');
const readme = fs.readFileSync(path.join(KIT, 'README.md'), 'utf8');
ok(readme.includes(gu.linea) && readme.includes(gu.abrir) && /nube-ia-setup\.sh/.test(gu.linea) && !/curl[^\n]*\|\s*(ba)?sh/.test(gu.linea), 'La línea de Cloud Shell es la misma en el Hub y en el README, y clona el repo (sin «curl | sh»)');
ok(/GOOGLE_CLOUD_PROJECT/.test(setup) && /iam service-accounts list/.test(setup) && /¿Sigo con estos datos\?/.test(setup) && !/CAMBIA-ESTO/.test(setup), 'La guía encuentra sola el proyecto y la cuenta del Hub y pregunta antes de crear nada');
ok(/local: 'google'/.test(GASTO), 'La ruta local va a Google en Gasto de Alma');
ok(/genRutaLocal_\('imagen', o\.ruta\)/.test(GEN) && /genRutaLocal_\('video', o\.ruta\)/.test(GEN) && /\^nia\[a-z0-9\]\+\$/.test(GEN), 'generador.js: la puerta local en generarImagen_, generarVideo_ y generarVideoEstado_');

/* ── 6. Una sola puerta ── */
const otros = [];
(function andar(dir) {
  for (const n of fs.readdirSync(path.join(RAIZ, dir), { withFileTypes: true })) {
    const rel = dir ? dir + '/' + n.name : n.name;
    if (/^(\.git|node_modules|\.github|specs|docs|\.claude|kits|instalar)(\/|$)/.test(rel)) continue;
    if (n.isDirectory()) { andar(rel); continue; }
    if (!/\.(js|gs|html|swift|py)$/.test(n.name) || rel === 'apps-script/nubeia.js') continue;
    const t = fs.readFileSync(path.join(RAIZ, rel), 'utf8');
    if (/compute\.googleapis\.com/.test(t)) otros.push(rel + ' · llama a Compute Engine');
    if (/alma-creativo|abliterat|uncensored/i.test(t)) otros.push(rel + ' · nombra el modelo local de pocas negativas');
    if (rel !== 'apps-script/generador.js' && /\bnubePedir_\(/.test(t)) otros.push(rel + ' · pide trabajos a la IA local');
  }
})('');
ok(!otros.length, 'Una sola puerta: Compute Engine y el modelo local solo en nubeia.js; pedir solo por nubeia.js o generador.js' + (otros.length ? ':\n  ' + otros.join('\n  ') + '\n  En su lugar: generarImagen_/generarVideo_ con ruta «local» o el robot nube_ia_pedir.' : ''));

process.exit(fallo);
