/* Aprender · la escena (Decisión 229 (docs/decisiones/229-aprender-piano.md)): todo lo que se pinta. Los dos ambientes, los carriles,
   las notas, el teclado, la luz sobre las teclas y la perspectiva (homografía) de la zona de la pared. No sabe de botones ni de
   micrófono: lee de A.X lo que hay (S ajustes, R lo que pasa, P la Preparación, c la canción) y pinta. */
if (typeof window === "undefined") globalThis.window = globalThis;
(function (A) {
  const X = A.X = { S: null, R: null, P: null, c: null, objetivo: () => null, compas: () => 0 };
  /* ── Teoría y teclas ── */
  const NOMBRES = { do: ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'], c: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] };
  const BI = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6], NEG = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
  const bi = m => Math.floor(m / 12) * 7 + BI[m % 12], negra = m => !!NEG[m % 12];
  const nombre = (m, oct) => NOMBRES[X.S.nombres][m % 12] + (oct ? Math.floor(m / 12) - 1 : '');
  const blancas = (lo, hi) => bi(hi) - bi(lo) + 1;
  const COL = { I: '#8FD8F2', D: '#FFC466' }, OSC = { I: '#0B2A36', D: '#3A2406' };
  const quieto = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  /* dónde cae cada tecla de un teclado que va de p.lo a p.hi (blancas) entre p.x0 y p.x1 */
  function geo(p) {
    const n = blancas(p.lo, p.hi), w = (p.x1 - p.x0) / n, b0 = bi(p.lo);
    return { w, n, de: m => negra(m) ? { x: p.x0 + (bi(m) - b0 + 1) * w - w * .29, w: w * .58, c: p.x0 + (bi(m) - b0 + 1) * w } : { x: p.x0 + (bi(m) - b0) * w, w, c: p.x0 + (bi(m) - b0 + .5) * w } };
  }

  /* ── La perspectiva: la homografía exacta de 4 puntos a 4 puntos, y su matrix3d ── */
  function homo(s, d) {
    const M = []; for (let i = 0; i < 4; i++) { const [x, y] = s[i], [u, v] = d[i]; M.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); }
    for (let i = 0; i < 8; i++) { let p = i; for (let j = i + 1; j < 8; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; if (Math.abs(M[i][i]) < 1e-12) return null; for (let j = 0; j < 8; j++) if (j !== i) { const f = M[j][i] / M[i][i]; if (f) for (let k = i; k < 9; k++) M[j][k] -= f * M[i][k]; } }
    const h = M.map((f, i) => f[8] / f[i]); h.push(1); return h;
  }
  const por = (h, p) => { const w = h[6] * p[0] + h[7] * p[1] + h[8]; return [(h[0] * p[0] + h[1] * p[1] + h[2]) / w, (h[3] * p[0] + h[4] * p[1] + h[5]) / w]; };
  const m3d = h => 'matrix3d(' + [h[0], h[3], 0, h[6], h[1], h[4], 0, h[7], 0, 0, 1, 0, h[2], h[5], 0, h[8]].map(v => +v.toFixed(10)).join(',') + ')';
  const rect = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
  /* cuatro esquinas que sí forman una zona: convexa, en orden y con algo de área */
  function convexa(q) { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4], z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(z) < 1e-6) return false; if (!s) s = Math.sign(z); else if (Math.sign(z) !== s) return false; } return s > 0; }

  /* ── Los dos ambientes, hechos con código ── A · Halo: el halo de Alma como un eclipse detrás de piedras de río. B · Lago: tres
     volcanes y el lago antes de que amanezca. Oscuros a propósito: en la pared, lo negro es «sin luz» y las notas mandan. */
  const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function grad(x, x0, y0, x1, y1, ps) { const g = x.createLinearGradient(x0, y0, x1, y1); ps.forEach(p => g.addColorStop(p[0], p[1])); return g; }
  function anillo(x, cx, cy, r, f) {
    const g = grad(x, cx - r * .5, cy - r, cx + r * .5, cy + r, [[0, '#8FA5C8'], [.3, '#B8B6C8'], [.56, '#E9826A'], [.74, '#E3A47F'], [1, '#A98C93']]);
    x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = g; const n = 34; x.lineWidth = r / n * 1.7;
    for (let i = 0; i < n; i++) { const q = i / n; x.globalAlpha = f * .34 * Math.pow(1 - q, 2.6); x.beginPath(); x.arc(cx, cy, r * (1 + q * .95), 0, 7); x.stroke(); }
    x.globalAlpha = f * .9; x.lineWidth = Math.max(1.2, r * .008); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); x.restore();
  }
  function piedra(x, cx, cy, a, b, giro, luz) {
    x.save(); x.translate(cx, cy); x.rotate(giro); const g = x.createRadialGradient(a * .1, -b * .9, b * .1, 0, 0, a * 1.05); g.addColorStop(0, luz); g.addColorStop(.45, '#231C1C'); g.addColorStop(1, '#0D0B0C');
    x.fillStyle = g; x.beginPath(); x.moveTo(-a, b * .15); x.bezierCurveTo(-a * .95, -b * .85, -a * .3, -b * 1.05, a * .15, -b); x.bezierCurveTo(a * .75, -b * .95, a * 1.05, -b * .3, a, b * .2); x.bezierCurveTo(a * .9, b * .95, -a * .85, b, -a, b * .15); x.fill();
    x.globalAlpha = .5; x.lineWidth = Math.max(1, b * .03); x.strokeStyle = '#E3A47F'; x.beginPath(); x.moveTo(-a * .62, -b * .74); x.bezierCurveTo(-a * .25, -b * 1.02, a * .2, -b * 1.03, a * .58, -b * .84); x.stroke(); x.restore();
  }
  function fondo(x, W, H, amb, base) {
    const R = azar(7), L = Math.min(W, H * 1.6); x.clearRect(0, 0, W, H); x.globalAlpha = 1;
    if (amb === 'A') {
      x.fillStyle = grad(x, 0, 0, 0, base, [[0, '#09090C'], [.5, '#120F13'], [.82, '#2A1B1C'], [1, '#3B2320']]); x.fillRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) { x.globalAlpha = .12 + R() * .4; x.fillStyle = i % 3 ? '#D9D2CC' : '#E3A47F'; const s = (.5 + R() * 1.1) * L / 1400; x.beginPath(); x.arc(R() * W, R() * base * .72, s, 0, 7); x.fill(); } x.globalAlpha = 1;
      const r = Math.min(W * .3, base * .31), cy = base * .5; anillo(x, W / 2, cy, r, 1); const d = x.createRadialGradient(W / 2, cy - r * .3, r * .1, W / 2, cy, r); d.addColorStop(0, '#17131A'); d.addColorStop(1, '#0B0A0D'); x.fillStyle = d; x.beginPath(); x.arc(W / 2, cy, r * .995, 0, 7); x.fill();
      const h = Math.max(base * .1, Math.min(base * .15, W * .16)); for (let c = 0; c < 2; c++) { let px = -R() * h * 2; while (px < W + h * 2) { const a = h * (1.05 + R() * 1.5) * (c ? 1.15 : .8), b = a * (.34 + R() * .2), dis = Math.abs(px + a - W / 2) / (W / 2), l = dis < .35 ? '#8A5747' : dis < .7 ? '#553A34' : '#342A2C'; piedra(x, px + a, base - h * (c ? .02 : .5) + R() * h * .14, a, b, (R() - .5) * .16, l); px += a * (1.5 + R() * .35); } }
      x.fillStyle = grad(x, 0, base - h * .8, 0, base, [[0, 'rgba(9,8,9,0)'], [1, 'rgba(9,8,9,.75)']]); x.fillRect(0, base - h, W, H);
    } else {
      const ho = base * .66; x.fillStyle = grad(x, 0, 0, 0, ho, [[0, '#070C1C'], [.42, '#13203E'], [.72, '#33365A'], [.9, '#6E4A55'], [1, '#99604E']]); x.fillRect(0, 0, W, ho + 1);
      for (let i = 0; i < 130; i++) { const y = R() * ho * .62; x.globalAlpha = (.2 + R() * .6) * (1 - y / ho); x.fillStyle = '#E9EEF8'; x.beginPath(); x.arc(R() * W, y, (.45 + R() * R() * 1.3) * L / 1400, 0, 7); x.fill(); } x.globalAlpha = 1;
      const cerros = (y0, col, f) => { x.beginPath(); x.moveTo(-5, ho + 2); for (let i = 0; i <= 160; i++) { const u = i / 160; x.lineTo(u * W, y0 - f(u) * ho); } x.lineTo(W + 5, ho + 2); x.fillStyle = col; x.fill(); };
      const cono = (u, c, a, h, k) => { const d = Math.abs(u - c) / a; return d > 1 ? 0 : h * Math.pow(1 - d, k) * (d < .07 ? .985 : 1); }, rug = u => .006 * Math.sin(u * 61) + .004 * Math.sin(u * 137 + 1);
      cerros(ho, grad(x, 0, ho * .55, 0, ho, [[0, '#2A2F52'], [1, '#5A4356']]), u => .07 + .03 * Math.sin(u * 7 + 1) + .02 * Math.sin(u * 17) + rug(u));
      cerros(ho, grad(x, 0, ho * .4, 0, ho, [[0, '#161C38'], [1, '#3A3048']]), u => Math.max(cono(u, .27, .24, .47, 1.25), cono(u, .43, .2, .4, 1.3), .03) + rug(u));
      cerros(ho, grad(x, 0, ho * .5, 0, ho, [[0, '#0D1228'], [1, '#221E33']]), u => Math.max(cono(u, .79, .27, .42, 1.2), .012) + rug(u));
      for (let i = 0; i < 3; i++) { const y = ho * (.9 + i * .04); x.fillStyle = grad(x, 0, y - ho * .05, 0, y + ho * .035, [[0, 'rgba(201,150,140,0)'], [.6, 'rgba(201,150,140,.13)'], [1, 'rgba(201,150,140,0)']]); x.fillRect(0, y - ho * .05, W, ho * .09); }
      x.fillStyle = grad(x, 0, ho, 0, base, [[0, '#6E4A4C'], [.16, '#3D3550'], [.5, '#172040'], [1, '#080C1A']]); x.fillRect(0, ho, W, H - ho);
      x.save(); x.globalAlpha = .55; x.beginPath(); x.moveTo(W * .1, ho); x.lineTo(W * .27, ho * 1.2); x.lineTo(W * .35, ho * 1.1); x.lineTo(W * .43, ho * 1.17); x.lineTo(W * .6, ho); x.fillStyle = '#141A34'; x.fill(); x.beginPath(); x.moveTo(W * .54, ho); x.lineTo(W * .79, ho * 1.19); x.lineTo(W * 1.02, ho); x.fillStyle = '#0D1228'; x.fill(); x.restore();
      for (let i = 0; i < 46; i++) { const u = .5 + (R() - .5) * 1.02, s = (.8 + R() * 1.3) * L / 1400, a = .35 + R() * .6; x.globalAlpha = a; x.fillStyle = '#F2B98A'; x.beginPath(); x.arc(u * W, ho - R() * ho * .012, s, 0, 7); x.fill(); x.globalAlpha = a * .22; x.fillRect(u * W - s * .5, ho + 2, s, ho * (.02 + R() * .05)); } x.globalAlpha = 1;
    }
  }
  /* brillos ya pintados, uno por color: más baratos que una sombra por cuadro */
  const BRILLO = {}; function brillo(col) { if (!BRILLO[col]) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, col + 'CC'); g.addColorStop(.35, col + '55'); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); BRILLO[col] = c; } return BRILLO[col]; }

  /* ── La clase ── igual en el teléfono, el iPad y la pared; solo cambia E: { W, H, u (escala), pared, ver (tiempos a la vista),
     paneles: [{ x0, x1, y0, yt (línea de toque), y1, lo, hi, manos }] } */
  function pintar(x, E, ahora) { x.clearRect(0, 0, E.W, E.H); vivo(x, E, ahora); E.paneles.forEach(p => panel(x, E, p, ahora)); }
  function vivo(x, E, ahora) {
    const S = X.S, R = X.R, base = E.paneles[E.paneles.length - 1].yt, t = quieto.matches ? 0 : ahora / 1000, W = E.W, a = S.luces ? 1 : .35; x.save();
    if (S.amb === 'A') {
      const r = Math.min(W * .3, base * .31), cy = base * .5, k = r * 2.1; x.globalCompositeOperation = 'lighter'; x.globalAlpha = a * (.1 + .05 * Math.sin(t * .8) + .22 * R.calor); x.drawImage(brillo('#E9826A'), W / 2 - k, cy - k, k * 2, k * 2);
      x.fillStyle = '#E3A47F'; for (let i = 0; i < 22; i++) { const q = (i * .137 + t * (.008 + i % 5 * .002)) % 1; x.globalAlpha = a * .5 * Math.sin(q * Math.PI); x.beginPath(); x.arc((i * .619 % 1) * W + Math.sin(t * .3 + i) * 12, base * (1 - q), E.u * (1 + i % 3 * .5), 0, 7); x.fill(); }
    } else {
      const ho = base * .66; x.globalCompositeOperation = 'lighter'; x.fillStyle = '#D9A08C';
      for (let i = 0; i < 26; i++) { const q = Math.pow((i + .5) / 26, 1.6), y = ho + (base - ho) * q, l = W * (.03 + .07 * q) * (1 + .5 * Math.sin(t * .7 + i * 2)); x.globalAlpha = a * (.05 + .11 * (1 - q)) * (.6 + .4 * Math.sin(t * 1.1 + i * 1.7)); x.fillRect(W * ((i * .381) % 1) + Math.sin(t * .35 + i) * 24 - l / 2, y, l, Math.max(1, E.u * (1 + q))); }
      R.fx.forEach(f => { const q = (ahora - f.t) / 1300; if (q > 1 || f.c == null) return; x.globalAlpha = (1 - q) * .4; x.strokeStyle = COL[f.h]; x.lineWidth = E.u * 1.6; for (let k = 0; k < 2; k++) { x.beginPath(); x.ellipse(f.c, ho + (base - ho) * .55, W * (.02 + .12 * q) * (1 - k * .35), W * (.004 + .018 * q) * (1 - k * .35), 0, 0, 7); x.stroke(); } });
    }
    x.restore();
  }
  /* izquierda = círculo · derecha = rombo: se distinguen sin ver el color */
  function cabeza(x, h, cx, cy, r) { x.beginPath(); if (h === 'D') { r *= 1.22; x.moveTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r, cy); x.closePath(); } else x.arc(cx, cy, r, 0, 7); }
  let _letra = '';   // el lienzo no lee var(): se pide una vez, al dibujar
  const letraAlma = () => _letra || (_letra = getComputedStyle(document.documentElement).getPropertyValue('--letra-alma').trim() || 'Montserrat, sans-serif');
  const letra = (px, peso) => (peso || 700) + ' ' + px + 'px Montserrat, -apple-system, system-ui, "Segoe UI", sans-serif';
  function panel(x, E, p, ahora) {
    const S = X.S, R = X.R, c = X.c, g = geo(p), alto = p.yt - p.y0, u = E.u, dentro = !E.pared && g.w >= 38, r = E.pared ? Math.min(20 * u, g.w * .62) : dentro ? Math.min(17, g.w * .4) : Math.max(7, Math.min(13, g.w * .42)), ppb = alto / E.ver, y = t => p.yt - r * 1.5 - (t - R.pos) * ppb, sig = X.objetivo(), enc = {};
    const mia = h => p.manos.indexOf(h) >= 0, activa = h => S.manos === '2' || S.manos === h, cabe = m => m >= p.lo && m <= p.hi;
    x.save(); x.beginPath(); x.rect(0, p.y0, E.W, p.y1 - p.y0); x.clip();
    if (S.luces) {
      x.lineWidth = Math.max(1, u); x.strokeStyle = '#fff'; for (let m = p.lo; m <= p.hi; m++) if (m % 12 === 0 || m % 12 === 5) { const k = g.de(m); x.globalAlpha = m % 12 ? .07 : .16; x.beginPath(); x.moveTo(k.x, p.y0); x.lineTo(k.x, p.yt); x.stroke(); }
      x.font = letra(E.pared ? 22 * u : 12, 600); x.textBaseline = 'bottom'; x.textAlign = 'left'; x.fillStyle = '#fff';
      for (let b = Math.max(0, Math.floor(R.pos / c.tiempos)); b <= c.compases; b++) { const yb = y(b * c.tiempos) + r * 1.5; if (yb < p.y0) break; if (yb > p.yt) continue; x.globalAlpha = .2; x.fillRect(p.x0, yb, p.x1 - p.x0, Math.max(1, u)); if (b < c.compases) { x.globalAlpha = .7; x.fillText(b + 1, p.x0 + 6 * u, yb - 3 * u); } }
      const vis = c.notas.filter(n => mia(n.h) && cabe(n.m) && n.t < R.pos + E.ver + 1 && n.t + n.d > R.pos - .02 && n.t >= R.a - .01 && n.t < R.b - .01);
      vis.reverse().forEach(n => {
        const k = g.de(n.m), y0 = y(n.t), y1 = y(n.t + n.d) + r * 1.1, act = activa(n.h), lista = !!sig && act && Math.abs(n.t - sig.t) < 1e-6, col = COL[n.h], hecha = act ? R.hechas.has(n.i) : n.t < R.pos, tope = Math.max(p.y0 - 40, y1), an = r * .42;
        if (hecha && n.t <= R.pos) { const q = Math.min(1, (n.t + n.d - R.pos) / .3); x.globalAlpha = .5 * Math.max(0, q) * (act ? 1 : .35); x.fillStyle = col; x.beginPath(); x.roundRect(k.c - r * .38, Math.min(tope, p.yt - 2), r * .76, Math.max(0, p.yt - tope), r * .38); x.fill(); return; }
        x.globalAlpha = act ? 1 : .3;
        if (lista) { const late = quieto.matches ? .5 : .5 + .5 * Math.sin(ahora / 260), gl = r * (4.2 + late * 1.2); x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .55 + .35 * late; x.drawImage(brillo(col), k.c - gl, y0 - gl, gl * 2, gl * 2); x.restore(); x.save(); x.globalAlpha = .75; x.fillStyle = col; x.fillRect(k.c - Math.max(1, u), y0, Math.max(2, 2 * u), Math.max(0, p.yt - y0)); x.restore(); }
        x.beginPath(); x.roundRect(k.c - an, tope, an * 2, Math.max(an, y0 - tope), an); x.lineWidth = Math.max(1.5, 2.4 * u);
        if (n.h === 'D') { x.fillStyle = grad(x, 0, y1, 0, y0 + 1, [[0, col + '88'], [1, col]]); x.fill(); } else { x.fillStyle = 'rgba(8,18,26,.55)'; x.fill(); x.strokeStyle = col; x.stroke(); }
        cabeza(x, n.h, k.c, y0, r); x.lineWidth = Math.max(2, 3.4 * u); x.strokeStyle = 'rgba(8,8,12,.8)'; x.stroke(); const ya = lista && sig.oidas.has(n.m); x.fillStyle = lista && !ya ? '#fff' : col; x.fill(); if (lista) { x.lineWidth = Math.max(2, 3 * u); x.strokeStyle = col; x.stroke(); }
        const txt = nombre(n.m); if (dentro) { x.textAlign = 'center'; x.fillStyle = OSC[n.h]; x.font = letra(12, 800); x.textBaseline = 'middle'; x.fillText(txt, k.c, y0 + .5); return; }
        if (E.pared && !act) return; const px = E.pared ? (lista ? 34 : 25) * u : 12; x.font = letra(px, 800); x.textBaseline = 'middle';
        const cerca = o => o !== n && Math.abs(o.t - n.t) < 1e-6 && o.m > n.m && g.de(o.m).c - k.c < x.measureText(txt).width + r * 3.4, izq = vis.some(cerca); x.textAlign = izq ? 'right' : 'left'; const tx = k.c + r * (izq ? -1.5 : 1.5);
        x.lineWidth = px * .22; x.lineJoin = 'round'; x.strokeStyle = 'rgba(8,8,12,.75)'; x.strokeText(txt, tx, y0); x.fillStyle = lista ? '#fff' : col; x.fillText(txt, tx, y0);
      });
      if (sig) sig.notas.forEach(n => { if (mia(n.h)) enc[n.m] = n.h; });
    } else {
      /* Ahora sin luces: solo el compás y una marca por cada cosa que toca en él */
      if (p === E.paneles[0]) { const b = X.compas(), gs = R.grupos.filter(q => q.b === b), s = E.pared ? 22 * u : 8, cx = (p.x0 + p.x1) / 2, cy = p.y0 + alto * .5; x.globalAlpha = .9; x.fillStyle = '#F5F2EE'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '400 ' + (E.pared ? 163 * u : Math.min(72, alto * .26)) + 'px ' + letraAlma(); x.fillText(b + 1, cx, cy - s * 2.4); gs.forEach((q, i) => { cabeza(x, q.notas[0].h, cx + (i - (gs.length - 1) / 2) * s * 3.4, cy + (E.pared ? s * 5 : Math.min(84, alto * .3) * .62), s); x.lineWidth = Math.max(1.5, 2 * u); x.strokeStyle = COL[q.notas[0].h]; x.stroke(); if (q.ok) { x.fillStyle = COL[q.notas[0].h]; x.fill(); } }); }
      if (sig && ahora < R.pista) sig.notas.forEach(n => { if (mia(n.h)) enc[n.m] = n.h; });
    }
    R.fx = R.fx.filter(f => ahora - f.t < 1300);
    R.fx.forEach(f => { if (!mia(f.h) || !cabe(f.m)) return; const k = g.de(f.m), q = (ahora - f.t) / 700; f.c = k.c; if (q > 1 || !S.luces) return; x.save(); x.globalCompositeOperation = 'lighter'; const e = Math.pow(1 - q, 2), al = alto * (.25 + .3 * q), gl = g.w * (1.6 + 2 * q) + 20 * u; x.globalAlpha = e * .55; x.fillStyle = grad(x, 0, p.yt - al, 0, p.yt, [[0, COL[f.h] + '00'], [1, COL[f.h]]]); x.fillRect(k.c - g.w * .4, p.yt - al, g.w * .8, al); x.globalAlpha = e; x.drawImage(brillo(COL[f.h]), k.c - gl, p.yt - gl, gl * 2, gl * 2); x.restore(); });
    teclado(x, E, p, g, enc, ahora); x.restore();
  }
  /* el teclado: el de tocar en la pantalla y el que se alinea con el de verdad en la pared */
  function teclado(x, E, p, g, enc, ahora) {
    const S = X.S, R = X.R, h = p.y1 - p.yt, rad = Math.min(7, g.w * .14), u = E.u, vb = grad(x, 0, p.yt, 0, p.y1, E.pared ? [[0, '#8F887E'], [.2, '#CFC7BC'], [1, '#DDD6CB']] : [[0, '#CFC9C0'], [.7, '#F1ECE4'], [1, '#D8D3CB']]), late = quieto.matches ? 1 : .72 + .28 * Math.sin(ahora / 260);
    x.globalAlpha = 1; x.fillStyle = '#0A0A09'; x.fillRect(p.x0 - 2 * u, p.yt, p.x1 - p.x0 + 4 * u, h);
    for (let pasada = 0; pasada < 2; pasada++) for (let m = p.lo; m <= p.hi; m++) {
      if (negra(m) !== !!pasada) continue; const k = g.de(m), al = pasada ? h * .61 : h, an = Math.max(.5, g.w * .018), ab = R.abajo[m], e = enc[m], mal = R.mal && R.mal.m === m && ahora - R.mal.t < 1800;
      x.beginPath(); x.roundRect(k.x + an, p.yt + (E.pared ? 0 : 1), k.w - an * 2, al - (pasada ? 0 : 2), [0, 0, rad, rad]); x.globalAlpha = 1; x.fillStyle = pasada ? '#171614' : vb; x.fill();
      if (e) { x.globalAlpha = (S.luces ? 1 : .55) * late; x.fillStyle = COL[e]; x.fill(); x.globalAlpha = 1; if (E.pared) { x.lineWidth = 2 * u; x.strokeStyle = '#fff'; x.stroke(); } }
      else if (ab) { x.globalAlpha = .85; x.fillStyle = mal ? '#9A938A' : ab.h ? COL[ab.h] : '#C9B49A'; x.fill(); x.globalAlpha = 1; }
      if (mal) { const s = Math.min(k.w * .24, 9 * Math.max(1, u)), cy = p.yt + al * .52; x.strokeStyle = pasada ? '#F1ECE4' : '#3B3733'; x.lineWidth = Math.max(2, 2.5 * u); x.beginPath(); x.moveTo(k.c - s, cy - s); x.lineTo(k.c + s, cy + s); x.moveTo(k.c + s, cy - s); x.lineTo(k.c - s, cy + s); x.stroke(); }
      if (e) { cabeza(x, e, k.c, p.yt + al * (pasada ? .74 : .66), Math.min(k.w * .2, 8 * Math.max(1, u))); x.fillStyle = OSC[e]; x.fill(); }
      if (!E.pared && !pasada && g.w >= 24) { x.fillStyle = '#5F5952'; x.textAlign = 'center'; x.textBaseline = 'bottom'; x.font = letra(12, 700); x.fillText(m % 12 ? nombre(m) : nombre(m, 1), k.c, p.y1 - 9); }
      if (!E.pared && E.letras && E.letras[m]) { x.fillStyle = pasada ? '#B9B1A7' : '#6F6861'; x.textAlign = 'center'; x.textBaseline = 'bottom'; x.font = letra(12, 500); x.fillText(E.letras[m], k.c, pasada ? p.yt + al - 8 : p.y1 - 26); }
      if (E.pared && !pasada && m % 12 === 0 && g.w > 18 * u) { x.fillStyle = '#57514B'; x.textAlign = 'center'; x.textBaseline = 'bottom'; x.font = letra(Math.min(20 * u, g.w * .5), 700); x.fillText(nombre(m), k.c, p.y1 - 6 * u); }
    }
    x.globalAlpha = 1; x.fillStyle = grad(x, 0, p.yt - 3 * u, 0, p.yt + 2 * u, [[0, 'rgba(255,255,255,0)'], [.6, 'rgba(255,240,225,.75)'], [1, 'rgba(0,0,0,.5)']]); x.fillRect(p.x0, p.yt - 3 * u, p.x1 - p.x0, 5 * u);
  }
  /* la luz sobre las teclas de verdad: solo las que tocan (lo demás, negro = sin luz) */
  function luzTeclas(x, W, H, ahora) {
    const S = X.S, R = X.R, P = X.P, g = geo({ x0: 0, x1: W, lo: P.lo, hi: P.hi }), sig = S.luces ? X.objetivo() : null, late = quieto.matches ? 1 : .75 + .25 * Math.sin(ahora / 260);
    x.globalAlpha = 1; x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(143,165,200,.12)'; x.fillRect(0, 0, W, H);
    const una = (m, col, al) => { if (m < P.lo || m > P.hi) return; const k = g.de(m); x.globalAlpha = al; x.fillStyle = col; x.fillRect(k.x, 0, k.w, negra(m) ? H * .62 : H); };
    if (sig) sig.notas.forEach(n => una(n.m, COL[n.h], late)); R.fx.forEach(f => { const q = (ahora - f.t) / 500; if (q < 1) una(f.m, '#fff', 1 - q); }); x.globalAlpha = 1;
  }

  /* ── El muro: la clase puesta en perspectiva ── un cuadro con la clase, otro con la luz de las teclas y la cuadrícula. */
  function Muro(cont) {
    const el = (t, c, p) => { const e = document.createElement(t); e.className = c; e.setAttribute('aria-hidden', 'true'); p.appendChild(e); return e; };
    this.el = el('div', 'muro', cont); this.zona = el('div', 'm-zona', this.el); this.f = el('canvas', '', this.zona); this.c = el('canvas', '', this.zona); this.luz = el('canvas', 'm-luz', this.el); this.luz.width = 1600; this.luz.height = 180; this.reja = el('canvas', 'm-reja', this.el); this.W = 0; this.sello = '';
  }
  Muro.prototype.medir = function (W, H) { if (this.W === W && this.H === H) return; this.W = W; this.H = H; [this.f, this.c, this.reja].forEach(c => { c.width = W; c.height = H; }); this.sello = ''; };
  /* zona y luz: cuatro esquinas en px del contenedor; aspecto: ancho/alto de la zona en la pared */
  Muro.prototype.poner = function (zona, luz, aspecto) {
    const an = Math.round((aspecto ? 1600 : 1920) * Math.max(.6, this.esc || 1)); this.medir(an, Math.round(aspecto ? an / Math.max(1.1, Math.min(3.2, aspecto)) : an * .5625));
    const h = homo(rect(this.W, this.H), zona); if (h) { this.h = h; this.zona.style.transform = this.reja.style.transform = m3d(h); }
    this.luz.hidden = !luz; if (luz) { const k = homo(rect(1600, 180), luz); if (k) this.luz.style.transform = m3d(k); }
  };
  Muro.prototype.escena = function () { const P = X.P, W = this.W, H = this.H, y1 = H, yt = H * .87, pl = this.plana, a = pl ? .02 : P.u0, b = pl ? .98 : P.u1; return { W, H, u: H / 1080 * (pl ? 1 : 1.12), pared: true, ver: 4.6, paneles: [{ x0: a * W, x1: b * W, y0: 0, yt, y1, lo: P.lo, hi: P.hi, manos: 'DI' }] }; };
  Muro.prototype.cuadro = function (ahora, conClase, texto) {
    const E = this.escena(), s = X.S.amb + this.W + 'x' + this.H; if (conClase && this.sello !== s) { fondo(this.f.getContext('2d'), this.W, this.H, X.S.amb, E.paneles[0].yt); this.sello = s; }
    this.f.style.opacity = X.S.luces ? 1 : .3; const x = this.c.getContext('2d'); if (conClase) { pintar(x, E, ahora); rotulos(x, E, texto); } if (!this.luz.hidden) luzTeclas(this.luz.getContext('2d'), 1600, 180, ahora);
  };
  /* lo que se lee en la pared: qué se toca, el compás y lo que Alma dice */
  function rotulos(x, E, texto) {
    const u = E.u, c = X.c, R = X.R, m = 40 * u; x.globalAlpha = 1; x.fillStyle = grad(x, 0, 0, 0, 190 * u, [[0, 'rgba(8,8,12,.94)'], [.6, 'rgba(8,8,12,.7)'], [1, 'rgba(8,8,12,0)']]); x.fillRect(0, 0, E.W, 190 * u); x.textBaseline = 'top'; x.lineJoin = 'round';
    const di = (t, px, py, al, f, col) => { x.font = f; x.textAlign = al; x.lineWidth = 6 * u; x.strokeStyle = 'rgba(8,8,12,.55)'; x.strokeText(t, px, py); x.fillStyle = col; x.fillText(t, px, py); };
    di(c.t, m, 30 * u, 'left', '500 ' + 40 * u + 'px ' + letraAlma(), '#F5F2EE'); di('Compás ' + (X.compas() + 1) + ' de ' + c.compases + (R.vueltas ? ' · vuelta ' + (R.vueltas + 1) : ''), m, 88 * u, 'left', letra(24 * u, 600), '#D9D2CC');
    [['I', 'Izquierda'], ['D', 'Derecha']].forEach((q, i) => { const px = E.W - m - (1 - i) * 200 * u; x.font = letra(24 * u, 600); const w = x.measureText(q[1]).width; di(q[1], px, 38 * u, 'right', letra(24 * u, 600), '#D9D2CC'); cabeza(x, q[0], px - w - 22 * u, 50 * u, 10 * u); x.fillStyle = COL[q[0]]; x.fill(); });
    if (texto) { x.font = letra(34 * u, 700); const w = x.measureText(texto).width + 64 * u, px = E.W / 2 - w / 2; x.fillStyle = 'rgba(10,9,10,.72)'; x.beginPath(); x.roundRect(px, 112 * u, w, 66 * u, 33 * u); x.fill(); x.fillStyle = '#F5F2EE'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, E.W / 2, 146 * u); }
  }
  /* la cuadrícula de la Preparación, y sus líneas de las teclas */
  Muro.prototype.cuadricula = function (guias) {
    const x = this.reja.getContext('2d'), W = this.W, H = this.H, P = X.P; x.clearRect(0, 0, W, H); x.lineJoin = 'miter';
    const lin = (a, b, c, d) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }, todas = () => { for (let i = 0; i <= 12; i++) lin(W * i / 12, 0, W * i / 12, H); for (let j = 0; j <= 6; j++) lin(0, H * j / 6, W, H * j / 6); };
    if (!guias) { x.fillStyle = 'rgba(233,130,106,.10)'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(12,10,10,.55)'; x.lineWidth = 9; todas(); x.strokeStyle = '#FFF6EC'; x.lineWidth = 4; todas(); return; }
    x.fillStyle = 'rgba(12,10,12,.5)'; x.fillRect(0, 0, W, H); const p = { x0: P.u0 * W, x1: P.u1 * W, lo: P.lo, hi: P.hi }, g = geo(p), yt = H * .82;
    for (let m = P.lo; m <= P.hi; m++) if (m % 12 === 0) { const k = g.de(m); x.strokeStyle = 'rgba(255,246,236,.6)'; x.lineWidth = 3; lin(k.x, H * .1, k.x, yt); x.fillStyle = '#FFF6EC'; x.font = letra(44, 700); x.textAlign = 'left'; x.fillText(nombre(m, 1), k.x + 8, H * .1 + 40); }
    x.strokeStyle = '#E9826A'; x.lineWidth = 7; lin(p.x0, 0, p.x0, H); lin(p.x1, 0, p.x1, H);
    for (let m = P.lo; m <= P.hi; m++) if (!negra(m)) { const k = g.de(m); x.fillStyle = m === P.lo || m === P.hi ? '#E9826A' : '#E8E1D7'; x.fillRect(k.x + 1, yt, k.w - 2, H - yt); }
    for (let m = P.lo; m <= P.hi; m++) if (negra(m)) { const k = g.de(m); x.fillStyle = '#171614'; x.fillRect(k.x, yt, k.w, (H - yt) * .6); }
  };
  A.calidad = 1;
  Object.assign(A, { geo, bi, negra, nombre, blancas, homo, por, m3d, rect, convexa, fondo, pintar, Muro, letra, COL, quieto, grad });
})(window.Aprender = window.Aprender || {});
