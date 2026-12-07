/* Relojes en 12 horas (Juan, 5-dic-2026: «Las horas en los relojes siempre se van a reproducir en todos los tableros,
   Kindle, el Alma App, en desktop, móvil, siempre formato de 12 horas»). Revisa, sin navegador ni Google:
   1. js/sa-hora.js: «5:30 p. m.» (texto), «05:30» con su palabra del momento (reloj), la zona de cada reloj, una hora
      escrita («17:30») y las partes de 0 a 23 para la lógica;
   2. apps-script/horapantalla.js: lo mismo para lo que dibuja el Hub (Kindle, agenda del Tablero, Tu día), con dobles;
   3. cada página que usa SAHora o carga js/sa-nav.js carga js/sa-hora.js ANTES (en <head>), y nadie lo carga dos veces;
   4. el reloj del Kindle (Comun.hora en tablero_comun.lua) dice «5:30 p. m.» y Enfoque lo usa.
   La revisión «hora-24» de .github/correcciones.js detiene lo nuevo que vuelva a pintar en 24 h.
   node .github/hora-12.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const nb = (x) => String(x).replace(/ /g, ' ');

/* 1 · SAHora */
const ctx = { Intl, Date, JSON, String, Number, isNaN, Math };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(leer('js/sa-hora.js'), ctx);
const H = ctx.SAHora, T = Date.UTC(2026, 11, 5, 16, 5);   // 5 dic 2026, 17:05 en Madrid, 10:05 en Guatemala
ok(nb(H.texto(T, 'Europe/Madrid')) === '5:05 p. m.' && nb(H.texto(T, 'America/Guatemala')) === '10:05 a. m.', '1 · texto en la zona de cada reloj: Madrid 5:05 p. m., Guatemala 10:05 a. m.');
const r1 = H.reloj(T, 'Europe/Madrid'), r2 = H.reloj(Date.UTC(2026, 11, 5, 23, 30), 'Europe/Madrid'), r3 = H.reloj(Date.UTC(2026, 11, 5, 11, 0), 'Europe/Madrid');
ok(r1.hhmm === '05:05' && r1.momento === 'tarde' && r2.hhmm === '12:30' && r2.momento === 'madrugada' && r3.hhmm === '12:00' && r3.momento === 'tarde', '1 · reloj de paletas: 4 cifras en 12 horas con cero adelante y la palabra del momento (05:05 tarde, 12:30 madrugada, 12:00 tarde)');
ok(['madrugada', 'mañana', 'tarde', 'noche'].join() === [5, 6, 18, 19].map(H.momento).join() && H.momento(11) === 'mañana', '1 · palabra del momento: madrugada <6, mañana <12, tarde <19, noche');
ok(nb(H.deHm(0, 5)) === '12:05 a. m.' && nb(H.deHm(12, 0)) === '12:00 p. m.' && nb(H.deHm(23, 59)) === '11:59 p. m.', '1 · medianoche y mediodía: 12:05 a. m., 12:00 p. m.');
ok(nb(H.deTexto('17:30')) === '5:30 p. m.' && nb(H.deTexto('2026-12-05T09:15:00-06:00')) === '9:15 a. m.' && nb(H.deTexto('5:30 pm')) === '5:30 p. m.' && H.deTexto('sin hora') === 'sin hora', '1 · una hora escrita («17:30», un ISO local, «5:30 pm») sale en 12 horas; un texto sin hora queda igual');
const p = H.partes(T, 'Europe/Madrid');
ok(p.h === 17 && p.m === 5 && p.dow === 6 && p.dia === 5 && p.mes === 12, '1 · partes para la lógica: la hora de 0 a 23 (17) y el día de la semana (sábado = 6)');
ok(H.texto('no es fecha') === '' && H.reloj(null) === null && nb(H.texto(T, 'Zona/Inventada')).length > 0, '1 · sin fecha no pinta nada; una zona que no existe se ignora');
ok(/^\D*5\D*dic/.test(H.fecha(T, 'Europe/Madrid', { day: 'numeric', month: 'short', hour: '2-digit' })), '1 · SAHora.fecha da la fecha sola (ignora hour)');

/* 2 · horapantalla.js con dobles de Google */
{
  const fmt = (d, tz, f) => { const q = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).forEach((x) => { q[x.type] = x.value; }); if (f !== 'H:mm') throw new Error('formato ' + f); return Number(q.hour) % 24 + ':' + q.minute; };
  const g = { Utilities: { formatDate: fmt }, CFG: { TZ: 'America/Guatemala' }, calendarioZonaJuan_: () => 'Europe/Madrid', Date, Number, String, isNaN };
  vm.createContext(g); vm.runInContext(leer('apps-script/horapantalla.js'), g);
  ok(g.horaPantalla_(T) === '5:05 p. m.' && g.horaPantalla_(T, 'America/Guatemala') === '10:05 a. m.' && g.horaPantalla_('') === '', '2 · horaPantalla_: la zona de Juan por defecto (Madrid 5:05 p. m.) u otra (Guatemala 10:05 a. m.)');
  ok(g.horaReloj_(9, 15) === '09:15' && g.horaReloj_(21, 15) === '09:15' && g.horaReloj_(0, 0) === '12:00' && g.horaMomento_(21) === 'noche', '2 · horaReloj_: 09:15 (mañana o noche, lo dice horaMomento_), medianoche 12:00');
  ok(g.horaPantallaHm_(13, 7) === '1:07 p. m.' && g.horaPartes_(T).h === 17, '2 · horaPantallaHm_ 1:07 p. m.; horaPartes_ da la hora de 0 a 23 para la lógica');
  const kp = leer('apps-script/kindlepantalla.js');
  ok(/function kpHm_\(f\) \{ return horaPantallaHm_\(f\.h, f\.m\); \}/.test(kp) && /function kpHhmm_\(f\) \{ return horaReloj_\(f\.h, f\.m\); \}/.test(kp), '2 · el Kindle pinta con horapantalla.js (kpHm_ y kpHhmm_)');
  ok(!/function ktFranja_/.test(leer('apps-script/kindletablero.js')), '2 · la palabra del momento sale de una sola función (horaMomento_)');
}

/* 3 · cada página carga js/sa-hora.js antes de usarlo */
{
  const paginas = cp.execFileSync('git', ['ls-files', '*.html'], { cwd: RAIZ, encoding: 'utf8' }).split('\n').filter((f) => f && !/^(docs|pruebas|\.github|ds)\//.test(f));
  const malas = [], dobles = [];
  for (const f of paginas) {
    const s = leer(f), i = s.search(/<script src="[^"]*sa-hora\.js\?v=[^"]+"><\/script>/), n = (s.match(/sa-hora\.js\?v=/g) || []).length;
    const usa = /\bSAHora\./.test(s), nav = s.search(/<script src="[^"]*sa-nav\.js/);
    if ((usa || nav >= 0) && (i < 0 || (nav >= 0 && i > nav))) malas.push(f);
    if (n > 1) dobles.push(f);
  }
  ok(!malas.length, '3 · cada página que usa SAHora o carga sa-nav.js carga js/sa-hora.js antes' + (malas.length ? ': falta en ' + malas.slice(0, 6).join(', ') : ''));
  ok(!dobles.length, '3 · nadie carga js/sa-hora.js dos veces' + (dobles.length ? ': ' + dobles.join(', ') : ''));
  const idx = leer('index.html'), usoTemprano = idx.indexOf('SAHora.partes(Date.now(), "America/Guatemala").h');
  ok(usoTemprano > 0 && idx.search(/sa-hora\.js\?v=/) < usoTemprano, '3 · index.html carga sa-hora.js antes del saludo del arranque');
}

/* 4 · El Kindle (KOReader) */
{
  const c = leer('kindle/koreader/tablero.koplugin/tablero_comun.lua'), e = leer('kindle/koreader/tablero.koplugin/tablero_enfoque.lua');
  ok(/function Comun\.hora\(t\)/.test(c) && /a\. m\./.test(c) && /p\. m\./.test(c) && /Comun\.hora\(\)/.test(e) && !/os\.date\("%H:%M"\)/.test(e), '4 · Enfoque pinta la hora con Comun.hora (12 horas)');
  const lua = ['lua5.1', 'luajit', 'lua'].find((b) => { try { cp.execFileSync('sh', ['-c', 'command -v ' + b], { stdio: 'pipe' }); return true; } catch (x) { return false; } });
  if (lua) {
    const prog = 'package.path = os.getenv("PLUG") .. "/?.lua;" .. package.path; package.loaded["datastorage"] = { getDataDir = function () return "/tmp" end }; package.loaded["logger"] = { info = function () end, warn = function () end }; ' +
      'local ok, C = pcall(require, "tablero_comun"); if not ok then print("SIN " .. tostring(C)) return end; local t = os.time({ year = 2026, month = 12, day = 5, hour = 17, min = 5 }); local t2 = os.time({ year = 2026, month = 12, day = 5, hour = 0, min = 30 }); print(C.hora(t) .. "|" .. C.hora(t2))';
    let out = ''; try { out = cp.execFileSync(lua, ['-e', prog], { env: Object.assign({}, process.env, { PLUG: path.join(RAIZ, 'kindle/koreader/tablero.koplugin') }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); } catch (x) { out = 'SIN ' + x.message; }
    if (/^SIN /.test(out)) console.log('::warning::4 · no se pudo cargar tablero_comun.lua sin KOReader (' + out.slice(0, 80) + '); queda la revisión del texto');
    else ok(out === '5:05 p. m.|12:30 a. m.', '4 · Comun.hora en Lua: 5:05 p. m. y 12:30 a. m. (' + out + ')');
  }
}

if (fallo) process.exit(1);
console.log('Toda hora que se ve, en 12 horas.');
