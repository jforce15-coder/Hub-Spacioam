/* Spacio AM · PERFIL DE OFICIO: UNA SOLA PIEZA del Núcleo común para el perfil de una persona en cada oficio (Juan,
   17-dic-2026: «así como hicimos el perfil de usuario del app Body Skills, así deberíamos de tener para el área de cocina,
   para el área de música… los skills de la persona, las herramientas, los logros obtenidos»; specs/2026-12-17-perfil-oficio,
   Decisión 088 (docs/decisiones/088-perfil-de-oficio.md)).
   La forma es la del perfil A de Body Skills (specs/2026-12-17-body-skills-perfil): portada grande, foto redonda (un objeto
   de cerca, nunca una cara), la disciplina arriba del nombre grande, dos datos con ícono, la nota, una tarjeta de beneficio
   (el nivel), pestañas con la línea que marca la elegida y carruseles de tarjetas con foto. Nada de feed ni likes.
   Cada módulo (Cocina: js/alma-cocina-mia.js; Jam Studio: js/jam-oficio.js; Body Skills cuando nazca, módulo «bodyskills»)
   arma sus datos y le pasa la configuración; nadie copia esta pieza.
   La línea visual de fábrica la eligió Juan mirando (prueba «Línea del perfil», registro pjmxrpulnv649; 17-dic-2026): la C ·
   Papel de Alma para Cocina y Música, con el acento rojizo cambiado por un beige suave «muy al estilo Apple, muy minimalista,
   muy limpio» (fondo claro, tinta grafito, la arena en la línea y el anillo, y un beige más hondo para el texto pequeño,
   que da 4.5:1). Las otras eran A · Cada una su línea (Cocina de noche, Jam negro) y B · Cueros y cremas.
   TU ESTILO (Juan, 17-dic-2026: «que los usuarios pudieran… tener cierto nivel de personalización de su perfil… escojo entre
   las opciones ya predefinidas o puedo diseñar mi propio estilo»): un botón discreto junto a la foto (arriba a la derecha
   vive la esfera de navegación y lo tapaba en el iPad) abre una hoja desde abajo
   con las líneas de la casa (LINEAS) y «Diseña el tuyo»: la persona describe en palabras (o con la voz, SAMicrofono) cómo
   quiere verse y Alma le devuelve un tema (perfil_oficio que «estilo_disenar», apps-script/perfiloficio.js). Lo que se ve
   es siempre lo mismo (estructura fija): solo cambian los colores, la letra (lista cerrada: las que el Hub ya carga), la
   forma de las tarjetas, un detalle y dos textos propios (cap y nota). Un tema es SOLO datos y pasa por poTemaValidar_
   (el bloque TEMA de abajo, igual letra por letra en apps-script/perfiloficio.js): nunca CSS ni HTML del modelo.
   Se guarda por persona y por módulo en el Hub (que «estilo»); en el aparato queda una copia para pintar al instante.
   Sin sesión, las líneas de la casa se guardan solo en el aparato y «Diseña el tuyo» pide entrar.
   API:
     SAPerfilOficio.montar(el, cfg) → { pestana(id), actualizar(cfg), estilo(), abrirEstilo(), raiz() }
     SAPerfilOficio.html(cfg) → html (para quien solo quiere el texto)
     SAPerfilOficio.lineaDe(modulo, eleccion?) → la clave de la línea; SAPerfilOficio.LINEAS · ELEGIDA
     SAPerfilOficio.temaValidar(t) · estiloValidar(e) → { ok, tema | estilo, error }  (la misma función que el Hub)
   cfg = { modulo, linea?, marca, atras: fn?, portada: { foto | arte }, retrato: { foto | icono }, cap, nombre,
           datos: [{ icono, t }], nota, beneficio: { titulo, texto, pct }, inicial,
           pestanas: [{ id, t, grupos: [{ titulo, sub, vacio, tarjetas: [{ titulo, sub, foto | icono, falta, attrs }] }] }],
           alPestana(id), pie?: { titulo, sub, icono, attrs } (el botón grande de abajo, siempre a la vista),
           estilo?: lo que dijo el Hub (undefined = todavía no sabe: usa la copia del aparato; null = el de fábrica),
           temaPropio?: el último tema que diseñó, hub?: fn(action, body) → Promise (sin ella, sin sesión) }
   icono, arte y attrs los pone el módulo (no son datos de la persona); todo lo demás se escapa aquí.
   Un solo bucle: ninguno (CSS y una transición). Con «reducir movimiento», la línea salta sin deslizarse. */
(function (w, d) {
  if (w.SAPerfilOficio) return;
  var ELEGIDA = 'C';   // A · B · C de la prueba «Línea del perfil» (registro pjmxrpulnv649). Juan eligió la C el 17-dic-2026.
  var LINEAS = {
    papel: { nombre: 'Papel', fondo: '#FAF8F5', tinta: '#2C2C2E', suave: '#6E6E73', acento: '#D9C7AE', acentoTexto: '#7A6548', tarjeta: '#FFFFFF', borde: 'rgba(44,44,46,.08)', bordeFuerte: 'rgba(122,101,72,.32)', sombra: '0 14px 32px -26px rgba(60,50,40,.38)', oscura: false },
    crema: { nombre: 'Crema', fondo: '#F3ECE1', tinta: '#2B2420', suave: '#76675A', acento: '#9A5B33', tarjeta: '#FBF6EE', borde: 'rgba(80,50,30,.18)', sombra: '0 14px 30px -22px rgba(60,40,25,.45)', oscura: false, pespunte: true },
    cuero: { nombre: 'Cuero', fondo: '#221914', tinta: '#F1E6D8', suave: '#BFAB97', acento: '#D4A373', tarjeta: '#2E221B', borde: 'rgba(241,230,216,.16)', sombra: 'none', oscura: true, pespunte: true },
    'cocina-noche': { nombre: 'Cocina de noche', fondo: '#0F0D0B', tinta: '#F3EEE7', suave: '#A79E94', acento: '#E3A65C', tarjeta: '#1B1713', borde: 'rgba(243,238,231,.1)', sombra: 'none', oscura: true },
    'jam-negro': { nombre: 'Jam negro', fondo: '#0E0E0D', tinta: '#EDE8E1', suave: '#8E8983', acento: '#F0A64A', tarjeta: '#1A1A19', borde: 'rgba(255,255,255,.08)', sombra: 'none', oscura: true, led: true }
  };
  var POR_ELECCION = {
    A: { cocina: 'cocina-noche', musica: 'jam-negro', bodyskills: 'crema' },
    B: { cocina: 'crema', musica: 'cuero', bodyskills: 'crema' },
    C: { cocina: 'papel', musica: 'papel', bodyskills: 'crema' }
  };
  function lineaDe(modulo, eleccion) { var m = POR_ELECCION[eleccion || ELEGIDA] || POR_ELECCION.A; return m[modulo] || 'papel'; }

  /* ── TEMA · inicio: la ÚNICA validación de un estilo de perfil («Tu estilo»). Está igual, letra por letra, en
     js/sa-perfil-oficio.js y en apps-script/perfiloficio.js (el cliente y el Hub); .github/perfil-oficio.js las compara.
     Un tema es solo datos: colores #RRGGBB, una letra de la lista, una forma, un detalle y textos cortos. Lo demás se tira. ── */
  var PO_TEMA_LINEAS_ = ['papel', 'crema', 'cuero', 'cocina-noche', 'jam-negro'];
  var PO_TEMA_LETRAS_ = { alma: 'var(--letra-alma,Montserrat,sans-serif)', sistema: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif' };
  var PO_TEMA_FORMAS_ = ['suave', 'recta'], PO_TEMA_DETALLES_ = ['ninguno', 'pespunte', 'led'];
  var PO_TEMA_TEXTOS_ = { nombre: 24, cap: 40, nota: 140 };
  function poTemaRgb_(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function poTemaLum_(h) { var c = poTemaRgb_(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function poTemaContraste_(a, b) { var x = poTemaLum_(a), y = poTemaLum_(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function poTemaMezcla_(a, b, p) { var x = poTemaRgb_(a), y = poTemaRgb_(b); return '#' + x.map(function (v, i) { var n = Math.round(v + (y[i] - v) * p); return (n < 16 ? '0' : '') + n.toString(16); }).join('').toUpperCase(); }
  function poTemaHondo_(c, tinta, fondo, min) { for (var i = 0; i <= 20; i++) { var m = poTemaMezcla_(c, tinta, i / 20); if (poTemaContraste_(m, fondo) >= min) return m; } return tinta; }
  function poTemaUno_(v, lista, def, que) {
    if (v == null || v === '') return { v: def };
    return typeof v === 'string' && lista.indexOf(v) >= 0 ? { v: v } : { error: 'Ese ' + que + ' no está en la lista.' };
  }
  function poTemaValidar_(t) {
    if (!t || typeof t !== 'object' || Array.isArray(t)) return { ok: false, error: 'Ese estilo no tiene forma.' };
    var hex = /^#[0-9a-fA-F]{6}$/, o = {}, k, i, x;
    var colores = ['fondo', 'tinta', 'suave', 'acento', 'acentoTexto', 'tarjeta', 'borde'];
    for (i = 0; i < colores.length; i++) {
      k = colores[i];
      if (t[k] == null || t[k] === '') { if (/^(fondo|tinta|acento|tarjeta)$/.test(k)) return { ok: false, error: 'Falta el color ' + k + '.' }; continue; }
      if (typeof t[k] !== 'string' || !hex.test(t[k])) return { ok: false, error: 'El color ' + k + ' no es un color #RRGGBB.' };
      o[k] = t[k].toUpperCase();
    }
    if (poTemaContraste_(o.tinta, o.fondo) < 4.5 || poTemaContraste_(o.tinta, o.tarjeta) < 4.5) return { ok: false, error: 'Con esos colores el texto no se lee.' };
    o.suave = poTemaHondo_(o.suave || poTemaMezcla_(o.tinta, o.fondo, 0.45), o.tinta, o.fondo, 4.5);
    o.acentoTexto = poTemaHondo_(o.acentoTexto || o.acento, o.tinta, o.fondo, 4.5);
    if (poTemaContraste_(o.acento, o.fondo) < 1.4) o.acento = poTemaHondo_(o.acento, o.tinta, o.fondo, 1.4);
    o.borde = o.borde || poTemaMezcla_(o.fondo, o.tinta, 0.14);
    x = poTemaUno_(/^(valky|cormorant|montserrat)$/.test(t.letra) ? 'alma' : t.letra, Object.keys(PO_TEMA_LETRAS_), 'alma', 'tipo de letra'); if (x.error) return { ok: false, error: x.error }; o.letra = x.v;
    x = poTemaUno_(t.forma, PO_TEMA_FORMAS_, 'suave', 'tipo de forma'); if (x.error) return { ok: false, error: x.error }; o.forma = x.v;
    x = poTemaUno_(t.detalle, PO_TEMA_DETALLES_, 'ninguno', 'detalle'); if (x.error) return { ok: false, error: x.error }; o.detalle = x.v;
    for (k in PO_TEMA_TEXTOS_) {
      if (t[k] == null || t[k] === '') continue;
      if (typeof t[k] !== 'string') return { ok: false, error: 'El texto ' + k + ' no es texto.' };
      x = t[k].replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
      if (x.length > PO_TEMA_TEXTOS_[k]) return { ok: false, error: 'El texto ' + k + ' es muy largo (máximo ' + PO_TEMA_TEXTOS_[k] + ' letras).' };
      if (x) o[k] = x;
    }
    o.oscura = poTemaLum_(o.fondo) < 0.2;
    return { ok: true, tema: o };
  }
  function poEstiloValidar_(e) {
    if (e == null || e === '') return { ok: true, estilo: null };
    if (typeof e !== 'object' || Array.isArray(e)) return { ok: false, error: 'Ese estilo no tiene forma.' };
    if (e.linea != null) return PO_TEMA_LINEAS_.indexOf(e.linea) >= 0 ? { ok: true, estilo: { linea: e.linea } } : { ok: false, error: 'Esa línea no existe.' };
    var v = poTemaValidar_(e.tema);
    return v.ok ? { ok: true, estilo: { tema: v.tema } } : v;
  }
  /* ── TEMA · fin ── */

  var IC = {
    estrella: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7z"/>',
    candado: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    atras: '<path d="M15 5l-7 7 7 7"/>',
    reloj: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    estilo: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.2 0 1.7-.8 1.4-1.7-.4-1-.1-2 1.1-2h1.8a4.2 4.2 0 0 0 4.2-4.2"/><circle cx="8" cy="10.5" r="1"/><circle cx="11.5" cy="7.5" r="1"/><circle cx="15.8" cy="9" r="1"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    listo: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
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
      '.spo{position:absolute;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:var(--spo-fondo);color:var(--spo-tinta);font:15px/1.5 Montserrat,-apple-system,system-ui,sans-serif;-webkit-font-smoothing:antialiased;--spo-l:max(16px,env(safe-area-inset-left));--spo-r:max(16px,env(safe-area-inset-right))}' +
      '.spo *,.spo-hoja *{box-sizing:border-box}.spo button,.spo-hoja button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
      '.spo svg,.spo-hoja svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}' +
      '.spo-portada{position:relative;height:min(46vh,440px);min-height:260px;overflow:hidden;background:var(--spo-tarjeta)}' +
      '.spo-portada>img,.spo-portada>.spo-arte{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
      '.spo-portada::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.28) 0,rgba(0,0,0,0) 26%,rgba(0,0,0,0) 52%,var(--spo-fondo) 100%)}' +
      '.spo-arriba{position:absolute;z-index:2;left:calc(var(--spo-l) + var(--sa-inicio-w,0px));right:var(--spo-r);top:calc(env(safe-area-inset-top,0px) + 12px);display:flex;align-items:center;gap:10px}' +
      '.spo-atras{flex:none;width:44px;height:44px;border-radius:50% !important;padding:12px !important;background:var(--spo-fondo) !important;color:var(--spo-tinta) !important}' +
      /* el botón de Tu estilo va junto a la foto (arriba a la derecha está la esfera de navegación) */
      '.spo-estilo-b{margin-left:auto;margin-bottom:6px;min-height:40px;display:inline-flex !important;align-items:center;gap:7px;padding:0 14px 0 11px !important;border-radius:999px !important;background:var(--spo-tarjeta) !important;color:var(--spo-suave) !important;box-shadow:inset 0 0 0 1px var(--spo-borde);font-size:.8rem !important;font-weight:600 !important}' +
      '.spo-estilo-b svg{width:18px;height:18px;color:var(--spo-acento-t)}' +
      '.spo-marca{height:36px;display:inline-flex;align-items:center;padding:0 16px;border-radius:999px;background:var(--spo-fondo);font:500 .92rem/1.08 var(--spo-serif)}' +
      '.spo-cuerpo{position:relative;z-index:2;max-width:760px;margin:-64px auto 0;padding:0 var(--spo-r) calc(env(safe-area-inset-bottom,0px) + 48px) var(--spo-l)}' +
      '.spo-quien{display:flex;align-items:flex-end;gap:16px}' +
      '.spo-retrato{flex:none;width:104px;height:104px;border-radius:50%;overflow:hidden;background:var(--spo-tarjeta);box-shadow:0 0 0 4px var(--spo-fondo),0 0 0 6px var(--spo-acento);display:grid;place-items:center;color:var(--spo-acento-t)}' +
      '.spo-retrato img{width:100%;height:100%;object-fit:cover}.spo-retrato>svg{width:46%;height:46%}' +
      '.spo-pes .spo-retrato{box-shadow:0 0 0 4px var(--spo-fondo),0 0 0 6px var(--spo-acento),0 0 0 9px var(--spo-fondo);outline:1.5px dashed var(--spo-acento);outline-offset:9px}' +
      '.spo-cap{display:block;font:700 .68rem/1.2 var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase;color:var(--spo-acento-t)}' +
      '.spo-led .spo-cap::before{content:"";display:inline-block;width:7px;height:7px;margin:0 8px 1px 0;border-radius:50%;background:var(--spo-acento);box-shadow:0 0 8px var(--spo-acento)}' +
      '.spo-nombre{margin:4px 0 0;font:500 clamp(2.02rem,8.8vw,2.9rem)/1.08 var(--spo-serif);letter-spacing:-.01em;overflow-wrap:anywhere}' +
      '.spo-datos{display:flex;flex-wrap:wrap;gap:4px 14px;margin:14px 0 0;color:var(--spo-suave);font-size:.9rem}' +
      '.spo-datos span{display:inline-flex;align-items:center;gap:6px}.spo-datos i{display:inline-flex;width:18px;height:18px;color:var(--spo-acento-t)}' +
      '.spo-nota{margin:12px 0 0;font:400 1.1rem/1.35 var(--spo-serif);color:var(--spo-tinta)}' +
      '.spo-beneficio{margin:18px 0 0;padding:14px 16px;border-radius:18px;background:var(--spo-tarjeta);box-shadow:var(--spo-sombra);display:grid;gap:6px}' +
      '.spo-pes .spo-beneficio,.spo-pes .spo-t{outline:1.5px dashed var(--spo-borde-fuerte);outline-offset:-6px}' +
      '.spo-beneficio b{font:500 1.15rem/1.16 var(--spo-serif)}.spo-beneficio small{color:var(--spo-suave);font-size:.82rem}' +
      '.spo-barra{height:6px;border-radius:9px;background:var(--spo-borde);overflow:hidden}.spo-barra em{display:block;height:100%;border-radius:9px;background:var(--spo-acento)}' +
      '.spo-tabs{position:sticky;top:0;z-index:3;margin:22px calc(-1 * var(--spo-l)) 0;padding:calc(env(safe-area-inset-top,0px) + 6px) var(--spo-l) 0;background:var(--spo-fondo)}' +
      '.spo-tabs-in{position:relative;display:flex;border-bottom:1px solid var(--spo-borde)}' +
      '.spo-tab{flex:1;min-height:48px;font-weight:600 !important;font-size:.92rem !important;color:var(--spo-suave) !important}.spo-tab[aria-selected="true"]{color:var(--spo-tinta) !important}' +
      '.spo-linea{position:absolute;left:0;bottom:-1px;height:3px;border-radius:3px;background:var(--spo-acento);transition:transform .32s cubic-bezier(.22,.61,.36,1),width .32s cubic-bezier(.22,.61,.36,1)}' +
      '.spo-led .spo-linea{box-shadow:0 0 10px var(--spo-acento)}' +
      '.spo-panel{padding-top:6px}.spo-panel[hidden]{display:none}' +
      '.spo-grupo{margin-top:22px}.spo-grupo h3{margin:0;font:500 1.19rem/1.16 var(--spo-serif)}.spo-grupo p{margin:2px 0 0;color:var(--spo-suave);font-size:.84rem}' +
      '.spo-fila{display:flex;gap:12px;margin:12px calc(-1 * var(--spo-r)) 0 calc(-1 * var(--spo-l));padding:2px var(--spo-r) 6px var(--spo-l);overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:0 var(--spo-l);-webkit-overflow-scrolling:touch;scrollbar-width:none}' +
      '.spo-fila::-webkit-scrollbar{display:none}' +
      '.spo-t{flex:none;width:148px;scroll-snap-align:start;display:flex !important;flex-direction:column;align-items:flex-start;text-align:left;gap:3px;padding:8px !important;border-radius:16px;background:var(--spo-tarjeta) !important;box-shadow:var(--spo-sombra)}' +
      '.spo-t:active{transform:scale(.97)}' +
      '.spo-t-f{position:relative;width:100%;aspect-ratio:1;border-radius:11px;overflow:hidden;background:var(--spo-fondo);display:grid;place-items:center;color:var(--spo-acento-t);margin-bottom:5px}' +
      '.spo-t-f img{width:100%;height:100%;object-fit:cover}.spo-t-f>svg{width:42%;height:42%}' +
      '.spo-t b{font-size:.86rem;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
      '.spo-t small{color:var(--spo-suave);font-size:.74rem;line-height:1.3}' +
      '.spo-t.falta .spo-t-f{opacity:.45;filter:grayscale(1)}.spo-t.falta b{color:var(--spo-suave)}' +
      '.spo-t-c{position:absolute;right:6px;top:6px;width:24px;height:24px;padding:4px;border-radius:50%;background:var(--spo-tarjeta);color:var(--spo-suave);opacity:1 !important;filter:none !important}' +
      /* El pie (cfg.pie): el botón grande de ese módulo, siempre a la vista abajo; al final del perfil no tapa nada. */
      '.spo-pie{position:sticky;bottom:0;z-index:4;padding:10px var(--spo-r) calc(env(safe-area-inset-bottom,0px) + 12px) var(--spo-l);background:var(--spo-fondo);border-top:1px solid var(--spo-borde);text-align:center}' +
      '.spo .spo-pie-b{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;max-width:460px;min-height:50px;margin:0 auto;padding:0 18px;border-radius:999px;background:var(--spo-tinta);color:var(--spo-fondo);font-weight:700}.spo .spo-pie-b svg{flex:none;width:22px;height:22px}.spo-pie small{display:block;margin-top:6px;color:var(--spo-suave);font-size:.78rem}.spo-pie-b:active{transform:scale(.98)}' +
      '@media (orientation:landscape) and (max-height:500px){.spo-pie{padding-top:6px;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 6px)}.spo .spo-pie-b{min-height:44px}.spo-pie small{display:none}}' +
      '.spo-vacio{margin-top:10px;padding:14px 16px;border-radius:14px;background:var(--spo-tarjeta);color:var(--spo-suave);font-size:.88rem}' +
      '.spo-recta .spo-t,.spo-recta .spo-beneficio,.spo-recta .spo-vacio,.spo-recta .spo-marca{border-radius:6px}.spo-recta .spo-t-f{border-radius:3px}.spo-recta .spo-barra,.spo-recta .spo-barra em{border-radius:0}' +
      /* Tu estilo: la hoja desde abajo (vidrio no; un solo plano, como las hojas de Apple) */
      '.spo-velo{position:absolute;inset:0;z-index:20;background:rgba(0,0,0,.28);opacity:0;transition:opacity .25s ease}' +
      '.spo-hoja{position:absolute;z-index:21;left:0;right:0;bottom:0;margin:0 auto;max-width:560px;max-height:88%;overflow-y:auto;overscroll-behavior:contain;padding:8px max(18px,env(safe-area-inset-right)) calc(env(safe-area-inset-bottom,0px) + 22px) max(18px,env(safe-area-inset-left));border-radius:22px 22px 0 0;background:var(--spo-tarjeta);color:var(--spo-tinta);font:15px/1.45 Montserrat,-apple-system,system-ui,sans-serif;box-shadow:0 -12px 40px -20px rgba(0,0,0,.4);transform:translateY(102%);transition:transform .34s cubic-bezier(.22,.61,.36,1)}' +
      '.spo-hoja.on{transform:none}.spo-velo.on{opacity:1}' +
      '.spo-asa{display:block;width:36px;height:5px;margin:0 auto 12px;border-radius:3px;background:var(--spo-borde-fuerte)}' +
      '.spo-hoja h3{margin:0;font:500 1.41rem/1.16 var(--spo-serif);letter-spacing:-.01em}.spo-hoja h4{margin:20px 0 0;font:600 .95rem/1.2 Montserrat,sans-serif}' +
      '.spo-hoja p{margin:4px 0 0;color:var(--spo-suave);font-size:.86rem}' +
      '.spo-fichas{display:flex;gap:12px;margin:14px -18px 0;padding:2px 18px 4px;overflow-x:auto;scrollbar-width:none}.spo-fichas::-webkit-scrollbar{display:none}' +
      '.spo-ficha{flex:none;width:84px;display:grid !important;justify-items:center;gap:6px;text-align:center}' +
      '.spo-ficha-m{position:relative;width:72px;height:92px;border-radius:14px;padding:12px 10px;display:grid;align-content:start;gap:6px;justify-items:start;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}' +
      '.spo-ficha-m i{width:22px;height:22px;border-radius:50%;box-shadow:0 0 0 2px currentColor}.spo-ficha-m u{display:block;height:5px;border-radius:3px;width:44px}.spo-ficha-m s{display:block;height:4px;border-radius:2px;width:30px;opacity:.6}' +
      '.spo-ficha[aria-pressed="true"] .spo-ficha-m{box-shadow:0 0 0 2px var(--spo-tarjeta),0 0 0 4px var(--spo-tinta)}' +
      '.spo-ficha-ok{position:absolute;right:-6px;top:-6px;width:22px;height:22px;padding:4px;border-radius:50%;background:var(--spo-tinta);color:var(--spo-tarjeta);display:none}.spo-ficha[aria-pressed="true"] .spo-ficha-ok{display:block}' +
      '.spo-ficha b{font-size:.76rem;font-weight:600;line-height:1.2}.spo-ficha small{display:block;color:var(--spo-suave);font-size:.68rem;line-height:1.2}' +
      '.spo-escribe{position:relative;margin-top:10px}' +
      '.spo-escribe textarea{display:block;width:100%;min-height:86px;resize:none;padding:12px 52px 12px 14px;border:1px solid var(--spo-borde);border-radius:14px;background:var(--spo-fondo);color:var(--spo-tinta);font:16px/1.4 Montserrat,-apple-system,system-ui,sans-serif}' +
      '.spo-escribe textarea:focus{outline:2px solid var(--spo-acento);outline-offset:1px}' +
      '.spo-mic{position:absolute;right:8px;top:8px;width:38px;height:38px;padding:9px !important;border-radius:50% !important;color:var(--spo-acento-t) !important}.spo-mic[aria-pressed="true"]{background:var(--spo-acento) !important;color:var(--spo-tinta) !important}' +
      '.spo-ideas{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.spo-ideas button{padding:6px 11px !important;border-radius:999px !important;background:var(--spo-fondo) !important;color:var(--spo-suave) !important;font-size:.78rem !important}' +
      '.spo-crear{display:block;width:100%;min-height:50px;margin-top:14px;border-radius:14px !important;background:var(--spo-tinta) !important;color:var(--spo-tarjeta) !important;font-weight:600 !important}.spo-crear[disabled]{opacity:.5}' +
      '.spo-fabrica{display:block;margin:12px auto 0;min-height:40px;color:var(--spo-suave) !important;font-size:.84rem !important;text-decoration:underline;text-underline-offset:3px}' +
      '.spo-estado{min-height:1.3em;text-align:center}' +
      '@media (min-width:700px){.spo-portada{height:min(44vh,460px)}.spo-retrato{width:128px;height:128px}.spo-t{width:176px}.spo-cuerpo{margin-top:-78px}.spo-hoja{border-radius:22px;bottom:24px}}' +
      '@media (prefers-reduced-motion:reduce){.spo-linea,.spo-hoja,.spo-velo{transition:none}.spo-t:active{transform:none}}';
    d.head.appendChild(s);
  }

  /* ── La paleta: la línea de la casa o el tema propio (ya validado) ── */
  function paleta(cfg) {
    var v = poEstiloValidar_(cfg.estilo), e = v.ok ? v.estilo : null;
    if (e && e.tema) {
      var t = e.tema;
      return { clave: 'propio', L: { fondo: t.fondo, tinta: t.tinta, suave: t.suave, acento: t.acento, acentoTexto: t.acentoTexto, tarjeta: t.tarjeta, borde: t.borde,
        bordeFuerte: t.acento, sombra: t.oscura ? 'none' : '0 14px 30px -24px rgba(0,0,0,.35)', oscura: t.oscura, pespunte: t.detalle === 'pespunte', led: t.detalle === 'led',
        recta: t.forma === 'recta', letra: t.letra }, tema: t };
    }
    var clave = e && e.linea ? e.linea : (cfg.linea || lineaDe(cfg.modulo));
    if (!LINEAS[clave]) clave = 'papel';
    return { clave: clave, L: LINEAS[clave] };
  }
  function vars(L) {
    return '--spo-fondo:' + L.fondo + ';--spo-tinta:' + L.tinta + ';--spo-suave:' + L.suave + ';--spo-acento:' + L.acento + ';--spo-acento-t:' + (L.acentoTexto || L.acento) +
      ';--spo-tarjeta:' + L.tarjeta + ';--spo-borde:' + L.borde + ';--spo-borde-fuerte:' + (L.bordeFuerte || (L.oscura ? 'rgba(212,163,115,.45)' : 'rgba(154,91,51,.38)')) +
      ';--spo-sombra:' + L.sombra + ';--spo-serif:' + (PO_TEMA_LETRAS_[L.letra] || PO_TEMA_LETRAS_.alma) + ';color-scheme:' + (L.oscura ? 'dark' : 'light');
  }
  function clases(L) { return 'spo' + (L.pespunte ? ' spo-pes' : '') + (L.led ? ' spo-led' : '') + (L.recta ? ' spo-recta' : ''); }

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
    var P = paleta(cfg), L = P.L, tm = P.tema || {}, p = cfg.portada || {}, r = cfg.retrato || {}, b = cfg.beneficio, pes = cfg.pestanas || [];
    var ini = cfg.inicial && pes.some(function (x) { return x.id === cfg.inicial; }) ? cfg.inicial : (pes[0] && pes[0].id);
    var portada = p.foto && fotoOk(p.foto) ? '<img alt="" src="' + esc(p.foto) + '">' : (p.arte ? '<div class="spo-arte">' + p.arte + '</div>' : '');
    var pct = b ? Math.max(0, Math.min(100, Math.round(Number(b.pct) || 0))) : 0;
    var cap = tm.cap || cfg.cap, nota = tm.nota || cfg.nota;
    return '<div class="' + clases(L) + '" style="' + esc(vars(L)) + '" data-linea="' + esc(P.clave) + '">' +
      '<header class="spo-portada">' + portada + '<div class="spo-arriba">' + (cfg.atras ? '<button type="button" class="spo-atras" data-spo="atras" aria-label="Volver">' + svg('atras') + '</button>' : '') +
        (cfg.marca ? '<span class="spo-marca">' + esc(cfg.marca) + '</span>' : '') + '</div></header>' +
      '<div class="spo-cuerpo"><div class="spo-quien"><span class="spo-retrato">' + (r.foto && fotoOk(r.foto) ? '<img alt="" src="' + esc(r.foto) + '">' : icono(r.icono)) + '</span>' +
        (cfg.sinEstilo ? '' : '<button type="button" class="spo-estilo-b" data-spo="estilo" aria-label="Tu estilo" aria-haspopup="dialog">' + svg('estilo') + '<span aria-hidden="true">Tu estilo</span></button>') + '</div>' +
        '<div style="margin-top:14px"><span class="spo-cap">' + esc(cap) + '</span><h2 class="spo-nombre">' + esc(cfg.nombre || 'Tú') + '</h2></div>' +
        ((cfg.datos || []).length ? '<div class="spo-datos">' + cfg.datos.slice(0, 2).map(function (x) { return '<span><i>' + icono(x.icono) + '</i>' + esc(x.t) + '</span>'; }).join('') + '</div>' : '') +
        (nota ? '<p class="spo-nota">' + esc(nota) + '</p>' : '') +
        (b ? '<div class="spo-beneficio"><b>' + esc(b.titulo) + '</b><div class="spo-barra"><em style="width:' + pct + '%"></em></div>' + (b.texto ? '<small>' + esc(b.texto) + '</small>' : '') + '</div>' : '') +
        '<nav class="spo-tabs"><div class="spo-tabs-in" role="tablist">' + pes.map(function (x) { return '<button type="button" class="spo-tab" role="tab" data-spo-tab="' + esc(x.id) + '" aria-selected="' + (x.id === ini) + '">' + esc(x.t) + '</button>'; }).join('') +
        '<span class="spo-linea" aria-hidden="true"></span></div></nav>' +
        pes.map(function (x) { return '<div class="spo-panel" role="tabpanel" data-spo-panel="' + esc(x.id) + '"' + (x.id === ini ? '' : ' hidden') + '>' + (x.grupos || []).map(grupo).join('') + '</div>'; }).join('') +
      '</div>' + (cfg.pie ? '<div class="spo-pie"><button type="button" class="spo-pie-b"' + attrs(cfg.pie.attrs) + '>' + icono(cfg.pie.icono) + '<span>' + esc(cfg.pie.titulo) + '</span></button>' + (cfg.pie.sub ? '<small>' + esc(cfg.pie.sub) + '</small>' : '') + '</div>' : '') + '</div>';
  }

  /* ── Lo guardado en el aparato (copia para pintar al instante; la verdad está en el Hub) ── */
  var COPIA = 'sa_perfil_estilo_v1';
  function copiaLeer(modulo) { try { var o = JSON.parse(localStorage.getItem(COPIA) || '{}'); return o && o[modulo] ? o[modulo] : null; } catch (e) { return null; } }
  function copiaGuardar(modulo, x) { try { var o = JSON.parse(localStorage.getItem(COPIA) || '{}') || {}; o[modulo] = x; localStorage.setItem(COPIA, JSON.stringify(o)); } catch (e) {} }

  var IDEAS = ['Beige y blanco, muy limpio', 'Verde salvia, muy sereno', 'Negro con dorado', 'Azul de mar, tarjetas rectas'];
  function miniatura(L) {
    return '<span class="spo-ficha-m" style="background:' + L.fondo + ';color:' + (L.acento) + '"><i style="background:' + L.tarjeta + '"></i><u style="background:' + L.tinta + '"></u><s style="background:' + (L.acentoTexto || L.acento) + '"></s>' +
      '<span class="spo-ficha-ok">' + svg('listo') + '</span></span>';
  }

  function montar(el, cfg) {
    css();
    var actual = cfg || {}, raiz = null, hoja = null, velo = null, oido = null;
    var modulo = actual.modulo || 'cocina';
    var guardado = copiaLeer(modulo) || {};
    var estilo = guardado.estilo || null, temaPropio = guardado.tema || null, adoptado = {};
    function adoptar(c) {
      /* Lo que dice el Hub manda, pero solo cuando llega algo nuevo (un objeto distinto): así un repintado del módulo con
         la respuesta vieja no deshace lo que la persona acaba de elegir. */
      if (c.estilo !== undefined && c.estilo !== adoptado.estilo) { adoptado.estilo = c.estilo; var v = poEstiloValidar_(c.estilo); estilo = v.ok ? v.estilo : null; }
      if (c.temaPropio !== undefined && c.temaPropio !== adoptado.tema) { adoptado.tema = c.temaPropio; var t = c.temaPropio ? poTemaValidar_(c.temaPropio) : null; temaPropio = t && t.ok ? t.tema : null; }
      copiaGuardar(modulo, { estilo: estilo, tema: temaPropio });
    }
    function cfgConEstilo() { return Object.assign({}, actual, { estilo: estilo }); }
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
      var top = raiz ? raiz.scrollTop : 0, t = d.createElement('div');
      t.innerHTML = html(cfgConEstilo());
      var nuevo = t.firstChild;
      if (raiz && raiz.parentNode === el) el.replaceChild(nuevo, raiz); else { el.innerHTML = ''; el.appendChild(nuevo); hoja = null; velo = null; }
      raiz = nuevo; raiz.scrollTop = top;
      raiz.addEventListener('click', function (ev) {
        var tb = ev.target.closest('[data-spo-tab]'); if (tb) return pestana(tb.getAttribute('data-spo-tab'));
        if (ev.target.closest('[data-spo="estilo"]')) return abrirEstilo();
        if (ev.target.closest('[data-spo="atras"]') && actual.atras) actual.atras();
      });
      if (hoja) { var P = paleta(cfgConEstilo()); hoja.setAttribute('style', vars(P.L)); fichas(); }
      linea(); setTimeout(linea, 60);
    }

    /* ── Tu estilo ── */
    function fabricaClave() { return actual.linea || lineaDe(modulo); }
    function fichas() {
      if (!hoja) return;
      var fab = fabricaClave(), sel = estilo ? (estilo.tema ? 'propio' : estilo.linea) : fab;
      var lista = [fab].concat(PO_TEMA_LINEAS_.filter(function (k) { return k !== fab; }));
      var h = lista.map(function (k) {
        return '<button type="button" class="spo-ficha" data-spo-linea="' + k + '" aria-pressed="' + (sel === k) + '">' + miniatura(LINEAS[k]) +
          '<span><b>' + esc(LINEAS[k].nombre) + '</b>' + (k === fab ? '<small>De fábrica</small>' : '') + '</span></button>';
      }).join('');
      if (temaPropio) h = '<button type="button" class="spo-ficha" data-spo-linea="propio" aria-pressed="' + (sel === 'propio') + '">' + miniatura(temaPropio) +
        '<span><b>' + esc(temaPropio.nombre || 'El tuyo') + '</b><small>El tuyo</small></span></button>' + h;
      hoja.querySelector('.spo-fichas').innerHTML = h;
    }
    function estado(t) { var s = hoja && hoja.querySelector('.spo-estado'); if (s) s.textContent = t || ''; }
    function sinSesion(r) { return !!(r && (r.sinSesion || r.error === 'session')); }
    function guardar(nuevo) {
      estilo = nuevo; copiaGuardar(modulo, { estilo: estilo, tema: temaPropio }); pintar();
      if (!actual.hub) { estado('Guardado en este aparato. Entra con tu cuenta para llevarlo a todos.'); return; }
      estado('Guardando…');
      Promise.resolve(actual.hub('perfil_oficio', { modulo: modulo, que: 'estilo', estilo: estilo })).then(function (r) {
        estado(r && r.ok ? 'Listo. Así se ve tu perfil.' : (sinSesion(r) ? 'Guardado en este aparato. Entra con tu cuenta para llevarlo a todos.' : 'Quedó en este aparato; no pude guardarlo en tu cuenta.'));
      }, function () { estado('Quedó en este aparato; no pude guardarlo en tu cuenta.'); });
    }
    function disenar() {
      var ta = hoja.querySelector('textarea'), texto = String(ta.value || '').trim(), b = hoja.querySelector('.spo-crear');
      if (texto.length < 3) { estado('Cuéntale a Alma cómo lo quieres ver.'); ta.focus(); return; }
      if (!actual.hub) { estado('Entra con tu cuenta para diseñar el tuyo.'); return; }
      b.disabled = true; estado('Alma está diseñando tu estilo…');
      Promise.resolve(actual.hub('perfil_oficio', { modulo: modulo, que: 'estilo_disenar', texto: texto.slice(0, 300) })).then(function (r) {
        b.disabled = false;
        if (!r || !r.ok) { estado(sinSesion(r) ? 'Entra con tu cuenta para diseñar el tuyo.' : (r && r.error) || 'No pude diseñarlo ahora. Prueba otra vez.'); return; }
        var v = poEstiloValidar_(r.estilo); if (!v.ok || !v.estilo || !v.estilo.tema) { estado('Alma devolvió algo raro. Prueba con otras palabras.'); return; }
        temaPropio = v.estilo.tema; estilo = v.estilo; copiaGuardar(modulo, { estilo: estilo, tema: temaPropio }); pintar();
        estado('Listo: «' + (temaPropio.nombre || 'Tu estilo') + '».' + (r.quedan != null && r.quedan <= 3 ? ' Hoy te quedan ' + r.quedan + '.' : ''));
      }, function () { b.disabled = false; estado('Sin conexión. Prueba otra vez.'); });
    }
    function microfono(btn) {
      if (oido) { try { oido.soltar(); } catch (e) {} oido = null; btn.setAttribute('aria-pressed', 'false'); return; }
      var ta = hoja.querySelector('textarea'), antes = ta.value ? ta.value.replace(/\s+$/, '') + ' ' : '';
      btn.setAttribute('aria-pressed', 'true'); estado('Te escucho…');
      oido = SAMicrofono.oir({ lang: 'es-ES', parciales: true, segundos: 20,
        alOir: function (t) { ta.value = (antes + t).slice(0, 300); },
        alTerminar: function (err) { oido = null; btn.setAttribute('aria-pressed', 'false'); estado(err ? 'No te escuché. Puedes escribirlo.' : ''); } });
    }
    function abrirEstilo() {
      if (hoja) return;
      var P = paleta(cfgConEstilo()), conMic = !!(w.SAMicrofono && SAMicrofono.oir);
      velo = d.createElement('div'); velo.className = 'spo-velo'; velo.setAttribute('data-spo', 'cerrar-estilo');
      hoja = d.createElement('section'); hoja.className = 'spo-hoja'; hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-modal', 'true'); hoja.setAttribute('aria-label', 'Tu estilo');
      hoja.setAttribute('style', vars(P.L));
      hoja.innerHTML = '<span class="spo-asa" aria-hidden="true"></span><h3>Tu estilo</h3><p>Tu perfil muestra lo mismo; tú eliges cómo se ve.</p>' +
        '<div class="spo-fichas" role="group" aria-label="Estilos"></div>' +
        '<h4>Diseña el tuyo</h4><p>Dile a Alma colores, letras o el texto que quieres ver.</p>' +
        '<div class="spo-escribe"><textarea maxlength="300" rows="3" aria-label="Cómo quieres tu perfil" placeholder="Ej.: beige y blanco, muy limpio, que diga «Cocinera de domingo»"></textarea>' +
        (conMic ? '<button type="button" class="spo-mic" data-spo="mic" aria-label="Dictar" aria-pressed="false">' + svg('mic') + '</button>' : '') + '</div>' +
        '<div class="spo-ideas">' + IDEAS.map(function (t) { return '<button type="button" data-spo-idea="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>' +
        '<button type="button" class="spo-crear" data-spo="crear">Crear mi estilo</button>' +
        '<button type="button" class="spo-fabrica" data-spo="fabrica">Volver al de fábrica</button><p class="spo-estado" aria-live="polite"></p>';
      el.appendChild(velo); el.appendChild(hoja); fichas();
      hoja.addEventListener('click', function (ev) {
        var f = ev.target.closest('[data-spo-linea]');
        if (f) { var k = f.getAttribute('data-spo-linea'); return guardar(k === 'propio' ? { tema: temaPropio } : (k === fabricaClave() ? null : { linea: k })); }
        var i = ev.target.closest('[data-spo-idea]'); if (i) { hoja.querySelector('textarea').value = i.getAttribute('data-spo-idea'); return; }
        if (ev.target.closest('[data-spo="crear"]')) return disenar();
        if (ev.target.closest('[data-spo="fabrica"]')) return guardar(null);
        var m = ev.target.closest('[data-spo="mic"]'); if (m) return microfono(m);
      });
      velo.addEventListener('click', cerrarEstilo);
      hoja.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); cerrarEstilo(); } });
      requestAnimationFrame(function () { requestAnimationFrame(function () { if (hoja) { hoja.classList.add('on'); velo.classList.add('on'); } }); });
    }
    function cerrarEstilo() {
      if (oido) { try { oido.parar(); } catch (e) {} oido = null; }
      var h = hoja, v = velo; hoja = null; velo = null;
      if (!h) return;
      h.classList.remove('on'); v.classList.remove('on');
      setTimeout(function () { if (h.parentNode) h.parentNode.removeChild(h); if (v.parentNode) v.parentNode.removeChild(v); }, 340);
    }

    adoptar(actual);
    pintar();
    w.addEventListener('resize', linea);
    return {
      pestana: pestana,
      actualizar: function (c) { actual = Object.assign({}, c, { inicial: actual.inicial || c.inicial }); adoptar(actual); pintar(); },
      raiz: function () { return raiz; },
      estilo: function () { return estilo; },
      abrirEstilo: abrirEstilo, cerrarEstilo: cerrarEstilo
    };
  }
  w.SAPerfilOficio = { montar: montar, html: html, lineaDe: lineaDe, LINEAS: LINEAS, ELEGIDA: ELEGIDA, css: css,
    temaValidar: poTemaValidar_, estiloValidar: poEstiloValidar_, LETRAS: PO_TEMA_LETRAS_ };
})(window, document);
