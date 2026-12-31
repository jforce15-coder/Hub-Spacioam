/* ═══ TU DÍA DE UN VISTAZO (Juan, 27-nov-2026: eligió «A y B evento») ═══════════════════════════════════════════════════
   En la llamada del teléfono, cuando Alma no habla de nada en concreto, el reposo (apps-script/tarjetaturno.js) trae el día
   armado en t.dia (apps-script/tudia.js) y aquí se pinta en el lugar del tablero bento:
     · A · la fecha, «Necesita tu sí», «Llegan» y «Salen» como píldoras (una sola vez), la línea del día con su riel de
       horas, «Lo siguiente» en una tarjeta grande con la foto o el degradado limpio de su emoción (nunca un GIF grande,
       Decisión 055) y las otras dos en renglones; arriba, las Sugerencias de Alma «¿Hablamos de…?». Las píldoras, el riel y «Ver todo» crecen EN SU LUGAR al tocarlos y empujan lo de abajo.
     · B · tocar un EVENTO abre su hoja desde abajo: la ruta en el mapa de Google, a qué hora salir, cuánto tarda, cómo vas,
       y «Cómo llegar», «Avísame 10 min antes» y «Abrir calendario». Sin lugar: «¿Te ayudo a llegar?» pregunta cómo vas y a
       dónde, y ofrece guardarlo para el evento que se repite (Lugares guardados, apps-script/lugares.js).
   El trayecto se calcula desde donde está el teléfono solo si ya dio permiso (o al tocar «Usar mi ubicación»).
   Nada se guarda en el teléfono: ni el día ni las direcciones (no pasa por la copia de la última vez). Todo texto entra con textContent.
   API: AlmaTuDia.es(t) · AlmaTuDia.pintar(t, { hacer, sugerencias }) → el <section class="tvb td"> · AlmaTuDia.cerrar() */
(function (w) {
  "use strict";
  var d = w.document;
  var COLOR = { ternura: "#D99AA0", foco: "#8FA5C8", urgencia: "#E9826A", energia: "#8FB38C", alegria: "#F0A77F", tranquilidad: "#B8B6C8", preocupacion: "#9C8F9E", tristeza: "#A9AFBD" };
  var NOMBRE_EMO = { ternura: "ternura", foco: "foco", urgencia: "ya casi", energia: "energía", alegria: "alegría", tranquilidad: "calma", preocupacion: "pendiente", tristeza: "calma" };
  var MODOS = [["carro", "Carro"], ["bici", "Bici"], ["caminando", "A pie"], ["bus", "Transporte"]];
  var RM = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var H = { hoja: null, velo: null, sec: null, reloj: 0, hacer: null };

  var CSS = [
    ".td{--td-r:28px;display:flex;flex-direction:column;gap:12px;padding-bottom:20px}",
    ".td>*{opacity:0;transform:translateY(12px);transition:opacity .32s ease,transform .5s var(--ease,cubic-bezier(.22,.61,.36,1));transition-delay:calc(var(--i,0)*45ms)}",
    ".tvb.on.td>*{opacity:1;transform:none}",
    ".td-h{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:0 4px;color:#fff;text-shadow:0 1px 8px rgba(40,30,25,.22)}",
    ".td-h b{font:500 clamp(30px,8.8vw,37px)/1.08 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em}",
    ".td-h span{font:500 11px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase;opacity:.92;white-space:nowrap}",
    ".td-chips{display:flex;gap:8px;flex-wrap:wrap}",
    ".td-chip{display:inline-flex;align-items:center;gap:7px;min-height:44px;border:0;border-radius:999px;padding:6px 14px 6px 7px;background:rgba(255,255,255,.88);color:#3E3F3F;font:500 12.5px Montserrat,system-ui,sans-serif;box-shadow:0 12px 30px -18px rgba(40,30,25,.5);cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".td-chip b{min-width:30px;height:30px;display:grid;place-items:center;border-radius:999px;background:#F5F3F0;font:600 15px/1 Montserrat,system-ui,sans-serif;font-variant-numeric:tabular-nums;padding:0 6px;box-sizing:border-box}",
    ".td-chip.si{background:#3E3F3F;color:#fff}.td-chip.si b{background:#F2755A;color:#fff}",
    ".td-chip[aria-expanded=true]{box-shadow:0 0 0 3px rgba(242,117,90,.45)}",
    ".td-chip:focus-visible,.td-big:focus-visible,.td-row:focus-visible,.td-dia:focus-visible,.td-btn:focus-visible,.td-mas:focus-visible{outline:2px solid #E9826A;outline-offset:2px}",
    ".td-crece{display:grid;grid-template-rows:0fr;margin-top:-12px;transition:grid-template-rows .45s cubic-bezier(.2,.8,.2,1),margin-top .45s cubic-bezier(.2,.8,.2,1)}",
    ".td-crece>div{min-height:0;overflow:hidden}",
    ".td-crece.on{grid-template-rows:1fr;margin-top:0}",
    ".td-card{background:#fff;border-radius:var(--td-r);padding:14px 16px;box-shadow:0 28px 60px -34px rgba(40,30,25,.55);margin-top:2px}",
    ".td-card .td-k{display:flex;align-items:baseline;gap:10px;margin-bottom:6px}",
    ".td-card .td-k b{font:400 33px/1 var(--letra-alma,Montserrat,sans-serif)}",
    ".td-card .td-k span{font:500 12.5px Montserrat,system-ui,sans-serif;color:#6F6867}",
    ".td-l{list-style:none;margin:0;padding:0}",
    ".td-l li{display:flex;gap:10px;align-items:center;padding:9px 0;border-top:1px solid rgba(62,63,63,.08);min-width:0}",
    ".td-l li:first-child{border-top:0}",
    ".td-l .ic{flex:none;width:28px;height:28px;border-radius:9px;display:grid;place-items:center;color:#fff;font:700 12px Montserrat,system-ui,sans-serif;background:#938B8A}",
    ".td-l .ic.urg{background:#E9826A}",
    ".td-l .tx{flex:1;min-width:0}",
    ".td-l .tx b{display:block;font:500 13.5px/1.3 Montserrat,system-ui,sans-serif;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}",
    ".td-l .tx small{font:500 11px Montserrat,system-ui,sans-serif;color:#6F6867}",
    ".td-l .hr{flex:none;font:600 12px Montserrat,system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#6F6867;min-width:44px}",
    ".td-l li.pasado{opacity:.5}",
    ".td-ir{display:block;width:100%;min-height:44px;margin-top:8px;border:0;border-radius:999px;background:#3E3F3F;color:#fff;font:600 13px Montserrat,system-ui,sans-serif;cursor:pointer}",
    ".td-dia{position:relative;background:rgba(255,255,255,.22);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.42);border-radius:var(--td-r);padding:22px 16px 10px;cursor:pointer}",
    ".td-riel{position:relative;height:40px}",
    ".td-riel .ln{position:absolute;left:0;right:0;top:19px;height:2px;background:rgba(255,255,255,.45);border-radius:2px}",
    ".td-riel .hecho{position:absolute;left:0;top:19px;height:2px;background:#fff;border-radius:2px}",
    ".td-riel .pt{position:absolute;top:11px;width:18px;height:18px;margin-left:-9px;border-radius:50%;border:2.5px solid #fff;box-sizing:border-box;box-shadow:0 2px 8px rgba(62,63,63,.18)}",
    ".td-riel .pt.pasado{opacity:.45}",
    ".td-riel .ya{position:absolute;top:4px;width:2px;height:32px;margin-left:-1px;background:#fff}",
    ".td-riel .ya::before{content:'ahora';position:absolute;top:-16px;left:50%;transform:translateX(-50%);font:700 9px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.14em;color:#fff;text-transform:uppercase}",
    ".td-hrs{display:flex;justify-content:space-between;font:500 10px Montserrat,system-ui,sans-serif;color:rgba(255,255,255,.88);letter-spacing:.06em;margin-top:2px}",
    ".td-sec{display:flex;justify-content:space-between;align-items:center;margin:2px 4px -2px;color:#fff;text-shadow:0 1px 8px rgba(40,30,25,.22)}",
    ".td-sec span{font:500 11px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.32em;text-transform:uppercase}",
    ".td-mas{min-height:44px;border:0;background:none;color:#fff;font:500 12px Montserrat,system-ui,sans-serif;cursor:pointer;padding:0 2px}",
    ".td-emo{position:relative;overflow:hidden;isolation:isolate;background:linear-gradient(180deg,#8FA5C8 0%,#B8B6C8 38%,#E3A47F 70%,#E9C3A6 100%)}",
    ".td-emo::before{content:'';position:absolute;inset:-20% -10% auto auto;width:70%;aspect-ratio:1;border-radius:50%;background:radial-gradient(closest-side,rgba(255,244,236,.55),rgba(255,244,236,0));z-index:0}",
    ".td-emo>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:1}",
    ".td-emo[data-emo=ternura]{background:linear-gradient(160deg,#F0C4C3 0%,#D99AA0 55%,#B06F7A 100%)}",
    ".td-emo[data-emo=foco]{background:linear-gradient(170deg,#5F7BA8 0%,#8FA5C8 55%,#C2D0E6 100%)}",
    ".td-emo[data-emo=urgencia]{background:radial-gradient(circle at 50% 55%,#F2755A 0,#C9705E 45%,#6F3E34 100%)}",
    ".td-emo[data-emo=energia]{background:linear-gradient(160deg,#C3D9B8 0%,#8FB38C 50%,#5F8A5E 100%)}",
    ".td-emo[data-emo=alegria]{background:radial-gradient(120% 90% at 20% 10%,#FFD9A8 0,#F6B696 40%,#E9826A 100%)}",
    ".td-emo[data-emo=preocupacion]{background:linear-gradient(165deg,#B9A493 0%,#9C8F9E 55%,#6F6A80 100%)}",
    ".td-emo[data-emo=tristeza]{background:linear-gradient(175deg,#8E9AAE 0%,#A9AFBD 50%,#C9C6C9 100%)}",
    ".td-emo.foto{background:#C9B8A8}",
    ".td-gchip{position:absolute;z-index:4;left:10px;top:10px;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#fff;background:rgba(30,26,24,.32);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);padding:4px 8px;border-radius:999px}",
    ".td-gchip{font-family:var(--letra-rotulo,Montserrat,sans-serif)}",
    ".td-big{position:relative;border-radius:var(--td-r);overflow:hidden;box-shadow:0 28px 70px -36px rgba(40,30,25,.6);cursor:pointer;color:#fff;min-height:196px;display:flex;flex-direction:column;justify-content:flex-end;-webkit-tap-highlight-color:transparent}",
    ".td-big .td-emo{position:absolute;inset:0}",
    ".td-big .sh{position:absolute;inset:0;z-index:2;background:linear-gradient(180deg,rgba(0,0,0,0) 38%,rgba(30,22,20,.5) 100%)}",
    ".td-big .cnt{position:absolute;z-index:4;right:12px;top:12px;background:#fff;color:#3E3F3F;font:700 13px Montserrat,system-ui,sans-serif;font-variant-numeric:tabular-nums;padding:7px 12px;border-radius:999px;box-shadow:0 8px 22px -10px rgba(40,30,25,.5)}",
    ".td-big .tx{position:relative;z-index:4;padding:0 56px 16px 18px}",
    ".td-big .tx small{display:block;font:600 11px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.2em;text-transform:uppercase;opacity:.95}",
    ".td-big .tx b{display:block;margin-top:6px;font:500 clamp(22px,6.5vw,26px)/1.08 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em;text-wrap:balance;overflow-wrap:anywhere}",
    ".td-big .tx span{display:block;margin-top:8px;font:500 13px Montserrat,system-ui,sans-serif;opacity:.96}",
    ".td-big .mas{position:absolute;z-index:4;right:14px;bottom:14px;width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.3);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:grid;place-items:center;font:600 17px Montserrat,system-ui,sans-serif}",
    ".td-row{display:flex;gap:12px;align-items:center;min-height:78px;background:rgba(255,255,255,.88);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border-radius:20px;padding:8px;box-shadow:0 18px 40px -26px rgba(40,30,25,.5);cursor:pointer;color:#3E3F3F;-webkit-tap-highlight-color:transparent}",
    ".td-row .v{flex:none;width:62px;height:62px;border-radius:14px}",
    ".td-row .v .td-gchip{left:5px;top:5px;font-size:8px;padding:3px 6px;letter-spacing:.1em}",
    ".td-row .t{flex:1;min-width:0}",
    ".td-row .t small{font:600 10px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase;color:#6F6867}",
    ".td-row .t b{display:block;font:500 14.5px/1.25 Montserrat,system-ui,sans-serif;margin:3px 0 2px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}",
    ".td-row .t span{font:500 13.5px Montserrat,system-ui,sans-serif;color:#6F6867}",
    ".td-row .c{flex:none;align-self:flex-start;margin-top:6px;font:700 12px Montserrat,system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#B54D36;background:#FDEFEB;padding:6px 10px;border-radius:999px;white-space:nowrap}",
    ".td-libre{background:rgba(255,255,255,.88);border-radius:20px;padding:16px 18px;font:500 15px Montserrat,system-ui,sans-serif;color:#3E3F3F}",
    ".td-libre b{display:block;font:500 23px/1.16 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em;margin-bottom:4px}",
    /* Bento real en el teléfono (Juan, 4-dic-2026): 2 columnas; lo siguiente (la tarjeta del GIF) y la celda del GIF de
       Alma (.tvb-gif, js/alma-bento.js) siempre en 1 columna, nunca la fila completa; los renglones, en la otra. */
    "@media (max-width:699px){",
    ".td{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:row dense;align-content:start;gap:12px}",
    ".td>*{grid-column:1/-1;min-width:0}",
    ".td>.td-big,.td>.tvb-gif{grid-column:span 1;grid-row:span 2}",
    ".td>.td-big{min-height:236px}",
    ".td>.td-big .tx{padding:0 12px 58px 14px}",
    ".td>.td-big .cnt{top:auto;right:auto;left:12px;bottom:14px}",
    ".td>.td-big .tx b{font-size:21px}",
    ".td>.tvb-gif{min-height:200px}",
    ".td>.td-row,.td>.td-luego{grid-column:span 1}",
    ".td>.td-row{position:relative;flex-direction:column;align-items:stretch;gap:8px;min-height:0}",
    ".td>.td-row .v{width:auto;height:56px}",
    ".td>.td-row .c{position:absolute;z-index:5;right:14px;top:14px;margin:0}",
    ".td>.td-row.solo,.td>.td-luego{grid-row:span 2}",
    ".td:has(>.tvb-gif.on)>.td-libre{grid-column:span 1}",
    "}",
    ".td-luego{display:flex;flex-direction:column;justify-content:center}",
    /* La hoja (B) */
    ".td-velo{position:fixed;inset:0;z-index:899;background:rgba(30,24,22,.28);opacity:0;transition:opacity .35s ease}",
    ".td-velo.on{opacity:1}",
    ".td-hoja{position:fixed;left:0;right:0;bottom:0;z-index:900;box-sizing:border-box;max-height:88vh;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;background:#FAFAFA;border-radius:28px 28px 0 0;box-shadow:0 -20px 60px rgba(0,0,0,.18);padding:10px max(18px,env(safe-area-inset-right)) calc(22px + env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left));transform:translateY(105%);transition:transform .5s cubic-bezier(.2,.85,.2,1);font:500 13px/1.4 Montserrat,system-ui,sans-serif;color:#3E3F3F}",
    ".td-hoja.on{transform:none}",
    ".td-asa{display:block;width:100%;height:28px;border:0;background:none;cursor:grab;margin:-4px 0 4px}",
    ".td-asa::after{content:'';display:block;width:40px;height:5px;border-radius:3px;background:#D8D4CE;margin:0 auto}",
    ".td-hoja .vis{position:relative;height:150px;border-radius:22px;color:#fff;display:flex;flex-direction:column;justify-content:flex-end}",
    ".td-hoja .vis .sh{position:absolute;inset:0;z-index:2;border-radius:22px;background:linear-gradient(180deg,rgba(0,0,0,0) 40%,rgba(30,22,20,.45) 100%)}",
    ".td-hoja .vis .tx{position:relative;z-index:4;padding:0 16px 14px}",
    ".td-hoja .vis small{display:block;font:600 11px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.2em;text-transform:uppercase}",
    ".td-hoja .vis b{display:block;margin-top:4px;font:500 24px/1.08 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em;overflow-wrap:anywhere}",
    /* El mapa de la hoja en estilo clay (Decisión 042 (docs/decisiones/042-mapas-estilo-clay.md)): solo de --mapa-*. */
    /* MAPA: GENERADO por tools/mapa-generar.js desde ds/tokens/mapa.json; no lo edites a mano. */
    ":root { --mapa-base: #2E2D2C; --mapa-fondo: #F2F1EF; --mapa-calle: #2C2B2A; --mapa-linea: #4F4F4E; --mapa-vidrio: #626365; --mapa-tu: #F8F6F3; --mapa-alma: #E07A5F; --mapa-ruta: #3D6FE0; --mapa-verde: #5CC28A; --mapa-ambar: #F2B84B; --mapa-rojo: #E3675B; --mapa-spec: 0.16; --mapa-rim: 0.12; --mapa-sombra: 0.42; --mapa-filtro-google: invert(0.86) hue-rotate(180deg) saturate(0.3); }",
    /* fin MAPA */
    ".td-mapa{position:relative;height:150px;border-radius:16px;overflow:hidden;margin-top:12px;background:var(--mapa-base)}",
    ".td-mapa iframe{position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none;z-index:1;filter:var(--mapa-filtro-google)}",
    ".td-mapa svg{position:absolute;inset:0;width:100%;height:100%}",
    ".td-kv{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}",
    ".td-kv div{background:#F5F3F0;border-radius:14px;padding:10px 12px;min-width:0}",
    ".td-kv small{display:block;font:600 10px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase;color:#6F6867}",
    ".td-kv b{display:block;font:600 15px Montserrat,system-ui,sans-serif;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}",
    ".td-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}",
    ".td-btn{flex:1 1 140px;min-height:46px;border:0;border-radius:999px;background:#3E3F3F;color:#fff;font:600 13px Montserrat,system-ui,sans-serif;padding:0 14px;cursor:pointer}",
    ".td-btn.sec{background:rgba(62,63,63,.07);color:#3E3F3F}",
    ".td-btn.ok{background:#E8F2ED;color:#3d6b52}",
    ".td-btn[disabled]{opacity:.5}",
    ".td-btn .sa-casilla{margin-right:8px}",
    ".td-nota{margin:10px 2px 0;font:500 12px Montserrat,system-ui,sans-serif;color:#6F6867}",
    ".td-nota.mal{color:#B54D36}",
    ".td-ayuda{margin-top:12px;background:#fff;border-radius:18px;padding:14px;box-shadow:0 12px 30px -22px rgba(40,30,25,.5)}",
    ".td-ayuda h3{margin:0 0 4px;font:500 19px/1.16 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em}",
    ".td-ayuda p{margin:0 0 10px;color:#6F6867}",
    ".td-modos{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}",
    ".td-modo{min-height:40px;border:1px solid rgba(62,63,63,.2);background:#fff;border-radius:999px;padding:0 14px;font:600 12.5px Montserrat,system-ui,sans-serif;color:#3E3F3F;cursor:pointer}",
    ".td-modo[aria-pressed=true]{background:#3E3F3F;color:#fff;border-color:#3E3F3F}",
    ".td-campo{display:block;margin-top:8px}",
    ".td-campo span{display:block;font:600 10px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.14em;text-transform:uppercase;color:#6F6867;margin-bottom:4px}",
    ".td-campo input{width:100%;box-sizing:border-box;min-height:44px;border:1px solid rgba(62,63,63,.18);border-radius:12px;padding:0 12px;font:500 15px Montserrat,system-ui,sans-serif;color:#3E3F3F;background:#fff}",
    ".td-check{display:flex;gap:10px;align-items:center;margin-top:10px;min-height:44px;font:500 13px Montserrat,system-ui,sans-serif}",
    ".td-check input{width:22px;height:22px;accent-color:#3E3F3F}",
    "@media (prefers-reduced-motion:reduce){.td>*{transform:none;transition:opacity .2s ease;transition-delay:0s}.td-crece,.td-hoja,.td-velo{transition:none}}"
  ].join("\n");
  function css() { if (d.getElementById("td-css")) return; var s = d.createElement("style"); s.id = "td-css"; s.textContent = CSS; d.head.appendChild(s); }

  function el(tag, cls, txt) { var x = d.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; }
  function seguro(u) { return /^https:\/\/[^\s"'<>]+$/.test(String(u || "")) ? String(u) : ""; }
  function toque() { try { if (H.hacer) H.hacer("toque"); } catch (e) {} }
  /* El Hub, con la misma sesión y destino que usa ALMA (alma-client.js). */
  function hub(accion, extra) {
    var dst = w.ALMA && ALMA.destino ? ALMA.destino() : null;
    if (!dst || !dst.url) return Promise.resolve({ ok: false, error: "Sin conexión con el Hub." });
    var ses = null; try { ses = w.SAAuth && SAAuth.session ? SAAuth.session() : null; } catch (e) {}
    return fetch(dst.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store",
      body: JSON.stringify(Object.assign({ hub: 1, action: accion, token: dst.token, session: ses }, extra || {})) })
      .then(function (r) { return r.json(); }).then(function (j) { if (w.SAAuth && SAAuth.checkResponse) SAAuth.checkResponse(j); return j || { ok: false }; })
      .catch(function () { return { ok: false, error: "Sin conexión; prueba otra vez." }; });
  }
  /* «en 40 min», «en 2 h», «ahora»: siempre con el reloj del teléfono (el día llega con la hora de inicio). */
  function falta(ev) {
    if (!ev || ev.ini_ms == null) return ev && ev.h ? ev.h : "";
    var m = Math.round((ev.ini_ms - Date.now()) / 60000);
    if (m <= 0) return ev.dur_min && m > -ev.dur_min ? "ahora" : "ya pasó";
    if (m < 60) return "en " + m + " min";
    var h = Math.round(m / 60); return h < 24 ? "en " + h + " h" : "mañana";
  }
  /* La imagen de un evento: la foto real o el degradado limpio de su emoción; nunca un GIF grande (Juan, 12-dic-2026;
     Decisión 055 (docs/decisiones/055-pantalla-editorial-llamada.md)). */
  function visual(ev, cls, chip) {
    var v = el("div", "td-emo " + (cls || "")); v.setAttribute("data-emo", ev.emocion || "tranquilidad"); v.setAttribute("aria-hidden", "true");
    var src = seguro(ev.foto);
    if (src) { var i = el("img"); i.alt = ""; i.decoding = "async"; i.referrerPolicy = "strict-origin-when-cross-origin"; i.onerror = function () { if (i.parentNode) i.parentNode.removeChild(i); }; i.src = src; v.appendChild(i); if (ev.foto) v.classList.add("foto"); }
    if (chip !== false && !ev.foto) v.appendChild(el("span", "td-gchip", NOMBRE_EMO[ev.emocion] || ""));   // la foto real va sin etiqueta
    return v;
  }
  function linea(ev) {
    return [ev.lugar ? (ev.nav === "ir" ? "Vas a " + ev.lugar : ev.lugar) : "", ev.dur_min ? ev.dur_min + " min" : "", ev.rec ? "se repite" : ""].filter(Boolean).join(" · ");
  }
  function accesible(x, etiqueta, fn) {
    x.setAttribute("role", "button"); x.tabIndex = 0; x.setAttribute("aria-label", etiqueta);
    x.addEventListener("click", function (e) { e.stopPropagation(); toque(); fn(); });
    x.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toque(); fn(); } });
  }

  /* ── A · las partes ── */
  function crece(id) { var c = el("div", "td-crece"); c.id = id; c.setAttribute("aria-hidden", "true"); var i = el("div"); c.appendChild(i); return c; }
  /* Una píldora o un bloque que crece en su lugar: solo uno abierto a la vez. */
  function abrirEnSitio(sec, boton, panel) {
    var abierto = panel.classList.contains("on");
    Array.prototype.forEach.call(sec.querySelectorAll(".td-crece.on"), function (p) { p.classList.remove("on"); p.setAttribute("aria-hidden", "true"); });
    Array.prototype.forEach.call(sec.querySelectorAll("[aria-expanded=true]"), function (b) { b.setAttribute("aria-expanded", "false"); });
    if (abierto) return;
    panel.classList.add("on"); panel.setAttribute("aria-hidden", "false"); boton.setAttribute("aria-expanded", "true");
  }
  function chip(cls, n, txt, panelId) {
    var b = el("button", "td-chip " + cls); b.type = "button"; b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", panelId);
    b.appendChild(el("b", "", String(n))); b.appendChild(el("small", "", txt)); return b;
  }
  function listaSi(si) {
    var c = el("div", "td-card"), k = el("div", "td-k"); k.appendChild(el("b", "", String(si.n))); k.appendChild(el("span", "", si.n === 1 ? "espera tu sí · lo más urgente arriba" : "esperan tu sí · lo más urgente arriba")); c.appendChild(k);
    var ul = el("ul", "td-l");
    (si.items || []).forEach(function (x, i) {
      var li = el("li"), ic = el("span", "ic" + (x.urg ? " urg" : ""), x.urg ? "!" : String(i + 1)); ic.setAttribute("aria-hidden", "true"); li.appendChild(ic);
      var tx = el("span", "tx"); tx.appendChild(el("b", "", x.t || "")); if (x.d || x.urg) tx.appendChild(el("small", "", [x.urg ? "Urgente" : "", x.d].filter(Boolean).join(" · "))); li.appendChild(tx); ul.appendChild(li);
    });
    c.appendChild(ul);
    if (si.n > (si.items || []).length) c.appendChild(el("small", "td-nota", "y " + (si.n - si.items.length) + " más en el Centro de mando"));
    var ir = el("button", "td-ir", "Abrir el Centro de mando"); ir.type = "button";
    ir.onclick = function (e) { e.stopPropagation(); toque(); abrirPendientes(); }; c.appendChild(ir);
    return c;
  }
  function abrirPendientes() {
    var b = d.querySelector('#sa-nav-root [data-a="pend"]') || d.querySelector('[data-a="pend"]') || d.getElementById("b-pend");
    if (b) b.click();
  }
  function listaHoy(l, vacio) {
    var c = el("div", "td-card"), ul = el("ul", "td-l");
    if (!l.length) c.appendChild(el("small", "td-nota", vacio));
    l.forEach(function (x) { var li = el("li"), tx = el("span", "tx"); tx.appendChild(el("b", "", x.t || "")); if (x.d) tx.appendChild(el("small", "", x.d)); li.appendChild(tx); ul.appendChild(li); });
    c.appendChild(ul); return c;
  }
  function riel(r, todos) {
    var caja = el("div", "td-dia"), rr = el("div", "td-riel"), span = Math.max(1, r.hasta - r.desde), pct = function (h) { return Math.max(0, Math.min(100, (h - r.desde) / span * 100)); };
    rr.appendChild(el("i", "ln"));
    var ya = pct(r.ahora); var hecho = el("i", "hecho"); hecho.style.width = ya + "%"; rr.appendChild(hecho);
    (r.puntos || []).forEach(function (p) { var x = el("i", "pt" + (p.pasado ? " pasado" : "")); x.style.left = pct(p.h) + "%"; x.style.background = COLOR[p.e] || COLOR.tranquilidad; rr.appendChild(x); });
    if (r.ahora >= r.desde && r.ahora <= r.hasta) { var a = el("i", "ya"); a.style.left = ya + "%"; rr.appendChild(a); }
    caja.appendChild(rr);
    var hrs = el("div", "td-hrs"), paso = span > 15 ? 3 : 3;
    for (var h = r.desde; h <= r.hasta; h += paso) hrs.appendChild(el("span", "", String(h)));
    caja.appendChild(hrs);
    caja.setAttribute("aria-expanded", "false");
    return caja;
  }
  function listaDia(dia) {
    var l = (dia.proximas || []).filter(function (e) { return !e.manana; }).map(function (e) { return { h: (e.h || "").replace(/^Mañana /, ""), t: e.t, emocion: e.emocion }; }).concat(dia.resto || []);
    var c = el("div", "td-card"), ul = el("ul", "td-l");
    if (!l.length) c.appendChild(el("small", "td-nota", "Hoy ya no tienes nada más en tu agenda."));
    l.forEach(function (x) { var li = el("li"); li.appendChild(el("span", "hr", x.h || "")); var tx = el("span", "tx"); tx.appendChild(el("b", "", x.t || "")); li.appendChild(tx); var p = el("i"); p.style.cssText = "flex:none;width:10px;height:10px;border-radius:50%;background:" + (COLOR[x.emocion] || COLOR.tranquilidad); li.appendChild(p); ul.appendChild(li); });
    c.appendChild(ul); return c;
  }
  function grande(ev) {
    var a = el("article", "td-big"); a.setAttribute("data-ev", ev.id);
    a.appendChild(visual(ev)); a.appendChild(el("div", "sh"));
    var cnt = el("span", "cnt", falta(ev)); cnt.setAttribute("data-falta", ev.id); a.appendChild(cnt);
    var tx = el("div", "tx"); tx.appendChild(el("small", "", [ev.h, ev.etiqueta].filter(Boolean).join(" · "))); tx.appendChild(el("b", "", ev.t));
    var sub = linea(ev); if (sub) tx.appendChild(el("span", "", sub)); a.appendChild(tx);
    a.appendChild(el("span", "mas", "+"));
    accesible(a, "Lo siguiente: " + ev.t + ", " + (ev.h || "") + ". Ver el detalle", function () { abrirHoja(ev); });
    return a;
  }
  function renglon(ev) {
    var r = el("article", "td-row"); r.setAttribute("data-ev", ev.id);
    r.appendChild(visual(ev, "v"));
    var t = el("div", "t"); t.appendChild(el("small", "", [ev.h, ev.etiqueta].filter(Boolean).join(" · "))); t.appendChild(el("b", "", ev.t));
    var sub = linea(ev); if (sub) t.appendChild(el("span", "", sub)); r.appendChild(t);
    var c = el("span", "c", falta(ev)); c.setAttribute("data-falta", ev.id); r.appendChild(c);
    accesible(r, ev.t + ", " + (ev.h || "") + ". Ver el detalle", function () { abrirHoja(ev); });
    return r;
  }

  function pintar(t, o) {
    o = o || {}; css(); cerrar();
    var dia = t.dia || {}, sec = el("section", "tvb td"), k = 0, pon = function (x) { x.style.setProperty("--i", k++); sec.appendChild(x); return x; };
    H.sec = sec; H.hacer = o.hacer || null; H.dia = dia;
    sec.setAttribute("role", "group"); sec.setAttribute("aria-label", "Tu día de un vistazo");
    var cab = el("header", "td-h"); cab.appendChild(el("b", "", dia.fecha || "Hoy"));
    cab.appendChild(el("span", "", dia.agenda ? (dia.cosas ? dia.cosas + (dia.cosas === 1 ? " cosa hoy" : " cosas hoy") : "día libre") : "Tu día")); pon(cab);
    if (o.sugerencias) pon(o.sugerencias);   // las Sugerencias de Alma (Decisión 055): las pinta el inicio, aquí solo van arriba
    /* Necesita tu sí, Llegan y Salen: una sola vez, como píldoras que crecen en su lugar. */
    var chips = el("div", "td-chips"), paneles = [];
    if (dia.si) { var bs = chip("si", dia.si.n, dia.si.n === 1 ? "necesita tu sí" : "necesitan tu sí", "td-p-si"), ps = crece("td-p-si"); ps.firstChild.appendChild(listaSi(dia.si)); bs.onclick = function (e) { e.stopPropagation(); toque(); abrirEnSitio(sec, bs, ps); }; chips.appendChild(bs); paneles.push(ps); }
    if (dia.hoy) {
      var bl = chip("", dia.hoy.llegan.length, "llegan", "td-p-llegan"), pl = crece("td-p-llegan"); pl.firstChild.appendChild(listaHoy(dia.hoy.llegan, "Hoy no llega nadie.")); bl.onclick = function (e) { e.stopPropagation(); toque(); abrirEnSitio(sec, bl, pl); };
      var bo = chip("", dia.hoy.salen.length, "salen", "td-p-salen"), po = crece("td-p-salen"); po.firstChild.appendChild(listaHoy(dia.hoy.salen, "Hoy no sale nadie.")); bo.onclick = function (e) { e.stopPropagation(); toque(); abrirEnSitio(sec, bo, po); };
      chips.appendChild(bl); chips.appendChild(bo); paneles.push(pl, po);
    }
    if (chips.children.length) { pon(chips); paneles.forEach(pon); }
    if (dia.agenda) {
      /* La línea del día: al tocarla crece con todo lo de hoy. */
      if (dia.riel && (dia.riel.puntos || []).length) {
        var rl = pon(riel(dia.riel)), pr = pon(crece("td-p-dia")); pr.firstChild.appendChild(listaDia(dia));
        accesible(rl, "La línea de tu día. Ver todo lo de hoy", function () { abrirEnSitio(sec, rl, pr); });
      }
      var pro = dia.proximas || [];
      if (pro.length) {
        var s = el("div", "td-sec"); s.appendChild(el("span", "", "Lo que sigue"));
        if ((dia.resto || []).length) {
          var vt = el("button", "td-mas", "Ver todo ›"), pv = crece("td-p-todo"); vt.type = "button"; vt.setAttribute("aria-expanded", "false"); vt.setAttribute("aria-controls", "td-p-todo");
          pv.firstChild.appendChild(listaDia({ proximas: [], resto: dia.resto })); vt.onclick = function (e) { e.stopPropagation(); toque(); abrirEnSitio(sec, vt, pv); }; s.appendChild(vt);
        }
        pon(s);
        pon(grande(pro[0]));
        pro.slice(1, 3).forEach(function (e) { var r = pon(renglon(e)); if (pro.length === 2) r.classList.add("solo"); });
        /* sin otro renglón, la otra columna dice qué sigue (en el teléfono lo siguiente nunca ocupa la fila completa) */
        if (pro.length === 1) { var lg = el("div", "td-libre td-luego"), mas = (dia.resto || []).length; lg.appendChild(el("b", "", mas ? "Y " + mas + " más" : "Después, libre")); lg.appendChild(el("span", "", mas ? "Toca «Ver todo» para verlo." : "Nada más en tu agenda hoy.")); pon(lg); }
        if (pv) pon(pv);
      } else { var lb = el("div", "td-libre"); lb.appendChild(el("b", "", "Lo que queda del día está libre")); lb.appendChild(el("span", "", "No tienes nada más en tu agenda hoy ni mañana temprano.")); pon(lb); }
    }
    sec.appendChild(el("div", "tvb-gif"));   // la celda del GIF de Alma (js/alma-bento.js): solo se ve mientras asoma
    sec.addEventListener("pointerdown", toque, { passive: true });
    /* La cuenta regresiva sigue viva mientras el día está a la vista. */
    clearInterval(H.reloj);
    H.reloj = setInterval(function () {
      if (!sec.isConnected) { clearInterval(H.reloj); cerrar(); return; }
      var porId = {}; (dia.proximas || []).forEach(function (e) { porId[e.id] = e; });
      Array.prototype.forEach.call(sec.querySelectorAll("[data-falta]"), function (x) { var e = porId[x.getAttribute("data-falta")]; if (e) x.textContent = falta(e); });
    }, 30000);
    return sec;
  }

  /* ── B · la hoja de un evento ── */
  function cerrar() {
    var h = H.hoja, v = H.velo; H.hoja = null; H.velo = null;
    if (!h) return;
    h.classList.remove("on"); if (v) v.classList.remove("on");
    setTimeout(function () { [h, v].forEach(function (x) { if (x && x.parentNode) x.parentNode.removeChild(x); }); }, RM ? 0 : 420);
    d.removeEventListener("keydown", teclaEsc);
  }
  function teclaEsc(e) { if (e.key === "Escape") cerrar(); }
  function kv(caja, k, v) { var x = el("div"); x.appendChild(el("small", "", k)); x.appendChild(el("b", "", v)); caja.appendChild(x); return x; }
  function boton(txt, cls, fn) { var b = el("button", "td-btn " + (cls || ""), txt); b.type = "button"; b.onclick = function (e) { e.stopPropagation(); toque(); fn(b); }; return b; }
  function nota(h, txt, mal) { var n = h.querySelector(".td-nota.est"); if (!n) { n = el("p", "td-nota est"); n.setAttribute("aria-live", "polite"); h.appendChild(n); } n.className = "td-nota est" + (mal ? " mal" : ""); n.textContent = txt; return n; }
  function enApp() { try { return !!(w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma); } catch (e) { return false; } }
  /* Abrir afuera: en el navegador, el enlace universal de Google Maps (abre la app si está). En la app de Alma el visor carga
     los enlaces https adentro, así que va el mismo enlace por el esquema de la app de Google Maps y, si no está instalada,
     Apple Maps con el mismo destino y medio. */
  function abrirMaps(url, destino, modo) {
    var u = seguro(url); if (!u) return;
    if (!enApp()) { try { w.open(u, "_blank", "noopener"); } catch (e) { w.location.href = u; } return; }
    var flg = { carro: "d", caminando: "w", bici: "w", bus: "r" }[modo] || "d";
    w.location.href = "comgooglemapsurl://" + u.replace(/^https:\/\//, "");
    setTimeout(function () { if (d.visibilityState === "visible") w.location.href = "maps://?daddr=" + encodeURIComponent(destino || "") + "&dirflg=" + flg; }, 1400);
  }
  function abrirCalendario(url) {
    var u = seguro(url);
    if (!enApp()) { if (u) { try { w.open(u, "_blank", "noopener"); } catch (e) { w.location.href = u; } } return; }
    w.location.href = "googlecalendar://";
    setTimeout(function () { if (d.visibilityState === "visible") w.location.href = u ? "x-safari-" + u : "calshow:"; }, 1400);
  }
  /* Dónde está el teléfono: sin preguntar si ya dio permiso; preguntando solo si Juan tocó «Usar mi ubicación». */
  function ubicacion(preguntar) {
    return new Promise(function (ok) {
      if (!navigator.geolocation) return ok(null);
      var pedir = function () { navigator.geolocation.getCurrentPosition(function (p) { ok({ lat: Math.round(p.coords.latitude * 1000) / 1000, lng: Math.round(p.coords.longitude * 1000) / 1000 }); }, function () { ok(null); }, { timeout: 6000, maximumAge: 300000, enableHighAccuracy: false }); };
      if (preguntar) return pedir();
      try { navigator.permissions.query({ name: "geolocation" }).then(function (s) { if (s.state === "granted") pedir(); else ok(null); }, function () { ok(null); }); } catch (e) { ok(null); }
    });
  }
  function abrirHoja(ev) {
    cerrar();
    var v = el("div", "td-velo"), h = el("div", "td-hoja");
    h.setAttribute("role", "dialog"); h.setAttribute("aria-modal", "true"); h.setAttribute("aria-label", ev.t);
    v.addEventListener("click", cerrar); v.addEventListener("pointerdown", toque, { passive: true });
    h.addEventListener("pointerdown", toque, { passive: true });
    var asa = el("button", "td-asa"); asa.type = "button"; asa.setAttribute("aria-label", "Cerrar"); asa.onclick = cerrar; h.appendChild(asa);
    /* Deslizar hacia abajo desde arriba la cierra, como en iOS. */
    var y0 = null;
    h.addEventListener("touchstart", function (e) { y0 = h.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
    h.addEventListener("touchmove", function (e) { if (y0 == null) return; var dy = e.touches[0].clientY - y0; if (dy > 0) h.style.transform = "translateY(" + dy + "px)"; }, { passive: true });
    h.addEventListener("touchend", function (e) { if (y0 == null) return; var dy = (e.changedTouches[0] || {}).clientY - y0; h.style.transform = ""; y0 = null; if (dy > 90) cerrar(); }, { passive: true });
    var vis = el("div", "vis"); var vv = visual(ev, "", true); vv.style.cssText = "position:absolute;inset:0;border-radius:22px"; vis.appendChild(vv); vis.appendChild(el("div", "sh"));
    var tx = el("div", "tx"); tx.appendChild(el("small", "", [ev.h, ev.etiqueta, falta(ev)].filter(Boolean).join(" · "))); tx.appendChild(el("b", "", ev.t)); vis.appendChild(tx); h.appendChild(vis);
    var cuerpo = el("div"); h.appendChild(cuerpo);
    d.body.appendChild(v); d.body.appendChild(h); H.hoja = h; H.velo = v;
    d.addEventListener("keydown", teclaEsc);
    requestAnimationFrame(function () { requestAnimationFrame(function () { v.classList.add("on"); h.classList.add("on"); try { asa.focus({ preventScroll: true }); } catch (e) {} }); });
    if (w.__tdRuta) return pintarRuta(cuerpo, ev, w.__tdRuta);   // capturas y pruebas: la ruta ya armada
    cuerpo.appendChild(el("p", "td-nota", "Buscando cómo llegar…"));
    ubicacion(false).then(function (u) { return hub("tuDiaRuta", Object.assign({ id: ev.id }, u || {})); }).then(function (r) { if (H.hoja === h) pintarRuta(cuerpo, ev, r); });
  }
  function pintarRuta(cuerpo, ev, r) {
    cuerpo.textContent = "";
    if (!r || !r.ok) { cuerpo.appendChild(el("p", "td-nota mal", (r && r.error) || "No pude leer este evento.")); return; }
    if (r.en_linea) { cuerpo.appendChild(el("p", "td-nota", "Es en línea: no hace falta salir. Te aviso antes si quieres.")); botones(cuerpo, ev, r, false); return; }
    if (r.ofrecer) { ayuda(cuerpo, ev, r); botones(cuerpo, ev, r, false); return; }
    var m = el("div", "td-mapa"), src = seguro(r.mapa);
    m.appendChild(boceto(r.sin_origen ? "" : "Tú", r.nombre || "Destino"));   // debajo del mapa de Google: se ve mientras carga o sin red
    if (src && !w.__tdSinMapa) { var f = el("iframe"); f.src = src; f.title = "Mapa de Google: " + (r.nombre || ""); f.loading = "lazy"; f.tabIndex = -1; f.referrerPolicy = "no-referrer-when-downgrade"; f.setAttribute("aria-hidden", "true"); m.appendChild(f); }
    m.setAttribute("role", "img"); m.setAttribute("aria-label", "Mapa de la ruta a " + (r.nombre || "tu destino")); cuerpo.appendChild(m);
    var k = el("div", "td-kv");
    kv(k, "Sal a las", r.salir || "—");
    kv(k, "Trayecto", r.minutos != null ? r.minutos + " min " + (r.modo_texto || "") : "—");
    kv(k, "Vas a", r.nombre || "");
    var cm = kv(k, "Cómo vas", (MODOS.filter(function (x) { return x[0] === r.modo; })[0] || ["", "Carro"])[1]);
    cm.setAttribute("role", "button"); cm.tabIndex = 0; cm.style.cursor = "pointer"; cm.setAttribute("aria-label", "Cambiar cómo vas");
    cm.onclick = function (e) { e.stopPropagation(); toque(); cambiarModo(cuerpo, ev, r); };
    cuerpo.appendChild(k);
    if (r.minutos == null) {
      var u = boton("¿Cuánto tardo? Usar mi ubicación", "sec", function (b) { b.disabled = true; b.textContent = "Calculando…";
        ubicacion(true).then(function (p) { if (!p) { b.disabled = false; b.textContent = "¿Cuánto tardo? Usar mi ubicación"; nota(cuerpo, "Sin tu ubicación no sé cuánto tardas; «Cómo llegar» abre el mapa desde donde estés.", true); return null; }
          return hub("tuDiaRuta", Object.assign({ id: ev.id, modo: r.modo }, p)); }).then(function (x) { if (x) pintarRuta(cuerpo, ev, x); }); });
      u.style.marginTop = "10px"; u.style.width = "100%"; cuerpo.appendChild(u);
    }
    botones(cuerpo, ev, r, true);
  }
  /* El boceto de la ruta (de dónde sales → a dónde vas), con SVG armado nodo por nodo (createElementNS). */
  function boceto(desde, hasta) {
    var NS = "http://www.w3.org/2000/svg", s = d.createElementNS(NS, "svg"), mk = function (t, a) { var x = d.createElementNS(NS, t); Object.keys(a).forEach(function (k) { x.setAttribute(k, a[k]); }); s.appendChild(x); return x; };
    s.setAttribute("viewBox", "0 0 330 150"); s.setAttribute("preserveAspectRatio", "none"); s.setAttribute("aria-hidden", "true");
    /* El boceto (mientras carga el mapa o sin red), en clay: tu ruta azul, tú en blanco, el destino con el coral de Alma. */
    mk("path", { d: "M30 112 C 90 60, 150 128, 210 70 S 290 46, 300 50", style: "stroke:var(--mapa-ruta)", "stroke-width": "3", fill: "none", "stroke-linecap": "round", "stroke-dasharray": "1 8" });
    mk("circle", { cx: "30", cy: "112", r: "7", style: "fill:var(--mapa-tu)" }); mk("circle", { cx: "300", cy: "50", r: "8", style: "fill:var(--mapa-alma)" });
    var t1 = mk("text", { x: "42", y: "136", "font-size": "11", "font-family": "Montserrat, system-ui, sans-serif", style: "fill:var(--mapa-fondo)" }); t1.textContent = desde || "Donde estés";
    var t2 = mk("text", { x: "300", y: "30", "text-anchor": "end", "font-size": "11", "font-family": "Montserrat, system-ui, sans-serif", style: "fill:var(--mapa-fondo)" }); t2.textContent = hasta;
    return s;
  }
  function cambiarModo(cuerpo, ev, r) {
    var c = el("div", "td-modos"); c.setAttribute("role", "group"); c.setAttribute("aria-label", "Cómo vas");
    MODOS.forEach(function (m) { var b = el("button", "td-modo", m[1]); b.type = "button"; b.setAttribute("aria-pressed", m[0] === r.modo ? "true" : "false");
      b.onclick = function (e) { e.stopPropagation(); toque(); nota(cuerpo, "Calculando…"); ubicacion(false).then(function (p) { return hub("tuDiaRuta", Object.assign({ id: ev.id, modo: m[0] }, p || {})); }).then(function (x) { pintarRuta(cuerpo, ev, x); }); };
      c.appendChild(b); });
    var k = cuerpo.querySelector(".td-kv"); cuerpo.insertBefore(c, k ? k.nextSibling : null);
  }
  function botones(cuerpo, ev, r, conRuta) {
    var bt = el("div", "td-btns");
    if (conRuta) bt.appendChild(boton("Cómo llegar", "", function () { abrirMaps(r.url, r.destino, r.modo); }));
    /* Del anillo a la casilla (ds/movimiento.md, regla 14; Juan, 28-dic-2026): mientras el aviso se guarda, un anillo da
       vueltas en el botón; cuando el Hub dice que sí, el anillo se cierra, se vuelve casilla y dibuja su palomita, y el
       texto se transforma en «Te aviso a las …» (regla 10). Si falla, vuelve a como estaba y lo dice la nota. En una
       página sin SAMov, el texto solo, como antes. Un aviso que ya estaba guardado sale con su casilla hecha, sin dibujarla. */
    var M = w.SAMov && w.SAMov.casilla && w.SAMov.texto ? w.SAMov : null;
    var av = boton(r.aviso ? "Te aviso a las " + r.aviso : "Avísame 10 min antes", r.aviso ? "ok" : (conRuta ? "sec" : ""), function (b) {
      if (r.aviso) return;
      var cas = null, tx = null;
      b.disabled = true;
      if (M) { b.textContent = ""; cas = M.casilla(el("span"), "carga"); tx = el("span", "", "Guardando…"); b.appendChild(cas); b.appendChild(tx); }
      else b.textContent = "Guardando…";
      hub("tuDiaAvisar", { id: ev.id }).then(function (x) {
        if (x && x.ok) { r.aviso = x.cuando; b.className = "td-btn ok"; if (M) { M.casilla(cas, "hecho"); M.texto(tx, "Te aviso a las " + x.cuando); } else b.textContent = "Te aviso a las " + x.cuando; b.disabled = false; }
        else { b.disabled = false; b.textContent = "Avísame 10 min antes"; nota(cuerpo, (x && x.error) || "No se pudo guardar el aviso.", true); try { if (w.SAMov && SAMov.sacudir) SAMov.sacudir(b); } catch (e) {} }
      });
    });
    if (r.aviso && M) { var t0 = av.textContent; av.textContent = ""; av.appendChild(M.casilla(el("span"), "hecho", { ya: true })); av.appendChild(el("span", "", t0)); }
    bt.appendChild(av);
    bt.appendChild(boton("Abrir calendario", "sec", function () { abrirCalendario(r.calendario); }));
    cuerpo.appendChild(bt);
  }
  /* «¿Te ayudo a llegar?»: cómo vas, a dónde, cómo le dices y, si se repite, guardarlo para la próxima. */
  function ayuda(cuerpo, ev, r) {
    var a = el("div", "td-ayuda");
    a.appendChild(el("h3", "", "¿Te ayudo a llegar?"));
    a.appendChild(el("p", "", "Este evento no tiene lugar. Dime cómo vas y a dónde, y te digo a qué hora salir."));
    var si = boton("Sí, ayúdame", "", function () { si.remove(); form.hidden = false; try { dest.focus({ preventScroll: true }); } catch (e) {} });
    a.appendChild(si);
    var form = el("div"); form.hidden = true; var modo = "carro";
    var ms = el("div", "td-modos"); ms.setAttribute("role", "group"); ms.setAttribute("aria-label", "Cómo vas");
    MODOS.forEach(function (m) { var b = el("button", "td-modo", m[1]); b.type = "button"; b.setAttribute("aria-pressed", m[0] === modo ? "true" : "false");
      b.onclick = function (e) { e.stopPropagation(); toque(); modo = m[0]; Array.prototype.forEach.call(ms.children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); }; ms.appendChild(b); });
    form.appendChild(el("small", "td-nota", "Cómo vas")); form.appendChild(ms);
    var campo = function (txt, ph) { var l = el("label", "td-campo"); l.appendChild(el("span", "", txt)); var i = el("input"); i.type = "text"; i.placeholder = ph; i.autocomplete = "off"; i.maxLength = 200; l.appendChild(i); form.appendChild(l); return i; };
    var dest = campo("A dónde", "Dirección o nombre del lugar");
    var nom = campo("Nombre corto", "Ej.: Colegio");
    var ali = campo("¿Cómo le dices?", "Ej.: el colegio de los niños");
    var ck = el("label", "td-check"), cb = el("input"); cb.type = "checkbox"; cb.checked = !!r.rec; ck.appendChild(cb);
    ck.appendChild(el("span", "", r.rec ? "Guardarlo para cada vez que tengas «" + ev.t + "»" : "Guardarlo en mis lugares")); form.appendChild(ck);
    var listo = boton("Listo", "", function (b) {
      var dir = dest.value.trim();
      if (dir.length < 3) { nota(form, "Escribe a dónde vas.", true); try { if (w.SAMov && SAMov.sacudir) SAMov.sacudir(dest); } catch (e) {} return; }
      b.disabled = true; b.textContent = "Guardando…";
      var guardar = cb.checked ? hub("lugarGuardar", { nombre: nom.value.trim(), alias: ali.value.trim(), direccion: dir, modo: modo, ev: ev.id, ligar: !!r.rec }) : Promise.resolve({ ok: true });
      guardar.then(function (g) {
        if (!g || !g.ok) throw new Error((g && g.error) || "No se pudo guardar.");
        return ubicacion(false).then(function (p) { return hub("tuDiaRuta", Object.assign({ id: ev.id, modo: modo, destino: dir, nombre: nom.value.trim() }, p || {})); });
      }).then(function (x) { pintarRuta(cuerpo, ev, x); if (cb.checked && x && x.ok) nota(cuerpo, "Guardado en tus lugares: la próxima vez ya sé a dónde vas."); })
        .catch(function (e) { b.disabled = false; b.textContent = "Listo"; nota(form, e.message || "No se pudo.", true); });
    });
    listo.style.marginTop = "12px"; listo.style.width = "100%"; form.appendChild(listo);
    a.appendChild(form); cuerpo.appendChild(a);
  }

  w.AlmaTuDia = {
    es: function (t) { return !!(t && t.clase === "reposo" && t.dia && t.dia.ok && t.dia.principal); },
    pintar: pintar, cerrar: cerrar, abrir: function (id) { var e = ((H.dia && H.dia.proximas) || []).filter(function (x) { return x.id === id; })[0]; if (e) abrirHoja(e); },
    falta: falta
  };
})(window);
