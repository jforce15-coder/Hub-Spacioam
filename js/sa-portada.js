/* ═══ PORTADA CON TÍTULO (Juan, 2-ene-2027: «Me gustaron los títulos implementemos», «Editorial» y «Viste a alma acorde al título») ═══
   Decisión 274 (docs/decisiones/274-portada-con-titulo.md). Una palabra gigante, del color de la foto, con la foto por delante: lo de
   adelante tapa un poco la palabra y la foto nace de una trama de puntos. Una sola pieza para todas las secciones.
   TODO lo de una sección vive en SECCIONES: la palabra, el color y la foto. Para cambiar una foto se cambia su renglón, nada más.
     palabra   lo que se lee. Solo mayúsculas con acento (la letra no trae más)
     em        ancho de la palabra en la letra de portada, con font-size 1
     color     sale de la foto (la ropa o la comida) y se lee sobre el fondo
     foto      la que está en el repo, o null: la palabra sola, a lo ancho, sin hueco
     alma      el encuadre de la foto de Alma vestida para esa sección. Sus archivos son privados y NO van en el repo: los entrega quien
               llama, en «archivos», después de entrar con la cuenta. Sin ellos se usa «foto».
   Un encuadre (foto o alma), en fracciones de la foto entera:
     r · alto · fin       alto ÷ ancho de la foto (1.3333) · parte de la pantalla que ocupa la portada (.66; altoGrande en el iPad de pie) · hasta dónde sirve abajo (1)
     caja · cajaFondo     [izquierda, arriba, ancho, alto] del recorte y del fondo (el fondo, entero)
     cima · cabeza        el punto más alto de lo importante (la coronilla) · su centro
     pie (de pie)         x: dónde queda la cabeza (xGrande en el iPad) · zoom: ancho de la foto entre el de la pantalla · sube: cuánto entra
                          en la letra · cabe: parte del ancho que se ve completa · abre: espacio tras la primera letra, para que pase la cabeza
     acostado             hasta: qué queda en el borde de abajo · cuerpo: el centro · lado: dónde empieza el brazo; la palabra llega hasta ahí
   Las medidas salen de CSS (cqw y svh): nada se mide al abrir ni al girar, y el lugar queda apartado antes de que llegue la foto.
   Si la foto no llega, queda la palabra sola. Una sección que todavía no existe tiene su renglón y no se ve en ningún lado.
   SAPortada.html('cocina', { base: '../assets/portadas/', nivel: 2, archivos: { fondo, fondoAcostado, recorte } }) · SAPortada.SECCIONES */
(function (w) {
  'use strict';
  var d = w.document;
  var SECCIONES = {
    cocina: { palabra: 'Cocina', em: 3.535, color: '#BC2F22', foto: {
      fondo: 'cocina-fondo.webp?v=1', recorte: 'cocina-sujeto.webp?v=1', r: 1.25, alto: .5, altoGrande: .6, fin: .825, cajaFondo: [0, .26, 1, .68],
      caja: [.2, .3, .6, .47], cima: .335, cabeza: .5, pie: { x: .5, zoom: 1.08, sube: .2 }, acostado: { hasta: .825, cuerpo: .5, lado: .235 } },
      alma: { altoGrande: .82, caja: [0, .1535, .7993, .8465], cima: .166, cabeza: .445, pie: { x: .53, zoom: 1.36, sube: .2, xGrande: .46, cabe: .743 }, acostado: { hasta: .87, cuerpo: .39, lado: .06 } } },
    body: { palabra: 'Fuerza', em: 3.493, color: '#A3452F', foto: null,
      alma: { caja: [.108, .104, .7253, .896], cima: .116, cabeza: .497, pie: { x: .46, zoom: 1.85, sube: .22 }, acostado: { hasta: .74, cuerpo: .47, lado: .24 } } },
    closet: { palabra: 'Estilo', em: 3.194, color: '#A85860', foto: null,
      alma: { caja: [.3107, .1455, .358, .8545], cima: .156, cabeza: .497, pie: { x: .5, zoom: 1.7, sube: .25 }, acostado: { hasta: .86, cuerpo: .49, lado: .33 } } },
    business: { palabra: 'Negocio', em: 4.198, color: '#1F2E5C', foto: null,
      alma: { caja: [.182, .134, .68, .866], cima: .149, cabeza: .52, pie: { x: .5, zoom: 1.5, sube: .24 }, acostado: { hasta: .9, cuerpo: .52, lado: .23 } } },
    health: { palabra: 'Salud', em: 2.957, color: '#2F6F92', foto: null,
      alma: { caja: [.188, .1475, .6213, .8525], cima: .163, cabeza: .49, pie: { x: .42, zoom: 1.5, sube: .2 }, acostado: { hasta: .88, cuerpo: .5, lado: .22 } } },
    mindfulness: { palabra: 'Calma', em: 3.211, color: '#5F7358', foto: null,
      alma: { caja: [.1393, .2145, .7093, .7855], cima: .226, cabeza: .503, pie: { x: .42, zoom: 1.4, sube: .2 }, acostado: { hasta: .99, cuerpo: .5, lado: .22 } } },
    fe: { palabra: 'Fe', em: 1.103, color: '#8F6420', foto: null,
      alma: { caja: [.1587, .179, .7927, .821], cima: .192, cabeza: .475, pie: { x: .475, zoom: 1.4, sube: .72, abre: .44 }, acostado: { hasta: .95, cuerpo: .47, lado: .2 } } }
  };
  var PAPEL = '#F3EDE1';   // el papel de las fotos de Alma: se funde con el fondo de la página por abajo
  /* .7615: alto de una mayúscula · 1.2 de renglón: la base queda a .9805 del alto de la caja de la palabra */
  var CSS =
    '.pt-portada{--mi:max(9px,env(safe-area-inset-left,0px));--md:max(9px,env(safe-area-inset-right,0px));--punto:4.6px;position:relative;container-type:inline-size;overflow:hidden;color:var(--c)}' +
    '.pt-portada>div{position:relative;height:100%}' +
    '.pt-palabra{position:relative;margin:0;padding:0;width:max-content;font:700 var(--fs)/1.2 var(--letra-portada,var(--letra-rotulo,sans-serif));letter-spacing:-.018em;text-transform:uppercase;white-space:nowrap;color:var(--c);' +
      'background:radial-gradient(circle at 25% 25%,rgba(250,250,250,.2) 0 20%,transparent 27%) 0 0/var(--punto) var(--punto),radial-gradient(circle at 75% 75%,rgba(250,250,250,.2) 0 20%,transparent 27%) 0 0/var(--punto) var(--punto),var(--c);' +
      '-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:pt-sube .9s cubic-bezier(.16,.9,.24,1) 1}' +
    '@keyframes pt-sube{from{opacity:0;transform:translate3d(0,34%,0)}30%{opacity:1}to{opacity:1;transform:none}}' +
    '.pt-sola .pt-capa{display:none}.pt-sola{--fs:min(calc((100cqw - var(--mi) - var(--md))/var(--em)),30svh)}.pt-sola .pt-palabra{margin:0 auto}' +
    /* De pie: la palabra a lo ancho y la foto debajo, que la tapa un poco. --base es donde se apoya la palabra; --an, la coronilla. */
    '.pt-foto{--a:var(--ap);--px:var(--pv);--ab:var(--abre);--alto:max(calc(var(--a)*100svh),330px);--techo:calc(env(safe-area-inset-top,0px) + 62px);--fs:min(calc((100cqw - var(--mi) - var(--md))/(var(--em) + var(--ab))),calc(var(--alto)*var(--k)/.7615));--cap:calc(var(--fs)*.7615);' +
      '--libre:clamp(0px,calc(var(--alto) - var(--techo) - var(--cap)*(1 - var(--s)) - (1 - var(--cy))*var(--r)*100cqw/var(--cabe)),calc(var(--alto)*.1));--base:calc(var(--techo) + var(--cap) + var(--libre));--an:calc(var(--base) - var(--cap)*var(--s));' +
      '--iw:max(calc(100cqw*var(--z)),calc((var(--alto) - var(--an))/((var(--fin) - var(--cy))*var(--r))),calc(103cqw*var(--px)/var(--cx)),calc(103cqw*(1 - var(--px))/(1 - var(--cx))));--x:calc(100cqw*var(--px) - var(--iw)*var(--cx));--y:calc(var(--an) - var(--iw)*var(--r)*var(--cy))}' +
    '.pt-foto>div{height:var(--alto);background:var(--pap);-webkit-mask-image:linear-gradient(#000 87%,transparent 99%);mask-image:linear-gradient(#000 87%,transparent 99%)}' +
    '.pt-foto .pt-palabra{position:absolute;left:calc((100cqw + var(--mi) - var(--md) - var(--fs)*(var(--em) + var(--ab)))/2);top:calc(var(--base) - var(--fs)*.9805)}.pt-foto .pt-palabra span{margin-right:calc(var(--ab)*1em)}' +
    '.pt-capa{position:absolute;display:block;max-width:none;pointer-events:none;left:calc(var(--x) + var(--iw)*var(--l));top:calc(var(--y) + var(--iw)*var(--r)*var(--t));width:calc(var(--iw)*var(--w));height:calc(var(--iw)*var(--r)*var(--h))}' +
    '@media (min-width:700px){.pt-portada{--punto:7.5px;--mi:max(20px,env(safe-area-inset-left,0px));--md:max(20px,env(safe-area-inset-right,0px))}.pt-foto{--px:var(--pg);--a:var(--ag);--techo:calc(env(safe-area-inset-top,0px) + 76px)}}' +
    /* Acostado: la palabra a un lado y la foto al otro, con la coronilla y lo importante a la vista. */
    '@media (orientation:landscape){.pt-foto{--ab:0;--alto:max(calc(var(--al)*100svh),212px);--iw:calc(var(--alto)*.9/((var(--hh) - var(--cy))*var(--r)));--x:calc(max(74cqw,100cqw - (1 - var(--hc))*var(--iw)) - var(--hc)*var(--iw));--y:min(0px,calc(var(--alto)*.1 - var(--iw)*var(--r)*var(--cy)));' +
        '--lugar:calc(var(--x) + var(--iw)*var(--hl) + 1.2cqw - var(--mi));--fs:min(calc(var(--lugar)/var(--em)),calc(var(--alto)*.62/.7615),calc((var(--alto)*.9 - var(--techo))/.7615));--base:max(calc(var(--alto)*.53 + var(--cap)/2),calc(var(--techo) + var(--cap)))}' +
      '.pt-foto .pt-palabra{left:calc(var(--mi) + (var(--lugar) - var(--fs)*var(--em))/2)}' +
      '.pt-funde .pt-fondo{-webkit-mask-image:linear-gradient(90deg,transparent 3%,#000 34%);mask-image:linear-gradient(90deg,transparent 3%,#000 34%)}}' +
    '@media (orientation:landscape) and (max-height:560px){.pt-portada{--punto:4.6px}.pt-foto{--techo:calc(env(safe-area-inset-top,0px) + 56px)}}' +
    '@media (prefers-reduced-motion:reduce){.pt-palabra{animation:none}}' +
    '@media (forced-colors:active){.pt-palabra{background:none;-webkit-text-fill-color:currentColor}}';

  function estilo() {
    if (!d || !d.head || d.getElementById('pt-portada-css')) return;
    var s = d.createElement('style'); s.id = 'pt-portada-css'; s.textContent = CSS; d.head.appendChild(s);
  }
  function estiloCaja(c) { return '--l:' + c[0] + ';--t:' + c[1] + ';--w:' + c[2] + ';--h:' + c[3]; }
  /* La portada, lista para poner en la página. La foto es adorno (alt vacío): quien escucha la pantalla oye la palabra una vez. */
  function html(id, o) {
    var s = SECCIONES[id]; if (!s) return '';
    o = o || {}; estilo();
    var n = o.nivel || 2, suya = !!(o.archivos && o.archivos.fondo && o.archivos.recorte), f = suya ? s.alma : s.foto, a = suya ? o.archivos : f;
    var v = '--c:' + s.color + ';--em:' + s.em;
    if (!f) return '<div class="pt-portada pt-sola" style="' + v + '"><div><h' + n + ' class="pt-palabra">' + s.palabra + '</h' + n + '></div></div>';
    var base = o.base || '../assets/portadas/', p = f.pie, h = f.acostado;
    var de = function (x) { return String((/^(?:blob:|data:|https?:|\/)/.test(x) ? '' : base) + x).replace(/[&"<>]/g, function (q) { return '&#' + q.charCodeAt(0) + ';'; }); };
    var falla = ' alt="" draggable="false" decoding="async" onerror="this.closest(\'.pt-portada\').className=\'pt-portada pt-sola\'"';
    v += ';--r:' + (f.r || 1.3333) + ';--ap:' + (f.alto || .66) + ';--al:' + (f.alto ? .54 : .66) + ';--ag:' + (f.altoGrande || .74) + ';--fin:' + (f.fin || 1) + ';--cy:' + f.cima + ';--cx:' + f.cabeza + ';--pv:' + p.x + ';--pg:' + (p.xGrande || p.x) +
      ';--z:' + (p.cabe ? 0 : p.zoom) + ';--s:' + p.sube + ';--cabe:' + (p.cabe || .001) + ';--abre:' + (p.abre || 0) + ';--k:' + (p.abre ? .55 : .24) + ';--hh:' + h.hasta + ';--hc:' + h.cuerpo + ';--hl:' + h.lado + ';--pap:' + (suya ? PAPEL : 'none');
    return '<div class="pt-portada pt-foto' + (a.fondoAcostado ? '' : ' pt-funde') + '" style="' + v + '"><div><picture>' +
      (a.fondoAcostado ? '<source media="(orientation:landscape)" srcset="' + de(a.fondoAcostado) + '">' : '') +
      '<img class="pt-capa pt-fondo" fetchpriority="high"' + falla + ' style="' + estiloCaja(f.cajaFondo || [0, 0, 1, 1]) + '" src="' + de(a.fondo) + '"></picture>' +
      '<h' + n + ' class="pt-palabra"' + (p.abre ? ' aria-label="' + s.palabra + '"><span>' + s.palabra.charAt(0) + '</span>' + s.palabra.slice(1) : '>' + s.palabra) + '</h' + n + '>' +
      '<img class="pt-capa pt-sujeto"' + falla + ' style="' + estiloCaja(f.caja) + '" src="' + de(a.recorte) + '"></div></div>';
  }
  w.SAPortada = { html: html, SECCIONES: SECCIONES };
})(window);
