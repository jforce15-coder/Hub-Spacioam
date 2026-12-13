/* El Estudio no se traba ni gasta batería con el tiempo (Juan, 13-dic-2026: «después de cierto tiempo está gastando mucha
   batería, los instrumentos empiezan a trabar… si cambiamos de un ritmo a otro no hace el cambio»; alma/musica-estudio.html).
   La causa medida: cada golpe dejaba sus nodos de Web Audio conectados para siempre (12 000 en un minuto; WebKit no libera un
   nodo conectado), el reloj tocaba de golpe lo atrasado cuando el hilo se ocupaba (5 a 14 notas tarde por cada 400 ms) y el
   dibujo pedía 70 cuadros por segundo sin parar. Revisa, con un Web Audio de mentira:
   1. Cada sonido del motor (los 10 personajes en los 40 ritmos × 3 variantes, kalimba, los 48 pads, los 48 sonidos de
      teclado, sinte y flauta) pasa por nota(): cuando terminan sus fuentes, TODOS sus nodos quedan desconectados y la
      cuenta de notas vivas vuelve a cero (sin el barrido de emergencia).
   2. Un solo reloj (un setInterval), un solo bucle de dibujo (requestAnimationFrame solo en visual() y cuadro()), al
      esconder la página se pausa (visibilitychange → pausar) y el reloj, si se atrasa, corre la música en vez de tocar de golpe.
   node .github/estudio-liviano.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const HTML = fs.readFileSync(process.argv[2] || path.join(RAIZ, 'alma/musica-estudio.html'), 'utf8');
const a = HTML.indexOf('/* @motor */'), b = HTML.indexOf('/* @fin-motor */');
ok(a > 0 && b > a, 'el motor del Estudio está entre /* @motor */ y /* @fin-motor */');
if (fallo) process.exit(1);
const MOTOR = HTML.slice(a, b), UI = HTML.slice(b, HTML.indexOf('</script>', b));

// ── Un Web Audio de mentira: cada nodo sabe si está conectado; las fuentes terminan cuando el reloj pasa su stop ──
const conectados = new Set(), fuentes = [];
function Param(v) { return { value: v || 0, setValueAtTime() { return this; }, linearRampToValueAtTime() { return this; }, exponentialRampToValueAtTime() { return this; }, setTargetAtTime() { return this; }, cancelScheduledValues() { return this; }, cancelAndHoldAtTime() { return this; } }; }
class Nodo {
  constructor(c) { this.context = c; ['gain', 'frequency', 'detune', 'Q', 'delayTime', 'playbackRate', 'offset', 'threshold', 'ratio', 'attack', 'release', 'knee', 'pan'].forEach(k => this[k] = Param(k === 'gain' ? 1 : 0)); }
  connect(d) { conectados.add(this); return d; }
  disconnect() { conectados.delete(this); }
}
class Fuente extends Nodo {
  start(t) { this.ini = t || 0; this.fin = Infinity; fuentes.push(this); }
  stop(t) { if (this.ini == null) throw new Error('stop sin start'); this.fin = Math.min(this.fin, t == null ? this.context.currentTime : t); }
}
class Ctx {
  constructor() { this.currentTime = 0; this.sampleRate = 3000; this.state = 'running'; this.destination = new Nodo(this); }
  resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); }
  createGain() { return new Nodo(this); } createBiquadFilter() { return new Nodo(this); } createDelay() { return new Nodo(this); }
  createConvolver() { return new Nodo(this); } createDynamicsCompressor() { return new Nodo(this); } createWaveShaper() { return new Nodo(this); }
  createOscillator() { return new Fuente(this); } createBufferSource() { return new Fuente(this); } createConstantSource() { return new Fuente(this); }
  createBuffer(ch, n) { const d = []; for (let i = 0; i < ch; i++) d.push(new Float32Array(Math.min(n, 9000))); return { getChannelData: i => d[i], length: n }; }
}
let ctx = null;
const caja = { console, Math, JSON, Object, Array, Float32Array, ArrayBuffer, DataView, Uint8Array, Promise, Error, String, Number, isNaN,
  setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
  URL: { createObjectURL: () => 'blob:x' }, Blob: function () {},
  navigator: {}, document: { hidden: false, getElementById: () => null } };
caja.Audio = function () { this.paused = true; this.play = function () { return Promise.resolve(); }; this.pause = function () {}; this.setAttribute = function () {}; };
caja.window = caja; caja.AudioContext = function () { ctx = new Ctx(); return ctx; };
vm.createContext(caja);
vm.runInContext(MOTOR.replace(/^\s*'use strict';/m, ''), caja, { filename: 'motor' });
const X = caja;
X.audio();
const base = conectados.size;
function avanzar(hasta) { ctx.currentTime = hasta; fuentes.splice(0).forEach(s => { if (s.fin <= hasta) { if (s.onended) s.onended(); } else fuentes.push(s); }); }

// 1 · personajes en todos los ritmos y variantes
const bus = X.bus(1, .12), n0 = conectados.size;
let t = 0.1, pasos = 0;
X.EST_DEF.forEach(e => { [0, 1, 2].forEach(v => { X.T.estilo = e[0]; X.T.variante = v; const pc = X.pc(); for (let k = 0; k < pc * 2; k++) { X.PJS.forEach(p => X.golpes(p, k, Math.floor(k / pc), t, bus)); t += 0.05; pasos++; } avanzar(t - 12); }); });
avanzar(t + 30);
ok(X.VIVOS.notas === 0 && conectados.size === n0, `1 · personajes: ${pasos} pasos × 10 personajes y todas sus notas sueltas (vivas ${X.VIVOS.notas}, nodos de más ${conectados.size - n0})`);

// 1 · instrumentos y pads (como suenan en vivo y en las pistas)
const llaves = [];
for (let m = 48; m < 90; m += 3) X.sonarEv({ k: 'on', i: 'kal', d: { m, v: .8 } }, t, bus, null);
Object.keys(X.PADS).forEach(bn => X.PADS[bn].l.forEach((_, i) => X.sonarEv({ k: 'on', i: 'pad', d: { b: bn, n: i, v: .8 } }, t, bus, null)));
X.SONIDOS.forEach((s, i) => { const k = 'p' + i; X.sonarEv({ k: 'on', i: 'pno', d: { m: 60 + (i % 12), v: .8, s: s[0] } }, t, bus, k); llaves.push(k); });
X.sonarEv({ k: 'on', i: 'sin', d: { f: 440, g: .5, br: .5, o: 'sawtooth' } }, t, bus, 'sin'); llaves.push('sin');
X.sonarEv({ k: 'on', i: 'flt', d: { m: 72, a: .8 } }, t, bus, 'flt'); llaves.push('flt');
X.sonarEv({ k: 'mv', i: 'sin', d: { f: 500, g: .6, br: .2 } }, t + .2, bus, 'sin');
llaves.forEach(k => X.sonarEv({ k: 'off', i: 'pno', d: {} }, t + 1, bus, k));
avanzar(t + 40);
ok(X.VIVOS.notas === 0 && conectados.size === n0, `1 · kalimba, 48 pads, 48 sonidos, sinte y flauta: todo suelto al terminar (vivas ${X.VIVOS.notas}, nodos de más ${conectados.size - n0})`);
ok(conectados.size - base === 2, '1 · solo quedan conectados la mezcla fija y el bus (' + (conectados.size - base) + ' nodos de más)');

// 2 · el reloj, el dibujo y la pausa (en el código de la página)
const cuenta = (s, re) => (s.match(re) || []).length;
ok(cuenta(UI, /setInterval\(tic/g) === 1 && cuenta(UI, /setInterval\(/g) <= 2, '2 · un solo reloj: setInterval(tic, …) una vez (el otro, solo el repetir del botón de tempo)');
const rafs = UI.split('\n').filter(l => /requestAnimationFrame\(cuadro\)/.test(l));
ok(rafs.length >= 1 && rafs.every(l => /BUCLE = requestAnimationFrame\(cuadro\)/.test(l)) && cuenta(UI, /requestAnimationFrame\(/g) - rafs.reduce((n, l) => n + cuenta(l, /requestAnimationFrame\(/g), 0) <= 3, '2 · un solo bucle de dibujo (BUCLE = requestAnimationFrame(cuadro)); los demás rAF son de un solo cuadro al medir');
ok(/visibilitychange[^\n]*pausar\(\)/.test(UI) && /function pausar\(\)[\s\S]{0,400}reloj\(false\)[\s\S]{0,400}suspend\(\)/.test(UI), '2 · al esconder la página: pausar() apaga el reloj y duerme el contexto de audio');
ok(/T\.inicio \+= atraso/.test(UI), '2 · si el reloj se atrasa, corre la música (T.inicio += atraso) en vez de tocar de golpe');
ok(!/golpesPj\(/.test(UI), '2 · la página toca a los personajes con golpes() (una nota), nunca golpesPj() suelto');
process.exit(fallo);
