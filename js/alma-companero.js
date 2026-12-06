/* Modo compañero automático por red (Juan, 5-dic-2026: «el botón va a aparecer como encendido una vez que tanto el
   teléfono móvil y el desktop están conectados a la misma red… también es posible activar el modo companion manual, pero
   en la configuración»). Lo puro, sin red ni pantalla: lo usa alma/inicio.html y lo prueba .github/modo-companero.js.
   La app de iPhone tiene la misma regla y la misma huella (alma-app RetransmisionReglas.swift: EstadoCompanero, RedCompanero).

   · estado({ manual, cerca, mismaRed }) → "manual" | "auto" | "apagado". El interruptor manual de Ajustes manda; si no,
     «auto» cuando las dos apps se encuentran en la red de cerca (alma-app Retransmision) o el Hub ve las dos en la misma red
     (vivoLeer → misma_red); si no, apagado (y no se ve nada).
   · La misma red: cada dispositivo lee su dirección pública en hub.spacioam.com/cdn-cgi/trace (Cloudflare, el mismo sitio)
     y manda solo su huella: SHA-256 de «alma-red|» + el prefijo (IPv4 entera; IPv6, sus primeros 4 bloques, la red de la
     casa). Nunca la dirección. El Hub compara la huella del iPhone con la del escritorio de la misma sesión. */
(function (w) {
  "use strict";
  var ESTADOS = ["apagado", "auto", "manual"];
  function estado(o) {
    o = o || {};
    if (o.manual) return "manual";
    if (o.cerca || o.mismaRed) return "auto";
    return "apagado";
  }
  /* Lo que dice el indicador del inicio (no se toca); "" = no se ve. */
  function etiqueta(e) { return e === "manual" ? "Compañero · manual" : e === "auto" ? "Compañero · misma red" : ""; }

  /* La dirección que vio Cloudflare (línea «ip=» de /cdn-cgi/trace) */
  function ipDeTrace(t) { var m = /(?:^|\n)ip=([0-9a-fA-F:.]{2,45})\s*(?:\n|$)/.exec(String(t || "")); return m ? m[1] : ""; }
  function v4(ip) {
    var p = String(ip).split(".");
    if (p.length !== 4 || !p.every(function (x) { return /^\d{1,3}$/.test(x) && +x <= 255; })) return "";
    return p.map(Number).join(".");
  }
  /* IPv4 → entera; IPv6 → los primeros 4 bloques con sus 4 cifras (la red /64 de la casa: cada aparato tiene su propia
     dirección, pero la casa comparte esos 4); IPv4 dentro de IPv6 (::ffff:a.b.c.d) → la IPv4. Cualquier otra cosa → "". */
  function prefijo(ip) {
    ip = String(ip || "").trim().toLowerCase();
    if (!ip) return "";
    if (ip.indexOf(":") < 0) return v4(ip);
    var m = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip); if (m) return v4(m[1]);
    if (!/^[0-9a-f:]+$/.test(ip) || ip.split("::").length > 2) return "";
    var lados = ip.split("::"), a = lados[0] ? lados[0].split(":") : [], b = lados.length === 2 && lados[1] ? lados[1].split(":") : [];
    var faltan = 8 - a.length - b.length;
    if (lados.length === 2 ? faltan < 1 : faltan !== 0) return "";
    var ceros = []; for (var i = 0; i < faltan; i++) ceros.push("0");
    var todo = a.concat(ceros, b);
    if (todo.length !== 8 || !todo.every(function (x) { return /^[0-9a-f]{1,4}$/.test(x); })) return "";
    return todo.slice(0, 4).map(function (x) { return ("000" + x).slice(-4); }).join(":");
  }
  /* La huella (16 cifras hex) del prefijo, con WebCrypto (en la página y en Node). Promesa de "" si no se puede. */
  function huella(ip) {
    var p = prefijo(ip), sc = (w && w.crypto && w.crypto.subtle) || (typeof crypto !== "undefined" && crypto.subtle);
    if (!p || !sc) return Promise.resolve("");
    return sc.digest("SHA-256", new TextEncoder().encode("alma-red|" + p)).then(function (d) {
      return Array.prototype.map.call(new Uint8Array(d).slice(0, 8), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    }).catch(function () { return ""; });
  }
  var R = { ESTADOS: ESTADOS, estado: estado, etiqueta: etiqueta, ipDeTrace: ipDeTrace, prefijo: prefijo, huella: huella };
  if (typeof module !== "undefined" && module.exports) module.exports = R; else w.AlmaCompaneroReglas = R;
})(typeof window !== "undefined" ? window : this);
