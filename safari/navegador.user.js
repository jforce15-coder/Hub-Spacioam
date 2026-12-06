// ==UserScript==
// @name         Navegador · Departamento de Navegación
// @namespace    https://hub.spacioam.com/safari/
// @version      1.0.0
// @description  Deja que Alma y Claudio manejen este Safari cuando Juan lo pide (Spacio AM, #1374).
// @match        *://*/*
// @noframes
// @run-at       document-idle
// @grant        GM.xmlHttpRequest
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.deleteValue
// @connect      script.google.com
// @connect      script.googleusercontent.com
// @updateURL    https://hub.spacioam.com/safari/navegador.user.js
// @downloadURL  https://hub.spacioam.com/safari/navegador.user.js
// ==/UserScript==
/* El Safari del iPad de Juan, manejado por Alma y Claudio (apps-script/safari.js). Se instala con la extensión Userscripts
   abriendo hub.spacioam.com/safari/navegador.user.js en Safari. El chip «Alma» (abajo a la izquierda) dice si está
   conectada; un toque lo pausa o lo sigue. La primera vez muestra un código de 6 números: Juan se lo dice a Alma o a
   Claudio y queda vinculado (la llave del dispositivo se guarda solo aquí, en la extensión).
   Reglas de las Manos de Alma: lo que compra, paga, envía, borra o confirma (⚠) espera el sí de Juan; contraseñas, códigos,
   tarjetas y captchas son de Juan (te_toca: no se lee esa página). Solo pregunta con Safari a la vista. */
(function () {
  'use strict';
  var HUB = 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec';
  var RAPIDO_MS = 2000, LENTO_MS = 8000, ACTIVO_MS = 3 * 60000, DORMIR_MS = 20 * 60000, VINCULO_MS = 10 * 60000;
  var SENSIBLE = /(comprar|compra|pagar|pago|paga |enviar|envía|envia|mandar|borrar|eliminar|cancelar reserva|confirmar|confirma|reservar|finalizar|checkout|buy|purchase|pay|place order|send|submit|delete|remove|confirm|book now)/i;
  var G = typeof GM !== 'undefined' ? GM : null;
  var estado = { token: '', pausa: false, ultimo: Date.now(), dormido: false, codigo: '', ocupado: false };

  /* ── se guarda en la extensión (nunca en la página que se visita); sin la extensión, solo en memoria ── */
  var memoria = {};
  function leer(k) { return G && G.getValue ? G.getValue(k, '') : Promise.resolve(memoria[k] || ''); }
  function guardar(k, v) { if (G && G.setValue) return G.setValue(k, v); memoria[k] = v; return Promise.resolve(); }
  function borrar(k) { if (G && G.deleteValue) return G.deleteValue(k); delete memoria[k]; return Promise.resolve(); }

  function hub(cuerpo) {
    cuerpo.safari = 1;
    var datos = JSON.stringify(cuerpo);
    return new Promise(function (ok) {
      var listo = function (t) { try { ok(JSON.parse(t)); } catch (e) { ok({ ok: false, error: 'red' }); } };
      if (G && G.xmlHttpRequest) {
        G.xmlHttpRequest({ method: 'POST', url: HUB, data: datos, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, timeout: 30000,
          onload: function (r) { listo(r.responseText); }, onerror: function () { ok({ ok: false, error: 'red' }); }, ontimeout: function () { ok({ ok: false, error: 'red' }); } });
      } else {
        fetch(HUB, { method: 'POST', body: datos, headers: { 'Content-Type': 'text/plain;charset=utf-8' } }).then(function (r) { return r.text(); }).then(listo, function () { ok({ ok: false, error: 'red' }); });
      }
    });
  }

  /* ── el chip ── */
  var chip, chipTxt;
  function pintarChip() {
    if (!document.body) return;
    if (!chip) {
      var host = document.createElement('div'); host.id = 'alma-navegador';
      host.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483600;';
      var sombra = host.attachShadow ? host.attachShadow({ mode: 'closed' }) : host;
      chip = document.createElement('button');
      chip.style.cssText = 'all:initial;display:flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;font:600 13px -apple-system,system-ui,sans-serif;color:#2b1d16;background:rgba(255,244,236,.92);box-shadow:0 2px 10px rgba(0,0,0,.18);cursor:pointer;-webkit-backdrop-filter:blur(8px);';
      var punto = document.createElement('span'); punto.style.cssText = 'width:8px;height:8px;border-radius:50%;background:#e9826a;display:inline-block;';
      chipTxt = document.createElement('span'); chip.appendChild(punto); chip.appendChild(chipTxt); chip.punto = punto;
      chip.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); tocarChip(); });
      sombra.appendChild(chip); document.body.appendChild(host);
    }
    var t, color;
    if (!estado.token) { t = estado.codigo ? 'Alma · vincular ' + estado.codigo : 'Alma · conectando…'; color = '#e9a23b'; }
    else if (estado.pausa) { t = 'Alma · en pausa'; color = '#9a9a9a'; }
    else if (estado.dormido) { t = 'Alma · dormida (toca)'; color = '#9a9a9a'; }
    else if (estado.ocupado) { t = 'Alma · trabajando'; color = '#e9826a'; }
    else { t = 'Alma · conectada'; color = '#4caf7a'; }
    chipTxt.textContent = t; chip.punto.style.background = color;
  }
  function tocarChip() {
    if (!estado.token) return;
    if (estado.dormido) { estado.dormido = false; estado.ultimo = Date.now(); }
    else { estado.pausa = !estado.pausa; guardar('pausa', estado.pausa ? '1' : ''); }
    pintarChip(); ciclo(true);
  }

  /* ── leer la página ── */
  function visible(el) {
    var r = el.getBoundingClientRect(); if (!r.width || !r.height) return false;
    var s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05;
  }
  function privada() {
    var campos = document.querySelectorAll('input[type=password], input[autocomplete^="cc-"], input[autocomplete="one-time-code"], input[name*="cvv" i], input[name*="cardnumber" i], input[id*="cardnumber" i], iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="challenges.cloudflare"]');
    for (var i = 0; i < campos.length; i++) if (visible(campos[i])) return true;
    return false;
  }
  function campoPrivado(el) {
    var t = (el.type || '').toLowerCase(), ac = (el.getAttribute('autocomplete') || '').toLowerCase(), n = ((el.name || '') + ' ' + (el.id || '')).toLowerCase();
    return t === 'password' || /^cc-/.test(ac) || ac === 'one-time-code' || /cvv|cvc|cardnumber|card-number|tarjeta|otp/.test(n);
  }
  function etiqueta(el) {
    var t = el.getAttribute('aria-label') || el.innerText || el.value || el.placeholder || el.title || el.getAttribute('alt') || el.name || '';
    if (!t && el.id) { var l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]'); if (l) t = l.innerText; }
    return String(t).replace(/\s+/g, ' ').trim().slice(0, 80);
  }
  function tipoDe(el) {
    var tag = el.tagName.toLowerCase(), t = (el.type || '').toLowerCase();
    if (tag === 'a') return 'enlace';
    if (tag === 'select') return 'lista';
    if (tag === 'textarea' || el.isContentEditable) return 'campo';
    if (tag === 'input') return t === 'checkbox' ? 'casilla' : t === 'radio' ? 'opción' : /submit|button|reset|image/.test(t) ? 'botón' : 'campo';
    return 'botón';
  }
  var elementos = [];
  function leerPagina(para) {
    if (privada()) return { te_toca: true, titulo: document.title, url: location.origin + location.pathname, nota: 'Página privada (contraseña, código, tarjeta o captcha): no se lee. Te toca a ti.' };
    var lista = document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=link], [role=tab], [role=menuitem], [contenteditable=true]');
    elementos = []; var filas = [], palabras = String(para || '').toLowerCase().split(/\s+/).filter(function (w) { return w.length > 2; });
    for (var i = 0; i < lista.length && filas.length < 120; i++) {
      var el = lista[i]; if (!visible(el)) continue;
      var et = etiqueta(el), tp = tipoDe(el); if (!et && tp !== 'campo') continue;
      var id = elementos.push(el); el.setAttribute('data-alma-id', String(id));
      var linea = id + ' · ' + tp + ' · ' + (et || '(vacío)') + (SENSIBLE.test(et) || (tp === 'botón' && el.type === 'submit' && SENSIBLE.test(el.form ? etiqueta(el.form) : '')) ? ' ⚠' : '') + (tp === 'campo' && campoPrivado(el) ? ' 🔒' : '');
      if (!palabras.length || palabras.some(function (w) { return linea.toLowerCase().indexOf(w) >= 0; })) filas.push(linea);
    }
    var principal = document.querySelector('main, [role=main], article') || document.body;
    var texto = String(principal.innerText || '').replace(/\n{3,}/g, '\n\n').trim();
    return { titulo: document.title, url: location.href.slice(0, 300), texto: texto.slice(0, palabras.length ? 1500 : 3500), elementos: filas };
  }
  function buscarEl(id) {
    var el = document.querySelector('[data-alma-id="' + String(id).replace(/\D/g, '') + '"]');
    return el && document.contains(el) ? el : null;
  }
  function marcar(el) {
    var r = el.getBoundingClientRect(), m = document.createElement('div');
    m.style.cssText = 'position:fixed;z-index:2147483599;pointer-events:none;border:3px solid #e9826a;border-radius:12px;transition:opacity .4s;left:' + (r.left - 4) + 'px;top:' + (r.top - 4) + 'px;width:' + (r.width + 2) + 'px;height:' + (r.height + 2) + 'px;';
    document.body.appendChild(m); setTimeout(function () { m.style.opacity = '0'; setTimeout(function () { m.remove(); }, 450); }, 900);
  }
  function pausa(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function poner(el, v) {
    var proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    var set = Object.getOwnPropertyDescriptor(proto, 'value'); if (set && set.set) set.set.call(el, v); else el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /* ── hacer una orden ── */
  function direccion(u) {
    u = String(u || '').trim();
    if (/^https?:\/\//i.test(u)) return u;
    if (!/\s/.test(u) && /^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(u)) return 'https://' + u;
    return 'https://www.google.com/search?q=' + encodeURIComponent(u);
  }
  async function hacer(o) {
    var d = o.datos || {};
    if (o.tipo === 'leer') return leerPagina(d.para);
    if (o.tipo === 'abrir' || o.tipo === 'atras') {
      var destino = o.tipo === 'abrir' ? direccion(d.url) : '';
      if (o.tipo === 'abrir' && !/^https?:/i.test(destino)) return { ok: false, error: 'Solo páginas web.' };
      await guardar('pendiente', JSON.stringify({ id: o.id, tipo: o.tipo, t: Date.now(), antes: location.href }));
      setTimeout(function () { if (o.tipo === 'abrir') location.href = destino; else history.back(); }, 50);
      return null;   // contesta la página nueva (pendiente)
    }
    if (o.tipo === 'bajar') {
      var h = window.innerHeight, c = d.cuanto || 'pantalla';
      if (c === 'inicio') scrollTo({ top: 0, behavior: 'smooth' }); else if (c === 'final') scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      else scrollBy({ top: c === 'subir' ? -h * 0.85 : c === 'poco' ? h * 0.35 : h * 0.85, behavior: 'smooth' });
      await pausa(500); return { ok: true, posicion: Math.round(scrollY) + ' de ' + document.body.scrollHeight };
    }
    var el = buscarEl(d.id);
    if (!el) return { ok: false, error: 'No encuentro ese id: lee la página otra vez.' };
    if (privada()) return { te_toca: true, nota: 'Página privada: te toca a ti.' };
    el.scrollIntoView({ block: 'center', behavior: 'smooth' }); await pausa(450); marcar(el); await pausa(600 + Math.random() * 500);   // pausa humana
    if (o.tipo === 'tocar') {
      var et = etiqueta(el);
      if ((SENSIBLE.test(et) || (el.type === 'submit' && el.form && SENSIBLE.test(etiqueta(el.form)))) && !d.confirmado) return { necesita_permiso: true, que: et, nota: 'No se tocó: pregúntale a Juan y repite con confirmado.' };
      var antes = location.href, tituloAntes = document.title;
      await guardar('pendiente', JSON.stringify({ id: o.id, tipo: 'tocar', t: Date.now(), antes: antes }));
      el.click(); await pausa(1200);
      await borrar('pendiente');
      return { ok: true, tocado: et, cambio: location.href !== antes ? 'cambió a ' + location.href.slice(0, 200) : document.title !== tituloAntes ? 'nuevo título: ' + document.title : 'misma página (lee otra vez para ver qué cambió)' };
    }
    if (o.tipo === 'escribir') {
      if (campoPrivado(el)) return { te_toca: true, nota: 'Contraseñas, códigos y tarjetas los escribe Juan.' };
      var tx = String(d.texto || ''), tp = tipoDe(el);
      el.focus();
      if (tp === 'lista') {
        var op = [].slice.call(el.options).filter(function (x) { return x.text.toLowerCase().indexOf(tx.toLowerCase()) >= 0; })[0];
        if (!op) return { ok: false, error: 'Esa opción no está.', opciones: [].slice.call(el.options).map(function (x) { return x.text; }).slice(0, 30) };
        el.value = op.value; el.dispatchEvent(new Event('change', { bubbles: true })); return { ok: true, elegido: op.text };
      }
      if (tp === 'casilla' || tp === 'opción') { var si = /^(s[ií]|true|1|marcar|yes)$/i.test(tx.trim()); if (el.checked !== si) el.click(); return { ok: true, marcado: el.checked }; }
      if (el.isContentEditable) { el.textContent = tx; el.dispatchEvent(new Event('input', { bubbles: true })); } else poner(el, tx);
      if (d.enter) {
        ['keydown', 'keypress', 'keyup'].forEach(function (k) { el.dispatchEvent(new KeyboardEvent(k, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true })); });
        if (el.form) { await guardar('pendiente', JSON.stringify({ id: o.id, tipo: 'escribir', t: Date.now(), antes: location.href })); try { el.form.requestSubmit ? el.form.requestSubmit() : el.form.submit(); } catch (e) {} await pausa(1200); await borrar('pendiente'); }
      }
      return { ok: true, escrito: tx.slice(0, 80) };
    }
    return { ok: false, error: 'No sé hacer ' + o.tipo };
  }

  /* ── el ciclo: pedir órdenes ── */
  var reloj = null;
  async function ciclo(ya) {
    clearTimeout(reloj);
    var espera = LENTO_MS;
    try {
      if (!estado.token) { await vincular(); espera = estado.token ? 200 : 4000; }   // recién vinculada: pregunta enseguida
      else if (document.visibilityState === 'visible' && !estado.dormido) {
        if (Date.now() - estado.ultimo > DORMIR_MS) { estado.dormido = true; pintarChip(); return; }
        var r = await hub({ action: 'tomar', token: estado.token, url: location.origin + location.pathname, titulo: document.title, pausa: estado.pausa });
        if (r && r.error === 'token') { estado.token = ''; await borrar('token'); pintarChip(); }
        else if (r && r.orden) {
          estado.ultimo = Date.now(); estado.ocupado = true; pintarChip();
          var res;
          try { res = await hacer(r.orden); } catch (e) { res = { ok: false, error: String(e && e.message || e).slice(0, 200) }; }
          if (res) await hub({ action: 'resultado', token: estado.token, id: r.orden.id, resultado: res });
          estado.ocupado = false; pintarChip(); espera = 300;
        }
        if (espera !== 300) espera = Date.now() - estado.ultimo < ACTIVO_MS ? RAPIDO_MS : LENTO_MS;
      }
    } catch (e) {}
    reloj = setTimeout(ciclo, ya ? 100 : espera);
  }
  async function vincular() {
    var v = {}; try { v = JSON.parse(await leer('vinculo') || '{}'); } catch (e) {}
    if (!v.codigo || Date.now() - v.t > VINCULO_MS) {
      var n = new Uint32Array(4); crypto.getRandomValues(n);
      v = { codigo: String(100000 + n[0] % 900000), secreto: [n[1], n[2], n[3]].map(function (x) { return x.toString(16); }).join('') + Date.now().toString(16), t: Date.now() };
      var r0 = await hub({ action: 'vincular', codigo: v.codigo, secreto: v.secreto, nombre: /iPad|Macintosh/.test(navigator.userAgent) ? 'Safari del iPad' : 'Safari' });
      if (!r0.ok) return;
      await guardar('vinculo', JSON.stringify(v));
    }
    estado.codigo = v.codigo; pintarChip();
    var r = await hub({ action: 'vincular_estado', codigo: v.codigo, secreto: v.secreto });
    if (r.token) { estado.token = r.token; estado.ultimo = Date.now(); await guardar('token', r.token); await borrar('vinculo'); pintarChip(); }
    else if (r.error === 'vencido') await borrar('vinculo');
  }
  async function empezar() {
    estado.token = await leer('token'); estado.pausa = (await leer('pausa')) === '1';
    var p = null; try { p = JSON.parse(await leer('pendiente') || 'null'); } catch (e) {}
    if (p && estado.token) {
      await borrar('pendiente');
      if (Date.now() - p.t < 60000) {
        await pausa(400); estado.ultimo = Date.now();
        await hub({ action: 'resultado', token: estado.token, id: p.id, resultado: privada() ? { ok: true, te_toca: true, url: location.origin + location.pathname, nota: 'Abrió una página privada: te toca a ti.' } : { ok: true, abierta: location.href.slice(0, 300), titulo: document.title } });
      }
    }
    pintarChip();
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { if (estado.dormido) { estado.dormido = false; estado.ultimo = Date.now(); pintarChip(); } ciclo(true); } });
    ciclo(true);
  }
  empezar();
})();
