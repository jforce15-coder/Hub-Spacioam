/* El oído del Estudio (js/estudio-escucha.js; Juan, 14-dic-2026: «un botón para escuchar… identificar, digamos, es reggae o
   es blues, está en do mayor… y poner los settings de nuestro dispositivo con esos settings»). Revisa con señales
   SINTÉTICAS (aquí mismo, sin archivos ni internet), empujadas en pedazos de 4 096 muestras como llegan del micrófono:
   1. Tonalidad: acordes y escala de Do mayor y de La menor (con un poco de ruido) → «Do mayor» y «La menor».
   2. Tempo: un clic a 76 y a 120 BPM → 76 y 120 (±1).
   3. Estilo: un patrón con contratiempo tipo reggae (bombo y aro en el 3, acordes cortados en 2 y 4, hats en corcheas) a
      76 BPM en Sol → Reggae, Sol mayor, 76; un shuffle tipo blues (tresillos) a 96 BPM en La → Blues shuffle, 96.
   4. Los 40 ritmos del Estudio (alma/musica-estudio.html, EST_DEF), tocados con su propia batería, bajo y acordes en una
      tonalidad distinta cada uno: se cuenta cuántos reconoce (estilo, tempo y tonalidad) y hay un mínimo.
   5. Silencio (o casi): no inventa nada (silencio: true); y la página usa este oído por el micrófono único.
   node .github/estudio-escucha.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
const EE = require(path.join(RAIZ, 'js/estudio-escucha.js'));
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

let SR = 44100;   // las pruebas 1 a 3 como el iPhone (44,1 kHz); los 40 ritmos a 22 050 (más rápido; el oído baja todo a ~11 kHz)
const HTML = fs.readFileSync(path.join(RAIZ, 'alma/musica-estudio.html'), 'utf8');
const m0 = HTML.indexOf('var EST_DEF = ['), m1 = HTML.indexOf('];', m0);
ok(m0 > 0 && m1 > m0, 'los ritmos del Estudio (EST_DEF) se leen de alma/musica-estudio.html');
const caja = {}; vm.createContext(caja); vm.runInContext(HTML.slice(m0, m1 + 2).replace('var EST_DEF', 'this.EST_DEF'), caja);
const EST_DEF = caja.EST_DEF, ESTILOS = EE.estilosDe(EST_DEF);
ok(ESTILOS.length === 40, `40 ritmos como plantillas (${ESTILOS.length})`);

// ── Un sintetizador chico (sin Web Audio): cada golpe se suma a un búfer ──
let semilla = 7; const az = () => { semilla = (semilla * 1103515245 + 12345) >>> 0; return semilla / 4294967296 * 2 - 1; };
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function nuevoBuf(seg) { return new Float32Array(Math.round(SR * seg)); }
function sumar(b, t, dur, f) { const i0 = Math.round(t * SR), n = Math.round(dur * SR); for (let i = 0; i < n && i0 + i < b.length; i++) if (i0 + i >= 0) b[i0 + i] += f(i / SR); }
function tonoSuave(b, t, m, dur, v, arm) {
  const f = hz(m), A = arm || [1, .5, .33, .25], i0 = Math.round(t * SR), n = Math.round((dur + .05) * SR), w = 2 * Math.PI * f / SR, tau = dur * .6 * SR, ata = .006 * SR;
  for (let i = 0; i < n && i0 + i < b.length; i++) { let s = 0; for (let k = 0; k < A.length; k++) s += A[k] * Math.sin(w * (k + 1) * i); b[i0 + i] += v * Math.min(1, i / ata) * Math.exp(-i / tau) * s; }
}
function ruidoFiltrado(b, t, dur, v, tipo, f0) {
  let lp = 0, prev = 0; const a = Math.exp(-2 * Math.PI * (f0 || 2000) / SR);
  sumar(b, t, dur, x => { const n = az(); lp = (1 - a) * n + a * lp; let o; if (tipo === 'alto') { o = n - prev; prev = n; } else if (tipo === 'banda') { o = n - lp; o = o * .5 + lp; } else o = lp; return v * o * Math.exp(-x / (dur / 4)); });
}
const DR = {
  K: (b, t, v) => { let ph = 0; sumar(b, t, .45, x => { const f = 48 + 100 * Math.exp(-x / .03); ph += 2 * Math.PI * f / SR; return v * .9 * Math.sin(ph) * Math.exp(-x / .12); }); },
  S: (b, t, v) => { ruidoFiltrado(b, t, .2, v * .5, 'banda', 1800); tonoSuave(b, t, 54, .1, v * .25, [1]); },
  M: (b, t, v) => { ruidoFiltrado(b, t, .05, v * .5, 'banda', 2100); tonoSuave(b, t, 80, .03, v * .2, [1]); },
  C: (b, t, v) => { ruidoFiltrado(b, t, .2, v * .5, 'banda', 1200); },
  H: (b, t, v) => { ruidoFiltrado(b, t, .06, v * .3, 'alto'); },
  O: (b, t, v) => { ruidoFiltrado(b, t, .35, v * .25, 'alto'); },
  R: (b, t, v) => { ruidoFiltrado(b, t, .6, v * .15, 'alto'); tonoSuave(b, t, 103, .5, v * .05, [1]); },
  P: (b, t, v) => { ruidoFiltrado(b, t, 1.4, v * .25, 'alto'); },
  A: (b, t, v) => parche(b, t, 210, 1.6, .12, .35, v * .5), B: (b, t, v) => parche(b, t, 120, 1.6, .12, .4, v * .5),
  ca: (b, t, v) => parche(b, t, 330, 1.12, .03, .25, v * .45), cl: (b, t, v) => parche(b, t, 220, 1.12, .03, .25, v * .45),
  bg: (b, t, v) => parche(b, t, 420, 1.14, .02, .12, v * .4), cv: (b, t, v) => parche(b, t, 2500, 1, .01, .06, v * .3),
  ce: (b, t, v) => { parche(b, t, 545, 1, .01, .25, v * .15); parche(b, t, 815, 1, .01, .25, v * .12); }, tb: (b, t, v) => { parche(b, t, 420, 1.05, .02, .2, v * .3); ruidoFiltrado(b, t, .15, v * .15, 'alto'); },
  ma: (b, t, v) => ruidoFiltrado(b, t, .05, v * .25, 'alto'), gu: (b, t, v) => { for (let i = 0; i < 6; i++) ruidoFiltrado(b, t + i * .018, .015, v * .25, 'banda', 3500); },
  pd: (b, t, v) => { for (let i = 0; i < 3; i++) ruidoFiltrado(b, t + i * .02, .06, v * .25, 'alto'); }, tr: (b, t, v) => tonoSuave(b, t, 108, 1, v * .06, [1]),
  cj: (b, t, v) => parche(b, t, 95, 1.6, .08, .3, v * .8), sb: (b, t, v) => parche(b, t, 55, 1.5, .06, 1, v * .7)
};
/* un parche (tom, conga, bongó…): como en el Estudio, el tono cae de f·sube a f al golpe y se apaga */
function parche(b, t, f, sube, caida, dur, v) { let ph = 0; sumar(b, t, dur, x => { ph += 2 * Math.PI * f * (1 + (sube - 1) * Math.exp(-x / caida)) / SR; return v * Math.sin(ph) * Math.exp(-x / (dur / 3)); }); }
const VEL = { X: 1, x: .7, o: .35 };
const MAY = [0, 2, 4, 5, 7, 9, 11], MEN = [0, 2, 3, 5, 7, 8, 10];
const grado = (g, base, esc) => base + Math.floor(g / 7) * 12 + esc[((g % 7) + 7) % 7];
function ruidoFondo(b, v) { for (let i = 0; i < b.length; i++) b[i] += v * az(); }
let msMax = 0;
function escuchar(b) {
  const o = EE.nuevo(SR);
  for (let i = 0; i < b.length; i += 4096) o.empujar(b.subarray(i, Math.min(b.length, i + 4096)));
  const t0 = Date.now(), r = o.resultado(ESTILOS); msMax = Math.max(msMax, Date.now() - t0); return r;
}

// 1 · Tonalidad
function progresion(tonica, esc, grados, conMelodia) {
  const b = nuevoBuf(12); let t = 0;
  for (let r = 0; r < 2; r++) grados.forEach(g => {
    const notas = [grado(g, tonica, esc), grado(g + 2, tonica, esc), grado(g + 4, tonica, esc)];
    if (esc === MEN && g === 4) notas[1] += 1;   // V mayor en menor (la sensible)
    notas.forEach(m => tonoSuave(b, t, m, 1.4, .12));
    tonoSuave(b, t, grado(g, tonica - 12, esc), 1.4, .18, [1, .4]);
    if (conMelodia) for (let k = 0; k < 4; k++) tonoSuave(b, t + k * .37, grado([0, 2, 4, 2, 1, 3, 5, 4][(k + g) % 8], tonica + 12, esc), .3, .08);
    t += 1.5;
  });
  ruidoFondo(b, .003); return b;
}
const rDo = escuchar(progresion(60, MAY, [0, 3, 4, 0], true));
ok(!rDo.silencio && rDo.tono === 'Do mayor', `1 · acordes y escala de Do mayor → ${rDo.tono} (ventaja ${rDo.confTono})`);
const rLa = escuchar(progresion(57, MEN, [0, 3, 4, 0], true));
ok(!rLa.silencio && rLa.tono === 'La menor', `1 · acordes y escala de La menor → ${rLa.tono} (ventaja ${rLa.confTono})`);

// 2 · Tempo con un clic
function clic(bpm) { const b = nuevoBuf(12); for (let t = .2; t < 12; t += 60 / bpm) { tonoSuave(b, t, 84, .02, .5, [1]); ruidoFiltrado(b, t, .01, .2, 'alto'); } ruidoFondo(b, .002); return b; }
[76, 120].forEach(bpm => { const r = escuchar(clic(bpm)); ok(!r.silencio && Math.abs(r.bpm - bpm) <= 1, `2 · clic a ${bpm} BPM → ${r.bpm} BPM`); });

// 3 · Reggae y blues, escritos aquí (no copiados del Estudio)
function reggae() {
  const b = nuevoBuf(13), bpm = 76, T = 60 / bpm, tonica = 67, sw = .18 * T / 4;
  const acordes = [0, 3, 0, 4];
  for (let bar = 0; bar * 4 * T < 13; bar++) {
    const t0 = .3 + bar * 4 * T, g = acordes[bar % 4];
    DR.K(b, t0 + 2 * T, 1); DR.M(b, t0 + 2 * T, .9);                       // one drop: bombo y aro en el 3
    for (let k = 0; k < 8; k++) DR.H(b, t0 + k * T / 2 + (k % 2 ? sw : 0), k % 2 ? .5 : .8);
    [1, 3].forEach(q => [0, 2, 4].forEach(x => tonoSuave(b, t0 + q * T, grado(g + x, tonica, MAY), .12, .1)));   // acordes cortados en 2 y 4
    tonoSuave(b, t0, grado(g, tonica - 24, MAY), T * 1.2, .25, [1, .4]); tonoSuave(b, t0 + 1.5 * T, grado(g + 4, tonica - 24, MAY), T * .8, .2, [1, .4]);
  }
  ruidoFondo(b, .003); return b;
}
function blues() {
  const b = nuevoBuf(13), bpm = 96, T = 60 / bpm, tonica = 57, raices = [0, 5, 0, 7];
  for (let bar = 0; bar * 4 * T < 13; bar++) {
    const t0 = .3 + bar * 4 * T, r = tonica + raices[bar % 4];
    [0, 2].forEach(q => DR.K(b, t0 + q * T, 1)); [1, 3].forEach(q => DR.S(b, t0 + q * T, .9));
    for (let q = 0; q < 4; q++) { DR.H(b, t0 + q * T, .8); DR.H(b, t0 + q * T + 2 * T / 3, .55); }   // shuffle: tresillo 1 y 3
    for (let q = 0; q < 4; q++) [0, 2 * T / 3].forEach((d, i) => tonoSuave(b, t0 + q * T + d, r - 24 + [0, 4, 7, 9, 10, 9, 7, 4][(q * 2 + i) % 8], .25, .22, [1, .4]));   // bajo que camina
    [0, 7, 10].forEach(x => tonoSuave(b, t0 + T * 2 / 3, r + x, .2, .07)); [0, 7, 10].forEach(x => tonoSuave(b, t0 + 2 * T + T * 2 / 3, r + x, .2, .07));
  }
  ruidoFondo(b, .003); return b;
}
const rReg = escuchar(reggae());
ok(rReg.estilo === 'reggae' && Math.abs(rReg.bpm - 76) <= 1 && rReg.tono === 'Sol mayor', `3 · contratiempo tipo reggae a 76 en Sol → ${EE.linea(rReg)} (${JSON.stringify(rReg.candidatos)})`);
const rBlu = escuchar(blues());
ok(rBlu.estilo === 'blues' && Math.abs(rBlu.bpm - 96) <= 1 && rBlu.tonica === 9, `3 · shuffle tipo blues a 96 en La → ${EE.linea(rBlu)} (${JSON.stringify(rBlu.candidatos)})`);

// 4 · Los 40 ritmos del Estudio, cada uno en otra tonalidad
function tocarEstilo(e, tonica, menor) {
  const b = nuevoBuf(13), esc = menor ? MEN : MAY, T = 60 / e[3], n = e[4], bpb = e[5], paso = T * bpb / n, sw = e[6];
  for (let bar = 0; .3 + bar * bpb * T < 13; bar++) {
    const t0 = .3 + bar * bpb * T, g = e[10][bar % e[10].length];
    for (let j = 0; j < n; j++) {
      const t = t0 + j * paso + (n === 16 && j % 2 ? sw * paso : 0);
      Object.keys(e[7]).forEach(k => { const v = VEL[e[7][k].charAt(j)]; if (v && DR[k]) DR[k](b, t, v); });
      const bj = e[8].charAt(j); if (/[1-9]/.test(bj)) tonoSuave(b, t, grado(g + (+bj - 1), tonica - 24, esc), paso * 1.8, .22, [1, .4]);
      const ac = e[9].charAt(j); if (ac === 'x' || ac === 'L') [0, 2, 4].forEach(x => tonoSuave(b, t, grado(g + x, tonica, esc), ac === 'L' ? paso * 8 : paso * 2, .08));
    }
  }
  ruidoFondo(b, .003); return b;
}
SR = 22050;
let bienE = 0, bienT = 0, bienK = 0, bienC = 0; const malos = [];
EST_DEF.forEach((e, i) => {
  const tonica = 60 + (i * 5) % 12, menor = i % 3 === 2, r = escuchar(tocarEstilo(e, tonica, menor));
  const tono = EE.NOMBRES[tonica % 12] + (menor ? ' menor' : ' mayor');
  if (r.estilo === e[0]) bienE++; else malos.push(e[0] + '→' + r.estilo);
  if (Math.abs(r.bpm - e[3]) <= 2) bienT++;
  if (r.tono === tono) bienK++;
  /* cercana: la misma tónica, su relativa o su quinta (lo que un oído también duda con I–V o vi–IV–I–V) */
  const t2 = r.tonica, tt = tonica % 12; if (t2 === tt || t2 === (tt + 7) % 12 || t2 === (tt + 5) % 12 || (menor ? t2 === (tt + 3) % 12 : t2 === (tt + 9) % 12)) bienC++;
});
console.log(`  40 ritmos del Estudio: estilo ${bienE}/40 · tempo ${bienT}/40 · tonalidad ${bienK}/40 (cercana ${bienC}/40)${malos.length ? ' · confundidos: ' + malos.join(', ') : ''}`);
ok(bienE >= 32 && bienT >= 36 && bienK >= 16 && bienC >= 34, `4 · los 40 ritmos del Estudio, con su batería, bajo y acordes: estilo ${bienE}/40, tempo ${bienT}/40, tonalidad ${bienK}/40, cercana ${bienC}/40 (mínimos 32, 36, 16 y 34)`);

// 5 · Silencio y la página
const quieto = nuevoBuf(8); ruidoFondo(quieto, .001);
const rQ = escuchar(quieto); ok(rQ.silencio === true, '5 · casi silencio → no inventa nada (silencio: true)');
const corto = EE.nuevo(48000); corto.empujar(new Float32Array(48000)); ok(corto.resultado(ESTILOS).silencio === true && Math.abs(corto.segundos() - 1) < .01, '5 · 1 s a 48 kHz: cuenta el tiempo y no inventa');
ok(EE.linea({ estiloNombre: 'Reggae', confianza: 'alta', tono: 'Do mayor', bpm: 76 }) === 'Reggae · Do mayor · 76 BPM' && EE.linea({ estiloNombre: 'Blues shuffle', confianza: 'baja', tono: 'La menor', bpm: 96 }) === 'Parece blues shuffle · La menor · 96 BPM', '5 · la línea: «Reggae · Do mayor · 76 BPM» y, con poca confianza, «Parece …»');
ok(/estudio-escucha\.js/.test(HTML) && /SAMicrofono\.pedir\(/.test(HTML.slice(HTML.indexOf('function escucharAbrir'))), '5 · el Estudio carga js/estudio-escucha.js y abre el micrófono por SAMicrofono.pedir (el mismo camino que la flauta)');
ok(/getTracks\(\)\.forEach\(function \(t\) \{ t\.stop\(\); \}\)/.test(HTML.slice(HTML.indexOf('function escucharSoltar'), HTML.indexOf('function escucharSoltar') + 600)), '5 · al terminar, Escuchar apaga cada pista del micrófono (no queda abierto)');
ok(msMax < 1500, `5 · el análisis final tarda poco (el más lento: ${msMax} ms en esta máquina)`);
process.exit(fallo);
