/* La pieza que mueve todos los caminos de alma/guia.html. Lo elegido se guarda solo en este aparato (localStorage) y no sale de él.
   Sin sesión para «Una estancia», «Ser socio» y «Unas gafas»; «Conocer Alma» carga la sesión solo al entrar ahí (VIVO).
   Decisión 239 (docs/decisiones/239-paginas-que-te-guian.md) */
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* Lo que Alma ya ve de verdad: la app cuenta fotos y archivos (Puente «ordenar», solo números) y el Hub, los correos (solo al principal). */
const VIVO = (() => {
  const APP = !!(window.webkit && webkit.messageHandlers && webkit.messageHandlers.alma);
  const e = { listo: false, ses: false, app: APP, ord: null, correos: null };
  let avisa = null, llama = null;
  const nativa = m => { if (window.top !== window) return; try { webkit.messageHandlers.alma.postMessage(Object.assign({ accion: 'ordenar' }, m)); } catch (x) {} };
  const pide = () => APP && nativa({ que: 'estado' });
  window.AlmaOrdenar = { evento: x => { if (x && x.tipo === 'estado') { e.ord = x; llama && llama(); avisa && avisa(); } } };
  const trae = src => new Promise(si => { const n = document.createElement('script'); n.src = src; n.onload = n.onerror = si; document.head.append(n); });
  const carga = async () => {
    if (e.listo) return pide(); e.listo = true;
    await trae('https://hub.spacioam.com/js/sa-sesion.js'); await trae('../js/sa-auth-client.js?v=2026-12-31-cierre'); await trae('../js/alma-client.js?v=2026-12-28-chats');
    let s = null; try { s = SAAuth.session(); } catch (x) {}
    e.ses = !!s; if (!s) return;
    const tope = new Promise(si => setTimeout(si, 3500));
    const ord = APP ? new Promise(si => { llama = si; pide(); }) : 0;
    const cor = (async () => {
      const d = window.ALMA && ALMA.destino ? ALMA.destino() : null; if (!d || !d.url) return;
      try { const j = await (await fetch(d.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, cache: 'no-store', body: JSON.stringify({ hub: 1, action: 'archivosOrbita', que: 'correos', token: d.token, session: s }) })).json(); if (j && j.ok) e.correos = j.correos || null; } catch (x) {}
    })();
    await Promise.race([Promise.all([ord, cor]), tope]);
  };
  const mil = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0'), num = (n, u, v) => n === 1 ? 'Una ' + u : mil(n) + ' ' + v;
  const ve = () => { const f = e.ord && e.ord.fotos; return !!f && (f.permiso === 'si' || f.permiso === 'limitado'); };
  /* Cada paso según lo que hay ahora: q, p y, si hay algo que hacer, el botón (t) y a dónde va (que: la app · url: una página) */
  const enIphone = c => ({ q: `${c} las ordeno en el iPhone.`, p: 'Abre Alma en tu iPhone, vuelve aquí y seguimos.' });
  const paso = {
    correo: () => { const c = e.correos || {}; return c.apagado ? { q: 'El resumen de tu correo está apagado.', p: 'Se enciende en Correos. Te digo solo lo que espera una respuesta tuya.', t: 'Encenderlo', url: 'correos.html' }
      : c.responder ? { q: num(c.responder, 'persona espera tu respuesta.', 'correos esperan tu respuesta.').replace('Una persona espera', 'Un correo espera'), p: 'Los demás pueden esperar.', t: 'Verlos', url: 'correos.html' } : { q: 'Tu correo está al día.', p: 'Nadie espera una respuesta tuya.' }; },
    fotos: () => { const o = e.ord, f = o && o.fotos; if (!f) return enIphone('Tus fotos'); return f.permiso === 'sinPreguntar' ? { q: 'Todavía no veo tus fotos.', p: 'Las ordeno en tu teléfono, sin sacarlas de ahí. Nunca borro nada.', t: 'Dar acceso y ordenar', que: 'fotos' }
      : f.permiso === 'no' ? { q: 'No tengo permiso para ver tus fotos.', p: 'Se enciende en Ajustes del iPhone, en Alma, Fotos.' } : f.nuevas > 0 ? { q: num(f.nuevas, 'foto por ordenar.', 'fotos por ordenar.'), p: 'Las pongo en álbumes, sin sacarlas de tu teléfono. Nunca borro nada.', t: 'Ordenarlas ahora', que: 'fotos' } : { q: 'Tus fotos están en orden.', p: 'No hay nada que hacer aquí.' }; },
    archivos: () => { const o = e.ord, a = o && o.archivos; if (!a) return { q: 'Tus archivos los ordeno en el iPhone.', p: 'Abre Alma en tu iPhone, vuelve aquí y seguimos.' }; return !a.carpeta ? { q: 'Todavía no sé dónde están tus archivos.', p: 'Elige la carpeta y te digo cuántos hay sueltos.', t: 'Elegir carpeta', que: 'carpeta' }
      : a.nuevos > 0 ? { q: num(a.nuevos, 'archivo suelto.', 'archivos sueltos.').replace('Una archivo', 'Un archivo'), p: 'Los pongo en su carpeta. Nunca borro nada.', t: 'Ordenarlos ahora', que: 'archivos' } : { q: 'Tus archivos están en orden.', p: 'No hay nada que hacer aquí.' }; },
  };
  const falta = () => [e.correos && e.correos.apagado && 'tu correo', !ve() && 'tus fotos', !(e.ord && e.ord.archivos && e.ord.archivos.carpeta) && 'tus archivos'].filter(Boolean);
  addEventListener('visibilitychange', () => { if (!document.hidden && e.ses) pide(); });
  /* Volver con el botón de atrás: se mira otra vez quién está y qué hay */
  addEventListener('pageshow', x => { if (x.persisted) { e.listo = e.ses = false; e.ord = e.correos = null; } });
  return { e, carga, paso, falta, nativa, pide, al: f => { avisa = f; } };
})();

{
  const $ = i => document.getElementById(i), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const CLAVE = 'alma_guia', img = f => { f = /^[a-z]{3,12}$/.test(f) ? f : 'ciudad'; return /^(negro|caoba)$/.test(f) ? `url(../assets/alma/guia/${f}${innerWidth < 700 ? '-t' : ''}.jpg)` : `url(../assets/alma/fotos/${f}.jpg)`; }, espera = ms => new Promise(r => setTimeout(r, ms));
  const lee = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || null; } catch (e) { return null; } };
  const guarda = () => { try { s.f ? localStorage.setItem(CLAVE, JSON.stringify(s)) : localStorage.removeItem(CLAVE); } catch (e) { } };
  let s = { f: '', i: 0, a: {}, fo: {}, no: [] }, ocupado = false, ahora = '';

  /* pasos del camino: en «Conocer Alma» el orden sale de lo que mas le pesa a la persona */
  const pasos = () => { const c = CAMINOS[s.f], e = VIVO.e, o = c.orden && c.orden(s.a, e); const l = o ? [c.pasos[0], ...(o.length ? o.map(k => c.pasos.find(p => p.id === k)) : c.pasos.slice(1))] : c.pasos, v = x => typeof x === 'function' ? x(s.a, e) : x; return l.map(p => p.tipo === 'vivo' ? { ...p, ...VIVO.paso[p.id]() } : { ...p, q: v(p.q), op: v(p.op) }); };

  function fondo(f, de) {
    if (f === ahora) return; ahora = f;
    const n = document.createElement('i'); n.style.setProperty('--f', img(f));
    if (de && !quieto) {
      const r = de.getBoundingClientRect(), v = { ct: r.top, cr: innerWidth - r.right, cb: innerHeight - r.bottom, cl: r.left, rr: Math.min(r.width, r.height) / 2 };
      for (const k in v) n.style.setProperty('--' + k, Math.max(0, v[k]) + 'px');
      n.className = 'abre';
    } else n.style.animation = 'aparece .7s both';
    $('fondo').append(n);
    setTimeout(() => { while ($('fondo').firstChild !== n && n.parentNode) $('fondo').firstChild.remove(); }, 1100);
  }

  const roca = '<img class="roca" data-roca-quieta="" src="../assets/alma/guia/roca.svg" alt="Alma">';
  let antes = [];
  /* El titulo se queda y solo cambian las palabras nuevas */
  const titulo = q => { const w = q.split(' '); let i = 0; while (i < w.length - 1 && w[i] === antes[i]) i++; antes = w; return `<h1>${w.map((x, k) => `<span class="${k < i ? 'queda' : 'nueva'}" style="--i:${Math.max(0, k - i)}">${esc(x)}${k < w.length - 1 ? ' ' : ''}</span>`).join('')}</h1>`; };
  const prox = q => { const w = q.split(' '), h = $('escena').querySelectorAll('h1 span'); let i = 0; while (i < w.length - 1 && i < h.length && w[i] === h[i].textContent.trim()) h[i++].classList.add('queda'); };
  const arco = (n, k) => n > 2 ? Math.round(Math.pow(Math.abs(k - (n - 1) / 2) / ((n - 1) / 2), 2) * 20) : 0;
  const burbujas = (op, clase = '') => `<div class="op fotos ${clase}">${op.map(([f, t], k) => `<button data-v="${k}" style="--i:${k + 2};--y:${arco(op.length, k)}px"><i style="--f:${img(f)}"></i>${esc(t)}</button>`).join('')}</div>`;
  const pild = (t, k, c = '', mas = '') => `<button class="pild ${c}" data-v="${k}" style="--i:${(+k || 0) + 2}" ${mas}>${esc(t)}</button>`;

  async function cambia(html, q, de) {
    const v = $('escena').firstElementChild;
    if (v) { prox(q); v.classList.add('sale'); de && de.classList.add('eleg'); await espera(quieto ? 0 : 300); }
    $('escena').innerHTML = `<div class="p">${html}</div>`;
  }
  function rastro() {
    $('atras').hidden = !s.f;
    const l = s.f ? pasos().slice(0, s.i).filter((p, k, t) => s.fo[p.id] && (!k || s.fo[p.id] !== s.fo[t[k - 1].id])) : [];
    $('rastro').innerHTML = l.map(p => `<button data-i="${p.id}" aria-label="Cambiar: ${esc(s.a[p.id] || p.q)}"><i style="--f:${img(s.fo[p.id])}"></i></button>`).join('');
  }

  /* ---------- pantallas ---------- */
  async function inicio(de) {
    s = { f: '', i: 0, a: {}, fo: {}, no: [] }; guarda(); fondo('ciudad', de); rastro();
    const q = '¿Qué te trae por aquí?';
    await cambia(roca + titulo(q) + burbujas(Object.values(CAMINOS).map(c => [c.foto, c.nombre])) +
      `<form id="busca" class="pild" style="--i:7"><input id="pide" placeholder="Pídele una página a Alma" aria-label="Pídele una página a Alma" enterkeyhint="search" autocomplete="off"><button aria-label="Buscar"><svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button></form>`, q);
    Object.keys(CAMINOS).forEach((k, n) => $('escena').querySelector(`[data-v="${n}"]`).onclick = e => entra(k, e.currentTarget));
    $('busca').onsubmit = e => { e.preventDefault(); $('pide').blur(); busca($('pide').value); };
    $('pide').onfocus = () => Muro.prepara($('muro'));
  }
  const nuevo = k => ({ f: k, i: 0, a: {}, fo: {}, no: [] });
  /* «Conocer Alma» primero mira lo que hay; sin sesión, la puerta es el inicio */
  const mira = async (k, el) => {
    if (!CAMINOS[k].vivo) return true;
    if (!VIVO.e.listo) { fondo(CAMINOS[k].foto, el && (el.querySelector('i') || el)); await cambia(roca + titulo('Miro lo que ya tienes.'), 'Miro lo que ya tienes.', el); }
    await VIVO.carga(); if (VIVO.e.ses) return true;
    s = nuevo(k); rastro(); const q = 'Entra y seguimos juntos.';
    await cambia(roca + titulo(q) + `<p>Con tu cuenta puedo ver qué te falta y decírtelo aquí.</p><div class="op"><a class="pild si" style="--i:4" href="inicio.html">Entrar</a>${pild('Volver', 'ini')}</div>`, q);
    $('escena').onclick = e => { if (e.target.closest('[data-v=ini]')) una(() => inicio(e.target)); }; return false;
  };
  const entra = (k, el) => una(async () => { if (!await mira(k, el)) return; s = nuevo(k); await paso(CAMINOS[k].vivo ? null : el, CAMINOS[k].foto); });
  VIVO.al(() => { const p = s.f && !ocupado && pasos()[s.i], h = p && p.tipo === 'vivo' && $('escena').querySelector('h1'); if (h && h.textContent !== p.q) una(() => paso()); });
  const una = async f => { if (ocupado) return; ocupado = true; try { await f(); } finally { ocupado = false; } };

  async function paso(de, foto) {
    guarda(); rastro();
    const l = pasos(), p = l[s.i];
    if (!p) return fin(de);
    fondo(foto || p.foto || ahora, de && (de.querySelector('i') || de));
    let h = roca + titulo(p.q);
    if (p.tipo === 'fotos') h += burbujas(p.op, p.grande ? 'grande' : '');
    if (p.tipo === 'pild') h += `<div class="op">${p.op.map((t, k) => pild(t, k)).join('')}${p.luego ? pild('Ahora no', 'no') : ''}</div>`;
    if (p.tipo === 'multi') h += `<div class="op">${p.op.map((t, k) => pild(t, k, '', 'aria-pressed="false"')).join('')}</div><div class="op" style="margin-top:22px">${pild('Seguir', 'ok', 'si')}</div>`;
    if (p.tipo === 'num') h += `<div class="op"><div class="cuenta">${pild('−', 'menos', '', 'aria-label="Uno menos"')}<b>${+s.a[p.id] || p.ini}</b>${pild('+', 'mas', '', 'aria-label="Uno más"')}</div>${pild('Somos estos', 'ok', 'si')}</div>`;
    if (p.tipo === 'vivo') { h += `<p>${esc(p.p)}</p><div class="op">${p.t ? pild(p.t, 'haz', 'si') + pild('Ahora no', 'no') : pild('Seguir', 'sigue', 'si')}</div>`; VIVO.pide(); }
    await cambia(h, p.q, de);
    $('escena').onclick = e => { const b = e.target.closest('[data-v]'); if (b && !b.closest('.sale')) una(() => responde(p, b)); };
  }
  async function responde(p, b) {
    const v = b.dataset.v, sigue = (r, f) => { s.a[p.id] = r; s.fo[p.id] = f || ahora; s.i++; return paso(b, f); };
    if (v === 'no') { s.no.push(p.id); s.i++; return paso(b); }
    if (p.tipo === 'fotos') return sigue(p.op[v][1], p.op[v][0]);
    if (p.tipo === 'pild') { if (p.id === 'ritmo') { const r = VIVO.e.ord.ritmos.find(x => x.t === p.op[v]); if (r) VIVO.nativa({ que: 'ritmo', ritmo: r.k }); } return sigue(p.op[v]); }
    if (p.tipo === 'multi') { if (v !== 'ok') return b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); return sigue([...$('escena').querySelectorAll('[aria-pressed=true]')].map(x => x.textContent)); }
    if (p.tipo === 'num') { const c = $('escena').querySelector('b'), n = +c.textContent; if (v === 'ok') return sigue(n); c.textContent = Math.min(p.max, Math.max(p.min, n + (v === 'mas' ? 1 : -1))); return; }
    /* lo que Alma puede hacer: la app abre su hoja y, al volver, el paso se pinta otra vez con lo que cambió; una página se abre y aquí queda guardado */
    if (v === 'haz') { if (p.url) { s.fo[p.id] = ahora; s.i++; guarda(); location.href = p.url; } else VIVO.nativa({ que: p.que }); return; }
    if (v === 'sigue') return sigue('Listo');
  }
  async function fin(de) {
    const c = CAMINOS[s.f], r = c.fin(s.a, s.no, VIVO.e);
    fondo(r.foto, de && (de.querySelector('i') || de));
    await cambia(roca + titulo(r.q) + `<p>${esc(r.p)}</p><div class="op"><a class="pild si" style="--i:4" href="${esc(r.si[1])}">${esc(r.si[0])}</a>${r.copia ? pild('Copiar el mensaje', 'copia') : ''}${pild('Empezar de nuevo', 'ini')}</div>${r.nota ? `<div class="nota">${r.nota}</div>` : ''}`, r.q, de);
    $('escena').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; if (b.dataset.v === 'ini') return una(() => inicio(b)); try { navigator.clipboard.writeText(r.copia).then(() => { b.textContent = 'Copiado'; }, () => {}); } catch (x) {} };
  }

  /* ---------- volver: nadie empieza dos veces ---------- */
  const TEMA = { uso: 'por dónde las usarías', hace: 'por lo primero que harías', color: 'por el color', grad: 'por tu graduación', extra: 'por lo que llevas con ellas', plan: 'por tu plan', son: 'por cuántos vienen', falta: 'por lo que no puede faltar', cuando: 'por la fecha', tiene: 'por lo que tienes', duda: 'por lo que te preocupa', como: 'por cómo seguir', pesa: 'por lo que te quita tiempo', correo: 'por tu correo', fotos: 'por tus fotos', archivos: 'por tus archivos', ritmo: 'por cada cuánto ordeno' };
  async function vuelve(g) {
    if (!await mira(g.f)) return;
    s = g; const l = pasos(), fin = !l[s.i], falta = s.no[0];
    if (fin && falta) s.i = l.findIndex(p => p.id === falta), s.no = s.no.filter(x => x !== falta);
    const p = l[s.i], q = p ? `Íbamos ${TEMA[p.id]}.` : 'Ya lo tenías listo.', f = Object.values(s.fo).pop() || CAMINOS[s.f].foto;
    fondo(f); rastro();
    await cambia(roca + titulo(q) + `<div class="op">${pild(p ? 'Seguir' : 'Verlo', 'sigue', 'si')}${pild('Empezar de nuevo', 'ini')}</div>`, q);
    $('escena').onclick = e => { const b = e.target.closest('[data-v]'); if (b) una(() => b.dataset.v === 'ini' ? inicio(b) : paso(b)); };
  }
  $('atras').onclick = () => una(async () => { if (!s.i) return inicio(); s.i--; const p = pasos()[s.i]; s.no = s.no.filter(x => x !== p.id); await paso(null, p.foto || (s.i ? s.fo[pasos()[s.i - 1].id] : CAMINOS[s.f].foto)); });
  $('rastro').onclick = e => { const b = e.target.closest('button'); if (b) una(async () => { s.i = pasos().findIndex(p => p.id === b.dataset.i); await paso(null, s.i ? s.fo[pasos()[s.i - 1].id] : CAMINOS[s.f].foto); }); };

  /* ---------- pidele una pagina ---------- */
  const busca = t => una(async () => {
    const p = AlmaPaginas.halla(t);
    if (!p) { $('pide').value = ''; $('pide').placeholder = t.trim() ? 'No la encontré. Prueba «gafas» o «chats»' : 'Escribe «gafas», «chats» o «series»'; return; }
    const tel = innerWidth < 700, listo = !quieto && await Muro.prepara($('muro'));
    if (listo) {
      const v = $('escena').firstElementChild; v && v.classList.add('sale'); $('muro').classList.add('va');
      const alto = p.ir ? 1.06 : tel ? Math.max(1, innerWidth * 2 / innerHeight) : 1.06;
      await Muro.vuela(p.c, alto);
    }
    if (p.ir) { if (await mira(p.ir)) { s = nuevo(p.ir); await paso(null, p.foto); } await espera(420); $('muro').classList.remove('va'); }
    else location[desde ? 'replace' : 'assign'](p.url);
  });
  addEventListener('pageshow', e => { if (e.persisted) { $('muro').classList.remove('va'); abre(); } });   // «atrás» sigue donde estaba, nunca de cero

  /* ---------- entrada: cada pagina se abre directo con su nombre (#gafas) ---------- */
  const pedida = new URLSearchParams(location.search).get('pide') || '', desde = !!AlmaPaginas.halla(pedida);
  const abre = () => {
    const hay = k => Object.prototype.hasOwnProperty.call(CAMINOS, k), h = location.hash.slice(1), g = lee(), bien = g && hay(g.f) && g.i >= 0 && g.a && g.fo && Array.isArray(g.no);
    if (hay(h) && !(bien && g.f === h && g.i)) return entra(h);
    return una(() => bien && g.i ? vuelve(g) : inicio());
  };
  addEventListener('hashchange', abre); desde ? busca(pedida) : abre();
  window.Guia = { busca, estado: () => s };
}
