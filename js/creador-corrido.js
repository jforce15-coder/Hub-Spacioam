/* Ver corrido: la historia del Modo creador en movimiento, antes de gastar (T3 de specs/2026-12-31-creador-hojas-animacion, H5).
   Pasa los paneles en orden con sus segundos, su movimiento de cámara y su paso al siguiente, con el mismo dibujo del lápiz.
   No llama a nadie ni gasta nada: todo se mueve en el aparato (transform y opacity, un solo bucle, y ninguno en pausa).
   Con «reducir movimiento» no hay cámara ni fundidos: los paneles cambian de uno en uno.
   Dos partes: la cuenta (momento, camara: se prueban sin pantalla) y el visor (abrir). Lo revisa .github/creador-corrido.js. */
(function (raiz) {
  'use strict';
  /* Cuánto dura el paso, en segundos. Los que se mezclan ocurren al final del panel; «a negro» parte su tiempo entre los dos. */
  var PASO = { corte: 0, raccord: 0, barrido: 0.4, encadenado: 0.8, fundido: 0.8, fundido_negro: 1 };
  function suave(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
  function seg(p) { var s = Number(p && p.seg); return s > 0 ? s : 5; }
  function total(ps) { return (ps || []).reduce(function (t, p) { return t + seg(p); }, 0); }
  function inicio(ps, i) { var t = 0; for (var k = 0; k < i; k++) t += seg(ps[k]); return t; }
  function paso(p) { var t = p && p.transicion && p.transicion.tipo; return PASO[t] == null ? 'corte' : t; }

  /* Qué se ve en el segundo t: el panel i, cuánto lleva (u, de 0 a 1), si ya entra el siguiente (v, de 0 a 1) y cuánto negro hay. */
  function momento(ps, t) {
    var T = total(ps), i = 0, a = 0; if (!ps || !ps.length) return null;
    t = Math.max(0, Math.min(T, Number(t) || 0));
    while (i < ps.length - 1 && t >= a + seg(ps[i]) - 1e-9) { a += seg(ps[i]); i++; }
    var d = seg(ps[i]), x = t - a, m = { i: i, u: x / d, sig: i + 1 < ps.length ? paso(ps[i]) : '', v: 0, negro: 0, fin: t >= T };
    var D = Math.min(PASO[m.sig] || 0, d / 2);
    if (m.sig === 'fundido_negro') m.negro = Math.max(0, 1 - (d - x) / (D / 2));
    else if (D) m.v = Math.max(0, 1 - (d - x) / D);
    if (i > 0 && paso(ps[i - 1]) === 'fundido_negro') m.negro = Math.max(m.negro, 1 - x / (Math.min(PASO.fundido_negro, seg(ps[i - 1]) / 2) / 2));
    return m;
  }
  /* Dónde está la cámara: escala y corrimiento en % del cuadro. Siempre cubre el cuadro: nunca se ve un borde. */
  function camara(p, u) {
    var c = (p && p.camara) || {}, k = suave(u), s = 1, x = 0, y = 0, izq = c.dir === 'izq', aba = c.dir === 'abajo' || c.dir === 'aba';
    if (c.mov === 'zoom_in') s = 1 + 0.22 * k;
    else if (c.mov === 'zoom_out') s = 1.22 - 0.22 * k;
    else if (c.mov === 'paneo' || c.mov === 'travelling') { s = c.mov === 'paneo' ? 1.14 : 1.22; x = (izq ? -1 : 1) * (1 - 2 * k) * (s - 1) * 50; }
    else if (c.mov === 'tilt' || c.mov === 'grua') { s = c.mov === 'tilt' ? 1.14 : 1.22 - 0.08 * k; y = (aba ? 1 : -1) * (1 - 2 * k) * (s - 1) * 50; }
    return { s: s, x: x, y: y };
  }
  function mmss(t) { t = Math.floor(t + 1e-6); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }

  /* El visor. o: { caja (el diálogo), paneles, dibuja(p) → nodo, pie(p) → { rotulo, texto }, quieto, alCerrar } */
  function abrir(o) {
    var ps = o.paneles, T = total(ps), t = 0, va = true, raf = 0, antes = 0, visto = -1, sigVisto = -1, doc = o.caja.ownerDocument, volver = doc.activeElement;
    function q(k) { return o.caja.querySelector('[data-c="' + k + '"]'); }
    var A = q('a'), B = q('b'), negro = q('negro'), raya = q('raya'), bVa = q('va'), nodos = {};
    raya.textContent = ''; ps.forEach(function (p) { var s = doc.createElement('i'); s.style.flex = seg(p) + ' 0 0'; s.appendChild(doc.createElement('b')); raya.appendChild(s); });
    function nodo(i) { return nodos[i] || (nodos[i] = o.dibuja(ps[i])); }   // cada panel se dibuja una vez
    function pon(capa, i) { capa.textContent = ''; capa.appendChild(nodo(i)); }
    function mueve(capa, p, u, extra) { var c = o.quieto ? { s: 1, x: 0, y: 0 } : camara(p, u); capa.style.transform = 'translate(' + (c.x + (extra || 0)).toFixed(3) + '%,' + c.y.toFixed(3) + '%) scale(' + c.s.toFixed(4) + ')'; }
    function pinta() {
      var m = momento(ps, t), v = o.quieto ? 0 : m.v, i = m.i;
      if (i !== visto) {
        visto = i; sigVisto = -1; B.textContent = ''; pon(A, i);
        var d = o.pie(ps[i]); q('rotulo').textContent = d.rotulo; q('texto').textContent = d.texto;
        q('ant').disabled = !i; q('sig').disabled = i >= ps.length - 1;
      }
      mueve(A, ps[i], m.u);
      if (v > 0) {
        if (sigVisto !== i + 1) { pon(B, i + 1); sigVisto = i + 1; }
        mueve(B, ps[i + 1], 0, m.sig === 'barrido' ? 100 * (1 - suave(v)) : 0); B.style.opacity = m.sig === 'barrido' ? 1 : v.toFixed(3);
      } else if (sigVisto >= 0) { B.textContent = ''; sigVisto = -1; }
      negro.style.opacity = o.quieto ? 0 : m.negro.toFixed(3);
      Array.prototype.forEach.call(raya.children, function (s, k) { s.firstChild.style.transform = 'scaleX(' + (k < i ? 1 : k > i ? 0 : m.u).toFixed(3) + ')'; });
      q('tiempo').textContent = mmss(t) + ' / ' + mmss(T);
    }
    function boton() { var f = t >= T; bVa.textContent = va ? 'Pausa' : f ? 'Otra vez' : 'Seguir'; }
    function cuadro(ahora) {
      raf = 0; if (!va) return;
      t = Math.min(T, t + Math.min(0.1, Math.max(0, (ahora - antes) / 1000))); antes = ahora;   // si se trabó o volvió del fondo, no salta
      pinta(); if (t >= T) { va = false; boton(); return; }
      raf = requestAnimationFrame(cuadro);
    }
    function anda(si) { va = si; if (si && t >= T) t = 0; boton(); pinta(); if (raf) cancelAnimationFrame(raf); raf = 0; if (si) { antes = performance.now(); raf = requestAnimationFrame(cuadro); } }
    function salta(k) { t = inicio(ps, Math.max(0, Math.min(ps.length - 1, momento(ps, t).i + k))); anda(va); }
    function tecla(e) {
      if (e.key === 'Escape') cerrar(); else if (e.key === 'ArrowRight') salta(1); else if (e.key === 'ArrowLeft') salta(-1);
      else if (e.key === 'Tab') { var l = Array.prototype.filter.call(o.caja.querySelectorAll('button'), function (b) { return !b.disabled; }), a = l.indexOf(doc.activeElement); l[(a + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }
      else return;
      e.preventDefault(); e.stopPropagation();
    }
    function alFondo() { if (doc.hidden && va) anda(false); }
    function cerrar() { va = false; if (raf) cancelAnimationFrame(raf); raf = 0; doc.removeEventListener('keydown', tecla, true); doc.removeEventListener('visibilitychange', alFondo); A.textContent = B.textContent = ''; nodos = {}; o.caja.hidden = true; if (o.alCerrar) o.alCerrar(ps[visto]); if (volver && volver.focus) volver.focus({ preventScroll: true }); }
    bVa.onclick = q('escena').onclick = function () { anda(!va); };
    q('ant').onclick = function () { salta(-1); }; q('sig').onclick = function () { salta(1); }; q('x').onclick = cerrar;
    doc.addEventListener('keydown', tecla, true); doc.addEventListener('visibilitychange', alFondo);
    o.caja.hidden = false; bVa.focus({ preventScroll: true }); anda(true);
    return { cerrar: cerrar };
  }

  var API = { PASO: PASO, total: total, inicio: inicio, momento: momento, camara: camara, abrir: abrir, version: '2026-12-31' };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.CreadorCorrido = API;
})(typeof window !== 'undefined' ? window : this);
