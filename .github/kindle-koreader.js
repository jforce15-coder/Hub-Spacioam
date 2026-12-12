/* El Tablero en KOReader (kindle/koreader/tablero.koplugin, el libro instalar-koreader-spacio.sh y lo que el Worker
   «kindle-pantalla» le devuelve; Juan, 29-nov-2026, Ronda 3). Revisa, sin Kindle ni internet:
   1. la sintaxis Lua de cada archivo (con luac, lua o luajit si la máquina los tiene) y que no cree variables globales
      por error (luac -l); si hay lua, corre la simulación con dobles de KOReader (.github/kindle-koreader/simular.lua):
      abrir el tablero acostado, la llave solo en el encabezado, los toques del menú, Libros, abrir un libro y volver, el
      Arte mientras carga, sin red, un Hub viejo y sin llave;
   2. sin llaves: el complemento no tiene ninguna escrita, la lee de pantalla.conf y la manda SOLO en X-Kindle-Llave
      (nunca en una URL); la obra del Arte se baja sin la llave;
   3. las zonas del menú no están escritas en el complemento: llegan del Hub (X-Tablero-Zonas) y sus nombres son los
      del menú del tablero (KT_MENU_ de apps-script/kindletablero.js);
   4. el Worker, corriendo de verdad con un Hub de mentira: X-Kindle-Horizontal: 1 → girar=0 en el cuerpo del POST, y de
      vuelta X-Horizontal y X-Tablero-Zonas (solo si tienen la forma esperada); POST /libros/clasificar (Libros v2) solo
      con la llave y hasta 60 KB, y de vuelta solo listas, filas y colección;
   5. el libro instalar-koreader-spacio.sh está al día (lo arma armar-instalador-koreader.js), es shell POSIX, se llama
      «Instalar Tablero en KOReader», no lleva llaves, instala exactamente el complemento (se corre en una carpeta de
      mentira) y deja KOReader como pantalla por defecto (Ronda 5) sin tocar pantalla.conf;
   6. tablero.sh (KUAL): abre KOReader solo al prender y al conectar el cargador (con koreader.auto), nunca pinta mientras
      KOReader corre, y el complemento manda a Casa y Música solo {accion, i, t} o {accion, control}.
   node .github/kindle-koreader.js */
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os'), vm = require('vm');
const RAIZ = path.join(__dirname, '..'), KO = path.join(RAIZ, 'kindle', 'koreader'), PLUG = path.join(KO, 'tablero.koplugin');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const aviso = m => console.log('::warning::' + m);
const leer = f => fs.readFileSync(f, 'utf8');
const sinComentariosLua = s => s.replace(/--\[\[[\s\S]*?\]\]/g, ' ').replace(/--[^\n]*/g, '');
const hay = bin => { try { cp.execFileSync('sh', ['-c', 'command -v ' + bin], { stdio: 'pipe' }); return true; } catch (e) { return false; } };

const luas = fs.readdirSync(PLUG).filter(f => f.endsWith('.lua')).sort();
const fuente = Object.fromEntries(luas.map(f => [f, leer(path.join(PLUG, f))]));

(async () => {
  /* 1 · Sintaxis y simulación */
  ok(['_meta.lua', 'main.lua'].every(f => luas.includes(f)), '1 · el complemento tiene _meta.lua y main.lua (lo que KOReader busca en plugins/<nombre>.koplugin)');
  const luac = ['luac5.1', 'luac', 'luac5.4', 'luac5.3'].find(hay), lua = ['lua5.1', 'luajit', 'lua', 'lua5.4', 'lua5.3'].find(hay);
  if (luac) {
    const malos = [];
    for (const f of luas) { try { cp.execFileSync(luac, ['-p', path.join(PLUG, f)], { stdio: 'pipe' }); } catch (e) { malos.push(f + ': ' + String(e.stderr || e.message).trim()); } }
    ok(!malos.length, '1 · sintaxis Lua (' + luac + ' -p)' + (malos.length ? ': ' + malos[0] : ''));
    const PERMITIDAS = new Set(['G_reader_settings', 'require', 'pairs', 'ipairs', 'math', 'string', 'table', 'os', 'io', 'tostring', 'tonumber', 'type', 'pcall', 'xpcall', 'error', 'select', 'next', 'unpack', 'setmetatable', 'getmetatable', 'assert', 'rawget', 'rawset']);
    const globales = [];
    for (const f of luas) {
      let l = ''; try { l = cp.execFileSync(luac, ['-l', '-p', path.join(PLUG, f)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { continue; }
      for (const m of l.matchAll(/\b(GETGLOBAL|SETGLOBAL|GETTABUP|SETTABUP)\b[^\n]*?;\s*(?:_ENV\s+)?"?([A-Za-z_]\w*)"?\s*$/gm)) {
        if (m[1].startsWith('SET') || !PERMITIDAS.has(m[2])) globales.push(f + ': ' + m[1] + ' ' + m[2]);
      }
    }
    ok(!globales.length, '1 · ninguna variable global por error (solo G_reader_settings y lo de Lua)' + (globales.length ? ': ' + globales.slice(0, 3).join('; ') : ''));
  } else if (lua) {
    const malos = [];
    for (const f of luas) { try { cp.execFileSync(lua, ['-e', 'assert(loadfile(' + JSON.stringify(path.join(PLUG, f)) + '))'], { stdio: 'pipe' }); } catch (e) { malos.push(f + ': ' + String(e.stderr || e.message).trim()); } }
    ok(!malos.length, '1 · sintaxis Lua (' + lua + ', loadfile)' + (malos.length ? ': ' + malos[0] : ''));
  } else aviso('Sin luac ni lua en esta máquina: no se revisó la sintaxis Lua ni se corrió la simulación (en el sandbox: apt-get install -y lua5.1).');
  if (lua) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tablero-ko-'));
    let salida = '', codigo = 0;
    try { salida = cp.execFileSync(lua, [path.join(__dirname, 'kindle-koreader', 'simular.lua'), PLUG, path.join(tmp, 'sim')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000 }); }
    catch (e) { codigo = e.status || 1; salida = String(e.stdout || '') + String(e.stderr || ''); }
    fs.rmSync(tmp, { recursive: true, force: true });
    const lineas = salida.split('\n').filter(Boolean), errores = lineas.filter(l => !l.startsWith('✓'));
    ok(!codigo && !errores.length && lineas.length >= 40, '1 · simulación con dobles de KOReader (' + lineas.filter(l => l.startsWith('✓')).length + ' revisiones)' + (errores.length ? ': ' + errores.slice(0, 3).join(' | ') : ''));
  }

  /* 1 · El cargador (Juan, 2-dic-2026: con el cable puesto y la batería llena isCharging() da 0 y el tablero se dormía):
     una sola función, Comun.enchufado() (con Comun.alCargador para los avisos Charging/NotCharging), pregunta por él. */
  const sinCom = Object.fromEntries(luas.map(f => [f, sinComentariosLua(fuente[f])]));
  const comunCable = (sinCom['tablero_comun.lua'] || '').replace(/\nComun\.LLENA = [\s\S]*?\nfunction Comun\.olvidarCable\b/, '');
  const cargadorSuelto = luas.filter(f => /isCharg|power_supply|batt_status/.test(f === 'tablero_comun.lua' ? comunCable : sinCom[f]) || /Comun\.cargando\b/.test(sinCom[f]));
  ok(!cargadorSuelto.length && /function Comun\.enchufado\(\)/.test(sinCom['tablero_comun.lua'] || ''),
    '1 · solo Comun.enchufado() pregunta por el cargador (isCharging/isCharged); nadie más, ni Comun.cargando' + (cargadorSuelto.length ? ': ' + cargadorSuelto.join(', ') + ' (usa Comun.enchufado())' : ''));

  /* 2 · Sin llaves; la llave solo en el encabezado */
  const todo = luas.map(f => fuente[f]).join('\n');
  ok(!/kdl_[a-f0-9]{8,}/.test(todo) && !/LLAVE\s*=\s*["']?kdl_/.test(todo), '2 · el complemento no tiene ninguna llave escrita');
  const codigo = Object.fromEntries(luas.map(f => [f, sinComentariosLua(fuente[f])]));
  const usos = luas.flatMap(f => codigo[f].split('\n').filter(l => /\.llave\b|\bLLAVE\b/.test(l)).map(l => f + ': ' + l.trim()));
  /* #1170 T2: al emparejar, Comun.guardarLlave escribe la llave una vez en pantalla.conf (solo la línea LLAVE=) y comprueba que quedó. */
  const permitidos = usos.filter(u => /tablero_red\.lua: \["X-Kindle-Llave"\] = cfg\.llave,$/.test(u) || /tablero_comun\.lua: if Comun\.llaveOk\(o\.LLAVE\) then$/.test(u) || /tablero_comun\.lua: return \{ llave = o\.LLAVE, puente = o\.PUENTE \}$/.test(u)
    || /tablero_comun\.lua: if not linea:match\("\^LLAVE="\) then l\[#l \+ 1\] = linea end$/.test(u) || /tablero_comun\.lua: l\[#l \+ 1\] = "LLAVE=" \.\. llave$/.test(u) || /tablero_comun\.lua: return c ~= nil and c\.llave == llave$/.test(u));
  ok(usos.length === 6 && permitidos.length === 6, '2 · la llave se usa en un solo lugar: el encabezado X-Kindle-Llave (y al leerla de pantalla.conf o guardarla al emparejar)' + (usos.length !== permitidos.length ? ': ' + usos.filter(u => !permitidos.includes(u))[0] : ''));
  /* #1170 T2 · Emparejar: la llave que arma el Kindle (su parte + la sal del Hub) vive en self.pendiente y va SOLO en
     X-Kindle-Llave o a Comun.guardarLlave; la parte sale de /dev/urandom (nunca math.random) y va sola en el cuerpo.
     2-dic-2026: la parte, la sal y el código también quedan en la caché del complemento (Emparejar.guardar) para que
     reabrir KOReader no invente otra parte; la llave se arma de ahí solo para self.pendiente. */
  { const em = codigo['tablero_emparejar.lua'] || '', lineas = em.split('\n').filter(l => /pendiente|\bllave\b/.test(l.replace(/"(?:[^"\\]|\\.)*"/g, '""'))).map(l => l.trim());   // sin mirar dentro de los textos
    const bien = [/^self\.pendiente, self\.codigo = nil, nil$/, /^if self\.pendiente then self:preguntar\(\) else self:pedirCodigo\(\) end$/, /^self\.pendiente = "kdl_" \.\. parte \.\. sal$/,
      /^if not puente or not self\.pendiente then return self:pedirCodigo\(\) end$/, /^cabeceras = \{ \["X-Kindle-Llave"\] = self\.pendiente \},$/, /^local llave = self\.pendiente$/, /^self\.pendiente = nil$/, /^if not Comun\.guardarLlave\(llave\) then(\s+--.*)?$/,
      /^self\.pendiente = "kdl_" \.\. g\.parte \.\. g\.sal$/, /^self\.parte, self\.pendiente, self\.codigo = nil, nil, nil$/, /^self\.pendiente, self\.parte = nil, nil$/];
    const malas = lineas.filter(l => !bien.some(r => r.test(l)));
    ok(em && lineas.length >= 8 && !malas.length && /io\.open\("\/dev\/urandom", "rb"\)/.test(em) && !/math\.random/.test(em) && /cuerpo = require\("json"\)\.encode\(\{ parte = parte \}\)/.test(em) && /url = puente \.\. "emparejar",/.test(em) && /url = puente \.\. "emparejar\/estado",/.test(em) && !/logger|print\(/.test(em),
      '2 · emparejar: la llave nueva va solo en X-Kindle-Llave y a pantalla.conf; la parte sale de /dev/urandom y va sola en el cuerpo' + (malas.length ? ': ' + malas[0] : '')); }
  ok(!/url\s*=[^\n]*llave/i.test(todo) && !/[?&]llave=/i.test(todo), '2 · ninguna URL lleva la llave');
  ok(/\/mnt\/us\/extensions\/pantalla-spacio\/config\/pantalla\.conf/.test(fuente['tablero_comun.lua']) && /f:read\("\*a"\)/.test(codigo['tablero_comun.lua']) && !/dofile|loadstring|loadfile/.test(codigo['tablero_comun.lua']), '2 · la llave se lee de pantalla.conf línea por línea (nunca se ejecuta el archivo)');
  ok(/url = obra\.url,\s*\n\s*cabeceras = \{\},/.test(codigo['tablero_pantalla.lua']) && /hub%\.spacioam%\.com\/arte\//.test(codigo['tablero_comun.lua']), '2 · la obra del Arte se baja del Hub sin la llave ni encabezados nuestros (y solo de hub.spacioam.com/arte)');
  ok(!/logger\.[a-z]+\([^\n]*cabeceras|print\(/.test(todo), '2 · los encabezados (con la llave) nunca van a un registro');

  /* 3 · Zonas del Hub, sin números del menú escritos */
  const kt = leer(path.join(RAIZ, 'apps-script', 'kindletablero.js')), menu = /var KT_MENU_ = (\[[^\n]*\]);/.exec(kt);
  const ids = menu ? JSON.parse(menu[1].replace(/'/g, '"')).map(x => x[0]) : [];
  const nombresLua = /Comun\.NOMBRES = \{([\s\S]*?)\}/.exec(fuente['tablero_comun.lua']), idsLua = nombresLua ? [...nombresLua[1].matchAll(/(\w+) = "/g)].map(m => m[1]) : [];
  const menuLua = /Comun\.MENU = \{([^}]*)\}/.exec(fuente['tablero_comun.lua']), ordenLua = menuLua ? [...menuLua[1].matchAll(/"(\w+)"/g)].map(m => m[1]) : [];
  ok(ids.length === 10 && ids[1] === 'libros' && ids[9] === 'ajustes' && ids.join() === idsLua.join() && ids.join() === ordenLua.join(), '3 · el menú del complemento (Comun.MENU y sus nombres) es el del tablero, en el mismo orden, con Libros y con Ajustes al final (' + ids.join(', ') + ')');
  ok(/"x-tablero-zonas"/.test(fuente['tablero_red.lua']) && /self:ponerDatos\(meta\.zonas, meta\.firmas, meta\.boleto, os\.time\(\), not girada\)/.test(codigo['tablero_pantalla.lua']) && /self:ponerDatos\(m\.zonas, m\.firmas, m\.boleto, m\.t, not girada\)/.test(codigo['tablero_pantalla.lua']) && /Comun\.conMenu\(self\.zonas/.test(codigo['tablero_pantalla.lua']) && /self\.zonas = Comun\.leerZonas\(zonas\)/.test(codigo['tablero_pantalla.lua']) && /\["X-Kindle-Horizontal"\] = "1"/.test(codigo['tablero_pantalla.lua']), '3 · pide el tablero sin girar (X-Kindle-Horizontal: 1), lee las zonas de X-Tablero-Zonas y, a una pantalla acostada sin menú, le pone el menú');
  const numeros = (codigo['tablero_pantalla.lua'].match(/\b(96|84|758|1024)\b/g) || []);
  ok(!numeros.length, '3 · tablero_pantalla.lua no tiene medidas del menú ni de la pantalla escritas' + (numeros.length ? ': ' + numeros.join(', ') : ''));
  ok(/preventStandby\(\)/.test(codigo['tablero_comun.lua']) && /allowStandby\(\)/.test(codigo['tablero_comun.lua']) && /preventScreenSaver 1/.test(codigo['tablero_comun.lua']) && /preventScreenSaver 0/.test(codigo['tablero_comun.lua']) && /Comun\.despierto\(false\)/.test(codigo['tablero_pantalla.lua']), '3 · mientras carga no se duerme (preventStandby y preventScreenSaver, como KeepAlive) y lo devuelve al cerrar');
  ok(/runInSubProcess/.test(codigo['tablero_red.lua']) && /isSubProcessDone/.test(codigo['tablero_red.lua']), '3 · la red corre en un proceso hijo (la pantalla no se congela mientras el Hub dibuja)');

  /* Ronda 7 · Sistema: KOReader se cierra en un solo lugar y limpio (el libro abierto se guarda con ReaderUI:onClose) */
  { const quits = luas.filter(f => /UIManager:quit\(/.test(codigo[f]));
    const s7 = codigo['tablero_sistema.lua'] || '';
    ok(quits.join() === 'tablero_sistema.lua' && /ReaderUI\.instance:onClose\(\)[\s\S]{0,160}FileManager\.instance:onClose\(\)[\s\S]{0,60}UIManager:quit\(\)/.test(s7) && !/os\.execute\([^)]*kill/.test(s7),
      '7 · KOReader se cierra solo en Sistema.irAlKindle: primero el libro (guarda dónde ibas), luego el explorador y al final UIManager:quit (nunca matándolo)');
    ok(/"\/var\/tmp\/tablero-usb"/.test(s7) && /"\/sys\/class\/udc"/.test(s7) && /local nueva = f ~= nil and f ~= base/.test(s7), '7 · la computadora se reconoce por la marca de tablero.sh (/var/tmp) o el USB «configured»; solo una conexión nueva cierra KOReader'); }

  /* Libros: al Hub van solo id, título y autor */
  const pedido = /function Biblio\.pedido\(libros\)([\s\S]*?)\nend/.exec(codigo['tablero_biblio.lua']);
  ok(pedido && /l\[#l \+ 1\] = \{ id = x\.id, t = x\.titulo, a = x\.autor or "" \}/.test(pedido[1]) && !/ruta|avance|mtime/.test(pedido[1]), '2 · Libros: al Hub van solo id, título y autor (nunca la ruta ni lo leído)');
  ok(/url = cfg\.puente \.\. "libros\/clasificar"/.test(codigo['tablero_libros.lua']) && /cuerpo = Biblio\.pedido\(b\.libros\)/.test(codigo['tablero_libros.lua']), '2 · Libros: la clasificación va al Worker (POST /libros/clasificar) con los encabezados de siempre');
  ok(/getSettingsDir\(\) \.\. "\/tablero-libros\.json"/.test(codigo['tablero_biblio.lua']) && !/dofile|loadstring|loadfile/.test(codigo['tablero_biblio.lua']), '2 · Listas: se guardan en settings/tablero-libros.json (JSON; nunca se ejecuta)');

  /* 6 · KOReader como pantalla por defecto (tablero.sh) y los botones de Casa y Música */
  { const t = leer(path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio', 'bin', 'tablero.sh')), tc = t.replace(/^\s*#.*$/gm, '');
    ok(/koreader_corre\(\) \{ pidof reader\.lua >\/dev\/null 2>&1; \}/.test(tc) && /mostrar_tablero\(\) \{\n\tkoreader_corre && return 1/.test(tc) && /mostrar_arte\(\) \{\n\tkoreader_corre && return 1/.test(tc) && /enchufado \|\| return 1\n\t\tkoreader_corre && return 1/.test(tc),
      '6 · tablero.sh no pinta nunca mientras KOReader corre (tablero, arte ni la espera)');
    ok(/if koreader_corre; then[\s\S]{0,300}continue/.test(tc) && /\[ "\$PRIMERA" = "1" \] \|\| \{ \[ "\$C" = "1" \] && \[ "\$CARGA_ANTES" = "0" \]; \}/.test(tc) && /auto_koreader\(\) \{ \[ -f "\$AUTO" \]/.test(tc),
      '6 · abre KOReader solo con koreader.auto, al prender (la primera vuelta) y al conectar el cargador (de no cargar a cargar): si Juan sale, no lo persigue');
    ok(/nohup "\$KOREADER" --kual/.test(tc) && /KOREADER=\/mnt\/us\/koreader\/koreader\.sh/.test(t) && /if \[ -z "\$SILENCIO" \]/.test(tc), '6 · lo abre como el botón de KUAL de KOReader (koreader.sh --kual) y con SILENCIO=1 no escribe encima');
    /* Ronda 7 · Sistema: la computadora (no el cargador) cierra KOReader limpio y, al desconectar, vuelve el tablero */
    { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tablero-usb-')), ext = path.join(tmp, 'ext'), bin = path.join(tmp, 'bin'), mem = path.join(tmp, 'mem'), udc = path.join(tmp, 'udc');
      for (const d of [path.join(ext, 'bin'), path.join(ext, 'config'), bin, mem, path.join(udc, 'ci_hdrc.0')]) fs.mkdirSync(d, { recursive: true });
      fs.copyFileSync(path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio', 'bin', 'tablero.sh'), path.join(ext, 'bin', 'tablero.sh'));
      fs.writeFileSync(path.join(bin, 'lipc-get-prop'), '#!/bin/sh\ncase "$*" in *status*) echo "Charging: Yes" ;; *battLevel*) echo 80 ;; esac\n', { mode: 0o755 });
      fs.writeFileSync(path.join(bin, 'pidof'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
      for (const b of ['eips', 'lipc-set-prop', 'lipc-wait-event']) fs.writeFileSync(path.join(bin, b), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
      const env = Object.assign({}, process.env, { PATH: bin + ':' + process.env.PATH, TABLERO_TMP: mem, TABLERO_UDC: udc, TABLERO_FUENTES: path.join(tmp, 'sin-fuentes'), SILENCIO: '1' });
      const sh = a => { try { return cp.execFileSync('sh', [path.join(ext, 'bin', 'tablero.sh')].concat(a), { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30000 }).trim(); } catch (e) { return 'FALLA ' + String(e.stderr || e.message).trim(); } };
      const reg = () => { try { return leer(path.join(ext, 'cache', 'registro.txt')); } catch (e) { return ''; } };
      const marca = path.join(mem, 'tablero-usb'), cerro = path.join(mem, 'tablero-usb-cerro'), estado = path.join(udc, 'ci_hdrc.0', 'state');
      fs.writeFileSync(estado, 'not attached\n');
      const r1 = sh(['usb']), v1 = sh(['usb_vuelta', '1', '0']);
      fs.writeFileSync(marca, 'pc 1 usbPlugIn\n'); const r2 = sh(['usb']), v2 = sh(['usb_vuelta', '1', '1']);
      fs.rmSync(marca); fs.writeFileSync(estado, 'configured\n'); const r3 = sh(['usb']);
      ok(r1 === 'cargador o nada' && v1 === 'sigue' && r2 === 'computadora' && v2 === 'espera' && r3 === 'computadora' && /usb: computadora conectada/.test(reg()),
        '6 · tablero.sh: un cargador sigue igual; una computadora (la marca de com.lab126.hal o el USB «configured») detiene al vigilante mientras está (' + [r1, v1, r2, v2, r3].join(' · ') + ')');
      fs.writeFileSync(estado, 'not attached\n'); fs.writeFileSync(cerro, '1\n');
      const v3 = sh(['usb_vuelta', '0', '1']);
      ok(v3 === 'espera' && !fs.existsSync(cerro) && /abro otra vez el tablero/.test(reg()) && /abro KOReader/.test(reg()), '6 · tablero.sh: al desconectar la computadora, si KOReader se cerró por ella, abre otra vez el tablero (' + v3 + ')');
      fs.writeFileSync(marca, 'pc 2 usbPlugIn\n');
      const v4 = sh(['usb_vuelta', '0', '1']);
      ok(v4 === 'sigue' && !fs.existsSync(marca), '6 · tablero.sh: si se desenchufa y no llegó «usbPlugOut», la marca se borra igual (' + v4 + ')');
      fs.rmSync(tmp, { recursive: true, force: true }); }
    ok(/usb_turno "\$C" \|\| \{ sleep 5; continue; \}\n\t\tota_turno "\$C"/.test(tc) && /sleep 8; usb_pc && \{ anotar "usb: es una computadora, no abro KOReader"/.test(tc) && /lipc-wait-event -m -s 0 com\.lab126\.hal usbPlugIn,usbPlugOut,usbConfigured,usbUnconfigured/.test(tc) && /USB_DIR=\$\{TABLERO_TMP:-\/var\/tmp\}/.test(t) && !/kill[^\n]*reader\.lua[^\n]*usb|usb[^\n]*killall/i.test(tc),
      '6 · tablero.sh: con la computadora no toca /mnt/us (lo primero de cada vuelta), no abre KOReader «al cargar», escucha com.lab126.hal y anota en /var/tmp; nunca mata KOReader por el cable (lo cierra el complemento, limpio)');
    const pc = codigo['tablero_pantalla.lua'];
    ok(/self:accion\(\{ accion = "casa", z = z\.id, t = self\.boleto \}/.test(pc) && /self:accion\(\{ accion = "casa", z = "d" \.\. i \.\. p\.letra, t = self\.boleto \}/.test(pc) && (pc.match(/accion = "casa"/g) || []).length === 3
      && /cuerpo = require\("json"\)\.encode\(\{ accion = "casa", z = forzar and "actualizar" or "revisar" \}\)/.test(pc) && /self:accion\(\{ accion = "musica", control = z\.id \}\)/.test(pc) && !/self:accion\(\{ accion = "casa"[^}]*(firma|reintento)[^}]*\}/.test(pc) && /url = cfg\.puente \.\. "accion"/.test(pc) && !/comando_id|frase|nombre_google/.test(pc)
      && /local n, l = id:match\("\^d\(%d%d\?\)\(\[eamsrzx\]\)\$"\)/.test(codigo['tablero_comun.lua']) && /n, l = id:match\("\^d\(%d%d\?\)\(c\[0-7\]\)\$"\)/.test(codigo['tablero_comun.lua']),
      '6 · el complemento manda a Casa solo la zona del dispositivo («d3e») y el boleto, «revisar»/«actualizar» sin boleto, y a Música solo el control (nunca un id, un nombre de Google ni una frase)');
    /* Arreglos del Kindle (Juan, 29-nov: «Ese botón ya no vale» confundía y los toques se perdían): lo que pasa al tocar
       va en la nota de abajo (Pantalla:notar), nunca en una ventana de KOReader que se come el toque siguiente. */
    ok((pc.match(/InfoMessage:new/g) || []).length === 1 && /InfoMessage:new\{ text = motivo, timeout = 6 \}/.test(pc) && !/ya no vale|Vuelve a abrir Casa/i.test(pc + leer(path.join(RAIZ, 'apps-script', 'kindleacciones.js')).replace(/\/\*[\s\S]*?\*\//g, ' ')),
      '6 · en la pantalla del tablero, los avisos van en la nota de abajo (solo «falta la llave» usa una ventana) y nunca «Ese botón ya no vale»: usa Pantalla:notar');
    ok(/Comun\.VISTAS_HUB = \{ tablero = true, spacio = true, casa = true, musica = true, lectura = true, familia = true, ciudades = true, configurar = true \}/.test(fuente['tablero_comun.lua']) && /tablero_enfoque/.test(fuente['main.lua']), '6 · las pantallas del Hub son la lista cerrada (configurar: el QR de la configuración en el celular, #1170 T4); Enfoque es del Kindle');
  }

  /* 4 · El Worker de verdad, con un Hub de mentira */
  { const src = leer(path.join(RAIZ, 'kindle', 'worker', 'pantalla-puente.js')).replace(/export default/, 'module.exports =');
    const enviados = [], afuera = []; let respuesta = {};
    const JPG = Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), Buffer.alloc(3000, 7)]);
    const imagenAfuera = url => /\/b\/id\/1001-L\.jpg\?default=false$/.test(url) ? new Response(JPG, { headers: { 'Content-Type': 'image/jpeg' } })
      : /\/b\/id\/1002-/.test(url) ? new Response(Buffer.from('47494638', 'hex'), { headers: { 'Content-Type': 'image/gif' } })
      : /frontcover\/AbCdEf123456\?fife=/.test(url) ? new Response('no', { status: 404 })
      : /content\?id=AbCdEf123456&printsec=frontcover&img=1&zoom=1/.test(url) ? new Response(JPG, { headers: { 'Content-Type': 'image/jpeg; charset=binary' } })
      : new Response('no', { status: 404 });
    const ctx = { module: {}, URL, URLSearchParams, Response, Request, atob, Uint8Array, String, JSON, Object, TextEncoder, Number, Array,
      fetch: async (url, o) => {
        if (/^https:\/\/(covers\.openlibrary\.org|books\.google\.com)\//.test(url)) { afuera.push(url); return imagenAfuera(url); }   // Ronda 7: las portadas
        if (/^https:\/\/fotos\.ejemplo\.test\//.test(url)) { afuera.push(url); return /a\.jpg$/.test(url) ? new Response(JPG, { headers: { 'Content-Type': 'image/jpeg' } })   // Ronda 8: las fotos de la revista
          : /enorme\.jpg$/.test(url) ? new Response(Buffer.concat([Buffer.from('ffd8ff', 'hex'), Buffer.alloc(3100000)]), { headers: { 'Content-Type': 'image/jpeg' } })
          : /no-es\.jpg$/.test(url) ? new Response('<html>' + ' '.repeat(3000), { headers: { 'Content-Type': 'image/jpeg' } }) : new Response('no', { status: 404 }); }
        enviados.push({ url, cuerpo: o.body }); return new Response(JSON.stringify(respuesta), { headers: { 'Content-Type': 'application/json' } }); } };
    vm.createContext(ctx); vm.runInContext(src, ctx);
    const W = ctx.module.exports, L = 'kdl_' + 'ab'.repeat(32), PNG = Buffer.from('89504e470d0a1a0a00', 'hex').toString('base64');
    const pedir = (h) => W.fetch(new Request('https://kindle-pantalla.prueba.workers.dev/?ancho=758&alto=1024', { headers: Object.assign({ 'X-Kindle-Llave': L, 'X-Kindle-Vista': 'tablero' }, h) }));
    respuesta = { ok: true, modo: 'mosaico', png: PNG, horizontal: true, zonas: 'inicio:0,0,96,84;libros:0,84,96,84', rotar: { tablero: 3, arte: 5 } };
    const r1 = await pedir({ 'X-Kindle-Horizontal': '1' }), c1 = new URLSearchParams(enviados[0].cuerpo);
    ok(r1.status === 200 && c1.get('girar') === '0' && c1.get('llave') === L && !String(enviados[0].url).includes('kdl_'), '4 · Worker: X-Kindle-Horizontal: 1 → girar=0 y la llave en el cuerpo del POST al Hub (nunca en la URL)');
    ok(r1.headers.get('X-Horizontal') === '1' && r1.headers.get('X-Tablero-Zonas') === 'inicio:0,0,96,84;libros:0,84,96,84' && r1.headers.get('X-Rotar-Tablero') === '3', '4 · Worker: devuelve X-Horizontal, X-Tablero-Zonas y los minutos');
    const r2 = await pedir({}), c2 = new URLSearchParams(enviados[1].cuerpo);
    ok(c2.get('girar') === '1', '4 · Worker: sin el encabezado pide girar=1 (KUAL sigue igual)');
    respuesta = { ok: true, modo: 'mosaico', png: PNG, horizontal: true, zonas: 'inicio:0,0,96,84;<script>;n:550,622,228,136;ajustes:0,682,96,76' };
    const r3 = await pedir({ 'X-Kindle-Horizontal': '1' });
    ok(r3.headers.get('X-Tablero-Zonas') === 'inicio:0,0,96,84;n:550,622,228,136;ajustes:0,682,96,76' && r2.status === 200,
      '4 · Worker: las zonas se revisan una por una: la de otra forma no pasa y las demás sí (Juan, 4-dic-2026: la «n» de «N temas más» dejaba la Lectura sin ningún botón, ni Ajustes)');
    respuesta = { ok: true, modo: 'mosaico', png: PNG, horizontal: true, zonas: '<script>' };
    const r3b = await pedir({ 'X-Kindle-Horizontal': '1' });
    ok(r3b.headers.get('X-Tablero-Zonas') === null, '4 · Worker: sin ninguna zona buena no va el encabezado');
    const r4 = await W.fetch(new Request('https://kindle-pantalla.prueba.workers.dev/?ancho=758&llave=' + L, { headers: { 'X-Kindle-Horizontal': '1' } }));
    ok(r4.status === 400, '4 · Worker: la llave en la URL se rechaza (400)');
    /* POST /libros/clasificar */
    const LIB = 'https://kindle-pantalla.prueba.workers.dev/libros/clasificar', cuerpo = JSON.stringify({ libros: [{ id: 'a1b2c3d4e5f6', t: 'Dune', a: 'Frank Herbert' }] });
    respuesta = { ok: true, huella: 'h1', ia: true, listas: [{ nombre: 'Ciencia ficción', ids: ['a1b2c3d4e5f6'] }], filas: [], coleccion: null, otra: 'no pasa' };
    const n0 = enviados.length;
    const l1 = await W.fetch(new Request(LIB, { method: 'POST', body: cuerpo, headers: { 'X-Kindle-Llave': L, 'X-Kindle-Forzar': '1', 'Content-Type': 'application/json' } })), j1 = await l1.json(), e1 = new URLSearchParams(enviados[n0].cuerpo);
    ok(l1.status === 200 && j1.ok && j1.listas[0].nombre === 'Ciencia ficción' && !('otra' in j1) && e1.get('op') === 'libros' && e1.get('libros') === cuerpo && e1.get('forzar') === '1' && e1.get('llave') === L, '4 · Worker: POST /libros/clasificar pasa los libros y la llave al Hub en el cuerpo y devuelve solo listas, filas y colección');
    const l2 = await W.fetch(new Request(LIB, { headers: { 'X-Kindle-Llave': L } }));
    const l3 = await W.fetch(new Request(LIB, { method: 'POST', body: cuerpo }));
    const l4 = await W.fetch(new Request(LIB, { method: 'POST', body: 'x'.repeat(60001), headers: { 'X-Kindle-Llave': L } }));
    ok(l2.status === 405 && l3.status === 401 && l4.status === 413 && enviados.length === n0 + 1, '4 · Worker: /libros/clasificar solo con POST, con la llave y hasta 60 KB (lo demás ni llega al Hub)');
    /* Ronda 7 · Portadas oficiales: POST /libros/portadas al Hub y GET /libros/portada/… bajada por el Worker */
    { const POR = 'https://kindle-pantalla.prueba.workers.dev/libros/portadas', cuerpoP = JSON.stringify({ libros: [{ id: 'a1b2c3d4e5f6', t: 'Enquiridion', a: 'Epicteto', isbn: '' }] });
      respuesta = { ok: true, portadas: [{ id: 'a1b2c3d4e5f6', img: 'ol:1001' }, { id: 'b1b2c3d4e5f6', img: 'https://otro.host/x.jpg' }, { id: 'c1b2c3d4e5f6', img: '', error: true }, { id: '../x', img: 'ol:1' }], otra: 'no pasa' };
      const n0 = enviados.length;
      const p1 = await W.fetch(new Request(POR, { method: 'POST', body: cuerpoP, headers: { 'X-Kindle-Llave': L, 'X-Kindle-Forzar': '1' } })), jp = await p1.json(), ep = new URLSearchParams(enviados[n0].cuerpo);
      ok(p1.status === 200 && jp.ok && !('otra' in jp) && JSON.stringify(jp.portadas) === JSON.stringify([{ id: 'a1b2c3d4e5f6', img: 'ol:1001' }, { id: 'b1b2c3d4e5f6', img: '' }, { id: 'c1b2c3d4e5f6', img: '', error: true }])
        && ep.get('op') === 'portadas' && ep.get('libros') === cuerpoP && ep.get('forzar') === '1' && ep.get('llave') === L, '4 · Worker: POST /libros/portadas pasa título, autor e ISBN al Hub y devuelve solo {id, img} con la forma de la lista (una dirección de afuera no pasa)');
      const p2 = await W.fetch(new Request(POR, { method: 'POST', body: cuerpoP })), p3 = await W.fetch(new Request(POR, { method: 'POST', body: 'x'.repeat(30001), headers: { 'X-Kindle-Llave': L } })), p4 = await W.fetch(new Request(POR, { headers: { 'X-Kindle-Llave': L } }));
      ok(p2.status === 401 && p3.status === 413 && p4.status === 405 && enviados.length === n0 + 1, '4 · Worker: /libros/portadas solo con POST, con la llave y hasta 30 KB');
      const IMG = 'https://kindle-pantalla.prueba.workers.dev/libros/portada/';
      const i1 = await W.fetch(new Request(IMG + 'ol/1001.jpg', { headers: { 'X-Kindle-Llave': L } })), b1 = Buffer.from(await i1.arrayBuffer());
      ok(i1.status === 200 && i1.headers.get('Content-Type') === 'image/jpeg' && b1.length === JPG.length && afuera[0] === 'https://covers.openlibrary.org/b/id/1001-L.jpg?default=false', '4 · Worker: GET /libros/portada/ol/1001.jpg baja la grande de covers.openlibrary.org (sin «no image») y la sirve tal cual');
      const i2 = await W.fetch(new Request(IMG + 'gb/AbCdEf123456.jpg', { headers: { 'X-Kindle-Llave': L } }));
      ok(i2.status === 200 && i2.headers.get('Content-Type') === 'image/jpeg' && afuera.slice(1).length === 2 && afuera.slice(1).every(u => u.startsWith('https://books.google.com/books/')), '4 · Worker: Google Books, primero la grande y si no la de siempre (solo books.google.com)');
      const na = afuera.length;
      const i3 = await W.fetch(new Request(IMG + 'ol/1002.jpg', { headers: { 'X-Kindle-Llave': L } }));
      const i4 = await W.fetch(new Request(IMG + 'ol/1001.jpg'));
      const i5 = await W.fetch(new Request(IMG + 'ol/abcdefghij.jpg', { headers: { 'X-Kindle-Llave': L } }));
      const i6 = await W.fetch(new Request(IMG + 'xx/1001.jpg', { headers: { 'X-Kindle-Llave': L } }));
      ok(i3.status === 404 && i4.status === 401 && i5.status === 404 && i6.status === 404 && afuera.length === na + 1, '4 · Worker: lo que no es JPEG o PNG (o es un píxel) no pasa; sin llave, o con otra forma, ni se baja');
    }
    /* POST /accion (Ronda 5) */
    const ACC = 'https://kindle-pantalla.prueba.workers.dev/accion', n1 = enviados.length;
    respuesta = { ok: true, texto: 'Mandado: Luz sala.', comando_id: 'no-pasa', frase: 'no pasa' };
    const ac = await W.fetch(new Request(ACC, { method: 'POST', body: JSON.stringify({ accion: 'casa', z: 'd1e', i: 1, t: 'abcd1234', comando_id: 'abrir_puerta', frase: 'abre la puerta', nombre: 'Puerta' }), headers: { 'X-Kindle-Llave': L } })), jc = await ac.json(), ec = new URLSearchParams(enviados[n1].cuerpo);
    ok(ac.status === 200 && jc.ok && jc.texto === 'Mandado: Luz sala.' && !('comando_id' in jc) && [...ec.keys()].sort().join() === 'accion,kpant,llave,op,t,z' && ec.get('z') === 'd1e' && ec.get('t') === 'abcd1234', '4 · Worker: /accion de Casa pasa al Hub solo z y t (un número viejo, un id, un nombre o una frase de afuera se tiran)');
    for (const z of ['d1q', 'b1', 'd123e', 'abrir', 'revisar;x']) await W.fetch(new Request(ACC, { method: 'POST', body: JSON.stringify({ accion: 'casa', z, t: 'abcd1234' }), headers: { 'X-Kindle-Llave': L } }));
    ok(enviados.slice(n1 + 1).every(e => new URLSearchParams(e.cuerpo).get('z') === ''), '4 · Worker: una zona de Casa que no es «d<n><e|a|m|s|r|z|x>», «revisar» ni «actualizar» llega vacía (el Hub no hace nada)');
    enviados.splice(n1 + 1);
    const am = await W.fetch(new Request(ACC, { method: 'POST', body: JSON.stringify({ accion: 'musica', control: 'pausa', dispositivo: 'x' }), headers: { 'X-Kindle-Llave': L } })), em = new URLSearchParams(enviados[n1 + 1].cuerpo);
    ok(am.status === 200 && [...em.keys()].sort().join() === 'accion,control,kpant,llave,op' && em.get('control') === 'pausa', '4 · Worker: /accion de Música pasa solo el control');
    const a3 = await W.fetch(new Request(ACC, { method: 'POST', body: JSON.stringify({ accion: 'puerta' }), headers: { 'X-Kindle-Llave': L } }));
    const a4 = await W.fetch(new Request(ACC, { method: 'POST', body: JSON.stringify({ accion: 'casa', i: 0, t: 'abcd1234' }) }));
    const a5 = await W.fetch(new Request(ACC, { headers: { 'X-Kindle-Llave': L } }));
    ok(a3.status === 400 && a4.status === 401 && a5.status === 405 && enviados.length === n1 + 2, '4 · Worker: otra acción, sin llave o sin POST no llega al Hub');
    /* Arreglos del Kindle (29-nov): el boleto nuevo y «refrescar» pasan; nada más */
    respuesta = { ok: true, texto: 'Listo: Luz sala.', boleto: 'bcde2345' };
    const an = await (await W.fetch(new Request(ACC, { method: 'POST', body: JSON.stringify({ accion: 'casa', i: 0, t: 'abcd1234' }), headers: { 'X-Kindle-Llave': L } }))).json();
    respuesta = { ok: false, estado: 409, refrescar: true, error: 'Actualizando Casa…', boleto: '<script>' };
    const ar = await W.fetch(new Request(ACC, { method: 'POST', body: JSON.stringify({ accion: 'casa', i: 0, t: 'abcd1234' }), headers: { 'X-Kindle-Llave': L } })), jr = await ar.json();
    ok(an.boleto === 'bcde2345' && an.texto === 'Listo: Luz sala.' && ar.status === 409 && jr.refrescar === true && jr.error === 'Actualizando Casa…' && !('boleto' in jr), '4 · Worker: /accion devuelve el boleto nuevo (8 hexadecimales) y «refrescar»; un boleto mal formado no pasa');
    respuesta = { ok: true, modo: 'mosaico', png: PNG, horizontal: true, zonas: 'inicio:0,0,96,84;casa:0,252,96,84;p0:112,12,160,94;d0e:112,120,440,300', boleto: 'abcd1234', firmas: 'a1b2c3,d4e5f6', revisar: true };
    const rv = await pedir({ 'X-Kindle-Horizontal': '1', 'X-Kindle-Vista': 'casa', 'X-Kindle-Casa': 'p1' }), ev = new URLSearchParams(enviados[enviados.length - 1].cuerpo);
    ok(rv.headers.get('X-Boleto') === 'abcd1234' && rv.headers.get('X-Tablero-Zonas').endsWith(';d0e:112,120,440,300') && rv.headers.get('X-Casa-Firmas') === 'a1b2c3,d4e5f6' && rv.headers.get('X-Casa-Revisar') === '1' && ev.get('vista') === 'casa' && ev.get('nav') === 'p1', '4 · Worker: la vista casa trae sus zonas (p0…, d0e…), X-Boleto, X-Casa-Firmas y X-Casa-Revisar, y pasa la pestaña tocada (X-Kindle-Casa → nav)');
    await pedir({ 'X-Kindle-Horizontal': '1', 'X-Kindle-Vista': 'casa', 'X-Kindle-Casa': 'd0e' }); const ev2 = new URLSearchParams(enviados[enviados.length - 1].cuerpo);
    await pedir({ 'X-Kindle-Horizontal': '1', 'X-Kindle-Vista': 'musica', 'X-Kindle-Casa': 'vista' }); const ev3 = new URLSearchParams(enviados[enviados.length - 1].cuerpo);
    ok(ev2.get('nav') === '' && ev3.get('nav') === '', '4 · Worker: X-Kindle-Casa solo lleva pestaña, vista o página, y solo en Casa (un control de la casa nunca va por ahí)');
    respuesta = Object.assign({}, respuesta, { firmas: 'a1b2c3;<x>' });
    ok(!(await pedir({ 'X-Kindle-Horizontal': '1', 'X-Kindle-Vista': 'casa' })).headers.has('X-Casa-Firmas'), '4 · Worker: unas huellas mal formadas no pasan');
    await pedir({ 'X-Kindle-Vista': 'puerta' });
    ok(new URLSearchParams(enviados[enviados.length - 1].cuerpo).get('vista') === '', '4 · Worker: una vista fuera de la lista no llega al Hub');
    /* #1170 T2 · Emparejar: POST /emparejar sin llave (solo la parte) y GET /emparejar/estado con la llave nueva en el encabezado */
    { const EMP = 'https://kindle-pantalla.prueba.workers.dev/emparejar', PARTE = 'c'.repeat(32), SAL = 'd'.repeat(32), ne = enviados.length;
      respuesta = { ok: true, codigo: '482913', sal: SAL, vence: 600, cada: 5, otra: 'no pasa' };
      const p1 = await W.fetch(new Request(EMP, { method: 'POST', body: JSON.stringify({ parte: PARTE, llave: L, nombre: 'x' }), headers: { 'Content-Type': 'application/json' } })), j1 = await p1.json(), e1 = new URLSearchParams(enviados[ne].cuerpo);
      ok(p1.status === 200 && JSON.stringify(j1) === JSON.stringify({ ok: true, codigo: '482913', sal: SAL, vence: 600, cada: 5 }) && [...e1.keys()].sort().join() === 'kpant,op,parte' && e1.get('op') === 'emparejar_pedir' && e1.get('parte') === PARTE,
        '4 · Worker: POST /emparejar (sin llave) pasa al Hub solo la parte del Kindle y devuelve solo código, sal, vence y cada');
      const p2 = await W.fetch(new Request(EMP, { method: 'POST', body: JSON.stringify({ parte: 'xyz' }) })), p3 = await W.fetch(new Request(EMP)), p4 = await W.fetch(new Request(EMP + '?llave=' + L, { method: 'POST', body: JSON.stringify({ parte: PARTE }) }));
      respuesta = { ok: true, codigo: '12', sal: SAL };
      const p5 = await W.fetch(new Request(EMP, { method: 'POST', body: JSON.stringify({ parte: PARTE }) }));
      respuesta = { ok: false, estado: 429, error: 'Se pidieron muchos códigos: prueba en un minuto.' };
      const p6 = await W.fetch(new Request(EMP, { method: 'POST', body: JSON.stringify({ parte: PARTE }) })), j6 = await p6.json();
      ok(p2.status === 400 && p3.status === 405 && p4.status === 400 && p5.status === 502 && p6.status === 429 && /muchos códigos/.test(j6.error) && enviados.length === ne + 3,
        '4 · Worker: /emparejar solo con POST y una parte de 32 hexadecimales (lo demás ni llega al Hub); un código mal formado no pasa; el tope del Hub llega como 429');
      const EST = EMP + '/estado', ne2 = enviados.length, LN = 'kdl_' + PARTE + SAL;
      respuesta = { ok: true, estado: 'esperando', codigo: '482913', vence: 480, cada: 5, llave: LN };
      const q1 = await W.fetch(new Request(EST, { headers: { 'X-Kindle-Llave': LN } })), k1 = await q1.json(), eq = new URLSearchParams(enviados[ne2].cuerpo);
      respuesta = { ok: true, estado: 'listo', menu: 'inicio:Inicio;spacio:Mi%20tablero;musica:M%C3%BAsica' };
      const k2 = await (await W.fetch(new Request(EST, { headers: { 'X-Kindle-Llave': LN } }))).json();
      respuesta = { ok: true, estado: 'listo', menu: 'spacio:<b>x</b>' };
      const k3 = await (await W.fetch(new Request(EST, { headers: { 'X-Kindle-Llave': LN } }))).json();
      respuesta = { ok: true, estado: 'raro' };
      const k4 = await (await W.fetch(new Request(EST, { headers: { 'X-Kindle-Llave': LN } }))).json();
      const ne3 = enviados.length, q5 = await W.fetch(new Request(EST));
      ok(q1.status === 200 && JSON.stringify(k1) === JSON.stringify({ ok: true, estado: 'esperando', codigo: '482913', vence: 480, cada: 5 }) && eq.get('op') === 'emparejar_estado' && eq.get('llave') === LN && !String(enviados[ne2].url).includes('kdl_')
        && k2.estado === 'listo' && k2.menu === 'inicio:Inicio;spacio:Mi%20tablero;musica:M%C3%BAsica' && k3.estado === 'listo' && !('menu' in k3) && k4.estado === 'vencido' && q5.status === 401 && enviados.length === ne3,
        '4 · Worker: GET /emparejar/estado pasa la llave nueva al Hub en el cuerpo (de X-Kindle-Llave, nunca en la URL) y devuelve solo el estado, el código y el menú del perfil bien formado; sin llave, 401');
      respuesta = { ok: true, modo: 'mosaico', png: PNG, horizontal: true, zonas: 'inicio:0,0,96,84', menu: 'inicio:Inicio;spacio:Mi%20tablero;marca:Spacio' };
      const m1 = await pedir({ 'X-Kindle-Horizontal': '1' });
      respuesta = Object.assign({}, respuesta, { menu: 'spacio:Mi tablero' });
      const m2 = await pedir({ 'X-Kindle-Horizontal': '1' });
      ok(m1.headers.get('X-Tablero-Menu') === 'inicio:Inicio;spacio:Mi%20tablero;marca:Spacio' && m2.headers.get('X-Tablero-Menu') === null, '4 · Worker: el tablero trae el menú del perfil en X-Tablero-Menu (solo con la forma «id:etiqueta%XX;…»)');
    }
    /* Ronda 7 · la Lectura: el tema y la página (X-Kindle-Lectura → nav) y GET /lectura.epub */
    {
    respuesta = { ok: true, modo: 'mosaico', png: PNG, horizontal: true, zonas: 'inicio:0,0,96,84;t0:112,228,440,124', lectura: '20261128060000' };
    const lv = await pedir({ 'X-Kindle-Horizontal': '1', 'X-Kindle-Vista': 'lectura', 'X-Kindle-Lectura': 't0p2' }), elv = new URLSearchParams(enviados[enviados.length - 1].cuerpo);
    await pedir({ 'X-Kindle-Horizontal': '1', 'X-Kindle-Vista': 'lectura', 'X-Kindle-Lectura': 'd0e' }); const elv2 = new URLSearchParams(enviados[enviados.length - 1].cuerpo);
    await pedir({ 'X-Kindle-Horizontal': '1', 'X-Kindle-Vista': 'casa', 'X-Kindle-Lectura': 't0' }); const elv3 = new URLSearchParams(enviados[enviados.length - 1].cuerpo);
    ok(elv.get('nav') === 't0p2' && elv2.get('nav') === '' && elv3.get('nav') === '' && lv.headers.get('X-Lectura-Version') === '20261128060000', '4 · Worker: X-Kindle-Lectura (solo t<n> o t<n>p<m>, solo en la vista lectura) → nav; de vuelta X-Lectura-Version');
    const EPUB = 'https://kindle-pantalla.prueba.workers.dev/lectura.epub', zip = Buffer.concat([Buffer.from('504b0304', 'hex'), Buffer.from('resto del libro')]).toString('base64');
    const n2 = enviados.length;
    respuesta = { ok: true, version: '20261128060000', fecha: '28-nov-2026', epub: zip };
    const e1 = await W.fetch(new Request(EPUB, { headers: { 'X-Kindle-Llave': L, 'X-Lectura-Tengo': '20261121060000' } })), c1e = new URLSearchParams(enviados[n2].cuerpo), b1 = Buffer.from(await e1.arrayBuffer());
    ok(e1.status === 200 && e1.headers.get('Content-Type') === 'application/epub+zip' && e1.headers.get('X-Lectura-Version') === '20261128060000' && e1.headers.get('X-Lectura-Fecha') === '28-nov-2026' && b1.slice(0, 4).toString('hex') === '504b0304'
      && c1e.get('op') === 'lectura' && c1e.get('llave') === L && c1e.get('tengo') === '20261121060000' && !String(enviados[n2].url).includes('kdl_'), '4 · Worker: GET /lectura.epub pasa la llave y la versión que tiene el Kindle al Hub en el cuerpo y devuelve el EPUB (application/epub+zip) con su versión y fecha');
    respuesta = { ok: true, version: '20261128060000', fecha: '28-nov-2026', igual: true };
    const e2 = await W.fetch(new Request(EPUB, { headers: { 'X-Kindle-Llave': L, 'X-Lectura-Tengo': '20261128060000' } }));
    respuesta = { ok: true, version: '' };
    const e3 = await W.fetch(new Request(EPUB, { headers: { 'X-Kindle-Llave': L, 'X-Lectura-Tengo': '../x' } })), c3e = new URLSearchParams(enviados[enviados.length - 1].cuerpo);
    respuesta = { ok: true, version: '20261128060000', fecha: '<x>', epub: Buffer.from('<html>').toString('base64') };
    const e4 = await W.fetch(new Request(EPUB, { headers: { 'X-Kindle-Llave': L } }));
    const n3 = enviados.length, e5 = await W.fetch(new Request(EPUB));
    ok(e2.status === 304 && e3.status === 204 && c3e.get('tengo') === '' && e4.status === 502 && e5.status === 401 && enviados.length === n3, '4 · Worker: /lectura.epub → 304 si ya la tiene, 204 si no hay ninguna, 502 si lo del Hub no es un zip, 401 sin llave (sin llamar al Hub)');
    /* Ronda 8 · Revista: nav nuevos, los huecos de las fotos y GET /lectura/foto/… */
    respuesta = { ok: true, modo: 'mosaico', png: PNG, horizontal: true, zonas: 'inicio:0,0,96,84', lectura: '20261128060000', fotos: '20261128060000.0.1:136,102,840,198;20261121060000.0.0:128,656,64,84' };
    const navs = [];
    for (const n of ['e47', 'e47t2k3', 't0k1', 'a2', 'q0_renta_corta', 'q0_Renta', 'q0_' + 'a'.repeat(41), 'e', 't0p1;x', 't0k1c0', 'e47t2k3c12', 't0c1', 't0p1c0']) { await pedir({ 'X-Kindle-Horizontal': '1', 'X-Kindle-Vista': 'lectura', 'X-Kindle-Lectura': n }); navs.push(new URLSearchParams(enviados[enviados.length - 1].cuerpo).get('nav')); }
    const rf = await pedir({ 'X-Kindle-Horizontal': '1', 'X-Kindle-Vista': 'lectura' });
    ok(navs.join() === 'e47,e47t2k3,t0k1,a2,q0_renta_corta,,,,,t0k1c0,e47t2k3c12,,' && rf.headers.get('X-Lectura-Fotos') === respuesta.fotos, '4 · Worker (Revista): X-Kindle-Lectura acepta edición, pieza, texto completo (t<n>k<m>c<p>), archivo y búsqueda (solo a-z, 0-9 y _, hasta 40); de vuelta X-Lectura-Fotos');
    respuesta = Object.assign({}, respuesta, { fotos: '20261128060000.0.1:136,102,840,198;https://x' });
    ok(!(await pedir({ 'X-Kindle-Horizontal': '1', 'X-Kindle-Vista': 'lectura' })).headers.has('X-Lectura-Fotos'), '4 · Worker: unos huecos mal formados no pasan');
    const FOTO = 'https://kindle-pantalla.prueba.workers.dev/lectura/foto/', na0 = afuera.length, nf = enviados.length;
    respuesta = { ok: true, url: 'https://fotos.ejemplo.test/a.jpg' };
    const f1 = await W.fetch(new Request(FOTO + '20261128060000/0/1.jpg', { headers: { 'X-Kindle-Llave': L } })), ef = new URLSearchParams(enviados[nf].cuerpo), bf = Buffer.from(await f1.arrayBuffer());
    ok(f1.status === 200 && f1.headers.get('Content-Type') === 'image/jpeg' && bf.length === JPG.length && ef.get('op') === 'lectura_foto' && ef.get('tengo') === '20261128060000' && ef.get('t') === '0' && ef.get('i') === '1' && ef.get('llave') === L && afuera[na0] === 'https://fotos.ejemplo.test/a.jpg',
      '4 · Worker: GET /lectura/foto/<versión>/<tema>/<pieza>.jpg le pide la dirección al Hub (op «lectura_foto», con la llave) y baja la foto él');
    const malas = [];
    for (const u of ['http://127.0.0.1/x.jpg', 'https://user:pw@fotos.ejemplo.test/a.jpg', 'https://localhost/a.jpg', 'file:///etc/passwd', 'https://fotos.ejemplo.test:8080/a.jpg']) { respuesta = { ok: true, url: u }; malas.push((await W.fetch(new Request(FOTO + '20261128060000/0/1.jpg', { headers: { 'X-Kindle-Llave': L } }))).status); }
    respuesta = { ok: true, url: 'https://fotos.ejemplo.test/enorme.jpg' }; const f2 = await W.fetch(new Request(FOTO + '20261128060000/0/1.jpg', { headers: { 'X-Kindle-Llave': L } }));
    respuesta = { ok: true, url: 'https://fotos.ejemplo.test/no-es.jpg' }; const f3 = await W.fetch(new Request(FOTO + '20261128060000/0/1.jpg', { headers: { 'X-Kindle-Llave': L } }));
    respuesta = { ok: false, estado: 404, error: 'Esa foto no existe.' }; const f4 = await W.fetch(new Request(FOTO + '20261128060000/0/9.jpg', { headers: { 'X-Kindle-Llave': L } }));
    respuesta = { ok: true, url: 'https://fotos.ejemplo.test/a.jpg' };
    const nf2 = enviados.length, f5 = await W.fetch(new Request(FOTO + '20261128060000/0/1.jpg')), f6 = await W.fetch(new Request(FOTO + '../x/0/1.jpg', { headers: { 'X-Kindle-Llave': L } })), f7 = await W.fetch(new Request(FOTO + '20261128060000/0/1.jpg?url=https://otro.test/x.jpg', { headers: { 'X-Kindle-Llave': L } }));
    ok(malas.every(x => x === 404) && f2.status === 404 && f3.status === 404 && f4.status === 404 && f5.status === 401 && f6.status === 404 && afuera.slice(na0).every(u => u.startsWith('https://fotos.ejemplo.test/')) && !afuera.some(u => /otro\.test/.test(u)) && f7.status === 200 && enviados.length === nf2 + 1,
      '4 · Worker: no es un proxy abierto: solo la dirección que da el Hub, http(s) sin usuario, IP, localhost ni otro puerto; solo JPEG o PNG de hasta 3 MB; sin llave 401 (sin llamar al Hub) y lo que el Kindle ponga en la URL no cuenta');
    /* Ronda 9 · Lectura sin internet: GET /lectura/mapa (qué guardar) y GET /lectura/lote (varias páginas en un pedido) */
    { const MAPA = 'https://kindle-pantalla.prueba.workers.dev/lectura/mapa', LOTE = 'https://kindle-pantalla.prueba.workers.dev/lectura/lote?ancho=758&alto=1024', nm = enviados.length;
      respuesta = { ok: true, version: '20261128060000', n: 48, archivo: 2, otra: 'no pasa', ediciones: [{ n: 48, v: '20261128060000', temas: [[7, [0, 1, 3, 4, 5], [6, 0, 0, 2, 1]], [1, [0, 0]], [0, []]], fotos: [[0, 0], [0, 1]], url: 'https://x.test/a.jpg' },
        { n: 47, v: '../x', temas: [] }, { n: 46, v: '20261114060000', temas: [[2, [0, 1], 'x'], [1.5, [-1]]], fotos: [[0, 'https://x.test'], [1, 1]] }] };
      const m1 = await W.fetch(new Request(MAPA, { headers: { 'X-Kindle-Llave': L } })), jm = await m1.json(), em = new URLSearchParams(enviados[nm].cuerpo);
      ok(m1.status === 200 && jm.version === '20261128060000' && jm.n === 48 && jm.archivo === 2 && !('otra' in jm) && jm.ediciones.length === 2 && jm.ediciones[0].temas[0][2].join() === '6,0,0,2,1' && !('url' in jm.ediciones[0])
        && jm.ediciones[1].n === 46 && jm.ediciones[1].temas[0].length === 2 && jm.ediciones[1].temas[1].join() === '0,0' && JSON.stringify(jm.ediciones[1].fotos) === '[[1,1]]' && em.get('op') === 'lectura_mapa' && em.get('llave') === L && !String(enviados[nm].url).includes('kdl_'),
        '4 · Worker: GET /lectura/mapa pasa la llave al Hub en el cuerpo (op «lectura_mapa») y devuelve solo números y versiones de 14 cifras (una dirección o una versión rara no pasan)');
      const m2 = await W.fetch(new Request(MAPA));
      ok(m2.status === 401 && enviados.length === nm + 1, '4 · Worker: /lectura/mapa sin llave → 401 (sin llamar al Hub)');
      const P2 = Buffer.from('89504e470d0a1a0a' + '07'.repeat(20), 'hex');
      respuesta = { ok: true, lectura: '20261128060000', paginas: [{ nav: '', png: P2.toString('base64'), zonas: 'inicio:0,0,96,84;guardada:440,14,300,90', fotos: '' }, { nav: 't0p1', png: P2.toString('base64'), zonas: 'inicio:0,0,96,84;<x>', fotos: '20261128060000.0.1:136,102,840,198' },
        { nav: 'q0_x', png: P2.toString('base64') }, { nav: 't9p9', png: P2.toString('base64') }, { nav: 't0p2', png: Buffer.from('no es png').toString('base64') }] };
      const nl = enviados.length, l1 = await W.fetch(new Request(LOTE, { headers: { 'X-Kindle-Llave': L, 'X-Lectura-Navs': '-,t0p1,q0_x,t0p2,../x,-,t0p3' } })), bl = Buffer.from(await l1.arrayBuffer()), el = new URLSearchParams(enviados[nl].cuerpo);
      const piezas = []; let k = 6;
      while (k < bl.length) { const nl2 = bl.indexOf(10, k), cab = bl.slice(k, nl2).toString('utf8').split('\t'), n = Number(cab[4]); piezas.push({ cab, png: bl.slice(nl2 + 1, nl2 + 1 + n) }); k = nl2 + 1 + n; }
      ok(l1.status === 200 && l1.headers.get('Content-Type') === 'application/octet-stream' && bl.slice(0, 6).toString() === 'LOTE1\n' && el.get('op') === 'lectura_lote' && el.get('navs') === '-,t0p1,t0p2' && el.get('ancho') === '758' && el.get('llave') === L
        && piezas.length === 2 && piezas[0].cab.join('|') === '-|20261128060000|inicio:0,0,96,84;guardada:440,14,300,90||' + P2.length && piezas[1].cab.slice(0, 4).join('|') === 't0p1|20261128060000|inicio:0,0,96,84|20261128060000.0.1:136,102,840,198' && piezas.every(x => x.png.equals(P2)),
        '4 · Worker: GET /lectura/lote pide las páginas al Hub en UN pedido (op «lectura_lote», hasta 6, sin búsquedas) y devuelve «LOTE1» con cada PNG y su línea nav · versión · zonas · fotos (lo mal formado, lo no pedido y lo que no es PNG no pasan)');
      const l2 = await W.fetch(new Request(LOTE, { headers: { 'X-Kindle-Llave': L, 'X-Lectura-Navs': 'q0_x,../x' } })), l3 = await W.fetch(new Request(LOTE, { headers: { 'X-Lectura-Navs': 't0p0' } }));
      ok(l2.status === 400 && l3.status === 401 && enviados.length === nl + 1, '4 · Worker: un lote sin páginas válidas (400) o sin llave (401) ni llega al Hub');
    }
    /* #1170 T7 · Mis libros: la lista de SU carpeta y cada libro por partes; solo ids, la dirección la arma el Hub */
    { const BASE = 'https://kindle-pantalla.prueba.workers.dev/libros/', ID = 'A'.repeat(10) + 'b_c-' + '9'.repeat(14), nm = enviados.length;
      respuesta = { ok: true, carpeta: true, otra: 'no pasa', libros: [{ id: ID, n: 'Cien años.epub', b: 1234 }, { id: '../x', n: 'Malo.epub', b: 10 }, { id: ID + 'x', n: '../../etc.epub', b: 10 },
        { id: ID + 'y', n: '.oculto.pdf', b: 10 }, { id: ID + 'z', n: 'Libro.azw3', b: 10 }, { id: ID + 'w', n: 'Grande.pdf', b: 70 * 1024 * 1024 }, { id: ID + 'v', n: 'Bien.mobi', b: 5, url: 'https://x.test' }] };
      const m1 = await W.fetch(new Request(BASE + 'mios', { headers: { 'X-Kindle-Llave': L } })), jm = await m1.json(), em = new URLSearchParams(enviados[nm].cuerpo);
      ok(m1.status === 200 && jm.ok && jm.carpeta === true && !('otra' in jm) && JSON.stringify(jm.libros) === JSON.stringify([{ id: ID, n: 'Cien años.epub', b: 1234 }, { id: ID + 'v', n: 'Bien.mobi', b: 5 }])
        && em.get('op') === 'libros_mios' && em.get('llave') === L && !String(enviados[nm].url).includes('kdl_'),
        '4 · Worker (Mis libros): GET /libros/mios pasa la llave al Hub en el cuerpo y devuelve solo id, nombre limpio (.epub, .pdf o .mobi) y tamaño (un id raro, una ruta, un oculto, otro tipo, uno de más de 60 MB o una dirección no pasan)');
      const DATOS = Buffer.from('PK\u0003\u0004' + 'e'.repeat(60)), n1 = enviados.length;
      respuesta = { ok: true, desde: 20, total: 64, parte: DATOS.slice(20, 40).toString('base64'), url: 'https://x.test' };
      const p1 = await W.fetch(new Request(BASE + 'mio/' + ID, { headers: { 'X-Kindle-Llave': L, 'X-Libro-Desde': '20' } })), bp = Buffer.from(await p1.arrayBuffer()), ep = new URLSearchParams(enviados[n1].cuerpo);
      ok(p1.status === 200 && p1.headers.get('Content-Type') === 'application/octet-stream' && p1.headers.get('X-Libro-Desde') === '20' && p1.headers.get('X-Libro-Total') === '64' && bp.equals(DATOS.slice(20, 40))
        && ep.get('op') === 'libro_parte' && ep.get('libro') === ID && ep.get('desde') === '20' && ep.get('llave') === L && [...ep.keys()].sort().join() === 'desde,kpant,libro,llave,op',
        '4 · Worker (Mis libros): GET /libros/mio/<id> con X-Libro-Desde pide al Hub solo ese id y desde dónde (op «libro_parte»; nunca una dirección) y devuelve los bytes con X-Libro-Desde y X-Libro-Total');
      const n2 = enviados.length;
      const p2 = await W.fetch(new Request(BASE + 'mio/' + ID)), p3 = await W.fetch(new Request(BASE + 'mio/../x', { headers: { 'X-Kindle-Llave': L } })), p4 = await W.fetch(new Request(BASE + 'mio/' + ID, { headers: { 'X-Kindle-Llave': L, 'X-Libro-Desde': '-1' } }));
      const p5 = await W.fetch(new Request(BASE + 'mios')), p6 = await W.fetch(new Request(BASE + 'mio/' + ID, { method: 'POST', headers: { 'X-Kindle-Llave': L } }));
      ok(p2.status === 401 && p3.status === 404 && p4.status === 400 && p5.status === 401 && p6.status === 405 && enviados.length === n2, '4 · Worker (Mis libros): sin llave 401, un id con otra forma 404, un X-Libro-Desde raro 400 y sin GET 405, sin llamar al Hub');
      const malos = [];
      for (const r of [{ ok: true, desde: 0, total: 64, parte: DATOS.slice(20, 40).toString('base64') }, { ok: true, desde: 20, total: 30, parte: DATOS.slice(20, 40).toString('base64') }, { ok: true, desde: 20, total: 64, parte: '' },
        { ok: true, desde: 20, total: 64, parte: Buffer.alloc(2 * 1024 * 1024 + 1).toString('base64') }, { ok: false, estado: 404, error: 'Ese libro ya no está en tu carpeta.' }, { ok: false, estado: 415, error: 'No es un EPUB.' }]) {
        respuesta = r; malos.push((await W.fetch(new Request(BASE + 'mio/' + ID, { headers: { 'X-Kindle-Llave': L, 'X-Libro-Desde': '20' } }))).status);
      }
      ok(malos.join() === '502,502,502,502,404,415', '4 · Worker (Mis libros): una parte que no es la pedida, más larga que el libro, vacía o de más de 2 MB no pasa (502); los errores del Hub llegan con su código (' + malos.join() + ')');
    }
    }
  }

  /* 5 · El libro instalador */
  const base = path.join(KO, 'instalar-koreader-spacio.sh');
  let arm = 0; try { cp.execFileSync(process.execPath, [path.join(KO, 'armar-instalador-koreader.js'), '--revisar'], { stdio: 'pipe' }); } catch (e) { arm = 1; }
  ok(!arm, '5 · instalar-koreader-spacio.sh está al día (si no: node kindle/koreader/armar-instalador-koreader.js)');
  const ins = fs.existsSync(base) ? leer(base) : '';
  let sx = ''; try { cp.execFileSync('sh', ['-n', base], { stdio: 'pipe' }); } catch (e) { sx = String(e.stderr || e.message).trim(); }
  ok(!sx && /^# Name: Instalar Tablero en KOReader$/m.test(ins) && !/kdl_[a-f0-9]{64}/.test(ins), '5 · es un libro («# Name: Instalar Tablero en KOReader»), shell válido y sin llaves' + (sx ? ': ' + sx : ''));
  const shSolo = ins.replace(/<<'FIN_TABLERO_KOREADER'\n[\s\S]*?\nFIN_TABLERO_KOREADER\n/g, '\n');   // sin el Lua de adentro
  ok(!/\bbash\b|\[\[|<<<|\bdeclare\b/.test(shSolo), '5 · sin cosas de bash (el Kindle tiene el sh de busybox)');
  const shIns = shSolo.replace(/<<'FIN_(TABLERO|MENU|PANTALLA)_SPACIO'\n[\s\S]*?\nFIN_(TABLERO|MENU|PANTALLA)_SPACIO\n/g, '\n');
  /* 29-nov, actualización automática: el libro lleva también pantalla.sh (todo el paquete de su versión) y escribe ota.estado; pantalla.conf nunca. */
  ok(!/pantalla\.conf"? *>|mntroot/.test(shIns) && /mv "\$EXT\/bin\/pantalla\.sh\.nuevo" "\$EXT\/bin\/pantalla\.sh"/.test(shIns) && /> "\$EXT\/config\/ota\.estado"/.test(shIns) && /echo 1 > "\$EXT\/config\/koreader\.auto"/.test(shIns) && /SILENCIO=1 "\$EXT\/bin\/tablero\.sh" arranque_si/.test(shIns) && /SILENCIO=1 "\$EXT\/bin\/tablero\.sh" encender/.test(shIns),
    '5 · deja KOReader como pantalla por defecto (koreader.auto, arranque al prender y el vigilante nuevo, sin escribir encima), pone pantalla.sh y la versión de la actualización automática, y no toca pantalla.conf');
  const tsh = leer(path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio', 'bin', 'tablero.sh'));
  ok(ins.indexOf(tsh.replace(/\n$/, '')) >= 0 && ins.indexOf(leer(path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio', 'menu.json')).replace(/\n$/, '')) >= 0, '5 · lleva el tablero.sh y el menú de KUAL de hoy, tal cual');
  { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tablero-ins-'));
    fs.mkdirSync(path.join(tmp, 'koreader', 'plugins', 'tablero.koplugin'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'koreader', 'plugins', 'tablero.koplugin', 'viejo.lua'), 'viejo');
    const copia = ins.replace(/^OUT=\/mnt\/us\//m, 'OUT=' + tmp + '/').replace(/^KO=\/mnt\/us\//m, 'KO=' + tmp + '/').replace(/^EXT=\/mnt\/us\//m, 'EXT=' + tmp + '/');
    fs.writeFileSync(path.join(tmp, 'i.sh'), copia);
    let out = ''; try { out = cp.execFileSync('sh', [path.join(tmp, 'i.sh')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { out = String(e.stdout || e.message); }
    const dest = path.join(tmp, 'koreader', 'plugins', 'tablero.koplugin'), puestos = fs.existsSync(dest) ? fs.readdirSync(dest).sort() : [];
    const iguales = puestos.join() === luas.join() && luas.every(f => leer(path.join(dest, f)) === fuente[f]);
    ok(iguales && /LISTO/.test(out) && /Falta la llave/.test(out), '5 · corrido en una carpeta de mentira: instala exactamente el complemento (sin restos de la versión vieja) y avisa si falta la llave');
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  /* #1170 T3 · El instalador único (kindle/instalar-el-tablero.sh): un solo libro con el complemento y la extensión entera,
     sin llaves; deja pantalla.conf sin llave si no había y NUNCA toca uno que ya existe. */
  { const UNI = path.join(RAIZ, 'kindle', 'instalar-el-tablero.sh');
    let au = 0; try { cp.execFileSync(process.execPath, [path.join(RAIZ, 'kindle', 'koreader', 'armar-instalador-unico.js'), '--revisar'], { stdio: 'pipe' }); } catch (e) { au = 1; }
    ok(!au, '5 · instalar-el-tablero.sh está al día (si no: node kindle/koreader/armar-instalador-unico.js)');
    const u = fs.existsSync(UNI) ? leer(UNI) : '';
    let sxu = ''; try { cp.execFileSync('sh', ['-n', UNI], { stdio: 'pipe' }); } catch (e) { sxu = String(e.stderr || e.message).trim(); }
    const uSh = u.replace(/<<'(FIN_[A-Z_]+)'\n[\s\S]*?\n\1\n/g, '\n');
    ok(!sxu && /^# Name: Instalar el Tablero$/m.test(u) && !/kdl_[a-f0-9]{8,}/.test(u) && !/\bbash\b|\[\[|<<<|\bdeclare\b/.test(uSh), '5 · instalador único: un libro («# Name: Instalar el Tablero»), shell de busybox válido y sin llaves' + (sxu ? ': ' + sxu : ''));
    const extDe = f => leer(path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio', f)).replace(/\n$/, '');
    ok(['config.xml', 'menu.json', 'bin/tablero.sh', 'bin/pantalla.sh', 'config/pantalla.conf.ejemplo'].every(f => u.indexOf(extDe(f)) >= 0) && luas.every(f => u.indexOf(fuente[f].replace(/\n$/, '')) >= 0),
      '5 · instalador único: lleva cada archivo del complemento y la extensión de KUAL entera (config.xml, menú, tablero.sh, pantalla.sh y pantalla.conf sin llave), tal cual');
    const correrEn = (tmp, conf) => {
      fs.mkdirSync(path.join(tmp, 'koreader', 'plugins', 'tablero.koplugin'), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'koreader', 'plugins', 'tablero.koplugin', 'viejo.lua'), 'viejo');
      if (conf) { fs.mkdirSync(path.join(tmp, 'extensions', 'pantalla-spacio', 'config'), { recursive: true }); fs.writeFileSync(path.join(tmp, 'extensions', 'pantalla-spacio', 'config', 'pantalla.conf'), conf); }
      fs.writeFileSync(path.join(tmp, 'i.sh'), u.replace(/^OUT=\/mnt\/us\//m, 'OUT=' + tmp + '/').replace(/^KO=\/mnt\/us\//m, 'KO=' + tmp + '/').replace(/^EXT=\/mnt\/us\//m, 'EXT=' + tmp + '/'));
      try { return cp.execFileSync('sh', [path.join(tmp, 'i.sh')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30000 }); } catch (e) { return String(e.stdout || e.message); }
    };
    const t1 = fs.mkdtempSync(path.join(os.tmpdir(), 'tablero-uni-')), o1 = correrEn(t1, null), e1 = path.join(t1, 'extensions', 'pantalla-spacio');
    const plug1 = path.join(t1, 'koreader', 'plugins', 'tablero.koplugin'), puestos1 = fs.existsSync(plug1) ? fs.readdirSync(plug1).sort() : [];
    const conf1 = fs.existsSync(path.join(e1, 'config', 'pantalla.conf')) ? leer(path.join(e1, 'config', 'pantalla.conf')) : '';
    ok(puestos1.join() === luas.join() && luas.every(f => leer(path.join(plug1, f)) === fuente[f]) && ['config.xml', 'menu.json', 'bin/tablero.sh', 'bin/pantalla.sh'].every(f => fs.existsSync(path.join(e1, f)) && leer(path.join(e1, f)).replace(/\n$/, '') === extDe(f))
      && /^PUENTE=https:\/\/[^\n]+\/$/m.test(conf1) && /^LLAVE=$/m.test(conf1) && fs.existsSync(path.join(e1, 'config', 'koreader.auto')) && /^version=\d+$/m.test(fs.existsSync(path.join(e1, 'config', 'ota.estado')) ? leer(path.join(e1, 'config', 'ota.estado')) : '')
      && /LISTO/.test(o1) && /código de 6 dígitos/.test(o1) && /Ajustes > Kindle/.test(o1),
      '5 · instalador único en un Kindle sin nada: pone el complemento exacto, la extensión entera, pantalla.conf con PUENTE y sin llave, KOReader al prender y la versión, y dice cómo aprobar el código');
    const CONF = 'PUENTE=https://otro.prueba.workers.dev/\nLLAVE=kdl_' + '0'.repeat(64) + '\nTABLERO_MIN=7\n';
    const t2 = fs.mkdtempSync(path.join(os.tmpdir(), 'tablero-uni-')), o2 = correrEn(t2, CONF);
    ok(leer(path.join(t2, 'extensions', 'pantalla-spacio', 'config', 'pantalla.conf')) === CONF && /ya estaba aprobado/.test(o2) && !o2.includes('kdl_'),
      '5 · instalador único en un Kindle que ya tenía llave: pantalla.conf queda igual (la llave se conserva) y no la muestra');
    /* #1170 · Sin KUAL (WinterBreak2): sin KOReader, el libro se lo pide a KPM; si KPM no está o no puede, no toca nada y dice el comando. */
    const conKpm = (tmp, kpm) => {
      const k = path.join(tmp, 'kpm');
      if (kpm) { fs.writeFileSync(k, kpm); fs.chmodSync(k, 0o755); }
      fs.writeFileSync(path.join(tmp, 'i.sh'), u.replace(/^OUT=\/mnt\/us\//m, 'OUT=' + tmp + '/').replace(/^KO=\/mnt\/us\//m, 'KO=' + tmp + '/').replace(/^EXT=\/mnt\/us\//m, 'EXT=' + tmp + '/')
        .replace(/^KPM=\/var\/local\/kmc\/bin\/kpm$/m, 'KPM=' + k).replace(/^KPMLOG=\/mnt\/us\//m, 'KPMLOG=' + tmp + '/'));
      try { return cp.execFileSync('sh', [path.join(tmp, 'i.sh')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30000 }); } catch (e) { return String(e.stdout || e.message); }
    };
    const t3 = fs.mkdtempSync(path.join(os.tmpdir(), 'tablero-uni-')), o3 = conKpm(t3, null);
    ok(/Copia la carpeta koreader del paquete a la carpeta principal del Kindle y vuelve a abrir este libro\./.test(o3) && !/;kpm/.test(o3) && !fs.existsSync(path.join(t3, 'extensions')) && !fs.existsSync(path.join(t3, 'koreader')),
      '5 · instalador único sin KOReader y sin KPM (Kindle viejo): no instala nada y dice que copie la carpeta koreader del paquete');
    const t4 = fs.mkdtempSync(path.join(os.tmpdir(), 'tablero-uni-')), KO4 = path.join(t4, 'koreader');
    const o4 = conKpm(t4, '#!/bin/sh\necho "$*" >> "' + t4 + '/kpm-llamadas"\n[ "$2" = install ] && [ "$3" = koreader ] && mkdir -p "' + KO4 + '/plugins" && echo "Installed koreader"\nexit 0\n');
    const llamadas = fs.existsSync(path.join(t4, 'kpm-llamadas')) ? leer(path.join(t4, 'kpm-llamadas')).trim().split('\n') : [], plug4 = path.join(KO4, 'plugins', 'tablero.koplugin');
    ok(llamadas.join('|') === '-y update|-y install koreader' && /KOReader: listo\./.test(o4) && /LISTO/.test(o4) && fs.existsSync(path.join(plug4, 'main.lua')) && fs.existsSync(path.join(t4, 'extensions', 'pantalla-spacio', 'bin', 'tablero.sh'))
      && /Installed koreader/.test(fs.existsSync(path.join(t4, 'instalar-el-tablero-kpm.txt')) ? leer(path.join(t4, 'instalar-el-tablero-kpm.txt')) : ''),
      '5 · instalador único sin KOReader y con KPM: lo instala con «kpm -y update» y «kpm -y install koreader» (lo que dice KPM queda en instalar-el-tablero-kpm.txt) y sigue con todo');
    const t5 = fs.mkdtempSync(path.join(os.tmpdir(), 'tablero-uni-')), o5 = conKpm(t5, '#!/bin/sh\necho "No network"\nexit 1\n');
    ok(/KPM no pudo instalar KOReader/.test(o5) && /Escribe ;kpm install koreader/.test(o5) && !fs.existsSync(path.join(t5, 'extensions')) && !fs.existsSync(path.join(t5, 'koreader')),
      '5 · instalador único con KPM que no puede (sin wifi): no toca nada y dice el comando para la búsqueda');
    /* Kindle viejo: KOReader ya copiado como carpeta → nunca llama a KPM (aunque exista) y sigue con todo. */
    const t6 = fs.mkdtempSync(path.join(os.tmpdir(), 'tablero-uni-'));
    fs.mkdirSync(path.join(t6, 'koreader', 'plugins'), { recursive: true });
    const o6 = conKpm(t6, '#!/bin/sh\necho "$*" >> "' + t6 + '/kpm-llamadas"\nexit 0\n');
    ok(!fs.existsSync(path.join(t6, 'kpm-llamadas')) && /LISTO/.test(o6) && fs.existsSync(path.join(t6, 'koreader', 'plugins', 'tablero.koplugin', 'main.lua')) && fs.existsSync(path.join(t6, 'extensions', 'pantalla-spacio', 'bin', 'tablero.sh')),
      '5 · instalador único con KOReader ya copiado como carpeta: no llama a KPM y pone todo');
    fs.rmSync(t6, { recursive: true, force: true });
    const comentariosFuera = uSh.split('\n').filter(l => !/^\s*#/.test(l)).join('\n');
    ok(!/KUAL|MRPI|mrinstaller|\/extensions\/kual/i.test(comentariosFuera) && /no necesita KUAL/.test(u) && /KOReader de tu biblioteca/.test(u),
      '5 · instalador único sin KUAL ni MRPI: no los usa ni los menciona en lo que dice (KOReader se abre solo o desde su libro)');
    /* 9-dic-2026 · El Kindle corre solo los primeros 400 KB de un libro .sh (Juan: «line 8141: syntax error: unexpected end of
       file (expecting "fi")», justo en el byte 409 600). La cabecera corta busca el archivo entero en disco y corre su cuerpo. */
    { const KB400 = 409600, tc = fs.mkdtempSync(path.join(os.tmpdir(), 'tablero-400-'));
      correrEn(tc, null); fs.rmSync(path.join(tc, 'koreader', 'plugins', 'tablero.koplugin'), { recursive: true, force: true });
      fs.mkdirSync(path.join(tc, 'koreader', 'plugins', 'tablero.koplugin'), { recursive: true });
      fs.writeFileSync(path.join(tc, 'koreader', 'plugins', 'tablero.koplugin', 'viejo.lua'), 'viejo');
      const entero = path.join(tc, 'i.sh'), base = leer(entero).replace(/^LIBRO_EN_DISCO=\/mnt\/us\/documents\/instalar-el-tablero\.sh$/m, 'LIBRO_EN_DISCO=' + entero);
      fs.writeFileSync(entero, base);
      const cortar = (f) => { fs.writeFileSync(f, Buffer.from(base).subarray(0, KB400)); return f; };
      const correr = (f) => { try { return cp.execFileSync('sh', [f], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30000 }); } catch (e) { return String(e.stdout || '') + String(e.stderr || e.message); } };
      const cab = Buffer.from(u).indexOf('\n# ===== CUERPO DEL INSTALADOR =====\n');
      ok(Buffer.byteLength(u) > KB400 ? cab > 0 && cab < 16 * 1024 : cab > 0, '5 · instalador único: la cabecera que corre el Kindle pesa menos de 16 KB (' + cab + ' bytes) y el cuerpo va después');
      const oC = correr(cortar(path.join(tc, 'cortado.sh')));
      ok(/LISTO/.test(oC) && fs.existsSync(path.join(tc, 'koreader', 'plugins', 'tablero.koplugin', 'main.lua')) && !fs.existsSync(path.join(tc, 'koreader', 'plugins', 'tablero.koplugin', 'viejo.lua')) && !/syntax error|Syntax error/.test(oC),
        '5 · instalador único: si el Kindle lo corre cortado en 400 KB, la cabecera saca el cuerpo del archivo entero en disco y pone todo');
      fs.writeFileSync(path.join(tc, 'koreader', 'plugins', 'tablero.koplugin', 'viejo.lua'), 'viejo');
      cortar(entero); const oI = correr(path.join(tc, 'cortado.sh'));
      ok(/llegó incompleto y no toqué nada/.test(oI) && /expulsa el Kindle/.test(oI) && fs.existsSync(path.join(tc, 'koreader', 'plugins', 'tablero.koplugin', 'viejo.lua')),
        '5 · instalador único copiado a medias (sin su última línea): no toca nada y dice que lo copie otra vez y expulse el Kindle');
      fs.rmSync(tc, { recursive: true, force: true }); }
    for (const t of [t1, t2, t3, t4, t5]) fs.rmSync(t, { recursive: true, force: true });
    /* #1170 · El paquete para un Kindle nuevo (kindle/koreader/armar-paquete-kindle.js): README + el libro + WinterBreak2 (de afuera, nunca en el repo) */
    { const P = require(path.join(RAIZ, 'kindle', 'koreader', 'armar-paquete-kindle.js')), tp = fs.mkdtempSync(path.join(os.tmpdir(), 'tablero-paq-'));
      const wb2 = path.join(tp, 'wb2.zip'); fs.writeFileSync(wb2, P.escribirZip([{ nombre: 'winterbreak2/dialoger.html', datos: Buffer.from('<html>wb2 de prueba</html>') }]));
      const r = P.armar({ salida: path.join(tp, 'sal'), wb2 }), raiz = r.raiz, rd = leer(path.join(raiz, 'README-PRIMERO.txt'));
      const enZip = P.leerZip(fs.readFileSync(r.zip)), nombres = enZip.map(x => x.nombre).sort();
      const pasos = ['1. Copia todo con el cable', '2. Libera el Kindle (WinterBreak2)', '3. Reinicia el Kindle', '4. Abre el libro «Instalar el Tablero»', '5. Aprueba el código'].map(x => rd.indexOf(x));
      ok(r.wb2 && nombres.join() === 'README-PRIMERO.txt,documents/instalar-el-tablero.sh,winterbreak2/dialoger.html' && leer(path.join(raiz, 'documents', 'instalar-el-tablero.sh')) === u
        && enZip.find(x => x.nombre === 'documents/instalar-el-tablero.sh').datos.toString('utf8') === u && pasos.every((x, i) => x >= 0 && (!i || x > pasos[i - 1]))
        && /penguins184\.xyz\/wb2/.test(rd) && /Navegador experimental/.test(rd) && /;kpm install koreader/.test(rd) && /Ajustes > Kindle/.test(rd) && !/KUAL|MRPI/.test(rd) && !/FALTA WINTERBREAK2/.test(rd)
        && !/kdl_|@|\+\d{6,}/.test(rd) && !/kdl_[a-f0-9]{8,}/.test(u),
        '5 · paquete para un Kindle nuevo: carpeta y .zip con README-PRIMERO.txt (los 5 pasos en orden), documents/instalar-el-tablero.sh (el de hoy) y winterbreak2/; sin llaves, correos ni KUAL');
      const malo = (l) => { const z = path.join(tp, 'malo.zip'); fs.writeFileSync(z, P.escribirZip(l)); try { P.armar({ salida: path.join(tp, 'sal2'), wb2: z }); return false; } catch (e) { return true; } };
      ok(malo([{ nombre: 'winterbreak2/../../x.sh', datos: Buffer.from('x') }]) && malo([{ nombre: 'documents/otro.sh', datos: Buffer.from('x') }]) && malo([{ nombre: '/etc/x', datos: Buffer.from('x') }]) && malo([]),
        '5 · paquete: un wb2.zip con «..», una ruta absoluta, algo fuera de winterbreak2/ o vacío no se usa');
      const r2 = P.armar({ salida: path.join(tp, 'sal3'), sinRed: true }), rd2 = leer(path.join(r2.raiz, 'README-PRIMERO.txt'));
      ok(!r2.wb2 && !fs.existsSync(path.join(r2.raiz, 'winterbreak2')) && /FALTA WINTERBREAK2/.test(rd2) && rd2.includes(P.WB2_URL) && /kindlemodding\.org/.test(rd2), '5 · paquete sin red: sin winterbreak2/ y el README dice de dónde bajarlo (la release oficial)');
      let enRepo = ''; try { enRepo = cp.execFileSync('git', ['ls-files'], { cwd: RAIZ, encoding: 'utf8' }); } catch (e) { enRepo = ''; }
      ok(!/(^|\/)winterbreak2\/|wb2\.zip/m.test(enRepo) && !fs.existsSync(path.join(RAIZ, 'kindle', 'winterbreak2')), '5 · los archivos de WinterBreak2 (de terceros) no están en el repo');
      fs.rmSync(tp, { recursive: true, force: true }); }
    /* Kindle viejo (2-dic-2026): KUAL › Pantalla Spacio › Instalar el Tablero corre el mismo libro (tablero.sh instalar). */
    { const menu = JSON.parse(leer(path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio', 'menu.json'))).items[0].items;
      const it = menu.find(x => x.name === 'Instalar el Tablero');
      const ti = fs.mkdtempSync(path.join(os.tmpdir(), 'tablero-ins-')), ei = path.join(ti, 'extensions', 'pantalla-spacio');
      fs.mkdirSync(path.join(ei, 'bin'), { recursive: true }); fs.mkdirSync(path.join(ti, 'documents'));
      fs.copyFileSync(path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio', 'bin', 'tablero.sh'), path.join(ei, 'bin', 'tablero.sh'));
      const correr = () => { try { return { c: 0, o: cp.execFileSync('sh', [path.join(ei, 'bin', 'tablero.sh'), 'instalar'], { encoding: 'utf8', env: Object.assign({}, process.env, { SILENCIO: '1' }), stdio: ['ignore', 'pipe', 'pipe'], timeout: 30000 }) }; } catch (e) { return { c: e.status || 1, o: String(e.stdout || '') }; } };
      const regI = () => { const f = path.join(ei, 'cache', 'registro.txt'); return fs.existsSync(f) ? leer(f) : ''; };
      const r0 = correr(), reg0 = regI();
      fs.writeFileSync(path.join(ti, 'documents', 'instalar-el-tablero.sh'), 'echo "== Instalar el Tablero =="\necho "NO: falta KOReader y no toqué nada."\necho "Copia la carpeta koreader del paquete a la carpeta principal del Kindle y vuelve a abrir este libro."\n');
      const r1 = correr(), reg1 = regI();
      fs.writeFileSync(path.join(ti, 'documents', 'instalar-el-tablero.sh'), 'echo "== Instalar el Tablero =="\necho "LISTO. Ahora:"\ntouch "' + ti + '/corrio"\n');
      const r2 = correr(), reg2 = regI();
      ok(it && it.action === 'bin/tablero.sh' && it.params === 'instalar' && r0.c === 1 && /Falta documents\/instalar-el-tablero\.sh/.test(reg0)
        && r1.c === 1 && /No se pudo: falta KOReader/.test(reg1) && r2.c === 0 && fs.existsSync(path.join(ti, 'corrio')) && /Tablero instalado\. KOReader se abre solo y muestra un código\./.test(reg2),
        '5 · Kindle viejo: KUAL › Pantalla Spacio › Instalar el Tablero corre documents/instalar-el-tablero.sh y dice abajo cómo salió (sin el libro, con KOReader faltante y listo)');
      fs.rmSync(ti, { recursive: true, force: true }); }
    /* Decisión 008 · Certificados: toda bajada de tablero.sh y pantalla.sh pasa por traer (con --cacert), nunca -k. */
    { const sinCom = t => t.split('\n').filter(l => !/^\s*#/.test(l)).join('\n');
      const malos = [];
      for (const f of ['tablero.sh', 'pantalla.sh']) {
        const t = sinCom(leer(path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio', 'bin', f)));
        const curls = t.split('\n').filter(l => /(^|[\s;(|&$])curl\s/.test(l));
        if (curls.length !== 1 || !/^\s*if \[ -n "\$CA" \]; then curl --cacert "\$CA" "\$@"; else curl "\$@"; fi$/.test(curls[0])) malos.push(f + ': curl fuera de traer');
        if (/(^|\s)(-k|--insecure)(\s|$)/m.test(t)) malos.push(f + ': -k/--insecure');
        if (!/traer\(\) \{/.test(t) || !/"\$RAIZ\/koreader\/data\/ca-bundle\.crt" "\$DIR\/config\/cacert\.pem"/.test(t)) malos.push(f + ': sin elegir_ca');
      }
      ok(!malos.length, '5 · decisión 008: tablero.sh y pantalla.sh bajan todo por traer (con --cacert) y nunca apagan la revisión de certificados' + (malos.length ? ': ' + malos.join('; ') : ''));
      const tc = fs.mkdtempSync(path.join(os.tmpdir(), 'tablero-ca-')), ec = path.join(tc, 'extensions', 'pantalla-spacio');
      fs.mkdirSync(path.join(ec, 'bin'), { recursive: true }); fs.mkdirSync(path.join(ec, 'config'), { recursive: true });
      fs.copyFileSync(path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio', 'bin', 'tablero.sh'), path.join(ec, 'bin', 'tablero.sh'));
      const ca = () => { try { return cp.execFileSync('sh', [path.join(ec, 'bin', 'tablero.sh'), 'ca'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 10000 }).trim(); } catch (e) { return 'FALLA'; } };
      const raiz = fs.realpathSync(tc), c0 = ca();
      fs.writeFileSync(path.join(ec, 'config', 'cacert.pem'), 'x'); const c1 = ca();
      fs.mkdirSync(path.join(tc, 'koreader', 'data'), { recursive: true }); fs.writeFileSync(path.join(tc, 'koreader', 'data', 'ca-bundle.crt'), 'x');
      fs.writeFileSync(path.join(ec, 'config', 'pantalla.conf'), 'CA=/no/existe.pem\n'); const c2 = ca();
      fs.writeFileSync(path.join(tc, 'otro.pem'), 'x'); fs.writeFileSync(path.join(ec, 'config', 'pantalla.conf'), 'CA=' + path.join(raiz, 'otro.pem') + '\n'); const c3 = ca();
      ok(c0 === 'ca sistema' && c1 === 'ca ' + path.join(raiz, 'extensions', 'pantalla-spacio', 'config', 'cacert.pem') && c2 === 'ca ' + path.join(raiz, 'koreader', 'data', 'ca-bundle.crt') && c3 === 'ca ' + path.join(raiz, 'otro.pem'),
        '5 · decisión 008: el paquete de certificados es el de CA= (si existe), si no el de KOReader, si no config/cacert.pem; sin ninguno, el del sistema (' + [c0, c1, c2, c3].map(x => x.replace(raiz, '…')).join(' · ') + ')');
      /* Juan, 4-dic-2026 («no actualiza, código 000»): el Kindle viejo necesita GlobalSign Root CA (la cadena de Cloudflare va
         por «GTS Root R1 firmada por GlobalSign»), que ya no está en los paquetes de hoy. Va escrita en los dos .sh, igual y
         con su huella; curl recibe cache/ca-spacio.pem = el paquete elegido + esa raíz. */
      const raizDe = f => (/raiz_globalsign\(\) \{\n\tcat <<'PEM'\n(-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----)\nPEM\n\}/.exec(leer(path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio', 'bin', f))) || [])[1] || '';
      const rt = raizDe('tablero.sh'), rp = raizDe('pantalla.sh');
      let huellaR = ''; try { huellaR = new (require('crypto').X509Certificate)(rt).fingerprint256; } catch (e) { huellaR = 'mala'; }
      ok(rt && rt === rp && huellaR === 'EB:D4:10:40:E4:BB:3E:C7:42:C9:E3:81:D3:1E:F2:A4:1A:48:B6:68:5C:96:E7:CE:F3:C1:DF:6C:D4:33:1C:99',
        '5 · decisión 008: tablero.sh y pantalla.sh traen la misma raíz GlobalSign Root CA, con su huella SHA-256 (' + huellaR.slice(0, 11) + '…)');
      const corre = (...a) => { try { return cp.execFileSync('sh', [path.join(ec, 'bin', 'tablero.sh')].concat(a), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 10000 }).trim(); } catch (e) { return 'FALLA'; } };
      fs.writeFileSync(path.join(tc, 'otro.pem'), '-----BEGIN CERTIFICATE-----\nPAQUETE\n-----END CERTIFICATE-----\n');
      const usado = corre('ca_usado'), junto = path.join(raiz, 'extensions', 'pantalla-spacio', 'cache', 'ca-spacio.pem'), tj = fs.existsSync(junto) ? leer(junto) : '';
      ok(usado === 'ca_usado ' + junto && tj.startsWith('-----BEGIN CERTIFICATE-----\nPAQUETE\n') && tj.includes(rt),
        '5 · decisión 008: curl recibe cache/ca-spacio.pem, el paquete elegido con la raíz GlobalSign al final');
      const p0 = corre('porque', '0', '503'), p6 = corre('porque', '6', '000'), p60 = corre('porque', '60', '000');
      const p28 = corre('porque', '28', '000'), p99 = corre('porque', '99', '');
      ok(p0 === 'código 503' && /^no se encuentra el servidor: revisa el wifi \(error 6 de curl\)$/.test(p6) && /(no confía en el certificado|la fecha del Kindle está mal).*error 60 de curl/.test(p60)
        && ![p6, p60, p28, p99].some(t => /000/.test(t)) && /error 99 de curl/.test(p99),
        '5 · el «código 000» ya no sale nunca (Juan, 5-dic-2026): dice si es el wifi, la conexión, la demora, el certificado o la fecha del Kindle, con el error de curl');
      fs.rmSync(tc, { recursive: true, force: true }); }
    /* Kindle viejo · el paquete (kindle/koreader/armar-paquete-kindle-viejo.js), con fuentes de mentira (file://) */
    if (hay('curl') && hay('tar') && hay('xz')) {
      const V = require(path.join(RAIZ, 'kindle', 'koreader', 'armar-paquete-kindle-viejo.js')), P = require(path.join(RAIZ, 'kindle', 'koreader', 'armar-paquete-kindle.js'));
      const tv = fs.mkdtempSync(path.join(os.tmpdir(), 'tablero-viejo-')), src = path.join(tv, 'src'); fs.mkdirSync(src);
      const shaDe = b => require('crypto').createHash('sha256').update(b).digest('hex');
      const jbsh = '#!/bin/sh\n# $Id: 5.4-install.sh 19298 NiLuJe $\nkh_eips_string="**** JAILBREAK ****"\n';
      const jbzip = (cambiar) => { const l = V.JB_ARCHIVOS.concat([V.JB_BIN]).map(f => ({ nombre: f, datos: Buffer.from(f === 'jb.sh' ? jbsh : f) })); if (cambiar) cambiar(l); return P.escribirZip(l); };
      const elf = (flags) => { const b = Buffer.alloc(64); b.writeUInt32BE(0x7f454c46, 0); b.writeUInt16LE(40, 18); b.writeUInt32LE(flags, 36); return b; };
      const azw2 = P.escribirZip([{ nombre: 'META-INF/MANIFEST.MF', datos: Buffer.from('Manifest-Version: 1.0\nSDK-Specification-Version: 2.0\nMain-Class: com.mobileread.ixtab.kindlelauncher.KualKindlet\n') }]);
      fs.mkdirSync(path.join(src, 'kual')); fs.writeFileSync(path.join(src, 'kual', 'KUAL-KDK-2.0.azw2'), azw2); fs.writeFileSync(path.join(src, 'kual', 'README.txt'), 'kual');
      cp.execFileSync('tar', ['-cJf', path.join(src, 'kual.tar.xz'), '-C', path.join(src, 'kual'), 'KUAL-KDK-2.0.azw2', 'README.txt']);
      const mrpi = P.escribirZip([{ nombre: 'VERSION', datos: Buffer.from('1.7') }].concat(['bin/mrinstaller.sh', 'config.xml', 'menu.json', 'data/mrpi-K5.tar.gz'].map(f => ({ nombre: 'extensions/MRInstaller/' + f, datos: Buffer.from(f) }))).concat([{ nombre: 'mrpackages/', datos: null }]));
      const ko = (flags, extra) => P.escribirZip(['koreader/reader.lua', 'koreader/koreader.sh', 'koreader/data/ca-bundle.crt', 'koreader/plugins/x.koplugin/main.lua', 'extensions/koreader/menu.json', 'extensions/koreader/config.xml'].map(f => ({ nombre: f, datos: Buffer.from(f) }))
        .concat([{ nombre: 'koreader/luajit', datos: elf(flags), ejecutable: true }]).concat(extra || []));
      const pem = Buffer.from('## Bundle\n' + '-----BEGIN CERTIFICATE-----\nAA\n-----END CERTIFICATE-----\n'.repeat(120));
      const fuente = (id, archivo, buf, conSuma) => { fs.writeFileSync(path.join(src, archivo), buf); const f = { id, archivo, url: 'file://' + path.join(src, archivo), min: 10, max: 10 * 1024 * 1024 };
        if (conSuma) { fs.writeFileSync(path.join(src, archivo + '.sha256'), shaDe(buf) + '  ' + archivo + '\n'); f.suma = f.url + '.sha256'; } else f.sha256 = shaDe(buf); return f; };
      const base = () => [fuente('jailbreak', 'jb.zip', jbzip()), fuente('kual', 'kual.tar.xz', fs.readFileSync(path.join(src, 'kual.tar.xz'))),
        fuente('mrpi', 'mrpi.zip', mrpi), fuente('koreader', 'ko.zip', ko(0x5000200)), fuente('cacert', 'cacert.pem', pem, true)];
      let r = null, err = ''; try { r = V.armar({ salida: path.join(tv, 'sal'), descargas: path.join(tv, 'd'), fuentes: base() }); } catch (e) { err = e.message; }
      const lista = r ? r.archivos.slice().sort() : [], lee = r ? leer(path.join(r.raiz, 'LEEME-PRIMERO.txt')) : '';
      const pasos = ['1. Copia la liberación', '2. Libéralo', '3. Copia el resto', '4. Abre KUAL > Pantalla Spacio > Instalar el Tablero', '5. Aprueba el código como «De familia»'].map(x => lee.indexOf(x));
      const enZip = r ? P.leerZip(fs.readFileSync(r.zip), { archivos: 5000, total: 300 * 1024 * 1024 }).map(x => x.nombre).sort() : [];
      const conf = r ? leer(path.join(r.raiz, '3-copiar', 'extensions', 'pantalla-spacio', 'config', 'pantalla.conf')) : '';
      const esperados = ['LEEME-PRIMERO.txt', '1-liberar/' + V.JB_BIN, '1-liberar/jb.sh', '1-liberar/bridge.sh', '1-liberar/developer.keystore', '1-liberar/gandalf', '3-copiar/documents/KUAL-KDK-2.0.azw2', '3-copiar/documents/instalar-el-tablero.sh', '3-copiar/extensions/MRInstaller/bin/mrinstaller.sh',
        '3-copiar/extensions/koreader/menu.json', '3-copiar/extensions/pantalla-spacio/bin/tablero.sh', '3-copiar/extensions/pantalla-spacio/menu.json', '3-copiar/extensions/pantalla-spacio/config.xml',
        '3-copiar/extensions/pantalla-spacio/config/pantalla.conf', '3-copiar/extensions/pantalla-spacio/config/cacert.pem', '3-copiar/koreader/luajit', '3-copiar/koreader/data/ca-bundle.crt', '3-copiar/mrpackages/'];
      ok(r && esperados.every(n => lista.includes(n)) && !lista.some(n => n.split('/').some(x => x.startsWith('.'))) && !lista.some(n => /VERSION$|README\.txt$|\.gitignore|\.ejemplo$/.test(n))
        && JSON.stringify(enZip) === JSON.stringify(lista) && leer(path.join(r.raiz, '3-copiar', 'documents', 'instalar-el-tablero.sh')) === u && fs.statSync(path.join(r.raiz, '3-copiar', 'mrpackages')).isDirectory()
        && /^LLAVE=$/m.test(conf) && /^PUENTE=https:/m.test(conf) && pasos.every((x, i) => x >= 0 && (!i || x > pasos[i - 1])) && /5\.4\.4/.test(lee) && !/Run Hotfix|hotfix/i.test(lee) && lista.filter(n => n.startsWith('1-liberar/')).length === 7 && /modo avión/.test(lee) && /\*\*\*\* JAILBREAK \*\*\*\*/.test(lee) && /Reemplazar/.test(lee) && /Ajustes > Kindle/.test(lee)
        && !/kdl_|@|\+\d{6,}/.test(lee),
        '5 · paquete del Kindle viejo (5.4.4, Christine 9-dic-2026): LEEME (5 pasos en orden, modo avión, sin hotfix), 1-liberar/ con los 7 archivos del jailbreak y 3-copiar/ (KUAL-KDK-2.0 e instalador en documents, MRPI, KOReader, la extensión con pantalla.conf sin llave y cacert.pem, mrpackages/), el .zip igual y nada con punto' + (err ? ': ' + err : ''));
      const falla = (cambiar, que) => { const f = base(); cambiar(f); try { V.armar({ salida: path.join(tv, 'mal'), descargas: path.join(tv, 'd-' + que), fuentes: f }); return false; } catch (e) { return new RegExp(que).test(e.message); } };
      ok(falla(f => { f[0].sha256 = '0'.repeat(64); }, 'suma no coincide') && falla(f => { f[0] = fuente('jailbreak', 'jb2.zip', jbzip(l => l.pop())); }, '7 archivos')
        && falla(f => { f[0] = fuente('jailbreak', 'jb3.zip', jbzip(l => { l.find(x => x.nombre === 'jb.sh').datos = Buffer.from('#!/bin/sh\necho hola\n'); })); }, '5\\.4 de NiLuJe')
        && falla(f => { f[3] = fuente('koreader', 'ko-hf.zip', ko(0x5000400)); }, 'flotante duro') && falla(f => { f[3] = fuente('koreader', 'ko-punto.zip', ko(0x5000200, [{ nombre: 'koreader/.oculto', datos: Buffer.from('x') }])); }, 'empieza con punto')
        && falla(f => { fs.writeFileSync(path.join(src, 'cacert.pem.sha256'), '0'.repeat(64) + '  cacert.pem\n'); }, 'suma no coincide'),
        '5 · paquete del Kindle viejo: se niega con una suma distinta, un jailbreak al que le falta un archivo o con otro jb.sh, el KOReader de software flotante duro, algo con punto o un cacert.pem que no es el publicado');
      fs.rmSync(tv, { recursive: true, force: true });
      let enRepo2 = ''; try { enRepo2 = cp.execFileSync('git', ['ls-files'], { cwd: RAIZ, encoding: 'utf8' }); } catch (e) { enRepo2 = ''; }
      ok(!/\.azw2$|Update_hotfix|Update_jb_|developer\.keystore|json_simple|mrinstaller.*\.(zip|tar)|koreader-kindle.*\.zip|cacert\.pem$/m.test(enRepo2), '5 · lo de terceros del Kindle viejo (jailbreak, KUAL, MRPI, KOReader, cacert.pem) no está en el repo');
    } else aviso('Sin curl, tar o xz: no se probó el paquete del Kindle viejo.');
    /* tablero.sh arranca sin llave solo si KOReader se abre solo (ahí el tablero empareja este Kindle). */
    const tsh2 = leer(path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio', 'bin', 'tablero.sh'));
    ok(/if ! llave_ok && ! auto_koreader; then aviso "Falta la llave/.test(tsh2), '5 · tablero.sh: «encender» sin llave solo con KOReader al prender y al cargar (el tablero pide el código)'); }
  /* Juan, 29-nov: al abrir un libro no debe salir el aviso técnico «Abriendo archivo '…'» (seamless = true). */
  { const m = leer(path.join(PLUG, 'main.lua')); ok(/ReaderUI:showReader\(ruta, nil, true\)/.test(m) && !/ReaderUI:showReader\(ruta\)/.test(m), 'los libros se abren sin el aviso «Abriendo archivo…» (seamless)'); }
  process.exit(fallo);
})().catch(e => { console.log('::error::' + (e.stack || e)); process.exit(1); });
