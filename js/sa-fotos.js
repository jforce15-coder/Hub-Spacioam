/* ═══ FOTOS DE LAS PERSONAS EN EL HUB: chicas, guardadas en el teléfono y precargadas ══════════════════════════════════
   Juan, 27-nov-2026: «estamos tardando demasiado en cargar las imágenes de los huéspedes. Eso debería ser inmediato y ya
   debería haber una precarga… tal vez con menor calidad».
   Medido antes de este cambio: la copia de la bandeja que guarda el teléfono no lleva fotos (copiaLimpia quita los campos
   «foto»), así que en cada apertura las caras esperaban al Apps Script (~3,5 s) y luego bajaban de Airbnb; la mitad llega
   en «profile_large» (639 px, ~100 KB) para un círculo de 50 px. La foto del contacto se volvía a pedir al Apps Script en
   cada apertura (vivía solo en la memoria de la pestaña).
   Lo que hace este módulo (un solo lugar para todas las caras del Hub):
     1. mini(url): la foto de perfil de Airbnb en 225 px (aki_policy=profile_x_medium); previa(url): la de 48 px, que
        llega casi de inmediato mientras se arma la buena. La misma regla está en el Apps Script (fotoMini_, bandejaesfera.js)
        y la prueba .github/fotos-rapidas.js revisa que digan lo mismo.
     2. Una miniatura de 144 px en JPEG (~5 KB) por PERSONA (no por URL: el enlace puede cambiar o vencer), guardada en el
        IndexedDB «sa_fotos» de quien tiene la sesión. Vence a los 30 días, se borra al cerrar sesión y si entra otra persona.
        Si el sitio de la foto no deja leerla (sin CORS), se guarda la URL chica y la pone la caché del navegador.
     3. Al abrir se lee todo de una vez (una lectura) y las caras salen antes de que conteste el Apps Script; lo que falta
        se baja de a 4, primero lo que está en la pantalla y luego lo siguiente (precargar), sin frenar la página.
     4. Mientras llega, la página deja las iniciales debajo (la foto va encima): nunca un hueco. Una foto rota se esconde
        (clase sa-foto) y quedan las iniciales.
     5. Las páginas de Alma sin React (bandeja, conversaciones) usan SAFotos.cara(caja, persona), precargarPersonas(lista)
        y abrirSesion(): la misma clave por persona que el Hub, así la cara que ya bajó una página sale al instante en otra.
   Nada va al repo ni a otro servidor: solo el teléfono de quien mira. */
(function (g) {
  "use strict";
  if (g.SAFotos) return;
  var LADO = 144, CALIDAD = 0.8, VENCE = 30 * 864e5, MAX = 400, A_LA_VEZ = 4;
  var DB = "sa_fotos", ALM = "mini", DUENO = "__dueno";
  var mem = {}, dueno = "", cola = [], enVuelo = 0, pedidas = {}, sinCors = {}, porSrc = {}, version = 0, avisoPend = false;
  var listo = null, soltarListo = null;
  listo = new Promise(function (ok) { soltarListo = ok; });
  setTimeout(function () { soltarListo(); }, 1500);   // sin IndexedDB (navegación privada), igual se trabaja en memoria

  /* ── 1. El tamaño ── */
  function tam(url, pol) {
    var s = String(url || ""), m = /^(https?:\/\/[^\/?#]*muscache\.com)(\/im\/pictures\/user\/[^?#]*)(\?[^#]*)?$/i.exec(s);
    if (!m) return s;
    var q = String(m[3] || "").replace(/^\?/, "").split("&").filter(function (p) { return p && !/^(aki_policy|im_w)=/i.test(p); });
    q.push("aki_policy=" + pol);
    return m[1] + m[2] + "?" + q.join("&");
  }
  function mini(url) { return tam(url, "profile_x_medium"); }
  function previa(url) { return tam(url, "profile_small"); }

  /* ── 2. El teléfono (IndexedDB) ── */
  function db() {
    return new Promise(function (ok, mal) {
      try {
        var r = indexedDB.open(DB, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore(ALM); };
        r.onsuccess = function () { ok(r.result); };
        r.onerror = r.onblocked = function () { mal(r.error || new Error("idb")); };
      } catch (e) { mal(e); }
    });
  }
  function conAlmacen(modo, fn) {
    return db().then(function (d) {
      return new Promise(function (ok) {
        try {
          var tx = d.transaction(ALM, modo), os = tx.objectStore(ALM), out = fn(os);
          tx.oncomplete = function () { try { d.close(); } catch (x) {} ok(out && out.result !== undefined ? out.result : out); };
          tx.onerror = tx.onabort = function () { try { d.close(); } catch (x) {} ok(null); };
        } catch (e) { try { d.close(); } catch (x) {} ok(null); }
      });
    }).catch(function () { return null; });
  }
  /* Al abrir con sesión: una sola lectura. Si el dueño cambió, se vacía; lo vencido y lo que sobra de MAX se borra. */
  function abrir(email) {
    email = String(email || "").toLowerCase();
    if (!email) { borrar(); return listo; }
    if (dueno === email) return listo;
    dueno = email;
    conAlmacen("readwrite", function (os) {
      var todo = {}, rq = os.openCursor();
      rq.onsuccess = function () {
        var c = rq.result; if (!c) return fin(os, todo);
        todo[String(c.key)] = c.value; c.continue();
      };
      return null;
    }).then(function () { soltarListo(); avisar(); });
    return listo;
  }
  function fin(os, todo) {
    if ((todo[DUENO] || "") !== dueno) { os.clear(); os.put(dueno, DUENO); return; }
    var ahora = Date.now(), vivos = [];
    Object.keys(todo).forEach(function (k) {
      if (k === DUENO) return;
      var v = todo[k];
      if (!v || !v.t || ahora - v.t > VENCE || !(v.d || v.u)) { os.delete(k); return; }
      vivos.push(k);
    });
    vivos.sort(function (a, b) { return todo[b].t - todo[a].t; });
    vivos.slice(MAX).forEach(function (k) { os.delete(k); });
    vivos.slice(0, MAX).forEach(function (k) { if (!mem[k]) mem[k] = todo[k]; });
  }
  function guardar(id, v) {
    mem[id] = v; avisar();
    if (dueno) conAlmacen("readwrite", function (os) { os.put(v, id); return null; });
  }
  function olvidar(id) {
    if (!id || !mem[id]) return;
    delete mem[id]; avisar();
    if (dueno) conAlmacen("readwrite", function (os) { os.delete(id); return null; });
  }
  /* Al cerrar sesión (y al abrir sin sesión): todo fuera. */
  function borrar() {
    mem = {}; cola = []; pedidas = {}; porSrc = {}; dueno = "";
    try { indexedDB.deleteDatabase(DB); } catch (e) {}
  }

  /* ── La miniatura (144 px, recorte cuadrado con la cara arriba, como object-position 50% 14%) ── */
  function cargarImg(src) {
    return new Promise(function (ok, mal) {
      var im = new Image(); im.decoding = "async";
      im.onload = function () { ok(im); }; im.onerror = function () { mal(new Error("img")); };
      im.src = src;
    });
  }
  function achicar(im) {
    var w = im.naturalWidth, h = im.naturalHeight, s = Math.min(w, h); if (!s) throw new Error("vacía");
    var L = Math.min(LADO, s), cv = document.createElement("canvas"); cv.width = L; cv.height = L;
    var cx = cv.getContext("2d"); cx.fillStyle = "#EDE8E3"; cx.fillRect(0, 0, L, L);
    cx.drawImage(im, (w - s) / 2, (h - s) * 0.14, s, s, 0, 0, L, L);
    return cv.toDataURL("image/jpeg", CALIDAD);
  }
  function miniaturaDe(src) {
    if (/^data:image\//.test(src)) return cargarImg(src).then(achicar);
    return fetch(src, { mode: "cors", credentials: "omit" }).then(function (r) {
      if (!r.ok) { var e = new Error("http " + r.status); e.http = true; throw e; }
      return r.blob();
    }).then(function (b) {
      var u = URL.createObjectURL(b);
      return cargarImg(u).then(function (im) { var d = achicar(im); URL.revokeObjectURL(u); return d; }, function (e) { URL.revokeObjectURL(u); throw e; });
    });
  }
  function hostDe(u) { var m = /^https?:\/\/([^\/?#]+)/i.exec(u); return m ? m[1].toLowerCase() : ""; }

  /* ── 3. La cola: de a 4, en el orden en que se piden (primero lo que se pinta) ── */
  function pedir(id, u) {
    var k = id + "\n" + u; if (pedidas[k]) return; pedidas[k] = 1;
    cola.push({ id: id, u: u }); listo.then(bombear);
  }
  function bombear() {
    while (enVuelo < A_LA_VEZ && cola.length) {
      var j = cola.shift(), m = mem[j.id];
      if (m && m.u === j.u) continue;   // ya estaba en el teléfono
      enVuelo++;
      hacer(j).then(function () { enVuelo--; bombear(); });
    }
  }
  function hacer(j) {
    var host = hostDe(j.u), soloUrl = function () { return cargarImg(j.u).then(function () { return ""; }); };
    var p = sinCors[host] ? soloUrl() : miniaturaDe(j.u).catch(function (e) {
      if (e && e.http) throw e;
      sinCors[host] = 1; return soloUrl();   // el sitio no deja leer la foto: queda la URL chica en la caché del navegador
    });
    return p.then(function (d) { guardar(j.id, { u: j.u, d: d, t: Date.now() }); }).catch(function () {});
  }
  function avisar() {
    version++; if (avisoPend) return; avisoPend = true;
    var ir = function () { avisoPend = false; try { g.dispatchEvent(new CustomEvent("sa-fotos", { detail: { version: version } })); } catch (e) {} refrescar(); };
    if (g.requestAnimationFrame) g.requestAnimationFrame(ir); else setTimeout(ir, 16);
  }

  /* ── Lo que usa la página ── */
  /* La foto de una persona: id estable (p. ej. «p:<conversación>») y la URL que trae la fila (o «» si la copia no la trae).
     Devuelve lo mejor que hay YA: la miniatura guardada, la URL chica si ya bajó, la previa de 48 px o «». */
  function de(id, url) {
    id = String(id || ""); if (!id) return "";
    var u = url ? mini(url) : "", m = mem[id], src;
    if (m && (!u || m.u === u)) src = m.d || m.u;
    else if (u) { pedir(id, u); src = (m && (m.d || m.u)) || previa(url); }
    else src = "";
    if (src) porSrc[src] = id;
    return src;
  }
  /* Una foto que ya llegó como data: URL (la foto del contacto): se achica y se guarda por su clave. */
  function guardarDatos(id, dataUrl) {
    id = String(id || "");
    if (!id || !/^data:image\//.test(String(dataUrl || "")) || (mem[id] && mem[id].d)) return;
    listo.then(function () { return miniaturaDe(dataUrl); }).then(function (d) { guardar(id, { u: "", d: d, t: Date.now() }); }).catch(function () {});
  }
  /* Al abrir: las que vienen en la lista (en orden), sin frenar la pantalla. */
  function precargar(items) {
    var L = (items || []).slice(0, 60), ir = function () { L.forEach(function (x) { if (x && x.id && x.url) de(x.id, x.url); }); };
    if (g.requestIdleCallback) g.requestIdleCallback(ir, { timeout: 1500 }); else setTimeout(ir, 200);
  }
  /* ── Páginas de Alma sin React (alma/bandeja.html, alma/conversaciones.html) ── */
  /* La sesión de quien mira: la del Hub (SA.session) o la firmada compartida (SASesion.perfilRapido, js/sa-sesion.js). */
  function correoSesion() {
    try {
      var s = g.SA && g.SA.session && g.SA.session();
      if (s && s.email && (!s.exp || s.exp > Date.now())) return String(s.email);
      var p = g.SASesion && g.SASesion.perfilRapido && g.SASesion.perfilRapido();
      return p && p.email ? String(p.email) : "";
    } catch (e) { return ""; }
  }
  function abrirSesion() { return abrir(correoSesion()); }
  /* Una persona de la bandeja («lista» de apps-script/bandejaunica.js): la URL de su foto y la clave con la que el Hub la
     guarda («p:<conversación de esa foto>», igual que fotoPersona en index.html: así la cara que bajó el Hub sale aquí). */
  function urlDe(p) { var f = p && (/^https?:/.test(p.foto || "") ? p.foto : /^https?:/.test(p.foto_contacto || "") ? p.foto_contacto : ""); return f || ""; }
  function idDe(p) {
    if (!p) return "";
    var c = (p.convs || []).filter(function (x) { return x && x.conv_id && x.foto && x.foto === p.foto; })[0];
    return c ? "p:" + c.conv_id : String(p.id || "");
  }
  function ponerSrc(im) {
    var id = im.getAttribute("data-fid") || "", u = im.getAttribute("data-furl") || "", ct = im.getAttribute("data-fct") || "";
    var s = (id && de(id, u)) || (ct && de(ct, "")) || "";
    if (s) { if (im.getAttribute("src") !== s) { im.style.visibility = ""; im.setAttribute("src", s); } }
    else if (!im.getAttribute("src")) im.style.visibility = "hidden";
  }
  /* La cara de una persona dentro de «caja» (que ya tiene sus iniciales): la foto va encima (img.sa-foto) y se pone al
     día sola cuando llega la miniatura; mientras, o si no carga, se ven las iniciales. Nunca un círculo vacío. */
  function cara(caja, p) {
    if (!caja || !p || !g.document) return null;
    var im = g.document.createElement("img"); im.className = "sa-foto"; im.alt = ""; im.decoding = "async"; im.draggable = false;
    im.setAttribute("data-fid", idDe(p)); im.setAttribute("data-furl", urlDe(p));
    var k = String(p.foto_contacto || ""); if (k && !/^https?:/.test(k)) im.setAttribute("data-fct", "ct:" + k);   /* la del contacto, si el Hub ya la guardó */
    ponerSrc(im); caja.insertBefore(im, caja.firstChild); return im;
  }
  function refrescar() {
    try { var L = g.document && g.document.querySelectorAll ? g.document.querySelectorAll("img.sa-foto[data-fid]") : []; for (var i = 0; i < L.length; i++) ponerSrc(L[i]); } catch (e) {}
  }
  /* Al llegar la lista: las caras de las personas, en el orden en que se pintan. */
  function precargarPersonas(ps) { precargar((ps || []).map(function (p) { return { id: idDe(p), url: urlDe(p) }; })); }

  /* ── LA FOTO BORROSA (Juan, 24-dic-2026; Decisión 195 (docs/decisiones/195-al-instante.md)): la ÚNICA función que pinta una
     foto que viene de la red. im: el <img> ya armado (sin src); src: la de verdad; borrosa: la copia diminuta que vino con el
     texto (fotoborrosa.js en el Hub) o «» si no hay. Las esquinas las pone la página (.sa-funde). Devuelve la caja que se pone en la página: la borrosa se ve al instante y
     la de verdad aparece encima con un fundido. Si ya está en el teléfono, sale directo, sin fundido. ── */
  function fundir(im, src, borrosa) {
    var c = g.document.createElement("span"), hay = /^data:image\/(jpeg|png|webp);base64,[\w+\/=]+$/.test(borrosa || "");
    c.className = "sa-funde"; c.style.cssText = "display:block;position:relative;overflow:hidden";
    if (hay) { c.style.backgroundImage = "url(" + borrosa + ")"; c.style.backgroundSize = "cover"; c.style.backgroundPosition = "center"; im.style.background = "none"; im.style.opacity = "0"; }
    c.appendChild(im); im.src = src;
    if (!hay) return c;
    var quieto = g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var sola = function () { c.style.backgroundImage = ""; };   // la de verdad ya tapa todo: la borrosa no asoma por el borde
    if (im.complete && im.naturalWidth) { im.style.opacity = ""; sola(); return c; }
    im.addEventListener("load", function () {
      if (quieto) sola(); else { im.style.transition = "opacity .28s cubic-bezier(.22,.61,.36,1)"; im.addEventListener("transitionend", sola); }
      im.style.opacity = "";
    });
    return c;
  }
  /* Una foto rota (img.sa-foto) se esconde y quedan las iniciales; si era una guardada vieja, se olvida. */
  if (g.document) {
    g.document.addEventListener("error", function (e) {
      var t = e.target; if (!t || t.tagName !== "IMG" || !t.classList || !t.classList.contains("sa-foto")) return;
      t.style.visibility = "hidden";
      var src = t.getAttribute("src") || "", id = porSrc[src], m = id && mem[id];
      if (m && (m.d === src || m.u === src)) olvidar(id);
    }, true);
    g.document.addEventListener("load", function (e) {
      var t = e.target; if (t && t.tagName === "IMG" && t.classList && t.classList.contains("sa-foto") && t.style.visibility) t.style.visibility = "";
    }, true);
  }

  g.SAFotos = { mini: mini, previa: previa, abrir: abrir, borrar: borrar, de: de, guardarDatos: guardarDatos, precargar: precargar,
    abrirSesion: abrirSesion, cara: cara, fundir: fundir, precargarPersonas: precargarPersonas,
    version: function () { return version; }, _cuantas: function () { return Object.keys(mem).length; } };
})(window);
