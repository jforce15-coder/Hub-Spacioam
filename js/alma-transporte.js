/* El Mandado de transporte y su Pantalla del transporte (Juan, 12-dic-2026, registro pjmxkpqg67549, #1871).
   Juan: «Alma debería estar como pantalla de inicio. Si yo le pido eso, en la pantalla de inicio me deben aparecer las
   opciones; ella me tiene que preguntar qué transporte quiero. Si pongo "tráeme un Uber", lo pedimos y después abrimos la
   pantalla, como la A, donde ya me va diciendo en cuánto tiempo está el transporte. Mientras esperamos se tiene que estar
   reproduciendo música» · «si mientras esperamos queremos volver a la pantalla de inicio, debería haber una opción» ·
   «al igual que en la cocina: una animación cuando ya se pidió, cuando ya lo recogiste y cuando ya llegaste; y en todos
   los tiempos de espera un temporizador alrededor de Alma, igual que en la cocina».
   · Las opciones (Uber · Carro · Caminando · Bici · Bus) son Sugerencias de Alma en el inicio (Decisión 055): tocar una
     se la dice a Alma. Con Uber, la app deja el Uber listo (apps-script/transporte.js) y abre esta pantalla; con otro
     medio va la Guía de camino de siempre.
   · La pantalla: el atardecer velado del inicio, Alma al centro (SANav.roca, la única: mientras está abierta, la del botón
     se esconde, como js/alma-coccion.js) con el MISMO Halo temporizador (SANav.rocaTemporizador, ninguna copia), el tiempo
     grande y fino, y una sola tarjeta de vidrio abajo con las fases y los botones. «Inicio» la cierra y el viaje sigue en
     el halo de la roca del inicio (Cocción > Transporte > Temporizador; sa-nav.js temporizadorAlma).
   · Animaciones, una vez por viaje cada una: «¡Pedido!» (salto y 14 luces), «¡Ya vas!» (el anillo se llena otra vez con
     un destello cálido) y «¡Llegaste!» (anillo coral, saltos y la lluvia de hojas del Pan de oro: AlmaOro.hojas de
     js/alma-coccion.js). Con «reducir movimiento», solo el texto y el color.
   · La llegada solo la dice la app con el GPS (nunca inventada, guardia #946). La app manda el estado con
     AlmaTransporte.evento(e); la página le habla con {accion:'transporte', que:'llega_en'|'recogido'|'cancelar'|'musica'|'estado'}.
   · Sin la app (la computadora): alma/inicio.html#transporte-demo pasa por las 4 fases en 60 s.
   Decisión 111 (docs/decisiones/111-mandado-transporte.md). Lo revisa .github/transporte.js.
   AlmaTransporte.evento(e) · halo() · abrir() · cerrar() · abierta() · estado() · reglas */
(function (w) {
  'use strict';
  var FASES = ['pedido', 'en_camino', 'contigo', 'llegaste'];
  var NOMBRE_FASE = { pedido: 'Pedido', en_camino: 'Viene', contigo: 'Contigo', llegaste: 'Llegaste' };
  var MEDIO = { uber: 'Uber', carro: 'carro', caminando: 'caminando', bici: 'bici', bus: 'bus' };

  /* ── Reglas puras (se prueban sin navegador) ── */
  function activo(e) { return !!(e && e.activo && FASES.indexOf(e.fase) >= 0); }
  function siguiente(f) { var i = FASES.indexOf(f); return i >= 0 && i < FASES.length - 1 ? FASES[i + 1] : ''; }
  function minutos(s) { return Math.max(1, Math.ceil(s / 60)); }
  function hora(fin) { var t = new Date(fin * 1000), h = t.getHours() % 12 || 12, m = t.getMinutes(); return h + ':' + (m < 10 ? '0' : '') + m; }
  /* Lo grande de la pantalla: { t, s } con lo que falta a la hora ahora (s). */
  function tiempo(e, ahora) {
    if (!activo(e)) return { t: '', s: '' };
    var dest = e.destino_nombre || 'tu destino', falta = typeof e.fin === 'number' ? e.fin - ahora : -1;
    if (e.fase === 'pedido') return { t: 'Confirma en Uber', s: '¿En cuántos minutos llega?' };
    if (e.fase === 'llegaste') return { t: '¡Llegaste!', s: 'Bienvenido a ' + dest };
    if (e.fase === 'en_camino') return falta > 0 ? { t: 'Llega en ' + minutos(falta) + ' min', s: 'Tu ' + (MEDIO[e.medio] || 'transporte') + ' viene en camino' } : { t: 'Ya debe estar aquí', s: 'Toca «Ya me recogió» al subir' };
    return falta > 0 ? { t: 'Llegas en ' + minutos(falta) + ' min', s: 'A ' + dest + ' · ' + hora(e.fin) } : { t: 'Ya casi llegas', s: 'A ' + dest };
  }
  /* La «cocción» que entiende el Halo temporizador (sa-nav.js rocaTjEstado). */
  function halo(e) {
    if (!activo(e)) return null;
    if (e.fase === 'pedido') return { activa: true, fase: 'calentando', objetivo: 0, texto: 'en ' + (MEDIO[e.medio] || 'camino') };
    if (e.fase === 'llegaste') return { activa: true, fase: 'termino', alarma: false, fin_texto: '¡llegaste!' };
    var total = +e.total_s > 0 ? +e.total_s : 300;
    return { activa: true, fase: 'cocinando', fin: +e.fin || 0, total_s: total, minutos: total / 60 };
  }
  /* La animación que toca al pasar de una fase a otra (una vez por viaje): 'pedido' | 'recogido' | 'llegaste' | ''. */
  function animacion(antes, ahora) {
    if (antes === ahora) return '';
    if (ahora === 'en_camino' && antes === 'pedido') return 'pedido';
    if (ahora === 'contigo') return 'recogido';
    if (ahora === 'llegaste') return 'llegaste';
    return '';
  }
  var reglas = { FASES: FASES, activo: activo, siguiente: siguiente, tiempo: tiempo, halo: halo, animacion: animacion, hora: hora };

  var d = w.document;
  if (!d || !d.createElement) { w.AlmaTransporte = { reglas: reglas }; return; }
  var app = w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma;
  var demo = /transporte-demo/.test(String(w.location && w.location.hash || ''));
  var V = { el: null, on: false, roca: null, piedra: null, E: null, tic: 0, raf: 0, vistas: {}, cierra: 0, cancelar: 0, demo: [] };
  function seg() { return Date.now() / 1000; }
  function reducido() { return !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function ipad() { return Math.min(w.innerWidth, w.innerHeight) >= 700; }
  function $(s) { return V.el ? V.el.querySelector(s) : null; }
  function cocinando() { try { var c = w.AlmaCoccion && w.AlmaCoccion.estado(); return !!(c && c.activa); } catch (x) { return false; } }
  function mandar(m) { if (app && !demo) { try { app.postMessage(Object.assign({ accion: 'transporte' }, m)); } catch (x) {} return true; } return false; }

  var CSS = '.tr{position:fixed;inset:0;z-index:2147482000;display:flex;flex-direction:column;align-items:center;color:var(--sa-sobre-oscuro,#fff);font-family:Montserrat,system-ui,sans-serif;' +
    'background:linear-gradient(180deg,#2B2440 0%,#5A3A4E 46%,#C77A5E 100%);padding:calc(env(safe-area-inset-top,0px) + 14px) 16px calc(env(safe-area-inset-bottom,0px) + 14px);box-sizing:border-box;overflow:hidden}' +
    '.tr[hidden],.tr [hidden]{display:none!important}.tr-velo{position:absolute;inset:0;background:radial-gradient(120% 70% at 50% 38%,rgba(255,200,150,.14),rgba(20,14,28,.5));pointer-events:none}' +
    '.tr-calor{position:absolute;inset:0;background:radial-gradient(60% 45% at 50% 40%,rgba(255,196,120,.55),rgba(255,196,120,0));opacity:0;pointer-events:none;transition:opacity .45s ease}.tr-destello .tr-calor{opacity:1}' +
    '.tr-hojas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}' +
    '.tr-pil{position:relative;margin:4px 0 0;padding:7px 14px;border-radius:999px;background:rgba(255,255,255,.14);font-size:13px;font-weight:600;letter-spacing:.02em}' +
    '.tr-alma{position:relative;flex:1;display:flex;align-items:center;justify-content:center;min-height:0}' +
    '.tr-txt{position:relative;text-align:center;margin:0 0 14px}.tr-t{display:block;font-weight:300;font-size:clamp(30px,9vw,52px);line-height:1.1;letter-spacing:-.01em}' +
    '.tr-s{display:block;margin-top:6px;font-size:14px;opacity:.82}.tr-dice{position:absolute;left:0;right:0;top:-34px;font-size:17px;font-weight:600;opacity:0;transition:opacity .3s}.tr-dice.on{opacity:1}' +
    '.tr-card{position:relative;width:100%;max-width:460px;border-radius:22px;padding:14px;background:rgba(30,22,34,.42);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-sizing:border-box}' +
    '.tr-fases{display:flex;gap:6px;margin:0 0 12px;padding:0;list-style:none}.tr-fases li{flex:1;text-align:center;font-size:12px;padding:6px 0;border-radius:10px;background:rgba(255,255,255,.08);opacity:.6}' +
    '.tr-fases li.ya{opacity:.85}.tr-fases li.aqui{background:#E9826A;opacity:1;font-weight:700}' +
    '.tr-llega{display:flex;gap:8px;align-items:center;margin:0 0 10px}.tr-llega small{font-size:12px;opacity:.8;white-space:nowrap}' +
    '.tr button{font:inherit;color:var(--sa-sobre-oscuro,#fff);border:0;border-radius:14px;background:rgba(255,255,255,.14);padding:11px 8px;font-size:14px;font-weight:600;cursor:pointer;min-height:44px}' +
    '.tr-llega button{flex:1}.tr-fila{display:flex;gap:8px}.tr-fila button{flex:1}.tr-recogio{width:100%;margin:0 0 10px;background:#E9826A!important}' +
    '.tr button[aria-pressed="false"]{opacity:.55}.tr-cancelar.seguro{background:#B4452A!important}' +
    '.tr-abierta #sa-nav-root .san-ov-ui{visibility:hidden}';

  function armar() {
    if (V.el) return;
    if (!d.getElementById('tr-css')) { var st = d.createElement('style'); st.id = 'tr-css'; st.textContent = CSS; d.head.appendChild(st); }
    var el = d.createElement('div');
    el.className = 'tr'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Pantalla del transporte');
    el.innerHTML = '<div class="tr-velo"></div><div class="tr-calor"></div><canvas class="tr-hojas" aria-hidden="true"></canvas>' +
      '<p class="tr-pil"></p><div class="tr-alma"><div class="tr-salto"></div></div>' +
      '<div class="tr-txt" aria-live="polite"><span class="tr-dice"></span><b class="tr-t"></b><span class="tr-s"></span></div>' +
      '<div class="tr-card"><ol class="tr-fases">' + FASES.map(function (f) { return '<li data-f="' + f + '">' + NOMBRE_FASE[f] + '</li>'; }).join('') + '</ol>' +
      '<div class="tr-llega"><small>Llega en</small>' + [3, 5, 8, 12].map(function (m) { return '<button type="button" data-tr="llega" data-m="' + m + '">' + m + ' min</button>'; }).join('') + '</div>' +
      '<button type="button" class="tr-recogio" data-tr="recogido">Ya me recogió</button>' +
      '<div class="tr-fila"><button type="button" data-tr="inicio">Inicio</button><button type="button" data-tr="musica" aria-pressed="true">Música</button>' +
      '<button type="button" class="tr-cancelar" data-tr="cancelar">Cancelar</button></div></div>';
    d.body.appendChild(el);
    V.el = el;
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-tr]'); if (!b) return;
      var a = b.getAttribute('data-tr');
      if (a === 'inicio') { cerrar(); return; }
      if (a === 'llega') { var m = +b.getAttribute('data-m'); if (!mandar({ que: 'llega_en', minutos: m })) local('llega_en', m); return; }
      if (a === 'recogido') { if (!mandar({ que: 'recogido' })) local('recogido'); return; }
      if (a === 'musica') { var on = !(V.E && V.E.musica !== false); if (!mandar({ que: 'musica', on: on })) local('musica', on); else if (V.E) { V.E.musica = on; pintar(); } return; }
      if (a === 'cancelar') {
        if (!b.classList.contains('seguro')) { b.classList.add('seguro'); b.textContent = '¿Seguro?'; clearTimeout(V.cancelar); V.cancelar = setTimeout(function () { b.classList.remove('seguro'); b.textContent = 'Cancelar'; }, 3000); return; }
        if (!mandar({ que: 'cancelar' })) local('cancelar');
        cerrar();
      }
    });
    d.addEventListener('keydown', function (e) { if (V.on && e.key === 'Escape') cerrar(); });
  }

  /* ── Pintar ── */
  function pintarHalo() {
    if (cocinando()) return;   // la cocción del Joule tiene el halo (Cocción > Transporte > Temporizador)
    var h = halo(V.E);
    try { if (w.SANav && w.SANav.rocaTemporizador) w.SANav.rocaTemporizador(null, h || (w.AlmaTemporizador && w.AlmaTemporizador.halo ? w.AlmaTemporizador.halo() : null)); } catch (x) {}
  }
  function pintar() {
    if (!V.on) return;
    var e = V.E || {}, t = tiempo(e, seg());
    $('.tr-pil').textContent = (MEDIO[e.medio] || 'Transporte') + (e.destino_nombre ? ' · a ' + e.destino_nombre : '');
    $('.tr-t').textContent = t.t || '—'; $('.tr-s').textContent = t.s || '';
    var i = FASES.indexOf(e.fase);
    Array.prototype.forEach.call(V.el.querySelectorAll('.tr-fases li'), function (li, k) { li.classList.toggle('aqui', k === i); li.classList.toggle('ya', k < i); });
    $('.tr-llega').hidden = e.fase !== 'pedido';
    $('.tr-recogio').hidden = e.fase !== 'en_camino';
    $('.tr-fila [data-tr="musica"]').setAttribute('aria-pressed', e.musica === false ? 'false' : 'true');
    if (V.piedra && w.SANav && w.SANav.rocaTemporizador) w.SANav.rocaTemporizador(V.piedra, halo(e));
  }
  function seguir() {
    var cuenta = activo(V.E) && (V.E.fase === 'en_camino' || V.E.fase === 'contigo') && d.visibilityState !== 'hidden';
    if (cuenta && !V.tic) V.tic = setInterval(function () { pintar(); pintarHalo(); }, V.on ? 1000 : 10000);
    else if (!cuenta && V.tic) { clearInterval(V.tic); V.tic = 0; }
  }
  function reloj() { if (V.tic) { clearInterval(V.tic); V.tic = 0; } seguir(); }

  /* El estado que manda la app (TransporteEnCurso.swift) o la demo. */
  function evento(e) {
    if (e && e.tipo === 'transporte') {
      if (e.que === 'opciones') { opciones(e.destino); return; }
      if (e.que === 'estado') e = e.estado; else return;
    }
    var antes = V.E && V.E.empezo === (e && e.empezo) ? V.E.fase : '';
    V.E = activo(e) ? e : null;
    pintarHalo();
    if (!V.E) { if (V.on) cerrar(); return; }
    if (V.E.fase === 'pedido' && antes !== 'pedido' && !V.vistas[V.E.empezo + ':abierta']) { V.vistas[V.E.empezo + ':abierta'] = 1; abrir(); }
    if (V.E.fase === 'llegaste' && !V.on && !V.vistas[V.E.empezo + ':llegaste'] && !V.vistas[V.E.empezo + ':cuadrito']) {
      /* En una llamada con Alma llena no la tapa: se dice en el Cuadrito, con Ver. Decisión 227 (docs/decisiones/227-alma-expandida.md) */
      var tl = tiempo(V.E, seg()), X = w.AlmaExpandida;
      if (X && X.llega && X.llega({ clase: 'dato', grande: tl.t, chico: tl.s }, function () { delete V.vistas[V.E && V.E.empezo + ':cuadrito']; abrir(); evento(V.E); })) V.vistas[V.E.empezo + ':cuadrito'] = 1; else abrir();
    }
    var an = animacion(antes, V.E.fase);
    if (V.on && an && !V.vistas[V.E.empezo + ':' + an]) { V.vistas[V.E.empezo + ':' + an] = 1; animar(an); }
    else if (V.on && V.E.fase === 'llegaste' && !V.vistas[V.E.empezo + ':llegaste']) { V.vistas[V.E.empezo + ':llegaste'] = 1; animar('llegaste'); }
    pintar(); reloj();
  }

  /* «¿Cómo te vas?»: las opciones en el inicio, como Sugerencias de Alma (tocar una se la dice a Alma). */
  function opciones(destino) {
    var t = { id: 'transporte-' + Date.now(), tipo: 'consulta', titulo: '¿Cómo te vas?', sub: destino || '',
      cuadros: [{ id: 'sugerencias', tipo: 'sugerencias', tam: 'ancho', prioridad: 3, k: '¿Cómo te vas?', max: 5, items: [
        { t: 'Uber', d: 'te lo dejo listo', decir: 'Pídeme un Uber', icono: 'uber' },
        { t: 'Carro', d: 'te guío', decir: 'Voy en carro', icono: 'carro' },
        { t: 'Caminando', d: 'te guío', decir: 'Voy caminando', icono: 'pie' },
        { t: 'Bici', d: 'te guío', decir: 'Voy en bici', icono: 'bici' },
        { t: 'Bus', d: 'te guío', decir: 'Voy en bus', icono: 'bus' }] }] };
    try { if (w.AlmaTarjeta) w.AlmaTarjeta.evento({ tipo: 'tarjeta', tarjeta: t, vista: 'abierta' }); } catch (x) {}
    return t;
  }

  /* ── Abrir y cerrar (la roca: una sola) ── */
  function abrir() {
    if (!w.SANav || !w.SANav.roca) { setTimeout(abrir, 200); return; }
    armar();
    if (V.on) return;
    V.on = true; V.el.hidden = false;
    d.documentElement.classList.add('tr-abierta');
    try { w.SANav.hide(true); } catch (x) {}   // nunca dos rocas
    V.roca = $('.tr-salto');
    V.piedra = w.SAPiezas.roca(V.roca, { tam: ipad() ? 'alice' : 'grande' });   // la roca en la escala común (Decisión 136): grande = la de la llamada
    pintar(); reloj();
  }
  function cerrar() {
    if (!V.on) return;
    V.on = false; cancelAnimationFrame(V.raf); V.raf = 0; clearTimeout(V.cierra);
    V.el.hidden = true; V.el.classList.remove('tr-destello');
    if (V.roca) { V.roca.innerHTML = ''; V.roca.style.transform = ''; }
    V.piedra = null;
    d.documentElement.classList.remove('tr-abierta');
    try { w.SANav.hide(false); } catch (x) {}
    pintarHalo(); reloj();   // el viaje sigue en el halo de la roca del inicio
  }

  /* ── Las tres animaciones ── */
  function decir(txt, ms) { var s = $('.tr-dice'); if (!s) return; s.textContent = txt; s.classList.add('on'); setTimeout(function () { s.classList.remove('on'); }, ms); }
  function animar(cual) {
    var rm = reducido(), dest = (V.E && V.E.destino_nombre) || 'tu destino';
    cancelAnimationFrame(V.raf); V.raf = 0;
    if (cual === 'pedido') { decir('¡Pedido! Viene en camino.', 1600); if (!rm) fiesta(14, 1, 900); return; }
    if (cual === 'recogido') {
      decir('¡Ya vas! Te llevo a ' + dest + '.', 2200);
      if (!rm) { V.el.classList.add('tr-destello'); setTimeout(function () { if (V.el) V.el.classList.remove('tr-destello'); }, 900); }
      return;
    }
    decir('¡Llegaste! Bienvenido a ' + dest + '.', 5600);
    if (!rm) fiesta(null, 3, 2900);
    clearTimeout(V.cierra); V.cierra = setTimeout(cerrar, 6000);
  }
  /* saltos con aplastón (como el Pan de oro) y la lluvia de AlmaOro (n hojas; null = las de fin_oro) */
  function fiesta(n, saltos, ms) {
    var cv = $('.tr-hojas'), cx = cv && cv.getContext && cv.getContext('2d');
    var lluvia = cx && w.AlmaOro ? w.AlmaOro.hojas(cv, n ? { hojas: n, escalon_s: .5 } : null) : null;
    var t0 = 0, prev = 0, salto = V.roca;
    function cuadro(ahora) {
      V.raf = 0; if (!V.on) return;
      if (!t0) t0 = prev = ahora;
      var dt = Math.min(100, ahora - prev), t = ahora - t0; prev = ahora;
      var hay = lluvia ? lluvia.caer(cx, dt) : false;
      var per = 620, q = (t - 120) / per, k = q - Math.floor(q), alto = Math.min(w.innerHeight * .06, 46);
      var y = q > 0 && q < saltos ? -alto * 4 * k * (1 - k) : 0, sq = q > 0 && q < saltos && (k < .1 || k > .92) ? .08 : 0;
      if (salto) salto.style.transform = y || sq ? 'translateY(' + y.toFixed(1) + 'px) scale(' + (1 + sq).toFixed(3) + ',' + (1 - sq).toFixed(3) + ')' : '';
      if (t < ms || hay) V.raf = w.requestAnimationFrame(cuadro);
      else { if (salto) salto.style.transform = ''; if (cx) cx.clearRect(0, 0, cv.width, cv.height); }
    }
    V.raf = w.requestAnimationFrame(cuadro);
  }

  /* ── Sin la app: la demo y los botones simulan lo que haría TransporteEnCurso.swift ── */
  function local(que, v) {
    var e = V.E ? Object.assign({}, V.E) : null; if (!e && que !== 'nuevo') return;
    if (que === 'nuevo') e = { activo: true, medio: 'uber', destino_nombre: 'Casa', fase: 'pedido', musica: true, empezo: 'demo-' + Date.now() };
    else if (que === 'llega_en') { e.fase = 'en_camino'; e.total_s = v * 60; e.fin = seg() + e.total_s; }
    else if (que === 'recogido') { e.fase = 'contigo'; e.total_s = 12 * 60; e.fin = seg() + e.total_s; }
    else if (que === 'llegaste') { e.fase = 'llegaste'; e.fin = seg(); }
    else if (que === 'musica') e.musica = !!v;
    else if (que === 'cancelar') e = null;
    evento(e);
  }
  /* #transporte-demo: un viaje de 60 s por las 4 fases (para mirarlo y para los bots, docs/mapa-funciones.json). */
  function correrDemo() {
    V.demo.forEach(clearTimeout); V.demo = [];
    local('nuevo');
    V.demo.push(setTimeout(function () { var e = Object.assign({}, V.E, { fase: 'en_camino', total_s: 20, fin: seg() + 20 }); evento(e); }, 8000));
    V.demo.push(setTimeout(function () { var e = Object.assign({}, V.E, { fase: 'contigo', total_s: 25, fin: seg() + 25 }); evento(e); }, 28000));
    V.demo.push(setTimeout(function () { local('llegaste'); }, 53000));
  }

  d.addEventListener('visibilitychange', function () { reloj(); if (d.visibilityState === 'visible') { pintar(); pintarHalo(); } });
  function arrancar() {
    if (demo) { setTimeout(correrDemo, 900); return; }
    if (app) setTimeout(function () { mandar({ que: 'estado' }); }, 1200);   // retomar un viaje en curso
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', arrancar); else arrancar();

  w.AlmaTransporte = { evento: evento, halo: function () { return halo(V.E); }, abrir: abrir, cerrar: cerrar, abierta: function () { return V.on; },
    estado: function () { return V.E; }, opciones: opciones, demo: correrDemo, reglas: reglas };
})(window);
