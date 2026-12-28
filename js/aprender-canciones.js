/* Aprender · las canciones (Decisión 229 (docs/decisiones/229-aprender-piano.md)). Arreglo propio y sencillo escrito como datos: sin
   archivos ni grabaciones ajenas. Cada texto es un compás: «nota:tiempos»; «C3+G3» es un acorde. La composición de las tres está en
   dominio público (el arreglo es nuestro). Las cuenta y las revisa .github/aprender-canciones.js:
   · Beethoven murió en 1827; la Novena se estrenó el 7 de mayo de 1824.
   · Petzold murió en 1733; el minueto está en el cuaderno de Anna Magdalena Bach (1725) y por años se le dio a Bach (BWV Anh. 114).
   · «Ah! vous dirai-je, maman»: melodía francesa anónima, impresa en 1761.
   Una canción nueva entra solo si quien la compuso murió hace más de 100 años o es anónima de antes de 1850. */
if (typeof window === "undefined") globalThis.window = globalThis;
(function (A) {
  const CANC = [
    { id: 'oda', t: 'Oda a la Alegría', au: 'Ludwig van Beethoven', co: 'Beethoven', an: '1824', murio: 1827, bpm: 96, tiempos: 4,
      D: ['E4 E4 F4 G4', 'G4 F4 E4 D4', 'C4 C4 D4 E4', 'E4:1.5 D4:.5 D4:2', 'E4 E4 F4 G4', 'G4 F4 E4 D4', 'C4 C4 D4 E4', 'D4:1.5 C4:.5 C4:2',
        'D4 D4 E4 C4', 'D4 E4:.5 F4:.5 E4 C4', 'D4 E4:.5 F4:.5 E4 D4', 'C4 D4 G3:2', 'E4 E4 F4 G4', 'G4 F4 E4 D4', 'C4 C4 D4 E4', 'D4:1.5 C4:.5 C4:2'],
      I: ['C3+G3:4', 'B2+D3:4', 'E3+G3:4', 'C3+G3:2 B2+G3:2', 'C3+G3:4', 'B2+D3:4', 'E3+G3:4', 'B2+G3:2 E3+G3:2',
        'B2+G3:4', 'B2+G3:2 C3+G3:2', 'B2+G3:4', 'E3:2 B2+D3:2', 'C3+G3:4', 'B2+D3:4', 'E3+G3:4', 'B2+G3:2 C3+E3+G3:2'] },
    { id: 'minueto', t: 'Minueto en sol', au: 'Christian Petzold', co: 'Petzold', an: 'hacia 1720', murio: 1733, bpm: 104, tiempos: 3,
      D: ['D5 G4:.5 A4:.5 B4:.5 C5:.5', 'D5 G4 G4', 'E5 C5:.5 D5:.5 E5:.5 F#5:.5', 'G5 G4 G4', 'C5 D5:.5 C5:.5 B4:.5 A4:.5', 'B4 C5:.5 B4:.5 A4:.5 G4:.5', 'F#4 G4:.5 A4:.5 B4:.5 G4:.5', 'A4:3',
        'D5 G4:.5 A4:.5 B4:.5 C5:.5', 'D5 G4 G4', 'E5 C5:.5 D5:.5 E5:.5 F#5:.5', 'G5 G4 G4', 'C5 D5:.5 C5:.5 B4:.5 A4:.5', 'B4 C5:.5 B4:.5 A4:.5 G4:.5', 'A4 B4:.5 A4:.5 G4:.5 F#4:.5', 'G4:3'],
      I: ['G3+B3:3', 'B3:3', 'C4:3', 'B3:3', 'A3:3', 'G3:3', 'D3:3', 'D3+F#3:3', 'G3+B3:3', 'B3:3', 'C4:3', 'B3:3', 'A3:3', 'G3:3', 'D3+C4:3', 'G3+B3:3'] },
    { id: 'estrellita', t: 'Estrellita', au: 'Melodía francesa anónima', co: 'Anónima', an: '1761', murio: 0, bpm: 92, tiempos: 4,
      D: ['C4 C4 G4 G4', 'A4 A4 G4:2', 'F4 F4 E4 E4', 'D4 D4 C4:2', 'G4 G4 F4 F4', 'E4 E4 D4:2', 'G4 G4 F4 F4', 'E4 E4 D4:2', 'C4 C4 G4 G4', 'A4 A4 G4:2', 'F4 F4 E4 E4', 'D4 D4 C4:2'],
      I: ['E3:2 C3:2', 'F3:2 E3:2', 'D3:2 C3:2', 'B2:2 E3:2', 'E3:2 D3:2', 'C3:2 B2:2', 'E3:2 D3:2', 'C3:2 B2:2', 'E3:2 C3:2', 'F3:2 E3:2', 'D3:2 C3:2', 'B2+G3:2 C3+E3+G3:2'] }
  ];
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => PC[s[0]] + (s[1] === '#' ? 1 : 0) + 12 * (+s.slice(-1) + 1);
  CANC.forEach(c => {
    c.compases = c.D.length; c.total = c.compases * c.tiempos; c.notas = [];
    ['D', 'I'].forEach(h => c[h].forEach((txt, b) => {
      let t = b * c.tiempos;
      txt.split(' ').forEach(n => { const q = n.split(':'), dur = q[1] ? +q[1] : 1; if (q[0] !== '-') q[0].split('+').forEach(x => c.notas.push({ t, d: dur, m: midi(x), h, b })); t += dur; });
      if (Math.abs(t - (b + 1) * c.tiempos) > 1e-6) throw new Error('compás mal contado: ' + c.id + ' ' + h + (b + 1));
    }));
    c.notas.sort((a, b) => a.t - b.t || a.m - b.m); c.notas.forEach((n, i) => { n.i = i; });
    c.rango = {}; ['D', 'I'].forEach(h => { const v = c.notas.filter(n => n.h === h).map(n => n.m); c.rango[h] = [Math.min(...v), Math.max(...v)]; });
  });
  A.canciones = CANC; A.midi = midi;
})(window.Aprender = window.Aprender || {});
