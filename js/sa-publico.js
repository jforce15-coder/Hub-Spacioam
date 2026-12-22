/* El Sistema del público (Decisión 153 (docs/decisiones/153-sistema-del-publico.md)): lo que se mueve de ds/publico.css.
   Las páginas que ve el Público de Alma (alma/cocina.html y alma/musica-estudio.html; lista en .github/sistema-publico.js)
   arman con esto su cabecera, su progreso, el Aro cronómetro y el Modo calma. Nadie hace el suyo.
     · SAPublico.segmentos(n, total) → HTML de la línea de progreso (hechos · el de ahora · pendientes).
     · SAPublico.cabeza({ volver, etiqueta, n, total, extra, calma }) → HTML de la cabecera: volver redondo de vidrio, la
       etiqueta corta («Paso 3 de 6», o la que digas), extra (lo de la página, antes del botón), el botón de Modo calma y,
       si hay total, los segmentos. volver = { attrs, label }.
     · SAPublico.aroHTML(segundos, attrs) → HTML del Aro cronómetro en reposo (▶, el tiempo y «Iniciar») y, como hermana del
       botón, su región viva (role=timer): dentro de un botón VoiceOver no la anuncia.
     · SAPublico.aro(el, { segundos, alIniciar, alPausar, alTerminar, sinToque }) → el control del aro (tocar · parar ·
       estado). Un solo setInterval de 1 s mientras corre; el aro se vacía con stroke-dashoffset. Al terminar llama
       alTerminar(): ahí cada página pone lo suyo (aviso, vibración, voz). Con sinToque, el toque lo maneja la página.
     · SAPublico.calma.activo() · poner(bool) · alternar(): Modo calma. Pone html[data-calma="1"]; el CSS esconde
       [data-calma-oculta] y quita [data-calma-quita]. Todo botón [data-calma-toggle] lo alterna (escucha aquí, una vez).
       Se recuerda en el aparato (localStorage "sa-calma"); si no se puede guardar, solo no se recuerda.
   Movimiento: el toque se siente con SAMov.pop (ds/movimiento.js) si está; con «reducir movimiento», nada se anima. */
(function (w, d) {
  'use strict';
  var CLAVE = 'sa-calma', R = 46, LARGO = 2 * Math.PI * R;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function quieto() { try { return w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function pop(el) { try { if (w.SAMov && el && !quieto()) w.SAMov.pop(el); } catch (e) {} }
  function reloj(s) {
    s = Math.max(0, Math.ceil(s)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return (h ? h + ':' + ('0' + m).slice(-2) : m) + ':' + ('0' + x).slice(-2);
  }
  function hablado(s) {
    s = Math.max(0, Math.ceil(s)); var m = Math.floor(s / 60), x = s % 60;
    return (m ? m + (m === 1 ? ' minuto' : ' minutos') : '') + (m && x ? ' y ' : '') + (x || !m ? x + (x === 1 ? ' segundo' : ' segundos') : '');
  }

  function segmentos(n, total) {
    var h = '';
    for (var i = 0; i < total; i++) h += '<i class="' + (i < n ? 'ya' : i === n ? 'on' : '') + '"></i>';
    return '<div class="sp-segs" aria-hidden="true">' + h + '</div>';
  }
  /* el ícono de Modo calma: un ojo cerrado (no una luna: se confundía con «modo noche»). Un botón [data-calma-toggle] vacío lo recibe al cargar. */
  var OJO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10c2.4 3 5.4 4.5 9 4.5s6.6-1.5 9-4.5M7 13.2 5.5 16M12 14.5V17.5M17 13.2l1.5 2.8"/></svg>';
  function botonCalma() {
    var on = calma.activo();
    return '<button type="button" class="sp-redondo" data-calma-toggle aria-pressed="' + on + '" aria-label="Modo calma">' + OJO + '</button>';
  }
  function cabeza(o) {
    o = o || {}; var v = o.volver || {};
    var volver = '<button type="button" class="sp-redondo" ' + (v.attrs || '') + ' aria-label="' + esc(v.label || 'Volver') + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>';
    var et = o.etiqueta != null ? esc(o.etiqueta) : o.total ? 'Paso <b>' + (o.n + 1) + '</b> de ' + o.total : '';
    return '<header class="sp-cabeza">' + volver + '<span class="sp-et">' + et + '</span>' + (o.extra || '') + (o.calma === false ? '' : botonCalma()) +
      (o.total ? segmentos(o.n, o.total) : '') + '</header>';
  }

  var PLAY = '<svg class="sp-ico sp-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  var PAUSA = '<svg class="sp-ico sp-pausa" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>';
  function aroHTML(seg, attrs) {
    return '<button type="button" class="sp-aro" data-estado="listo-para" data-seg="' + (seg | 0) + '" aria-label="Iniciar ' + esc(hablado(seg)) + '" ' + (attrs || '') + '>' +
      '<svg class="sp-anillo" viewBox="0 0 100 100" aria-hidden="true"><circle class="sp-pista" cx="50" cy="50" r="' + R + '"/>' +
      '<circle class="sp-avance" cx="50" cy="50" r="' + R + '" stroke-dasharray="' + LARGO.toFixed(2) + '" stroke-dashoffset="0"/></svg>' +
      '<span class="sp-centro">' + PLAY + PAUSA + '<span class="sp-t">' + reloj(seg) + '</span><span class="sp-qu">Iniciar</span></span></button><span class="sp-oculto" role="timer" aria-live="polite"></span>';
  }
  function aro(el, o) {
    if (!el) return null;
    if (el._spAro) return el._spAro;
    o = o || {};
    if (!el.querySelector('.sp-avance')) { var t = d.createElement('div'); t.innerHTML = aroHTML(o.segundos || 0); var n = t.firstChild; el.className += ' sp-aro'; el.innerHTML = n.innerHTML; }
    var total = Math.max(1, o.segundos || +el.getAttribute('data-seg') || 1), queda = total, fin = 0, iv = 0, ultimoMin = -1;
    var av = el.querySelector('.sp-avance'), tt = el.querySelector('.sp-t'), qu = el.querySelector('.sp-qu'), vivo = el.nextElementSibling && el.nextElementSibling.classList.contains('sp-oculto') ? el.nextElementSibling : null;
    function dice(t) { el.setAttribute('aria-label', t); if (vivo) vivo.textContent = t; }
    function pinta() {
      av.style.strokeDashoffset = (LARGO * (1 - queda / total)).toFixed(2);
      tt.textContent = reloj(queda);
      var m = Math.ceil(queda / 60);
      if (m !== ultimoMin && queda > 0) { ultimoMin = m; dice((iv ? 'Pausar · quedan ' : 'Seguir · quedan ') + hablado(queda)); }
    }
    function tic() {
      queda = Math.max(0, (fin - Date.now()) / 1000); pinta();
      if (queda <= 0) {
        clearInterval(iv); iv = 0; el.setAttribute('data-estado', 'listo'); qu.textContent = 'Listo · otra vez'; tt.textContent = '0:00';
        av.style.strokeDashoffset = '0'; dice('Listo, se terminó el tiempo · tocar para empezar otra vez');
        if (o.alTerminar) try { o.alTerminar(); } catch (e) {}
      }
    }
    var c = {
      tocar: function () {
        pop(el);
        var e = el.getAttribute('data-estado');
        if (e === 'listo') { queda = total; ultimoMin = -1; }
        if (iv) { clearInterval(iv); iv = 0; queda = Math.max(0, (fin - Date.now()) / 1000); el.setAttribute('data-estado', 'pausa'); qu.textContent = 'Seguir'; ultimoMin = -1; pinta(); if (o.alPausar) try { o.alPausar(); } catch (x) {} return c; }
        fin = Date.now() + queda * 1000; el.setAttribute('data-estado', 'corre'); qu.textContent = 'Pausar'; ultimoMin = -1;
        iv = setInterval(tic, 1000); tic();
        if (o.alIniciar) try { o.alIniciar(); } catch (x) {}
        return c;
      },
      parar: function () { if (iv) { clearInterval(iv); iv = 0; } },
      estado: function () { return { estado: el.getAttribute('data-estado'), queda: queda, total: total }; }
    };
    if (!o.sinToque) el.addEventListener('click', function () { c.tocar(); });
    el._spAro = c;
    return c;
  }

  var calma = {
    activo: function () { return d.documentElement.getAttribute('data-calma') === '1'; },
    poner: function (on) {
      if (on) d.documentElement.setAttribute('data-calma', '1'); else d.documentElement.removeAttribute('data-calma');
      try { if (on) w.localStorage.setItem(CLAVE, '1'); else w.localStorage.removeItem(CLAVE); } catch (e) {}
      var bs = d.querySelectorAll('[data-calma-toggle]');
      for (var i = 0; i < bs.length; i++) bs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    },
    alternar: function () { calma.poner(!calma.activo()); return calma.activo(); }
  };
  try { if (w.localStorage.getItem(CLAVE) === '1') d.documentElement.setAttribute('data-calma', '1'); } catch (e) {}
  d.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest && ev.target.closest('[data-calma-toggle]');
    if (!b) return;
    ev.preventDefault(); pop(b); calma.alternar();
  });
  function alListo() {
    var bs = d.querySelectorAll('[data-calma-toggle]');
    for (var i = 0; i < bs.length; i++) if (!bs[i].firstElementChild) bs[i].innerHTML = OJO;
    calma.poner(calma.activo());
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', alListo); else alListo();

  w.SAPublico = { segmentos: segmentos, cabeza: cabeza, aroHTML: aroHTML, aro: aro, calma: calma, reloj: reloj };
})(window, document);
