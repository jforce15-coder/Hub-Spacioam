// Wearables de Alma (alma/wearables.html, Decisión 236 (docs/decisiones/236-wearables.md)).
// La gafa en 3D, el sol, las letras que salen al explorar y la cámara en vivo para probárselas. La imagen de la cámara no sale del aparato ni se guarda.
import {camara} from './wearables-camara.js?v=2026-12-28d';
const $ = i => document.getElementById(i), mez = (a, b, t) => a + (b - a) * t, lim = (a, b, x) => Math.max(a, Math.min(b, x)), paso = (a, b, x) => { x = lim(0, 1, (x - a) / (b - a)); return x * x * (3 - 2 * x); };
const M = [['negro', 'Negro', '#3a3a3f', '#0d0d0f'], ['caoba', 'Caoba', '#7a3a1a', '#1f0b07'], ['verde', 'Verde', '#7d9c5b', '#34462a'], ['arena', 'Arena', '#cdb499', '#97795c']];
const C = [['Amber', 'Ámbar', '#b06822'], ['Ruby', 'Rubí', '#a83e52'], ['Amethyst', 'Amatista', '#7a589e'], ['Sapphire', 'Zafiro', '#3a68a8'], ['Emerald', 'Esmeralda', '#347c62']];
// Cada función: dónde está en la gafa, hacia dónde mira y qué dice. Datos de la ficha de Meta.
const F = [
  {p: [.0668, .0166, .0600], n: [0, .05, 1], t: 'Cámara de 12 MP', d: 'Ve muy ancho, 100°, y graba en 3K.'},
  {p: [-.0668, .0166, .0600], n: [0, .05, 1], t: 'Luz de aviso', d: 'Se enciende cuando grabas.'},
  {p: [.0400, -.0040, .0585], n: [0, 0, 1], t: 'Cristal degradado', d: 'Más color arriba. Baja el sol y míralo cambiar.'},
  {p: [0, .0105, .0630], n: [0, .35, 1], t: '59,9 gramos', d: 'Es todo lo que pesan.'},
  {p: [-.0722, .0236, .0340], n: [-.25, 1, 0], t: 'Botón de captura', d: 'Fotos y vídeo sin sacar el teléfono.'},
  {p: [.0752, .0100, .0060], n: [1, .1, 0], t: 'Más de 8 horas', d: 'Y hasta 40 más con el estuche.'},
  {p: [.0705, .0185, -.0315], n: [-.2, 1, -.1], t: 'Altavoces abiertos', d: 'Suenan sin taparte los oídos.'},
  {p: [-.0705, .0020, -.0315], n: [.2, -1, -.1], t: 'Altavoces abiertos', d: 'Suenan sin taparte los oídos.'},
  {p: [.0118, -.0050, .0500], n: [-.35, 0, -1], t: '6 micrófonos', d: 'Dos aquí, dos en las varillas y dos al frente.'},
  {p: [-.0125, -.0090, .0490], n: [.35, 0, -1], t: 'Almohadillas', d: 'Se ajustan a tu nariz en tres posiciones.'},
  {p: [.0655, .0110, .0440], n: [-.8, .1, -.8], t: 'Bisagras de extensión', d: 'Se abren un poco más para no apretar.'}];
const s = {m: 'negro', c: 'Amber', h: .82}, Q = new URLSearchParams(location.search);
if (M.some(x => x[0] === Q.get('m'))) s.m = Q.get('m'); if (C.some(x => x[0] === Q.get('c'))) s.c = Q.get('c'); $('compra').hidden = Q.get('comprar') !== '1';   // el color que ya venía elegido
// El abanico: cada varilla es un sector que nace del botón de la esquina (234, 230), del pulgar hacia arriba.
const AX = 234, AY = 230, A0 = 170, A1 = 280, ANILLO = [[46, 104], [112, 178]], punto = (r, a) => [AX + Math.cos(a * Math.PI / 180) * r, AY + Math.sin(a * Math.PI / 180) * r].map(x => x.toFixed(1)).join(' ');
const varilla = (lista, k) => lista.map((x, i) => { const [r0, r1] = ANILLO[k], w = (A1 - A0) / lista.length, a = A0 + w * i + 145 / r1, b = A0 + w * (i + 1) - 145 / r1, m = (a + b) / 2, id = 'v' + k + i, [c, d] = k ? [x[2], x[2] + 'b0'] : [x[2], x[3]];
  $('tonos').insertAdjacentHTML('beforeend', `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${AX}" cy="${AY}" r="${r1}"><stop offset="${r0 / r1}" stop-color="${d}"/><stop offset="1" stop-color="${c}"/></radialGradient>`);
  return `<g class="va" data-v="${x[0]}" role="button" tabindex="-1" aria-label="${x[1]}" style="--a:${(m - 180).toFixed(1)}deg;--r:${(i * 26 + k * 50)}ms;--x:${(Math.cos(m * Math.PI / 180) * 13).toFixed(1)}px;--y:${(Math.sin(m * Math.PI / 180) * 13).toFixed(1)}px"><path fill="url(#${id})" stroke="url(#${id})" d="M${punto(r0, a)}A${r0} ${r0} 0 0 1 ${punto(r0, b)}L${punto(r1, b)}A${r1} ${r1} 0 0 0 ${punto(r1, a)}Z"/></g>`; }).join('');
$('mont').innerHTML = varilla(M, 0); $('cris').innerHTML = varilla(C, 1);
let e3 = null, sucio = true, corre = false;
const pide = () => { sucio = true; if (!corre && e3 && !puestas) { corre = true; antes = performance.now(); hueco = 0; requestAnimationFrame(cuadro); } };
const pinta = () => {
  const m = M.find(x => x[0] === s.m), c = C.find(x => x[0] === s.c), t = m[1] + ' con ' + c[1].toLowerCase();
  $('cual').textContent = $('nombre').textContent = t; $('paleta').style.setProperty('--m', m[3]); $('paleta').style.setProperty('--c', c[2]); $('paleta').setAttribute('aria-label', 'Colores: ' + t);
  for (const b of $('mont').children) b.setAttribute('aria-pressed', b.dataset.v === s.m); for (const b of $('cris').children) b.setAttribute('aria-pressed', b.dataset.v === s.c);
  if (e3) { e3.montura(s.m); e3.cristal(c[2]); pide(); }
};
let abierto = false; const abre = si => { if (abierto === si) return; abierto = si; if (e3) pide(); document.body.classList.toggle('abanico', si); $('paleta').setAttribute('aria-expanded', si); for (const b of document.querySelectorAll('.va')) b.tabIndex = si ? 0 : -1; };
const pon = (k, x) => { if (x && s[k] !== x) { s[k] = x; pinta(); } };
for (const [i, k] of [['mont', 'm'], ['cris', 'c']]) { const f = e => { const b = e.target.closest('.va'); if (b) pon(k, b.dataset.v); }; $(i).addEventListener('click', f); $(i).addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(e); } }); }
// Un toque lo deja abierto; deslizar el pulgar sin soltar recorre las varillas y al soltar se cierra.
{ let d = null; const p = $('paleta'), bajo = e => { const q = p.getBoundingClientRect(), x = e.clientX - q.left - q.width / 2, y = e.clientY - q.top - q.height / 2, r = Math.hypot(x, y); if (r < 42 || r > 260) return; const a = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360, k = r < 108 ? 0 : 1, l = k ? C : M; if (a < 130 || a > 320) return; pon(k ? 'c' : 'm', l[lim(0, l.length - 1, Math.floor((a - A0) / (A1 - A0) * l.length))][0]); };
  p.addEventListener('pointerdown', e => { d = {x: e.clientX, y: e.clientY, va: false, era: abierto}; try { p.setPointerCapture(e.pointerId); } catch (x) {} abre(true); });
  p.addEventListener('pointermove', e => { if (!d) return; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) d.va = true; if (d.va) bajo(e); });
  p.addEventListener('pointerup', () => { if (d && (d.va || d.era)) abre(false); d = null; }); p.addEventListener('pointercancel', () => { if (d) abre(false); d = null; });
  p.addEventListener('click', e => { if (!e.detail) abre(!abierto); });
  $('velar').addEventListener('click', () => abre(false)); addEventListener('keydown', e => { if (e.key === 'Escape') abre(false); }); }

// ——— Vista ———
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, cv = $('c');
let an = 1, al = 1, dpr = Math.min(devicePixelRatio || 1, 2), antes = 0, n = 0, lentos = 0, base = .6, hueco = 0, costo = 0, pesados = 0;
const v = {giro: -.55, alto: .17, z: 1, m: [0, 0, 0], h: quieto ? s.h : 0, uv: 0, foco: .5}, ve = {g: 0, a: 0}; let vuelo = null, ini = quieto ? 0 : -1;
let puestas = false;
const MIN = 1, MAX = 6.5, ancha = () => an / al > 1.05;
const estado = () => { const k = paso(1, 1.7, v.z); return {giro: v.giro, alto: v.alto, dist: base / v.z, mira: e3.vec(v.m), h: v.h, uv: v.uv, foco: v.foco, x: 0, y: mez(ancha() ? .03 : .07, 0, k), sx: 32 / an, sy: 1 - yAstro() / al}; };
const caja = () => ({y: al * .19, a: al * .44}), yAstro = () => { const c = caja(); return c.y + 14 + (1 - v.h) * (c.a - 28); };
const cuadro = ahora => {
  if (puestas) { corre = false; return; }
  const bruto = (ahora - antes) / 1000 - hueco, real = lim(.001, .3, bruto), dt = Math.min(.05, real); antes = ahora; let mueve = sucio; sucio = false;
  if (ini >= 0 && ini < 1) { ini = Math.min(1, ini + dt / 2.6); const t = 1 - Math.pow(1 - ini, 3); v.h = s.h * t; if (!vuelo && !dedos.size) v.giro = mez(-1.15, -.55, t); mueve = true; }
  else if (Math.abs(v.h - s.h) > .0015) { v.h += (s.h - v.h) * (1 - Math.exp(-dt * 11)); mueve = true; } else if (v.h !== s.h) { v.h = s.h; mueve = true; }
  const uv = paso(.14, .55, v.h); if (Math.abs(uv - v.uv) > .004) { v.uv += (uv - v.uv) * (1 - Math.exp(-dt * 2.4)); mueve = true; } else if (v.uv !== uv) { v.uv = uv; mueve = true; }
  if (vuelo) { vuelo.t = Math.min(1, vuelo.t + real / (quieto ? .01 : vuelo.d)); const t = paso(0, 1, vuelo.t), a = vuelo.a, b = vuelo.b; v.giro = mez(a.giro, b.giro, t); v.alto = mez(a.alto, b.alto, t); v.z = Math.exp(mez(Math.log(a.z), Math.log(b.z), t)); v.m = a.m.map((x, i) => mez(x, b.m[i], t)); if (vuelo.t >= 1) vuelo = null; mueve = true; }
  if (!dedos.size && (ve.g || ve.a)) { mueveA(ve.g * dt, ve.a * dt); const f = Math.exp(-dt * 3.4); ve.g *= f; ve.a *= f; if (Math.hypot(ve.g, ve.a) < .012) ve.g = ve.a = 0; mueve = true; }
  if (dedos.size) mueve = true;
  if (mueve) {
    if (dt > .036) { if (++lentos > 20 && dpr > 1.2) { dpr = Math.max(1.2, dpr * .8); lentos = 0; e3.talla(an, al, dpr); } } else lentos = Math.max(0, lentos - 1);
    n = 0; e3.pinta(estado(), 0); quietud = 0;
  } else { if (n === 0) { const q = e3.golpe(0, estado().y) || e3.golpe(.0, -.1); v.foco = q ? q.d : base / v.z; } n++; e3.pinta(estado(), n); quietud += dt; }
  letras(dt); astro(); if (rec && rec.p) { const q = e3.proyecta(rec.p, [0, 0, 1]); $('ondas').style.transform = `translate(${((q.x + 1) / 2 * an).toFixed(1)}px,${((1 - q.y) / 2 * al).toFixed(1)}px)`; }
  corre = mueve || n < e3.tomas || animan; if (corre) sigue(bruto);
};
/* En un aparato lento (un cuadro de más de 0,1 s) la gafa deja respirar a la página entre cuadro y cuadro: sin ese hueco, los
   cuadros iban uno tras otro y un toque en «Pruébatelas» tardaba segundos en responder (Hub #2331: el bot no alcanzaba a verlo).
   En uno rápido sigue cuadro a cuadro, igual que antes. El hueco dura lo mismo que tardó el cuadro (hasta 1,2 s), medido sin tope:
   con medio cuadro de hueco y el tope de 0,3 s, un cuadro de 0,65 s dejaba solo 0,15 s libres y el bot seguía sin ver «Pruébatelas»
   en 5 s (Hub #2525). Así la página tiene al menos la mitad del tiempo para responder. El hueco anterior se resta al medir el
   cuadro; si no, el hueco se medía como cuadro y crecía solo. El costo baja poco a poco (no de golpe) para que una medida corta no
   quite el hueco. Con 3 cuadros seguidos de más de 0,25 s pinta a 1 píxel por punto
   (el primero siempre tarda: compila). */
const sigue = bruto => { hueco = 0; costo = Math.max(bruto, costo * .6); if (costo <= .1) return requestAnimationFrame(cuadro); e3.lento = true; pesados = bruto > .25 ? pesados + 1 : 0; if (pesados > 2 && dpr > 1) { dpr = 1; e3.talla(an, al, dpr); } hueco = Math.min(1.2, costo); setTimeout(() => requestAnimationFrame(cuadro), Math.round(hueco * 1000)); };
let quietud = 0;
// ——— Probármelas: la cámara en vivo, todo en el aparato ———
const VEN = new URL('./vendor/gafas/', import.meta.url).href, MOTOR = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.20/wasm/vision_wasm_internal.wasm', CARA = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const vid = document.createElement('video'); vid.muted = vid.playsInline = true; vid.setAttribute('playsinline', '');
let busca = null, prob = null, tex = null, listo = null, vuelta = 0, sinCara = 0, veces = 0, ultT = -1, abriendo = false;
const di = t => { $('aviso').textContent = t || ''; $('aviso').hidden = !t; };
const encaja = () => { const E = prob.est; if (!vid.videoWidth) return; E.W = vid.videoWidth; E.H = vid.videoHeight; E.e = Math.max(an / E.W, al / E.H); prob.limita(an, al, .5, .5); };
const cam = camara(() => navigator.mediaDevices.getUserMedia({video: {facingMode: 'user', width: {ideal: 1280}, height: {ideal: 720}, frameRate: {ideal: 30}}, audio: false}), () => document.hidden);
const apaga = () => { cancelAnimationFrame(vuelta); cam.cierra(); vid.srcObject = null; };
// Lo que baja una sola vez: el motor que encuentra la cara y la pieza que pone la gafa.
const motor = () => listo || (listo = (async () => {
  const {probador, buscador} = await import('./wearables-cara.js?v=2026-12-28d'); if (!prob) prob = probador(e3);
  busca = await buscador(async () => ({FaceLandmarker: (await import('./vendor/gafas/vision_bundle.js')).FaceLandmarker, wasm: {wasmLoaderPath: VEN + 'vision_wasm_internal.js', wasmBinaryPath: MOTOR}, modelo: CARA}), true);
})().catch(x => { listo = null; throw x; }));
const paso1 = () => {
  if (!puestas || !cam.viva) return; vuelta = requestAnimationFrame(paso1); if (vid.readyState < 2 || vid.currentTime === ultT) return; ultT = vid.currentTime;
  if (prob.est.W !== vid.videoWidth || prob.est.H !== vid.videoHeight) encaja();
  const ahora = performance.now(), r = busca.detectForVideo(vid, ahora), hay = prob.pon(r, vid.videoWidth, vid.videoHeight, 1); if (veces++ % 18 === 0 && hay) prob.mideLuz(vid, r); if (hay && !dicho && prob.mideRostro()) cuentaRostro(); prob.sigue(r, an, al); mirada(r, hay, ahora);
  sinCara = hay ? 0 : sinCara + 1; if (sinCara > 25) di('Ponte de frente, a la altura de los ojos.'); else if (hay) di(prob.est.oscuro ? 'Hay poca luz. Acércate a una ventana o a una lámpara.' : prob.est.lejos ? 'Acércate un poco.' : '');
  const uv = paso(.14, .55, s.h) * .8; prob.est.uv += (uv - prob.est.uv) * .12; astro2(); tex.needsUpdate = true; e3.pintaCara(prob.est, 0);
};
// Primero te encuentra: dibuja tu contorno y tus ojos, y entonces la gafa baja a su lugar.
let visto = 0, dicho = false; const FORMAS = {ovalado: 'ovalado', redondo: 'redondo', cuadrado: 'cuadrado', alargado: 'alargado', 'corazón': 'de corazón', diamante: 'de diamante'};
const mirada = (r, hay, ahora) => {
  if (!hay) { if (visto && sinCara > 8) { visto = 0; prob.est.cae = 0; $('busca').classList.remove('on'); } return; } if (!visto) visto = ahora; const t = (ahora - visto) / 1000, E = prob.est; if (t > 3) return;
  if (quieto) { E.cae = 0; return; } const fin = 1.25; E.cae = t < fin ? 1 : Math.pow(1 - Math.min(1, (t - fin) / .75), 3); e3.g.visible = t >= fin;
  const {contorno: c, ojos, r: ri} = prob.trazo(r, an, al), [p, ...o] = $('busca').children; p.setAttribute('d', 'M' + c.map(q => q.map(x => x.toFixed(1)).join()).join('L') + 'Z'); o.forEach((k, i) => { if (!ojos[i]) return; k.setAttribute('cx', ojos[i][0]); k.setAttribute('cy', ojos[i][1]); k.setAttribute('r', mez(ri * 3.4, ri * 1.25, paso(0, 1, t))); }); $('busca').classList.toggle('on', t > .05 && t < fin + .1);
};
const cuentaRostro = () => { dicho = true; const {forma, mm} = prob.est.rostro, d = 150 - mm; $('pista').textContent = `Tu rostro parece ${FORMAS[forma]}. ` + (d < 2 ? 'Te quedan justas.' : d > 18 ? 'Te quedan grandes, como de moda.' : 'Te quedan a la medida.'); $('pista').style.opacity = 1; };
const astro2 = () => { v.h += (s.h - v.h) * .3; v.uv = prob.est.uv; astro(); };
const entra = async () => {
  if (puestas || abriendo || !e3) return; abriendo = true; $('ponte-t').textContent = 'Cancelar'; $('ponte').classList.remove('brilla'); di('Preparando tus gafas');
  try {
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) throw Object.assign(new Error('sin cámara'), {name: 'NotFoundError'});
    await cam.abre(motor, async f => { vid.srcObject = f; await vid.play(); });
    if (!tex) { tex = new e3.T.VideoTexture(vid); tex.generateMipmaps = false; tex.minFilter = tex.magFilter = e3.T.LinearFilter; }
    para(); dedos.clear(); ini = 1; vuelo = null; ve.g = ve.a = 0; puestas = true; visto = 0; dicho = false; for (const f of F) { f.v = false; f.k = 0; f.b.style.opacity = f.l.style.opacity = f.o.style.opacity = 0; f.b.style.pointerEvents = 'none'; f.b.tabIndex = -1; }
    e3.uF.uFoto.value = tex; prob.activa(true); prob.est.talla = $('talla').value / 100; prob.est.uv = v.uv; dpr = Math.min(devicePixelRatio || 1, 1.75); e3.talla(an, al, dpr); encaja(); document.body.classList.add('puestas'); $('ponte-t').textContent = 'Quitármelas'; $('lejos').hidden = true; $('pie').classList.remove('off'); $('pista').textContent = 'Mueve la cabeza. Con dos dedos cambias el tamaño'; $('pista').style.opacity = 1; di(''); sinCara = veces = 0; ultT = -1; paso1();
  } catch (x) { if (puestas) sale(); else { apaga(); $('ponte-t').textContent = 'Pruébatelas'; } if (x.name === 'TimeoutError') listo = null; if (x.name === 'AbortError') di(''); else { if (x.name !== 'NotAllowedError' && x.name !== 'NotFoundError') console.error(x); di(x.name === 'NotAllowedError' ? 'La cámara no tiene permiso. Dáselo en los ajustes del teléfono y toca otra vez «Pruébatelas».' : x.name === 'NotFoundError' ? 'Aquí no hay cámara. Ábrelo en tu teléfono.' : 'No abrió. Revisa el internet y toca otra vez «Pruébatelas».'); } }
  finally { abriendo = false; }
};
// La persona se desvanece y queda el lente: la cámara ya está apagada, es el último cuadro, y al llegar se borra.
let deja = 0; const seVa = () => { const id = deja = performance.now(), ya = x => { if (x) console.error(x); if (deja === id) sale(); }; setTimeout(ya, 1900); try { const va = prob.suelta(an, al, base, ancha() ? .03 : .07); document.body.classList.add('suelta'); e3.uR.uSolP.value.set(1 - 32 / an, 1 - yAstro() / al); $('busca').classList.remove('on'); di('');
  const p = () => { try { if (deja !== id || !puestas) return; const t = Math.min(1, (performance.now() - id) / 1300); va(paso(.10, 1, t)); const k = paso(0, .72, t); e3.uF.uSale.value = k; e3.uR.uCara.value = 1 - k; e3.pintaCara(prob.est, 0); if (t < 1) requestAnimationFrame(p); else ya(); } catch (x) { ya(x); } }; p(); } catch (x) { ya(x); } };
const sale = () => { apaga(); if (!puestas) return; if (!deja && !quieto && !document.hidden && prob.est.hay && !prob.est.cae) return seVa(); deja = 0; document.body.classList.remove('suelta'); puestas = false; prob.activa(false); e3.g.visible = true; document.body.classList.remove('puestas'); dedos.clear(); $('busca').classList.remove('on'); for (const x of $('busca').children) for (const k of ['d', 'cx', 'cy', 'r']) x.removeAttribute(k); e3.uF.uFoto.value = null; if (tex) { tex.dispose(); tex = null; } $('ajuste').hidden = true; reposa(9000); $('ponte-t').textContent = 'Pruébatelas'; $('pista').textContent = 'Gíralas con un dedo, acércate con dos'; di(''); Object.assign(v, {giro: -.55, alto: .17, z: 1, m: [0, 0, 0]}); dpr = Math.min(devicePixelRatio || 1, 2); e3.talla(an, al, dpr); corre = false; pide(); };
const invita = () => { $('ponte').classList.add('brilla'); di('Toca «Pruébatelas» y se enciende la cámara.'); };
$('ponte').onclick = () => puestas || abriendo ? sale() : entra();
let volver = false; document.addEventListener('visibilitychange', () => { if (document.hidden) { volver = puestas; sale(); } else if (volver) { volver = false; invita(); } }); addEventListener('pagehide', apaga);
$('b-ajuste').onclick = () => { $('ajuste').hidden = !$('ajuste').hidden; $('b-ajuste').setAttribute('aria-expanded', !$('ajuste').hidden); };
$('talla').oninput = () => { if (prob) prob.est.talla = $('talla').value / 100; };
$('b-foto').onclick = async () => {
  if (!puestas || deja) return; tex.needsUpdate = true; for (let i = 0; i < 12; i++) e3.pintaCara(prob.est, i);
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = cv.width; c.height = cv.height; x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(cv, 0, 0);
  const b = await new Promise(q => c.toBlob(q, 'image/jpeg', .92)), f = new File([b], 'gafas.jpg', {type: 'image/jpeg'});
  try { if (navigator.canShare && navigator.canShare({files: [f]})) await navigator.share({files: [f]}); else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'gafas.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } } catch (e) { if (e.name !== 'AbortError') di('No se pudo guardar la foto.'); }
};
const mide = () => { an = cv.clientWidth; al = cv.clientHeight; if (!an || !al || !e3) return; const a = an / al, w = a > 1.05 ? .335 : .212; base = Math.max(w / (.4251 * a), .235 / .4251 * (a > 1.05 ? 1 : .6)); e3.talla(an, al, dpr); $('hilos').setAttribute('viewBox', `0 0 ${an} ${al}`); if (puestas) encaja(); pide(); };
const mueveA = (g, a) => { v.giro += g; v.alto = lim(-1.5, 1.5, v.alto + a); };
const uso = () => { $('pista').style.opacity = 0; };
const zoom = (k, x, y) => { if (puestas) return;
  const z = lim(MIN, MAX, v.z * k); if (z === v.z) return; vuelo = null; const r = v.z / z;
  if (k > 1) { const q = agarre || (agarre = e3.golpe(x, y)); if (q) v.m = v.m.map((c, i) => c + (q.p.getComponent(i) - c) * (1 - r)); } else { agarre = null; const f = (z - MIN) / Math.max(.001, v.z - MIN); v.m = v.m.map(c => c * f); }
  v.z = z; uso(); luego(); pide();
};
let agarre = null, reloj = 0; const luego = () => { clearTimeout(reloj); reloj = setTimeout(() => { agarre = null; }, 260); $('pie').classList.toggle('off', v.z > 1.35); $('lejos').hidden = v.z <= 1.35; };
const vuela = (b, d = 1.15) => { const g = Math.PI * 2; b.giro = v.giro + ((b.giro - v.giro + Math.PI) % g + g) % g - Math.PI; ve.g = ve.a = 0; ini = ini < 0 ? ini : 1; vuelo = {t: 0, d, a: {giro: v.giro, alto: v.alto, z: v.z, m: v.m}, b}; const f = b.z > 1.35; $('pie').classList.toggle('off', f || !!rec); $('lejos').hidden = !f || !!rec; pide(); };
$('lejos').onclick = () => vuela({giro: -.55, alto: .17, z: 1, m: [0, 0, 0]});
const dedos = new Map(); let toque = null, pinza = 0, ampl = 100;
const xy = e => { const c = cv.getBoundingClientRect(); return [(e.clientX - c.left) / an * 2 - 1, 1 - (e.clientY - c.top) / al * 2]; };
cv.addEventListener('pointerdown', e => { if (!e3) return; if (puestas) { dedos.set(e.pointerId, {x: e.clientX, y: e.clientY, t: 0}); pinza = 0; return; } try { cv.setPointerCapture(e.pointerId); } catch (x) {} if (ini >= 0) ini = 1; vuelo = null; ve.g = ve.a = 0; dedos.set(e.pointerId, {x: e.clientX, y: e.clientY, t: performance.now()}); if (dedos.size === 2) { const [a, b] = [...dedos.values()]; pinza = Math.hypot(a.x - b.x, a.y - b.y); agarre = null; } toque = dedos.size === 1 ? {x: e.clientX, y: e.clientY, t: performance.now()} : null; pide(); });
cv.addEventListener('pointermove', e => {
  const d = dedos.get(e.pointerId); if (!d) return; if (puestas) { d.x = e.clientX; d.y = e.clientY; if (dedos.size === 2) { const [a, b] = [...dedos.values()], q = Math.hypot(a.x - b.x, a.y - b.y); if (pinza) { const t = $('talla'); t.value = lim(90, 112, ampl = ampl * (1 + (q / pinza - 1) * .5)); t.oninput(); } else ampl = +$('talla').value; pinza = q; } return; } const t = performance.now(), dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (dedos.size === 1) { const k = 4.6 / Math.min(an, 820) / Math.pow(v.z, .62), q = Math.max(.008, (t - d.t) / 1000); mueveA(dx * k, dy * k * .85); ve.g = mez(ve.g, dx * k / q, .35); ve.a = mez(ve.a, dy * k * .85 / q, .35); if (Math.hypot(e.clientX - (toque ? toque.x : 1e4), e.clientY - (toque ? toque.y : 1e4)) > 8) { toque = null; uso(); } }
  d.x = e.clientX; d.y = e.clientY; d.t = t;
  if (dedos.size === 2) { const [a, b] = [...dedos.values()], q = Math.hypot(a.x - b.x, a.y - b.y); if (pinza) zoom(q / pinza, (a.x + b.x) / an - 1, 1 - (a.y + b.y) / al); pinza = q; ve.g = ve.a = 0; }
});
let ult = 0; const suelta = e => {
  const d = dedos.get(e.pointerId); if (!d) return; dedos.delete(e.pointerId); if (puestas) { pinza = 0; return; } if (dedos.size) { ve.g = ve.a = 0; return; }
  if (performance.now() - d.t > 80 || quieto) ve.g = ve.a = 0; ve.g = lim(-8, 8, ve.g); ve.a = lim(-5, 5, ve.a);
  if (toque && !puestas && e.type === 'pointerup') { const t = performance.now(); if (t - ult < 320) { ult = 0; const [x, y] = xy(e); if (v.z > 1.35) $('lejos').onclick(); else { const q = e3.golpe(x, y); if (q) vuela({giro: v.giro, alto: v.alto, z: 3, m: q.p.toArray()}); uso(); } } else ult = t; } pide();
};
cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);
cv.addEventListener('wheel', e => { e.preventDefault(); if (e3) { const [x, y] = xy(e); zoom(Math.exp(-lim(-60, 60, e.deltaY) * (e.ctrlKey ? .012 : .0042)), x, y); } }, {passive: false});
for (const g of ['gesturestart', 'gesturechange']) addEventListener(g, e => e.preventDefault(), {passive: false});
cv.addEventListener('keydown', e => { const k = {ArrowLeft: [-.16, 0], ArrowRight: [.16, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12]}[e.key]; if (k) { e.preventDefault(); mueveA(...k); uso(); pide(); } else if (e.key === '+' || e.key === '=') zoom(1.25, 0, 0); else if (e.key === '-') zoom(.8, 0, 0); });

// ——— El sol ———
const cielo = $('cielo'); let ap = 0;
const nombre = h => h > .7 ? 'Mediodía' : h > .46 ? 'Por la tarde' : h > .24 ? 'Atardecer' : 'De noche, en casa';
const diHora = () => { $('hora').textContent = nombre(s.h); $('hora').classList.add('on'); clearTimeout(ap); ap = setTimeout(() => $('hora').classList.remove('on'), 1500); cielo.setAttribute('aria-valuenow', Math.round(s.h * 100)); cielo.setAttribute('aria-valuetext', nombre(s.h)); };
const baja = e => { const c = caja(), t = cv.getBoundingClientRect().top; s.h = lim(0, 1, 1 - (e.clientY - t - c.y - 14) / (c.a - 28)); if (ini >= 0) ini = 1; diHora(); pide(); };
let sol = null; cielo.addEventListener('pointerdown', e => { sol = e.pointerId; try { cielo.setPointerCapture(sol); } catch (x) {} baja(e); }); cielo.addEventListener('pointermove', e => { if (sol === e.pointerId) baja(e); }); for (const k of ['pointerup', 'pointercancel']) cielo.addEventListener(k, () => { sol = null; });
cielo.addEventListener('keydown', e => { const d = {ArrowUp: .06, ArrowRight: .06, ArrowDown: -.06, ArrowLeft: -.06}[e.key]; if (d) { e.preventDefault(); s.h = lim(0, 1, s.h + d); diHora(); pide(); } });
const mezcla = (a, b, t) => 'rgb(' + a.map((x, i) => Math.round(mez(x, b[i], t))) + ')';
const astro = () => { const y = yAstro() - caja().y, h = v.h, a = $('astro'); a.style.top = $('hora').style.top = y + 'px'; a.style.setProperty('--as', h > .3 ? mezcla([255, 176, 104], [255, 249, 236], paso(.3, .75, h)) : mezcla([205, 219, 240], [255, 176, 104], paso(.1, .3, h))); a.style.setProperty('--br', mez(.28, 1, paso(.12, .5, h))); };

// ——— Letras ———
let animan = false, medidas = false; const S = 'http://www.w3.org/2000/svg';
for (const f of F) { f.l = document.createElementNS(S, 'line'); f.o = document.createElementNS(S, 'circle'); f.o.setAttribute('r', 2.4); $('hilos').append(f.l, f.o); f.b = document.createElement('button'); f.b.innerHTML = `<b>${f.t}</b><span>${f.d}</span>`; $('letras').append(f.b); f.k = 0; f.v = false; f.b.tabIndex = -1;
  f.b.onclick = () => { const [x, y, z] = f.n, q = Math.hypot(x, z); vuela({giro: q > .3 ? -Math.atan2(x, z) + (x > 0 ? .32 : -.32) * (Math.abs(x) < .3 ? 1 : .4) : v.giro, alto: lim(-1.1, 1.1, Math.atan2(y, q) * .75 + .1), z: 3.4, m: f.p}); uso(); }; }
const letras = dt => {
  const cab = ancha() ? 3 : 2, ini1 = ini >= 0 && ini < .85, cerca = paso(1.25, 2, v.z);
  for (const f of F) { f.q = e3.proyecta(f.p, f.n); f.x = (f.q.x + 1) / 2 * an; f.y = (1 - f.q.y) / 2 * al; f.pt = f.q.c - Math.hypot(f.q.x, f.q.y) * mez(.10, .75, cerca) + (f.v ? .12 : 0); }
  /* Lo que tapa cada letra se mide solo si alguna puede salir: con la entrada, el recorrido, la cámara o los colores no sale ninguna, y
     medirlo (un rayo contra cada triángulo de la gafa) trababa medio segundo un aparato lento (Hub #2532). La primera vez que pueden
     salir se mide siempre, para no enseñar una tapada. */
  const salen = !ini1 && !puestas && !rec && !abierto;
  if (salen && (n === 1 || (n === 0 && quietud === 0 && (Math.random() < .12 || !medidas)))) { medidas = true; for (const f of F) if (f.q.c > .2) f.tapa = e3.tapado(f.p); }
  const buenas = F.filter(f => salen && !f.tapa && f.q.c > (f.v ? .30 : .42) && Math.abs(f.q.x) < .97 && f.y > 70 && f.y < al - (v.z > 1.35 ? 90 : 150)).sort((a, b) => b.pt - a.pt), si = [], ocupa = [];
  for (const f of buenas) { if (si.length >= cab) break; const w = f.b.offsetWidth || 150, h = f.b.offsetHeight || 40, der = f.lado === undefined || !f.v ? f.x > an / 2 : f.lado; let hecho = null;
    for (const sg of f.y < al * .5 ? [-1, 1] : [1, -1]) for (const sep of [58, 92, 130]) { if (hecho) break; const x = lim(sg && an < 600 ? 14 : 80, an - w - 14, der ? f.x + 16 - (an < 600 ? w * .7 : 0) : f.x - 16 - w * (an < 600 ? .3 : 1)), y = f.y + sg * sep - (sg < 0 ? h : 0); if (y < 84 || y + h > al - (v.z > 1.35 ? 88 : 150)) continue; if (x < 66 && y + h > al * .19 && y < al * .63 && an >= 600) continue; if (ocupa.some(p => x < p.x + p.w + 10 && x + w + 10 > p.x && y < p.y + p.h + 10 && y + h + 10 > p.y)) continue; hecho = {x, y, w, h, sg}; }
    if (!hecho) continue; ocupa.push(hecho); f.lado = der; f.r = hecho; si.push(f); }
  animan = false;
  for (const f of F) { const on = si.includes(f); f.v = on; const m = on ? 1 : 0; f.k = quieto ? m : Math.abs(m - f.k) < .02 ? m : f.k + (m - f.k) * (1 - Math.exp(-dt * (on ? 4.5 : 9))); if (f.k !== m) animan = true;
    if (f.r && f.k > 0) { if (f.px === undefined || f.k < .08) { f.px = f.r.x; f.py = f.r.y; } else { const q = 1 - Math.exp(-dt * 12); f.px += (f.r.x - f.px) * q; f.py += (f.r.y - f.py) * q; if (Math.abs(f.r.x - f.px) + Math.abs(f.r.y - f.py) > .4) animan = true; }
      f.b.style.transform = `translate(${f.px.toFixed(1)}px,${f.py.toFixed(1)}px)`; const yy = f.r.sg < 0 ? f.py + f.r.h + 2 : f.py - 2, xx = lim(f.px + 2, f.px + f.r.w - 2, f.x); f.l.setAttribute('x1', f.x); f.l.setAttribute('y1', f.y); f.l.setAttribute('x2', mez(f.x, xx, f.k)); f.l.setAttribute('y2', mez(f.y, yy, f.k)); f.o.setAttribute('cx', f.x); f.o.setAttribute('cy', f.y); }
    f.b.style.opacity = f.k; f.l.style.opacity = f.k * .75; f.o.style.opacity = f.k; f.b.style.pointerEvents = on ? 'auto' : 'none'; f.b.tabIndex = on ? 0 : -1; }
};
// ——— El recorrido: en reposo, la gafa se cuenta sola y vuelve a empezar. Cualquier toque lo para. ———
const R = [
  {p: [.0668, .0166, .0600], v: {giro: -.42, alto: .10, z: 4.3}, t: 'Cámara de 12 MP', d: 'Ve muy ancho, 100 grados, y graba en 3K.', o: 1, s: 5200},
  {p: [.0705, .0185, -.0315], v: {giro: -1.38, alto: .24, z: 3.2}, t: 'Altavoces abiertos', d: 'Escuchas tu música y también la calle.', o: 1, s: 5200},
  {p: [.0380, -.0010, .0585], v: {giro: -.22, alto: .06, z: 2.5}, t: 'El cristal sigue al sol', d: 'Más color de día, casi claro de noche.', h: [.92, .10], s: 7000},
  {p: [.0118, -.0050, .0500], v: {giro: -.60, alto: .10, z: 1.18, m: [0, 0, .02]}, l: 1, h: [.30, .30], s: 14500},
  {p: [.0118, -.0050, .0500], v: {giro: 2.72, alto: .16, z: 3.4}, t: 'Seis micrófonos', d: 'Oyen tu voz y dejan fuera el viento.', o: 1, s: 5200},
  {p: [.0752, .0100, .0060], v: {giro: -1.05, alto: .12, z: 2.6}, t: 'Más de 8 horas', d: 'Y hasta 40 más con el estuche.', s: 5000},
  {p: [0, 0, 0], v: {giro: -.55, alto: .17, z: 1, m: [0, 0, 0]}, t: '59,9 gramos', d: 'Cuatro monturas y cinco cristales.', c: 1, s: 7600}];
const HABLA = [[600, 0, '«¿Ya vienes?»'], [3000, 1, '«Llego en diez. ¿Llevo pan?»'], [6200, 0, '«Sí. Y no cuelgues, que te cuento.»'], [9400, 1, '«Cuéntame. Voy caminando.»']];
let rec = null, dormir = 0, tiempos = []; const luegoRec = (f, ms) => tiempos.push(setTimeout(f, ms)), callaRec = () => { tiempos.forEach(clearTimeout); tiempos = []; for (const i of ['cuenta', 'ondas', 'llamada']) $(i).classList.remove('on'); };
const reposa = ms => { clearTimeout(dormir); if (!quieto) dormir = setTimeout(() => { if (e3 && !puestas && !abriendo && !abierto && !document.hidden && !dedos.size) { rec = {i: 0, h: s.h, m: s.m}; $('pista').style.opacity = 0; document.body.classList.add('cine'); escena(); } }, ms); };
const para = () => { clearTimeout(dormir); if (!rec) return; const {h, m} = rec; rec = null; callaRec(); document.body.classList.remove('cine'); s.h = h; s.m = m; pinta(); };
const escena = () => {
  if (!rec) return; callaRec(); const x = R[rec.i % R.length]; rec.p = x.p; vuela({m: x.p, ...x.v}, 1.9); if (x.h) { s.h = x.h[0]; luegoRec(() => { s.h = x.h[1]; pide(); }, 2300); } else s.h = rec.h;
  if (x.t) luegoRec(() => { $('cuenta').children[0].textContent = x.t; $('cuenta').children[1].textContent = x.d; $('cuenta').classList.add('on'); }, 1150); if (x.o) luegoRec(() => $('ondas').classList.add('on'), 1700);
  if (x.c) M.forEach((k, i) => luegoRec(() => { s.m = k[0]; pinta(); }, 1500 + i * 1300)); else if (s.m !== rec.m) { s.m = rec.m; pinta(); }
  if (x.l) { const q = $('llamada'), p = q.lastElementChild, t0 = performance.now(), tic = () => { const k = Math.floor((performance.now() - t0) / 1000); q.querySelector('time').textContent = '0:' + String(k).padStart(2, '0'); luegoRec(tic, 1000); }; p.textContent = ''; luegoRec(() => { q.classList.add('on'); tic(); }, 700);
    for (const [ms, tu, d] of HABLA) { luegoRec(() => { p.style.opacity = 0; }, 900 + ms); luegoRec(() => { p.textContent = d; p.style.opacity = 1; rec.p = tu ? [.0118, -.0050, .0500] : [.0705, .0120, -.0100]; $('ondas').classList.add('on'); pide(); }, 1150 + ms); }
    luegoRec(() => { q.classList.remove('on'); $('ondas').classList.remove('on'); $('cuenta').children[0].textContent = 'Contesta sin sacar el teléfono'; $('cuenta').children[1].textContent = 'Solo tú oyes la llamada.'; $('cuenta').classList.add('on'); }, 11900); }
  luegoRec(() => { rec.i++; escena(); }, x.s);
};
for (const k of ['pointerdown', 'keydown', 'wheel']) addEventListener(k, e => { const iba = !!rec, cta = e.target.closest && e.target.closest('header'); para(); if (iba && !cta && !puestas) vuela({giro: -.55, alto: .17, z: 1, m: [0, 0, 0]}); if (!puestas) reposa(16000); }, {capture: true, passive: true});
// Al volver de otra app, el tiempo de afuera no es un cuadro lento: sin esto, la gafa dejaba huecos de 1,2 s por unos 12 s.
document.addEventListener('visibilitychange', () => { if (document.hidden) para(); else { antes = performance.now(); hueco = 0; if (!puestas) reposa(9000); } });
pinta(); diHora();
try {
  const {crear, TOMAS} = await import('./wearables-escena.js?v=2027-01-01c');
  e3 = await crear(cv, p => { $('carga').textContent = 'Preparando el estudio ' + Math.round(p * 100) + ' %'; }); e3.tomas = matchMedia('(pointer:coarse)').matches ? 40 : TOMAS; e3.vec = m => new e3.T.Vector3(...m);
  pinta(); mide(); new ResizeObserver(mide).observe(cv); if (ini < 0) ini = 0; reposa(location.hash === '#probar' ? 20000 : 6500); pide(); cv.classList.add('on'); $('carga').style.opacity = 0; cv.addEventListener('webglcontextrestored', pide); if (location.hash === '#probar') { invita(); motor().catch(() => {}); }   // un enlace nunca enciende la cámara: la enciende tu toque
} catch (x) { console.error(x); $('carga').textContent = 'La vista 3D no abrió. Revisa el internet y vuelve a entrar.'; $('pista').style.opacity = 0; }
