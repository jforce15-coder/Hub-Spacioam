/* MAPA DEL DÍA · las reglas, sin pantalla (Decisión 235 (docs/decisiones/235-mapa-del-dia.md)). De lo que ya trae el Hub de Epi (trabajos, personas, propiedades,
   reservas, ausencias) salen las rutas de un día, lo que no cuadra y quién puede tomar un trabajo. Los minutos, los traslados y
   la jornada son los del motor de Epi (js/sched-engine.js): aquí no se inventa ninguno.
   En Epi casi todas las limpiezas dicen «11:00»: la hora de cada parada es un CÁLCULO (en orden, tiempo por habitación y
   traslado) y la pantalla lo dice. Prueba: .github/mapa-del-dia.js. */
(function (w) {
  "use strict";
  function low(s) { return String(s == null ? "" : s).trim().toLowerCase(); }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  function dia10(s) { return String(s || "").slice(0, 10); }
  function min(h) { var m = /^(\d{1,2}):(\d{2})/.exec(String(h || "").trim()); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; }
  function cancel(x) { return /cancel/i.test(String(x.status || x.estado || x.reservationStatus || x.statusReserva || "")); }
  /* El mismo nombre, o uno dentro del otro por palabras enteras: «Ceiba 1» nunca es «Ceiba 10». */
  function misma(a, b) { a = norm(a); b = norm(b); return !!a && !!b && (a === b || (" " + a + " ").indexOf(" " + b + " ") >= 0 || (" " + b + " ").indexOf(" " + a + " ") >= 0); }
  function nombre(v) { return v ? String(v.name || v.nombre || [v.firstName, v.lastName].filter(Boolean).join(" ") || v.email || "").replace(/\s+/g, " ").trim() : ""; }
  function clase(tipo) { tipo = String(tipo || "Limpieza"); return /limpieza|cleaning|profunda/i.test(tipo) ? "limpieza" : /manten|revisi|repara/i.test(tipo) ? "mant" : "otro"; }
  function corto(p) { return p.edificio ? p.edificio + (p.unidad ? " " + p.unidad : "") : p.full || ""; }
  function km(a, b) { var x = (a.lng - b.lng) * 107.7, y = (a.lat - b.lat) * 110.6; return Math.sqrt(x * x + y * y); }

  /* o: { cfg: { schedules, vendors, props, reservas, ausencias }, hechas, lugares: [{ n, lat, lng }], fecha, hoy, SCHED } */
  function dia(o) {
    var c = o.cfg || {}, K = o.SCHED, f = o.fecha, INI = min(K.HORA_INI), FIN = min(K.HORA_FIN);
    var deHoy = (c.schedules || []).filter(function (s) { return s && dia10(s.fecha) === f; }), vivos = deHoy.filter(function (s) { return !cancel(s); });
    var reservas = (c.reservas || []).filter(function (r) { return r && r.propiedad && !cancel(r); });
    var entran = reservas.filter(function (r) { return dia10(r.checkIn) === f; }), salen = reservas.filter(function (r) { return dia10(r.checkOut) === f; });
    var props = {}; (c.props || []).forEach(function (p) { if (p && (p.name || p.nombre)) props[norm(p.name || p.nombre)] = p; });
    var ausentes = {}; (c.ausencias || []).forEach(function (a) { if (a && a.estado !== "rechazada" && dia10(a.fecha) === f) ausentes[low(a.vendorEmail)] = 1; });
    var dow = new Date(f + "T12:00:00").getDay(), DIAS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];

    /* Las personas: las activas del equipo. Quien ya no está activo no recibe trabajo, pero su ruta se ve. */
    var personas = [], porId = {}, porCorreo = {};
    (c.vendors || []).forEach(function (v) {
      if (!v || !nombre(v)) return;
      var p = { id: String(v.id != null ? v.id : low(v.email)), n: nombre(v), correo: low(v.email), activa: v.active !== false && v.activo !== false && !!v.email, limpia: /limpieza/i.test(String(v.categoria || "Limpieza")), repara: /manten/i.test(String(v.categoria || "")),
        ausente: !!ausentes[low(v.email)], descansa: (v.descansos || []).some(function (d) { return d === dow || norm(d) === DIAS[dow]; }), max: +v.maxDia || K.MAX_DIA_TOPE, ts: [], min: 0, viaje: 0, fin: 0 };
      personas.push(p); porId[p.id] = porId[p.id] || p; if (p.correo) porCorreo[p.correo] = porCorreo[p.correo] || p;
    });
    /* En Epi manda el correo; el id queda para los trabajos viejos que no lo traen. */
    function de(s) { return low(s.vendorEmail) ? porCorreo[low(s.vendorEmail)] || null : porId[String(s.vendorId || "")] || null; }

    function trabajo(s, extra) {
      var p = K.partes(s.propiedad), ficha = props[norm(s.propiedad)] || {}, cl = clase(s.tipo);
      var hab = parseInt(s.habitaciones || ficha.cuartos || ficha.habitaciones || 1, 10) || 1, h = min(s.hora);
      var hecha = (o.hechas || []).some(function (r) { return dia10(r.fecha) === f && cl === "limpieza" && norm(r.propiedad) === norm(s.propiedad); });
      return Object.assign({ id: String(s.id || ""), prop: String(s.propiedad || ""), corto: corto(p), zona: p.zona, edificio: p.edificio, tipo: String(s.tipo || "Limpieza"), clase: cl, hab: hab,
        dur: +s.minutos > 0 ? +s.minutos : cl === "limpieza" ? K.minutosLimpieza(hab, s.tipo) : 60, orden: +s.orden || 0, fija: h != null && h !== INI ? h : null,
        entra: !!s.entradaHoy || entran.some(function (r) { return misma(r.propiedad, s.propiedad); }), sale: salen.some(function (r) { return misma(r.propiedad, s.propiedad); }),
        estado: String(s.estado || ""), correo: low(s.vendorEmail), hecha: hecha, per: null, ini: null, fin: null, viaje: 0 }, extra);
    }
    var trabajos = vivos.map(function (s) { var t = trabajo(s), v = de(s); if (v) { t.per = v; v.ts.push(t); } else if (s.vendorEmail || s.vendorId) t.sinDuena = true; return t; });
    /* Sale un huésped y no hay limpieza. La que un administrador canceló a propósito, o la propiedad en pausa, no es un olvido. */
    var visto = {};
    salen.forEach(function (r) {
      var k = norm(r.propiedad); if (visto[k]) return; visto[k] = 1;
      if (vivos.some(function (s) { return clase(s.tipo) === "limpieza" && misma(s.propiedad, r.propiedad); })) return;
      if (deHoy.some(function (s) { return cancel(s) && s.canceladaPor === "administrador" && misma(s.propiedad, r.propiedad); })) return;
      if (props[k] && K.enPausa(props[k], f, "limpieza")) return;
      trabajos.push(trabajo({ propiedad: r.propiedad, habitaciones: r.habitaciones, tipo: "Limpieza" }, { id: "falta:" + k, nueva: true, sale: true }));
    });

    personas.forEach(function (p) { ruta(p, K, INI); });
    var lug = lugares(trabajos, o.lugares || [], K);
    var res = { fecha: f, esHoy: f === o.hoy, INI: INI, FIN: FIN, trabajos: trabajos, personas: personas.filter(function (p) { return p.ts.length || p.activa; }), lugares: lug,
      sin: lug.filter(function (l) { return !l.lat; }), entran: entran.length, salen: salen.length, SCHED: K };
    res.problemas = problemas(res);
    return res;
  }

  /* Una detrás de otra desde las 11:00: el traslado y el tiempo por habitación del motor; una hora puesta a mano se respeta. */
  function ruta(p, K, INI) {
    p.ts.sort(function (a, b) { return a.orden && b.orden && a.orden !== b.orden ? a.orden - b.orden : (a.fija || INI) - (b.fija || INI) || (a.id < b.id ? -1 : 1); });
    var t = null, ant = null; p.min = p.viaje = 0;
    p.ts.forEach(function (x) {
      x.viaje = ant ? K.travelMin(ant, x) : 0;
      x.ini = Math.max(t == null ? (x.fija == null ? INI : x.fija) : t + x.viaje, x.fija == null ? 0 : x.fija);
      x.fin = t = x.ini + x.dur; p.min += x.dur; p.viaje += x.viaje; ant = x;
    });
    p.fin = t || 0;
  }

  /* Un lugar del mapa es un edificio: las unidades del mismo edificio, juntas. Sin coordenadas, el centro de su zona (aprox). */
  function lugares(ts, coords, K) {
    var ix = {}, out = [], porK = {}; coords.forEach(function (c) { if (c && c.n && +c.lat && +c.lng) ix[norm(c.n)] = { lat: +c.lat, lng: +c.lng }; });
    ts.forEach(function (t) {
      var z = K.zonaKey(t.zona), c = ix[norm(t.prop)], a = c || (K.ZONA_COORD[z] ? { lat: K.ZONA_COORD[z][0], lng: K.ZONA_COORD[z][1] } : { lat: 0, lng: 0 });
      var k = z + "|" + norm(t.edificio || t.prop), l = (porK[k] || []).filter(function (q) { return !c || q.aprox || km(q, a) < .25; })[0];
      if (!l) { l = { k: k + (porK[k] ? "|" + porK[k].length : ""), ed: t.edificio || t.prop, zona: K.zonaLabel(t.zona), z: z, lat: a.lat, lng: a.lng, aprox: !c, ts: [] }; (porK[k] = porK[k] || []).push(l); out.push(l); }
      else if (c && l.aprox) { l.lat = c.lat; l.lng = c.lng; l.aprox = false; }
      l.ts.push(t); t.lugar = l;
    });
    /* Dos edificios en el mismo centro de zona no se tapan: se abren en abanico. */
    var pila = {}; out.forEach(function (l) { if (!l.aprox || !l.lat) return; var n = pila[l.z] = (pila[l.z] || 0) + 1; if (n > 1) { var g = n * 2.4, r = .0022 * Math.sqrt(n); l.lat += Math.sin(g) * r; l.lng += Math.cos(g) * r; } });
    return out;
  }

  /* Lo que no cuadra. k (tipo), t (trabajo), p (persona), g (gravedad: 0 primero). Lo ya cerrado no cuenta. */
  function problemas(d) {
    var o = [];
    d.trabajos.forEach(function (t) {
      if (t.hecha) return;
      if (!t.per) o.push({ k: "sin", t: t, g: t.entra ? 0 : 1 });
      else if (t.per.ausente) o.push({ k: "ausente", t: t, p: t.per, g: t.entra ? 0 : 1 });
      else if (!t.per.activa) o.push({ k: "inactiva", t: t, p: t.per, g: 1 });
      else if (t.clase === "limpieza" && t.entra && t.fin > d.FIN) o.push({ k: "tarde", t: t, p: t.per, g: 2 });
    });
    d.personas.forEach(function (p) {
      var u = p.ts[p.ts.length - 1]; if (!u || u.hecha || p.ausente || !p.activa || u.clase !== "limpieza") return;
      if (p.fin > d.FIN + 45 && !o.some(function (x) { return x.k === "tarde" && x.p === p; })) o.push({ k: "larga", t: u, p: p, g: 3 });
    });
    o.forEach(function (x) { x.id = x.k + ":" + x.t.id; });
    return o.sort(function (a, b) { return a.g - b.g || (a.t.corto < b.t.corto ? -1 : 1); });
  }

  /* Quién puede tomar un trabajo: al final de su ruta (así lo pone Epi). Primero a quien le cabe, le queda cerca y va liviano. */
  function opciones(d, t) {
    return d.personas.filter(function (p) { return p.activa && p !== t.per && (t.clase === "mant" ? p.repara : p.limpia); }).map(function (p) {
      var u = p.ts[p.ts.length - 1] || null, v = u ? d.SCHED.travelMin(u, t) : 0, ini = Math.max(u ? u.fin + v : d.INI, t.fija || 0), fin = ini + t.dur;
      var no = p.ausente ? "ausente" : p.descansa ? "descansa" : p.ts.length + 1 > p.max ? "llena" : t.clase === "limpieza" && fin > d.FIN + 45 ? "nocabe" : t.clase === "limpieza" && t.entra && fin > d.FIN ? "tarde" : "";
      return { p: p, ini: ini, fin: fin, viaje: v, no: no, junto: p.ts.some(function (x) { return x.lugar === t.lugar; }),
        costo: ({ "": 0, tarde: 500, nocabe: 1000, llena: 1500, descansa: 2000, ausente: 3000 })[no] + v * 2 + p.ts.length * 20 + (fin - d.INI) / 10 };
    }).sort(function (a, b) { return a.costo - b.costo || (a.p.n < b.p.n ? -1 : 1); });
  }

  /* Qué hace Epi al pasar un trabajo (apps-script/epiajustes.js, epiPasarTrabajo_): el correo «programacionCambio» solo sale si la
     ruta ya estaba confirmada. La que falta crear (hoyAsignar) no le avisa a nadie. */
  function avisa(t, a, esHoy) {
    var de = t.per ? t.per.n : "";
    if (t.nueva) return { va: [], txt: "Epi no manda aviso por esta limpieza nueva: avísale tú a " + a + "." };
    if (t.estado === "confirmada" && de && !t.correo) return { va: [a], txt: "Epi le escribe por correo a " + a + " con su ruta nueva. A " + de + " avísale tú: este trabajo no trae su correo." };
    if (t.estado === "confirmada") return { va: [a].concat(de ? [de] : []), txt: de ? "Epi les escribe por correo: a " + a + " con su ruta nueva y a " + de + " con la suya." : "Epi le escribe por correo a " + a + " con su ruta nueva." };
    return { va: [], txt: esHoy ? "Este trabajo no está confirmado en Epi, así que no sale ningún correo: avísale tú a " + a + "." : "La ruta todavía no está confirmada: Epi le avisa a " + a + " cuando la confirme (6 p. m.)." };
  }

  /* Lo que se ve según lo elegido. sel (lugares tocados) manda sobre la zona (aro { x, y, r } en km); per filtra a una persona. */
  function pasa(t, S, en) { return (!S.per || (t.per ? t.per.id : "") === S.per) && en(t.lugar); }
  function cifras(d, S, en) {
    var ts = d.trabajos.filter(function (t) { return pasa(t, S, en); }), ps = d.problemas.filter(function (x) { return ts.indexOf(x.t) >= 0; });
    var dif = function (k) { var v = {}; ts.forEach(function (t) { if (t[k]) v[norm(t.prop)] = 1; }); return Object.keys(v).length; };
    return { ts: ts, trabajos: ts.length, de: d.trabajos.length, entran: dif("entra"), salen: dif("sale"), problemas: ps };
  }

  w.MapaDelDia = { dia: dia, opciones: opciones, avisa: avisa, cifras: cifras, misma: misma, norm: norm };
  if (typeof module !== "undefined" && module.exports) module.exports = w.MapaDelDia;
})(typeof window !== "undefined" ? window : globalThis);
