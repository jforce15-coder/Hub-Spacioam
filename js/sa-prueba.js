/* Spacio AM · La prueba guiada (Juan, 26-nov-2026, #1063; prototipo A).
   «Probar» en la pestaña Pruebas de Pendientes (js/sa-nav.js) abre esta pantalla: el paso en grande, «lo que debería
   pasar», la roca de Alma (SANav.roca, la misma piedra) diciendo el paso, «Se anota: pasos de la app, la voz, lo que
   digas, tiempos» y los botones grandes Funcionó · No · Algo raro. Se responde con un toque o en voz alta.
   La voz es la LOCAL de Alma: en la app de iPhone, por el puente (accion «prueba»: decir · escuchar · callar →
   AlmaPruebaGuiada.evento({ tipo: hola | dicho | oido | error })); fuera de la app, la voz del navegador. Nada de
   ElevenLabs. Lo que dice cada paso sale del Hub (apps-script/pruebaguiada.js): aquí no se arma texto para la voz.
   Un paso con «visual» trae el botón «Ver y probar en pantalla»: la página interactiva del cambio (prueba visual, 3-dic-2026,
   apps-script/pruebavisual.js) a pantalla completa, en un iframe aislado, y se vuelve a la prueba.
   Banco de prueba (Juan, 3-dic-2026, #1213: toda prueba se hace ahí mismo, sin salir de la pantalla): si la prueba trae
   «banco», el banco ocupa la parte de arriba (el mismo iframe aislado) y debajo va el paso compacto: «Paso n de N», lo que
   haces, «Debería…» (se pliega) y Funcionó · No · Algo raro. No hay pantalla aparte ni botón de volver. Un paso con su
   propio «visual» lo pone arriba en lugar del banco. Sin banco, la prueba se ve como antes.
   El puente del iframe (alma-voz) acepta en «decir» la voz de la línea: alma · claudio · maricarmen (otra cosa = alma). En
   la app va en el campo «voz» de la acción «prueba»; fuera, se elige una voz del navegador.
   Pruebas v2 (Juan, 3-dic-2026, #1220): debajo del paso van las OPCIONES de la prueba (guion.opciones: A · B · C u otras;
   se elige, se guarda, se envía y queda marcada; el banco recibe la elección con alma-voz «elegir» y también puede
   mandarla él si Juan toca la opción dentro del banco) y la BARRA DE CHAT (texto, foto o nota de voz). Todo queda como
   ajuste del proyecto (apps-script/pruebaguiada.js: pruebaNota_, pruebaElegir_) para adaptar el pedido. Nada sale de aquí.
   SAPrueba.abrir(p, { empezar(id), paso(b), terminar(b), visual(id)?, nota(b)?, elegir(b)?, dictar({ audio, mime })? }) → Promise.
   Plataforma de pruebas (Juan, 4-dic-2026, «Plataforma de prototipos A»; apps-script/pruebahistorial.js): lo que no se va a
   probar ahora (ya probado, cerrado, una prueba de elegir o un prototipo solo para ver) se abre con SAPrueba.ver(p, { detalle(id),
   visual(id), nota?, elegir?, dictar? }): su página arriba (el mismo iframe aislado), su estado, sus opciones y la barra de
   chat abajo, sin pasos ni Funcionó · No · Algo raro. Nada se empieza ni se graba; elegir y anotar quedan como siempre. */
(function (w, d) {
  if (w.SAPrueba) return;
  var CSS = [
    ".sap{position:fixed;inset:0;z-index:2147483000;background:#FAF8F6;color:#3E3F3F;font-family:Montserrat,system-ui,sans-serif;-webkit-font-smoothing:antialiased;display:flex;flex-direction:column;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px);box-sizing:border-box;opacity:0;transform:translateY(24px);transition:opacity .4s cubic-bezier(.45,0,.55,1),transform .55s cubic-bezier(.3,1.15,.55,1)}",
    ".sap.on{opacity:1;transform:none}.sap *{box-sizing:border-box}",
    ".sap-hd{display:flex;align-items:center;gap:10px;padding:16px 18px 2px}.sap-hd small{flex:1;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#A39B93}",
    ".sap-hd small i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#E25B4B;margin-right:8px;vertical-align:1px}",
    ".sap-x{width:40px;height:40px;border-radius:50%;border:0;background:#fff;display:grid;place-items:center;color:#3E3F3F;box-shadow:0 12px 26px -14px rgba(60,45,35,.4),0 1px 3px rgba(60,45,35,.06);cursor:pointer}",
    ".sap-pg{flex:1;overflow:auto;display:flex;flex-direction:column;padding:0 18px 18px;-webkit-overflow-scrolling:touch}",
    ".sap-tit{font:400 28px/1.1 Valky,Georgia,serif;margin:4px 2px 4px}.sap-sub{margin:0 2px 16px;font:500 12px Montserrat,system-ui,sans-serif;color:#8A8580}",
    ".sap-barra{display:flex;gap:6px;margin:0 2px 8px}.sap-barra i{flex:1;height:5px;border-radius:3px;background:#ECE6DF}.sap-barra i.ok{background:#2F6B47}.sap-barra i.mal{background:#E9C27A}.sap-barra i.no{background:#E28C78}.sap-barra i.on{background:linear-gradient(90deg,#E9C27A,#E9826A)}",
    ".sap-n{display:flex;justify-content:space-between;margin:0 2px 14px;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#938B8A}",
    ".sap-voz{display:flex;align-items:center;gap:18px;margin:6px 6px 20px 10px}.sap-roca{flex:none;width:64px;height:64px}",
    ".sap-voz .lb{min-width:0;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#B3553E}.sap-voz .lb .q{display:block;margin-top:5px;font:500 13px/1.45 Montserrat,system-ui,sans-serif;letter-spacing:0;text-transform:none;color:#8A8580}",
    ".sap-ondas{display:inline-flex;gap:3px;align-items:center;margin-left:6px;vertical-align:-2px;height:14px;opacity:0;transition:opacity .25s}.sap-ondas i{width:3px;height:4px;border-radius:2px;background:#E9826A}.sap.habla .sap-ondas{opacity:1}",
    ".sap.habla .sap-ondas i{animation:sapOnda .9s ease-in-out infinite}.sap-ondas i:nth-child(2){animation-delay:.15s!important}.sap-ondas i:nth-child(3){animation-delay:.3s!important}.sap-ondas i:nth-child(4){animation-delay:.45s!important}",
    "@keyframes sapOnda{0%,100%{height:4px}50%{height:14px}}@media (prefers-reduced-motion:reduce){.sap.habla .sap-ondas i{animation:none;height:9px}.sap{transition:opacity .2s}}",
    ".sap-step{background:#fff;border-radius:24px;box-shadow:0 28px 60px -30px rgba(70,50,40,.36),0 2px 6px -3px rgba(70,50,40,.07);padding:20px 20px 18px}",
    ".sap-step .hz{font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#A39B93;margin-bottom:8px}.sap-step p{margin:0;font:500 17px/1.5 Montserrat,system-ui,sans-serif;color:#3E3F3F}",
    ".sap-step .esp{margin-top:16px;padding:12px 14px;border-radius:16px;background:#EEF1F7;color:#3E4A66;font:500 13.5px/1.5 Montserrat,system-ui,sans-serif}.sap-step .esp b{display:block;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#55668A;margin-bottom:4px}",
    ".sap-reg{margin:18px 4px 14px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.sap-reg span{font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#938B8A;margin-right:4px}.sap-reg i{font:500 11.5px Montserrat,system-ui,sans-serif;font-style:normal;padding:6px 10px;border-radius:999px;background:#F3EFEA;color:#6F6867}",
    ".sap-nota{display:none;margin:0 0 12px}.sap-nota.on{display:block}.sap-nota label{display:block;margin:0 4px 6px;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#9A6B12}",
    ".sap-nota textarea:focus{outline:2px solid #E9826A;outline-offset:0}.sap-nota textarea{width:100%;min-height:64px;border:1px solid #E5DED6;border-radius:16px;padding:12px 14px;font:500 15px/1.45 Montserrat,system-ui,sans-serif;color:#3E3F3F;background:#fff;resize:none}",
    ".sap-nota .bt{display:flex;justify-content:flex-end;gap:8px;margin-top:8px}.sap-nota button{border:0;padding:11px 16px;border-radius:999px;font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;background:#3E3F3F;color:#FAF8F6;cursor:pointer}.sap-nota button.sec{background:#F3EFEA;color:#3E3F3F}",
    ".sap-resp{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:auto}.sap-resp button{border:0;border-radius:20px;padding:16px 6px 13px;display:flex;flex-direction:column;align-items:center;gap:7px;font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;cursor:pointer;transition:transform .12s}",
    ".sap-resp button:active{transform:scale(.96)}.sap-resp .si{background:#3E3F3F;color:#FAF8F6}.sap-resp .no{background:#FBEAE6;color:#B54D36}.sap-resp .raro{background:#FBF3E2;color:#9A6B12}.sap-resp button[disabled]{opacity:.5}",
    ".sap-pie{margin:12px 4px 0;text-align:center;font:500 11.5px/1.5 Montserrat,system-ui,sans-serif;color:#8A8580}.sap-pie b{color:#3E3F3F;font-weight:600}",
    ".sap-fin{margin:auto 0;text-align:center;padding:24px 12px}.sap-fin b{display:block;font:400 26px/1.2 Valky,Georgia,serif;margin-bottom:10px}.sap-fin p{margin:0 0 22px;font:500 14px/1.55 Montserrat,system-ui,sans-serif;color:#6F6867}",
    ".sap-fin button{border:0;padding:13px 22px;border-radius:999px;font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;background:#3E3F3F;color:#FAF8F6;cursor:pointer}",
    ".sap-err{margin:8px 4px 0;font:500 12px/1.4 Montserrat,system-ui,sans-serif;color:#B54D36;min-height:1em}",
    /* La prueba visual (3-dic-2026, apps-script/pruebavisual.js): «Ver y probar» abre la página interactiva a pantalla completa */
    ".sap-ver{margin-top:14px;width:100%;border:0;border-radius:16px;padding:14px 16px;display:flex;align-items:center;gap:12px;background:#3E3F3F;color:#FAF8F6;font:600 12px Montserrat,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;text-align:left}",
    ".sap-ver small{display:block;margin-top:3px;font:500 11.5px Montserrat,system-ui,sans-serif;letter-spacing:0;text-transform:none;opacity:.7}.sap-ver:active{transform:scale(.98)}",
    ".sap-vis{position:fixed;inset:0;z-index:2147483001;background:#141312;display:flex;flex-direction:column;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px);opacity:0;transition:opacity .3s}.sap-vis.on{opacity:1}",
    ".sap-vis-hd{display:flex;align-items:center;gap:10px;padding:10px 12px;color:#EDEAE6}.sap-vis-hd small{flex:1;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;opacity:.7}",
    ".sap-vis-hd button{border:0;border-radius:999px;padding:10px 16px;background:#FAF8F6;color:#3E3F3F;font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}",
    ".sap-vis iframe{flex:1;width:100%;border:0;background:#fff}.sap-vis .msg{margin:auto;color:#EDEAE6;font:500 14px Montserrat,system-ui,sans-serif;padding:24px;text-align:center}",
    /* El banco de prueba (#1213): arriba el banco (aislado), abajo el paso compacto y sus tres respuestas, en una sola pantalla */
    ".sap-hd small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}",
    ".sap.sap-b .sap-hd{padding:8px 12px 6px 16px}.sap.sap-b .sap-x{width:34px;height:34px}",
    ".sap-bn{flex:1 1 auto;min-height:0;position:relative;margin:0 10px;border-radius:18px;overflow:hidden;background:#fff;box-shadow:0 18px 40px -26px rgba(70,50,40,.45),0 1px 3px rgba(70,50,40,.06)}",
    ".sap-bn iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff}.sap-bn .msg{position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;font:500 13px/1.5 Montserrat,system-ui,sans-serif;color:#8A8580}",
    ".sap.sap-b .sap-pg{flex:none;overflow:visible;padding:10px 14px 12px}",
    ".sap-pn-top{display:flex;align-items:center;gap:10px;margin:0 2px 6px}.sap-pn-top .n{font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#938B8A;white-space:nowrap}",
    ".sap-pn-top .sap-barra{flex:1;margin:0;min-width:40px}.sap-pn-top .sap-barra i{height:4px}.sap-pn-top .sap-ondas{margin-left:0}",
    ".sap-pn-top .deb{flex:none;border:0;border-radius:999px;padding:6px 10px 6px 12px;display:inline-flex;align-items:center;gap:4px;background:#EEF1F7;color:#3E4A66;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}",
    ".sap-pn-top .deb svg{transition:transform .2s}.sap-pn-top .deb[aria-expanded=false] svg{transform:rotate(180deg)}",
    ".sap-pn-tx{max-height:30vh;overflow:auto;-webkit-overflow-scrolling:touch}.sap-pn-tx p{margin:0 2px;font:500 15px/1.42 Montserrat,system-ui,sans-serif;color:#3E3F3F}",
    ".sap-pn-tx .esp{margin-top:8px;padding:9px 12px;border-radius:14px;background:#EEF1F7;color:#3E4A66;font:500 13px/1.45 Montserrat,system-ui,sans-serif}.sap-pn-tx .esp b{display:block;font:600 9.5px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#55668A;margin-bottom:2px}.sap-pn-tx .esp.plegado{display:none}",
    ".sap.sap-b .sap-nota{margin:8px 0 0}.sap.sap-b .sap-nota textarea{min-height:44px;padding:9px 12px;font-size:14px}.sap.sap-b .sap-nota .bt{margin-top:6px}",
    ".sap.sap-b .sap-resp{margin-top:10px}.sap.sap-b .sap-resp button{flex-direction:row;justify-content:center;padding:13px 6px;border-radius:16px;gap:6px}.sap.sap-b .sap-err{margin:4px 4px 0;min-height:0}",
    /* Pruebas v2 (#1220): las opciones para elegir y la barra de chat (texto, foto, nota de voz) */
    ".sap-op{margin:8px 0 0;display:grid;gap:6px}.sap-op .g{display:flex;align-items:center;gap:6px;overflow-x:auto;padding:1px 0;-webkit-overflow-scrolling:touch;scrollbar-width:none}.sap-op .g::-webkit-scrollbar{display:none}",
    ".sap-op .g b{flex:none;font:600 9.5px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#938B8A;margin-right:2px}",
    ".sap-op button{flex:none;border:1px solid #E5DED6;background:#fff;border-radius:999px;padding:7px 12px;font:700 12px Montserrat,system-ui,sans-serif;color:#3E3F3F;cursor:pointer;white-space:nowrap;transition:transform .12s,background .2s,color .2s}",
    ".sap-op button small{font-weight:500;color:#8A8580;margin-left:5px}.sap-op button:active{transform:scale(.95)}",
    ".sap-op button.on{background:#3E3F3F;color:#FAF8F6;border-color:#3E3F3F}.sap-op button.on small{color:#D8D2CC}.sap-op button[disabled]{opacity:.55}",
    ".sap-op .ok{flex:none;font:600 10.5px Montserrat,system-ui,sans-serif;color:#2F6B47;margin-left:2px}",
    ".sap-notas{margin-top:8px;display:flex;flex-direction:column;gap:4px;max-height:76px;overflow:auto;-webkit-overflow-scrolling:touch}",
    ".sap-notas div{align-self:flex-end;max-width:88%;background:#EEF1F7;color:#3E4A66;border-radius:14px 14px 4px 14px;padding:6px 10px;font:500 12.5px/1.35 Montserrat,system-ui,sans-serif;word-break:break-word}",
    ".sap-notas div small{display:block;font-size:9.5px;letter-spacing:.06em;text-transform:uppercase;opacity:.65;margin-bottom:1px}.sap-notas img{display:block;max-width:120px;max-height:80px;border-radius:8px;margin-top:3px}",
    ".sap-chat{margin-top:8px;display:flex;align-items:flex-end;gap:4px;background:#fff;border:1px solid #E5DED6;border-radius:22px;padding:3px}",
    ".sap-chat textarea{flex:1;min-width:0;border:0;resize:none;font:500 14px/1.35 Montserrat,system-ui,sans-serif;padding:8px 6px;height:36px;max-height:84px;background:transparent;color:#3E3F3F;outline:none}",
    ".sap-chat button{flex:none;width:36px;height:36px;border-radius:50%;border:0;display:grid;place-items:center;background:transparent;color:#6F6867;cursor:pointer}",
    ".sap-chat .env{background:#3E3F3F;color:#FAF8F6}.sap-chat .env[disabled]{opacity:.4}.sap-chat .mic.on{background:#E9826A;color:#fff;animation:sapLat 1.1s ease-in-out infinite}",
    "@keyframes sapLat{0%,100%{opacity:1}50%{opacity:.6}}",
    ".sap-chat-st{font:500 11px Montserrat,system-ui,sans-serif;color:#8A8580;margin:3px 10px 0;min-height:0}.sap-chat-st:empty{display:none}",
    /* Ver sin probar (Plataforma de pruebas, 4-dic-2026): sin el punto de «grabando», su estado y los pasos solo para leer */
    ".sap.ver .sap-hd small i{display:none}.sap-est{margin:0 2px 4px;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#6F6867}",
    ".sap-lee{margin:8px 0 0;padding:0 0 0 20px;font:500 14px/1.5 Montserrat,system-ui,sans-serif;color:#3E3F3F}.sap-lee li{margin:0 0 8px}.sap-lee li small{display:block;color:#6F6867;font-size:12.5px}"
  ].join("");
  function svg(p, sz) { return '<svg viewBox="0 0 24 24" width="' + (sz || 22) + '" height="' + (sz || 22) + '" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  function el(tag, cls, txt) { var x = d.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; }

  /* ── La voz local: la app (puente «prueba») o, fuera de la app, la del navegador ── */
  var puente = null, esperas = {}, seq = 0;
  function nativo() { try { return !!(w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma); } catch (e) { return false; } }
  function mandar(o) { try { w.webkit.messageHandlers.alma.postMessage(Object.assign({ accion: "prueba" }, o)); return true; } catch (e) { return false; } }
  w.AlmaPruebaGuiada = { evento: function (e) {
    if (!e) return;
    if (e.tipo === "hola") { puente = true; var h = esperas.hola; delete esperas.hola; if (h) h(true); return; }
    var f = esperas[e.id]; if (!f) return; delete esperas[e.id]; f(e);
  } };
  function saludar() {
    if (puente !== null) return Promise.resolve(puente);
    if (!nativo()) { puente = false; return Promise.resolve(false); }
    return new Promise(function (ok) { esperas.hola = ok; mandar({ que: "hola" }); setTimeout(function () { if (esperas.hola) { delete esperas.hola; puente = false; ok(false); } }, 900); });
  }
  /* Las voces locales (#1213): alma · claudio · maricarmen; cualquier otra cosa es alma. Nada de ElevenLabs. */
  var VOCES = ["alma", "claudio", "maricarmen"];
  function vozDe(x) { x = String(x || "").toLowerCase().trim(); return VOCES.indexOf(x) >= 0 ? x : "alma"; }
  /* Fuera de la app: Alma y Maricarmen, dos voces de mujer distintas si el navegador tiene; Claudio, una de hombre. Si no
     hay otra, la misma voz con otro tono. */
  var HOMBRE = /\b(jorge|diego|juan|carlos|pablo|ra[uú]l|[aá]lvaro|alonso|enrique|andr[eé]s|miguel|antonio|jos[eé]|manuel|francisco|gonzalo|federico|tom[aá]s)\b|\bmale\b/i;
  function vozNavegador(quien) {
    var l = []; try { l = w.speechSynthesis.getVoices() || []; } catch (e) {}
    var es = l.filter(function (v) { return /^es/i.test(v.lang); });
    var hombres = es.filter(function (v) { return HOMBRE.test(v.name); }), mujeres = es.filter(function (v) { return !HOMBRE.test(v.name); });
    if (quien === "claudio") return { v: hombres[0] || es[0] || null, tono: hombres[0] ? 1 : 0.7 };
    if (quien === "maricarmen") return { v: mujeres[1] || mujeres[0] || es[0] || null, tono: mujeres[1] ? 1.05 : 1.25 };
    return { v: mujeres[0] || es[0] || null, tono: 1 };
  }
  var voz = {
    /* quien: alma (de fábrica) · claudio · maricarmen */
    decir: function (t, quien) {
      t = String(t || "").trim(); if (!t) return Promise.resolve();
      quien = vozDe(quien);
      return saludar().then(function (hay) {
        if (hay) return new Promise(function (ok) { var id = "d" + (++seq); esperas[id] = function () { ok(); }; mandar({ que: "decir", texto: t, id: id, voz: quien });
          setTimeout(function () { if (esperas[id]) { delete esperas[id]; ok(); } }, 8000 + t.length * 120); });
        if (!w.speechSynthesis || !w.SpeechSynthesisUtterance) return;
        return new Promise(function (ok) {
          try { w.speechSynthesis.cancel(); var u = new w.SpeechSynthesisUtterance(t), nv = vozNavegador(quien); u.lang = nv.v ? nv.v.lang : "es-MX"; if (nv.v) u.voice = nv.v; u.pitch = nv.tono; u.rate = 0.95; u.onend = u.onerror = function () { ok(); }; w.speechSynthesis.speak(u); }
          catch (e) { ok(); }
          setTimeout(ok, 6000 + t.length * 110);
        });
      });
    },
    /* → lo que oyó ("" si nada). Fuera de la app, solo si el navegador sabe reconocer la voz. */
    escuchar: function (seg) {
      return saludar().then(function (hay) {
        if (hay) return new Promise(function (ok) { var id = "e" + (++seq); esperas[id] = function (e) { ok(e && e.texto ? String(e.texto) : ""); }; mandar({ que: "escuchar", id: id, segundos: seg || 8 });
          setTimeout(function () { if (esperas[id]) { delete esperas[id]; ok(""); } }, ((seg || 8) + 6) * 1000); });
        var SR = w.SpeechRecognition || w.webkitSpeechRecognition; if (!SR) return "";
        return new Promise(function (ok) {
          var r, hecho = false, fin = function (t) { if (hecho) return; hecho = true; try { r.stop(); } catch (e) {} ok(t || ""); };
          try { r = new SR(); r.lang = "es-MX"; r.interimResults = false; r.maxAlternatives = 1; r.onresult = function (e) { fin(e.results[0][0].transcript); }; r.onerror = r.onend = function () { fin(""); }; r.start(); } catch (e) { fin(""); }
          setTimeout(function () { fin(""); }, (seg || 8) * 1000);
        });
      });
    },
    callar: function () {
      Object.keys(esperas).forEach(function (k) { if (k !== "hola") { var f = esperas[k]; delete esperas[k]; try { f({}); } catch (e) {} } });
      if (puente) mandar({ que: "callar" }); else { try { if (w.speechSynthesis) w.speechSynthesis.cancel(); } catch (e) {} }
    }
  };

  function abrir(p, api, soloVer) {
    if (!d.getElementById("sap-css")) { var cs = el("style"); cs.id = "sap-css"; cs.textContent = CSS; d.head.appendChild(cs); }
    return new Promise(function (cerrarOk) {
      var S = { prueba: null, i: 0, resp: [], ocupado: false, vivo: true, turno: 0, banco: "", montado: "", pagina: null, oyendo: false, plegado: (w.innerHeight || 800) < 700 };
      var root = el("div", "sap"); root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Prueba guiada: " + p.titulo);
      root.innerHTML = '<div class="sap-hd"><small><i></i><span>Prueba guiada · grabando</span></small><button type="button" class="sap-x" aria-label="Salir de la prueba">' + svg('<path d="M6 6l12 12M18 6L6 18"/>', 18) + '</button></div><div class="sap-pg"></div>';
      d.body.appendChild(root); void root.offsetWidth; root.classList.add("on");
      var pg = root.querySelector(".sap-pg"), rotulo = root.querySelector(".sap-hd small span"), bn = null;
      var cerrar = function () {
        if (!S.vivo) return; S.vivo = false; quitarBanco(); voz.callar();
        root.classList.remove("on"); setTimeout(function () { root.remove(); }, 420); cerrarOk();
      };
      root.querySelector(".sap-x").onclick = function () {
        if (S.prueba && S.resp.filter(Boolean).length < S.prueba.pasos.length) { voz.callar(); Promise.resolve(api.terminar({ prueba_id: S.prueba.id, salir: true })).then(cerrar, cerrar); }
        else cerrar();
      };
      pg.appendChild(el("div", "sap-tit", p.titulo)); var sub = el("div", "sap-sub", soloVer ? "Abriendo…" : "Preparando la prueba…"); pg.appendChild(sub);
      if (soloVer) {   // ver sin probar (Plataforma de pruebas): nada se empieza ni se graba
        root.classList.add("ver"); rotulo.textContent = p.titulo || "Prueba";
        Promise.resolve(api.detalle(String(p.id || ""))).then(function (r) {
          if (!S.vivo) return;
          if (!r || !r.ok || !r.prueba) { sub.textContent = (r && r.error) || "No pude abrir la prueba. Intenta otra vez."; return; }
          S.prueba = r.prueba; S.lee = r.prueba.pasos || []; S.prueba.pasos = []; S.resp = [];
          S.ops = r.prueba.opciones || []; S.anot = r.prueba.anotaciones || { notas: [], eleccion: {} }; S.anot.eleccion = S.anot.eleccion || {}; S.anot.notas = S.anot.notas || [];
          S.banco = r.prueba.banco && api.visual ? String(r.prueba.banco) : "";
          if (S.banco) { root.classList.add("sap-b"); bn = el("div", "sap-bn"); root.insertBefore(bn, pg); }
          rotulo.textContent = r.prueba.nombre || p.titulo || "Prueba";
          pintarVer();
        }, function () { sub.textContent = "No pude abrir la prueba. Intenta otra vez."; });
      } else Promise.resolve(api.empezar(p.proyecto_id || String(p.id || "").replace(/^pr:/, ""))).then(function (r) {
        if (!S.vivo) return;
        if (!r || !r.ok) { sub.textContent = (r && r.error) || "No pude abrir la prueba. Intenta otra vez."; return; }
        S.prueba = r.prueba; S.i = r.prueba.paso || 0; S.resp = r.prueba.pasos.map(function (x) { return x.respuesta || ""; });
        S.ops = r.prueba.opciones || []; S.anot = r.prueba.anotaciones || { notas: [], eleccion: {} }; S.anot.eleccion = S.anot.eleccion || {}; S.anot.notas = S.anot.notas || [];   // Pruebas v2 (#1220)
        S.banco = r.prueba.banco && api.visual ? String(r.prueba.banco) : "";   // la prueba se hace ahí mismo, en su banco (#1213)
        if (S.banco) { root.classList.add("sap-b"); bn = el("div", "sap-bn"); root.insertBefore(bn, pg); rotulo.textContent = r.prueba.nombre + " · grabando"; }
        pintar(); hablar(r.decir);
      }, function () { sub.textContent = "No pude abrir la prueba. Intenta otra vez."; });

      function barra() {
        var br = el("div", "sap-barra"); S.prueba.pasos.forEach(function (q, k) { br.appendChild(el("i", S.resp[k] === "funciono" ? "ok" : S.resp[k] === "raro" ? "mal" : S.resp[k] === "no" ? "no" : k === S.i ? "on" : "")); });
        return br;
      }
      function ondas() { var on = el("span", "sap-ondas"); on.innerHTML = "<i></i><i></i><i></i><i></i>"; return on; }
      function pintar() {
        var P = S.prueba, x = P.pasos[S.i];
        pg.innerHTML = "";
        if (S.banco) pintarBanco(x); else pintarSolo(x);
        /* Lo de los dos: la nota de «no» o «algo raro», los tres botones y el error */
        var nt = el("div", "sap-nota"); nt.appendChild(el("label", "", "¿Qué pasó? Dímelo en una frase"));
        var ta = el("textarea"); ta.setAttribute("aria-label", "Qué pasó"); nt.appendChild(ta);
        var nb = el("div", "bt"), sg = el("button", "sec", "Sin nota"), gd = el("button", "", "Guardar"); sg.type = gd.type = "button"; nb.appendChild(sg); nb.appendChild(gd); nt.appendChild(nb); pg.appendChild(nt);
        S.nota = { caja: nt, ta: ta };
        sg.onclick = function () { responder(S.pide, "", true); };
        gd.onclick = function () { responder(S.pide, ta.value.trim(), !ta.value.trim()); };
        if (S.ops.length) pg.appendChild(pintarOpciones());   // elegir ahí mismo (#1220)
        if (api.nota) pg.appendChild(pintarChat());           // la barra de chat: lo que anotes queda como ajuste (#1220)
        var rs = el("div", "sap-resp");
        [["si", "funciono", '<path d="M5 12.5l4.5 4.5L19 7.5"/>', "Funcionó"], ["no", "no", '<path d="M6 6l12 12M18 6L6 18"/>', "No"], ["raro", "raro", '<path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9"/>', "Algo raro"]].forEach(function (b) {
          var bt = el("button", b[0]); bt.type = "button"; bt.innerHTML = svg(b[2], S.banco ? 18 : 22); bt.appendChild(d.createTextNode(b[3])); bt.onclick = function () { if (S.pagina) S.pagina.parar(); voz.callar(); S.turno++; responder(b[1], "", false); }; rs.appendChild(bt);
        });
        pg.appendChild(rs); S.botones = rs;
        S.err = el("div", "sap-err"); pg.appendChild(S.err);
        if (!S.banco) { var pie = el("div", "sap-pie"); pie.innerHTML = "También puedes decirlo en voz alta. Si algo falla, <b>el registro va a Claudio</b>."; pg.appendChild(pie); }
      }
      /* Ver sin probar: la página arriba (si tiene) y abajo su estado, los pasos para leer (si no tiene página), sus opciones
         y la barra de chat. Elegir y anotar solo en una prueba del registro (con proyecto). */
      function pintarVer() {
        var P = S.prueba; pg.innerHTML = "";
        if (S.banco && S.montado !== S.banco) { S.montado = S.banco; S.pagina = montarPagina(bn, S.banco, "Abriendo el prototipo…"); }
        if (!S.banco) pg.appendChild(el("div", "sap-tit", P.nombre || p.titulo));
        if (P.linea) pg.appendChild(el("div", "sap-est", P.linea));
        if (!S.banco && S.lee.length) {
          var ol = el("ol", "sap-lee");
          S.lee.forEach(function (x) { var li = el("li", "", x.haces); li.appendChild(el("small", "", "Debería: " + x.deberia)); ol.appendChild(li);
            if (x.visual && api.visual) { var vb = el("button", "sap-ver"); vb.type = "button"; vb.appendChild(el("span", "", "Ver en pantalla")); vb.onclick = function () { verVisual(x.visual); }; li.appendChild(vb); } });
          pg.appendChild(ol);
        }
        if (S.ops.length && P.proyecto_id) pg.appendChild(pintarOpciones());
        if (api.nota && P.proyecto_id) pg.appendChild(pintarChat());
        S.err = el("div", "sap-err"); pg.appendChild(S.err);
      }
      /* ── Pruebas v2 (#1220): elegir ahí mismo ── */
      function pintarOpciones() {
        var caja = el("div", "sap-op");
        S.ops.forEach(function (gr) {
          var g = el("div", "g"); g.setAttribute("role", "radiogroup"); g.setAttribute("aria-label", gr.titulo || "Elige una opción");
          if (gr.titulo) g.appendChild(el("b", "", gr.titulo));
          var ya = S.anot.eleccion[gr.grupo] && S.anot.eleccion[gr.grupo].k;
          gr.opciones.forEach(function (o) {
            var b = el("button", o.k === ya ? "on" : ""); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(o.k === ya));
            b.appendChild(d.createTextNode(o.k)); if (o.t) b.appendChild(el("small", "", o.t));
            b.onclick = function () { elegir(gr.grupo, o.k, false); }; b.dataset.k = o.k; g.appendChild(b);
          });
          var ok = el("span", "ok", ya ? "✓ Elegida" : ""); g.appendChild(ok);
          gr._g = g; gr._ok = ok; caja.appendChild(g);
        });
        return caja;
      }
      function marcar(grupo, k, txt) {
        S.ops.forEach(function (gr) {
          if (gr.grupo !== grupo || !gr._g) return;
          Array.prototype.forEach.call(gr._g.querySelectorAll("button"), function (b) { var on = b.dataset.k === k; b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on)); });
          gr._ok.textContent = txt || "";
        });
      }
      /* Se marca al instante (en el banco también), se guarda y se envía; si falla, vuelve a la de antes. desdeBanco: Juan la tocó dentro del banco. */
      function elegir(grupo, k, desdeBanco) {
        if (!api.elegir || !S.prueba) return;
        var antes = S.anot.eleccion[grupo] && S.anot.eleccion[grupo].k;
        if (antes === k) { marcar(grupo, k, "✓ Elegida"); if (!desdeBanco && S.pagina && S.pagina.elegir) S.pagina.elegir(grupo, k); return; }
        marcar(grupo, k, "Guardando…"); if (!desdeBanco && S.pagina && S.pagina.elegir) S.pagina.elegir(grupo, k);
        Promise.resolve(api.elegir({ proyecto_id: S.prueba.proyecto_id, grupo: grupo, opcion: k })).then(function (r) {
          if (!S.vivo) return;
          if (!r || !r.ok) { marcar(grupo, antes, ""); if (S.err) S.err.textContent = (r && r.error) || "No se guardó la elección."; return; }
          S.anot = r.anotaciones || S.anot; marcar(grupo, k, "✓ Enviada");
          if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}
        }, function () { if (S.vivo) { marcar(grupo, antes, ""); if (S.err) S.err.textContent = "No se guardó la elección. Intenta otra vez."; } });
      }
      /* ── Pruebas v2 (#1220): la barra de chat (texto, foto o nota de voz) ── */
      function burbuja(n) {
        var b = el("div", ""), cuando = n.ts ? new Date(n.ts) : null;
        b.appendChild(el("small", "", (n.voz ? "Nota de voz" : n.adjunto && /^image/.test(n.adjunto.mime || "") ? "Foto" : "Nota") + (cuando ? " · " + cuando.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "")));
        if (n.texto && !(n.texto === "Foto" && n.adjunto)) b.appendChild(d.createTextNode(n.texto));
        if (n.vista) { var im = el("img"); im.src = n.vista; im.alt = "Foto anotada"; b.appendChild(im); }
        return b;
      }
      function pintarChat() {
        var cj = el("div", ""), ls = el("div", "sap-notas"); ls.setAttribute("aria-label", "Tus notas de esta prueba");
        S.anot.notas.slice(-8).forEach(function (n) { ls.appendChild(burbuja(n)); });
        if (S.anot.notas.length) cj.appendChild(ls);
        var bar = el("div", "sap-chat"), inp = el("input"); inp.type = "file"; inp.accept = "image/*"; inp.hidden = true;
        var fo = el("button", "fo"); fo.type = "button"; fo.setAttribute("aria-label", "Agregar una foto"); fo.innerHTML = svg('<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.5"/><path d="M8.5 6l1.5-2.5h4L15.5 6"/>', 20);
        var ta = el("textarea"); ta.rows = 1; ta.placeholder = "Anota un ajuste…"; ta.setAttribute("aria-label", "Anotación de la prueba"); ta.value = S.borrador || "";
        var mic = el("button", "mic"); mic.type = "button"; mic.setAttribute("aria-label", "Grabar una nota de voz"); mic.innerHTML = svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>', 20);
        var env = el("button", "env"); env.type = "button"; env.setAttribute("aria-label", "Guardar la nota"); env.innerHTML = svg('<path d="M5 12h13M13 6l6 6-6 6"/>', 18); env.disabled = !ta.value.trim();
        var st = el("div", "sap-chat-st");
        bar.appendChild(fo); bar.appendChild(inp); bar.appendChild(ta); bar.appendChild(mic); bar.appendChild(env); cj.appendChild(bar); cj.appendChild(st);
        var alto = function () { ta.style.height = "36px"; ta.style.height = Math.min(84, Math.max(36, ta.scrollHeight)) + "px"; };
        ta.oninput = function () { S.borrador = ta.value; env.disabled = !ta.value.trim(); alto(); };
        ta.onfocus = function () { voz.callar(); S.turno++; root.classList.remove("habla"); };   // escribiendo, la guía no habla ni escucha
        function guardar(o, vista, ok) {
          st.textContent = "Guardando…"; env.disabled = true;
          Promise.resolve(api.nota(Object.assign({ proyecto_id: S.prueba.proyecto_id }, o))).then(function (r) {
            if (!S.vivo) return;
            if (!r || !r.ok) { st.textContent = (r && r.error) || "No se guardó. Intenta otra vez."; env.disabled = !ta.value.trim(); return; }
            var n = r.nota || { ts: Date.now(), texto: o.texto || "" }; if (vista) n.vista = vista;
            S.anot.notas.push(n); if (!ls.parentNode) cj.insertBefore(ls, bar); ls.appendChild(burbuja(n)); ls.scrollTop = ls.scrollHeight;
            st.textContent = "Quedó como ajuste ✓"; setTimeout(function () { if (st.textContent === "Quedó como ajuste ✓") st.textContent = ""; }, 2500);
            if (ok) ok();
          }, function () { if (S.vivo) { st.textContent = "No se guardó. Intenta otra vez."; env.disabled = !ta.value.trim(); } });
        }
        env.onclick = function () { var t = ta.value.trim(); if (!t) return; guardar({ texto: t }, null, function () { ta.value = ""; S.borrador = ""; alto(); env.disabled = true; }); };
        fo.onclick = function () { inp.click(); };
        inp.onchange = function () {
          var fl = inp.files && inp.files[0]; inp.value = ""; if (!fl) return;
          st.textContent = "Preparando la foto…";
          achicar(fl).then(function (url) { var t = ta.value.trim(); guardar({ foto: url.split(",")[1], foto_mime: "image/jpeg", texto: t }, url, function () { ta.value = ""; S.borrador = ""; alto(); }); }, function () { st.textContent = "No pude leer esa foto."; });
        };
        var rec = null, partes = [];
        mic.onclick = function () {
          if (rec) { rec.stop(); return; }
          if (!api.dictar || !navigator.mediaDevices || !w.MediaRecorder) { st.textContent = "Aquí no puedo grabar; escríbelo."; return; }
          voz.callar(); S.turno++; root.classList.remove("habla");
          navigator.mediaDevices.getUserMedia({ audio: true }).then(function (flujo) {
            var tipo = ["audio/mp4", "audio/webm"].filter(function (t) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t); })[0];
            partes = []; rec = new MediaRecorder(flujo, tipo ? { mimeType: tipo } : undefined);
            rec.ondataavailable = function (e) { if (e.data && e.data.size) partes.push(e.data); };
            rec.onstop = function () {
              flujo.getTracks().forEach(function (t) { t.stop(); }); var mime = rec.mimeType || tipo || "audio/mp4"; rec = null; mic.classList.remove("on");
              if (!partes.length) { st.textContent = "No se grabó nada."; return; }
              st.textContent = "Pasándola a texto…";
              var fr = new FileReader();
              fr.onload = function () {
                var b64 = String(fr.result).split(",")[1];
                Promise.resolve(api.dictar({ audio: b64, mime: mime })).then(function (r) {
                  var t = r && r.ok && r.texto ? String(r.texto).trim() : "";
                  guardar({ texto: t, voz: true, audio: b64, audio_mime: mime }, null);
                }, function () { guardar({ texto: "", voz: true, audio: b64, audio_mime: mime }, null); });
              };
              fr.readAsDataURL(new Blob(partes, { type: mime }));
            };
            rec.start(); mic.classList.add("on"); st.textContent = "Te escucho… toca el micrófono para terminar.";
          }, function () { st.textContent = "Sin permiso del micrófono; escríbelo."; });
        };
        return cj;
      }
      /* La foto se achica (lado mayor 1600 px, JPG) antes de subirla. */
      function achicar(fl) {
        return new Promise(function (ok, mal) {
          var fr = new FileReader();
          fr.onerror = mal;
          fr.onload = function () {
            var im = new Image(); im.onerror = mal;
            im.onload = function () {
              var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = d.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
              c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", .82));
            };
            im.src = fr.result;
          };
          fr.readAsDataURL(fl);
        });
      }
      /* Sin banco (las pruebas de antes): el paso en grande, la roca y «Ver y probar en pantalla» si el paso lo trae */
      function pintarSolo(x) {
        var P = S.prueba, n = P.pasos.length, hechos = S.resp.filter(function (r) { return r === "funciono"; }).length;
        pg.appendChild(el("div", "sap-tit", P.nombre)); pg.appendChild(el("div", "sap-sub", [P.sub, P.necesita ? "con " + P.necesita : ""].filter(Boolean).join(" · ")));
        pg.appendChild(barra());
        var nn = el("div", "sap-n"); nn.appendChild(el("span", "", "Paso " + (S.i + 1) + " de " + n)); nn.appendChild(el("span", "", hechos ? hechos + (hechos === 1 ? " funcionó" : " funcionaron") : "")); pg.appendChild(nn);
        var vz = el("div", "sap-voz"), rc = el("div", "sap-roca"); vz.appendChild(rc);
        if (w.SANav && w.SANav.roca) { try { w.SANav.roca(rc, { d: 64 }); } catch (e) {} }   // la misma piedra de Alma (una roca)
        var lb = el("div", "lb"); lb.appendChild(d.createTextNode("Alma te guía")); lb.appendChild(ondas());
        var corto = x.haces.length > 70 ? x.haces.slice(0, 68) + "…" : x.haces; S.dice = el("span", "q", /«/.test(corto) ? corto : "«" + corto + "»"); lb.appendChild(S.dice); vz.appendChild(lb); pg.appendChild(vz);
        var st = el("div", "sap-step"); st.appendChild(el("div", "hz", "Qué haces" + (x.donde_tx ? " · " + x.donde_tx : ""))); st.appendChild(el("p", "", x.haces));
        var es = el("div", "esp"); es.appendChild(el("b", "", "Lo que debería pasar")); es.appendChild(d.createTextNode(x.deberia)); st.appendChild(es);
        if (x.visual && api.visual) {   // la prueba visual de este paso: se toca con el dedo y se vuelve a la prueba
          var vb = el("button", "sap-ver"); vb.type = "button"; vb.innerHTML = svg('<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>', 22);
          var vt = el("span", "", "Ver y probar en pantalla"); vt.appendChild(el("small", "", "Tócalo con el dedo; luego vuelve y dime si funcionó")); vb.appendChild(vt);
          vb.onclick = function () { voz.callar(); S.turno++; root.classList.remove("habla"); verVisual(x.visual); }; st.appendChild(vb);
        }
        pg.appendChild(st);
        var rg = el("div", "sap-reg"); rg.appendChild(el("span", "", "Se anota")); ["Pasos de la app", "La voz", "Lo que digas", "Tiempos"].forEach(function (t) { rg.appendChild(el("i", "", t)); }); pg.appendChild(rg);
      }
      /* Con banco (#1213): arriba el banco (o el «visual» propio del paso); abajo «Paso n de N», lo que haces y «Debería…» */
      function pintarBanco(x) {
        var n = S.prueba.pasos.length, quiero = x.visual || S.banco;
        if (quiero !== S.montado) { quitarBanco(); S.montado = quiero; S.pagina = montarPagina(bn, quiero, "Abriendo el banco de prueba…"); }
        var top = el("div", "sap-pn-top"); top.appendChild(el("span", "n", "Paso " + (S.i + 1) + " de " + n)); top.appendChild(ondas()); top.appendChild(barra());
        var db = el("button", "deb"); db.type = "button"; db.setAttribute("aria-expanded", String(!S.plegado)); db.appendChild(d.createTextNode("Debería…")); db.insertAdjacentHTML("beforeend", svg('<path d="M6 15l6-6 6 6"/>', 12)); top.appendChild(db);
        pg.appendChild(top);
        var tx = el("div", "sap-pn-tx"); tx.appendChild(el("p", "", x.haces));
        var es = el("div", "esp" + (S.plegado ? " plegado" : "")); es.appendChild(el("b", "", "Debería pasar")); es.appendChild(d.createTextNode(x.deberia)); tx.appendChild(es); pg.appendChild(tx);
        db.onclick = function () { S.plegado = !S.plegado; es.classList.toggle("plegado", S.plegado); db.setAttribute("aria-expanded", String(!S.plegado)); };
      }
      function quitarBanco() { if (S.pagina) { S.pagina.quitar(); S.pagina = null; } S.montado = ""; if (bn) bn.innerHTML = ""; }
      /* Alma dice el paso y luego escucha «funcionó», «no» o «algo raro» (dos intentos; los botones siempre sirven). */
      function hablar(t, intentos) {
        var mio = ++S.turno; intentos = intentos == null ? 2 : intentos;
        root.classList.add("habla");
        voz.decir(t).then(function () {
          root.classList.remove("habla");
          if (!S.vivo || mio !== S.turno || S.ocupado) return;
          S.oyendo = true;
          return voz.escuchar(S.pide ? 12 : 8).then(function (oido) {
            S.oyendo = false;
            if (!S.vivo || mio !== S.turno || S.ocupado || !oido) return;
            if (S.pide) { S.nota.ta.value = oido; responder(S.pide, oido, false); return; }
            S.ocupado = true;
            Promise.resolve(api.paso({ prueba_id: S.prueba.id, i: S.i, dicho: oido })).then(function (r) {
              S.ocupado = false;
              if (!S.vivo || mio !== S.turno) return;
              if (r && r.ok && r.entendido === false) { if (intentos > 0) hablar(r.decir, intentos - 1); return; }
              despues(r);
            }, function () { S.ocupado = false; });
          });
        });
      }
      function responder(resp, nota, sinNota) {
        if (S.ocupado || !S.prueba) return;
        S.ocupado = true; S.err.textContent = "";
        Array.prototype.forEach.call(S.botones.children, function (b) { b.disabled = true; });
        Promise.resolve(api.paso({ prueba_id: S.prueba.id, i: S.i, respuesta: resp, nota: nota || "", sin_nota: !!sinNota })).then(function (r) {
          S.ocupado = false; Array.prototype.forEach.call(S.botones.children, function (b) { b.disabled = false; });
          despues(r);
        }, function () { S.ocupado = false; Array.prototype.forEach.call(S.botones.children, function (b) { b.disabled = false; }); S.err.textContent = "No se guardó. Intenta otra vez."; });
      }
      function despues(r) {
        if (!S.vivo) return;
        if (!r || !r.ok) { S.err.textContent = (r && r.error) || "No se guardó. Intenta otra vez."; return; }
        if (r.pide_nota) { S.pide = r.respuesta; S.nota.caja.classList.add("on"); S.nota.ta.focus(); hablar(r.decir, 0); return; }
        S.pide = null; S.resp[r.i] = r.respuesta;
        if (r.fin) { terminar(); return; }
        S.i = r.siguiente; pintar(); hablar(r.decir);
      }
      function terminar() {
        if (S.banco) { quitarBanco(); if (bn) bn.remove(); bn = null; S.banco = ""; root.classList.remove("sap-b"); rotulo.textContent = "Prueba guiada · grabando"; }   // el resultado, como siempre
        pg.innerHTML = ""; var f = el("div", "sap-fin"); f.appendChild(el("b", "", "Guardando el registro…")); pg.appendChild(f);
        Promise.resolve(api.terminar({ prueba_id: S.prueba.id })).then(function (r) {
          if (!S.vivo) return;
          pg.innerHTML = ""; f = el("div", "sap-fin");
          f.appendChild(el("b", "", r && r.ok ? (r.cerrada ? "Funcionó" : "Quedó anotado") : "No se guardó"));
          f.appendChild(el("p", "", r && r.ok ? (r.cerrada ? r.resumen + " Quedó en «Probadas hoy»." : r.resumen + " El registro va a Claudio: ves lo que concluya en la tarjeta.") : (r && r.error) || "Intenta otra vez."));
          var c = el("button", "", "Listo"); c.type = "button"; c.onclick = cerrar; f.appendChild(c); pg.appendChild(f);
          if (r && r.ok && r.decir) hablarSolo(r.decir);
        }, function () { if (S.vivo) { pg.innerHTML = ""; var g = el("div", "sap-fin"); g.appendChild(el("b", "", "No se guardó")); var c2 = el("button", "", "Cerrar"); c2.type = "button"; c2.onclick = cerrar; g.appendChild(c2); pg.appendChild(g); } });
      }
      /* La página (prueba visual o banco de prueba) va en un iframe con sandbox SIN allow-same-origin: corre sus scripts pero
         no ve la sesión de la app. La voz local en la página (Juan, 3-dic-2026: «que también se escuche»): la página aislada no
         ve la app; le pide a esta pantalla que diga una frase con postMessage y esta la dice con la voz local (en la app, el
         puente; fuera, el navegador), con la voz que pida la línea (alma · claudio · maricarmen). Solo se aceptan mensajes de
         ESE iframe y solo «hola», «decir» (hasta 400 letras), «callar» y «elegir» (una opción del guion). → { quitar(), parar(), elegir() } */
      function montarPagina(caja, id, espera) {
        var f = null, viva = true, msg = el("div", "msg", espera || "Abriendo la prueba visual…"); caja.appendChild(msg);
        var resp = function (o) { try { f.contentWindow.postMessage(Object.assign({ tipo: "alma-voz" }, o), "*"); } catch (e) {} };
        function oir(ev) {
          if (!f || ev.source !== f.contentWindow) return;
          var m = ev.data; if (!m || m.tipo !== "alma-voz") return;
          if (m.que === "hola") resp({ que: "hola", ok: true, voces: VOCES });
          else if (m.que === "callar") voz.callar();
          else if (m.que === "elegir") {   // Juan tocó una opción DENTRO del banco: es la misma elección (#1220)
            var gr = (S.ops || []).filter(function (x) { return x.grupo === String(m.grupo || ""); })[0];
            if (gr && gr.opciones.some(function (o) { return o.k === String(m.opcion || ""); })) elegir(gr.grupo, String(m.opcion), true);
          }
          else if (m.que === "decir") {
            /* La página habla: la guía calla y deja de escuchar (que no se oiga a sí misma como respuesta) */
            S.turno++; if (S.oyendo || root.classList.contains("habla")) { S.oyendo = false; voz.callar(); } root.classList.remove("habla");
            var idf = String(m.id || "").slice(0, 40); voz.decir(String(m.texto || "").slice(0, 400), m.voz).then(function () { resp({ que: "listo", id: idf }); });
          }
        }
        w.addEventListener("message", oir);
        Promise.resolve(api.visual(id)).then(function (r) {
          if (!viva) return;
          if (!r || !r.ok || !r.html) { msg.textContent = (r && r.error) || "No pude abrir la prueba visual."; return; }
          f = d.createElement("iframe"); f.setAttribute("sandbox", "allow-scripts allow-forms"); f.setAttribute("title", r.nombre || "Prueba visual"); f.srcdoc = r.html;
          f.addEventListener("load", function () {   // el banco abre en la opción ya elegida (#1220)
            Object.keys((S.anot && S.anot.eleccion) || {}).forEach(function (g) { resp({ que: "elegir", grupo: g, opcion: S.anot.eleccion[g].k }); });
          });
          msg.remove(); caja.appendChild(f);
        }, function () { if (viva) msg.textContent = "No pude abrir la prueba visual. Intenta otra vez."; });
        return {
          parar: function () { if (f) resp({ que: "parar" }); },   // la prueba sigue: la conversación de ejemplo que sonaba se para
          elegir: function (grupo, k) { if (f) resp({ que: "elegir", grupo: grupo, opcion: k }); },   // el banco muestra la opción elegida (#1220)
          quitar: function () { viva = false; w.removeEventListener("message", oir); voz.callar(); if (f) f.remove(); f = null; }
        };
      }
      /* Sin banco: «Ver y probar en pantalla» abre la prueba visual del paso a pantalla completa y se vuelve a la prueba. */
      function verVisual(id) {
        var v = el("div", "sap-vis"); v.setAttribute("role", "dialog"); v.setAttribute("aria-label", "Prueba visual");
        var hd = el("div", "sap-vis-hd"); hd.appendChild(el("small", "", "Prueba visual")); var vo = el("button", "", "Volver a la prueba"); vo.type = "button"; hd.appendChild(vo); v.appendChild(hd);
        var caja = el("div", ""); caja.style.cssText = "flex:1;display:flex;flex-direction:column;min-height:0"; v.appendChild(caja);
        root.appendChild(v); void v.offsetWidth; v.classList.add("on");
        var pv = montarPagina(caja, id);
        vo.onclick = function () { pv.quitar(); v.classList.remove("on"); setTimeout(function () { v.remove(); }, 320); };
      }
      function hablarSolo(t) { root.classList.add("habla"); voz.decir(t).then(function () { root.classList.remove("habla"); }); }
    });
  }
  w.SAPrueba = { abrir: abrir, ver: function (p, api) { return abrir(p, api, true); }, voz: voz };
})(window, document);
