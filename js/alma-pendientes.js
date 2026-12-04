/* ── Pendientes por temas (Todo por temas v2, Hub #1220 T4; Juan eligió la mezcla el 3-dic-2026) ──────────────────────
   La hoja del botón Pendientes del inicio: arriba las cuentas Decidir · Probar · Leer · En curso (tocar una la apaga o
   la prende) y el cambio Temas · Tareas.
   · Temas: una tarjeta por esfera, con lo urgente arriba, sus proyectos (lo que necesito de cada uno) y cuántas cosas hay
     por decidir, probar o leer. Al tocarla, sus proyectos con Qué hice · Situación · Necesito y cada cosa en su fila.
   · Tareas: Decidir, Probar, Leer y En curso en listas, lo urgente primero y de qué tema viene.
   Al tocar algo que necesita tu sí se abre con su contexto (js/alma-piensa.js, AlmaPiensa.decidir): la roca de quien lo
   pide, Qué pasaba · Qué te propongo · Si dices sí · Si dices no, Sí · No · Nota y «Háblalo con Claudio». Probar abre la
   prueba guiada; Leer se abre ahí mismo; En curso abre lo que está pensando.
   Lo pinta sa-nav dentro de la hoja de Pendientes (cfg.temas.pintar), con los datos que ya carga. */
(function (w, d) {
  "use strict";
  var ESF = { proposito: ["Propósito", "#E9826A"], relaciones: ["Relaciones", "#D99AA0"], finanzas: ["Finanzas", "#8FB38C"], health: ["Health", "#E3A47F"], comunidad: ["Comunidad", "#8FA5C8"], espiritualidad: ["Esencia", "#A9A4CC"] };
  var POR_NOMBRE = {}; Object.keys(ESF).forEach(function (k) { POR_NOMBRE[ESF[k][0].toLowerCase()] = k; });
  var TIPOS = [["decidir", "Decidir", "#D9674F", "Sí", "por decidir"], ["probar", "Probar", "#4F6F9E", "✓", "por probar"], ["leer", "Leer", "#8E8A86", "i", "para leer"], ["curso", "En curso", "#D97A22", "●", "en curso"]];
  var T = {}; TIPOS.forEach(function (t) { T[t[0]] = t; });
  var S = { vista: "temas", apag: {}, esfera: null, hechos: {}, leidos: {} };
  try { S.vista = localStorage.getItem("apd_vista") === "tareas" ? "tareas" : "temas"; } catch (e) {}

  var CSS = [
    ".apd{display:flex;flex-direction:column;gap:12px;color:#3E3F3F;font-family:Montserrat,system-ui,sans-serif}",
    ".apd-top{display:flex;justify-content:flex-end}",
    ".apd-seg{display:flex;padding:3px;border-radius:14px;background:#EDE8E2}.apd-seg button{min-height:34px;border:0;border-radius:11px;padding:0 14px;font:600 12.5px Montserrat,system-ui,sans-serif;color:#6F6867;background:none;cursor:pointer}",
    ".apd-seg button.on{background:#fff;color:#3E3F3F;box-shadow:0 2px 6px rgba(62,63,63,.12)}",
    ".apd-cn{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}",
    ".apd-cn button{min-height:62px;border:1px solid rgba(62,63,63,.08);border-radius:16px;background:#fff;display:grid;place-items:center;align-content:center;gap:2px;cursor:pointer;transition:opacity .25s}",
    ".apd-cn button b{font:400 24px/1 Valky,Georgia,serif}.apd-cn button span{font:600 10.5px Montserrat,system-ui,sans-serif;color:#6F6867}.apd-cn button.off{opacity:.4}",
    ".apd-card{position:relative;box-sizing:border-box;display:block;width:100%;text-align:left;border:0;border-radius:20px;background:#fff;padding:16px 16px 14px 20px;box-shadow:0 2px 10px rgba(62,63,63,.05);cursor:pointer;overflow:hidden;font:inherit;color:inherit}",
    ".apd-card::before{content:'';position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--c)}",
    ".apd-h{display:flex;align-items:baseline;gap:8px}.apd-h h3{flex:1;margin:0;font:400 21px/1.15 Valky,Georgia,serif;color:#3E3F3F}.apd-h .n{font:400 22px Valky,Georgia,serif}.apd-h .ch{color:#A39B93}",
    ".apd-urg{display:flex;gap:8px;align-items:center;margin:10px 0 2px;padding:8px 10px;border-radius:12px;background:#FBE9E4;font:600 12.5px Montserrat,system-ui,sans-serif;color:#9E3326}",
    ".apd-pill{flex:none;padding:3px 7px;border-radius:7px;font:700 9.5px Montserrat,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#fff;background:#C0442E}",
    ".apd-lb{margin:12px 0 4px;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#938B8A}",
    ".apd-pr{display:flex;gap:9px;align-items:flex-start;padding:5px 0}.apd-pr i{width:7px;height:7px;margin-top:6px;border-radius:50%;background:var(--c);flex:none}",
    ".apd-pr div{flex:1;min-width:0}.apd-pr b{display:block;font:600 14px Montserrat,system-ui,sans-serif}.apd-pr em{display:block;font:500 12.5px/1.4 Montserrat,system-ui,sans-serif;font-style:normal;color:#6F6867}",
    ".apd-bd{display:flex;gap:3px}.apd-bd s{min-width:18px;height:18px;border-radius:9px;display:grid;place-items:center;font:700 10px Montserrat,system-ui,sans-serif;text-decoration:none;color:#fff}",
    ".apd-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.apd-chips s{padding:5px 10px;border-radius:12px;font:600 11.5px Montserrat,system-ui,sans-serif;text-decoration:none;color:#fff}",
    ".apd-mas{font:500 12px Montserrat,system-ui,sans-serif;color:#938B8A}",
    ".apd-mig{display:flex;align-items:center;gap:8px;font:600 13px Montserrat,system-ui,sans-serif;color:#6F6867}.apd-mig button{min-height:34px;border:1px solid rgba(62,63,63,.12);border-radius:17px;padding:0 12px;background:#fff;font:600 13px Montserrat,system-ui,sans-serif;color:#3E3F3F;cursor:pointer}",
    ".apd-ctx{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 14px;margin:12px 0 4px}.apd-ctx b{font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#938B8A;padding-top:3px}.apd-ctx p{margin:0;font:500 13.5px/1.45 Montserrat,system-ui,sans-serif}",
    ".apd-sec{display:flex;align-items:center;gap:8px;margin:6px 2px -2px;font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#6F6867}.apd-sec .n{margin-left:auto;letter-spacing:0}",
    ".apd-row{display:flex;box-sizing:border-box;gap:12px;align-items:center;width:100%;text-align:left;border:1px solid rgba(62,63,63,.07);border-radius:16px;background:#fff;padding:12px;cursor:pointer;font:inherit;color:inherit}",
    ".apd-card .apd-row{border-color:rgba(62,63,63,.09);margin-top:8px;background:#FCFBFA}",
    ".apd-ic{flex:none;width:32px;height:32px;border-radius:10px;display:grid;place-items:center;font:700 12px Montserrat,system-ui,sans-serif;color:#fff;background:var(--c)}",
    ".apd-row div{flex:1;min-width:0}.apd-row b{display:block;font:600 14px/1.35 Montserrat,system-ui,sans-serif}.apd-row em{display:block;margin-top:2px;font:500 11.5px Montserrat,system-ui,sans-serif;font-style:normal;color:#938B8A}",
    ".apd-row .tx{display:block;margin-top:6px;font:500 13px/1.45 Montserrat,system-ui,sans-serif;color:#55524F}",
    ".apd-row.leido{opacity:.55}",
    ".apd-u{flex:none;padding:3px 7px;border-radius:7px;font:700 9.5px Montserrat,system-ui,sans-serif;letter-spacing:.06em;color:#C0442E;background:#FBE9E4}",
    ".apd-v{padding:40px 0;text-align:center;font:500 14px Montserrat,system-ui,sans-serif;color:#938B8A}"
  ].join("\n");
  function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function hace(ts) { if (!ts) return ""; var m = Math.max(0, Math.round((Date.now() - ts) / 60000)); return m < 1 ? "ahora" : m < 60 ? "hace " + m + " min" : m < 1440 ? "hace " + Math.round(m / 60) + " h" : "ayer"; }
  function esf(x) { var k = x.area || x.esfera || ""; k = ESF[k] ? k : POR_NOMBRE[String(k).toLowerCase()] || "proposito"; return k; }

  /* todo junto en una sola forma: { tipo, id, titulo, texto, k (esfera), proyecto, ts, urgente, raw } */
  function juntar(o) {
    var D = o.pend || {}, L = [];
    (D.atencion || []).forEach(function (x) { L.push({ tipo: "decidir", id: x.id, titulo: x.titulo, texto: x.resumen, k: esf(x), proyecto: x.proyecto || "", ts: x.ts, urgente: !!x.urgente || x.importancia >= 3, raw: x }); });
    ((D.pruebas && D.pruebas.lista) || []).forEach(function (x) { L.push({ tipo: "probar", id: x.id, titulo: x.titulo, texto: x.resumen, k: esf(x), proyecto: x.proyecto || "", ts: x.ts, raw: x }); });
    (o.noti || []).forEach(function (x) { L.push({ tipo: "leer", id: x.id, titulo: x.titulo, texto: x.texto, k: esf(x), proyecto: x.proyecto || "", ts: x.ts, raw: x }); });
    (o.cola || []).forEach(function (x) { L.push({ tipo: "curso", id: x.id, titulo: x.nombre, texto: (x.quien === "alma" ? "Alma" : "Claudio") + " · " + (x.paso || "en curso"), k: esf(x), proyecto: x.proyecto || "", ts: x.desde, raw: x }); });
    var orden = { decidir: 0, probar: 1, leer: 2, curso: 3 };
    return L.filter(function (x) { return !S.hechos[x.id]; }).sort(function (a, b) { return (orden[a.tipo] - orden[b.tipo]) || ((b.urgente ? 1 : 0) - (a.urgente ? 1 : 0)) || ((b.ts || 0) - (a.ts || 0)); });
  }
  function cuenta(L) { var c = {}; TIPOS.forEach(function (t) { c[t[0]] = 0; }); L.forEach(function (x) { c[x.tipo]++; }); return c; }
  function chips(L, cont) { var c = cuenta(L), ch = el("div", "apd-chips"); TIPOS.forEach(function (t) { if (!c[t[0]]) return; var s = el("s", "", c[t[0]] + " " + t[4]); s.style.background = t[2]; ch.appendChild(s); }); if (ch.children.length) cont.appendChild(ch); }

  function fila(x, o) {
    var t = T[x.tipo], b = el("button", "apd-row" + (S.leidos[x.id] ? " leido" : "")); b.type = "button";
    var ic = el("span", "apd-ic", t[3]); ic.style.setProperty("--c", t[2]); b.appendChild(ic);
    var dv = el("div"); dv.appendChild(el("b", "", x.titulo || "")); dv.appendChild(el("em", "", ESF[x.k][0] + (x.proyecto ? " › " + x.proyecto : "") + " · " + t[1] + (x.ts ? " · " + hace(x.ts) : "")));
    if (x.tipo === "leer" && S.abierto === x.id && x.texto) dv.appendChild(el("span", "tx", x.texto));
    b.appendChild(dv); if (x.urgente) b.appendChild(el("span", "apd-u", "URGENTE"));
    b.onclick = function () { actuar(x, o); };
    return b;
  }
  function actuar(x, o) {
    if (x.tipo === "decidir" && w.AlmaPiensa && AlmaPiensa.decidir) {
      var r = x.raw;
      AlmaPiensa.decidir({ id: x.id, quien: r.quien || (r.fuente === "alma" ? "alma" : "claudio"), titulo: x.titulo, esfera: ESF[x.k][0], proyecto: x.proyecto, ts: x.ts, resumen: x.texto, contexto: r.contexto || null }, {
        responder: function (it, que, nota) { return o.responder ? o.responder(it.id, que === "si" ? "Sí" : que === "no" ? "No" : nota) : { ok: true }; },
        dictar: o.dictar, escuchar: o.escuchar, preguntar: o.preguntar,
        listo: function (it, que) { if (que !== "nota") { S.hechos[it.id] = 1; } if (o.repintar) o.repintar(); }
      });
      return;
    }
    if (x.tipo === "probar" && o.probar) return o.probar(x.raw);
    if (x.tipo === "curso" && o.abrirCola) return o.abrirCola(x.id);
    if (x.tipo === "leer") { S.abierto = S.abierto === x.id ? null : x.id; S.leidos[x.id] = 1; if (o.repintar) o.repintar(); }
  }

  function temas(l, L, o) {
    if (S.esfera) return detalle(l, L.filter(function (x) { return x.k === S.esfera; }), o);
    Object.keys(ESF).forEach(function (k) {
      var E = L.filter(function (x) { return x.k === k; }); if (!E.length) return;
      var c = el("button", "apd-card"); c.type = "button"; c.style.setProperty("--c", ESF[k][1]);
      var h = el("div", "apd-h"); h.appendChild(el("h3", "", ESF[k][0])); h.appendChild(el("span", "n", String(E.length))); h.appendChild(el("span", "ch", "›")); c.appendChild(h);
      var u = E.filter(function (x) { return x.urgente; })[0];
      if (u) { var ur = el("div", "apd-urg"); ur.appendChild(el("span", "apd-pill", "Urgente")); ur.appendChild(el("span", "", u.titulo)); c.appendChild(ur); }
      var P = proyectos(E); c.appendChild(el("div", "apd-lb", P.length === 1 ? "El proyecto" : "Los " + P.length + " proyectos"));
      P.slice(0, 3).forEach(function (p) {
        var r = el("div", "apd-pr"); r.style.setProperty("--c", ESF[k][1]); r.appendChild(el("i"));
        var dv = el("div"); dv.appendChild(el("b", "", p.nombre)); var nec = p.items.filter(function (x) { return x.tipo === "decidir"; })[0] || p.items[0]; dv.appendChild(el("em", "", nec.titulo)); r.appendChild(dv);
        var bd = el("span", "apd-bd"), cc = cuenta(p.items); TIPOS.forEach(function (t) { if (!cc[t[0]]) return; var s = el("s", "", String(cc[t[0]])); s.style.background = t[2]; bd.appendChild(s); }); r.appendChild(bd);
        c.appendChild(r);
      });
      if (P.length > 3) c.appendChild(el("div", "apd-mas", "y " + (P.length - 3) + " más…"));
      chips(E, c);
      c.onclick = function () { S.esfera = k; if (o.repintar) o.repintar(); };
      l.appendChild(c);
    });
  }
  function proyectos(E) { var m = {}, out = []; E.forEach(function (x) { var n = x.proyecto || "Sin proyecto"; if (!m[n]) { m[n] = { nombre: n, items: [] }; out.push(m[n]); } m[n].items.push(x); }); return out; }
  function detalle(l, E, o) {
    var k = S.esfera, mg = el("div", "apd-mig"), vb = el("button", "", "‹ Todo"); vb.type = "button"; vb.onclick = function () { S.esfera = null; if (o.repintar) o.repintar(); };
    mg.appendChild(vb); mg.appendChild(el("span", "", "› " + ESF[k][0])); l.appendChild(mg);
    var info = {}; ((o.pend && o.pend.proyectos) || []).forEach(function (p) { info[p.nombre] = p; });
    proyectos(E).forEach(function (p) {
      var c = el("div", "apd-card"); c.style.setProperty("--c", ESF[k][1]); c.style.cursor = "default";
      var h = el("div", "apd-h"); h.appendChild(el("h3", "", p.nombre)); h.appendChild(el("span", "n", String(p.items.length))); c.appendChild(h);
      var I = info[p.nombre]; if (I) { var g = el("div", "apd-ctx"); [["Qué hice", I.hice], ["Situación", I.situacion], ["Necesito", I.necesito]].forEach(function (z) { if (!z[1]) return; g.appendChild(el("b", "", z[0])); g.appendChild(el("p", "", z[1])); }); c.appendChild(g); }
      p.items.forEach(function (x) { c.appendChild(fila(x, o)); });
      l.appendChild(c);
    });
    if (!E.length) l.appendChild(el("div", "apd-v", "Nada en " + ESF[k][0] + "."));
  }
  function tareas(l, L, o) {
    TIPOS.forEach(function (t) {
      var E = L.filter(function (x) { return x.tipo === t[0]; }); if (!E.length) return;
      var s = el("div", "apd-sec"), ic = el("span", "apd-ic", t[3]); ic.style.cssText = "--c:" + t[2] + ";width:22px;height:22px;border-radius:7px;font-size:10px"; s.appendChild(ic); s.appendChild(el("span", "", t[1])); s.appendChild(el("span", "n", String(E.length))); l.appendChild(s);
      E.forEach(function (x) { l.appendChild(fila(x, o)); });
    });
  }

  function pintar(l, o) {
    if (!d.getElementById("apd-css")) { var st = el("style"); st.id = "apd-css"; st.textContent = CSS; d.head.appendChild(st); }
    o = o || {}; var y = l.scrollTop; l.innerHTML = "";
    var R = el("div", "apd"), Lall = juntar(o), c = cuenta(Lall), L = Lall.filter(function (x) { return !S.apag[x.tipo]; });
    var top = el("div", "apd-top"), sg = el("div", "apd-seg");
    [["temas", "Temas"], ["tareas", "Tareas"]].forEach(function (v) { var b = el("button", S.vista === v[0] ? "on" : "", v[1]); b.type = "button"; b.onclick = function () { S.vista = v[0]; S.esfera = null; try { localStorage.setItem("apd_vista", v[0]); } catch (e) {} if (o.repintar) o.repintar(); }; sg.appendChild(b); });
    top.appendChild(sg); R.appendChild(top);
    var cn = el("div", "apd-cn");
    TIPOS.forEach(function (t) { var b = el("button", S.apag[t[0]] ? "off" : ""); b.type = "button"; b.setAttribute("aria-pressed", String(!S.apag[t[0]])); var n = el("b", "", String(c[t[0]])); n.style.color = t[2]; b.appendChild(n); b.appendChild(el("span", "", t[1])); b.onclick = function () { S.apag[t[0]] = !S.apag[t[0]]; if (o.repintar) o.repintar(); }; cn.appendChild(b); });
    R.appendChild(cn);
    if (!L.length) R.appendChild(el("div", "apd-v", Lall.length ? "Prende una de las cuentas de arriba para ver lo suyo." : "Todo al día."));
    else if (S.vista === "tareas") tareas(R, L, o); else temas(R, L, o);
    l.appendChild(R); l.scrollTop = y;
  }
  w.AlmaPendientes = { pintar: pintar, estado: S };
})(window, document);
