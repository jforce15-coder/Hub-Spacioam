/* Alma guía (Juan, 14-dic-2026: eligió la C en el banco «Inicio › Alma guía (predicción y música)», registro
   pjmxnhbqmh420, #1898): arriba de la roca de Alma en el inicio, una frase de Alma según el Contexto del momento
   (en casa · caminando · bici · ruta · parado · creando · sin) y DOS botones: la música (Spotify del Hub) y el Moment.
   · Música, una sola acción: si suena → «Pausar»; si algo quedó en pausa → «Seguir con «…»»; si nada → «Sugerida: …»
     (la del día, MUSICA_SUGERIDAS_ de apps-script/kindlemusica.js). Cada botón de música lleva su fuente («Spotify»).
   · Moment: abre la Cámara en Moments saliendo del botón (el Morph de alma-app, MorphCamaraReglas).
   · En bici y en ruta no hay Moment (no se graba manejando): el segundo botón es «Siguiente» o la Sugerida. Al parar y
     al estar creando, el Moment va primero.
   · El Contexto del momento lo calcula el iPhone (alma-app ContextoMomento.swift, CoreMotion) y no sale de él: llega con
     AlmaGuia.contexto({ contexto, disponible }). Sin la app, el Papel del aparato («casa» = el iPad y la computadora).
   · Solo el principal ve la música (musica_estado lo exige); los demás ven la frase y el Moment.
   · Sin la app: alma/inicio.html#guia-demo recorre los 7 contextos cada 4 s con música de ejemplo.
   Decisión 121 (docs/decisiones/121-alma-guia.md). Lo revisa .github/alma-guia.js.
   AlmaGuia = { enInicio, contexto, llamada, pedir, pintar, demo, reglas } */
(function (w) {
  'use strict';
  /* Apagada en el inicio (Juan, 30-dic-2026: «El widget que está arriba de alma en la pantalla de inicio lo vamos a quitar»):
     no se pinta nada arriba de la roca ni se le pregunta a Spotify. Lo demás sigue (el contexto del momento para el Modo
     calle, las reglas y la muestra #guia-demo). Decisión 256 (docs/decisiones/256-sin-widget-arriba-de-alma.md) */
  var EN_INICIO = false;
  var CONTEXTOS = ['casa', 'caminando', 'bici', 'ruta', 'parado', 'creando', 'sin'];
  var FRASES = {
    casa: 'Estás en casa. ¿Te pongo algo?', caminando: 'Vas caminando. Te dejo la música a mano.', bici: 'Vas en bici. Solo lo justo.',
    ruta: 'Vas en ruta. La música, a un toque.', parado: 'Paraste. ¿Guardas este momento?', creando: 'Estás creando. ¿Lo grabas en un Moment?',
    sin: '¿Qué hacemos ahora?'
  };

  /* ── Reglas puras (se prueban sin navegador) ── */
  function corto(t, n) { t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); n = n || 28; return t.length > n ? t.slice(0, n - 1).trim() + '…' : t; }
  function contexto(c, aparato) {
    // Sin sensor (iPad) o sin permiso, la app manda disponible false: manda el Papel del aparato.
    if (c && c.disponible !== false && c.contexto !== 'sin' && CONTEXTOS.indexOf(c.contexto) >= 0) return c.contexto;
    return aparato === 'casa' ? 'casa' : 'sin';
  }
  function suena(m) { return !!(m && m.ok !== false && m.conectado && m.sonando && m.sonando.suena); }
  function frase(ctx, m) {
    if (suena(m) && (ctx === 'casa' || ctx === 'caminando' || ctx === 'sin') && m.sonando.titulo) return 'Suena «' + corto(m.sonando.titulo) + '».';
    return FRASES[ctx] || FRASES.sin;
  }
  function sugerida(m) { return m && m.sugerida && m.sugerida.titulo ? { id: 'sugerida', t: 'Sugerida: ' + corto(m.sugerida.titulo), fuente: 'Spotify', n: m.sugerida.n } : null; }
  function musica(m) {
    if (!m || m.ok === false || !m.conectado) return null;
    var s = m.sonando || {};
    if (s.suena) return { id: 'pausar', t: 'Pausar', fuente: 'Spotify' };
    if (s.hay) return { id: 'seguir', t: 'Seguir con «' + corto(s.titulo || 'lo último') + '»', fuente: 'Spotify' };
    return sugerida(m);
  }
  function botones(ctx, m, puedeMoment) {
    var mu = musica(m), mo = puedeMoment ? { id: 'moment', t: 'Moment', fuente: '' } : null, L;
    if (ctx === 'bici' || ctx === 'ruta') {
      var dos = suena(m) ? { id: 'siguiente', t: 'Siguiente', fuente: 'Spotify' } : (mu && mu.id === 'seguir' ? sugerida(m) : null);
      L = [mu, dos];
    } else if (ctx === 'parado' || ctx === 'creando') L = [mo, mu];
    else L = [mu, mo];
    return L.filter(Boolean).slice(0, 2);
  }
  /* Dónde va: arriba de la roca, sin pasar por debajo de la barra de arriba (techo). null = no cabe: no sale. */
  function lugar(roca, alto, techo) {
    if (!roca || !(roca.d > 0)) return null;
    var top = roca.y - roca.d / 2 - 18 - alto;
    return top < techo ? null : Math.round(top);
  }
  var reglas = { CONTEXTOS: CONTEXTOS, FRASES: FRASES, contexto: contexto, frase: frase, botones: botones, musica: musica, lugar: lugar };
  if (typeof document === 'undefined') { w.AlmaGuia = { reglas: reglas }; return; }

  /* ── La pantalla ── */
  var V = { c: null, m: null, llamada: false, pide: false, pidio: false, noMusica: false, techo: null, top: null, msg: '', tMsg: 0, sale: false, ocupado: false, demo: false };
  var APP = !!(w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma);
  function el() { return document.getElementById('alma-guia'); }
  function g0() { return el() || {}; }
  function nativa(m) { try { w.webkit.messageHandlers.alma.postMessage(m); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hub(action, body) {
    var dst = w.ALMA && ALMA.destino ? ALMA.destino() : null, ses = w.SAAuth && SAAuth.session ? SAAuth.session() : null;
    if (!dst || !dst.url || !ses) return Promise.resolve(null);
    var ab = w.AbortController ? new AbortController() : null, t = ab && setTimeout(function () { ab.abort(); }, 10000);   // nunca botones apagados para siempre
    return fetch(dst.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, cache: 'no-store', signal: ab ? ab.signal : undefined,
      body: JSON.stringify(Object.assign({ hub: 1, action: action, token: dst.token, session: ses }, body || {})) }).then(function (r) { clearTimeout(t); return r.json(); }, function (e) { clearTimeout(t); throw e; });
  }
  function traer(fresco) {
    if (!EN_INICIO || V.demo || V.pide || V.noMusica) return;
    V.pide = true;
    hub('musica_estado', fresco ? { fresco: true } : {}).then(function (r) {
      V.pide = false; V.m = r && r.ok ? r : null;
      if (r && r.ok === false) V.noMusica = true;   // no es el principal: no vuelve a preguntar en esta vuelta
      pintar();
    },
      function () { V.pide = false; });
  }
  function puedeMoment() { return V.demo || (APP && document.documentElement.hasAttribute('data-camara')); }
  function oculta() {
    var h = document.documentElement, b = document.body, hola = document.querySelector('.hola.on');
    if (V.llamada || !V.sale || hola) return true;
    if (w.AlmaTransporte && AlmaTransporte.abierta && AlmaTransporte.abierta()) return true;
    if (h.matches('.tbo-on, .tv-on, .tvb-on, .bv-tema-on, .san-ocupada, [data-roca-lugar]:not([data-roca-lugar="cc"])')) return true;
    if (document.querySelector('.gv.on')) return true;
    return !!(b && b.matches('.orbita-on, .entrando, .vv-arriba'));
  }
  function techo() {
    if (V.techo != null) return V.techo;   // se mide al entrar y al cambiar de tamaño, no en cada latido
    var t = 0;
    ['tb-hora', 'ini-arriba'].forEach(function (id) { var e = document.getElementById(id), r = e && e.getBoundingClientRect(); if (r && r.height) t = Math.max(t, r.bottom); });
    return (V.techo = t + 8);
  }
  function pintar() {
    var g = el(); if (!g) return;
    if (!EN_INICIO && !V.demo) { g.hidden = true; return; }   // apagada: ver EN_INICIO
    var ctx = contexto(V.c, document.documentElement.getAttribute('data-aparato'));
    var L = botones(ctx, V.m, puedeMoment());
    var f = V.msg || frase(ctx, V.m);
    /* La Pantalla de Alma (js/alma-pantalla.js; Decisión 167 (docs/decisiones/167-pantalla-de-alma.md)): la frase con su Moment es el widget «guia» (píldora) y la
       música el widget «musica» (combinado: el círculo y la píldora que lo abraza). Aquí solo el lugar y el escondite. */
    var P = w.AlmaPantalla, vacio, top = null;
    if (P && P.pintar) {
      var mu = P.reglas.musica(V.m, reglas), msgMu = V.msg && V.msgEn === 'musica';
      if (mu && msgMu) mu.pildora = { id: mu.pildora.id, t: V.msg, sub: '', fuente: '', n: mu.pildora.n };
      /* la frase sale con algo que tocar (el Moment), con un mensaje, o junto a otro widget; sola y sin nada que tocar no
         sale (como antes: equipo, asociado o la web sin Spotify) */
      var mo = L.filter(function (b) { return b.id === 'moment'; }), conFrase = mo.length || (V.msg && !msgMu) || mu || P.ocupada('piensa');
      P.poner('guia', conFrase ? { texto: msgMu ? frase(ctx, V.m) : f, botones: mo, ocupado: V.ocupado, toca: function (b) { if (b) tocar(b); } } : null);
      P.poner('musica', mu ? { musica: mu, ocupado: V.ocupado, toca: function (b) { if (b) tocar(b); } } : null);
      if (w.AlmaWidgets && !V.demo) AlmaWidgets.poner(P);   // «lo que te toca» y el avance de un pedido (js/alma-widgets.js)
      g.setAttribute('data-contexto', ctx);
      var r = P.pintar(g);
      if (r.cambio) g._alto = 0;
      vacio = !r.hay;
    } else {
    // La frase vive en un <p> fijo con aria-live (el lector la anuncia al cambiar); solo la fila de botones se rearma.
    var fr = g.querySelector('.ag-frase'), fila = g.querySelector('.ag-fila');
    if (!fr) { g.innerHTML = '<p class="ag-frase" role="status" aria-live="polite"></p><div class="ag-fila"></div>'; fr = g.firstChild; fila = g.lastChild; }
    if (fr.textContent !== f) fr.textContent = f;
    var html = L.map(function (b, i) {
      return '<button type="button" class="ag-b' + (i ? ' ag-vidrio' : ' ag-lleno') + '" data-id="' + esc(b.id) + '"' + (b.n != null ? ' data-n="' + (Number(b.n) | 0) + '"' : '') + (V.ocupado ? ' disabled' : '') + '><b>' + esc(b.t) + '</b>' + (b.fuente ? '<small>' + esc(b.fuente) + '</small>' : '') + '</button>';
    }).join('');
    if (fila._h !== html) {
      fila._h = html; fila.innerHTML = html; g._alto = 0;
      Array.prototype.forEach.call(fila.querySelectorAll('.ag-b'), function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); tocar(b); }); });
    }
    g.setAttribute('data-contexto', ctx);
    vacio = !L.length;
    }
    if (!vacio && !oculta()) {
      g.hidden = false;
      var roca = w.SANav && SANav.tapada ? (SANav.tapada() || {}).roca : null;
      if (!g._alto) g._alto = g.offsetHeight || 120;
      top = lugar(roca, g._alto, techo());
    }
    if (top == null) { g.classList.remove('ag-on'); V.top = null; if (vacio) g.hidden = true; return; }
    if (top !== V.top) {
      V.top = top; g.style.top = top + 'px';
      // Sobre el cielo que cambia, la tinta la decide SATinta (js/sa-nav.js, Tema insignia): solo al moverse, no en cada latido
      try { if (w.SATinta) SATinta.aplicar(g); } catch (e) {}
    }
    g.classList.add('ag-on');
  }
  function decir(t) { V.msg = t; V.msgEn = w.AlmaPantalla ? AlmaPantalla.actual() : ''; clearTimeout(V.tMsg); pintar(); V.tMsg = setTimeout(function () { V.msg = ''; pintar(); }, 3000); }
  function tocar(b) {
    var id = b.getAttribute('data-id');
    if (id === 'moment') {
      var r = b.getBoundingClientRect(), n = function (x) { return Math.round(x * 10) / 10; };
      if (V.demo && !APP) { decir('Aquí se abre la Cámara en Moments.'); return; }
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
      nativa({ accion: 'camara', tipo: 'moments', desde: { x: n(r.left + r.width / 2), y: n(r.top + r.height / 2), w: n(r.width), h: n(r.height), r: n(r.height / 2) } });
      return;
    }
    var ctl = { pausar: 'pause', seguir: 'play', siguiente: 'next', sugerida: 'sugerida' }[id];
    if (!ctl) return;
    if (V.demo) { decir('Listo (es la muestra).'); return; }
    var body = { control: ctl }; if (ctl === 'sugerida') body.sugerida = +b.getAttribute('data-n');
    V.ocupado = true; pintar();
    hub('musica_control', body).then(function (r) {
      V.ocupado = false;
      decir(r && r.ok ? (r.hecho || 'Listo.') : ((r && r.error) || 'Spotify no contestó esta vez.'));
      setTimeout(function () { traer(true); }, 1500);
    }, function () { V.ocupado = false; decir('Spotify no contestó esta vez.'); });
  }

  /* ── Lo que llama la página y la app ── */
  function setContexto(e) { if (e && typeof e === 'object') { V.c = e; pintar(); if (w.AlmaExpandida) AlmaExpandida.contexto(e); } }   // a pie o en bici con el Modo calle: js/alma-expandida.js (Decisión 227 (docs/decisiones/227-alma-expandida.md))
  function llamada(on) { if (on === null || on === undefined) return; V.llamada = !!on; pintar(); }
  /* Solo si la app avisó «contexto» en su estado (html[data-contexto]); una vez por vuelta a la vista (la app avisa sola
     cada cambio después). */
  function pedir() {
    if (!APP || V.pidio || !document.documentElement.hasAttribute('data-contexto')) return;
    V.pidio = true; nativa({ accion: 'contexto' });
  }

  /* La muestra sin la app (captura y bots): los 7 contextos cada 4 s con música de ejemplo. */
  function demo() {
    if (V.demo) return; V.demo = true; V.sale = true; var i = 0;
    var M = [{ ok: true, conectado: true, sonando: { hay: false }, sugerida: { n: 0, titulo: 'Cissy Strut', artista: 'The Meters' } },
      { ok: true, conectado: true, sonando: { hay: true, suena: false, titulo: 'Chameleon' }, sugerida: { n: 3, titulo: 'Chameleon', artista: 'Herbie Hancock' } },
      { ok: true, conectado: true, sonando: { hay: true, suena: true, titulo: 'Green Onions' }, sugerida: { n: 2, titulo: 'Green Onions', artista: "Booker T. & the M.G.'s" } }];
    function paso() { V.c = { contexto: CONTEXTOS[i % CONTEXTOS.length], disponible: true }; V.m = M[i % M.length]; i++; pintar(); }
    paso(); setInterval(paso, 4000);
  }

  function arrancar() {
    if (!el()) return;
    if (location.hash === '#guia-demo') demo();
    var entra = function () { V.sale = true; V.techo = null; pintar(); traer(false); pedir(); };
    if (w.AlmaApertura && AlmaApertura.luego) AlmaApertura.luego(entra, 2500); else setTimeout(entra, 2500);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { traer(false); pedir(); } else V.pidio = false; });
    var cada = function () { if (document.visibilityState === 'visible') traer(false); };
    if (w.AlmaLatido) AlmaLatido(cada, 60000); else setInterval(cada, 60000);
    if (w.AlmaLatido) AlmaLatido(pintar, 800);   // lo que esconde la hora (Tablero, órbita, llamada…) también la esconde a ella
    w.addEventListener('resize', function () { V.techo = null; g0()._alto = 0; V.top = null; pintar(); });
  }
  w.AlmaGuia = { enInicio: EN_INICIO, contexto: setContexto, llamada: llamada, pedir: pedir, pintar: pintar, demo: demo, reglas: reglas };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})(window);
