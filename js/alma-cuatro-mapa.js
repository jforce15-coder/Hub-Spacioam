/* El Mapa del Coordinador: cómo se ven Los 4 trabajando (Juan, 14-dic-2026: eligió «C · Carril» en la prueba
   pjmxmayhmb134; 17-dic-2026: «que se mire el coordinador como destello, que se mire cómo le manda información a uno de los
   buscadores o al navegador… eso tiene que ser visual»). Tal cual el prototipo elegido:
   · el Coordinador arriba, un destello naranja que flota; a su lado, sus pasos y decisiones, que se van dibujando en vivo
     (leyó el pedido → el plan → a quién le dio cada parte);
   · tres filas en orden, Buscador (1), Navegador (2) y Revisor (3), cada una con sus 4 pantallas (las partes del plan de
     ese rol: lista ✓, trabajando ●, en cola o «Te toca»);
   · destellos naranjas chicos que salen del Coordinador hacia la fila que recibe una parte, y verdes o azules que pasan del
     Buscador al Navegador y del Navegador al Revisor cuando una parte termina: se nota quién le manda a quién;
   · lo que Alma les pasa (el correo, lo que Juan sabe: Decisión 080) baja como un destello de Alma al Coordinador;
   · cuando necesita a Juan, una banda arriba de todo con una frase simple y «Ir a esa pantalla».
   Los datos son los reales: la vista de «sesiones» (apps-script/sesiones.js) con su campo mapa (cuatroMapa_,
   apps-script/cuatro.js). Los destellos salen de comparar una vista con la anterior; mientras alguien trabaja, un destello
   tenue cada tanto le recuerda a quién coordina. Como mucho 3 caminos con destellos a la vez y nunca dos tandas en menos
   de 1 s; un solo bucle de cuadros, y solo mientras vuela un destello; el flotar es una animación del navegador. Con
   «reducir movimiento», un punto quieto en cada camino con trabajo y la fila que recibe se marca sin moverse. Los colores,
   de su única fuente (js/alma-cuatro-colores.js: var(--cuatro-…)). La misma pantalla en la app (alma-app
   SesionesCarrilVista.swift, con las mismas reglas en SesionesReglas.pantallas). Decisión 079 (docs/decisiones/079-mapa-del-coordinador.md)
   Uso: var m = AlmaCuatroMapa.montar(elemento, { abrir: function (rol, i, desde) {…} }); m.pintar(vista); */
(function (w) {
  'use strict';
  var ORDEN = ['buscador', 'navegador', 'revisor'];
  var NOMBRE = { coordinador: 'Coordinador', buscador: 'Buscador', navegador: 'Navegador', revisor: 'Revisor' };
  var TINTE = { coordinador: 'naranja', buscador: 'verde', navegador: 'azul', revisor: 'amarillo' };
  var APARATO = { ipad: 'iPad', iphone: 'iPhone', safari: 'Safari' };

  /* ── Las reglas (sin pantalla; las prueba .github/cuatro-mapa.js y las repite la app en SesionesReglas.pantallas) ── */
  function sinPunto(t) { t = String(t == null ? '' : t).trim(); while (/\.$/.test(t)) t = t.slice(0, -1); return t; }
  function agente(v, rol) { return ((v && v.agentes) || []).filter(function (a) { return a.rol === rol; })[0] || null; }
  /* ¿Necesita a Juan? → la frase simple, o '' */
  function necesita(a) {
    if (!a) return '';
    if (a.pide) { var q = sinPunto(a.pide.que); return q ? 'Necesita tu sí: ' + q : 'Necesita tu sí'; }
    if (a.pausa) { var t = sinPunto(a.pausa.aviso); return t ? 'Te toca a ti: ' + t : 'Te toca a ti'; }
    /* El pago dice qué se paga, cuánto y dónde (Juan, 17-dic-2026: «no me dice ni de qué proceso estamos hablando»). */
    if (a.compra && typeof a.compra === 'object') return 'Necesita tu sí para pagar' + pagoDetalle(a.compra);
    if (a.espera === 'pago') return 'Necesita tu sí para pagar';
    if (a.espera === 'aprobacion') return 'Necesita tu sí';
    if (a.espera === 'persona') return 'Espera algo de ti';
    return '';
  }
  /* «: Lámpara · US$ 14 · en tienda.com» (lo mismo que alma-app Los4PantallaReglas.detallePago) */
  function pagoDetalle(c) {
    var m = Number(c.monto) || 0, mon = String(c.moneda || 'USD'), cifra = m === Math.round(m) ? String(m) : m.toFixed(2);
    var p = [sinPunto(c.que), m > 0 ? (mon === 'USD' ? 'US$' : mon) + ' ' + cifra : '', c.sitio ? 'en ' + c.sitio : ''].filter(Boolean);
    return p.length ? ': ' + p.join(' · ') : '';
  }
  var DE_PARTE = { hecha: 'listo', cerrada: 'listo', tomada: 'trabaja', trabada: 'trabaja', libre: 'cola' };
  /* Las 4 pantallas de un rol: [{ sitio, titulo, e: listo|trabaja|cola|toca|vacia, parte }] */
  function pantallas(v, rol) {
    var a = agente(v, rol) || {}, partes = ((v && v.mapa && v.mapa.partes) || []).filter(function (x) { return x.rol === rol; });
    var L = partes.map(function (x, k) { return { sitio: APARATO[x.aparato] || 'Parte ' + (k + 1), titulo: x.que || '', e: DE_PARTE[x.estado] || 'cola', parte: x.id }; });
    var activo = a.estado === 'trabajando' || a.estado === 'durmiendo' || a.estado === 'trabado' || !!a.corriendo;
    if (!L.length) {
      /* sin partes del plan: lo último que hizo (del más viejo al más nuevo) y, si trabaja, lo de ahora */
      var h = (a.hist || []).filter(function (x) { return x && String(x.que || '').trim(); }).slice(0, activo ? 3 : 4).reverse();
      h.forEach(function (x) { L.push({ sitio: String(x.tipo || '').trim() || 'Hecho', titulo: String(x.que).trim(), e: 'listo', parte: '' }); });
      if (activo) L.push({ sitio: a.sitio || APARATO[a.aparato] || 'Ahora', titulo: sinPunto(a.paso) || 'Trabajando', e: 'trabaja', parte: '' });
      else if (a.estado === 'apagado') L.push({ sitio: 'Se apagó', titulo: sinPunto(a.paso), e: 'apagado', parte: '' });
    }
    /* Apagado a medias (cuatro.js): lo que tenía en curso se ve apagado, nunca «Trabajando ahora». */
    if (a.estado === 'apagado') L.forEach(function (x) { if (x.e === 'trabaja') x.e = 'apagado'; });
    /* la ventana de 4: lo primero sin terminar queda a la vista, con lo último que terminó a su izquierda */
    var primero = -1; L.forEach(function (x, k) { if (primero < 0 && x.e !== 'listo') primero = k; });
    var ini = L.length <= 4 ? 0 : Math.max(0, Math.min((primero < 0 ? L.length : primero) - 1, L.length - 4));
    L = L.slice(ini, ini + 4);
    var ahora = -1; L.forEach(function (x, k) { if (ahora < 0 && x.e === 'trabaja') ahora = k; });
    if (ahora >= 0 && a.sitio && L[ahora].parte) L[ahora].sitio = a.sitio;
    if (necesita(a)) {
      var k2 = ahora >= 0 ? ahora : L.length - 1;
      if (k2 < 0) L.push({ sitio: a.sitio || 'Ahora', titulo: sinPunto(a.paso), e: 'toca', parte: '' }); else L[k2].e = 'toca';
    }
    while (L.length < 4) L.push({ sitio: '', titulo: '', e: 'vacia', parte: '' });
    return L;
  }
  /* Lo que dice cada fila bajo su nombre */
  function ahoraDe(a) {
    if (!a) return 'Libre';
    if (a.estado === 'apagado') return sinPunto(a.paso) || 'Se apagó sin terminar';   // apagado a medias (cuatro.js): nunca su último paso como si siguiera
    var n = necesita(a); if (n) return n;
    if (a.estado === 'trabajando' || a.corriendo) return sinPunto(a.paso) || 'Trabajando';
    return { durmiendo: 'Esperando', trabado: 'Trabado', terminado: 'Terminó' }[a.estado] || 'Libre';
  }
  /* Los destellos que tocan al pasar de una vista a otra: [{ k: 'a-c' | 'c-buscador' | 'b-n' | 'n-r', real, rol }] */
  function envios(antes, ahora) {
    var out = [], prev = {}, m0 = antes && antes.mapa, m1 = ahora && ahora.mapa;
    if (!m1) return out;
    var nuevoPedido = !m0 || m0.pedido !== m1.pedido;
    if ((m1.alma || []).length > (nuevoPedido ? 0 : (m0.alma || []).length)) out.push({ k: 'a-c', real: true, rol: 'coordinador' });
    (nuevoPedido ? [] : m0.partes || []).forEach(function (x) { prev[x.id] = x.estado; });
    (m1.partes || []).forEach(function (x) {
      var p = prev[x.id];
      if (ORDEN.indexOf(x.rol) < 0) return;
      if (p == null && (x.estado === 'libre' || x.estado === 'tomada')) out.push({ k: 'c-' + x.rol, real: true, rol: x.rol });
      else if (p === 'libre' && x.estado === 'tomada') out.push({ k: 'c-' + x.rol, real: true, rol: x.rol });
      else if (p && p !== 'hecha' && x.estado === 'hecha') {
        if (x.rol === 'buscador') out.push({ k: 'b-n', real: true, rol: 'navegador' });
        else if (x.rol === 'navegador') out.push({ k: 'n-r', real: true, rol: 'revisor' });
      }
    });
    return out;
  }
  /* El destello del Coordinador: piensa (sin plan), reparte (con plan) o descansa */
  function coordDe(v) {
    var m = v && v.mapa, c = agente(v, 'coordinador') || {};
    if (c.estado === 'apagado') return { t: sinPunto(c.paso) || 'Se apagó sin terminar', piensa: false, quieto: true };   // apagado a medias
    if (!m) return { t: 'Libre', piensa: false, quieto: true };
    if (!m.plan) return { t: m.coord && m.coord.suyo ? 'Pensando el plan' : 'Leyendo el pedido', piensa: true, quieto: false };
    return { t: sinPunto(c.paso && !/^Plan:/.test(c.paso) ? c.paso : '') || 'Reparte el trabajo', piensa: false, quieto: false };
  }

  /* ── La pantalla ── */
  var CSS = [
    '.c4m { position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; padding: 34px 14px 22px; overflow: hidden; border-radius: 22px;',
    '  background: radial-gradient(120% 70% at 50% 0%, color-mix(in srgb, var(--cuatro-naranja) 7%, var(--fondo, white)) 0%, var(--alt, whitesmoke) 55%, color-mix(in srgb, var(--alt, whitesmoke) 94%, black) 100%); }',
    '.c4m-rastros, .c4m-chispas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }',
    '.c4m-rastros path { fill: none; stroke-width: 1.4; stroke-linecap: round; }',
    '.c4m-rastros path.ins { stroke: var(--cuatro-claro-naranja); opacity: .34; stroke-dasharray: 2 5; }',
    '.c4m-rastros path.inf { opacity: .38; stroke-dasharray: 6 5; }',
    '.c4m-rastros path.alm { stroke: var(--acento, coral); opacity: .3; stroke-dasharray: 1 4; }',
    '.c4m-chispas { z-index: 4; overflow: hidden; }',
    '.c4m-ch { position: absolute; left: 0; top: 0; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%; background: var(--c); opacity: 0; visibility: hidden;',
    '  box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 22%, transparent), 0 0 8px var(--c); }',
    '.c4m-ch.on { visibility: visible; }',
    '.c4m-ley { position: absolute; left: 14px; top: 9px; display: flex; gap: 12px; font-size: 10.5px; color: var(--tenue, dimgray); z-index: 2; pointer-events: none; }',
    '.c4m-ley span { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }',
    '.c4m-ley i { width: 14px; height: 0; border-top: 1.6px dotted var(--cuatro-claro-naranja); }',
    '.c4m-ley i.inf { border-top: 1.6px dashed var(--cuatro-claro-verde); }',
    '.c4m-alma { position: absolute; top: 6px; left: 50%; transform: translateX(-50%); z-index: 3; display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px 3px 4px; border-radius: 999px;',
    '  background: var(--fondo, white); box-shadow: 0 1px 4px rgba(0,0,0,.08); font: 600 10.5px Montserrat, sans-serif; color: var(--suave, dimgray); }',
    '.c4m-alma i { width: 14px; height: 14px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, var(--fondo, white), var(--acento, coral)); }',
    '.c4m-alma.recibe-a { animation: c4m-recibe-a .7s ease-out; }',
    '@keyframes c4m-recibe-a { 30% { box-shadow: 0 0 0 4px color-mix(in srgb, var(--acento, coral) 30%, transparent); } }',
    /* el Coordinador y sus decisiones */
    '.c4m-arriba { position: relative; flex: none; display: flex; justify-content: center; align-items: flex-start; gap: 18px; z-index: 3; margin-top: 10px; }',
    '.c4m-coord { flex: none; display: flex; flex-direction: column; align-items: center; text-align: center; border: 0; background: none; padding: 0; cursor: pointer; font: inherit; color: inherit; }',
    '.c4m-ancla { position: relative; width: 66px; height: 66px; }',
    '.c4m-dest { position: absolute; inset: 0; animation: c4m-flota 4.8s ease-in-out infinite; }',
    '.c4m-brillo { position: absolute; inset: -26px; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--cuatro-naranja) 55%, transparent) 0%, color-mix(in srgb, var(--cuatro-naranja) 18%, transparent) 40%, transparent 70%); animation: c4m-respira 3s ease-in-out infinite; }',
    '.c4m-dest svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }',
    '.c4m-arriba.piensa .c4m-brillo { animation-duration: 1.4s; }',
    '.c4m-arriba.quieto .c4m-dest, .c4m-arriba.quieto .c4m-brillo { animation: none; opacity: .55; }',
    '.c4m-arriba.decide .c4m-brillo { animation: c4m-decide .9s ease-out; }',
    '@keyframes c4m-flota { 0%, 100% { transform: translateY(-4px) rotate(-5deg); } 50% { transform: translateY(4px) rotate(5deg); } }',
    '@keyframes c4m-respira { 0%, 100% { transform: scale(.94); } 50% { transform: scale(1.06); } }',
    '@keyframes c4m-decide { 0% { transform: scale(1); } 35% { transform: scale(1.45); } 100% { transform: scale(1); } }',
    '.c4m-coord b { margin-top: 4px; font: 600 13px/1.2 Montserrat, -apple-system, sans-serif; color: var(--cuatro-claro-naranja); }',
    '.c4m-coord small { max-width: 210px; font-size: 10.5px; color: var(--tenue, dimgray); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.c4m-dec { list-style: none; margin: 8px 0 0; padding: 0; width: min(300px, 40%); display: flex; flex-direction: column; gap: 3px; font-size: 11px; color: var(--suave, dimgray); }',
    '.c4m-dec:empty { display: none; }',
    '.c4m-dec li { position: relative; padding-left: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; animation: c4m-entra .5s cubic-bezier(.23,1,.32,1) both; }',
    '.c4m-dec li::before { content: ""; position: absolute; left: 2px; top: .55em; width: 5px; height: 5px; border-radius: 50%; background: var(--d, var(--cuatro-naranja)); }',
    '.c4m-dec li.ult { color: var(--tinta, black); font-weight: 600; }',
    '@keyframes c4m-entra { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: none; } }',
    '.c4m-hueco { flex: 0 1 90px; min-height: 18px; }',
    /* las 3 filas */
    '.c4m-roles { position: relative; flex: 0 1 520px; min-height: 0; z-index: 3; display: flex; flex-direction: column; gap: 10px; margin: 0 26px; }',
    '.c4m-rol { --col: gray; --marca: gray; position: relative; flex: 1 1 0; min-height: 0; display: flex; gap: 10px; padding: 8px; background: var(--fondo, white); border: 1px solid color-mix(in srgb, var(--tinta, black) 9%, transparent); border-radius: 16px; }',
    '.c4m-rol[data-r="buscador"] { --col: var(--cuatro-verde); --marca: var(--cuatro-claro-verde); }',
    '.c4m-rol[data-r="navegador"] { --col: var(--cuatro-azul); --marca: var(--cuatro-claro-azul); }',
    '.c4m-rol[data-r="revisor"] { --col: var(--cuatro-amarillo); --marca: var(--cuatro-claro-amarillo); }',
    '.c4m-rol::after { content: ""; position: absolute; inset: -3px; border-radius: 18px; border: 2px solid var(--marca); opacity: 0; pointer-events: none; }',
    '.c4m-rol.recibe::after { animation: c4m-recibe .7s ease-out; }',
    '.c4m-rol.recibe-quieto::after { opacity: .5; }',
    '@keyframes c4m-recibe { 0% { opacity: 0; } 25% { opacity: .6; } 100% { opacity: 0; } }',
    '.c4m-rcab { width: clamp(76px, 17%, 160px); flex: none; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 4px; min-width: 0; }',
    '.c4m-num { width: 24px; height: 24px; flex: none; border-radius: 50%; display: grid; place-items: center; background: color-mix(in srgb, var(--col) 22%, var(--fondo, white)); color: var(--tinta, black); font: 700 12px Montserrat, sans-serif; box-shadow: inset 0 0 0 1.5px var(--marca); }',
    '.c4m-rn { min-width: 0; width: 100%; }',
    '.c4m-rn b { display: block; font: 600 13.5px/1.2 Montserrat, sans-serif; }',
    '.c4m-rn small { font-size: 11px; color: var(--tenue, dimgray); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }',
    '.c4m-rol.toca .c4m-rn small { color: var(--acento-t, sienna); font-weight: 600; }',
    '.c4m-pants { flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }',
    /* una pantalla */
    '.c4m-mini { position: relative; min-width: 0; min-height: 0; padding: 0; display: flex; flex-direction: column; text-align: left; background: var(--fondo, white); border: 1px solid color-mix(in srgb, var(--tinta, black) 11%, transparent); border-radius: 10px; overflow: hidden; cursor: pointer; font: inherit; color: inherit;',
    '  transition: transform .38s cubic-bezier(.23,1,.32,1), box-shadow .2s; }',
    '.c4m-mini:active { transform: scale(.97); }',
    '.c4m-mb { flex: none; height: 17px; display: flex; align-items: center; gap: 4px; padding: 0 6px; background: var(--alt, whitesmoke); border-bottom: 1px solid var(--linea, gainsboro); font: 600 9.5px Montserrat, sans-serif; color: var(--suave, dimgray); }',
    '.c4m-mb i { width: 5px; height: 5px; flex: none; border-radius: 50%; background: var(--marca); }',
    '.c4m-mb em { font-style: normal; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.c4m-mc { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 4px; padding: 6px; }',
    '.c4m-mi { flex: 1; min-height: 6px; border-radius: 5px; background: color-mix(in srgb, var(--col) 18%, var(--fondo, white)); }',
    '.c4m-ml { flex: none; height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--tinta, black) 7%, transparent); }',
    '.c4m-ml.c { width: 62%; }',
    '.c4m-mt { flex: none; padding: 0 6px 6px; font: 600 10.5px/1.25 Montserrat, sans-serif; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }',
    '.c4m-me { position: absolute; top: 22px; right: 5px; }',
    '.c4m-mini[data-e="trabaja"] .c4m-me { width: 9px; height: 9px; border-radius: 50%; background: var(--marca); }',
    '.c4m-mini[data-e="trabaja"] .c4m-me::after { content: ""; position: absolute; inset: 0; border-radius: 50%; background: var(--marca); animation: c4m-late 1.6s ease-out infinite; }',
    '@keyframes c4m-late { from { transform: scale(.8); opacity: .8; } to { transform: scale(2.2); opacity: 0; } }',
    '.c4m-mini[data-e="listo"] .c4m-me { width: 14px; height: 14px; border-radius: 50%; background: var(--ok-f, honeydew); color: var(--ok, seagreen); display: grid; place-items: center; font: 700 9px Montserrat, sans-serif; }',
    '.c4m-mini[data-e="listo"] .c4m-me::before { content: "✓"; }',
    '.c4m-mini[data-e="cola"] .c4m-mc, .c4m-mini[data-e="cola"] .c4m-mt { opacity: .5; }',
    '.c4m-mini[data-e="vacia"] { background: transparent; border-style: dashed; cursor: default; }',
    '.c4m-mini[data-e="vacia"] > * { visibility: hidden; }',
    '.c4m-mini[data-e="toca"] { border: 2px solid var(--acento, darkorange); box-shadow: 0 0 0 3px var(--acento-f, seashell); }',
    '.c4m-mini[data-e="toca"] .c4m-me { top: 21px; padding: 1px 6px; border-radius: 999px; background: var(--acento, darkorange); color: white; font: 700 8.5px Montserrat, sans-serif; white-space: nowrap; }',
    '.c4m-mini[data-e="toca"] .c4m-me::before { content: "Te toca"; }',
    '.c4m-mini[data-e="apagado"] { border: 1.5px dashed var(--acento, darkorange); }',
    '.c4m-mini[data-e="apagado"] .c4m-me { top: 21px; padding: 1px 6px; border-radius: 999px; background: var(--acento-f, seashell); color: var(--acento-t, saddlebrown); font: 700 8.5px Montserrat, sans-serif; white-space: nowrap; }',
    '.c4m-mini[data-e="apagado"] .c4m-me::before { content: "Se apagó"; }',
    /* la banda: cuando necesita a Juan */
    '.c4m-pop { position: absolute; z-index: 25; left: 10px; right: 10px; top: 10px; padding: 12px 14px; border-radius: 18px; border: 2px solid var(--acento, darkorange); background: var(--fondo, white);',
    '  box-shadow: 0 10px 30px color-mix(in srgb, var(--acento, darkorange) 22%, transparent); display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 12px; align-items: center;',
    '  visibility: hidden; opacity: 0; transform: translateY(-130%); transition: transform .36s cubic-bezier(.23,1,.32,1), opacity .2s, visibility 0s .36s; }',
    '.c4m-pop.on { visibility: visible; opacity: 1; transform: none; transition: transform .36s cubic-bezier(.23,1,.32,1), opacity .2s; }',
    '.c4m-pop::after { content: ""; position: absolute; inset: -2px; border-radius: 18px; border: 2px solid var(--acento, darkorange); opacity: 0; pointer-events: none; }',
    '.c4m-pop.on::after { animation: c4m-banda 1.8s ease-out infinite; }',
    '@keyframes c4m-banda { 0% { transform: scale(1); opacity: .7; } 100% { transform: scale(1.04, 1.25); opacity: 0; } }',
    '.c4m-pchip { display: inline-flex; align-items: center; gap: 7px; font: 600 11.5px Montserrat, sans-serif; color: var(--suave, dimgray); }',
    '.c4m-pchip i { width: 11px; height: 11px; border-radius: 50%; background: var(--col); box-shadow: inset 0 0 0 1px rgba(0,0,0,.2); }',
    '.c4m-ptxt { margin: 3px 0 0; font: 700 15px/1.3 Montserrat, sans-serif; text-wrap: balance; }',
    '.c4m-pbts { grid-column: 2; grid-row: 1 / span 2; display: flex; flex-direction: column; gap: 6px; }',
    '.c4m-pbts button { min-height: 38px; padding: 0 16px; border-radius: 999px; font: 700 13px Montserrat, sans-serif; cursor: pointer; }',
    '.c4m-ir { border: 0; background: var(--acento-t, saddlebrown); color: white; }',
    '.c4m-luego { border: 1px solid color-mix(in srgb, var(--tinta, black) 14%, transparent); background: var(--fondo, white); color: var(--suave, dimgray); }',
    '.c4m-vacio { position: absolute; left: 50%; bottom: 8px; width: max-content; max-width: 90%; transform: translateX(-50%); text-align: center; font-size: 11.5px; color: var(--tinta, black); z-index: 3; }',
    '@media (max-width: 599px) {',
    '  .c4m { padding: 32px 8px 26px; }',
    '  .c4m-ley { left: 8px; top: 8px; gap: 8px; font-size: 9.5px; }',
    '  .c4m-alma { left: auto; right: 8px; transform: none; }',
    '  .c4m-ancla { width: 50px; height: 50px; }',
    '  .c4m-arriba { flex-direction: column; align-items: center; gap: 0; }',
    '  .c4m-coord b { font-size: 12px; }',
    '  .c4m-dec { width: auto; max-width: 92%; margin-top: 4px; align-items: center; }',
    '  .c4m-dec li { display: none; }',
    '  .c4m-dec li.ult { display: block; }',
    '  .c4m-roles { margin: 0 18px; gap: 7px; }',
    '  .c4m-rol { gap: 6px; padding: 6px; }',
    '  .c4m-rcab { width: 64px; }',
    '  .c4m-rn b { font-size: 12px; }',
    '  .c4m-rn small { font-size: 10px; }',
    '  .c4m-pants { gap: 4px; }',
    '  .c4m-num { width: 22px; height: 22px; font-size: 11px; }',
    '  .c4m-mt { display: none; }',
    '  .c4m-mb { padding: 0 4px; font-size: 8px; height: 14px; }',
    '  .c4m-mc { padding: 4px; gap: 3px; }',
    '  .c4m-me { top: 17px; right: 3px; }',
    '  .c4m-mini[data-e="toca"] .c4m-me { font-size: 7.5px; padding: 1px 4px; }',
    '  .c4m-pop { grid-template-columns: 1fr; }',
    '  .c4m-pbts { grid-column: 1; grid-row: auto; flex-direction: row; margin-top: 8px; }',
    '}',
    '@media (prefers-reduced-motion: reduce) {',
    '  .c4m-dest, .c4m-brillo, .c4m-dec li, .c4m-mini[data-e="trabaja"] .c4m-me::after, .c4m-pop.on::after, .c4m-rol.recibe::after, .c4m-arriba.decide .c4m-brillo, .c4m-alma.recibe-a { animation: none !important; }',
    '  .c4m-mini, .c4m-pop, .c4m-pop.on { transition: none !important; }',
    '}'
  ].join('\n');
  var ESTRELLA = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><defs><linearGradient id="c4m-gd" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="var(--cuatro-nucleo-naranja)"/><stop offset=".5" stop-color="var(--cuatro-naranja)"/><stop offset="1" stop-color="var(--cuatro-halo-naranja)"/></linearGradient></defs>' +
    '<path d="M0,-44 C5,-8 8,-5 44,0 C8,5 5,8 0,44 C-5,8 -8,5 -44,0 C-8,-5 -5,-8 0,-44Z" fill="url(#c4m-gd)"/>' +
    '<path d="M30,-38 C31.5,-31 32,-30.5 38,-30 C32,-29.5 31.5,-29 30,-22 C28.5,-29 28,-29.5 22,-30 C28,-30.5 28.5,-31 30,-38Z" fill="var(--cuatro-naranja)"/></svg>';

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function f(p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }
  function color(rol) { return 'var(--cuatro-' + TINTE[rol] + ')'; }

  function montar(raiz, opc) {
    opc = opc || {};
    if (!document.getElementById('c4m-css')) { var st = el('style'); st.id = 'c4m-css'; st.textContent = CSS; document.head.appendChild(st); }
    var QUIETO = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var lienzo = el('div', 'c4m'); lienzo.setAttribute('role', 'group'); lienzo.setAttribute('aria-label', 'Mapa del Coordinador');
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'c4m-rastros'); svg.setAttribute('aria-hidden', 'true'); lienzo.appendChild(svg);
    var ley = el('div', 'c4m-ley'); ley.setAttribute('aria-hidden', 'true');
    var l1 = el('span'); l1.appendChild(el('i')); l1.appendChild(document.createTextNode('Instrucción'));
    var l2 = el('span'); l2.appendChild(el('i', 'inf')); l2.appendChild(document.createTextNode('Información'));
    ley.appendChild(l1); ley.appendChild(l2); lienzo.appendChild(ley);
    var alma = el('span', 'c4m-alma'); alma.appendChild(el('i')); alma.appendChild(document.createTextNode('Alma')); alma.title = 'Lo que Alma les pasa (el correo, lo que Juan sabe)'; lienzo.appendChild(alma);
    /* arriba: el destello y sus decisiones */
    var arriba = el('div', 'c4m-arriba'), coord = el('button', 'c4m-coord'); coord.type = 'button';
    var ancla = el('span', 'c4m-ancla'), dest = el('span', 'c4m-dest'); dest.appendChild(el('span', 'c4m-brillo')); dest.insertAdjacentHTML('beforeend', ESTRELLA); ancla.appendChild(dest);
    coord.appendChild(ancla); coord.appendChild(el('b', null, 'Coordinador')); var csub = el('small', null, ''); coord.appendChild(csub);
    coord.addEventListener('click', function () { if (opc.abrir) opc.abrir('coordinador', 0, coord); });
    var dec = el('ol', 'c4m-dec'); dec.setAttribute('aria-label', 'Lo que decidió el Coordinador');
    arriba.appendChild(coord); arriba.appendChild(dec); lienzo.appendChild(arriba);
    lienzo.appendChild(el('div', 'c4m-hueco'));
    var roles = el('div', 'c4m-roles'), NODOS = {};
    ORDEN.forEach(function (r, n) {
      var rol = el('div', 'c4m-rol'); rol.dataset.r = r;
      var cab = el('div', 'c4m-rcab'); cab.appendChild(el('span', 'c4m-num', String(n + 1)));
      var rn = el('div', 'c4m-rn'); rn.appendChild(el('b', null, NOMBRE[r])); var sm = el('small', null, 'Libre'); rn.appendChild(sm); cab.appendChild(rn); rol.appendChild(cab);
      var ps = el('div', 'c4m-pants'), minis = [];
      for (var i = 0; i < 4; i++) (function (i) {
        var b = el('button', 'c4m-mini'); b.type = 'button'; b.dataset.e = 'vacia';
        var mb = el('span', 'c4m-mb'); mb.appendChild(el('i')); var em = el('em'); mb.appendChild(em); b.appendChild(mb);
        var mc = el('span', 'c4m-mc'); mc.appendChild(el('span', 'c4m-mi')); mc.appendChild(el('span', 'c4m-ml')); mc.appendChild(el('span', 'c4m-ml c')); b.appendChild(mc);
        var mt = el('span', 'c4m-mt'); b.appendChild(mt); b.appendChild(el('span', 'c4m-me'));
        b.addEventListener('click', function () { if (b.dataset.e !== 'vacia' && opc.abrir) opc.abrir(r, i, b); });
        ps.appendChild(b); minis.push({ b: b, em: em, mt: mt });
      })(i);
      rol.appendChild(ps); roles.appendChild(rol);
      NODOS[r] = { rol: rol, sm: sm, minis: minis };
    });
    lienzo.appendChild(roles);
    var chispas = el('div', 'c4m-chispas'); chispas.setAttribute('aria-hidden', 'true'); lienzo.appendChild(chispas);
    var vacio = el('div', 'c4m-vacio', ''); lienzo.appendChild(vacio);
    /* la banda de arriba */
    var pop = el('div', 'c4m-pop'); pop.setAttribute('role', 'alertdialog'); pop.setAttribute('aria-live', 'assertive'); pop.setAttribute('aria-label', 'Te necesita');
    var pd = el('div'), pchip = el('span', 'c4m-pchip'); pchip.appendChild(el('i')); var pnom = el('span'); pchip.appendChild(pnom); pd.appendChild(pchip);
    var ptxt = el('p', 'c4m-ptxt'); pd.appendChild(ptxt); pop.appendChild(pd);
    var pbts = el('div', 'c4m-pbts'), ir = el('button', 'c4m-ir', 'Ir a esa pantalla'), luego = el('button', 'c4m-luego', 'Después'); ir.type = luego.type = 'button';
    pbts.appendChild(ir); pbts.appendChild(luego); pop.appendChild(pbts); lienzo.appendChild(pop);
    raiz.appendChild(lienzo);

    var E = { v: null, pide: null, callado: '', decVistas: '' }, RUTAS = {}, POOL = [], VIVAS = [], COLA = [], ultTanda = -1e9, corriendo = false;
    for (var q = 0; q < 6; q++) { var c = el('i', 'c4m-ch'); chispas.appendChild(c); POOL.push(c); }
    function rel(e) { var r = e.getBoundingClientRect(), L = lienzo.getBoundingClientRect(); return { x: r.left - L.left, y: r.top - L.top, w: r.width, h: r.height }; }
    /* Los caminos, como en el prototipo: del destello a cada fila por la izquierda (instrucción), de fila a fila por la
       derecha (información) y de Alma al destello. */
    function trazar() {
      var L = lienzo.getBoundingClientRect(); if (L.width < 10) return;
      var a = rel(ancla), co = rel(coord), al = rel(alma), p0 = { x: a.x + a.w / 2, y: co.y + co.h + 3 }, R = {}, nodo = {};
      ORDEN.forEach(function (r) { nodo[r] = rel(NODOS[r].rol); });
      var alto = nodo.buscador.y - 16;
      ORDEN.forEach(function (r) {
        var n = nodo[r], gx = n.x - 13, my = n.y + n.h / 2;
        var d = 'M' + f(p0) + 'C' + f({ x: p0.x, y: alto }) + ' ' + f({ x: gx, y: alto }) + ' ' + f({ x: gx, y: alto + 34 }) +
          'L' + f({ x: gx, y: Math.max(alto + 34, my - 12) }) + 'Q' + f({ x: gx, y: my }) + ' ' + f({ x: gx + 12, y: my }) + 'L' + f({ x: n.x + 8, y: my });
        R['c-' + r] = { d: d, col: color('coordinador'), tipo: 'ins', a: r };
      });
      [['buscador', 'navegador', 'b-n'], ['navegador', 'revisor', 'n-r']].forEach(function (par) {
        var A = nodo[par[0]], B = nodo[par[1]], gx2 = A.x + A.w + 13, ya = A.y + A.h / 2, yb = B.y + B.h / 2;
        var d = 'M' + f({ x: A.x + A.w, y: ya }) + 'Q' + f({ x: gx2, y: ya }) + ' ' + f({ x: gx2, y: ya + 12 }) + 'L' + f({ x: gx2, y: yb - 12 }) + 'Q' + f({ x: gx2, y: yb }) + ' ' + f({ x: A.x + A.w, y: yb });
        R[par[2]] = { d: d, col: color(par[0]), tipo: 'inf', a: par[1] };
      });
      var pa = { x: al.x + al.w / 2, y: al.y + al.h }, pc = { x: a.x + a.w / 2, y: a.y + 4 };
      R['a-c'] = { d: 'M' + f(pa) + 'C' + f({ x: pa.x, y: (pa.y + pc.y) / 2 }) + ' ' + f({ x: pc.x, y: (pa.y + pc.y) / 2 }) + ' ' + f(pc), col: 'var(--acento, coral)', tipo: 'alm', a: 'coordinador' };
      svg.setAttribute('viewBox', '0 0 ' + L.width.toFixed(0) + ' ' + L.height.toFixed(0));
      var html = '';
      Object.keys(R).forEach(function (k) { html += '<path data-k="' + k + '" class="' + R[k].tipo + '"' + (R[k].tipo === 'inf' ? ' stroke="' + R[k].col + '"' : '') + ' d="' + R[k].d + '"/>'; });
      svg.innerHTML = html;
      Object.keys(R).forEach(function (k) { R[k].el = svg.querySelector('path[data-k="' + k + '"]'); R[k].len = R[k].el.getTotalLength(); });
      RUTAS = R;
      if (QUIETO) quietas();
    }
    function punto(R, t) { return R.el.getPointAtLength(Math.max(0, Math.min(1, t)) * R.len); }
    /* los caminos con trabajo ahora: el Coordinador hacia quien trabaja; de fila a fila si los dos trabajan */
    function activas() {
      var v = E.v, k = [], tr = {};
      ORDEN.forEach(function (r) { var a = agente(v, r); tr[r] = !!(a && (a.estado === 'trabajando' || a.corriendo)); if (tr[r]) k.push('c-' + r); });
      if (tr.buscador && tr.navegador) k.push('b-n');
      if (tr.navegador && tr.revisor) k.push('n-r');
      return k.slice(0, 3);
    }
    /* «reducir movimiento»: un punto quieto en cada camino con trabajo */
    function quietas() {
      POOL.forEach(function (c) { c.classList.remove('on'); c.style.opacity = 0; });
      activas().forEach(function (k, n) { var c = POOL[n], R = RUTAS[k]; if (!c || !R) return; var p = punto(R, .5); c.style.setProperty('--c', R.col); c.classList.add('on'); c.style.opacity = 1; c.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)'; });
    }
    /* Una tanda: 2 destellos por un camino (1 si es el recordatorio tenue). Como mucho 3 caminos a la vez y una tanda por segundo. */
    function emitir(e) { if (QUIETO) return; COLA.push(e); if (COLA.length > 6) COLA.splice(0, COLA.length - 6); arrancar(); }
    function sacar(now) {
      if (!COLA.length || now - ultTanda < 1000) return;
      var enCurso = {}; VIVAS.forEach(function (v) { enCurso[v.k] = 1; });
      if (Object.keys(enCurso).length >= 3) return;
      var e = COLA.shift(), R = RUTAS[e.k]; if (!R) return;
      ultTanda = now;
      var n = e.real ? 2 : 1;
      for (var j = 0; j < n; j++) {
        var c = POOL.filter(function (x) { return !x._viva; })[0]; if (!c) return;
        c._viva = true; c.style.setProperty('--c', R.col);
        VIVAS.push({ c: c, k: e.k, t0: now + j * 160, dur: e.k === 'a-c' ? 900 : 1450, esc: (1 - j * .22) * (e.real ? 1 : .8), tope: e.real ? 1 : .55, avisa: j === n - 1 && e.real });
      }
    }
    function arrancar() { if (QUIETO || corriendo || document.hidden) return; corriendo = true; w.requestAnimationFrame(cuadro); }
    function cuadro(now) {
      if (document.hidden) { corriendo = false; return; }
      sacar(now);
      for (var i = VIVAS.length - 1; i >= 0; i--) {
        var v = VIVAS[i], u = (now - v.t0) / v.dur, R = RUTAS[v.k];
        if (!R || u >= 1) { if (R && v.avisa) llega(R.a); v.c._viva = false; v.c.classList.remove('on'); v.c.style.opacity = 0; VIVAS.splice(i, 1); continue; }
        if (u < 0) continue;
        var e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, p = punto(R, e), op = Math.min(1, u * 6, (1 - u) * 6) * v.tope;
        v.c.classList.add('on'); v.c.style.opacity = op.toFixed(2);
        v.c.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) scale(' + v.esc.toFixed(2) + ')';
      }
      if (VIVAS.length || COLA.length) w.requestAnimationFrame(cuadro); else corriendo = false;
    }
    function llega(r) {
      if (r === 'coordinador') { arriba.classList.remove('decide'); void arriba.offsetWidth; arriba.classList.add('decide'); return; }
      var n = NODOS[r]; if (!n) return; n.rol.classList.remove('recibe'); void n.rol.offsetWidth; n.rol.classList.add('recibe');
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden && (VIVAS.length || COLA.length)) arrancar(); });

    /* El recordatorio tenue: cada ~6 s, mientras alguien trabaja, el Coordinador le manda algo a uno de los que trabajan. */
    var turno = 0;
    var reloj = w.setInterval(function () {
      if (QUIETO || document.hidden || !E.v) return;
      var k = activas(); if (k.length) emitir({ k: k[turno++ % k.length], real: false });
    }, 6200);

    function pintar(v) {
      var antes = E.v; E.v = v || {};
      var m = E.v.mapa, cd = coordDe(E.v);
      arriba.classList.toggle('piensa', cd.piensa); arriba.classList.toggle('quieto', cd.quieto);
      csub.textContent = cd.t;
      /* las decisiones del Coordinador: se dibujan en orden; una nueva enciende el destello */
      var ds = (m && m.decisiones) || [], clave = ds.map(function (d) { return d.t; }).join('|');
      if (clave !== E.decVistas) {
        var viejas = E.decVistas ? E.decVistas.split('|') : [], comun = 0;
        while (comun < viejas.length && comun < ds.length && viejas[comun] === ds[comun].t) comun++;
        dec.textContent = '';
        ds.forEach(function (d, i) {
          var li = el('li', i === ds.length - 1 ? 'ult' : null, d.t);
          if (d.rol && TINTE[d.rol]) li.style.setProperty('--d', color(d.rol)); else if (d.de === 'alma') li.style.setProperty('--d', 'var(--acento, coral)');
          li.style.animationDelay = !antes || i < comun ? '0s' : ((i - comun) * .25).toFixed(2) + 's';
          if (antes && i < comun) li.style.animation = 'none';
          dec.appendChild(li);
        });
        if (antes && ds.length > comun) llega('coordinador');
        E.decVistas = clave;
      }
      /* las filas */
      var pide = null;
      ORDEN.forEach(function (r) {
        var a = agente(E.v, r), n = NODOS[r], P = pantallas(E.v, r), nec = necesita(a);
        n.sm.textContent = ahoraDe(a); n.rol.classList.toggle('toca', !!nec);
        P.forEach(function (x, i) {
          var mi = n.minis[i]; mi.b.dataset.e = x.e; mi.em.textContent = x.sitio; mi.mt.textContent = x.titulo;
          mi.b.disabled = x.e === 'vacia';
          mi.b.setAttribute('aria-label', NOMBRE[r] + ', pantalla ' + (i + 1) + ' de 4' + (x.titulo ? ': ' + x.titulo : '') + ({ listo: ', lista', trabaja: ', trabajando', cola: ', en cola', toca: '. Te toca a ti', apagado: ', se apagó sin terminar' }[x.e] || ''));
          if (x.e === 'toca' && !pide) pide = { r: r, i: i, t: nec };
        });
      });
      vacio.textContent = m ? '' : 'Sin pedido ahora: cuando les pidas algo, aquí ves cómo lo reparten.';
      /* la banda: cuando necesita a Juan (y no la cerró para esto mismo) */
      E.pide = pide;
      if (pide && pide.r + '|' + pide.t !== E.callado) {
        pop.style.setProperty('--col', color(pide.r)); pnom.textContent = NOMBRE[pide.r] + ' · pantalla ' + (pide.i + 1) + ' de 4'; ptxt.textContent = pide.t;
        pop.classList.add('on');
      } else pop.classList.remove('on');
      w.requestAnimationFrame(function () {
        trazar();
        var L = antes ? envios(antes, E.v) : ((m && m.partes) || []).filter(function (x) { return x.estado === 'tomada' && ORDEN.indexOf(x.rol) >= 0; }).map(function (x) { return { k: 'c-' + x.rol, real: true, rol: x.rol }; });
        if (!antes && m && (m.alma || []).length) L.unshift({ k: 'a-c', real: true, rol: 'coordinador' });
        if (QUIETO) {
          ORDEN.forEach(function (r) { NODOS[r].rol.classList.remove('recibe-quieto'); });
          L.forEach(function (e) { if (NODOS[e.rol]) NODOS[e.rol].rol.classList.add('recibe-quieto'); });
          return;
        }
        if (L.some(function (e) { return e.k === 'a-c'; })) { alma.classList.remove('recibe-a'); void alma.offsetWidth; alma.classList.add('recibe-a'); }
        L.slice(0, 6).forEach(emitir);
      });
    }
    ir.addEventListener('click', function () { var p = E.pide; pop.classList.remove('on'); if (p) { E.callado = p.r + '|' + p.t; if (opc.abrir) opc.abrir(p.r, p.i, NODOS[p.r].minis[p.i].b); } });
    luego.addEventListener('click', function () { var p = E.pide; pop.classList.remove('on'); if (p) E.callado = p.r + '|' + p.t; });
    var rt = 0;
    if (w.ResizeObserver) new ResizeObserver(function () { w.cancelAnimationFrame(rt); rt = w.requestAnimationFrame(trazar); }).observe(lienzo);
    else w.addEventListener('resize', function () { w.cancelAnimationFrame(rt); rt = w.requestAnimationFrame(trazar); });
    return { pintar: pintar, pantallas: function (rol) { return pantallas(E.v, rol); }, quitar: function () { w.clearInterval(reloj); if (lienzo.parentNode) lienzo.parentNode.removeChild(lienzo); } };
  }

  w.AlmaCuatroMapa = { montar: montar, pantallas: pantallas, envios: envios, necesita: necesita, ahoraDe: ahoraDe, coordDe: coordDe, orden: ORDEN, nombre: NOMBRE };
})(typeof window !== 'undefined' ? window : this);
