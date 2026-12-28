/* Aprender · la pantalla (Decisión 229 (docs/decisiones/229-aprender-piano.md)): junta la escena, las reglas y el oído con los botones de
   alma/musica-aprender.html. Entradas: la pantalla (varios dedos), las letras de la computadora, el micrófono con cualquier piano y,
   si hay, un piano por cable o Bluetooth. El micrófono solo se abre con un toque de la persona, pasa por js/sa-microfono.js y se
   suelta al salir, al esconder la página o si entra una llamada con Alma: la sesión de audio de la llamada no se toca.
   Hacia la segunda pantalla va solo lo que se pinta (la canción y por dónde va), por BroadcastChannel o por el puente de la app. */
(function (A, w, d) {
  'use strict';
  const X = A.X, $ = id => d.getElementById(id), ES_PARED = d.documentElement.classList.contains('es-pared'), LLAVE = 'alma_aprender';
  const S = X.S = { amb: 'A', nombres: 'do', cancion: 'oda', manos: innerWidth >= 760 ? '2' : 'D', vel: .75, modo: 'espera', luces: true, otra: true, repetir: false, a: 0, b: 0, pared: 'plana' };
  const P = X.P = { lo: 36, hi: 96, cents: 0, min: .003, probado: false, Z: [[.16, .1], [.84, .1], [.84, .8], [.16, .8]], u0: .04, u1: .96, luz: false, K: [[.16, .86], [.84, .86], [.86, .97], [.14, .97]], asp: 16 / 9, guardada: false };
  const R = X.R = { pos: 0, grupos: [], hechas: new Set(), fx: [], abajo: {}, mal: null, pista: 0, calor: 0, a: 0, b: 0, vueltas: 0 };
  let pr = null, estado = 'listo', lugar = 'practicar', paso = 'piano', limpia = false, T = 0, dicho = '', dichoHasta = 0, foto = null, marcas = null, oirI = 0, antesDe = null, paredVista = 0, paredNativa = false, demo = null;
  try { const g = JSON.parse(localStorage.getItem(LLAVE) || '{}'); Object.assign(S, g.S); Object.assign(P, g.P); } catch (e) {}
  S.luces = true; if (!A.canciones.some(c => c.id === S.cancion)) S.cancion = 'oda';
  const guardar = () => { if (ES_PARED) return; try { localStorage.setItem(LLAVE, JSON.stringify({ S, P })); } catch (e) {} };
  const cent = d.createElement('div'), esc = t => { cent.textContent = t; return cent.innerHTML; }, nom = (m, o) => A.nombre(m, o), lim = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ── El sonido ── la misma receta del piano de Jam Studio (alma/musica-estudio.html, SONIDOS «piano»): dos senos y un triángulo */
  const Son = { ctx: null, sal: null, v: {} };
  function audio() {
    if (!Son.ctx) { const AC = w.AudioContext || w.webkitAudioContext; if (!AC) return null; try { Son.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { Son.ctx = new AC(); } preparar(Son.ctx); }
    if (Son.ctx.state !== 'running') Son.ctx.resume().catch(() => {});
    try { if (navigator.audioSession && !mic.st && !mic.pide && !enLlamada()) navigator.audioSession.type = 'playback'; } catch (e) {} return Son.ctx;
  }
  function preparar(c) { const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 4; Son.sal = c.createGain(); Son.sal.gain.value = .5; Son.sal.connect(k); k.connect(c.destination); }
  function piano(c, dest, t, m, v, dur) {
    const f = 440 * Math.pow(2, (m - 69) / 12), g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = .8; fl.frequency.setValueAtTime(5200, t); fl.frequency.setTargetAtTime(1400, t + .005, .5); fl.connect(g); g.connect(dest);
    const os = [['triangle', 1, .6, 0], ['sine', 2, .25, 3], ['sine', 3, .1, -3]].map(x => { const o = c.createOscillator(), q = c.createGain(); o.type = x[0]; o.frequency.value = f * x[1]; o.detune.value = x[3]; q.gain.value = x[2]; o.connect(q); q.connect(fl); o.start(t); return o; });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .9, t + .003); g.gain.setTargetAtTime(.0001, t + .003, .6); let ya = false;
    const parar = t2 => { if (ya) return; ya = true; g.gain.cancelScheduledValues(t2); g.gain.setTargetAtTime(0, t2, .12); os.forEach(o => { try { o.stop(t2 + .8); } catch (e) {} }); }; if (dur) { g.gain.setTargetAtTime(0, t + dur, .12); ya = true; os.forEach(o => o.stop(t + dur + .8)); } else os.forEach(o => o.stop(t + 4)); os[0].onended = () => { try { g.disconnect(); } catch (e) {} }; return parar;
  }
  const suena = (m, v, dur) => { if (mic.st || !Son.ctx) return null; return piano(Son.ctx, Son.sal, Son.ctx.currentTime, m, v, dur); };
  A._piano = piano;

  /* ── Una llamada con Alma manda: Aprender espera y suelta el micrófono ── */
  function enLlamada() { if (nativo.llamada) return true;
    try { if (w.SANav && w.SANav.chatEstado && w.SANav.chatEstado().llamada) return true; } catch (e) {}
    const o = d.querySelector('#sa-nav-root .san-ov'), s = d.querySelector('#sa-nav-root .san-ov-st'), t = s ? String(s.textContent || '') : '';
    return !!(o && o.classList.contains('on') && !o.classList.contains('quieta') && t && !/toca a alma|terminada/i.test(t));
  }

  /* ── El micrófono: cualquier piano ── */
  const mic = { st: null, pide: false, an: null, buf: null, v: null, callado: 0 };
  async function oir() {
    if (mic.st || mic.pide) return !!mic.st; if (enLlamada()) { di('Estás en una llamada. Aprender te espera.', 4); return false; }
    if (!audio() || !w.SAMicrofono) { di('Aquí no hay micrófono. Toca en la pantalla.', 4); return false; }
    mic.pide = true; const turno = mic.turno = (mic.turno || 0) + 1;
    try {
      const st = await w.SAMicrofono.pedir({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (turno !== mic.turno || d.hidden) { st.getTracks().forEach(t => t.stop()); return false; }
      mic.st = st; mic.fu = Son.ctx.createMediaStreamSource(st); mic.an = Son.ctx.createAnalyser(); mic.an.fftSize = 16384; mic.fu.connect(mic.an); mic.buf = new Float32Array(16384); mic.v = new A.oido.Vivo(Son.ctx.sampleRate); mic.v.cents = P.cents; mic.v.min = P.min;
      st.getTracks().forEach(t => { t.onended = () => soltar(); }); return true;
    } catch (e) { di(e && e.razon === 'permiso' ? 'No tengo permiso para oír. Dalo en los ajustes del aparato, o toca en la pantalla.' : 'No pude abrir el micrófono. Toca en la pantalla.', 6); return false; }
    finally { if (turno === mic.turno) mic.pide = false; pintaOido(); }
  }
  function soltar() { mic.turno = (mic.turno || 0) + 1; mic.pide = false; if (mic.st) mic.st.getTracks().forEach(t => { t.onended = null; t.stop(); }); try { mic.fu && mic.fu.disconnect(); } catch (e) {} mic.st = mic.fu = mic.an = mic.v = null; if (demo) { demo = null; pintaPreparar(); } pintaOido(); }
  function escucha() {
    if (!mic.st) return; const t = Son.ctx.currentTime, g = pr.objetivo(); if (T < mic.callado) return;
    mic.an.getFloatTimeDomainData(mic.buf);
    if (demo) { const r = mic.v.cuadro(mic.buf, t, [60], demo.que); nivel(); if (r && r.tipo === 'nota') oyoPrueba(r); return; }
    const vivo = estado === 'toca' && g, r = mic.v.cuadro(mic.buf, t, vivo ? g.notas.map(n => n.m) : [60], null, vivo ? [...g.oidas] : []); nivel(); if (!r || !vivo) return;
    if (r.tipo === 'bien') r.oidas.forEach(m => { if (!g.oidas.has(m)) toca(m, 'mic'); }); else if (r.tipo === 'otra' && r.m) toca(r.m, 'mic');
  }
  function nivel() { $('oido').style.setProperty('--n', Math.min(1, Math.sqrt((mic.v && mic.v.nivel) || 0) * 3).toFixed(2)); }
  function pintaOido() { const on = !!mic.st; $('oido').classList.toggle('on', on); $('oido').setAttribute('aria-pressed', on); $('oido').setAttribute('aria-label', on ? 'Te escucho. Toca para apagar el micrófono' : 'Oír mi piano con el micrófono'); if (!on) $('oido').style.removeProperty('--n'); pintaTitulo(); }

  /* ── El piano por cable o Bluetooth: opcional ── en el navegador, Web MIDI; en la app, el puente llama a Aprender.nota() */
  const midi = { nombre: '' };
  function conectado(nombre) { const n = String(nombre || '').slice(0, 40); if (n && n !== midi.nombre) di('Piano conectado: ' + n, 3); midi.nombre = n; pintaTitulo(); }
  async function buscarMidi() {
    if (nativo.midi && puente({ que: 'midi' })) return; if (!navigator.requestMIDIAccess) { di('Este navegador no lee pianos por cable. El micrófono sirve con cualquiera.', 5); return; }
    try { const ac = await navigator.requestMIDIAccess(); const enchufa = () => { let n = ''; ac.inputs.forEach(i => { n = n || i.name || 'Piano'; i.onmidimessage = e => { const x = e.data; if (x.length > 2 && (x[0] & 240) === 144) A.nota(x[1], x[2]); else if ((x[0] & 240) === 128) A.nota(x[1], 0); }; }); conectado(n); return n; }; ac.onstatechange = enchufa; if (!enchufa()) di('No veo ningún piano conectado.', 4); } catch (e) { di('No pude leer el piano por cable. El micrófono sirve con cualquiera.', 5); }
  }
  A.nota = (m, v) => { m = +m; if (!(m >= 21 && m <= 108)) return; if (v > 0) { R.abajo[m] = { h: '' }; toca(m, 'midi'); } else delete R.abajo[m]; };
  A.conectado = conectado;

  /* ── La práctica ── */
  X.objetivo = () => estado === 'toca' || estado === 'pausa' ? pr && pr.objetivo() : null;
  X.compas = () => lim(Math.floor((R.pos + 1e-6) / X.c.tiempos), S.a, S.b - 1);
  function nueva() {
    X.c = A.canciones.find(c => c.id === S.cancion); if (!(S.b > S.a && S.b <= X.c.compases)) { S.a = 0; S.b = X.c.compases; }
    pr = new A.Practica(X.c, { manos: S.manos, modo: S.modo, vel: S.vel, a: S.a, b: S.b, repetir: S.repetir }); copia(); R.fx = []; R.mal = null; antesDe = null; geom.sello = '';
  }
  function copia() { R.pos = pr.pos; R.grupos = pr.grupos; R.hechas = pr.hechas; R.a = pr.ini; R.b = pr.fin; R.vueltas = pr.vueltas; }
  function poner(e) { estado = e; if (e !== 'oir') R.abajo = {}; pinta(); }
  function empezar() { if (enLlamada()) { di('Estás en una llamada. Aprender te espera.', 4); return; } audio(); nueva(); poner('toca'); di('', 0); }
  function escuchar() { if (enLlamada()) return; soltar(); audio(); nueva(); R.pos = pr.ini - 1; oirI = X.c.notas.findIndex(n => n.t >= pr.ini - 1e-6); poner('oir'); di('Escucha. Después te toca a ti.', 3); }
  function jugar() { if (estado === 'toca') { poner('pausa'); return; } if (estado === 'pausa') { if (!enLlamada()) { audio(); poner('toca'); } return; } if (estado === 'oir') { nueva(); poner('listo'); return; } empezar(); }
  function toca(m, via) {
    if (estado !== 'toca') { if (via !== 'mic' && demo == null) R.mal = null; return; } const r = pr.tocar(m, T, via, R.abajo); if (!r) return; const g = r.grupo;
    if (r.mal) {
      R.mal = { m, t: T }; const c = g.notas.reduce((a, b) => Math.abs(b.m - m) < Math.abs(a.m - m) ? b : a), dif = c.m - m, son = (via === 'mic' ? 'Me sonó a ' : 'Sonó ') + nom(m);
      if (g.err >= 2 && !S.luces) { R.pista = T + 1600; g.pista = true; }
      di(son + '. ' + (Math.abs(dif) === 12 ? 'Es esa, pero una octava más ' + (dif > 0 ? 'arriba.' : 'abajo.') : 'Busca ' + nom(c.m) + ', ' + (Math.abs(dif) === 1 && A.negra(m) !== A.negra(c.m) ? 'justo' : Math.abs(dif) <= 2 ? 'una tecla' : 'más') + ' a la ' + (dif > 0 ? 'derecha.' : 'izquierda.')), 3);
    } else { const n = g.notas.find(q => q.m === m); R.fx.push({ m, h: n.h, t: T }); if (R.abajo[m]) R.abajo[m].h = n.h; R.calor = 1; R.mal = null; if (r.completo) { di('', 0); copia(); pintaTramo(); } else di('Falta ' + g.notas.filter(q => !g.oidas.has(q.m)).map(q => nom(q.m)).join(' y ') + '.', 3); }
    emite(true);
  }
  function acompana(de, a) {   // la mano que no se practica la toca Alma, bajito (con el micrófono abierto se calla: se oiría a sí misma)
    if (S.manos === '2' || !S.otra || a - de > .6) return; X.c.notas.forEach(n => { if (n.h !== S.manos && n.t >= de - 1e-9 && n.t < a && n.t >= pr.ini - 1e-6 && n.t < pr.fin - 1e-6) suena(n.m, .2, n.d * 60 / X.c.bpm / S.vel * .95); });
  }
  function avanza(dt) {
    R.calor = Math.max(0, R.calor - dt * 1.4);
    if (estado === 'oir') {
      const v = X.c.bpm / 60 * S.vel, ns = X.c.notas; R.pos += v * dt; Object.keys(R.abajo).forEach(m => { if (R.abajo[m].hasta < R.pos) delete R.abajo[m]; });
      while (oirI >= 0 && oirI < ns.length && ns[oirI].t <= R.pos && ns[oirI].t < R.b - 1e-6) { const n = ns[oirI++]; if (S.manos !== '2' && n.h !== S.manos) { if (S.otra) suena(n.m, .2, n.d / v * .95); continue; } suena(n.m, .5, n.d / v * .95); R.abajo[n.m] = { h: n.h, hasta: n.t + n.d * .85 }; R.hechas.add(n.i); R.fx.push({ m: n.m, h: n.h, t: T }); R.calor = 1; }
      if (R.pos > R.b + .6) { nueva(); poner('listo'); }
    } else if (estado === 'toca') {
      const de = pr.pos, e = pr.esperando, r = pr.avanzar(dt); copia(); if (antesDe == null) antesDe = de; if (R.pos > antesDe) { acompana(antesDe, R.pos + 1e-9); antesDe = R.pos + 1e-9; } if (r && r.vuelta) { antesDe = R.pos; di('Otra vez. Vuelta ' + (r.vuelta + 1) + '.', 2); pintaTramo(); }
      const g = pr.objetivo(); if (e !== pr.esperando) emite(true);
      if (g && pr.esperando && T > dichoHasta) { if (S.luces) { if (g.espera > 1.2) di('Te espero: ' + g.notas.filter(n => !g.oidas.has(n.m)).map(n => nom(n.m)).join(' y '), .3); } else if (g.espera > 6 && T > R.pista + 4000) { R.pista = T + 1600; g.pista = true; di('Una pista.', 1.6); } }
      if (r && r.fin) { poner('fin'); emite(true); }
    }
    if (dicho && T > dichoHasta) di('', 0); $('yala').hidden = !(estado === 'toca' && mic.st && pr.esperando && pr.objetivo() && pr.objetivo().espera > 2.5);
  }
  function di(t, s) { dicho = t; dichoHasta = T + (s || 0) * 1000; if ($('dice').textContent !== t) $('dice').textContent = t; }

  /* ── Pintar: un solo ciclo ── */
  const fo = $('fondo'), cl = $('clase'), geom = { sello: '', E: null }, muro = new A.Muro($('muro'));
  function caja(el) { const b = el.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; }
  function escenaClase() {
    const [W, H] = geom.caja || (geom.caja = caja($('vista'))), k = Math.max(1, Math.min(2, w.devicePixelRatio || 1) * A.calidad), s = [W, H, k, S.cancion, S.manos, S.amb].join(); if (geom.sello === s) return geom.E;
    if (cl.width !== Math.round(W * k) || cl.height !== Math.round(H * k)) [fo, cl].forEach(c => { c.width = Math.round(W * k); c.height = Math.round(H * k); });
    const c = X.c, dos = S.manos === '2' && W < 700 && H > W * .8, min = W => Math.max(7, Math.floor(W / (W < 700 ? 47 : 58))), pan = (h, y0, y1) => { const r = h === 'DI' ? [Math.min(c.rango.I[0], c.rango.D[0]), Math.max(c.rango.D[1], c.rango.I[1])] : c.rango[h], v = A.ventana(r[0], r[1], min(W)), al = Math.min((y1 - y0) * .55, lim((y1 - y0) * (dos ? .36 : .33), 92, 230)); return { x0: 6, x1: W - 6, y0, yt: Math.round(y1 - al), y1, lo: v[0], hi: v[1], manos: h }; };
    const una = W < 700 && S.manos !== '2'; geom.E = { W, H, u: W < 700 ? 1 : 1.25, pared: false, ver: H < 330 ? 2.6 : dos ? 2.6 : 4, paneles: dos ? [pan('I', 0, Math.round(H * .48)), pan('D', Math.round(H * .48), H)] : [una ? pan(S.manos, 0, H) : pan('DI', 0, H)], letras: matchMedia('(pointer: fine)').matches && W >= 700 ? letras() : null };
    const x = fo.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); A.fondo(x, W, H, S.amb, geom.E.paneles[geom.E.paneles.length - 1].yt); cl.getContext('2d').setTransform(k, 0, 0, k, 0, 0); geom.sello = s; return geom.E;
  }
  /* las cuatro esquinas de lo que alumbra el proyector, en el cuadro que se ve: el ejemplo dibujado, la foto o el cuadro entero */
  const REC = [[0, 0], [1, 0], [1, 1], [0, 1]], MAR = [[.14, .16], [.86, .16], [.86, .84], [.14, .84]];
  function ponMarco() {
    const [W, H] = geom.caja || (geom.caja = caja($('vista'))), m = $('marco'), f = $('foto'), usa = lugar === 'preparar' && !limpia; let bw = W, bh = H, HH, HK; const asp = ES_PARED || limpia ? W / H : usa && foto ? foto.width / foto.height : usa && A.ejemplo ? W / H : P.asp;
    if (W / H > asp) bw = Math.round(H * asp); else bh = Math.round(W / asp); m.style.cssText = 'left:' + Math.round((W - bw) / 2) + 'px;top:' + Math.round((H - bh) / 2) + 'px;width:' + bw + 'px;height:' + bh + 'px'; m.dataset.w = bw; m.dataset.h = bh;
    const conFoto = usa && (foto || A.ejemplo); f.hidden = !conFoto; m.classList.toggle('sobre', !!conFoto);
    if (conFoto) { const k = Math.min(2, w.devicePixelRatio || 1), s = [bw, bh, foto ? 'f' + foto.n : 'e'].join(); if (f.dataset.s !== s) { f.width = Math.round(bw * k); f.height = Math.round(bh * k); const x = f.getContext('2d'); if (foto) x.drawImage(foto, 0, 0, f.width, f.height); else { x.setTransform(k, 0, 0, k, 0, 0); A.ejemplo.pintar(x, bw, bh); } f.dataset.s = s; } }
    if (usa && foto && marcas) HH = HK = A.homo(MAR, marcas.map(q => [q[0] * bw, q[1] * bh])); else if (usa && !foto && A.ejemplo) { HH = A.ejemplo.H(bw, bh); HK = A.ejemplo.Hk(bw, bh); } else HH = HK = [bw, 0, 0, 0, bh, 0, 0, 0, 1];
    geom.M = { bw, bh, H: HH, HK, inv: A.homo(REC.map(q => A.por(HH, q)), REC), invK: A.homo(REC.map(q => A.por(HK, q)), REC) };
  }
  function pintaMuro() {
    const M = geom.M || (ponMarco(), geom.M), plana = (lugar === 'pared' && S.pared === 'plana'), pr0 = lugar === 'preparar', reja = pr0 && (paso === 'pared' || paso === 'teclas') && !pideMarcas(), luz = !plana && P.luz && (lugar === 'pared' || paso === 'luz' || paso === 'ver');
    const Z = plana ? REC : P.Z, a = P.asp, l = (i, j) => Math.hypot((Z[i][0] - Z[j][0]) * a, Z[i][1] - Z[j][1]); muro.plana = plana;
    $('marcas').hidden = !(ES_PARED && rec.ver === 'marcas'); if (ES_PARED && rec.ver) { muro.zona.hidden = rec.ver !== 'clase'; muro.reja.hidden = rec.ver !== 'reja' && rec.ver !== 'guias'; } else { muro.zona.hidden = reja || pideMarcas(); muro.reja.hidden = !reja; }
    muro.esc = A.calidad; muro.poner(Z.map(q => A.por(M.H, q)), luz ? P.K.map(q => A.por(M.HK, q)) : null, plana ? 0 : (l(0, 1) + l(3, 2)) / (l(0, 3) + l(1, 2)));
    if (!muro.reja.hidden) { const guias = ES_PARED && rec.ver ? rec.ver === 'guias' : paso === 'teclas', s = [muro.W, muro.H, guias, P.lo, P.hi, P.u0, P.u1, S.nombres].join(); if (muro.sr !== s) { muro.cuadricula(guias); muro.sr = s; } }
    muro.cuadro(T, !muro.zona.hidden, estado === 'listo' && !ES_PARED ? '' : dicho);
  }
  const conMuro = () => ES_PARED || limpia || lugar === 'pared' || lugar === 'preparar' && paso !== 'piano';
  let ult = 0, medio = 0, llam = 0, lentos = 0;
  /* si el aparato no alcanza (un segundo por debajo de 40 cuadros), pinta con menos puntos: primero que se mueva parejo */
  function cuida(dt) { if (estado !== 'toca' && !ES_PARED || dt <= 0) { lentos = 0; return; } lentos = dt > .025 ? lentos + 1 : Math.max(0, lentos - 2); if (lentos > 45 && A.calidad > .55) { A.calidad = A.calidad > .8 ? .75 : .5; lentos = 0; geom.sello = ''; geom.M = null; } }
  function ciclo(t) { if (A._manual) return; requestAnimationFrame(ciclo); if (d.hidden) return; const dt = Math.min(.05, (t - ult) / 1000 || 0); ult = t; cuida(dt); medio ^= 1; if (medio && estado !== 'toca' && estado !== 'oir' && !R.fx.length && !mic.st && !tomada && !Object.keys(R.abajo).length) { pend += dt; return; } const x = dt + pend; pend = 0; A._paso(x, t); }
  let pend = 0, tomada = null;
  A._paso = (dt, t) => {
    T = t; if (T - llam > 900) { llam = T; despierta(!d.hidden && (ES_PARED || estado === 'toca' || estado === 'oir' || lugar === 'pared')); if ((mic.st || estado === 'toca' || estado === 'oir') && enLlamada()) { soltar(); if (estado === 'oir') { nueva(); poner('listo'); } else if (estado === 'toca') poner('pausa'); di('Estás en una llamada. Aprender te espera.', 6); } }
    if (ES_PARED) avanzaPared(dt); else { escucha(); avanza(dt); emite(false); }
    if (conMuro()) { if (!geom.caja || geom.caja[1] > 40) pintaMuro(); } else if (lugar === 'practicar' && (geom.caja || (geom.caja = caja($('vista'))))[1] > 40 && geom.caja[0] > 40) { const E = escenaClase(); fo.style.opacity = S.luces ? 1 : .3; A.pintar(cl.getContext('2d'), E, T); } const h = 'Compás ' + (X.compas() + 1) + ' de ' + X.c.compases; if ($('h-compas').textContent !== h) { $('h-compas').textContent = h; aqui(); }
  };

  /* ── La segunda pantalla ── le llega lo mismo que se ve aquí; nunca el sonido del micrófono */
  const canal = w.BroadcastChannel ? new BroadcastChannel('aprender-pared') : null, rec = { ver: '', lista: false };
  const puente = m => { try { const h = w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma; if (!h || ES_PARED) return false; h.postMessage(Object.assign({ accion: 'aprender' }, m)); return true; } catch (e) { return false; } };
  /* La app contesta al «hola» con lo que sabe hacer: { midi, llamada }. Una app de antes no contesta y todo sigue por la web. */
  const nativo = { midi: false, llamada: false }; A.nativo = o => { if (o && !ES_PARED) Object.assign(nativo, o); };
  /* La pantalla no se duerme mientras tocas (las manos están en el piano, no en el teléfono). */
  let vela = null, velando = false; function despierta(si) {
    if (si === velando) return; velando = si; puente({ que: 'despierta', on: si });
    if (si && navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { if (velando) vela = l; else l.release(); }, () => {}); else if (vela) { vela.release().catch(() => {}); vela = null; }
  }
  const paredLista = () => paredNativa || T - paredVista < 5000 && paredVista > 0;
  function pideMarcas() { return !limpia && !!foto && !marcas; }
  function emite(ya) {
    if (!paredLista() || !ya && T - (emite.t || 0) < 200) return; emite.t = T; const g = pr.objetivo();
    const e = { S, P, estado, pos: R.pos, gi: pr.gi, vueltas: pr.vueltas, oidas: g ? [...g.oidas] : [], fx: R.fx.filter(f => T - f.t < 250).map(f => [f.m, f.h, T - f.t]), mal: R.mal && T - R.mal.t < 1800 ? [R.mal.m, T - R.mal.t] : null, pista: Math.max(0, R.pista - T), dicho, lugar, ver: lugar !== 'preparar' || paso === 'piano' || paso === 'luz' || paso === 'ver' ? 'clase' : pideFoto ? 'marcas' : paso === 'teclas' ? 'guias' : 'reja' };
    if (paredNativa) puente({ que: 'pared', estado: JSON.stringify(e) }); else canal.postMessage({ de: 'clase', e });
  }
  let pideFoto = false;
  A.recibir = e => {   // solo en ?pared=1
    if (!ES_PARED) return; if (typeof e === 'string') { try { e = JSON.parse(e); } catch (x) { return; } } if (!e || !e.S || !e.P) return; const c = S.cancion + S.manos + S.modo + S.vel + S.a + S.b; Object.assign(S, e.S); Object.assign(P, e.P); if (!rec.lista || c !== S.cancion + S.manos + S.modo + S.vel + S.a + S.b) nueva();
    rec.lista = true; rec.ver = e.ver; estado = e.estado; pr.ir(e.gi, e.pos, e.vueltas, e.oidas); copia(); (e.fx || []).forEach(f => { if (!R.fx.some(q => q.m === f[0] && Math.abs(q.t - (T - f[2])) < 200)) R.fx.push({ m: f[0], h: f[1], t: T - f[2] }); }); if ((e.fx || []).length) R.calor = 1; R.mal = e.mal ? { m: e.mal[0], t: T - e.mal[1] } : null; R.pista = T + e.pista; dicho = e.dicho; lugar = 'pared'; if (e.lugar === 'preparar') S.pared = 'zona';
  };
  A.paredLista = si => { paredNativa = !!si; pinta(); emite(true); };
  function avanzaPared(dt) { R.calor = Math.max(0, R.calor - dt * 1.4); if (estado === 'oir') R.pos += X.c.bpm / 60 * S.vel * dt; else if (estado === 'toca' && pr.objetivo()) { pr.avanzar(dt); copia(); } if (canal && T - (rec.t || -9999) > 1500) { rec.t = T; canal.postMessage({ de: 'pared' }); } }
  if (canal) canal.onmessage = ev => { const m = ev.data || {}; if (ES_PARED) { if (m.de === 'clase') A.recibir(m.e); } else if (m.de === 'pared') { const antes = paredLista(); paredVista = T || performance.now(); if (!antes) { pinta(); emite(true); } } };

  /* ── Tocar en la pantalla y con las letras ── */
  const BASE_D = ['KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'Digit4', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'Digit8', 'KeyI', 'Digit9', 'KeyO', 'Digit0', 'KeyP'], BASE_I = ['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyF', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM', 'KeyK', 'Comma', 'KeyL', 'Period', 'Semicolon', 'Slash'], VER = { Comma: ',', Period: '.', Slash: '-', Semicolon: 'Ñ' };
  function mapa() { const o = {}; [['I', BASE_I], ['D', BASE_D]].forEach(([h, f]) => { let m = X.c.rango[h][0]; if (A.negra(m)) m--; for (let i = 0; i < f.length; i++) { const bl = !(i % 2); if (bl) { o[f[i]] = m; m += A.negra(m + 1) ? 2 : 1; } else if (A.negra(m - 1)) o[f[i]] = m - 1; } }); return o; }
  function letras() { const o = {}, q = mapa(); Object.keys(q).forEach(k => { if (!o[q[k]]) o[q[k]] = VER[k] || k.slice(-1); }); return o; }
  const dedos = {}, suenan = {};
  function baja(m, via) { audio(); if (R.abajo[m] && suenan[m]) return; mic.callado = T + 400; R.abajo[m] = { h: '' }; suenan[m] = suena(m, .55) || (() => {}); toca(m, via); }
  function sube(m) { delete R.abajo[m]; if (suenan[m]) { try { suenan[m](Son.ctx.currentTime); } catch (e) {} delete suenan[m]; } }
  function tecla(ev) { const E = geom.E; if (!E) return null; const b = cl.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top, p = E.paneles.find(q => y >= q.yt && y <= q.y1); if (!p) return null; const g = A.geo(p), dentro = m => { const k = g.de(m); return x >= k.x && x < k.x + k.w; }; let r = null; for (let m = p.lo; m <= p.hi; m++) if (dentro(m)) { if (A.negra(m)) { if (y < p.yt + (p.y1 - p.yt) * .61) return m; } else r = m; } return r; }
  cl.addEventListener('pointerdown', ev => { const m = tecla(ev); if (m == null) return; ev.preventDefault(); if (estado === 'oir') { nueva(); poner('listo'); } dedos[ev.pointerId] = m; try { cl.setPointerCapture(ev.pointerId); } catch (e) {} baja(m, 'pantalla'); });
  cl.addEventListener('pointermove', ev => { const a = dedos[ev.pointerId]; if (a == null) return; const m = tecla(ev); if (m != null && m !== a) { sube(a); dedos[ev.pointerId] = m; baja(m, 'pantalla'); } });
  ['pointerup', 'pointercancel'].forEach(t => cl.addEventListener(t, ev => { const a = dedos[ev.pointerId]; if (a == null) return; delete dedos[ev.pointerId]; sube(a); }));
  const otroCampo = t => t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable || t.closest && t.closest('#sa-nav-root'));
  d.addEventListener('keydown', ev => { if (ES_PARED || ev.metaKey || ev.ctrlKey || ev.altKey || otroCampo(ev.target) || !$('hoja').hidden) return; if (ev.code === 'Space' && !/BUTTON|A/.test(ev.target.tagName)) { ev.preventDefault(); if (!ev.repeat) jugar(); return; } if (ev.code === 'Escape' && limpia) { limpiar(false); return; } const m = mapa()[ev.code]; if (m == null || lugar === 'preparar') return; ev.preventDefault(); if (!ev.repeat) baja(m, 'letras'); });
  d.addEventListener('keyup', ev => { const m = mapa()[ev.code]; if (m != null && suenan[m]) sube(m); });
  w.addEventListener('blur', () => Object.keys(suenan).forEach(m => sube(+m)));

  /* ── Los botones ── */
  const I_PLAY = '<svg viewBox="0 0 24 24" class="r" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>', I_PAUSA = '<svg viewBox="0 0 24 24" class="r" aria-hidden="true"><rect x="6" y="5" width="4.500" height="14" rx="1.500"/><rect x="13.500" y="5" width="4.500" height="14" rx="1.500"/></svg>';
  const marca = (id, v) => $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  function pintaTitulo() { $('c-t').textContent = X.c.t; $('c-s').textContent = mic.st ? 'Te escucho' : midi.nombre ? midi.nombre : (innerWidth < 480 ? X.c.co : X.c.au) + ' · ' + X.c.an; }
  function pintaTramo() {
    const n = X.c.compases, v = $('via'); if (v.children.length !== n) v.innerHTML = Array.from({ length: n }, (_, i) => '<i>' + (i + 1) + '</i>').join(''); [...v.children].forEach((e, i) => { const k = pr.compas[i]; e.className = (i >= S.a && i < S.b ? 'den' : '') + (k && k.err ? ' duda' : ''); }); aqui();
    [['asa-a', S.a, 0, S.b - 1, S.a + 1], ['asa-b', S.b, S.a + 1, n, S.b]].forEach(([id, x, a, b, t]) => { const e = $(id); e.style.left = 'calc(' + (id === 'asa-a' ? 12 : 24) + 'px + (100% - 36px) * ' + x / n + ')'; e.setAttribute('aria-valuemin', id === 'asa-a' ? a + 1 : a); e.setAttribute('aria-valuemax', id === 'asa-a' ? b + 1 : b); e.setAttribute('aria-valuenow', t); e.setAttribute('aria-valuetext', 'compás ' + t); }); $('repetir').setAttribute('aria-pressed', S.repetir);
  }
  function aqui() { const b = X.compas(); [...$('via').children].forEach((e, i) => e.classList.toggle('aqui', i === b)); $('h-vuelta').hidden = !R.vueltas; $('h-vuelta').textContent = 'Vuelta ' + (R.vueltas + 1); }
  function pinta() {
    const pq = $('ap'); pq.classList.toggle('limpia', limpia); $('lugares').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.l === lugar)); ['practicar', 'pared', 'preparar'].forEach(l => { $('bajo-' + l).hidden = l !== lugar; });
    pintaTitulo(); pintaTramo(); marca('manos', S.manos); marca('cual-pared', S.pared); marca('amb2', S.amb); $('vel').textContent = Math.round(S.vel * 100) + ' %'; $('vel').setAttribute('aria-label', 'Velocidad: ' + Math.round(S.vel * 100) + ' por ciento'); $('luces').setAttribute('aria-pressed', !S.luces);
    const corre = estado === 'toca' || estado === 'oir'; d.querySelectorAll('[data-jugar]').forEach(b => { const s = corre ? 'p' : 'e'; if (b.dataset.s !== s) { b.dataset.s = s; b.innerHTML = corre ? I_PAUSA : I_PLAY; } b.setAttribute('aria-label', corre ? 'Parar' : estado === 'pausa' ? 'Seguir' : 'Empezar'); });
    const m = conMuro(); $('marco').hidden = !m; fo.hidden = cl.hidden = m || lugar !== 'practicar'; $('pianito').hidden = !(lugar === 'preparar' && paso === 'piano') || limpia; $('hud').hidden = $('voz').hidden = lugar !== 'practicar'; $('completa').textContent = paredLista() ? 'Ya está en la pared' : 'Solo la clase'; $('completa').disabled = paredLista();
    geom.caja = null; geom.M = null; geom.sello = ''; if (m) ponMarco(); pie(); pintaPreparar(); asas(); carta(); salir();
  }
  function pie() { const p = $('pie'), m = $('marco'), y = parseInt(m.style.top) + +m.dataset.h, cabe = geom.caja && geom.caja[1] - y > 74; p.hidden = lugar !== 'pared' || limpia || ES_PARED || !cabe; if (p.hidden) return; p.style.top = y + 16 + 'px'; p.textContent = paredLista() ? 'La pared ya muestra la clase. Toca con calma.' : 'Así sale en la pared. Duplica esta pantalla en tu proyector, por AirPlay o por cable, y toca «Solo la clase».'; }
  function carta() {
    const c = $('carta'); c.hidden = lugar !== 'practicar' || estado !== 'listo' && estado !== 'fin'; if (c.hidden) return; const f = P.probado ? A.faltan(X.c, S.manos, P.lo, P.hi) : [];
    if (estado === 'listo') { c.innerHTML = '<h2>' + esc(X.c.t) + '</h2><p>' + (S.modo === 'espera' ? 'Si te equivocas, <b>te espero</b>. Sin prisa.' : 'A ritmo: la canción no se detiene.') + (f.length ? ' En tu piano no está ' + f.map(m => nom(m, 1)).join(', ') + '; esa dila con «Ya la toqué».' : '') + '</p><button type="button" class="bot fuerte" data-c="piano">' + (mic.st || midi.nombre ? 'Empezar' : 'Empezar con mi piano') + '</button><div class="fila2"><button type="button" class="bot" data-c="pantalla">En la pantalla</button><button type="button" class="bot" data-c="oir">Oír primero</button></div>' + (mic.st || midi.nombre ? '' : '<p>Con cualquier piano: te oigo por el micrófono. Nada se graba ni sale de aquí.</p>'); return; }
    const r = pr.resumen(), max = Math.max(1, ...Object.values(r.compas).map(k => k.peso || 0)), tr = r.peor != null && (r.b - r.a === 1 ? 'el ' + (r.a + 1) : 'del ' + (r.a + 1) + ' al ' + r.b); let b = ''; for (let i = S.a; i < S.b; i++) { const k = r.compas[i]; b += '<i' + (i === r.peor ? ' class="peor" data-n="' + (i + 1) + '"' : '') + ' style="height:' + Math.round(8 + 92 * (k ? k.peso || 0 : 0) / max) + '%"></i>'; }
    c.innerHTML = '<h2>' + (r.peor == null ? '¡Te salió!' : 'La terminaste') + '</h2><div class="barras" role="img" aria-label="Dónde costó más">' + b + '</div><p>' + (r.peor == null ? 'Ningún compás te costó.' : 'El <b>compás ' + (r.peor + 1) + '</b> fue el que más costó.') + ' A la primera: <b>' + r.primera + ' de ' + r.toques + '</b>.</p>' + (r.peor == null ? '<button type="button" class="bot fuerte" data-c="' + (S.luces ? 'oscuras' : 'otra') + '">' + (S.luces ? 'Ahora sin luces' : 'Otra vez') + '</button>' : '<button type="button" class="bot fuerte" data-c="peor" data-a="' + r.a + '" data-b="' + r.b + '">Practicar ' + tr + '</button>') + '<div class="fila2"><button type="button" class="bot" data-c="entera">Desde el inicio</button><button type="button" class="bot" data-c="canciones">Otra canción</button></div>';
  }
  $('carta').addEventListener('click', async ev => { const b = ev.target.closest('[data-c]'); if (!b) return; const q = b.dataset.c;
    if (q === 'piano') { if (midi.nombre || await oir()) empezar(); } else if (q === 'pantalla') { soltar(); empezar(); } else if (q === 'oir') escuchar(); else if (q === 'otra') empezar(); else if (q === 'oscuras') { S.luces = false; empezar(); } else if (q === 'peor') { S.a = +b.dataset.a; S.b = +b.dataset.b; S.repetir = true; guardar(); empezar(); } else if (q === 'entera') { S.a = 0; S.b = X.c.compases; S.repetir = false; guardar(); empezar(); } else hojaCanciones(); });
  const cambio = f => { const iba = estado === 'toca'; f(); guardar(); nueva(); poner(iba ? 'toca' : 'listo'); emite(true); };
  $('manos').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) cambio(() => { S.manos = b.dataset.v; }); });
  $('vel').addEventListener('click', () => { S.vel = S.vel >= 1 ? .5 : S.vel + .25; pr.o.vel = S.vel; guardar(); pinta(); });
  $('luces').addEventListener('click', () => { S.luces = !S.luces; pinta(); di(S.luces ? '' : 'Ahora de memoria. Si te trabas, te doy una pista.', 3); emite(true); });
  $('repetir').addEventListener('click', () => { S.repetir = !S.repetir; pr.o.repetir = S.repetir; guardar(); pintaTramo(); di(S.repetir ? 'Repito del compás ' + (S.a + 1) + ' al ' + S.b + '.' : '', 2); });
  d.querySelectorAll('[data-jugar]').forEach(b => b.addEventListener('click', jugar)); $('yala').addEventListener('click', () => { const g = pr.objetivo(); if (g) g.notas.filter(n => !g.oidas.has(n.m)).forEach(n => toca(n.m, 'mic')); });
  $('oido').addEventListener('click', () => { if (mic.st || mic.pide) { soltar(); di('Micrófono apagado.', 2); if (estado === 'listo') carta(); } else oir().then(si => { if (si) { di('Te escucho. Toca tu piano.', 2.5); carta(); } }); });
  $('lugares').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) ir(b.dataset.l); });
  function ir(l) { lugar = l; if (demo) { demo = null; } if (l === 'preparar' && estado === 'toca') estado = 'pausa'; pinta(); emite(true); }
  $('cual-pared').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.v === 'zona' && !P.guardada) { paso = 'pared'; ir('preparar'); return; } S.pared = b.dataset.v; guardar(); pinta(); emite(true); });
  $('amb2').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { S.amb = b.dataset.v; guardar(); pinta(); emite(true); } }); $('completa').addEventListener('click', () => limpiar(true));
  $('volver').addEventListener('click', () => { location.href = 'inicio.html#tablero-musica'; });

  /* el tramo: dos asas, con el dedo o con las flechas */
  function ponTramo(q, v) { const n = X.c.compases, a = q === 'a' ? lim(v, 0, S.b - 1) : S.a, b = q === 'b' ? lim(v, S.a + 1, n) : S.b; if (a === S.a && b === S.b) return; S.a = a; S.b = b; S.repetir = !(a === 0 && b === n); const iba = estado === 'toca'; nueva(); estado = iba ? 'toca' : 'listo'; guardar(); pintaTramo(); if (!iba) carta(); di('Compases ' + (a + 1) + ' a ' + b, 1.5); emite(true); }
  ['a', 'b'].forEach(q => { const e = $('asa-' + q); let va = false; e.addEventListener('pointerdown', ev => { ev.preventDefault(); va = true; e.setPointerCapture(ev.pointerId); e.focus({ preventScroll: true }); }); e.addEventListener('pointermove', ev => { if (!va) return; const b = $('via').getBoundingClientRect(); ponTramo(q, Math.round((ev.clientX - b.left) / b.width * X.c.compases)); }); ['pointerup', 'pointercancel'].forEach(t => e.addEventListener(t, () => { va = false; })); e.addEventListener('keydown', ev => { const s = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key]; if (s) { ev.preventDefault(); ev.stopPropagation(); ponTramo(q, S[q] + s); } }); });

  /* ── La hoja: canciones y ajustes ── con show() y no showModal(): la roca de Alma nunca queda tapada (ley de la roca) */
  const hoja = $('hoja'); let vino = null; hoja.hidden = true;
  function abre(html) { vino = d.activeElement; hoja.innerHTML = html; hoja.hidden = false; hoja.show(); $('velo').hidden = false; $('ap').inert = true; const f = hoja.querySelector('button'); if (f) f.focus({ preventScroll: true }); }
  function cierra() { if (hoja.hidden) return; hoja.close(); hoja.hidden = true; $('velo').hidden = true; $('ap').inert = false; if (vino && vino.focus) vino.focus({ preventScroll: true }); }
  const cabe = t => '<h2>' + t + '<button type="button" class="red" data-h="x" aria-label="Cerrar"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></h2>', seg = (k, ops, v) => '<div class="seg" role="group">' + ops.map(o => '<button type="button" data-k="' + k + '" data-v="' + o[0] + '" aria-pressed="' + (o[0] === v) + '">' + o[1] + '</button>').join('') + '</div>';
  function hojaCanciones() { abre(cabe('¿Qué canción?') + A.canciones.map(c => '<button type="button" class="op" data-h="c" data-v="' + c.id + '" aria-pressed="' + (c.id === S.cancion) + '"><span><b>' + esc(c.t) + '</b><small>' + esc(c.au) + ' · ' + esc(c.an) + '</small></span><small>' + c.compases + ' compases</small></button>').join('') + '<div class="linea"><small>Libres de derechos. El arreglo sencillo es nuestro.</small></div>'); }
  function hojaAjustes() {
    abre(cabe('Ajustes') + '<div class="linea"><span>Ambiente</span>' + seg('amb', [['A', 'Halo'], ['B', 'Lago']], S.amb) + '</div><div class="linea"><span>Notas</span>' + seg('nombres', [['do', 'Do Re Mi'], ['c', 'C D E']], S.nombres) + '</div><div class="linea"><span>Ritmo<small>«Te espera» se detiene en cada nota.</small></span>' + seg('modo', [['espera', 'Te espera'], ['ritmo', 'A ritmo']], S.modo) + '</div><div class="linea"><span>La otra mano<small>Alma la toca bajito si practicas una.</small></span>' + seg('otra', [['si', 'Suena'], ['no', 'Callada']], S.otra ? 'si' : 'no') + '</div><div class="linea"><span>Piano por cable o Bluetooth<small>' + (midi.nombre ? 'Conectado: ' + esc(midi.nombre) : 'Opcional. El micrófono sirve con cualquier piano.') + '</small></span><button type="button" class="bot" data-h="midi">Buscar</button></div><div class="linea"><span>Modo calma<small>Quita lo que distrae.</small></span><button type="button" class="sp-redondo" data-calma-toggle aria-pressed="false" aria-label="Modo calma"></button></div>'); const o = d.querySelector('.alto [data-calma-toggle]'), n = hoja.querySelector('[data-calma-toggle]'); n.innerHTML = o.innerHTML; n.setAttribute('aria-pressed', o.getAttribute('aria-pressed'));
  }
  hoja.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const h = b.dataset.h, k = b.dataset.k, v = b.dataset.v; if (h === 'x') cierra(); else if (h === 'midi') { cierra(); buscarMidi(); } else if (h === 'c') { cierra(); S.cancion = v; S.a = 0; S.b = 0; S.repetir = false; guardar(); nueva(); poner('listo'); emite(true); } else if (k) { b.parentNode.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); if (k === 'modo') cambio(() => { S.modo = v; }); else { S[k] = k === 'otra' ? v === 'si' : v; guardar(); pinta(); emite(true); } } });
  hoja.addEventListener('keydown', ev => { if (ev.key === 'Escape') cierra(); }); $('velo').addEventListener('click', cierra); $('abrir-canciones').addEventListener('click', hojaCanciones); $('abrir-ajustes').addEventListener('click', hojaAjustes);

  /* ── La Preparación ── */
  const PASOS = [['piano', 'Piano'], ['pared', 'Pared'], ['teclas', 'Teclas'], ['luz', 'Luz'], ['ver', 'Ver']], bt = (a, t, m) => '<button type="button" class="bot' + (m ? ' ' + m : '') + '" data-p="' + a + '">' + t + '</button>', aj = (k, t, et) => '<div class="ajuste"><button type="button" data-p="' + k + '-" aria-label="' + et + ': menos">‹</button><span>' + t + '</span><button type="button" data-p="' + k + '+" aria-label="' + et + ': más">›</button></div>';
  function pintaPreparar() {
    if (lugar !== 'preparar') return; if (!$('pasos').children.length) $('pasos').innerHTML = PASOS.map(p => '<button type="button" role="tab" data-v="' + p[0] + '">' + p[1] + '</button>').join(''); $('pasos').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === paso));
    let h = ''; const n = P.hi - P.lo + 1, sin = !A.ejemplo && !paredLista();
    if (paso === 'piano') { const ch = [49, 61, 73, 76, 88]; h = '<div class="fila"><div class="seg ancho" role="group" aria-label="Cuántas teclas">' + ch.map(c => { const q = A.PIANOS.find(x => x[0] === c); return '<button type="button" data-p="n' + c + '" aria-pressed="' + (q[1] === P.lo && q[2] === P.hi) + '">' + c + '</button>'; }).join('') + '</div>' + (demo ? bt('saltar', 'Saltar') : bt('oir', 'Oír<span class="corto-no"> mi piano</span>', 'fuerte')) + '</div><div class="fila">' + aj('lo', 'Grave<br>' + nom(P.lo, 1), 'La más grave') + aj('hi', 'Aguda<br>' + nom(P.hi, 1), 'La más aguda') + '</div>'; }
    else if (paso === 'pared') h = pideMarcas() ? '<div class="fila"><p class="nota-p">Pon cada número sobre su luz en la foto.</p></div><div class="fila">' + bt('sinfoto', 'Sin foto') + bt('marcadas', 'Ya están', 'fuerte') + '</div>' : '<div class="fila"><p class="nota-p">' + (A.ejemplo ? 'Lleva las 4 esquinas a donde quieres la clase, justo arriba de las teclas.' : sin ? 'Manda esta pantalla al proyector (Duplicar pantalla o cable) y mueve las esquinas mirando la pared.' : 'Mueve las esquinas mirando la pared, o márcala sobre una foto.') + '</p></div><div class="fila">' + (sin ? bt('mover', 'Mover en la pared', 'fuerte') : A.ejemplo ? '' : bt('foto', 'Con una foto')) + bt('sig', 'Seguir', sin ? '' : 'fuerte') + '</div>';
    else if (paso === 'teclas') h = '<div class="fila">' + aj('u0', 'Primera<br>' + nom(P.lo, 1), 'La primera tecla') + aj('u1', 'Última<br>' + nom(P.hi, 1), 'La última tecla') + '</div><div class="fila">' + (sin ? bt('mover', 'Mover en la pared') : '<p class="nota-p">Las líneas caen en el borde de tus teclas.</p>') + bt('sig', 'Seguir', 'fuerte') + '</div>';
    else if (paso === 'luz') h = '<div class="fila"><p class="nota-p">' + (P.luz ? 'Lleva las esquinas al borde de tus teclas.' : '¿Tu proyector llega a las teclas? También se pueden encender.') + '</p></div><div class="fila"><button type="button" class="bot" data-p="luz" aria-pressed="' + P.luz + '">Encender teclas</button>' + (sin && P.luz ? bt('mover', 'Mover') : '') + bt('sig', 'Seguir', 'fuerte') + '</div>';
    else h = '<div class="fila"><p class="nota-p">' + (P.guardada ? 'Guardado en este aparato.' : 'Así queda. ¿Está en su lugar?') + '</p></div><div class="fila">' + bt('volver', 'Corregir') + bt('guardar', 'Guardar', 'fuerte') + '</div>';
    if ($('controles').dataset.h !== h) { $('controles').innerHTML = h; $('controles').dataset.h = h; }
    if (paso === 'piano') { const T3 = { grave: ['Toca la tecla más grave', 'La primera de la izquierda. Una vez, fuerte.'], centro: ['Toca el Do central', 'El Do del medio, casi siempre bajo la marca del piano.'], aguda: ['Toca la tecla más aguda', 'La última de la derecha. Una vez, fuerte.'] }; $('pi-t').textContent = demo ? T3[demo.que][0] : n + ' teclas'; $('pi-p').textContent = demo ? demo.nota || T3[demo.que][1] : P.probado ? 'Oído y afinado' + (Math.abs(P.cents) >= 5 ? ': tu piano está ' + Math.abs(Math.round(P.cents)) + ' centésimas ' + (P.cents > 0 ? 'arriba' : 'abajo') + ', ya lo tomé en cuenta.' : '.') : 'Sirve cualquier piano. Elige cuántas teclas tiene, o toca tres y lo averiguo.'; pianito(); }
  }
  function pianito() { const c = $('pi-c'); if (c.closest('[hidden]')) return; const [W, H] = caja(c), k = Math.min(2, w.devicePixelRatio || 1); if (!W) return; c.width = W * k; c.height = H * k; const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); const g = A.geo({ x0: 0, x1: W, lo: 21, hi: 108 }), sel = demo ? { grave: P.lo, centro: 60, aguda: P.hi }[demo.que] : -1; for (let z = 0; z < 2; z++) for (let m = 21; m <= 108; m++) if (A.negra(m) === !!z) { const q = g.de(m), den = m >= P.lo && m <= P.hi; x.fillStyle = m === sel ? '#E9826A' : z ? den ? '#171614' : '#141313' : den ? '#E8E1D7' : '#2A2827'; x.fillRect(q.x + (z ? 0 : .5), 0, q.w - (z ? 0 : 1), z ? H * .62 : H); } }
  function oyoPrueba(r) {
    if (T - (demo.t || 0) < 900 && demo.t) return; demo.t = T; const q = demo.que; if (q === 'centro' && r.m !== 60) { if (r.m % 12 === 0) { demo.nota = 'Ese es otro Do. Prueba el que está ' + (r.m < 60 ? 'más a la derecha.' : 'más a la izquierda.'); pintaPreparar(); return; } demo.nota = 'Me sonó a ' + nom(r.m) + '. Busca el Do del medio, o salta este paso.'; pintaPreparar(); return; }
    demo.cents.push(r.cents); demo.niv.push(r.nivel); if (q === 'grave') { P.lo = r.m; if (P.hi < P.lo + 24) P.hi = Math.min(108, P.lo + 60); } if (q === 'aguda') { P.hi = Math.max(P.lo + 24, r.m); } demo.nota = ''; sigPrueba();
  }
  function sigPrueba() { const o = ['grave', 'centro', 'aguda'], i = o.indexOf(demo.que); if (i < 2) { demo.que = o[i + 1]; demo.nota = ''; } else { const c = demo.cents.slice().sort((a, b) => a - b); if (c.length) { P.cents = lim(c[Math.floor(c.length / 2)] || 0, -45, 45); P.min = lim(Math.min(...demo.niv) * .15, .0015, .01); P.probado = true; } demo = null; if (mic.v) { mic.v.cents = P.cents; mic.v.min = P.min; } guardar(); } pintaPreparar(); }
  $('pasos').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) aPaso(b.dataset.v); });
  function aPaso(p) { paso = p; if (p !== 'piano') demo = null; pinta(); emite(true); }
  const SIG = { piano: 'pared', pared: 'teclas', teclas: 'luz', luz: 'ver', ver: 'ver' };
  $('controles').addEventListener('click', ev => {
    const b = ev.target.closest('[data-p]'); if (!b) return; const p = b.dataset.p, s = p.endsWith('+') ? 1 : -1, foco = p;
    if (/^n\d/.test(p)) { const q = A.PIANOS.find(x => x[0] === +p.slice(1)); P.lo = q[1]; P.hi = q[2]; } else if (/^lo/.test(p)) P.lo = lim(P.lo + s, 21, P.hi - 24); else if (/^hi/.test(p)) P.hi = lim(P.hi + s, P.lo + 24, 108); else if (/^u0/.test(p)) P.u0 = lim(P.u0 + s * .001, 0, P.u1 - .2); else if (/^u1/.test(p)) P.u1 = lim(P.u1 + s * .001, P.u0 + .2, 1);
    else if (p === 'oir') { oir().then(si => { if (si) { demo = { que: 'grave', cents: [], niv: [], nota: '' }; } else if (dicho) $('pi-p').textContent = dicho; if (si) pintaPreparar(); }); return; } else if (p === 'saltar') { sigPrueba(); return; } else if (p === 'luz') P.luz = !P.luz; else if (p === 'mover') { limpiar(true); return; } else if (p === 'foto') { tomarFoto(); return; } else if (p === 'marcadas') { marcas = marcaP.map(q => q.slice()); pideFoto = false; pinta(); emite(true); return; } else if (p === 'sinfoto') { foto = null; marcas = null; pideFoto = false; pinta(); emite(true); return; }
    else if (p === 'sig') { aPaso(SIG[paso]); return; } else if (p === 'volver') { aPaso('pared'); return; } else if (p === 'guardar') { P.guardada = true; P.asp = 16 / 9; if (limpia || !paredLista() && !A.ejemplo && P.aspM) P.asp = P.aspM; S.pared = 'zona'; guardar(); ir('pared'); return; }
    guardar(); pinta(); const f = $('controles').querySelector('[data-p="' + foco + '"]'); if (f) f.focus({ preventScroll: true }); emite(true);
  });
  /* la foto se queda en el aparato: se pinta aquí y nada más */
  let marcaP = MAR.map(q => q.slice());
  function tomarFoto() { pideFoto = true; emite(true); const i = d.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment'); i.onchange = () => { const f = i.files && i.files[0]; if (!f) { pideFoto = false; return; } const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = d.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); c.n = Date.now(); URL.revokeObjectURL(u); A._foto(c); }; im.onerror = () => { URL.revokeObjectURL(u); pideFoto = false; }; im.src = u; }; i.oncancel = () => { pideFoto = false; emite(true); }; i.click(); }
  A._foto = c => { foto = c; marcas = null; marcaP = MAR.map(q => q.slice()); pinta(); };

  /* las asas: cada una se arrastra con lupa, o se mueve con las flechas */
  function lista() { if (lugar !== 'preparar') return []; if (pideMarcas() && paso === 'pared') return marcaP.map((q, i) => ({ k: 'M', i, n: i + 1, c: 'marca', et: 'Número ' + (i + 1) })); if (paso === 'pared') return P.Z.map((q, i) => ({ k: 'Z', i, n: i + 1, c: '', et: 'Esquina ' + (i + 1) })); if (paso === 'teclas') return [{ k: 'u', i: 0, n: '', c: 'linea', et: 'La primera tecla' }, { k: 'u', i: 1, n: '', c: 'linea', et: 'La última tecla' }]; if (paso === 'luz' && P.luz) return P.K.map((q, i) => ({ k: 'K', i, n: i + 1, c: i < 2 ? 'sube' : 'baja', et: 'Esquina ' + (i + 1) + ' de las teclas' })); return []; }
  function lugarDe(a) { const M = geom.M; if (a.k === 'M') return [marcaP[a.i][0] * M.bw, marcaP[a.i][1] * M.bh]; if (a.k === 'Z') return A.por(M.H, P.Z[a.i]); if (a.k === 'K') return A.por(M.HK, P.K[a.i]); const h = A.homo(REC, P.Z.map(q => A.por(M.H, q))); return A.por(h, [a.i ? P.u1 : P.u0, .93]); }
  function mueve(a, x, y) { const M = geom.M; x = lim(x, 0, M.bw); y = lim(y, 0, M.bh); if (a.k === 'M') { marcaP[a.i] = [x / M.bw, y / M.bh]; } else if (a.k === 'u') { const h = A.homo(P.Z.map(q => A.por(M.H, q)), REC), u = A.por(h, [x, y])[0]; if (a.i) P.u1 = lim(u, P.u0 + .2, 1); else P.u0 = lim(u, 0, P.u1 - .2); } else { const v = a.k === 'Z' ? P.Z : P.K, q = A.por(a.k === 'Z' ? M.inv : M.invK, [x, y]), n = v.map(z => z.slice()), fuera = q[0] < 0 || q[0] > 1 || q[1] < 0 || q[1] > 1; n[a.i] = [lim(q[0], 0, 1), lim(q[1], 0, 1)]; if (fuera) $('controles').querySelector('.nota-p') && ($('controles').querySelector('.nota-p').textContent = 'Hasta ahí llega la luz del proyector.'); if (!A.convexa(n)) return; if (a.k === 'Z') P.Z = n; else P.K = n; P.guardada = false; } emite(true); }
  function asas() { const L = lista(), c = $('asas'); if (c.dataset.s !== L.map(a => a.k + a.i).join()) { c.dataset.s = L.map(a => a.k + a.i).join(); c.innerHTML = L.map(a => '<div class="asa4 ' + a.c + '" tabindex="0" role="button" data-n="' + a.n + '" aria-label="' + a.et + '. Muévela con el dedo o con las flechas"></div>').join(''); [...c.children].forEach((e, i) => ata(e, i)); } L.forEach((a, i) => { const q = lugarDe(a); c.children[i].style.left = q[0].toFixed(2) + 'px'; c.children[i].style.top = q[1].toFixed(2) + 'px'; }); }
  function ata(e, i) {
    let de = null; e.addEventListener('pointerdown', ev => { ev.preventDefault(); e.setPointerCapture(ev.pointerId); const q = lugarDe(lista()[i]); de = [q[0] - ev.clientX, q[1] - ev.clientY]; tomada = e; e.focus({ preventScroll: true }); lupa(i); });
    e.addEventListener('pointermove', ev => { if (!de) return; mueve(lista()[i], ev.clientX + de[0], ev.clientY + de[1]); asas(); lupa(i); }); ['pointerup', 'pointercancel'].forEach(t => e.addEventListener(t, () => { if (!de) return; de = null; tomada = null; $('lupa').hidden = true; guardar(); }));
    e.addEventListener('keydown', ev => { const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key]; if (!s) return; ev.preventDefault(); ev.stopPropagation(); const k = ev.shiftKey ? 10 : 1, a = lista()[i], q = lugarDe(a); mueve(a, q[0] + s[0] * k, q[1] + s[1] * k); asas(); guardar(); });
  }
  function lupa(i) { const l = $('lupa'), f = $('foto'); if (f.hidden) return; const M = geom.M, q = lugarDe(lista()[i]), x = l.getContext('2d'), k = f.width / M.bw, r = 29; l.hidden = false; l.classList.toggle('der', q[0] < M.bw / 2); x.fillStyle = '#000'; x.fillRect(0, 0, 232, 232); x.drawImage(f, (q[0] - r) * k, (q[1] - r) * k, r * 2 * k, r * 2 * k, 0, 0, 232, 232); const ln = lista()[i].k === 'u' ? [] : lista().map(lugarDe).map(p => [(p[0] - q[0] + r) * 4, (p[1] - q[1] + r) * 4]); x.strokeStyle = '#E9826A'; x.lineWidth = 4; if (ln.length === 4) { x.beginPath(); ln.forEach((p, j) => j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.stroke(); } x.strokeStyle = '#FFF6EC'; x.lineWidth = 2; x.beginPath(); x.moveTo(116, 92); x.lineTo(116, 140); x.moveTo(92, 116); x.lineTo(140, 116); x.stroke(); }

  /* ── Solo la clase, a pantalla completa ── para mandar la pantalla por AirPlay o por cable */
  let salirT = 0;
  function limpiar(si) { limpia = si; const v = $('ap'); try { if (si && v.requestFullscreen) v.requestFullscreen().catch(() => {}); else if (!si && d.fullscreenElement) d.exitFullscreen().catch(() => {}); } catch (e) {} if (!si && lugar === 'preparar') { P.aspM = innerWidth / innerHeight; } if (si) despierta(); pinta(); }
  d.addEventListener('fullscreenchange', () => { if (!d.fullscreenElement && limpia) { limpia = false; pinta(); } });
  function salir() { const s = $('salir'), fijo = lugar === 'preparar'; s.hidden = !limpia || !fijo && !salirT; const h = fijo ? bt('x', 'Listo', 'fuerte') : bt('j', estado === 'toca' ? 'Pausa' : 'Empezar', 'opaco') + bt('x', 'Salir', 'opaco'); if (s.dataset.h !== h) { s.innerHTML = h; s.dataset.h = h; } }
  function despierta() { clearTimeout(salirT); salirT = setTimeout(() => { salirT = 0; salir(); }, 3500); salir(); }
  $('vista').addEventListener('pointerdown', () => { if (limpia && lugar !== 'preparar') despierta(); }); $('salir').addEventListener('click', ev => { const b = ev.target.closest('[data-p]'); if (!b) return; if (b.dataset.p === 'x') limpiar(false); else { jugar(); despierta(); } });

  /* ── Entrar y salir ── */
  const apaga = () => { soltar(); if (estado === 'toca') poner('pausa'); else if (estado === 'oir') { nueva(); poner('listo'); } };
  d.addEventListener('visibilitychange', () => { if (d.hidden) { despierta(false); if (!ES_PARED) apaga(); } }); w.addEventListener('pagehide', () => { soltar(); despierta(false); puente({ que: 'adios' }); });
  new ResizeObserver(() => pinta()).observe($('vista')); if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => { geom.sello = ''; muro.sello = ''; muro.sr = ''; });
  $('marcas').innerHTML = MAR.map((q, i) => '<i style="left:' + q[0] * 100 + '%;top:' + q[1] * 100 + '%">' + (i + 1) + '</i>').join('');
  if (/[?&]lugar=(pared|preparar)/.test(location.search)) lugar = RegExp.$1; if (ES_PARED) { lugar = 'pared'; dicho = 'Abre Aprender en tu teléfono'; dichoHasta = Infinity; }
  nueva(); if (ES_PARED) R.pos = pr.ini; pinta(); puente({ que: 'hola' }); if (A._alListo) A._alListo(); requestAnimationFrame(ciclo);
  Object.assign(A, { _: { S, P, R, geom, muro, mic, di, ir, aPaso, jugar, empezar, escuchar, baja, sube, limpiar, pinta, emite, soltar, oir, enLlamada, lugarDe, lista, mueve, asas, get pr() { return pr; }, get estado() { return estado; }, get lugar() { return lugar; }, get dicho() { return dicho; }, set demo(v) { demo = v; }, get demo() { return demo; } } });
})(window.Aprender = window.Aprender || {}, window, document);
