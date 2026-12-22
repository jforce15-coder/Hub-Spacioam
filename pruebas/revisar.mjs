/* Lo que los bots de prueba (bots.mjs) revisan en cada pantalla. Va aparte para poder probarlo con una página de ejemplo:
   .github/bots-tapados.js. */
/* ── Lo que se revisa en cada pantalla ── */
export async function revisar(page, tapados) {
  return page.evaluate(async (tapados) => {
    const W = innerWidth, H = innerHeight, out = { desborde: [], tapados: [], chicos: [], imagenes: [], cortados: [], vacia: false };
    /* visible de verdad: ni él ni ningún contenedor está oculto, transparente o marcado como escondido (paneles cerrados) */
    const visible = (e) => {
      const r = e.getBoundingClientRect(); if (r.width <= 0 || r.height <= 0) return false;
      for (let x = e; x && x.nodeType === 1; x = x.parentElement) {
        const s = getComputedStyle(x);
        if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity <= .05 || x.getAttribute('aria-hidden') === 'true' || x.hidden || x.inert) return false;
      }
      return true;
    };
    /* Una barra fija (arriba o abajo) que tapa algo que se descubre al bajar o subir la página no lo tapa de verdad: es
       la lista que pasa por debajo del pie (alma/mapas.html, Hub #1264). Una capa que cubre la pantalla entera sí cuenta. */
    const fijo = (t) => { for (let x = t; x && x.nodeType === 1; x = x.parentElement) if (getComputedStyle(x).position === 'fixed') return x; return null; };
    const seDescubre = (e, r, t) => {
      const f = fijo(t); if (!f || f.contains(e) || fijo(e)) return false;
      const fr = f.getBoundingClientRect(), se = document.scrollingElement || document.documentElement, c = r.top + r.height / 2;
      if (fr.top > H / 2) return c - Math.max(0, se.scrollHeight - H - scrollY) < fr.top;   // pie: bajando la página sale de debajo
      if (fr.bottom < H / 2) return c + scrollY > fr.bottom;                                // cabecera: subiendo sale de debajo
      return false;
    };
    /* El rectángulo de e recortado por cada contenedor que no deja ver lo que se sale (overflow distinto de visible);
       null si queda fuera del todo. */
    const aLaVista = (e, r) => {
      let v = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      for (let x = e.parentElement; x && x !== document.body && x !== document.documentElement; x = x.parentElement) {
        const s = getComputedStyle(x); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
        const c = x.getBoundingClientRect();
        v = { left: Math.max(v.left, c.left), right: Math.min(v.right, c.right), top: Math.max(v.top, c.top), bottom: Math.min(v.bottom, c.bottom) };
        if (v.right - v.left < 1 || v.bottom - v.top < 1) return null;
      }
      return v;
    };
    const nombre = (e) => (e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + (e.textContent ? ' «' + e.textContent.trim().replace(/\s+/g, ' ').slice(0, 30) + '»' : ''));
    if (document.documentElement.scrollWidth > W + 2)
      [...document.body.querySelectorAll('*')].filter((e) => visible(e) && e.getBoundingClientRect().right > W + 2 && getComputedStyle(e).position !== 'fixed').slice(0, 4).forEach((e) => out.desborde.push(nombre(e)));
    /* Lo que tapa a e en (x, y), o null si el toque le llega. */
    const quienTapa = (e, r, x, y) => { const t = document.elementFromPoint(x, y); return t && t !== e && !e.contains(t) && !t.contains(e) && getComputedStyle(t).pointerEvents !== 'none' && !seDescubre(e, r, t) ? t : null; };
    const quizas = [];
    for (const e of document.querySelectorAll('button, a[href], [role=button], input:not([type=hidden]), select, textarea')) {
      if (!visible(e)) continue;
      const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
      const enTexto = e.tagName === 'A' && e.closest('p, li, small, span') && !e.closest('nav');
      if (!enTexto && (r.width < 30 || r.height < 30)) out.chicos.push(nombre(e) + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
      /* Solo cuenta la parte que se ve dentro de sus contenedores con scroll: un botón que queda fuera de una franja que se
         desliza (las apps del inicio, #tb-apps) no está tapado, se ve al deslizar (Hub #1539). Si no se ve nada, no se mira. */
      const v = aLaVista(e, r); if (!v) continue;
      const x = Math.min(W - 1, Math.max(0, (v.left + v.right) / 2)), y = Math.min(H - 1, Math.max(0, (v.top + v.bottom) / 2)), t = quienTapa(e, r, x, y);
      if (tapados && t) quizas.push({ e, r, x, y, t, que: nombre(e) + ' (lo tapa ' + nombre(t) + ')' });
    }
    for (const i of document.images) if (i.complete && i.naturalWidth === 0 && visible(i) && i.src) out.imagenes.push(i.src);
    for (const e of document.querySelectorAll('button, h1, h2, h3, h4, .btn')) {
      if (!visible(e)) continue; const s = getComputedStyle(e);
      if (e.scrollWidth > e.clientWidth + 2 && s.overflow !== 'visible' && s.textOverflow !== 'ellipsis' && !s.webkitLineClamp) out.cortados.push(nombre(e));
    }
    /* Lo que está en órbita (las lunas del organigrama vivo, js/alma-organigrama.js) pasa por detrás de su planeta a
       propósito y sale en un momento: lo que se movió un tercio de segundo después no está tapado (Hub #1653). */
    const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const donde = (q) => q.e.getBoundingClientRect();
    /* Lo que un botón tapado puede tener para que se le dé un rato antes de avisar (Hub #1856), y nada más:
       · una capa bajada (bajas > 0): mientras algo vuela, la física tiene su capa debajo de la escena de la roca a propósito
         (capaVuelo) y en una máquina lenta eso pasa de los 8 s de asentada(). Hasta 15 s, mientras siga bajada.
       · que se esté desvaneciendo lo que tapa, o el botón mismo (las esferas Comunidad y Esencia al irse la órbita). Hasta 3 s.
       Lo que tapa algo opaco y quieto se avisa siempre, aunque después se quite solo. Lo prueba .github/bots-tapados.js. */
    const vuelan = () => { try { return !!window.AlmaFisica && window.AlmaFisica.estado().bajas > 0; } catch (e) { return false; } };
    const seDesvanece = (e) => {
      for (let x = e; x && x.nodeType === 1; x = x.parentElement) {
        if (+getComputedStyle(x).opacity < .99) return true;
        if (x.getAnimations().some((a) => a.playState === 'running' && a.effect.getComputedTiming().endTime !== Infinity && a.effect.getKeyframes().some((k) => 'opacity' in k))) return true;
      }
      return false;
    };
    const conExcusa = (e, t) => vuelan() || seDesvanece(t) || seDesvanece(e);
    for (const q of quizas) q.excusa = conExcusa(q.e, q.t);
    if (quizas.length) await espera(350);
    let siguen = quizas.filter((q) => { const n = donde(q); return Math.abs(n.left - q.r.left) < 1 && Math.abs(n.top - q.r.top) < 1; });
    for (const q of siguen) if (!q.excusa) out.tapados.push(q.que);
    siguen = siguen.filter((q) => q.excusa);
    for (let i = 0; siguen.length; i++) {
      siguen = siguen.filter((q) => {
        const n = donde(q), t = visible(q.e) ? quienTapa(q.e, n, q.x + n.left - q.r.left, q.y + n.top - q.r.top) : null;
        if (!t) return false;                                                       // ya le llega el toque, o ya no se ve
        if (conExcusa(q.e, t) && i < (vuelan() ? 30 : 6)) return true;              // todavía: se vuelve a mirar
        out.tapados.push(q.que); return false;
      });
      if (siguen.length) await espera(500);
    }
    out.vacia = !document.body || (document.body.innerText.trim().length < 2 && !document.querySelector('canvas, svg, img, video'));
    out.tapados = out.tapados.slice(0, 6); out.chicos = out.chicos.slice(0, 6); out.cortados = out.cortados.slice(0, 6);
    return out;
  }, tapados);
}
