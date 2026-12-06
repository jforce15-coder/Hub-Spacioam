/* Actualización automática (Kindle) — Juan, 29-nov-2026: «actualizar los archivos del Kindle sin necesidad de que yo
   haga la conexión y mande el archivo». Revisa, sin Kindle ni internet y con una llave de PRUEBA que se crea aquí:
   0. el paquete está al día con su versión (kindle/ota/empacar.js --revisar), la lista de rutas del Kindle (Lua) y la del
      empaquetador (JS) dicen lo mismo, no hay ninguna llave privada en el repo, tablero.sh pide el aviso y el paquete sin
      la llave ni encabezados nuestros y solo corre el tablero_ota.lua instalado o el del respaldo (nunca lo que bajó);
   1. con el LuaJIT/Lua de verdad, como lo llama tablero.sh: firma válida se instala; firma de otra llave, aviso
      cambiado después de firmar, versión igual o vieja, rutas con ../, absolutas o fuera de la lista (pantalla.conf),
      sha256 del paquete o de un archivo cambiado, un .sh con error y un paquete sin el complemento no tocan nada; el
      respaldo y la vuelta atrás dejan todo como antes y esa versión no se vuelve a instalar;
   2. tablero.sh de punta a punta (curl de mentira): «actualizar» baja, instala y pide reiniciar; «al día» si no hay nada;
      si el tablero.sh nuevo no arranca vuelve solo a la versión anterior;
   3. dentro de KOReader (dobles, .github/kindle-ota/simular.lua): confirma la versión y avisa una vez, reinicia solo sin
      un libro abierto y el botón «Buscar actualización».
   node .github/kindle-ota.js */
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..');
const E = require(path.join(RAIZ, 'kindle', 'ota', 'empacar.js'));
const PLUG = path.join(RAIZ, 'kindle', 'koreader', 'tablero.koplugin'), EXT = path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const aviso = m => console.log('::warning::' + m);
const leer = f => fs.readFileSync(f, 'utf8');
const hay = bin => { try { cp.execFileSync('sh', ['-c', 'command -v ' + bin], { stdio: 'pipe' }); return true; } catch (e) { return false; } };
const lua = process.env.OTA_LUA || ['luajit', 'lua5.1', 'lua'].find(hay);   // OTA_LUA=lua5.1 para probar sin «bit»

/* 0 · Estático */
{ let sal = ''; try { sal = cp.execFileSync(process.execPath, [path.join(RAIZ, 'kindle', 'ota', 'empacar.js'), '--revisar'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { sal = 'FALLA ' + String(e.stderr || e.message).trim(); }
  ok(/^OK/.test(sal), '0 · el paquete está al día con su versión y la llave pública es RSA-3072' + (/^OK/.test(sal) ? '' : ': ' + sal)); }
const otaSrc = leer(path.join(PLUG, 'tablero_ota.lua'));
{ const rutasLua = [...(/Ota\.RUTAS = \{([\s\S]*?)\n\}/.exec(otaSrc) || [, ''])[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
  ok(rutasLua.length === E.RUTAS.length, '0 · el Kindle y el empaquetador tienen la misma cantidad de rutas permitidas (' + rutasLua.length + ')'); }
const tsh = leer(path.join(EXT, 'bin', 'tablero.sh')), tc = tsh.replace(/^\s*#.*$/gm, '');
{ const otaCurl = tc.split('\n').filter(l => /(curl|traer) /.test(l) && /OTA_BASE/.test(l));   // traer = curl con --cacert (decisión 008)
  ok(otaCurl.length === 1 && otaCurl.every(l => !/-H|LLAVE|kdl_|\$@/.test(l)) && /OTA_BASE="https:\/\/hub\.spacioam\.com\/kindle\/ota\/"/.test(tsh), '0 · tablero.sh baja el aviso y el paquete de hub.spacioam.com/kindle/ota sin la llave ni encabezados nuestros');
  const llamadas = [...tc.matchAll(/ota_lua "([^"]+)"/g)].map(m => m[1]);
  ok(llamadas.length >= 3 && llamadas.every(d => d === '$PLUG' || d === '$OTA/respaldo/tablero.koplugin'), '0 · tablero.sh solo corre el tablero_ota.lua instalado (revisar, instalar) o el del respaldo (volver), nunca lo que bajó');
  ok(/while :; do\n\t\tC=0; enchufado && C=1\n(\t\tusb_turno "\$C" \|\| \{ sleep 5; continue; \}\n)?\t\tota_turno "\$C"/.test(tc) && /ota_turno\(\) \{[\s\S]*?ota_cuidar[\s\S]*?OTA_PRENDIDO[\s\S]*?"\$1" = "1" \] && \[ "\$OTA_CARGA" = "0" \][\s\S]*?OTA_CADA/.test(tc),
    '0 · el vigilante busca al prender, al conectar el cargador y cada hora, y cuida la versión pendiente en cada vuelta');
  ok(/ota_volver "KOReader no confirmó/.test(tc) && /ota_volver "KOReader no se queda abierto/.test(tc) && /ota_volver "el tablero\.sh de la versión/.test(tc), '0 · vuelve atrás sola si KOReader no confirma, no se queda abierto o el tablero.sh nuevo no arranca');
  ok(/\[ "\$ACT" = "1" \] && dejar_dormir[^\n]*\n[^\n]*\n\t\texec "\$DIR\/bin\/tablero\.sh" vigilar/.test(tc), '0 · antes de volver a arrancar con el tablero.sh nuevo, deja dormir al Kindle (el nuevo decide si carga)'); }
{ const m = leer(path.join(PLUG, 'main.lua'));
  ok(/local Ota = require\("tablero_ota"\)/.test(m) && /\n    Ota\.alIniciar\(\)\n    if not self\.ui or self\.ui\.document then return end/.test(m) && /Ota\.itemMenu\(\),/.test(m), '0 · el complemento confirma la versión al arrancar (también en el lector) y tiene «Buscar actualización»'); }
{ let privadas = ''; try { privadas = cp.execFileSync('git', ['grep', '-lE', 'BEGIN ([A-Z]+ )?PRIVATE KEY-----'], { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { privadas = ''; }
  ok(!privadas, '0 · ninguna llave privada en el repo (la de firma vive fuera: ../.mud/kindle-firma.key)' + (privadas ? ': ' + privadas.split('\n')[0] : '')); }
{ const ins = leer(path.join(RAIZ, 'kindle', 'koreader', 'instalar-koreader-spacio.sh')), v = E.leerVersion().version;
  ok(ins.includes(leer(path.join(PLUG, 'tablero_ota.lua')).replace(/\n$/, '')) && new RegExp('printf "version=' + v + '\\\\npiso=%s\\\\n"').test(ins), '0 · el libro instalador lleva la actualización automática y deja escrita la versión ' + v); }

if (!lua) {
  if (process.env.CI) ok(false, 'falta luajit o lua5.1 en la máquina (el paso del workflow lo instala)');
  else aviso('Sin luajit ni lua en esta máquina: no se probó la actualización automática (apt-get install -y luajit).');
  process.exit(fallo);
}

/* 1 · Un Kindle de mentira y una llave de PRUEBA */
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'kindle-ota-'));
const prueba = crypto.generateKeyPairSync('rsa', { modulusLength: 3072, publicExponent: 65537 });
const otra = crypto.generateKeyPairSync('rsa', { modulusLength: 3072, publicExponent: 65537 });
const N_PRUEBA = E.moduloHex(prueba.publicKey);
const otaPrueba = otaSrc.replace(/(Ota\.PUBLICA = \{\s*n = ")[^"]*(",)/, (m, a, b) => a + N_PRUEBA + b);
const LLAVE = 'kdl_' + 'ab'.repeat(32);   // la de mentira se arma aquí (nunca escrita entera)
const PLUG_REL = E.PLUG_REL, EXT_REL = E.EXT_REL;
const V_LUA = PLUG_REL + 'tablero_version.lua', O_LUA = PLUG_REL + 'tablero_ota.lua', T_SH = EXT_REL + 'bin/tablero.sh';

/** Los archivos de una versión: los del repo, con la llave de prueba y su número de versión. */
function version(v, cambiar) {
  let l = E.archivos().map(a => ({ ruta: a.ruta, datos: a.datos }));
  l = l.map(a => a.ruta === V_LUA ? { ruta: a.ruta, datos: Buffer.from(E.textoVersion(v, 'a'.repeat(64))) } : a.ruta === O_LUA ? { ruta: a.ruta, datos: Buffer.from(otaPrueba) } : a);
  return cambiar ? cambiar(l) : l;
}
function firmado(v, l, o = {}) {
  const c = E.cuerpo(v, l);
  const texto = o.cuerpo ? o.cuerpo(c.texto) : c.texto;
  let txt = E.sobre(texto, o.llave || prueba.privateKey);
  if (o.despues) txt = o.despues(txt);
  return { txt, paq: o.paq ? o.paq(c.paquete) : c.paquete };
}
function kindle(nombre) {
  const r = path.join(TMP, nombre);
  for (const a of version(1)) { const f = path.join(r, a.ruta); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, a.datos); }
  fs.mkdirSync(path.join(r, EXT_REL, 'config'), { recursive: true });
  fs.writeFileSync(path.join(r, EXT_REL, 'config', 'pantalla.conf'), 'PUENTE=https://kindle-pantalla.prueba.workers.dev/\nLLAVE=' + LLAVE + '\n');
  fs.writeFileSync(path.join(r, EXT_REL, 'config', 'ota.estado'), 'version=1\npiso=1\n');
  fs.symlinkSync(cp.execFileSync('sh', ['-c', 'command -v ' + lua], { encoding: 'utf8' }).trim(), path.join(r, 'koreader', 'luajit'));
  return r;
}
const instantanea = r => { const o = {}; const ir = d => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), s = fs.lstatSync(p); if (s.isDirectory()) { if (f !== 'cache') ir(p); } else if (!s.isSymbolicLink()) o[path.relative(r, p)] = fs.readFileSync(p).toString('base64'); } }; ir(r); return o; };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Como lo llama tablero.sh (ota_lua): cd koreader && env OTA_… ./luajit -e "…". */
function cli(r, dir, orden, extra = {}) {
  const env = Object.assign({}, process.env, { OTA_RAIZ: r, OTA_ORDEN: orden }, extra);
  try { return cp.execFileSync('./luajit', ['-e', "package.path='" + dir + "/?.lua;'..package.path; os.exit(require('tablero_ota').cli())"], { cwd: path.join(r, 'koreader'), env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000 }).trim(); }
  catch (e) { return String(e.stdout || '').trim() || 'falló: ' + String(e.stderr || e.message).trim().slice(0, 200); }
}
function poner(r, nombre, contenido) { const f = path.join(TMP, path.basename(r) + '-bajado-' + nombre); fs.writeFileSync(f, contenido); return f; }
function intentar(r, p, orden = 'instalar') {
  const dir = path.join(r, PLUG_REL.replace(/\/$/, ''));
  return cli(r, dir, orden, { OTA_MANIFIESTO: poner(r, 'tablero.txt', p.txt), OTA_PAQUETE: poner(r, 'paquete', p.paq) });
}
const estado = r => Object.fromEntries((fs.existsSync(path.join(r, EXT_REL, 'config', 'ota.estado')) ? leer(path.join(r, EXT_REL, 'config', 'ota.estado')) : '').split('\n').filter(Boolean).map(l => l.split('=')));

{ const r = kindle('k1'), antes = instantanea(r);
  const p2 = firmado(2, version(2));
  ok(intentar(r, p2, 'revisar') === 'nueva 2 tablero-2.paq ' + p2.paq.length, '1 · revisar: una versión nueva bien firmada se ve como «nueva 2»');
  const malas = [
    ['firma de otra llave', firmado(2, version(2), { llave: otra.privateKey }), 'la firma no es nuestra'],
    ['aviso cambiado después de firmar', firmado(2, version(2), { despues: t => t.replace('\nversion 2\n', '\nversion 9\n') }), 'la firma no es nuestra'],
    ['sin firma', { txt: E.cuerpo(2, version(2)).texto, paq: p2.paq }, 'aviso sin firma'],
    ['versión vieja (la misma que tiene)', firmado(1, version(1)), 'versión vieja o la misma'],
    ['ruta con ../', firmado(2, version(2, l => l.concat([{ ruta: PLUG_REL + '../../../etc/x.lua', datos: Buffer.from('x') }]))), 'ruta no permitida'],
    ['ruta absoluta', firmado(2, version(2, l => l.concat([{ ruta: '/etc/passwd', datos: Buffer.from('x') }]))), 'ruta no permitida'],
    ['pantalla.conf (la llave)', firmado(2, version(2, l => l.concat([{ ruta: EXT_REL + 'config/pantalla.conf', datos: Buffer.from('LLAVE=') }]))), 'ruta no permitida'],
    ['una carpeta dentro del complemento', firmado(2, version(2, l => l.concat([{ ruta: PLUG_REL + 'otra/x.lua', datos: Buffer.from('x') }]))), 'ruta no permitida'],
    ['sha256 del paquete cambiado', firmado(2, version(2), { paq: b => { const c = Buffer.from(b); c[100] ^= 1; return c; } }), 'el paquete cambió'],
    ['sha256 de un archivo cambiado (paquete coherente)', firmado(2, version(2), { cuerpo: t => t.replace(/(archivo [^\n]*main\.lua \d+ )([0-9a-f])/, (m, a, b) => a + (b === '0' ? '1' : '0')) }), 'un archivo cambió'],
    ['un .sh con error', firmado(2, version(2, l => l.map(a => a.ruta === T_SH ? { ruta: a.ruta, datos: Buffer.from('#!/bin/sh\nif then fi\n') } : a))), 'un .sh nuevo tiene un error'],
    ['sin el complemento que actualiza', firmado(2, version(2, l => l.filter(a => a.ruta !== O_LUA))), 'le falta tablero_ota.lua'],
    ['la versión de adentro no cuadra', firmado(2, version(3)), 'no cuadra'],
  ];
  for (const [nombre, p, esperado] of malas) {
    const s = intentar(r, p);
    ok(s.startsWith('error ') && s.includes(esperado) && igual(instantanea(r), antes), '1 · ' + nombre + ': no se instala y no cambia nada (' + s.slice(0, 70) + ')');
  }
  const s = intentar(r, p2);
  const ahora = instantanea(r), esperado = Object.fromEntries(version(2).map(a => [a.ruta, a.datos.toString('base64')]));
  ok(s === 'instalada 2' && Object.keys(esperado).every(k => ahora[k] === esperado[k]), '1 · firma válida: instala la versión 2 tal cual (' + s + ')');
  const plugEnDisco = fs.readdirSync(path.join(r, PLUG_REL)).sort(), plugEsperado = version(2).filter(a => a.ruta.startsWith(PLUG_REL)).map(a => a.ruta.slice(PLUG_REL.length)).sort();
  ok(igual(plugEnDisco, plugEsperado), '1 · el complemento queda exactamente con los archivos del paquete');
  ok(ahora[EXT_REL + 'config/pantalla.conf'] === antes[EXT_REL + 'config/pantalla.conf'], '1 · pantalla.conf (la llave) no se toca');
  const e = estado(r);
  ok(e.version === '2' && e.piso === '2' && e.pendiente === '2' && e.previa === '1' && e.avisar === '2', '1 · queda «pendiente» hasta que el complemento confirme que arrancó');
  const resp = path.join(r, EXT_REL, 'cache', 'ota', 'respaldo');
  ok(fs.existsSync(path.join(resp, 'tablero.koplugin', 'main.lua')) && fs.readFileSync(path.join(resp, 'tablero.koplugin', 'tablero_version.lua'), 'utf8').includes('version = 1') && fs.existsSync(path.join(resp, 'ext')), '1 · guarda el respaldo de la versión anterior (el complemento entero y los archivos de KUAL)');
  ok(intentar(r, p2) === 'error es una versión vieja o la misma (ya tengo la 2)' && intentar(r, firmado(1, version(1)), 'revisar') === 'igual 2', '1 · la misma versión o una vieja no se vuelve a instalar (anti-rollback)');
  /* La vuelta atrás, con el código del respaldo */
  const v = cli(r, resp + '/tablero.koplugin', 'volver', { OTA_MOTIVO: 'prueba' });
  const vuelto = instantanea(r);
  ok(v === 'vuelta 1' && Object.keys(antes).filter(k => !k.endsWith('ota.estado')).every(k => vuelto[k] === antes[k]), '1 · vuelta atrás: todo queda como en la versión 1 (' + v + ')');
  const e2 = estado(r);
  ok(e2.version === '1' && e2.mala === '2' && e2.piso === '2' && !e2.pendiente && !fs.existsSync(resp), '1 · la versión 2 queda marcada como mala y el respaldo se usó');
  ok(intentar(r, p2, 'revisar') === 'igual 2' && intentar(r, firmado(3, version(3)), 'revisar').startsWith('nueva 3'), '1 · la versión mala no se reintenta; la siguiente (3) sí');
}

/* 2 · tablero.sh de punta a punta (curl y lipc de mentira) */
{ const r = kindle('k2'), srv = path.join(TMP, 'servidor'), bin = path.join(TMP, 'bin');
  fs.mkdirSync(srv); fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, 'curl'), [
    '#!/bin/sh', 'out=""; url=""; echo "$*" >> "$OTA_SERVIDOR/pedidos"',
    'while [ $# -gt 0 ]; do case "$1" in -o) out=$2; shift ;; -w|-m|--connect-timeout|--max-filesize|-H|-D|--cacert) shift ;; -*) ;; *) url=$1 ;; esac; shift; done',
    'f=${url##*/}; f=${f%%\\?*}', 'if [ -n "$out" ] && [ -f "$OTA_SERVIDOR/$f" ]; then cp "$OTA_SERVIDOR/$f" "$out"; printf 200; else printf 404; fi', ''].join('\n'), { mode: 0o755 });
  fs.writeFileSync(path.join(bin, 'lipc-get-prop'), '#!/bin/sh\ncase "$*" in *cmState*) echo CONNECTED ;; esac\n', { mode: 0o755 });
  const sh = (args) => { try { return cp.execFileSync('sh', [path.join(r, EXT_REL, 'bin', 'tablero.sh')].concat(args), { env: Object.assign({}, process.env, { PATH: bin + ':' + process.env.PATH, OTA_SERVIDOR: srv, SILENCIO: '1', TABLERO_FUENTES: path.join(TMP, 'sin-fuentes') }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000 }); } catch (e) { return String(e.stdout || ''); } };
  const res = () => { const f = path.join(r, EXT_REL, 'cache', 'ota', 'resultado'); return fs.existsSync(f) ? leer(f).trim() : '(nada)'; };
  const publicar = (v, l) => { const p = firmado(v, l); fs.writeFileSync(path.join(srv, 'tablero.txt'), p.txt); fs.writeFileSync(path.join(srv, 'tablero-' + v + '.paq'), p.paq); };
  sh(['actualizar']);
  ok(res().startsWith('error no se pudo bajar el aviso'), '2 · sin aviso en el Hub: lo dice y no cambia nada (' + res() + ')');
  publicar(2, version(2));
  sh(['actualizar']);
  const dir = path.join(r, EXT_REL, 'cache', 'ota');
  ok(res() === 'instalada 2' && Ota_v(r) === 2 && leer(path.join(dir, 'reiniciar')).trim() === '2' && fs.existsSync(path.join(dir, 'releer')) && !fs.existsSync(path.join(dir, 'paquete')) && !fs.existsSync(path.join(dir, 'candado')),
    '2 · «actualizar»: baja, instala la 2, pide reiniciar KOReader y que el vigilante vuelva a arrancar (' + res() + ')');
  const pedidos = leer(path.join(srv, 'pedidos'));
  ok(/https:\/\/hub\.spacioam\.com\/kindle\/ota\/tablero\.txt\?t=\d+/.test(pedidos) && /https:\/\/hub\.spacioam\.com\/kindle\/ota\/tablero-2\.paq/.test(pedidos) && !/kdl_|X-Kindle/.test(pedidos), '2 · pide a hub.spacioam.com/kindle/ota sin la llave');
  sh(['actualizar']);
  ok(res() === 'igual 2', '2 · otra vez: «al día» (igual 2)');
  /* La versión 3 trae un tablero.sh que no arranca: vuelve sola a la 2 */
  publicar(3, version(3, l => l.map(a => a.ruta === T_SH ? { ruta: a.ruta, datos: Buffer.from(a.datos.toString().replace('ota_salud) echo "salud ok" ;;', 'ota_salud) echo "rota" ;;')) } : a)));
  const tshAntes = leer(path.join(r, T_SH));
  sh(['actualizar']);
  ok(res() === 'error la versión 3 no arrancó: volví a la anterior' && Ota_v(r) === 2 && leer(path.join(r, T_SH)) === tshAntes && estado(r).mala === '3' && estado(r).version === '2' && !estado(r).pendiente, '2 · si el tablero.sh nuevo no arranca, vuelve solo a la versión anterior (' + res() + ')');
  sh(['actualizar']);
  ok(res() === 'igual 3', '2 · y la versión mala no se vuelve a bajar');
  ok(sh(['ota_salud']).trim() === 'salud ok', '2 · tablero.sh ota_salud responde');
}
/* 2b · Juan, 5-dic-2026: «se conecta al internet, pero al actualizar dice que no tiene internet» (y en el otro Kindle «código
   000»). curl falla (exit 6, código 000) y el sistema no dice CONNECTED, pero KOReader sí tiene red: usa lo que bajó
   KOReader (ota/ko) y «sin wifi» solo cuando no se ve la red por ningún lado. */
{ const r = kindle('k2b'), srv = path.join(TMP, 'servidor-b'), bin = path.join(TMP, 'bin-b'), rutas = path.join(TMP, 'rutas');
  fs.mkdirSync(srv); fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, 'curl'), '#!/bin/sh\necho "$*" >> "$OTA_SERVIDOR/pedidos"\nprintf 000\nexit 6\n', { mode: 0o755 });
  fs.writeFileSync(path.join(bin, 'lipc-get-prop'), '#!/bin/sh\ncase "$*" in *cmState*) echo NA ;; esac\n', { mode: 0o755 });
  fs.appendFileSync(path.join(r, EXT_REL, 'config', 'pantalla.conf'), 'ESPERA_WIFI=1\n');
  const sh = (args, extra) => { try { return cp.execFileSync('sh', [path.join(r, EXT_REL, 'bin', 'tablero.sh')].concat(args), { env: Object.assign({}, process.env, { PATH: bin + ':' + process.env.PATH, OTA_SERVIDOR: srv, SILENCIO: '1', TABLERO_FUENTES: path.join(TMP, 'sin-fuentes'), TABLERO_RUTAS: rutas }, extra || {}), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000 }); } catch (e) { return String(e.stdout || ''); } };
  const dir = path.join(r, EXT_REL, 'cache', 'ota'), res = () => { const f = path.join(dir, 'resultado'); return fs.existsSync(f) ? leer(f).trim() : '(nada)'; };
  const red = () => (fs.existsSync(path.join(dir, 'red.txt')) ? leer(path.join(dir, 'red.txt')).trim() : '');
  fs.writeFileSync(rutas, 'Iface\tDestination\tGateway\n');
  sh(['actualizar']);
  ok(res() === 'error sin wifi' && /^cm=na ko=no ruta=no por=curl curl=6$/.test(red()), '2b · sin wifi de verdad (ni el sistema, ni KOReader, ni una ruta, y curl no encuentra el servidor): «error sin wifi» (' + res() + ' · ' + red() + ')');
  fs.writeFileSync(rutas, 'Iface\tDestination\tGateway\nwlan0\t00000000\t0101A8C0\n');
  sh(['actualizar']);
  ok(res().startsWith('error no se pudo bajar el aviso de versión (no se encuentra el servidor') && !res().includes('000') && /ruta=si/.test(red()), '2b · con una ruta de salida ya no dice «sin wifi»: dice que no encontró el servidor, sin «código 000» (' + res() + ')');
  sh(['actualizar'], { OTA_KO_RED: '1' });
  ok(/ko=si/.test(red()), '2b · OTA_KO_RED=1 (KOReader ve el wifi) queda en el diagnóstico');
  /* KOReader ya bajó el aviso y el paquete (Ota.prebajar): instala con eso aunque curl no ande, y la firma se revisa igual */
  const p2 = firmado(2, version(2)), ko = path.join(dir, 'ko'); fs.mkdirSync(ko, { recursive: true });
  fs.writeFileSync(path.join(ko, 'tablero.txt'), p2.txt); fs.writeFileSync(path.join(ko, 'tablero-2.paq'), p2.paq);
  sh(['actualizar'], { OTA_KO_RED: '1' });
  ok(res() === 'instalada 2' && Ota_v(r) === 2 && /por=ko/.test(red()), '2b · con lo que bajó KOReader (ota/ko) instala la versión 2 aunque curl no ande (' + res() + ')');
  const p3 = firmado(3, version(3), { llave: otra.privateKey });
  fs.writeFileSync(path.join(ko, 'tablero.txt'), p3.txt); fs.writeFileSync(path.join(ko, 'tablero-3.paq'), p3.paq);
  sh(['actualizar'], { OTA_KO_RED: '1' });
  ok(res().includes('la firma no es nuestra') && Ota_v(r) === 2, '2b · lo bajado por KOReader pasa por la misma firma: uno firmado con otra llave no se instala (' + res() + ')');
  fs.writeFileSync(path.join(ko, 'tablero.txt'), firmado(3, version(3)).txt); fs.utimesSync(path.join(ko, 'tablero.txt'), new Date(Date.now() - 3600e3), new Date(Date.now() - 3600e3));
  sh(['actualizar'], { OTA_KO_RED: '1' });
  ok(Ota_v(r) === 2 && /por=curl/.test(red()), '2b · un aviso de KOReader de hace más de 15 min no se usa (vuelve a curl)');
  ok(/^cm=\S+ ko=\S+ ruta=\S+ wifi=(si|no)$/.test(sh(['red']).trim()), '2b · tablero.sh red dice cómo ve la red (' + sh(['red']).trim() + ')');
}
function Ota_v(r) { const t = path.join(r, V_LUA); return fs.existsSync(t) ? Number((/version = (\d+)/.exec(leer(t)) || [0, 0])[1]) : 0; }

/* 3 · Dentro de KOReader */
{ const r = kindle('k3');
  for (const a of version(2)) fs.writeFileSync(path.join(r, a.ruta), a.datos);
  fs.mkdirSync(path.join(r, EXT_REL, 'cache', 'ota'), { recursive: true });
  let salida = '', codigo = 0;
  try { salida = cp.execFileSync(lua, [path.join(__dirname, 'kindle-ota', 'simular.lua'), path.join(r, PLUG_REL), r], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000 }); }
  catch (e) { codigo = e.status || 1; salida = String(e.stdout || '') + String(e.stderr || ''); }
  const lineas = salida.split('\n').filter(Boolean), errores = lineas.filter(l => !l.startsWith('✓'));
  ok(!codigo && !errores.length && lineas.length >= 14, '3 · en KOReader: confirma y avisa una vez, reinicia sin libro abierto y «Buscar actualización» (' + lineas.length + ' revisiones)' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
}

fs.rmSync(TMP, { recursive: true, force: true });
process.exit(fallo);
