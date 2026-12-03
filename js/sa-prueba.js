/* Spacio AM · La prueba guiada (Juan, 26-nov-2026, #1063; prototipo A).
   «Probar» en la pestaña Pruebas de Pendientes (js/sa-nav.js) abre esta pantalla: el paso en grande, «lo que debería
   pasar», la roca de Alma (SANav.roca, la misma piedra) diciendo el paso, «Se anota: pasos de la app, la voz, lo que
   digas, tiempos» y los botones grandes Funcionó · No · Algo raro. Se responde con un toque o en voz alta.
   La voz es la LOCAL de Alma: en la app de iPhone, por el puente (accion «prueba»: decir · escuchar · callar →
   AlmaPruebaGuiada.evento({ tipo: hola | dicho | oido | error })); fuera de la app, la voz del navegador. Nada de
   ElevenLabs. Lo que dice cada paso sale del Hub (apps-script/pruebaguiada.js): aquí no se arma texto para la voz.
   Un paso con «visual» trae el botón «Ver y probar en pantalla»: la página interactiva del cambio (prueba visual, 3-dic-2026,
   apps-script/pruebavisual.js) a pantalla completa, en un iframe aislado, y se vuelve a la prueba.
   SAPrueba.abrir(p, { empezar(id), paso(b), terminar(b), visual(id)? }) → Promise que se cumple al cerrar. */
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
    ".sap-vis iframe{flex:1;width:100%;border:0;background:#fff}.sap-vis .msg{margin:auto;color:#EDEAE6;font:500 14px Montserrat,system-ui,sans-serif;padding:24px;text-align:center}"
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
  var voz = {
    decir: function (t) {
      t = String(t || "").trim(); if (!t) return Promise.resolve();
      return saludar().then(function (hay) {
        if (hay) return new Promise(function (ok) { var id = "d" + (++seq); esperas[id] = function () { ok(); }; mandar({ que: "decir", texto: t, id: id });
          setTimeout(function () { if (esperas[id]) { delete esperas[id]; ok(); } }, 8000 + t.length * 120); });
        if (!w.speechSynthesis || !w.SpeechSynthesisUtterance) return;
        return new Promise(function (ok) {
          try { w.speechSynthesis.cancel(); var u = new w.SpeechSynthesisUtterance(t); u.lang = "es-MX"; u.rate = 0.95; u.onend = u.onerror = function () { ok(); }; w.speechSynthesis.speak(u); }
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

  function abrir(p, api) {
    if (!d.getElementById("sap-css")) { var cs = el("style"); cs.id = "sap-css"; cs.textContent = CSS; d.head.appendChild(cs); }
    return new Promise(function (cerrarOk) {
      var S = { prueba: null, i: 0, resp: [], ocupado: false, vivo: true, turno: 0 };
      var root = el("div", "sap"); root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Prueba guiada: " + p.titulo);
      root.innerHTML = '<div class="sap-hd"><small><i></i>Prueba guiada · grabando</small><button type="button" class="sap-x" aria-label="Salir de la prueba">' + svg('<path d="M6 6l12 12M18 6L6 18"/>', 18) + '</button></div><div class="sap-pg"></div>';
      d.body.appendChild(root); void root.offsetWidth; root.classList.add("on");
      var pg = root.querySelector(".sap-pg");
      var cerrar = function () {
        if (!S.vivo) return; S.vivo = false; voz.callar();
        root.classList.remove("on"); setTimeout(function () { root.remove(); }, 420); cerrarOk();
      };
      root.querySelector(".sap-x").onclick = function () {
        if (S.prueba && S.resp.filter(Boolean).length < S.prueba.pasos.length) { voz.callar(); Promise.resolve(api.terminar({ prueba_id: S.prueba.id, salir: true })).then(cerrar, cerrar); }
        else cerrar();
      };
      pg.appendChild(el("div", "sap-tit", p.titulo)); var sub = el("div", "sap-sub", "Preparando la prueba…"); pg.appendChild(sub);
      Promise.resolve(api.empezar(p.proyecto_id || String(p.id || "").replace(/^pr:/, ""))).then(function (r) {
        if (!S.vivo) return;
        if (!r || !r.ok) { sub.textContent = (r && r.error) || "No pude abrir la prueba. Intenta otra vez."; return; }
        S.prueba = r.prueba; S.i = r.prueba.paso || 0; S.resp = r.prueba.pasos.map(function (x) { return x.respuesta || ""; });
        pintar(); hablar(r.decir);
      }, function () { sub.textContent = "No pude abrir la prueba. Intenta otra vez."; });

      function pintar() {
        var P = S.prueba, n = P.pasos.length, x = P.pasos[S.i], hechos = S.resp.filter(function (r) { return r === "funciono"; }).length;
        pg.innerHTML = "";
        pg.appendChild(el("div", "sap-tit", P.nombre)); pg.appendChild(el("div", "sap-sub", [P.sub, P.necesita ? "con " + P.necesita : ""].filter(Boolean).join(" · ")));
        var br = el("div", "sap-barra"); P.pasos.forEach(function (q, k) { br.appendChild(el("i", S.resp[k] === "funciono" ? "ok" : S.resp[k] === "raro" ? "mal" : S.resp[k] === "no" ? "no" : k === S.i ? "on" : "")); }); pg.appendChild(br);
        var nn = el("div", "sap-n"); nn.appendChild(el("span", "", "Paso " + (S.i + 1) + " de " + n)); nn.appendChild(el("span", "", hechos ? hechos + (hechos === 1 ? " funcionó" : " funcionaron") : "")); pg.appendChild(nn);
        var vz = el("div", "sap-voz"), rc = el("div", "sap-roca"); vz.appendChild(rc);
        if (w.SANav && w.SANav.roca) { try { w.SANav.roca(rc, { d: 64 }); } catch (e) {} }   // la misma piedra de Alma (una roca)
        var lb = el("div", "lb"); lb.appendChild(d.createTextNode("Alma te guía")); var on = el("span", "sap-ondas"); on.innerHTML = "<i></i><i></i><i></i><i></i>"; lb.appendChild(on);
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
        var nt = el("div", "sap-nota"); nt.appendChild(el("label", "", "¿Qué pasó? Dímelo en una frase"));
        var ta = el("textarea"); ta.setAttribute("aria-label", "Qué pasó"); nt.appendChild(ta);
        var nb = el("div", "bt"), sg = el("button", "sec", "Sin nota"), gd = el("button", "", "Guardar"); sg.type = gd.type = "button"; nb.appendChild(sg); nb.appendChild(gd); nt.appendChild(nb); pg.appendChild(nt);
        S.nota = { caja: nt, ta: ta };
        sg.onclick = function () { responder(S.pide, "", true); };
        gd.onclick = function () { responder(S.pide, ta.value.trim(), !ta.value.trim()); };
        var rs = el("div", "sap-resp");
        [["si", "funciono", '<path d="M5 12.5l4.5 4.5L19 7.5"/>', "Funcionó"], ["no", "no", '<path d="M6 6l12 12M18 6L6 18"/>', "No"], ["raro", "raro", '<path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9"/>', "Algo raro"]].forEach(function (b) {
          var bt = el("button", b[0]); bt.type = "button"; bt.innerHTML = svg(b[2], 22); bt.appendChild(d.createTextNode(b[3])); bt.onclick = function () { voz.callar(); S.turno++; responder(b[1], "", false); }; rs.appendChild(bt);
        });
        pg.appendChild(rs); S.botones = rs;
        S.err = el("div", "sap-err"); pg.appendChild(S.err);
        var pie = el("div", "sap-pie"); pie.innerHTML = "También puedes decirlo en voz alta. Si algo falla, <b>el registro va a Claudio</b>."; pg.appendChild(pie);
      }
      /* Alma dice el paso y luego escucha «funcionó», «no» o «algo raro» (dos intentos; los botones siempre sirven). */
      function hablar(t, intentos) {
        var mio = ++S.turno; intentos = intentos == null ? 2 : intentos;
        root.classList.add("habla");
        voz.decir(t).then(function () {
          root.classList.remove("habla");
          if (!S.vivo || mio !== S.turno || S.ocupado) return;
          return voz.escuchar(S.pide ? 12 : 8).then(function (oido) {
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
      /* La página va en un iframe con sandbox SIN allow-same-origin: corre sus scripts pero no ve la sesión de la app. */
      function verVisual(id) {
        var v = el("div", "sap-vis"); v.setAttribute("role", "dialog"); v.setAttribute("aria-label", "Prueba visual");
        var hd = el("div", "sap-vis-hd"); hd.appendChild(el("small", "", "Prueba visual")); var vo = el("button", "", "Volver a la prueba"); vo.type = "button"; hd.appendChild(vo); v.appendChild(hd);
        var msg = el("div", "msg", "Abriendo la prueba visual…"); v.appendChild(msg);
        root.appendChild(v); void v.offsetWidth; v.classList.add("on");
        var f = null;
        /* La voz local en la prueba (Juan, 3-dic-2026: «que también se escuche»): la página aislada no ve la app; le pide a esta
           pantalla que diga una frase con postMessage y esta la dice con la voz local de Alma (en la app, el puente; fuera, el
           navegador). Solo se aceptan mensajes de ESE iframe y solo «hola», «decir» (hasta 400 letras) y «callar». */
        function oir(ev) {
          if (!f || ev.source !== f.contentWindow) return;
          var m = ev.data; if (!m || m.tipo !== "alma-voz") return;
          var resp = function (o) { try { f.contentWindow.postMessage(Object.assign({ tipo: "alma-voz" }, o), "*"); } catch (e) {} };
          if (m.que === "hola") resp({ que: "hola", ok: true });
          else if (m.que === "callar") voz.callar();
          else if (m.que === "decir") { var idf = String(m.id || "").slice(0, 40); voz.decir(String(m.texto || "").slice(0, 400)).then(function () { resp({ que: "listo", id: idf }); }); }
        }
        w.addEventListener("message", oir);
        vo.onclick = function () { w.removeEventListener("message", oir); voz.callar(); v.classList.remove("on"); setTimeout(function () { v.remove(); }, 320); };
        Promise.resolve(api.visual(id)).then(function (r) {
          if (!r || !r.ok || !r.html) { msg.textContent = (r && r.error) || "No pude abrir la prueba visual."; return; }
          f = d.createElement("iframe"); f.setAttribute("sandbox", "allow-scripts allow-forms"); f.setAttribute("title", r.nombre || "Prueba visual"); f.srcdoc = r.html;
          msg.remove(); v.appendChild(f);
        }, function () { msg.textContent = "No pude abrir la prueba visual. Intenta otra vez."; });
      }
      function hablarSolo(t) { root.classList.add("habla"); voz.decir(t).then(function () { root.classList.remove("habla"); }); }
    });
  }
  w.SAPrueba = { abrir: abrir, voz: voz };
})(window, document);
