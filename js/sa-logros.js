/* Spacio AM · LOGROS: UNA SOLA PIEZA del Núcleo común para mostrar los logros de cualquier módulo (Juan, 17-dic-2026: «the
   achievements… should be the same in both», Cocina y Body Skills; specs/2026-12-17-cocina-disenador, T5; Decisión 086 (docs/decisiones/086-cocina-herramientas-y-disenador.md)).
   Los logros se guardan por persona en el Hub (apps-script/logros.js, acción «logros»); el módulo solo los pasa aquí.
   El aviso («Desbloqueaste: …») tiene tres maneras y Juan elige una mirando el banco de prueba (registro, Alma App › Cocina):
     · 'insignia' (A, la de fábrica): una píldora baja desde arriba con su ícono, 4 s, y se va sola. No tapa lo que haces.
     · 'tarjeta' (B): una tarjeta al centro con el ícono grande y «Seguir». Hay que tocar para seguir.
     · 'sello' (C): sube desde abajo un sello con el nivel y cuánto falta para el siguiente; se va solo a los 5 s.
   API:
     SALogros.configurar({ estilo, icono(k) → svg, nivel() → { n, nombre, faltan } })
     SALogros.avisar(logros, alVisto(ids))  → muestra uno tras otro (nunca dos a la vez) y avisa cuáles ya vio.
     SALogros.lista(logros) → html de la cuadrícula de logros (para la pantalla del módulo).
   Un solo bucle: ninguno (CSS y setTimeout). Con «reducir movimiento», aparece sin moverse. */
(function (w, d) {
  if (w.SALogros) return;
  var O = { estilo: 'insignia', icono: null, nivel: null }, COLA = [], VIENDO = false, vistos = [], alVistoFn = null;
  var ESTRELLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7z"/></svg>';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ico(k) { var s = O.icono ? O.icono(k) : ''; return s || ESTRELLA; }
  function css() {
    if (d.getElementById('sa-logros-css')) return;
    var s = d.createElement('style'); s.id = 'sa-logros-css';
    s.textContent =
      '.slg{position:fixed;z-index:9000;left:50%;font:14px/1.35 Montserrat,-apple-system,system-ui,sans-serif;color:#2E2D2C;-webkit-font-smoothing:antialiased}' +
      '.slg svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}' +
      '.slg i{display:grid;place-items:center;flex:none;border-radius:50%;background:#F7ECE7;color:#B3553E}' +
      '.slg small{display:block;font-size:.62rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#B3553E}' +
      '.slg b{display:block;font:400 1.08rem/1.15 Valky,Georgia,serif}' +
      '.slg span{display:block;color:#77716C;font-size:.8rem}' +
      /* A · insignia */
      '.slg.insignia{top:calc(env(safe-area-inset-top,0px) + 10px);display:flex;align-items:center;gap:10px;max-width:min(92vw,420px);padding:8px 16px 8px 8px;border-radius:999px;background:#fff;box-shadow:0 14px 34px -14px rgba(40,28,22,.55);transform:translate(-50%,-140%);transition:transform .45s cubic-bezier(.22,.61,.36,1)}' +
      '.slg.insignia i{width:40px;height:40px;padding:9px}.slg.insignia.on{transform:translate(-50%,0)}' +
      /* B · tarjeta */
      '.slg.tarjeta{top:50%;width:min(86vw,340px);padding:26px 22px 18px;border-radius:24px;background:#fff;text-align:center;box-shadow:0 30px 80px -20px rgba(20,14,10,.7);transform:translate(-50%,-46%) scale(.94);opacity:0;transition:transform .4s cubic-bezier(.22,.61,.36,1),opacity .3s}' +
      '.slg.tarjeta.on{transform:translate(-50%,-50%);opacity:1}.slg.tarjeta i{width:84px;height:84px;padding:20px;margin:0 auto 12px}.slg.tarjeta b{font-size:1.4rem;margin:4px 0}' +
      '.slg.tarjeta button{margin-top:14px;min-height:44px;width:100%;border:0;border-radius:999px;background:#2E2D2C;color:#fff;font:600 .82rem Montserrat,sans-serif;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}' +
      '.slg-velo{position:fixed;inset:0;z-index:8999;background:rgba(11,10,9,.45);opacity:0;transition:opacity .3s}.slg-velo.on{opacity:1}' +
      /* C · sello */
      '.slg.sello{bottom:calc(env(safe-area-inset-bottom,0px) + 14px);display:flex;align-items:center;gap:14px;width:min(92vw,440px);padding:14px 16px;border-radius:22px;background:#fff;box-shadow:0 20px 50px -18px rgba(40,28,22,.6);transform:translate(-50%,150%);transition:transform .5s cubic-bezier(.22,.61,.36,1)}' +
      '.slg.sello.on{transform:translate(-50%,0)}.slg.sello i{width:58px;height:58px;padding:13px;box-shadow:0 0 0 3px #fff,0 0 0 5px #E3A65C}' +
      '.slg .barra{height:5px;border-radius:9px;background:#F3EFEA;margin-top:7px;overflow:hidden}.slg .barra em{display:block;height:100%;background:#E3A65C;border-radius:9px}' +
      '.slg-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px}' +
      '.slg-lista .lg{display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 10px;border-radius:18px;background:rgba(243,238,231,.08);text-align:center}' +
      '.slg-lista .lg i{display:grid;place-items:center;width:46px;height:46px;padding:11px;border-radius:50%;background:rgba(227,166,92,.16);color:#E3A65C}' +
      '.slg-lista .lg svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}' +
      '.slg-lista .lg b{font:400 .95rem/1.15 Valky,Georgia,serif}.slg-lista .lg span{font-size:.7rem;color:#A39C94}' +
      '@media (prefers-reduced-motion:reduce){.slg,.slg-velo{transition:none!important}}';
    d.head.appendChild(s);
  }
  function siguiente() {
    if (!COLA.length) { VIENDO = false; if (alVistoFn && vistos.length) { var v = vistos; vistos = []; try { alVistoFn(v); } catch (e) {} } return; }
    VIENDO = true;
    var l = COLA.shift(), est = O.estilo, el = d.createElement('div'), velo = null, nv = O.nivel ? O.nivel() : null;
    el.className = 'slg ' + est; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    var txt = '<div><small>' + (est === 'insignia' ? 'Desbloqueaste' : 'Logro nuevo') + '</small><b>' + esc(l.titulo) + '</b><span>' + esc(l.texto) + '</span>';
    if (est === 'sello' && nv) txt += '<span>Nivel ' + nv.n + ' · ' + esc(nv.nombre) + (nv.faltan ? ' · te faltan ' + nv.faltan + ' puntos' : '') + '</span><div class="barra"><em style="width:' + (nv.siguiente ? Math.max(8, Math.min(100, Math.round(100 * (nv.puntos - (nv.desde || 0)) / Math.max(1, nv.siguiente - (nv.desde || 0))))) : 100) + '%"></em></div>';
    txt += '</div>';
    el.innerHTML = '<i>' + ico(l.icono) + '</i>' + txt + (est === 'tarjeta' ? '<button type="button">Seguir</button>' : '');
    if (est === 'tarjeta') { velo = d.createElement('div'); velo.className = 'slg-velo'; d.body.appendChild(velo); }
    d.body.appendChild(el);
    vistos.push(l.id);
    var fuera = function () {
      el.classList.remove('on'); if (velo) velo.classList.remove('on');
      setTimeout(function () { el.remove(); if (velo) velo.remove(); siguiente(); }, 420);
    };
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('on'); if (velo) velo.classList.add('on'); }); });
    if (est === 'tarjeta') { var b = el.querySelector('button'); b.onclick = fuera; velo.onclick = fuera; try { b.focus({ preventScroll: true }); } catch (e) {} }
    else { el.onclick = fuera; setTimeout(fuera, est === 'sello' ? 5000 : 4000); }
  }
  w.SALogros = {
    configurar: function (o) { o = o || {}; if (/^(insignia|tarjeta|sello)$/.test(o.estilo || '')) O.estilo = o.estilo; if (o.icono) O.icono = o.icono; if (o.nivel) O.nivel = o.nivel; },
    avisar: function (logros, alVisto) {
      css();
      (Array.isArray(logros) ? logros : []).forEach(function (l) { if (l && l.id && l.titulo) COLA.push(l); });
      if (alVisto) alVistoFn = alVisto;
      if (!VIENDO) siguiente();
    },
    lista: function (logros) {
      css();
      if (!logros || !logros.length) return '';
      return '<div class="slg-lista">' + logros.map(function (l) { return '<div class="lg"><i>' + ico(l.icono) + '</i><b>' + esc(l.titulo) + '</b><span>' + esc(l.texto) + '</span></div>'; }).join('') + '</div>';
    }
  };
})(window, document);
