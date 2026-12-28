/* APRENDER, EL OÍDO (Juan, 28-dic-2026: «debería de funcionar con cualquier piano»; Decisión 229 (docs/decisiones/229-aprender-piano.md)). Toca un piano SINTÉTICO (cuerdas algo
   rígidas, desafinado, con sala, ruido y micrófono de teléfono; no es el sonido de la página) por el oído de verdad, js/aprender-oido.js:
   1. Las notas y los acordes correctos se oyen. 2. Lo peor es dar por buena una equivocada: medio tono, octava, otra nota, un acorde al
   que le falta una y el puro ruido no pasan. 3. La prueba de oído encuentra la tecla más grave, el Do central y la más aguda.
   4. En la página: el micrófono solo se pide desde oir() (un toque), por SAMicrofono; se suelta al esconder, al salir y si hay llamada; no hay
   grabadora ni envío. Son pocos casos para que tarde segundos; esto NO dice que sirva con un piano real: eso se prueba en casa.
   node .github/aprender-oido.js */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'); globalThis.window = globalThis; require(path.join(R, 'js/aprender-oido.js'));
const O = window.Aprender.oido, SR = 48000; let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gau = (r) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(6.2832 * r());
/* notas: [[segundo, midi, fuerza]] → el sonido que oiría el teléfono */
function suena(notas, seg, semilla, dB) {
  const r = rng(semilla), n = Math.round(SR * seg), x = new Float32Array(n), cent = (r() * 2 - 1) * 15, beta = 1 / (7 + r() * 2.5), p = .8 + r();
  notas.forEach(([t0, m, v]) => { const f0 = 440 * Math.pow(2, (m - 69 + cent / 100) / 12), B = .00012 * Math.pow(2, (m - 40) / 9), tau = 2.6 * Math.pow(2, -(m - 48) / 20), a = Math.round(t0 * SR); for (let k = 1; k <= 18; k++) { const f = f0 * k * Math.sqrt(1 + B * k * k); if (f > 7000) break; const h = f / 140, g = (v || .5) * Math.pow(k, -p) * (.12 + Math.abs(Math.sin(Math.PI * k * beta))) * h * h / (1 + h * h) * (.7 + r() * .6), T = tau / (1 + .18 * k), w = 2 * Math.PI * f / SR, c = 2 * Math.cos(w), d = Math.exp(-1 / (T * SR)); let s1 = -Math.sin(w), s2 = -Math.sin(2 * w), e = g; for (let i = a; i < n; i++) { const s = c * s1 - s2; s2 = s1; s1 = s; e *= d; x[i] += s * e * Math.min(1, (i - a) / 190); } } for (let i = 0; i < SR * .03 && a + i < n; i++) x[a + i] += (v || .5) * .02 * gau(r) * Math.exp(-i / (SR * .007)); });
  for (let j = 0; j < 5; j++) { const d = Math.round(SR * (.009 + r() * .09)), g = .16 * Math.exp(-j * .35); for (let i = n - 1; i >= d; i--) x[i] += x[i - d] * g; }
  let s = 0; for (const v of x) s += v * v; const rm = Math.sqrt(s / n) || .05, ru = rm * Math.pow(10, -dB / 20), k = .12 / rm; for (let i = 0; i < n; i++) x[i] = (x[i] + gau(r) * ru) * k; return x;
}
function oye(x, esperadas, prueba, desde) { const v = new O.Vivo(SR), b = new Float32Array(16384), oidas = new Set(); let otra = false, nota = null; for (let t = 0; t * SR < x.length; t += 1 / 60) { const fin = Math.floor(t * SR); for (let i = 0; i < 16384; i++) { const j = fin - 16384 + i; b[i] = j >= 0 ? x[j] : 0; } const q = v.cuadro(b, t, esperadas, prueba, [...oidas]); if (!q || t < (desde || 0)) continue; if (q.tipo === 'nota') nota = q; if (q.tipo === 'otra') otra = q.m; if (q.tipo === 'bien') q.oidas.forEach((m) => oidas.add(m)); } return { pasa: esperadas.every((m) => oidas.has(m)), otra, nota }; }
const N = [43, 52, 60, 64, 67, 72, 79], AC = [[48, 55], [47, 50], [52, 55, 67], [48, 52, 55, 60]];
const cuenta = (l, f) => l.filter(f).length;
{ const b = cuenta(N, (m, i) => oye(suena([[.45, m]], 1.1, 10 + i, 30), [m]).pasa); ok(b >= N.length - 1, `notas correctas: oyó ${b} de ${N.length}`); }
{ const b = cuenta(AC, (a, i) => oye(suena(a.map((m, k) => [.45 + k * .008, m]), 1.2, 30 + i, 30), a).pasa); ok(b >= AC.length - 1, `acordes completos: oyó ${b} de ${AC.length}`); }
{ let mal = 0, n = 0; N.slice(1, 6).forEach((m, i) => [1, -1, 12, -12, 4].forEach((d) => { n++; if (oye(suena([[.45, m + d]], 1.05, 50 + i, 30), [m]).pasa) mal++; })); ok(mal <= 1, `equivocadas (medio tono, octava, otra nota): dio por buenas ${mal} de ${n}`); }
{ const mal = cuenta(AC.slice(0, 3), (a, i) => oye(suena(a.slice(1).map((m) => [.45, m]), 1.2, 70 + i, 30), a).pasa); ok(mal === 0, `acordes a los que les falta una nota: dio por buenos ${mal} de 3`); }
{ const r = rng(9), x = new Float32Array(SR * 2).map(() => gau(r) * .02); ok(!oye(x, [60]).pasa, 'el puro ruido no toca nada'); }
{ const g = oye(suena([[.5, 28, .7]], 1.4, 90, 35), [60], 'grave').nota, c = oye(suena([[.5, 60]], 1.4, 91, 35), [60], 'centro').nota, a = oye(suena([[.5, 96, .8]], 1.4, 92, 35), [60], 'aguda').nota; ok(g && g.m === 28 && c && c.m === 60 && a && a.m === 96, 'la prueba de oído encuentra la más grave (28), el Do central (60) y la más aguda (96): ' + [g, c, a].map((q) => q && q.m).join(' · ')); ok(c && Math.abs(c.cents) < 25, 'y mide la afinación'); }
/* la página */
const J = fs.readFileSync(path.join(R, 'js/aprender.js'), 'utf8'), H = fs.readFileSync(path.join(R, 'alma/musica-aprender.html'), 'utf8'), T = J + fs.readFileSync(path.join(R, 'js/aprender-oido.js'), 'utf8') + H;
ok((J.match(/SAMicrofono\.pedir\(/g) || []).length === 1 && !/getUserMedia/.test(T), 'el micrófono se pide en un solo lugar, por SAMicrofono');
ok((J.match(/(?<!function )\boir\(\)/g) || []).length === 3 && !/\boir\(\)/.test(J.slice(J.indexOf('/* ── Entrar y salir ── */'))), 'y solo desde un toque: «Empezar con mi piano», el botón del micrófono y «Oír mi piano»');
ok(/visibilitychange'[^\n]*apaga\(\)/.test(J) && /pagehide'[^\n]*soltar\(\)/.test(J) && /const apaga = \(\) => \{ soltar\(\)/.test(J), 'se suelta al esconder la página y al salir');
ok(/enLlamada\(\)\) \{ soltar\(\)/.test(J) && /async function oir\(\) \{\s*if \(mic\.st \|\| mic\.pide\) return !!mic\.st; if \(enLlamada\(\)\)/.test(J), 'si hay una llamada con Alma, espera y suelta el micrófono');
ok(!/MediaRecorder|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|RTCPeer|toDataURL|indexedDB/.test(T), 'nada se graba ni se manda: no hay grabadora, ni envío, ni guardar la foto');
ok(/if \(mic\.st \|\| !Son\.ctx\) return null/.test(J), 'con el micrófono abierto, Aprender no suena (se oiría a sí mismo)');
process.exit(fallo);
