/* La Habitación de Alma (Decisión 238 (docs/decisiones/238-habitacion.md)): js/alma-habitacion.js es solo luz y sombra sobre el cielo de siempre.
   Corre el archivo de verdad con un navegador fingido y comprueba:
   1. El sol y la hora son lo mismo, de ida y vuelta: bajarlo pasa por día, atardecer, anochecer y noche, sin saltos ni regresos (mañana y tarde).
   2. Bajar el sol pone UNA hora (SAVidrio.hora); la fase no se decide aquí. Al abrir otra vez manda la hora real: el sol no se guarda.
   3. No pinta otro cielo ni otra roca, no guarda nada fuera del aparato y no deja el bucle encendido.
   4. La capa de editar es de Alma (data-sa-de-alma, nunca role=dialog) y el lienzo no cuenta para la tinta (data-sa-luz="no").
   node .github/habitacion.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.resolve(process.argv[2] || path.join(__dirname, '..')), lee = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let mal = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + ' Decisión 238.'); mal = 1; } };
const H = lee('js/alma-habitacion.js'), NAV = lee('js/sa-nav.js'), INI = lee('alma/inicio.html'), F = lee('js/alma-fondo.js');

/* El navegador fingido: el sol sale 7:20 y se pone 17:40 */
function abre(hhmm) {
  const dia = new Date(2026, 11, 28).getTime(), t = (h, m) => dia + (h * 60 + m) * 6e4, ahora = t(...hhmm), horas = [], nada = () => {};
  class D extends Date { constructor(...a) { if (a.length) super(...a); else super(ahora); } static now() { return ahora; } }
  const doc = { documentElement: { getAttribute: () => null, classList: { add: nada, remove: nada } }, addEventListener: nada, readyState: 'loading', hidden: false, querySelector: () => null };
  const w = { Date: D, addEventListener: nada, setTimeout: nada, setInterval: nada, clearTimeout: nada, location: { search: '' }, localStorage: { getItem: () => null, setItem: nada }, performance: { now: () => 0 },
    SAVidrio: { fase: () => ({ sale: t(7, 20), pone: t(17, 40) }), hora: (ms) => horas.push(ms) }, Math, Map, JSON, Object, Array };
  w.window = w; w.document = doc; vm.runInNewContext(H, w); return { A: w.AlmaHabitacion, ahora, t, horas };
}
for (const [nombre, hhmm, tarde] of [['tarde', [15, 0], true], ['mañana', [9, 0], false]]) {
  const { A, t } = abre(hhmm); let antes = null, sigue = true, vuelve = true;
  for (let k = 1; k >= -1e-9; k -= .01) { const h = A.horaDe(Math.max(0, k)); if (antes != null && (tarde ? h < antes : h > antes)) sigue = false; antes = h; }
  const N = tarde ? [t(14, 0), t(17, 30), t(17, 55), t(19, 0)] : [t(11, 0), t(7, 35), t(7, 10), t(6, 0)];
  const alt = N.map(A.altura); alt.forEach((v, i) => { if (Math.abs(A.horaDe(v) - N[i]) > 6e4 && v > 0 && v < 1) vuelve = false; });
  ok(sigue, '1 · ' + nombre + ': al bajar el sol la hora avanza siempre hacia la noche');
  ok(vuelve && alt[0] > alt[1] && alt[1] > alt[2] && alt[2] > alt[3], '1 · ' + nombre + ': la altura y la hora se corresponden de ida y vuelta');
}
{ const { A, horas } = abre([15, 0]); A.probar({ sol: .3 }); ok(horas.length === 1 && Number.isFinite(horas[0]), '2 · bajar el sol pone la hora en SAVidrio.hora'); A.probar({ sol: null }); ok(horas[1] === null, '2 · «La hora real» la quita'); }
ok(/G = \{ modo: 2, color: 0, zoom: 1 \}/.test(H) && !/G\.sol/.test(H), '2 · de fábrica la Mezcla; el sol no se guarda');
ok(!/faseDia|amanecer_min|\.puesta\(|\.amanecer\(/.test(H), '2 · la fase no se decide aquí (solo SAVidrio.fase)');
ok(/function hora\(ms\)/.test(NAV) && /ms == null \? ahora\(\) : \+ms/.test(NAV) && /yaMismo:/.test(F), '2 · una sola hora para el cielo, el vidrio y el brillo');
ok(!/atardecer-|\.jpg|roca(Halo|Brillo)|fetch\(|XMLHttp|postMessage/.test(H), '3 · sin otro cielo, sin otra roca y sin salir del aparato');
ok(/if \(!cuadro\(ms\)\) raf = w\.requestAnimationFrame\(sigue\)/.test(H) && (H.match(/requestAnimationFrame/g) || []).length === 2, '3 · el bucle se para al llegar');
ok(/data-ahorro/.test(H) && /prefers-reduced-motion/.test(H) && /webglcontextlost/.test(H), '3 · respeta el ahorro, «reducir movimiento» y la pérdida del lienzo');
ok(/"data-sa-de-alma"/.test(H) && !/"role", "dialog"/.test(H) && /\[data-sa-de-alma\]/.test(NAV), '4 · editar no aparta a Alma');
ok(/"data-sa-luz", "no"/.test(H) && /marca === "no"/.test(NAV), '4 · el lienzo no cuenta para la tinta');
ok(/js\/alma-habitacion\.js\?v=/.test(INI) && /id="b-habitacion"/.test(INI), '4 · el inicio la carga y Ajustes la abre');
/* 5. En bajo consumo la Habitación se queda, quieta y con menos puntos (Juan, 28-dic-2026: con 13 % de batería no la veía); el techo nunca corta a Alma */
const APAGA = (/function apagada\(\) \{[^\n]*/.exec(H) || [''])[0], AHORRA = (/function ahorra\(\) \{[^\n]*/.exec(H) || [''])[0];
ok(APAGA && !/data-ahorro|data-vidrio/.test(APAGA) && /data-ahorro/.test(AHORRA) && /ya = calma\.matches \|\| \(ahorra\(\)/.test(H), '5 · con poca batería la Habitación no se apaga: va quieta, de un solo cuadro');
ok((H.match(/techo: -?\.\d+/g) || []).length === 3 && /Math\.min\(H \* y\.m\.techo, c\.y - s \* \.62\)/.test(H), '5 · el techo queda siempre arriba de Alma');
process.exit(mal);
