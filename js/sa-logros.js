/* Spacio AM · LOGROS: UNA SOLA PIEZA del Núcleo común para mostrar los logros de cualquier módulo (Juan, 17-dic-2026: «the
   achievements… should be the same in both», Cocina y Body Skills; specs/2026-12-17-cocina-disenador, T5; Decisión 086 (docs/decisiones/086-cocina-herramientas-y-disenador.md)).
   Los logros se guardan por persona en el Hub (apps-script/logros.js, acción «logros»); el módulo solo los pasa aquí.
   El aviso («Desbloqueaste: …»): Juan eligió en el banco «Aviso de logro» (registro, Alma App › Cocina) C y luego A
   (17-dic-2026: «Debería salir C y después pasan algunos segundos y sale en la parte de arriba A… Similar a como pasa en los
   videojuegos»). Es la manera de fábrica, 'sello-insignia':
     1. C · el sello sube desde abajo con el ícono, el logro y el Nivel avanzando en su barra; se va solo a los 4,5 s (o al tocarlo).
     2. Pasan unos segundos (PAUSA_MS) sin nada en pantalla.
     3. A · arriba, una sola línea «Desbloqueaste · …»: en la isla de Alma si este aparato la tiene (AlmaIsla.avisar, la
        entrada de todos; js/alma-isla.js) y si no, la píldora arriba al centro; se va sola a los 4 s.
   Nunca una cadena de ventanitas (Decisión 099): los logros que llegan juntos van en UN solo C y UN solo A («y 2 más»), y
   nunca hay dos avisos a la vez. Las otras maneras siguen para quien las pida: 'insignia' (solo A), 'tarjeta' (B, al
   centro con «Seguir») y 'sello' (solo C). Decisión 101 (docs/decisiones/101-aviso-de-logro-c-y-luego-a.md)
   API:
     SALogros.configurar({ estilo, icono(k) → svg, nivel() → { n, nombre, puntos, desde, siguiente, faltan } })
     SALogros.avisar(logros, alVisto(ids))  → los muestra (juntos, una sola vez) y avisa cuáles ya vio.
     SALogros.lista(logros) → html de la cuadrícula de logros (para la pantalla del módulo).
   Un solo bucle: ninguno (CSS y setTimeout). Con «reducir movimiento», aparece sin moverse. */
(function (w, d) {
  if (w.SALogros) return;
  var O = { estilo: 'sello-insignia', icono: null, nivel: null }, COLA = [], VIENDO = false, vistos = [], alVistoFn = null;
  var SELLO_MS = 4500, PAUSA_MS = 1800, INSIGNIA_MS = 4000, FUERA_MS = 420;   // C se va solo · los segundos sin nada · A se va sola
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
      '.slg small{display:block;font-size:.62rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;font-family:var(--letra-rotulo,Montserrat,sans-serif);color:#B3553E}' +
      '.slg b{display:block;font:500 .99rem/1.16 var(--letra-alma,Montserrat,sans-serif)}' +
      '.slg span{display:block;color:#77716C;font-size:.8rem}' +
      /* A · insignia */
      '.slg.insignia{top:calc(env(safe-area-inset-top,0px) + 10px);display:flex;align-items:center;gap:10px;width:max-content;max-width:min(92vw,420px);padding:8px 16px 8px 8px;border-radius:999px;background:#fff;box-shadow:0 14px 34px -14px rgba(40,28,22,.55);transform:translate(-50%,-140%);transition:transform .45s cubic-bezier(.22,.61,.36,1)}' +
      '.slg.insignia i{width:40px;height:40px;padding:9px}.slg.insignia.on{transform:translate(-50%,0)}.slg.insignia>div{min-width:0}.slg.insignia b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:1rem}' +
      /* B · tarjeta */
      '.slg.tarjeta{top:50%;width:min(86vw,340px);padding:26px 22px 18px;border-radius:24px;background:#fff;text-align:center;box-shadow:0 30px 80px -20px rgba(20,14,10,.7);transform:translate(-50%,-46%) scale(.94);opacity:0;transition:transform .4s cubic-bezier(.22,.61,.36,1),opacity .3s}' +
      '.slg.tarjeta.on{transform:translate(-50%,-50%);opacity:1}.slg.tarjeta i{width:84px;height:84px;padding:20px;margin:0 auto 12px}.slg.tarjeta b{font-size:1.23rem;margin:4px 0}' +
      '.slg.tarjeta button{margin-top:14px;min-height:44px;width:100%;border:0;border-radius:999px;background:#2E2D2C;color:#fff;font:600 .82rem var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.06em;text-transform:uppercase;cursor:pointer}' +
      '.slg-velo{position:fixed;inset:0;z-index:8999;background:rgba(11,10,9,.45);opacity:0;transition:opacity .3s}.slg-velo.on{opacity:1}' +
      /* C · sello */
      '.slg.sello{bottom:calc(env(safe-area-inset-bottom,0px) + 14px);display:flex;align-items:center;gap:14px;width:min(92vw,440px);padding:14px 16px;border-radius:22px;background:#fff;box-shadow:0 20px 50px -18px rgba(40,28,22,.6);transform:translate(-50%,150%);transition:transform .5s cubic-bezier(.22,.61,.36,1)}' +
      '.slg.sello.on{transform:translate(-50%,0)}.slg.sello i{width:58px;height:58px;padding:13px;box-shadow:0 0 0 3px #fff,0 0 0 5px #E3A65C}' +
      '.slg .barra{height:5px;border-radius:9px;background:#F3EFEA;margin-top:7px;overflow:hidden}.slg .barra em{display:block;height:100%;background:#E3A65C;border-radius:9px;transition:width .9s ease .35s}' +
      '.slg.sello .mas{margin-top:2px;font-size:.72rem;font-weight:600;color:#B3553E}' +
      '.slg-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px}' +
      '.slg-lista .lg{display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 10px;border-radius:18px;background:rgba(243,238,231,.08);text-align:center}' +
      '.slg-lista .lg i{display:grid;place-items:center;width:46px;height:46px;padding:11px;border-radius:50%;background:#2E2416;color:#E3A65C}' +
      '.slg-lista .lg svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}' +
      '.slg-lista .lg b{font:500 .87rem/1.16 var(--letra-alma,Montserrat,sans-serif)}.slg-lista .lg span{font-size:.7rem;color:#A39C94}' +
      '@media (prefers-reduced-motion:reduce){.slg,.slg-velo{transition:none!important}}';
    d.head.appendChild(s);
  }
  /* El ancho de la barra del Nivel (en %), con los puntos que tenía ANTES de estos logros o con los de ahora. */
  function pct(nv, menos) {
    if (!nv || !nv.siguiente) return 100;
    var desde = nv.desde || 0, p = (nv.puntos || 0) - (menos || 0);
    return Math.max(4, Math.min(100, Math.round(100 * (p - desde) / Math.max(1, nv.siguiente - desde))));
  }
  /* Nada que tape (Decisión 099): el sello sube hasta encima de los botones de abajo de la página (el pie, las pestañas, la
     roca de Alma), nunca encima de ellos. Mira qué se puede tocar en el tercio de abajo y se pone arriba de lo más alto. */
  function pisoLibre() {
    var alto = w.innerHeight || 0, tope = alto, xs = [0.15, 0.5, 0.85];
    if (!alto || !d.elementsFromPoint) return 0;
    for (var y = alto - 12; y > alto * 0.68; y -= 24) xs.forEach(function (fx) {
      (d.elementsFromPoint(w.innerWidth * fx, y) || []).forEach(function (e) {
        if (!e.closest || e.closest('.slg') || !e.closest('button, a[href], input, select, textarea, [role="button"], [role="tab"], [class*="roca"]')) return;
        var t = e.closest('button, a[href], input, select, textarea, [role="button"], [role="tab"], [class*="roca"]').getBoundingClientRect().top;
        if (t > alto * 0.6 && t < tope) tope = t;
      });
    });
    return tope < alto ? Math.round(alto - tope + 10) : 0;
  }
  function poner(el, velo) {
    if (velo) d.body.appendChild(velo);
    d.body.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('on'); if (velo) velo.classList.add('on'); var em = el.querySelector('.barra em[data-a]'); if (em) em.style.width = em.getAttribute('data-a') + '%'; }); });
  }
  function sacar(el, velo, luego) {
    if (el.__fuera) return; el.__fuera = true;
    el.classList.remove('on'); if (velo) velo.classList.remove('on');
    setTimeout(function () { el.remove(); if (velo) velo.remove(); luego(); }, FUERA_MS);
  }
  /* Una línea arriba: la isla de Alma si la hay (sin isla devuelve false) o la píldora. */
  function arriba(l, mas, luego) {
    var texto = l.titulo + (mas ? ' · y ' + mas + ' más' : '');
    try {
      if (w.AlmaIsla && AlmaIsla.activa && AlmaIsla.activa() && AlmaIsla.avisar({ id: 'logro-' + l.id, quien: 'Desbloqueaste', texto: texto, color: '#E3A65C' })) { setTimeout(luego, INSIGNIA_MS); return; }
    } catch (e) {}
    var el = d.createElement('div'); el.className = 'slg insignia'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<i>' + ico(l.icono) + '</i><div><small>Desbloqueaste</small><b>' + esc(texto) + '</b></div>';   // una sola línea
    var fuera = function () { sacar(el, null, luego); };
    el.onclick = fuera; poner(el); setTimeout(fuera, INSIGNIA_MS);
  }
  function siguiente() {
    if (!COLA.length) { VIENDO = false; if (alVistoFn && vistos.length) { var v = vistos; vistos = []; try { alVistoFn(v); } catch (e) {} } return; }
    VIENDO = true;
    /* Los que llegaron juntos van en UN aviso (Decisión 099: nunca una cadena de ventanitas). */
    var lote = COLA.splice(0, COLA.length), l = lote[0], mas = lote.length - 1, est = O.estilo, nv = O.nivel ? O.nivel() : null;
    lote.forEach(function (x) { vistos.push(x.id); });
    if (est === 'insignia') { arriba(l, mas, siguiente); return; }
    var conA = est === 'sello-insignia', sello = est !== 'tarjeta';
    var el = d.createElement('div'), velo = null;
    el.className = 'slg ' + (sello ? 'sello' : 'tarjeta'); el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    var txt = '<div><small>' + (sello ? 'Desbloqueaste' : 'Logro nuevo') + '</small><b>' + esc(l.titulo) + '</b><span>' + esc(l.texto) + '</span>';
    if (sello && mas) txt += '<span class="mas">y ' + mas + (mas === 1 ? ' logro más' : ' logros más') + '</span>';
    if (sello && nv) {
      var suma = lote.reduce(function (s, x) { return s + (Number(x.puntos) || 0); }, 0), ya = pct(nv, 0), antes = suma ? Math.min(pct(nv, suma), ya) : ya;
      txt += '<span>Nivel ' + nv.n + ' · ' + esc(nv.nombre) + (nv.faltan ? ' · te faltan ' + nv.faltan + ' puntos' : '') + '</span><div class="barra"><em data-a="' + ya + '" style="width:' + antes + '%"></em></div>';
    }
    txt += '</div>';
    el.innerHTML = '<i>' + ico(l.icono) + '</i>' + txt + (sello ? '' : '<button type="button">Seguir</button>');
    if (!sello) { velo = d.createElement('div'); velo.className = 'slg-velo'; }
    else { var piso = 0; try { piso = pisoLibre(); } catch (e) {} if (piso) el.style.bottom = piso + 'px'; }
    /* Al irse C, pasan unos segundos sin nada y sale A arriba (C y luego A); las otras maneras siguen con la cola. */
    var luego = conA ? function () { setTimeout(function () { arriba(l, mas, siguiente); }, PAUSA_MS); } : siguiente;
    var fuera = function () { sacar(el, velo, luego); };
    poner(el, velo);
    if (!sello) { var b = el.querySelector('button'); b.onclick = fuera; velo.onclick = fuera; try { b.focus({ preventScroll: true }); } catch (e) {} }
    else { el.onclick = fuera; setTimeout(fuera, SELLO_MS); }
  }
  w.SALogros = {
    configurar: function (o) { o = o || {}; if (/^(sello-insignia|insignia|tarjeta|sello)$/.test(o.estilo || '')) O.estilo = o.estilo; if (o.icono) O.icono = o.icono; if (o.nivel) O.nivel = o.nivel; },
    avisar: function (logros, alVisto) {
      css();
      (Array.isArray(logros) ? logros : []).forEach(function (l) { if (l && l.id && l.titulo && !COLA.some(function (x) { return x.id === l.id; })) COLA.push(l); });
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
