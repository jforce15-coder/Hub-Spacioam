/* ═══ EL NUEVO CHAT DE ALMA · piezas compartidas del compositor (issue #304) ══════════════════════════════════════
   Copiado de WhatsApp. El cuadro tiene dos estados:
     · inactivo (vacío): «+» · cuadro · roca · micrófono
     · activo (desde la primera letra): «+» · cuadro · roca · enviar
   La roca: 1 toque = Mejorar (o Redactar con Alma si está vacío y hay huésped) · 2 toques = hablar con Alma.
   Enter nunca envía: solo el botón. El único hint es «Mejorar», encima de la roca (js/sa-nav.js).

   Este archivo no pinta el cuadro (cada pantalla lo tiene): da las dos piezas que se repiten.
     SAComp.dictar({ caja, onTexto, onFin })  → el micrófono: graba con la onda donde va el texto; ✓ lo pasa a texto
                                                (ALMA.dictar) y onTexto(texto) lo pone en el cuadro. × cancela.
     SAComp.mas({ ancla, texto, poner, extras }) → el menú del «+»: plantillas personales (ALMA.plantillas), «Guardar
                                                este texto como plantilla» y lo que la pantalla agregue (p. ej. Foto).
     SAComp.trio({ ... })                    → los dos botones que van SIEMPRE junto a Enviar en todo chat: Nota de voz y
                                                Mejorar (Decisión 162). Su lógica vive aquí una vez: SAComp.mejorar y
                                                SAComp.nota; trio solo pinta los dos botones y los conecta.
   Necesita js/alma-client.js (window.ALMA). */
(function (w, d) {
  "use strict";
  if (w.SAComp) return;

  var CSS = [
    ".sac-rec{position:absolute;inset:0;z-index:3;display:flex;align-items:center;gap:6px;padding:0 4px;border-radius:inherit;background:#FFFFFF;font-family:Montserrat,system-ui,sans-serif;animation:sac-in .18s cubic-bezier(.22,.61,.36,1)}",
    "@keyframes sac-in{from{opacity:0;transform:scale(.98)}to{opacity:1;transform:none}}",
    ".sac-rec button{flex-shrink:0;width:40px;height:40px;border-radius:50%;border:none;display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .1s,background .18s}",
    ".sac-rec button:active{transform:scale(.92)}",
    ".sac-rec .x{background:transparent;color:#6F6867}.sac-rec .x:hover{background:#F5F3F0}",
    ".sac-rec .ok{background:#3E3F3F;color:#FAFAFA}",
    ".sac-rec .ok[disabled]{opacity:.45}",
    ".sac-rec .pt{flex-shrink:0;width:8px;height:8px;border-radius:50%;background:#E9826A;animation:sac-lat 1.1s ease-in-out infinite}",
    "@keyframes sac-lat{0%,100%{opacity:1}50%{opacity:.25}}",
    ".sac-rec .tm{flex-shrink:0;font-size:12px;color:#6F6867;font-variant-numeric:tabular-nums;min-width:32px}",
    ".sac-rec .onda{flex:1;min-width:0;height:28px;display:flex;align-items:center;justify-content:flex-end;gap:2px;overflow:hidden}",
    ".sac-rec .onda i{flex:0 0 3px;height:4px;border-radius:2px;background:#3E3F3F;opacity:.75;transition:height .09s linear}",
    ".sac-rec .pts{flex:none;display:block;width:34px;height:34px}",
    ".sac-rec .msg{flex:1;min-width:0;font-size:13px;color:#6F6867;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".sac-mas-velo{position:fixed;inset:0;z-index:2147483000}",
    ".sac-mas{position:fixed;z-index:2147483001;width:min(320px,calc(100vw - 24px));max-height:min(60vh,440px);overflow:auto;padding:6px;background:#FFFFFF;border:1px solid rgba(62,63,63,.08);border-radius:16px;box-shadow:0 12px 40px rgba(62,63,63,.12),0 1px 2px rgba(62,63,63,.06);font-family:Montserrat,system-ui,sans-serif;animation:sac-in .18s cubic-bezier(.22,.61,.36,1)}",
    ".sac-mas h4{margin:8px 10px 4px;font-size:10px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#6F6867}",
    ".sac-mas .it{width:100%;display:flex;align-items:center;gap:10px;min-height:44px;padding:0 10px;border:none;border-radius:10px;background:transparent;color:#3E3F3F;font:500 13px/1.3 Montserrat,system-ui,sans-serif;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".sac-mas .it:hover{background:#F5F3F0}",
    ".sac-mas .pl{display:flex;align-items:center;gap:2px}",
    ".sac-mas .pl .it{flex:1;min-width:0}",
    ".sac-mas .pl .it span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".sac-mas .pl .it small{display:block;font-size:11.5px;font-weight:400;color:#6F6867;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".sac-mas .bo{flex-shrink:0;width:36px;height:36px;border:none;border-radius:50%;background:transparent;color:#938B8A;cursor:pointer;display:grid;place-items:center}",
    ".sac-mas .bo:hover{background:#F5F3F0;color:#B54D36}",
    ".sac-mas .nota{margin:6px 10px 8px;font-size:12px;line-height:1.45;color:#6F6867}",
    ".sac-mas hr{border:none;height:1px;background:#EEEAE5;margin:4px 6px}",
    /* El trío junto a Enviar (Decisión 162): Nota de voz · Mejorar, siempre a la vista. Mejorar con el cuadro vacío se apaga
       (tenue y sin tocar), no se va, igual que Enviar (Decisión 145). La zona de toque llega a 44 px con ::after. */
    ".sac-trio{display:inline-flex;align-items:flex-end;flex:none;gap:0}",
    ".sac-trio button{position:relative;flex:none;width:38px;height:42px;border:0;padding:0;border-radius:50%;display:grid;place-items:center;background:none;color:#4A4746;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:opacity .18s,transform .1s}",
    ".sac-trio button::after{content:'';position:absolute;inset:-1px -3px}",
    ".sac-trio button:active{transform:scale(.9)}.sac-trio button:focus-visible{outline:2px solid #E9826A;outline-offset:1px}",
    ".sac-trio button[aria-disabled='true']{opacity:.35;pointer-events:none}",
    ".sac-trio button[aria-busy='true']{animation:sac-lat 1.1s ease-in-out infinite;pointer-events:none}"
  ].join("");
  function estilos() { if (d.getElementById("sac-css")) return; var s = d.createElement("style"); s.id = "sac-css"; s.textContent = CSS; d.head.appendChild(s); }

  var SVG = {
    x: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    ok: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    guardar: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
    plantilla: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 6h14M5 12h14M5 18h9"/></svg>',
    borrar: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  SVG.mic = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  SVG.mejorar = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4.5l1.6 4.4 4.4 1.6-4.4 1.6L10 16.5l-1.6-4.4-4.4-1.6 4.4-1.6z"/><path d="M17.5 3v4M15.5 5h4M18 15.5v3M16.5 17h3"/></svg>';
  SVG.mas = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';

  /* ── El micrófono ───────────────────────────────────────────────────────────────────────────────────────────── */
  var actual = null;   // una grabación a la vez
  function dictar(o) {
    estilos();
    o = o || {};
    var caja = o.caja; if (!caja) return;
    /* El mismo Botón Record otra vez mientras graba (muestra el cuadrado de detener): para y pasa a texto; nunca tira lo dicho. */
    if (actual && o.boton && actual.boton === o.boton) { actual.parar(); return actual; }
    if (actual) { actual.cancelar(); }
    /* o.guardar(audio, mime) → promesa { ok, texto }: en vez de solo pasarlo a texto, quien llama guarda la grabación (la
       respuesta con voz de la ventanita de los mensajes, js/sa-destino.js). El mismo grabador para todo. Decisión 093 (docs/decisiones/093-para-despues-y-responder-desde-la-ventanita.md) */
    var api = typeof o.guardar === "function" || (w.ALMA && w.ALMA.dictar && (!w.ALMA.hasApi || w.ALMA.hasApi()));
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !w.MediaRecorder || !api) { aviso(caja, "Aquí no puedo grabar; escríbelo."); return; }
    if (getComputedStyle(caja).position === "static") caja.style.position = "relative";
    var ui = d.createElement("div"); ui.className = "sac-rec"; ui.setAttribute("role", "group"); ui.setAttribute("aria-label", o.grupo || "Dictado");
    var bx = d.createElement("button"); bx.type = "button"; bx.className = "x"; bx.innerHTML = SVG.x; bx.setAttribute("aria-label", "Cancelar");
    var pt = d.createElement("span"); pt.className = "pt";
    var tm = d.createElement("span"); tm.className = "tm"; tm.textContent = "0:00";
    var onda = d.createElement("span"); onda.className = "onda"; onda.setAttribute("aria-hidden", "true");
    var bok = d.createElement("button"); bok.type = "button"; bok.className = "ok"; bok.innerHTML = SVG.ok; bok.setAttribute("aria-label", o.listo || "Listo: pasar a texto");
    ui.appendChild(bx); ui.appendChild(pt); ui.appendChild(tm); ui.appendChild(onda); ui.appendChild(bok);
    caja.appendChild(ui);
    var N = Math.max(12, Math.floor((caja.clientWidth - 150) / 5)), barras = [];
    for (var i = 0; i < N; i++) { var b = d.createElement("i"); onda.appendChild(b); barras.push(b); }

    var flujo = null, rec = null, partes = [], t0 = 0, reloj = 0, raf = 0, ctx = null, an = null, cancelado = false, fin = false;
    /* o.boton: el Botón Record que lo abrió (js/sa-record.js), Decisión 159 (docs/decisiones/159-boton-record-unico.md): mientras graba prende su LED rojo, pasa al
       cuadrado y se mueve con la voz (la gelatina de la roca); al terminar vuelve a quieto. */
    var REC = w.SARecord && o.boton ? w.SARecord : null, vivo = REC ? REC.vivo(o.boton) : null;
    function limpiar() {
      fin = true; clearInterval(reloj); cancelAnimationFrame(raf);
      if (REC) { REC.estado(o.boton, "quieto"); vivo.quieto(); }
      try { if (flujo) flujo.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      var c0 = ctx; ctx = null; try { if (c0 && c0.state !== "closed") c0.close().catch(function () {}); } catch (e) {}
      if (actual === yo) actual = null;
    }
    function cerrar() { limpiar(); if (ui.parentNode) ui.parentNode.removeChild(ui); try { o.onFin && o.onFin(); } catch (e) {} }
    function mostrar(txt, quedarse) {
      pt.remove(); tm.remove(); onda.remove(); bok.disabled = true;
      var m = ui.querySelector(".msg") || d.createElement("span"); m.className = "msg"; m.textContent = txt; ui.insertBefore(m, bok);
      var M = w.SAMov, v = ui.querySelector(".pts"); if (v) v.remove();
      if (quedarse && M && M.puntos) { v = d.createElement("span"); v.className = "pts"; if (M.puntos(v, "escucha")) ui.insertBefore(v, m); }   // oye tu Nota de voz y la pasa a texto. Decisión 270 (docs/decisiones/270-efectos-sutiles.md)
      if (!quedarse) setTimeout(cerrar, 2600);
    }
    var yo = { boton: o.boton || null, parar: function () { if (rec && rec.state !== "inactive") { bok.disabled = true; rec.stop(); } }, cancelar: function () { cancelado = true; try { if (rec && rec.state !== "inactive") rec.stop(); } catch (e) {} cerrar(); } };
    actual = yo;
    bx.onclick = function () { yo.cancelar(); };
    bok.onclick = function () { if (rec && rec.state !== "inactive") { bok.disabled = true; rec.stop(); } };

    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (f) {
      if (fin) { f.getTracks().forEach(function (t) { t.stop(); }); return; }
      flujo = f;
      var tipo = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].filter(function (t) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t); })[0];
      /* si el grabador no arranca, el micrófono no se queda tomado (antes el error dejaba la pista abierta) */
      try { rec = new MediaRecorder(f, tipo ? { mimeType: tipo } : undefined); } catch (e) { limpiar(); mostrar("Aquí no puedo grabar; escríbelo."); return; }
      rec.ondataavailable = function (e) { if (e.data && e.data.size) partes.push(e.data); };
      rec.onstop = function () {
        var mime = rec.mimeType || tipo || "audio/mp4";
        limpiar();
        if (cancelado) return;
        if (!partes.length || Date.now() - t0 < 600) { mostrar("No se grabó nada."); try { o.onFin && o.onFin(); } catch (e) {} return; }
        mostrar("Pasando a texto…", true);
        var fr = new FileReader();
        fr.onload = function () {
          var b64 = String(fr.result).split(",")[1];
          Promise.resolve(typeof o.guardar === "function" ? o.guardar(b64, mime) : w.ALMA.dictar({ audio: b64, mime: mime })).then(function (r) {
            if (r && r.ok && (r.texto || typeof o.guardar === "function")) { cerrar(); try { o.onTexto && o.onTexto(r.texto || "", r); } catch (e) {} }
            else mostrar((r && r.error) || "No te entendí. ¿Otra vez?");
          }, function () { mostrar("No se pudo. ¿Otra vez?"); });
        };
        fr.readAsDataURL(new Blob(partes, { type: mime }));
      };
      rec.start(250); t0 = Date.now();
      if (REC) { REC.estado(o.boton, "graba"); o.boton.classList.add("sar-para"); }
      reloj = setInterval(function () { var s = Math.floor((Date.now() - t0) / 1000); tm.textContent = Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); if (s >= 300) bok.click(); }, 250);
      /* La onda: el volumen del micrófono, corriendo de derecha a izquierda como en WhatsApp. */
      try {
        var AC = w.AudioContext || w.webkitAudioContext; ctx = new AC(); an = ctx.createAnalyser(); an.fftSize = 512;
        ctx.createMediaStreamSource(f).connect(an);
        var buf = new Uint8Array(an.fftSize), fbuf = new Float32Array(an.fftSize), ult = 0;
        (function paso(ts) {
          if (fin) return; raf = requestAnimationFrame(paso);
          if (vivo && vivo.activo) vivo.paso(ts, REC.nivel(an, fbuf));   // el botón se mueve con la voz cada cuadro (la cuenta es la de la pieza)
          if (ts - ult < 70) return; ult = ts;
          an.getByteTimeDomainData(buf); var s = 0; for (var k = 0; k < buf.length; k++) { var v = (buf[k] - 128) / 128; s += v * v; }
          var nivel = Math.min(1, Math.sqrt(s / buf.length) * 4);
          for (var j = 0; j < barras.length - 1; j++) barras[j].style.height = barras[j + 1].style.height || "4px";
          barras[barras.length - 1].style.height = Math.round(4 + nivel * 22) + "px";
        })(0);
      } catch (e) {}
    }, function () { mostrar("Sin permiso del micrófono; escríbelo."); });
    return yo;
  }
  function aviso(caja, txt) {
    if (getComputedStyle(caja).position === "static") caja.style.position = "relative";
    var ui = d.createElement("div"); ui.className = "sac-rec"; ui.innerHTML = '<span class="msg"></span>'; ui.firstChild.textContent = txt;
    caja.appendChild(ui); setTimeout(function () { if (ui.parentNode) ui.parentNode.removeChild(ui); }, 2600);
  }

  /* ── El «+» ─────────────────────────────────────────────────────────────────────────────────────────────────── */
  var cache = null;   // las plantillas de esta persona (se leen una vez por página y se refrescan al abrir)
  function mas(o) {
    estilos();
    o = o || {};
    var velo = d.createElement("div"); velo.className = "sac-mas-velo";
    var hoja = d.createElement("div"); hoja.className = "sac-mas"; hoja.setAttribute("role", "menu");
    /* El menú nace del «+» y al cerrar vuelve a él (ds/movimiento.md, regla 3). En una página sin SAMov, o si no cabe
       hacia arriba, sale encima como siempre. Cerrar suelta el toque en el acto: lo que se ve volver ya no se puede tocar. */
    var MOV = w.SAMov && w.SAMov.nace ? w.SAMov : null, nacio = null, cerrado = false, tapa = false;
    function cerrar() {
      if (cerrado) return; cerrado = true;
      if (velo.parentNode) velo.parentNode.removeChild(velo); d.removeEventListener("keydown", tecla, true);
      var quita = function () { if (hoja.parentNode) hoja.parentNode.removeChild(hoja); };
      if (nacio) nacio.fin();
      if (!MOV || !tapa) { quita(); return; }
      hoja.style.pointerEvents = "none"; hoja.setAttribute("aria-hidden", "true"); MOV.nace(hoja, o.ancla, { vuelve: true, listo: quita });
    }
    function tecla(e) { if (e.key === "Escape") { e.stopPropagation(); cerrar(); } }
    velo.onclick = cerrar; d.addEventListener("keydown", tecla, true);
    var api = w.ALMA && w.ALMA.plantillas && (!w.ALMA.hasApi || w.ALMA.hasApi());
    var nota = "";
    function item(icono, txt, fn, sub) {
      var b = d.createElement("button"); b.type = "button"; b.className = "it"; b.setAttribute("role", "menuitem");
      b.innerHTML = icono + '<div style="min-width:0;flex:1"><span></span>' + (sub != null ? "<small></small>" : "") + "</div>";
      b.querySelector("span").textContent = txt; if (sub != null) b.querySelector("small").textContent = sub;
      b.onclick = function () { if (!cerrado) fn(); }; return b;   // mientras vuelve al «+» ya no corre nada (Enter repetido)
    }
    function pintar(lista, cargando) {
      if (cerrado) return;   // las plantillas llegaron tarde: el menú ya va de vuelta a su botón
      hoja.innerHTML = "";
      (o.extras || []).forEach(function (x) { hoja.appendChild(item(x.icono || "", x.txt, function () { cerrar(); x.fn(); })); });
      if ((o.extras || []).length) hoja.appendChild(d.createElement("hr"));
      var h = d.createElement("h4"); h.textContent = "Mis plantillas"; hoja.appendChild(h);
      if (cargando) { var c = d.createElement("p"); c.className = "nota"; c.textContent = "Cargando…"; hoja.appendChild(c); }
      (lista || []).forEach(function (p) {
        var fila = d.createElement("div"); fila.className = "pl";
        fila.appendChild(item(SVG.plantilla, p.nombre, function () { cerrar(); o.poner && o.poner(p.texto); }, p.texto.replace(/\s+/g, " ")));
        var bo = d.createElement("button"); bo.type = "button"; bo.className = "bo"; bo.innerHTML = SVG.borrar; bo.setAttribute("aria-label", "Borrar la plantilla «" + p.nombre + "»");
        bo.onclick = function () { pedir({ que: "borrar", id: p.id }); };
        fila.appendChild(bo); hoja.appendChild(fila);
      });
      if (!cargando && !(lista || []).length) { var v = d.createElement("p"); v.className = "nota"; v.textContent = "Todavía no tienes plantillas. Escribe un mensaje que repites y guárdalo aquí."; hoja.appendChild(v); }
      var t = String((o.texto && o.texto()) || "").trim();
      if (t) { hoja.appendChild(d.createElement("hr")); hoja.appendChild(item(SVG.guardar, "Guardar este texto como plantilla", function () { pedir({ que: "guardar", texto: t }); })); }
      if (nota) { var n = d.createElement("p"); n.className = "nota"; n.textContent = nota; hoja.appendChild(n); }
      colocar();
    }
    function pedir(q) {
      if (!api) { nota = "Conecta el Apps Script para usar plantillas."; pintar(cache || []); return; }
      if (q.que !== "listar") pintar(cache || [], true);
      Promise.resolve(w.ALMA.plantillas(q)).then(function (r) {
        if (r && r.ok) { cache = r.plantillas || []; nota = r.nota || ""; } else nota = (r && r.error) || "No se pudo. Intenta de nuevo.";
        pintar(cache || []);
      }, function () { nota = "No se pudo. Revisa la conexión."; pintar(cache || []); });
    }
    function colocar() {
      var r = o.ancla ? o.ancla.getBoundingClientRect() : { left: 12, top: w.innerHeight - 80, bottom: w.innerHeight - 40 };
      var W = hoja.offsetWidth, H = hoja.offsetHeight;
      tapa = !!(MOV && o.ancla && r.width && r.bottom - H >= 12 && r.left + r.width <= w.innerWidth - 12);
      hoja.style.left = (tapa ? Math.max(0, Math.min(r.left, w.innerWidth - W - 12)) : Math.max(12, Math.min(r.left, w.innerWidth - W - 12))) + "px";
      var arriba = tapa ? r.bottom - H : r.top - H - 8;
      hoja.style.top = (arriba >= 12 ? arriba : Math.min(r.bottom + 8, w.innerHeight - H - 12)) + "px";
    }
    d.body.appendChild(velo); d.body.appendChild(hoja);
    if (MOV) hoja.style.animation = "none";
    pintar(cache || [], !cache);
    if (tapa) nacio = MOV.nace(hoja, o.ancla);
    pedir({ que: "listar" });
    return { cerrar: cerrar };
  }

  /* ── El trío junto a Enviar (Decisión 162 (docs/decisiones/162-trio-junto-a-enviar.md)) ───────────
     Juan eligió que en todo chat, junto a Enviar, estén SIEMPRE Mejorar y Nota de voz. Una sola lógica para todas las
     pantallas (sa-nav, la píldora C de alma-chatvoz, la Bandeja, Conversaciones y «Alma aquí»):
     SAComp.mejorar({ campo, donde, poner, marca, nope }) → mejora lo escrito con Alma (ALMA.mejorarTexto) y lo deja en el
        cuadro. NUNCA envía. Mientras: el cuadro queda de solo lectura; el texto vuelve solo si nadie lo cambió.
     SAComp.nota({ caja, campo, modo, enviar, poner }) → graba (el mismo grabador de dictar). modo «enviar» (el chat con Alma):
        lo dicho se manda solo como nota de voz. modo «cuadro» (la Bandeja: va a un huésped o al equipo): lo dicho queda
        escrito en el cuadro para revisarlo y mandarlo con Enviar; a un tercero nunca sale nada sin que lo veas.
     SAComp.trio(o) → { el, nota, mejorar, refrescar() }: los dos botones, ya conectados; refrescar() apaga Mejorar si el
        cuadro está vacío (lo llama la pantalla al escribir). */
  function mejorar(o) {
    o = o || {}; var c = o.campo; if (!c) return false;
    var t = String(c.value || "").trim(), no = function () { try { o.nope && o.nope(); } catch (e) {} };
    if (!t || c.getAttribute("data-mejorando") === "1") { no(); return false; }
    if (!(w.ALMA && w.ALMA.mejorarTexto) || (w.ALMA.hasApi && !w.ALMA.hasApi())) { if (o.caja) aviso(o.caja, "Aquí no puedo mejorarlo."); no(); return false; }
    var antes = c.value, ro = c.readOnly, marca = function (on) { if (on) c.setAttribute("data-mejorando", "1"); else c.removeAttribute("data-mejorando"); c.readOnly = on ? true : ro; try { o.marca && o.marca(on); } catch (e) {} };
    marca(true);
    var donde = {}, k; for (k in (o.donde || {})) donde[k] = o.donde[k]; donde.solo = 1;   // solo mejorar: sin voz y sin guardarlo en el hilo (apps-script/campo.js)
    Promise.resolve(w.ALMA.mejorarTexto(t, donde)).then(function (r) {
      marca(false);
      if (r && r.ok && r.texto) { if (c.value === antes) { if (o.poner) o.poner(r.texto); else c.value = r.texto; } return; }
      var e = r && r.error === "usuario" ? "Mejorar es solo para administradores." : (r && r.ok) ? "No hubo nada que mejorar." : (r && r.error) || "No se pudo mejorar. ¿Otra vez?";
      if (o.caja) aviso(o.caja, e); no();
    }, function () { marca(false); if (o.caja) aviso(o.caja, "No se pudo mejorar. Revisa la conexión."); no(); });
    return true;
  }
  function sumar(c, t, poner) {
    var v = String(c.value || "").replace(/\s+$/, ""), n = (v ? v + " " : "") + t;
    if (poner) poner(n); else c.value = n;
  }
  function nota(o) {
    o = o || {};
    var manda = o.modo === "enviar" && typeof o.enviar === "function";
    return dictar({ caja: o.caja, onFin: o.onFin, grupo: "Nota de voz", listo: manda ? "Enviar nota de voz" : "Listo: queda escrito en el cuadro", onTexto: function (t) {
      t = String(t || "").trim(); if (!t) return;
      if (manda) o.enviar(t);
      else if (o.campo) sumar(o.campo, t, o.poner);
    } });
  }
  function trio(o) {
    estilos(); o = o || {};
    var el = d.createElement("span"); el.className = "sac-trio" + (o.clase ? " " + o.clase : "");
    var bn = d.createElement("button"); bn.type = "button"; bn.className = "sac-nota"; bn.innerHTML = SVG.mic;
    bn.setAttribute("aria-label", o.modo === "enviar" ? "Nota de voz" : "Nota de voz: lo que digas queda escrito"); bn.title = "Nota de voz";
    var bm = d.createElement("button"); bm.type = "button"; bm.className = "sac-mejorar"; bm.innerHTML = SVG.mejorar;
    bm.setAttribute("aria-label", "Mejorar tu texto"); bm.title = "Mejorar";
    el.appendChild(bn); el.appendChild(bm);
    function refrescar() { var y = !!(o.campo && String(o.campo.value || "").trim()); bm.setAttribute("aria-disabled", y ? "false" : "true"); }
    /* lo que la pantalla pone en el cuadro por código (la nota escrita, lo mejorado) también enciende o apaga Mejorar */
    var poner0 = o.poner; o = Object.assign({}, o, { poner: function (t) { if (poner0) poner0(t); else if (o.campo) o.campo.value = t; refrescar(); } });
    bn.onclick = function () { nota(o); };
    bm.onclick = function () {
      mejorar({ campo: o.campo, caja: o.caja, donde: o.donde, poner: o.poner, nope: o.nope,
        marca: function (on) { bm.setAttribute("aria-busy", on ? "true" : "false"); } });
    };
    if (o.campo) { o.campo.addEventListener("input", refrescar); o.campo.addEventListener("focus", refrescar); o.campo.addEventListener("blur", refrescar); }
    refrescar();
    return { el: el, nota: bn, mejorar: bm, refrescar: refrescar };
  }

  /* Cancelar el dictado en curso (si hay): suelta el micrófono y cierra la onda. Lo usa la llamada con Alma antes de
     abrir el suyo, y la página al irse (en iPhone el micrófono quedaba tomado por una pestaña que ya no se veía). */
  function cancelar() { if (actual) { try { actual.cancelar(); } catch (e) {} } }
  w.addEventListener("pagehide", cancelar);
  w.SAComp = { dictar: dictar, mas: mas, cancelar: cancelar, mejorar: mejorar, nota: nota, trio: trio, SVG: SVG, guarda: true };   // guarda: dictar acepta o.guardar (Decisión 093)
})(window, document);
