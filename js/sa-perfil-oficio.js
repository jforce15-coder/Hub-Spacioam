/* Spacio AM · PERFIL DE OFICIO: UNA SOLA PIEZA del Núcleo común para el perfil de una persona en cada oficio (Juan,
   17-dic-2026: «así como hicimos el perfil de usuario del app Body Skills, así deberíamos de tener para el área de cocina,
   para el área de música… los skills de la persona, las herramientas, los logros obtenidos»; specs/2026-12-17-perfil-oficio,
   Decisión 088 (docs/decisiones/088-perfil-de-oficio.md)).
   La forma es la del perfil A de Body Skills (specs/2026-12-17-body-skills-perfil): portada grande, foto redonda (un objeto
   de cerca, nunca una cara), la disciplina arriba del nombre grande, dos datos con ícono, la nota, una tarjeta de beneficio
   (el nivel), pestañas con la línea que marca la elegida y carruseles de tarjetas con foto. Nada de feed ni likes.
   Cada módulo (Cocina: js/alma-cocina-mia.js; Jam Studio: js/jam-oficio.js; Body Skills cuando nazca) arma sus datos y le
   pasa la configuración; nadie copia esta pieza.
   La línea visual de Cocina y Música la elige Juan mirando (prueba «Línea del perfil», registro pjmxrpulnv649):
     A · Cada una su línea (Cocina de noche con ámbar, Jam Studio negro mate): la recomendada y la de fábrica.
     B · Cueros y cremas para todas (la familia de Body Skills: Cocina en crema, Música en cuero).
     C · Papel de Alma (claro, con el acento durazno).
   Al elegir, cambia SOLO la constante ELEGIDA de abajo.
   API:
     SAPerfilOficio.montar(el, cfg) → { pestana(id), actualizar(cfg) }  (pinta en el contenedor y conecta las pestañas)
     SAPerfilOficio.html(cfg) → html (para quien solo quiere el texto)
     SAPerfilOficio.lineaDe(modulo, eleccion?) → la clave de la línea; SAPerfilOficio.LINEAS
   cfg = { modulo, linea?, marca, atras: fn?, portada: { foto | arte }, retrato: { foto | icono }, cap, nombre,
           datos: [{ icono, t }], nota, beneficio: { titulo, texto, pct }, inicial,
           pestanas: [{ id, t, grupos: [{ titulo, sub, vacio, tarjetas: [{ titulo, sub, foto | icono, falta, attrs }] }] }],
           alPestana(id) }
   icono, arte y attrs los pone el módulo (no son datos de la persona); todo lo demás se escapa aquí.
   Un solo bucle: ninguno (CSS y una transición). Con «reducir movimiento», la línea salta sin deslizarse. */
(function (w, d) {
  if (w.SAPerfilOficio) return;
  var ELEGIDA = 'A';   // A · B · C de la prueba «Línea del perfil» (registro pjmxrpulnv649). A = la recomendada.
  var LINEAS = {
    crema: { fondo: '#F3ECE1', tinta: '#2B2420', suave: '#76675A', acento: '#9A5B33', tarjeta: '#FBF6EE', borde: 'rgba(80,50,30,.18)', sombra: '0 14px 30px -22px rgba(60,40,25,.45)', oscura: false, pespunte: true },
    cuero: { fondo: '#221914', tinta: '#F1E6D8', suave: '#BFAB97', acento: '#D4A373', tarjeta: '#2E221B', borde: 'rgba(241,230,216,.16)', sombra: 'none', oscura: true, pespunte: true },
    'cocina-noche': { fondo: '#0F0D0B', tinta: '#F3EEE7', suave: '#A79E94', acento: '#E3A65C', tarjeta: '#1B1713', borde: 'rgba(243,238,231,.1)', sombra: 'none', oscura: true },
    'jam-negro': { fondo: '#0E0E0D', tinta: '#EDE8E1', suave: '#8E8983', acento: '#F0A64A', tarjeta: '#1A1A19', borde: 'rgba(255,255,255,.08)', sombra: 'none', oscura: true, led: true },
    papel: { fondo: '#FAF8F6', tinta: '#3E3F3F', suave: '#7D7873', acento: '#B5624E', tarjeta: '#FFFFFF', borde: 'rgba(62,63,63,.1)', sombra: '0 16px 34px -26px rgba(70,50,40,.5)', oscura: false }
  };
  var POR_ELECCION = {
    A: { cocina: 'cocina-noche', musica: 'jam-negro', bodyskills: 'crema' },
    B: { cocina: 'crema', musica: 'cuero', bodyskills: 'crema' },
    C: { cocina: 'papel', musica: 'papel', bodyskills: 'crema' }
  };
  function lineaDe(modulo, eleccion) { var m = POR_ELECCION[eleccion || ELEGIDA] || POR_ELECCION.A; return m[modulo] || 'papel'; }
  var IC = {
    estrella: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7z"/>',
    candado: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    atras: '<path d="M15 5l-7 7 7 7"/>',
    reloj: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'
  };
  function svg(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[k] || IC.estrella) + '</svg>'; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* una foto solo si es de aquí o una data:image (la de la herramienta de la persona) */
  function fotoOk(u) { u = String(u || ''); return /^data:image\/(jpeg|png|webp);base64,/.test(u) || /^(\.\.\/|\/|https:\/\/hub\.spacioam\.com\/)[\w\/.\-]+\.(jpg|jpeg|png|webp)$/.test(u); }
  function attrs(a) { var s = ''; for (var k in (a || {})) if (/^data-[a-z-]+$/.test(k)) s += ' ' + k + '="' + esc(a[k]) + '"'; return s; }
  function icono(x) { return typeof x === 'string' && /^<svg[\s>]/.test(x) ? x : svg(x || 'estrella'); }

  function css() {
    if (d.getElementById('sa-perfil-oficio-css')) return;
    var s = d.createElement('style'); s.id = 'sa-perfil-oficio-css';
    s.textContent =
      '.spo{position:absolute;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:var(--spo-fondo);color:var(--spo-tinta);font:15px/1.5 Montserrat,-apple-system,system-ui,sans-serif;-webkit-font-smoothing:antialiased;--spo-serif:Valky,Georgia,"Times New Roman",serif;--spo-l:max(16px,env(safe-area-inset-left));--spo-r:max(16px,env(safe-area-inset-right))}' +
      '.spo *{box-sizing:border-box}.spo button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
      '.spo svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}' +
      '.spo-portada{position:relative;height:min(46vh,440px);min-height:260px;overflow:hidden;background:var(--spo-tarjeta)}' +
      '.spo-portada>img,.spo-portada>.spo-arte{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
      '.spo-portada::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.28) 0,rgba(0,0,0,0) 26%,rgba(0,0,0,0) 52%,var(--spo-fondo) 100%)}' +
      '.spo-arriba{position:absolute;z-index:2;left:var(--spo-l);right:var(--spo-r);top:calc(env(safe-area-inset-top,0px) + 12px);display:flex;align-items:center;gap:10px}' +
      '.spo-atras{width:44px;height:44px;border-radius:50% !important;padding:12px !important;background:var(--spo-fondo) !important;color:var(--spo-tinta) !important}' +
      '.spo-marca{height:36px;display:inline-flex;align-items:center;padding:0 16px;border-radius:999px;background:var(--spo-fondo);font:italic 400 1rem/1 var(--spo-serif)}' +
      '.spo-cuerpo{position:relative;z-index:2;max-width:760px;margin:-64px auto 0;padding:0 var(--spo-r) calc(env(safe-area-inset-bottom,0px) + 48px) var(--spo-l)}' +
      '.spo-quien{display:flex;align-items:flex-end;gap:16px}' +
      '.spo-retrato{flex:none;width:104px;height:104px;border-radius:50%;overflow:hidden;background:var(--spo-tarjeta);box-shadow:0 0 0 4px var(--spo-fondo),0 0 0 6px var(--spo-acento);display:grid;place-items:center;color:var(--spo-acento)}' +
      '.spo-retrato img{width:100%;height:100%;object-fit:cover}.spo-retrato>svg{width:46%;height:46%}' +
      '.spo-pes .spo-retrato{box-shadow:0 0 0 4px var(--spo-fondo),0 0 0 6px var(--spo-acento),0 0 0 9px var(--spo-fondo);outline:1.5px dashed var(--spo-acento);outline-offset:9px}' +
      '.spo-cap{display:block;font:700 .68rem/1.2 Montserrat,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:var(--spo-acento)}' +
      '.spo-led .spo-cap::before{content:"";display:inline-block;width:7px;height:7px;margin:0 8px 1px 0;border-radius:50%;background:var(--spo-acento);box-shadow:0 0 8px var(--spo-acento)}' +
      '.spo-nombre{margin:4px 0 0;font:400 clamp(2.3rem,10vw,3.3rem)/1 var(--spo-serif);letter-spacing:-.01em;overflow-wrap:anywhere}' +
      '.spo-datos{display:flex;flex-wrap:wrap;gap:4px 14px;margin:14px 0 0;color:var(--spo-suave);font-size:.9rem}' +
      '.spo-datos span{display:inline-flex;align-items:center;gap:6px}.spo-datos i{display:inline-flex;width:18px;height:18px;color:var(--spo-acento)}' +
      '.spo-nota{margin:12px 0 0;font:italic 400 1.2rem/1.35 var(--spo-serif);color:var(--spo-tinta)}' +
      '.spo-beneficio{margin:18px 0 0;padding:14px 16px;border-radius:18px;background:var(--spo-tarjeta);box-shadow:var(--spo-sombra);display:grid;gap:6px}' +
      '.spo-pes .spo-beneficio,.spo-pes .spo-t{outline:1.5px dashed var(--spo-borde-fuerte);outline-offset:-6px}' +
      '.spo-beneficio b{font:400 1.25rem/1.15 var(--spo-serif)}.spo-beneficio small{color:var(--spo-suave);font-size:.82rem}' +
      '.spo-barra{height:6px;border-radius:9px;background:var(--spo-borde);overflow:hidden}.spo-barra em{display:block;height:100%;border-radius:9px;background:var(--spo-acento)}' +
      '.spo-tabs{position:sticky;top:0;z-index:3;margin:22px calc(-1 * var(--spo-l)) 0;padding:calc(env(safe-area-inset-top,0px) + 6px) var(--spo-l) 0;background:var(--spo-fondo)}' +
      '.spo-tabs-in{position:relative;display:flex;border-bottom:1px solid var(--spo-borde)}' +
      '.spo-tab{flex:1;min-height:48px;font-weight:600 !important;font-size:.92rem !important;color:var(--spo-suave) !important}.spo-tab[aria-selected="true"]{color:var(--spo-tinta) !important}' +
      '.spo-linea{position:absolute;left:0;bottom:-1px;height:3px;border-radius:3px;background:var(--spo-acento);transition:transform .32s cubic-bezier(.22,.61,.36,1),width .32s cubic-bezier(.22,.61,.36,1)}' +
      '.spo-led .spo-linea{box-shadow:0 0 10px var(--spo-acento)}' +
      '.spo-panel{padding-top:6px}.spo-panel[hidden]{display:none}' +
      '.spo-grupo{margin-top:22px}.spo-grupo h3{margin:0;font:400 1.35rem/1.15 var(--spo-serif)}.spo-grupo p{margin:2px 0 0;color:var(--spo-suave);font-size:.84rem}' +
      '.spo-fila{display:flex;gap:12px;margin:12px calc(-1 * var(--spo-r)) 0 calc(-1 * var(--spo-l));padding:2px var(--spo-r) 6px var(--spo-l);overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:0 var(--spo-l);-webkit-overflow-scrolling:touch;scrollbar-width:none}' +
      '.spo-fila::-webkit-scrollbar{display:none}' +
      '.spo-t{flex:none;width:148px;scroll-snap-align:start;display:flex !important;flex-direction:column;align-items:flex-start;text-align:left;gap:3px;padding:8px !important;border-radius:16px;background:var(--spo-tarjeta) !important;box-shadow:var(--spo-sombra)}' +
      '.spo-t:active{transform:scale(.97)}' +
      '.spo-t-f{position:relative;width:100%;aspect-ratio:1;border-radius:11px;overflow:hidden;background:var(--spo-fondo);display:grid;place-items:center;color:var(--spo-acento);margin-bottom:5px}' +
      '.spo-t-f img{width:100%;height:100%;object-fit:cover}.spo-t-f>svg{width:42%;height:42%}' +
      '.spo-t b{font-size:.86rem;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
      '.spo-t small{color:var(--spo-suave);font-size:.74rem;line-height:1.3}' +
      '.spo-t.falta .spo-t-f{opacity:.45;filter:grayscale(1)}.spo-t.falta b{color:var(--spo-suave)}' +
      '.spo-t-c{position:absolute;right:6px;top:6px;width:24px;height:24px;padding:4px;border-radius:50%;background:var(--spo-tarjeta);color:var(--spo-suave);opacity:1 !important;filter:none !important}' +
      '.spo-vacio{margin-top:10px;padding:14px 16px;border-radius:14px;background:var(--spo-tarjeta);color:var(--spo-suave);font-size:.88rem}' +
      '@media (min-width:700px){.spo-portada{height:min(44vh,460px)}.spo-retrato{width:128px;height:128px}.spo-t{width:176px}.spo-cuerpo{margin-top:-78px}}' +
      '@media (prefers-reduced-motion:reduce){.spo-linea{transition:none}.spo-t:active{transform:none}}';
    d.head.appendChild(s);
  }

  function vars(clave) {
    var L = LINEAS[clave] || LINEAS.papel;
    return '--spo-fondo:' + L.fondo + ';--spo-tinta:' + L.tinta + ';--spo-suave:' + L.suave + ';--spo-acento:' + L.acento + ';--spo-tarjeta:' + L.tarjeta +
      ';--spo-borde:' + L.borde + ';--spo-borde-fuerte:' + (L.oscura ? 'rgba(212,163,115,.45)' : 'rgba(154,91,51,.38)') + ';--spo-sombra:' + L.sombra + ';color-scheme:' + (L.oscura ? 'dark' : 'light');
  }
  function clases(clave) { var L = LINEAS[clave] || LINEAS.papel; return 'spo' + (L.pespunte ? ' spo-pes' : '') + (L.led ? ' spo-led' : ''); }

  function tarjeta(t) {
    var f = t.foto && fotoOk(t.foto) ? '<img alt="" loading="lazy" src="' + esc(t.foto) + '">' : icono(t.icono);
    return '<button type="button" class="spo-t' + (t.falta ? ' falta' : '') + '"' + attrs(t.attrs) + '><span class="spo-t-f">' + f +
      (t.falta ? '<span class="spo-t-c">' + svg('candado') + '</span>' : '') + '</span><b>' + esc(t.titulo) + '</b>' + (t.sub ? '<small>' + esc(t.sub) + '</small>' : '') + '</button>';
  }
  function grupo(g) {
    var ts = g.tarjetas || [];
    return '<section class="spo-grupo"><h3>' + esc(g.titulo) + '</h3>' + (g.sub ? '<p>' + esc(g.sub) + '</p>' : '') +
      (ts.length ? '<div class="spo-fila">' + ts.map(tarjeta).join('') + '</div>' : '<div class="spo-vacio">' + esc(g.vacio || 'Todavía nada aquí.') + '</div>') + '</section>';
  }
  function html(cfg) {
    cfg = cfg || {};
    var clave = cfg.linea || lineaDe(cfg.modulo), p = cfg.portada || {}, r = cfg.retrato || {}, b = cfg.beneficio, pes = cfg.pestanas || [];
    var ini = cfg.inicial && pes.some(function (x) { return x.id === cfg.inicial; }) ? cfg.inicial : (pes[0] && pes[0].id);
    var portada = p.foto && fotoOk(p.foto) ? '<img alt="" src="' + esc(p.foto) + '">' : (p.arte ? '<div class="spo-arte">' + p.arte + '</div>' : '');
    var pct = b ? Math.max(0, Math.min(100, Math.round(Number(b.pct) || 0))) : 0;
    return '<div class="' + clases(clave) + '" style="' + vars(clave) + '" data-linea="' + esc(clave) + '">' +
      '<header class="spo-portada">' + portada + '<div class="spo-arriba">' + (cfg.atras ? '<button type="button" class="spo-atras" data-spo="atras" aria-label="Volver">' + svg('atras') + '</button>' : '') +
        (cfg.marca ? '<span class="spo-marca">' + esc(cfg.marca) + '</span>' : '') + '</div></header>' +
      '<div class="spo-cuerpo"><div class="spo-quien"><span class="spo-retrato">' + (r.foto && fotoOk(r.foto) ? '<img alt="" src="' + esc(r.foto) + '">' : icono(r.icono)) + '</span></div>' +
        '<div style="margin-top:14px"><span class="spo-cap">' + esc(cfg.cap) + '</span><h2 class="spo-nombre">' + esc(cfg.nombre || 'Tú') + '</h2></div>' +
        ((cfg.datos || []).length ? '<div class="spo-datos">' + cfg.datos.slice(0, 2).map(function (x) { return '<span><i>' + icono(x.icono) + '</i>' + esc(x.t) + '</span>'; }).join('') + '</div>' : '') +
        (cfg.nota ? '<p class="spo-nota">' + esc(cfg.nota) + '</p>' : '') +
        (b ? '<div class="spo-beneficio"><b>' + esc(b.titulo) + '</b><div class="spo-barra"><em style="width:' + pct + '%"></em></div>' + (b.texto ? '<small>' + esc(b.texto) + '</small>' : '') + '</div>' : '') +
        '<nav class="spo-tabs"><div class="spo-tabs-in" role="tablist">' + pes.map(function (x) { return '<button type="button" class="spo-tab" role="tab" data-spo-tab="' + esc(x.id) + '" aria-selected="' + (x.id === ini) + '">' + esc(x.t) + '</button>'; }).join('') +
        '<span class="spo-linea" aria-hidden="true"></span></div></nav>' +
        pes.map(function (x) { return '<div class="spo-panel" role="tabpanel" data-spo-panel="' + esc(x.id) + '"' + (x.id === ini ? '' : ' hidden') + '>' + (x.grupos || []).map(grupo).join('') + '</div>'; }).join('') +
      '</div></div>';
  }
  function montar(el, cfg) {
    css();
    var actual = cfg || {}, raiz = null;
    function linea() {
      var t = raiz && raiz.querySelector('.spo-tab[aria-selected="true"]'), l = raiz && raiz.querySelector('.spo-linea');
      if (!t || !l) return;
      l.style.width = t.offsetWidth + 'px'; l.style.transform = 'translateX(' + t.offsetLeft + 'px)';
    }
    function pestana(id) {
      if (!raiz) return;
      [].forEach.call(raiz.querySelectorAll('.spo-tab'), function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-spo-tab') === id)); });
      [].forEach.call(raiz.querySelectorAll('.spo-panel'), function (p) { p.hidden = p.getAttribute('data-spo-panel') !== id; });
      actual.inicial = id; linea();
      if (actual.alPestana) actual.alPestana(id);
    }
    function pintar() {
      var top = raiz ? raiz.scrollTop : 0;
      el.innerHTML = html(actual); raiz = el.firstChild; raiz.scrollTop = top;
      raiz.addEventListener('click', function (ev) {
        var tb = ev.target.closest('[data-spo-tab]'); if (tb) return pestana(tb.getAttribute('data-spo-tab'));
        if (ev.target.closest('[data-spo="atras"]') && actual.atras) actual.atras();
      });
      linea(); setTimeout(linea, 60);
    }
    pintar();
    w.addEventListener('resize', linea);
    return { pestana: pestana, actualizar: function (c) { actual = Object.assign({}, c, { inicial: actual.inicial || c.inicial }); pintar(); }, raiz: function () { return raiz; } };
  }
  w.SAPerfilOficio = { montar: montar, html: html, lineaDe: lineaDe, LINEAS: LINEAS, ELEGIDA: ELEGIDA, css: css };
})(window, document);
