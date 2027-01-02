/* ═══ ENTRADA DE COCINA Y LA RUEDA DEL JOULE (Juan, 29-dic-2026; specs/2026-12-29-cocina-entrada; Decisión 245 (docs/decisiones/245-entrada-de-cocina-y-rueda-del-joule.md)) ═══
   Al abrir Cocina, Alma pregunta «¿Qué quieres cocinar hoy?» según la hora del aparato (desayuno, snack rápido, almuerzo,
   snack o cena: las Comidas del día de Mi cocina) y, abajo, las recetas de la casa de esa comida (js/alma-cocina-recetas.js).
   Lo primero es la Portada con título («Cocina», js/sa-portada.js). Debajo, «Precalentar»: el Joule, sin abrir una receta. «Joule» → Preparar (utensilios y tres pasos) → la Rueda del Joule:
   Juan eligió en el banco «A · Perilla» (29-dic-2026). Se gira alrededor de su centro, cada grado es una muesca con su tic,
   para en 20 y en 99, el número rueda como un odómetro y en el hueco de la perilla está «Encender» / «Apagar», ahí mismo.
   Atajos: 56 (carne rosada), 63 (huevo), 75 (huevo con cáscara) y 93 (escalfador).
   Lo de verdad lo hace la app (alma-app Joule.swift), por el mismo puente que Ajustes del Joule: «iniciar» sin tiempo,
   «temperatura» y «parar». «Apagar» siempre se puede tocar con una cocción en curso: si no le llega al Joule, la app pregunta
   «El Joule no responde. ¿Cerrar la cocción aquí?» y responde la caja del paro forzado de cocina.html (Decisión 243).
   Desde aquí la página no se va al inicio al encender: se queda en la rueda y avisa cuando el agua está lista.
   Un solo bucle: el resorte de la rueda (requestAnimationFrame), vivo solo mientras algo se mueve; el estado del Joule se
   pide cada 5 s solo con la rueda o Preparar a la vista.
   CocinaEntrada.montar(raiz, { joule(m), ajustes(), receta(id), disenar(k), libro(), cambio(), tema(claro) }) · abrir(paso) ·
   cerrar() · abierta() · estado() · joule(e) · comidaDe(fecha) · ATAJOS */
(function (w) {
  'use strict';
  var d = w.document;
  var MIN = 20, MAX = 99, TRAMO = MAX - MIN, ATAJOS = [[56, 'Carne rosada'], [63, 'Huevo'], [75, 'Huevo con cáscara'], [93, 'Escalfador']];
  var PASOS = { entrada: 1, preparar: 1, rueda: 1 };
  var COMIDA_N = { desayuno: 'Desayuno', snack_rapido: 'Snack rápido', almuerzo: 'Almuerzo', snack: 'Snack', cena: 'Cena' };
  var PARA = { desayuno: 'Para el desayuno', snack_rapido: 'Para picar algo', almuerzo: 'Para el almuerzo', snack: 'Para la tarde', cena: 'Para la cena' };
  var RM = false; try { RM = w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var o = {}, raiz = null, ce = null, $ = function (id) { return d.getElementById(id); };
  /* S: lo que se ve · E: lo último que dijo el Joule · M: el motor de la rueda */
  var S = { paso: '', most: 56, comida: '', tTemp: 0, tEstado: 0, tNota: 0, lista: false, desde: null, pidio: '' };
  var E = {}, C = null;
  var M = { val: 56, vel: 0, meta: 56, modo: 'quieto', raf: 0, t: 0, k: 260, agarra: false };
  var lim = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var encaja = function (x) { return lim(Math.round(x), MIN, MAX); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function grados(t) { var m = Math.round(t * 2) / 2; return m % 1 ? Math.floor(m) + ',5' : String(m); }

  /* La comida según la hora del aparato (las Comidas del día de Mi cocina). */
  function comidaDe(f) {
    var h = f.getHours() + f.getMinutes() / 60;
    return h >= 5 && h < 10.5 ? 'desayuno' : h >= 10.5 && h < 12 ? 'snack_rapido' : h >= 12 && h < 16 ? 'almuerzo' : h >= 16 && h < 18.5 ? 'snack' : 'cena';
  }
  function saludo(f) { var h = f.getHours(); return h >= 5 && h < 12 ? 'Buenos días' : h >= 12 && h < 19 ? 'Buenas tardes' : 'Buenas noches'; }

  var CSS =
    '.ce{position:fixed;inset:0;z-index:25;background:var(--bg);color:var(--fg);display:none;font:14px/1.45 Montserrat,-apple-system,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}' +
    '.ce.on{display:block}' +
    ':where(.ce) button{font:inherit;color:inherit;cursor:pointer}' +
    '.ce button:focus-visible,.ce [role="slider"]:focus-visible{outline:2px solid var(--focus-ring,var(--accent));outline-offset:3px}' +
    '.ce-pan{position:absolute;inset:0;display:none;flex-direction:column;padding:calc(env(safe-area-inset-top,0px) + 12px) max(18px,calc(50% - 260px)) calc(env(safe-area-inset-bottom,0px) + 96px);overflow-y:auto;scrollbar-width:none}' +
    '.ce-pan::-webkit-scrollbar{display:none}' +
    '.ce-pan>*{width:100%;flex:none}' +
    '.ce[data-p="entrada"] .ce-pan[data-pan="entrada"],.ce[data-p="preparar"] .ce-pan[data-pan="preparar"],.ce[data-p="rueda"] .ce-pan[data-pan="rueda"]{display:flex;animation:ce-entra .36s cubic-bezier(.22,.61,.36,1)}' +
    '@keyframes ce-entra{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
    '.ce-barra{display:flex;align-items:center;gap:8px;min-height:44px;padding-left:56px}' +
    '.ce-medio{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:4px}.ce-medio b{font:500 17px/1.08 var(--letra-alma,Montserrat,sans-serif)}' +
    '.ce-atras{border:0;background:none;display:inline-flex;align-items:center;gap:3px;min-height:44px;padding:0 8px 0 0;font:600 12px Montserrat,sans-serif;color:var(--fg-muted);justify-self:start}' +
    '.ce-atras svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
    '.ce-ceja{margin:14px 0 0;font:600 10.5px/1.3 var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.18em;text-transform:uppercase;color:var(--attention-text)}' +
    '.ce-preg{margin:8px 0 0;font:500 clamp(26px,8.1vw,35px)/1.08 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em;text-wrap:balance}' +
    '.ce-rot{margin:20px 0 8px;font:600 10.5px/1.3 var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase;color:var(--fg-muted)}' +
    '.ce-hta{display:flex;align-items:center;gap:14px;min-height:84px;padding:12px 16px;text-align:left;border:0;border-radius:20px;background:var(--fg);color:var(--fg-inverse);box-shadow:0 10px 22px -16px rgba(62,63,63,.6);transition:transform .18s cubic-bezier(.22,.61,.36,1)}' +
    '.ce-hta svg{flex:none;width:34px;height:34px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}' +
    '.ce-hta span{display:grid;min-width:0}.ce-hta b{font:500 19px/1.16 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em}' +
    '.ce-hta small{font:500 11px/1.3 Montserrat,sans-serif;opacity:.78}' +
    '.ce-hta small i{display:inline-block;width:6px;height:6px;margin-right:6px;border-radius:50%;background:var(--fg-subtle);vertical-align:1px}' +
    '.ce-hta small i.si{background:var(--color-success-tint)}.ce-hta small i.on{background:var(--accent-neon)}' +
    '.ce-hta::after{content:"";margin-left:auto;width:8px;height:8px;border-right:1.6px solid currentColor;border-top:1.6px solid currentColor;transform:rotate(45deg);opacity:.6}' +
    '.ce-hta:active,.ce-rec:active,.ce-ut:active,.ce-atj:active,.ce-cta:active{transform:scale(.97)}' +
    '.ce-recs{display:grid;gap:8px}' +
    '.ce-rec{display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 12px;text-align:left;border:1px solid var(--divider);border-radius:18px;background:var(--surface);transition:transform .18s cubic-bezier(.22,.61,.36,1)}' +
    '.ce-plato{flex:none;width:44px;height:44px;border-radius:50%;background:var(--bg-alt) center/cover no-repeat;box-shadow:0 1px 3px rgba(62,63,63,.2)}' +
    '.ce-plato.alma{display:grid;place-items:center;background:var(--accent-tint);color:var(--attention-text)}.ce-plato.alma svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}' +
    '.ce-rec span{display:grid;min-width:0}.ce-rec b{font:500 17px/1.16 var(--letra-alma,Montserrat,sans-serif)}.ce-rec small{font:500 11px/1.3 Montserrat,sans-serif;color:var(--fg-muted)}' +
    '.ce-rec::after{content:"";margin-left:auto;flex:none;width:7px;height:7px;border-right:1.5px solid var(--fg-muted);border-top:1.5px solid var(--fg-muted);transform:rotate(45deg);opacity:.6}' +
    '.ce-libro{margin:14px auto 0;width:auto!important;border:0;background:none;min-height:44px;padding:0 12px;font:600 12.5px Montserrat,sans-serif;color:var(--fg-muted);text-decoration:underline;text-underline-offset:3px}' +
    '.ce-uts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:16px}' +
    '.ce-ut{display:flex;align-items:center;gap:9px;min-height:58px;padding:8px 10px;text-align:left;border:1px solid var(--divider);border-radius:16px;background:var(--surface);transition:transform .18s cubic-bezier(.22,.61,.36,1),background-color .18s}' +
    '.ce-ut i{flex:none;width:20px;height:20px;border-radius:50%;border:1.5px solid var(--border);background:var(--surface)}' +
    '.ce-ut[aria-pressed="true"]{background:var(--bg-alt)}.ce-ut[aria-pressed="true"] i{border-color:var(--fg);background:var(--fg)}' +
    '.ce-ut[aria-pressed="true"] i::after{content:"";display:block;width:5px;height:9px;margin:2px auto 0;border:solid var(--fg-inverse);border-width:0 1.6px 1.6px 0;transform:rotate(42deg)}' +
    '.ce-ut span{display:grid;min-width:0}.ce-ut b{font:600 12.5px/1.2 Montserrat,sans-serif}.ce-ut small{font:500 10.5px/1.25 Montserrat,sans-serif;color:var(--fg-muted)}' +
    '.ce-pasos{list-style:none;margin:16px 0 0;padding:0;display:grid;gap:10px;counter-reset:p}' +
    '.ce-pasos li{position:relative;padding-left:34px;font:500 13px/1.45 Montserrat,sans-serif;color:var(--fg-muted);counter-increment:p}' +
    '.ce-pasos li::before{content:counter(p);position:absolute;left:0;top:-1px;width:24px;height:24px;display:grid;place-items:center;border-radius:50%;background:var(--bg-alt);font:400 14px/1 var(--letra-alma,Montserrat,sans-serif);color:var(--fg)}' +
    '.ce-pasos b{color:var(--fg);font-weight:600}' +
    /* La Portada con título (js/sa-portada.js; Decisión 274 (docs/decisiones/274-portada-con-titulo.md)): a todo lo ancho, desde arriba; la casita y el saludo van encima. */
    '.ce-pan[data-pan="entrada"]{padding-top:0;overflow-x:hidden}.ce-pan>.pt-portada{width:100vw;margin:0 calc(50% - 50vw)}.ce-pan>.pt-sola>div{height:auto;padding-top:calc(env(safe-area-inset-top,0px) + 62px - var(--fs)*.232)}' +
    '.ce-pan[data-pan="entrada"]>.ce-barra{position:absolute;z-index:1;top:calc(env(safe-area-inset-top,0px) + 10px);left:0;padding-left:calc(env(safe-area-inset-left,0px) + 68px)}.ce-barra .ce-ceja{margin:0}' +
    '.ce-pan[data-pan="entrada"]>.ce-preg{margin-top:14px}' +
    '.ce-hueco{flex:1 1 14px!important;min-height:14px}' +
    '.ce-cta{min-height:52px;border:0;border-radius:999px;background:var(--fg);color:var(--fg-inverse);font:600 13px Montserrat,sans-serif;letter-spacing:.04em;transition:transform .18s cubic-bezier(.22,.61,.36,1)}' +
    '.ce-conx{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:0 11px;border:0;border-radius:999px;background:var(--color-success-tint);color:var(--color-success);font:600 10.5px Montserrat,sans-serif;letter-spacing:.03em}' +
    '.ce-conx{position:relative}.ce-conx::before{content:"";position:absolute;inset:-7px -4px}' +
    '.ce-conx i{width:6px;height:6px;border-radius:50%;background:currentColor}' +
    '.ce-conx.sin{background:var(--attention-tint);color:var(--attention-text)}' +
    '.ce-pan[data-pan="rueda"]{overflow:hidden;transition:background-color .5s}' +
    '.ce.calienta .ce-pan[data-pan="rueda"]{background:linear-gradient(180deg,var(--accent-tint) 0,var(--bg) 52%)}' +
    '.ce-ctl{flex:1 1 0!important;min-height:0;container-type:size;display:grid;place-items:center;touch-action:none;-webkit-user-select:none;user-select:none}' +
    '.ce-va{display:flex;flex-direction:column;align-items:center;gap:4px;--s:min(92cqw,calc(100cqh - 100px),400px)}' +
    '.ce-num{text-align:center;pointer-events:none;font-size:calc(var(--s) * .22)}' +
    '.ce-cifra{display:inline-flex;align-items:flex-start;justify-content:center;font:400 1em/1.1 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.02em}' +
    '.ce-dig{display:inline-block;height:1.1em;width:.56em;overflow:hidden}' +
    '.ce-tira{display:block;transition:transform .26s cubic-bezier(.22,.61,.36,1)}.ce-tira span{display:block;height:1.1em;line-height:1.1em;text-align:center}' +
    '.ce-dec{display:none}.ce-dec.on{display:inline-flex}.ce-dec>b{font-weight:400;width:.24em;text-align:center}' +
    '.ce-uni{font:500 .22em/1 Montserrat,sans-serif;letter-spacing:.04em;color:var(--fg-muted);margin:.9em 0 0 .5em}' +
    '.ce-estado{margin:-.1em 0 0;font:600 11px/1.3 Montserrat,sans-serif;letter-spacing:.04em;color:var(--fg-muted);white-space:nowrap}' +
    '.ce.calienta .ce-estado{color:var(--attention-text)}' +
    '.ce-perilla{position:relative;width:var(--s);height:var(--s)}.ce-perilla>svg{position:absolute;inset:0;width:100%;height:100%}' +
    '.ce-tk{stroke:var(--border);stroke-width:1.6;stroke-linecap:round;transition:stroke .12s linear}.ce-tk.my{stroke-width:2;stroke:var(--fg-subtle)}.ce-tk.on{stroke:var(--fg)}' +
    '.ce.calienta .ce-tk.on{stroke:var(--accent-neon)}' +
    '.ce-tn{font:500 11px Montserrat,sans-serif;fill:var(--fg-muted);text-anchor:middle;dominant-baseline:central}.ce-ta{fill:var(--accent)}' +
    '.ce-disco{position:absolute;inset:18.5%;border-radius:50%;background:radial-gradient(circle at 34% 26%,var(--surface) 0,var(--bg-alt) 58%,var(--color-beige-30,#ECE7E1) 100%);box-shadow:0 18px 30px -14px rgba(62,63,63,.45),0 2px 6px rgba(62,63,63,.14);cursor:grab}' +
    '.ce-gira{position:absolute;inset:0;border-radius:50%}' +
    '.ce-gira::before{content:"";position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(rgba(62,63,63,.2) 0 1.4deg,transparent 1.4deg 7.5deg);-webkit-mask-image:radial-gradient(closest-side,transparent 80%,#000 81%,#000 96%,transparent 97%);mask-image:radial-gradient(closest-side,transparent 80%,#000 81%,#000 96%,transparent 97%)}' +
    '.ce-marca{position:absolute;left:50%;top:5%;width:5px;height:13%;margin-left:-2.5px;border-radius:3px;background:var(--accent-neon)}' +
    '.ce-pod{position:absolute;left:50%;top:50%;width:30%;height:30%;transform:translate(-50%,-50%)}' +
    '.ce-poder{--p:0;width:100%;height:100%;padding:4px;border:0;border-radius:50%;display:block;background:conic-gradient(var(--accent-neon) calc(var(--p) * 1%),var(--color-ink-16) 0);transition:transform .18s cubic-bezier(.22,.61,.36,1)}' +
    '.ce-poder:active{transform:scale(.95)}.ce-poder:disabled{opacity:.5;cursor:default}' +
    '.ce-cara{width:100%;height:100%;border-radius:50%;display:grid;place-content:center;justify-items:center;gap:3px;background:var(--surface);color:var(--fg);box-shadow:0 6px 14px -8px rgba(62,63,63,.45);transition:background-color .25s,color .25s}' +
    '.ce-poder svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}' +
    '.ce-poder .ce-cara span{font:600 10px/1 Montserrat,sans-serif;letter-spacing:.04em}' +
    '.ce.calienta .ce-cara{background:var(--fg);color:var(--fg-inverse)}' +
    '.ce-atajos{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:8px}' +
    '.ce-atj{display:grid;justify-items:center;align-content:center;gap:1px;min-height:54px;padding:5px 3px;border:1px solid var(--divider);border-radius:15px;background:var(--surface);transition:transform .18s cubic-bezier(.22,.61,.36,1),background-color .2s,color .2s}' +
    '.ce-atj b{font:400 17px/1 var(--letra-alma,Montserrat,sans-serif)}.ce-atj small{font:500 9.5px/1.15 Montserrat,sans-serif;color:var(--fg-muted);text-align:center;text-wrap:balance}' +
    '.ce-atj[aria-pressed="true"]{background:var(--fg);border-color:var(--fg);color:var(--fg-inverse)}.ce-atj[aria-pressed="true"] small{color:inherit;opacity:.75}' +
    '.ce-mas{margin:6px auto 0;width:auto!important;border:0;background:none;min-height:44px;padding:0 10px;font:600 11.5px Montserrat,sans-serif;color:var(--fg-muted);text-decoration:underline;text-underline-offset:3px}' +
    '.ce-nota{position:absolute;left:14px;right:96px;bottom:calc(env(safe-area-inset-bottom,0px) + 18px);z-index:6;margin:0 auto;max-width:420px;padding:11px 14px;border-radius:16px;background:var(--fg);color:var(--fg-inverse);font:500 12.5px/1.35 Montserrat,sans-serif;text-align:center;box-shadow:0 12px 24px -12px rgba(62,63,63,.6);animation:ce-sube .3s cubic-bezier(.22,.61,.36,1)}' +
    '@keyframes ce-sube{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}' +
    'body.ce-on>.sa-inicio.sp-redondo{background:var(--surface);color:var(--fg);box-shadow:inset 0 0 0 1px var(--divider)}' +
    '@media (max-height:700px){.ce-rot{margin:14px 0 7px}.ce-rec{min-height:52px;padding:6px 12px}.ce-plato{width:38px;height:38px}.ce-uts{margin-top:12px}.ce-ut{min-height:52px}.ce-pasos{margin-top:12px;gap:8px}}' +
    /* Acostado (pantalla baja): la perilla a la izquierda con su número; a la derecha el Joule, los atajos y Ajustes. */
    '@media (orientation:landscape) and (max-height:560px){' +
      '.ce .ce-pan{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 14px)}' +
      '.ce[data-p="rueda"] .ce-pan[data-pan="rueda"]{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,280px);grid-template-rows:auto auto auto minmax(0,1fr);column-gap:20px;padding-left:max(18px,calc(50% - 380px),env(safe-area-inset-left,0px));padding-right:max(18px,calc(50% - 380px),env(safe-area-inset-right,0px))}' +
      '.ce-pan[data-pan="rueda"]>.ce-barra{grid-column:1/-1}' +
      '.ce-pan[data-pan="rueda"]>.ce-ctl{grid-column:1;grid-row:2/span 3;height:100%}' +
      '.ce-pan[data-pan="rueda"]>.ce-medio{grid-column:2;grid-row:2;margin-top:8px}' +
      '.ce-pan[data-pan="rueda"]>.ce-atajos{grid-column:2;grid-row:3;grid-template-columns:repeat(2,minmax(0,1fr))}' +
      '.ce-pan[data-pan="rueda"]>.ce-mas{grid-column:2;grid-row:4;align-self:start}' +
      '.ce-va{flex-direction:row;gap:16px;--s:min(56cqw,calc(100cqh - 8px),400px)}' +
      '.ce-num{font-size:calc(var(--s) * .26)}' +
    '}' +
    /* Acostado: bajo la portada, a la izquierda la pregunta y el Joule; a la derecha las recetas. */
    '@media (orientation:landscape){.ce[data-p="entrada"] .ce-pan[data-pan="entrada"]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(5,max-content) 1fr;column-gap:28px;align-items:start;padding-left:max(18px,calc(50% - 480px),env(safe-area-inset-left,0px));padding-right:max(18px,calc(50% - 480px),env(safe-area-inset-right,0px))}' +
      '.ce-pan[data-pan="entrada"]>.pt-portada{grid-column:1/-1;grid-row:1}.ce-pan[data-pan="entrada"]>.ce-preg{grid-column:1;grid-row:2;font-size:clamp(22px,2.6vw,32px)}#ce-pre{grid-column:1;grid-row:3}.ce-pan[data-pan="entrada"]>.ce-hta{grid-column:1;grid-row:4}' +
      '#ce-para{grid-column:2;grid-row:2;align-self:end;margin:0 0 8px}#ce-recs{grid-column:2;grid-row:3/span 4;min-height:max-content}.ce-pan[data-pan="entrada"]>.ce-libro{grid-column:1;grid-row:5;justify-self:start;margin:8px 0 0;padding:0}}' +
    '@media (prefers-reduced-motion:reduce){.ce *,.ce *::before,.ce *::after{animation:none!important;transition:none!important}}';

  var ICO_JOULE = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="13.5" y="3" width="5" height="19" rx="2.5"/><path d="M5 14v9a4 4 0 0 0 4 4h14a4 4 0 0 0 4-4v-9"/><path d="M5 18c2.2-1.6 4.2 1.6 6.4 0M20.6 18c2.2-1.6 4.2 1.6 6.4 0"/></svg>';
  var FLECHA = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>';

  function html() {
    var t = '', u = '', v, atj = '';
    for (v = 2; v <= 9; v++) t += '<span>' + v + '</span>';
    for (v = MIN; v <= MAX; v++) u += '<span>' + (v % 10) + '</span>';
    ATAJOS.forEach(function (a) { atj += '<button type="button" class="ce-atj" data-t="' + a[0] + '" aria-pressed="false"><b>' + a[0] + '°</b><small>' + esc(a[1]) + '</small></button>'; });
    return '' +
      '<div class="ce-pan" data-pan="entrada">' +
        '<div class="ce-barra"><p class="ce-ceja" id="ce-ceja"></p></div>' +
        (w.SAPortada ? w.SAPortada.html('cocina') : '') +
        '<h3 class="ce-preg">¿Qué quieres cocinar hoy?</h3>' +
        '<p class="ce-rot" id="ce-pre">Precalentar</p>' +
        '<button type="button" class="ce-hta" data-ce="preparar">' + ICO_JOULE + '<span><b>Joule</b><small id="ce-hta-t"><i></i>Sin conectar</small></span></button>' +
        '<p class="ce-rot" id="ce-para"></p>' +
        '<div class="ce-recs" id="ce-recs"></div>' +
        '<button type="button" class="ce-libro" data-ce="libro">Ver el libro de recetas</button>' +
      '</div>' +
      '<div class="ce-pan" data-pan="preparar">' +
        '<div class="ce-barra"><button type="button" class="ce-atras" data-ce="entrada">' + FLECHA + 'Cocina</button></div>' +
        '<p class="ce-ceja">Precalentar el Joule</p>' +
        '<h2 class="ce-preg">¿Tienes todo a mano?</h2>' +
        '<div class="ce-uts" role="group" aria-label="Utensilios">' +
          '<button type="button" class="ce-ut" aria-pressed="false"><i></i><span><b>Olla honda</b><small>O un recipiente que aguante calor</small></span></button>' +
          '<button type="button" class="ce-ut" aria-pressed="false"><i></i><span><b>Agua</b><small>Fría o tibia, da igual</small></span></button>' +
          '<button type="button" class="ce-ut" aria-pressed="false"><i></i><span><b>Bolsa con cierre</b><small>Para la comida</small></span></button>' +
          '<button type="button" class="ce-ut" aria-pressed="false"><i></i><span><b>Pinza</b><small>Sujeta la bolsa a la olla</small></span></button>' +
        '</div>' +
        '<ol class="ce-pasos">' +
          '<li><b>Llena la olla.</b> El agua queda entre las marcas de mínimo y máximo del Joule.</li>' +
          '<li><b>Sujeta el Joule</b> al borde de la olla y enchúfalo.</li>' +
          '<li><b>Elige la temperatura</b> y enciéndelo. La comida entra cuando el agua esté lista.</li>' +
        '</ol>' +
        '<div class="ce-hueco"></div>' +
        '<button type="button" class="ce-cta" data-ce="rueda">Elegir temperatura</button>' +
      '</div>' +
      '<div class="ce-pan" data-pan="rueda">' +
        '<div class="ce-barra"><button type="button" class="ce-atras" data-ce="preparar">' + FLECHA + 'Preparar</button></div>' +
        '<div class="ce-medio"><b>Joule</b><button type="button" class="ce-conx sin" id="ce-conx" data-ce="ajustes"><i></i><span id="ce-conx-t">Sin conectar</span></button></div>' +
        '<div class="ce-ctl" id="ce-ctl">' +
          '<div class="ce-va">' +
            '<div class="ce-num"><div class="ce-cifra" aria-hidden="true"><span class="ce-dig"><span class="ce-tira" id="ce-d10">' + t + '</span></span><span class="ce-dig"><span class="ce-tira" id="ce-d1">' + u + '</span></span>' +
              '<span class="ce-dec" id="ce-dec"><b>,</b><span class="ce-dig"><span class="ce-tira"><span>5</span></span></span></span><span class="ce-uni">°C</span></div>' +
              '<p class="ce-estado" id="ce-estado" role="status">Temperatura del agua</p></div>' +
            '<div class="ce-perilla" id="ce-perilla">' +
              '<svg viewBox="0 0 340 340" id="ce-esc" aria-hidden="true"></svg>' +
              '<div class="ce-disco" id="ce-rueda" role="slider" tabindex="0" aria-label="Temperatura del agua" aria-valuemin="20" aria-valuemax="99" aria-orientation="horizontal"><div class="ce-gira" id="ce-gira"><i class="ce-marca" id="ce-marca"></i></div></div>' +
              '<div class="ce-pod"><button type="button" class="ce-poder" id="ce-poder" aria-pressed="false" aria-label="Encender el Joule"><span class="ce-cara"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5v8M7.2 6.6a7.5 7.5 0 1 0 9.6 0"/></svg><span id="ce-poder-t">Encender</span></span></button></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ce-atajos" role="group" aria-label="Atajos de temperatura">' + atj + '</div>' +
        '<button type="button" class="ce-mas" data-ce="ajustes">Tiempo, emparejar y más en Ajustes del Joule</button>' +
      '</div>' +
      '<p class="ce-nota" id="ce-nota" role="status" hidden></p>';
  }

  /* La escala de la perilla (se dibuja una vez): una muesca por grado, los números cada 20 y un punto en cada atajo. */
  function pol(cx, cy, r, g) { var a = g * Math.PI / 180; return [(cx + r * Math.cos(a)).toFixed(1), (cy + r * Math.sin(a)).toFixed(1)]; }
  function ang(v) { return 135 + (v - MIN) / TRAMO * 270; }
  function escala() {
    var a = '', v, p, q, my;
    for (v = MIN; v <= MAX; v++) {
      my = v % 10 === 0 || v === MAX;
      p = pol(170, 170, my ? 119 : 125, ang(v)); q = pol(170, 170, 134, ang(v));
      a += '<line class="ce-tk' + (my ? ' my' : '') + '" x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '"/>';
    }
    [20, 40, 60, 80, 99].forEach(function (x) { p = pol(170, 170, 151, ang(x)); a += '<text class="ce-tn" x="' + p[0] + '" y="' + p[1] + '">' + x + '</text>'; });
    ATAJOS.forEach(function (x) { p = pol(170, 170, 141.5, ang(x[0])); a += '<circle class="ce-ta" cx="' + p[0] + '" cy="' + p[1] + '" r="2.6"/>'; });
    $('ce-esc').innerHTML = a;
  }

  /* ── El tic de cada muesca: un pulso en la marca y un clic muy bajo ── */
  var AC = null, ultTic = 0;
  function clic() {
    try {
      if (!AC) { var K = w.AudioContext || w.webkitAudioContext; if (!K) return; AC = new K(); }
      if (AC.state === 'suspended') AC.resume();
      var t = AC.currentTime, os = AC.createOscillator(), g = AC.createGain();
      os.type = 'triangle'; os.frequency.setValueAtTime(1800, t); os.frequency.exponentialRampToValueAtTime(800, t + .014);
      g.gain.setValueAtTime(.03, t); g.gain.exponentialRampToValueAtTime(.0001, t + .02);
      os.connect(g); g.connect(AC.destination); os.start(t); os.stop(t + .024);
    } catch (e) {}
  }
  function tic() {
    var t = w.performance.now(); if (t - ultTic < 26) return; ultTic = t;
    if (!RM) { try { $('ce-marca').animate([{ transform: 'scale(1.3)' }, { transform: 'none' }], { duration: 130, easing: 'ease-out' }); } catch (e) {} }
    clic();
  }

  /* ── Pintar la rueda: sigue al dedo; el número va de muesca en muesca ── */
  var TK = [], luz = -1;
  function detente(x) { var n = Math.round(x), r = x - n; return n + (r < 0 ? -1 : 1) * .5 * Math.pow(Math.abs(r) * 2, 2.2); }
  function pinta(todo, quieto) {
    var most = M.modo === 'quieto' && !M.agarra ? lim(Math.round(M.val * 2) / 2, MIN, MAX) : encaja(M.val);
    var vis = RM ? most : (M.val > MAX || M.val < MIN ? M.val : M.modo === 'quieto' ? M.val : detente(M.val));
    $('ce-gira').style.transform = 'rotate(' + ((vis - 59.5) * 270 / TRAMO).toFixed(2) + 'deg)';
    if (!todo && most === S.most) return;
    var antes = S.most; S.most = most;
    var ent = Math.floor(most + 1e-6);
    $('ce-d10').style.transform = 'translateY(' + (-(Math.floor(ent / 10) - 2) * 1.1).toFixed(2) + 'em)';
    $('ce-d1').style.transform = 'translateY(' + (-(ent - MIN) * 1.1).toFixed(2) + 'em)';
    $('ce-dec').classList.toggle('on', most % 1 !== 0);
    var hasta = ent - MIN, i;
    if (todo) { luz = -1; TK.forEach(function (x) { x.classList.remove('on'); }); }
    if (hasta > luz) for (i = luz + 1; i <= hasta; i++) TK[i].classList.add('on'); else for (i = luz; i > hasta; i--) TK[i].classList.remove('on');
    luz = hasta;
    var texto = grados(most) + ' grados', rueda = $('ce-rueda');
    rueda.setAttribute('aria-valuenow', String(most)); rueda.setAttribute('aria-valuetext', texto);
    [].forEach.call(ce.querySelectorAll('.ce-atj'), function (b) { b.setAttribute('aria-pressed', String(Number(b.dataset.t) === most)); });
    if (!todo && !quieto && antes !== most) { tic(); elegida(); }
    dice();
  }
  /* Cambió la temperatura con el Joule encendido: se la manda (una vez, al quedarse quieta). */
  function elegida() {
    if (!encendido()) return;
    clearTimeout(S.tTemp);
    S.tTemp = setTimeout(function () { S.tTemp = 0; S.lista = false; S.desde = typeof E.agua === 'number' ? E.agua : null; manda({ que: 'temperatura', temp_c: S.most }); }, 700);
  }

  /* ── El motor: inercia corta al soltar y un resorte calmado hasta la muesca. Un solo bucle, vivo solo mientras se mueve. ── */
  function arranca() { if (!M.raf) { M.t = w.performance.now(); M.raf = w.requestAnimationFrame(cuadro); } }
  function cuadro(ahora) {
    var dt = Math.min(.034, Math.max(.001, (ahora - M.t) / 1000)); M.t = ahora; M.raf = 0;
    if (M.modo === 'inercia') {
      M.val += M.vel * dt; M.vel *= Math.exp(-9 * dt);
      if (M.val > MAX || M.val < MIN) { M.meta = lim(M.val, MIN, MAX); M.modo = 'resorte'; M.k = 260; }
      else if (Math.abs(M.vel) < 5) { M.meta = encaja(M.val + M.vel * .06); M.modo = 'resorte'; M.k = 260; }
    } else if (M.modo === 'resorte') {
      var c = 2 * Math.sqrt(M.k), a = -M.k * (M.val - M.meta) - c * M.vel;
      M.vel += a * dt; M.val += M.vel * dt;
      if (!M.agarra && Math.abs(M.val - M.meta) < .012 && Math.abs(M.vel) < .08) { M.val = M.meta; M.vel = 0; M.modo = 'quieto'; }
    }
    pinta();
    if (M.modo !== 'quieto' && S.paso === 'rueda') M.raf = w.requestAnimationFrame(cuadro);
    else if (M.modo !== 'quieto') { M.val = encaja(M.meta); M.vel = 0; M.modo = 'quieto'; }
  }
  function irA(v, seco) {
    v = lim(v, MIN, MAX);
    if (RM || seco) { M.val = v; M.vel = 0; M.modo = 'quieto'; pinta(false, seco); return; }
    M.meta = v; M.k = 260; M.modo = 'resorte'; arranca();
  }

  /* ── El dedo: la perilla se gira alrededor de su centro, desde donde caiga ── */
  var D = { on: false, id: null, bruto: 0, vel: 0, t: 0, ang: 0 };
  function banda(r) { return r > MAX ? MAX + Math.min(1.5, (r - MAX) * .32) : r < MIN ? MIN - Math.min(1.5, (MIN - r) * .32) : r; }
  function polar(e, el) { var r = el.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); return { a: Math.atan2(dy, dx) * 180 / Math.PI, d: Math.hypot(dx, dy) / (r.width / 2) }; }
  function gestos() {
    var per = $('ce-perilla');
    per.addEventListener('pointerdown', function (e) {
      if (e.button || e.target.closest('.ce-poder')) return;
      e.preventDefault();
      D.on = true; D.id = e.pointerId; D.bruto = M.val; D.vel = 0; D.t = w.performance.now(); D.ang = polar(e, per).a;
      try { per.setPointerCapture(e.pointerId); } catch (x) {}
      M.modo = 'quieto'; M.vel = 0; M.agarra = true;
    });
    per.addEventListener('pointermove', function (e) {
      if (!D.on || e.pointerId !== D.id) return;
      var p = polar(e, per), dg = p.a - D.ang; D.ang = p.a;
      if (p.d < .12) return;
      if (dg > 180) dg -= 360; else if (dg < -180) dg += 360;
      var du = dg / (270 / TRAMO), t = w.performance.now(), dt = Math.max(.004, (t - D.t) / 1000); D.t = t;
      D.bruto = lim(D.bruto + du, MIN - 5, MAX + 5);
      D.vel = D.vel * .55 + (du / dt) * .45;
      M.val = banda(D.bruto); pinta();
    });
    function suelta() {
      if (!D.on) return; D.on = false; M.agarra = false;
      if (RM) { irA(encaja(M.val)); return; }
      var quieto = w.performance.now() - D.t > 90, dentro = M.val >= MIN && M.val <= MAX;
      if (!quieto && dentro && Math.abs(D.vel) > 9) { M.vel = lim(D.vel, -60, 60); M.modo = 'inercia'; }
      else { M.vel = 0; M.meta = encaja(M.val); M.k = 260; M.modo = 'resorte'; }
      arranca();
    }
    per.addEventListener('pointerup', suelta); per.addEventListener('pointercancel', suelta);
    per.addEventListener('lostpointercapture', suelta);
    $('ce-rueda').addEventListener('keydown', function (e) {
      var b = encaja(M.modo === 'resorte' ? M.meta : M.val), n = null;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') n = b + 1; else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') n = b - 1;
      else if (e.key === 'PageUp') n = b + 5; else if (e.key === 'PageDown') n = b - 5; else if (e.key === 'Home') n = MIN; else if (e.key === 'End') n = MAX;
      if (n === null) return; e.preventDefault(); irA(n);
    });
    $('ce-ctl').addEventListener('wheel', function (e) { e.preventDefault(); irA(encaja(M.modo === 'resorte' ? M.meta : M.val) + (e.deltaY < 0 ? 1 : -1)); }, { passive: false });
  }

  /* ── El Joule: lo que dice la app y lo que se le pide ── */
  function manda(m) { if (o.joule) o.joule(m); }
  function nativa() { return !!o.nativa; }
  function conectado() { return !!(E.listo || E.remoto); }
  /* ¿Está encendido? Si el Joule calienta o cocina, o si queda una cocción en curso en Alma (para que «Apagar» siempre se pueda tocar). */
  function encendido() { return !!E.activo || !!(C && C.activa) || !!(E.coccion && E.coccion.activa); }
  function objetivo() { var c = C && C.activa ? C : E.coccion && E.coccion.activa ? E.coccion : null; return typeof E.objetivo === 'number' && E.activo ? E.objetivo : c && typeof c.objetivo === 'number' ? c.objetivo : null; }
  function aguaLista() {
    var c = C && C.activa ? C : E.coccion;
    if (E.paso === 'esperando_comida' || (c && c.activa && (c.fase === 'agua_lista' || c.fase === 'cocinando' || c.fase === 'termino'))) return true;
    var obj = objetivo();
    return !!(E.activo && typeof E.agua === 'number' && obj !== null && Math.abs(E.agua - obj) <= .5);
  }
  function dice() {
    if (!ce) return;
    var on = encendido(), con = conectado(), t, p = 0, obj = objetivo();
    if (!nativa()) t = 'El Joule se controla desde la app de Alma';
    else if (S.pidio === 'iniciar') t = 'Encendiendo…';
    else if (S.pidio === 'parar') t = 'Apagando…';
    else if (on && !con) t = 'Sin conexión · el Joule sigue solo';
    else if (on && aguaLista()) { t = 'Agua lista: mete la comida'; p = 100; }
    else if (on) {
      var agua = typeof E.agua === 'number' ? E.agua : null, desde = S.desde !== null ? S.desde : agua;
      t = agua !== null ? 'Calentando · agua a ' + Math.round(agua) + ' °C' : 'Calentando';
      if (agua !== null && obj !== null) p = 100 * lim(1 - Math.abs(obj - agua) / Math.max(1, Math.abs(obj - (desde === null ? agua : desde))), .04, 1);
    } else if (E.bluetooth === false) t = 'Prende el Bluetooth del iPhone';
    else if (!con) t = E.conectado || E.buscando ? 'Conectando…' : 'Conecta el Joule para encenderlo';
    else t = 'Temperatura del agua';
    var es = $('ce-estado'); if (es.textContent !== t) es.textContent = t;
    var pod = $('ce-poder');
    pod.style.setProperty('--p', p.toFixed(0));
    ce.classList.toggle('calienta', on);
    pod.setAttribute('aria-pressed', String(on));
    pod.disabled = !nativa() || (!on && !con) || !!S.pidio;
    $('ce-poder-t').textContent = on ? 'Apagar' : 'Encender';
    pod.setAttribute('aria-label', on ? 'Apagar el Joule' : 'Encender el Joule a ' + grados(S.most) + ' grados');
    var cx = $('ce-conx'), ct = !nativa() ? 'Solo en la app' : E.remoto ? 'Por el ' + (E.dueno || 'otro') : con ? 'Conectado' : E.bluetooth === false ? 'Sin Bluetooth' : 'Sin conectar';
    cx.classList.toggle('sin', !con); $('ce-conx-t').textContent = ct;
    cx.setAttribute('aria-label', ct + '. Abre Ajustes del Joule');
    var ht = $('ce-hta-t');
    ht.innerHTML = '<i class="' + (on ? 'on' : con ? 'si' : '') + '"></i>' + esc(on ? (aguaLista() ? 'Agua lista a ' + grados(obj === null ? S.most : obj) + ' °C' : 'Calentando a ' + grados(obj === null ? S.most : obj) + ' °C') : !nativa() ? 'Solo en la app de Alma' : ct);
  }
  function avisa(t) {
    var n = $('ce-nota'); n.textContent = t; n.hidden = false;
    clearTimeout(S.tNota); S.tNota = setTimeout(function () { n.hidden = true; }, 3600);
  }
  function encender() {
    if (encendido()) {   // «Apagar»: siempre se puede pedir; si no le llega al Joule, la app pregunta (el paro forzado)
      clearTimeout(S.tTemp); S.tTemp = 0;   // un cambio de temperatura a medio mandar no sale después de «Apagar»
      S.pidio = 'parar'; dice(); manda({ que: 'parar' });
      setTimeout(function () { if (S.pidio === 'parar') { S.pidio = ''; dice(); } }, 8000);
      return;
    }
    if (!conectado()) { avisa('Conecta el Joule primero: toca «Sin conectar» arriba.'); return; }
    clearTimeout(S.tTemp); S.tTemp = 0;
    S.pidio = 'iniciar'; S.lista = false; S.desde = typeof E.agua === 'number' ? E.agua : null; dice();
    manda({ que: 'iniciar', temp_c: S.most, minutos: 0 });
    setTimeout(function () { if (S.pidio === 'iniciar') { S.pidio = ''; dice(); } }, 8000);
  }
  /* Lo que dice la app del Joule (AlmaJoule.evento en cocina.html lo pasa aquí también). */
  function joule(e) {
    if (!e) return;
    if (e.tipo === 'estado' || e.tipo === 'vivo') {
      var antes = encendido();
      E = e;
      if (S.pidio === 'iniciar' && encendido()) S.pidio = '';
      if (S.pidio === 'parar' && !encendido()) S.pidio = '';
      var obj = objetivo();   // al abrir la rueda (o si cambió en el otro aparato) la perilla va a la temperatura del Joule
      if (obj !== null && obj >= MIN && obj <= MAX && !D.on && M.modo === 'quieto' && !S.tTemp && (!antes || Math.abs(obj - S.most) >= .5)) irA(obj, true);
    } else if (e.tipo === 'orden') {
      if (e.que === 'iniciar' || e.que === 'parar' || e.que === 'temperatura') {
        if (e.que === S.pidio) S.pidio = '';
        if (!e.ok && e.mensaje && abierta()) avisa(e.mensaje);
        else if (e.ok && e.que === 'iniciar' && !e.delOtro && abierta()) avisa('Calentando a ' + grados(S.most) + ' °C. Te aviso cuando el agua esté lista.');
      }
    } else if (e.tipo === 'desconectado') { E.listo = false; E.conectado = false; }
    else if (e.tipo === 'sin_conexion') { if (S.pidio) { S.pidio = ''; if (abierta()) avisa('El Joule no está conectado.'); } }
    vigila();
  }
  function coccion(c) { C = c || null; vigila(); }
  /* Avisa una sola vez cuando el agua llega (con la rueda a la vista). */
  function vigila() {
    var l = encendido() && aguaLista();
    if (l && !S.lista && abierta() && S.paso === 'rueda') avisa('El agua llegó a ' + grados(objetivo() === null ? S.most : objetivo()) + ' °C: ya puedes meter la comida.');
    S.lista = l;
    dice();
  }

  /* ── La entrada: la pregunta según la hora y las recetas de esa comida ── */
  function pintarEntrada() {
    var f = new Date(), k = comidaDe(f);
    S.comida = k;
    $('ce-ceja').textContent = saludo(f) + ' · ' + COMIDA_N[k];
    $('ce-para').textContent = PARA[k];
    var R = (w.CocinaRecetas && w.CocinaRecetas.RECETAS) || [];
    var lista = R.filter(function (r) { return r.comida && r.comida.indexOf(k) >= 0; }).slice(0, 4), h = '';
    lista.forEach(function (r) {
      var det = r.joule ? 'Con el Joule · ' + r.minutos + ' min' : r.minutos + ' min' + (r.ninos ? ' · para los niños' : '');
      h += '<button type="button" class="ce-rec" data-ce="receta" data-id="' + esc(r.id) + '"><i class="ce-plato"' + (r.foto ? ' style="background-image:url(\'' + (o.img ? esc(o.img(r.foto)) : '../assets/cocina/' + esc(r.foto) + '.jpg') + '\')"' : '') + '></i><span><b>' + esc(r.nombre) + '</b><small>' + esc(det) + '</small></span></button>';
    });
    if (o.disenar) h += '<button type="button" class="ce-rec" data-ce="disenar"><i class="ce-plato alma"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg></i><span><b>Que Alma te proponga</b><small>' + esc(lista.length ? 'Otra idea con tus herramientas' : 'Una idea para el ' + COMIDA_N[k].toLowerCase() + ' con tus herramientas') + '</small></span></button>';
    if (o.mias) h += '<button type="button" class="ce-rec" data-ce="mias"><i class="ce-plato alma"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h11.5V20.5H6a2 2 0 0 1 0-4h11.5"/><path d="M4 18.5v-13a2 2 0 0 1 2-2"/><path d="M9 8h5"/></svg></i><span><b>Mis recetas</b><small>Las tuyas, contadas a tu manera</small></span></button>';   // Decisión 262 (docs/decisiones/262-mis-recetas.md)
    $('ce-recs').innerHTML = h;
  }

  /* ── Las pantallas ── */
  function ir(p) {
    if (!PASOS[p]) p = 'entrada';
    S.paso = p; ce.dataset.p = p;
    $('ce-nota').hidden = true;
    if (p === 'entrada') pintarEntrada();
    if (p === 'rueda') { pinta(true); dice(); }
    if (p !== 'entrada') manda({ que: 'estado' });
    vigilar();
    try { var pan = ce.querySelector('.ce-pan[data-pan="' + p + '"]'); if (pan) pan.scrollTop = 0; } catch (e) {}
    if (o.cambio) o.cambio();
  }
  /* El estado del Joule cada 5 s, solo con Preparar o la rueda a la vista. */
  function vigilar() {
    var hace = abierta() && S.paso !== 'entrada' && nativa();
    if (hace && !S.tEstado) S.tEstado = setInterval(function () { if (!d.hidden && abierta() && S.paso !== 'entrada') manda({ que: 'estado' }); else vigilar(); }, 5000);
    else if (!hace && S.tEstado) { clearInterval(S.tEstado); S.tEstado = 0; }
  }
  function abrir(p) {
    if (!ce) return;
    ce.classList.add('on'); ce.removeAttribute('inert'); ce.setAttribute('aria-hidden', 'false');
    d.body.classList.add('ce-on');
    if (raiz) raiz.setAttribute('inert', '');
    if (o.tema) o.tema(true);
    ir(p || 'entrada');
  }
  function cerrar() {
    if (!ce || !abierta()) return;
    ce.classList.remove('on'); ce.setAttribute('inert', ''); ce.setAttribute('aria-hidden', 'true');
    d.body.classList.remove('ce-on');
    if (raiz) raiz.removeAttribute('inert');
    S.paso = ''; vigilar();
    if (o.tema) o.tema(false);
    if (o.cambio) o.cambio();
  }
  function abierta() { return !!(ce && ce.classList.contains('on')); }
  function tocar(e) {
    var b = e.target.closest('[data-ce],.ce-ut,.ce-atj'); if (!b || !ce.contains(b)) return;
    if (b.classList.contains('ce-ut')) { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); return; }
    if (b.classList.contains('ce-atj')) { irA(Number(b.dataset.t)); return; }
    var a = b.dataset.ce;
    if (PASOS[a]) ir(a);
    else if (a === 'ajustes') { cerrar(); if (o.ajustes) o.ajustes(); }
    else if (a === 'mias') { cerrar(); if (o.mias) o.mias(); }
    else if (a === 'libro') { cerrar(); if (o.libro) o.libro(); }
    else if (a === 'receta') { var id = b.dataset.id; cerrar(); if (o.receta) o.receta(id); }
    else if (a === 'disenar') { var k = S.comida; cerrar(); if (o.disenar) o.disenar(k); }
  }

  function montar(r, op) {
    o = op || {}; raiz = r || null;
    if (!d.getElementById('ce-css')) { var st = d.createElement('style'); st.id = 'ce-css'; st.textContent = CSS; d.head.appendChild(st); }
    ce = d.createElement('div'); ce.className = 'ce'; ce.id = 'ce';
    ce.setAttribute('role', 'region'); ce.setAttribute('aria-label', 'Entrada de Cocina'); ce.setAttribute('aria-hidden', 'true'); ce.setAttribute('inert', '');
    ce.innerHTML = html();
    d.body.appendChild(ce);
    escala(); TK = [].slice.call(ce.querySelectorAll('#ce-esc .ce-tk'));
    ce.addEventListener('click', tocar);
    $('ce-poder').addEventListener('click', encender);
    gestos();
    w.addEventListener('alma-coccion', function (ev) { coccion(ev.detail); });
    pinta(true);
    return ce;
  }
  w.CocinaEntrada = { montar: montar, abrir: abrir, cerrar: cerrar, abierta: abierta, joule: joule, comidaDe: comidaDe, ATAJOS: ATAJOS,
    estado: function () { return { paso: S.paso, comida: S.comida, temp: S.most, encendido: encendido(), lista: S.lista }; } };
})(window);
