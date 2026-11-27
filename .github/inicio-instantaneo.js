/* Prueba con dobles de «el inicio del Hub se siente instantáneo» (js/hub-bento.js, index.html, alma/inicio.html,
   apps-script/inicio.js), sin navegador ni Google.
   27-nov-2026: Juan eligió C («se ve lo de la última vez apenas atenuado, con un destello y "actualizando", hasta que llega
   lo nuevo»; sin nada guardado, el esqueleto B). Medido antes en el teléfono: primer pintado a 2,4 s y la banda «Tu día» a
   7,5 s, empujando ~620 px. Las causas: la banda esperaba el primer tic de un reloj de 1 s para pedir sus datos, esperaba
   a la más lenta de 3 llamadas (Promise.all), no tenía lugar reservado ni copia, y el esqueleto salía solo cuando React ya
   había pintado. Revisa que:
   1. la banda pide sus datos al cargar (o al estar ALMA), sin que corra ningún reloj, y en UNA llamada (acción «inicio»);
   2. desde el montaje están la banda y sus cajas (esqueleto B sin copia; la copia C atenuada, con «actualizando», si la
      hay) y ninguna de esas cajas es botón; lo fresco sí;
   3. cada tarjeta se pinta al llegar su dato (con el Apps Script viejo, las 3 sueltas: Pendientes llega y las demás
      siguen esperando);
   4. la copia guarda SOLO números, la hora de la agenda, familia, nombres de áreas y el título de un PR (la lista cerrada
      de js/sa-copia.js): nunca el título de la agenda, de un pendiente que no es PR (Alma, Claude, el registro de
      proyectos), un aviso, una conversación ni otro campo; va en sa_foto:hub:<versión>:<correo>:bento, vence a las 24 h y
      la de otra persona se borra;
   5. index.html: el cascarón está fuera de la plantilla (x-dc) y antes de ella van js/alma-client.js y js/hub-bento.js
      (sin defer); la banda no entra con animación; el encabezado tiene alto fijo;
   6. alma/inicio.html pide las tres cosas en «inicio» y nunca dos pedidos iguales a la vez; el Apps Script tiene la
      acción y la cuenta como lectura;
   7. la copia de la app de Alma (sa_foto:alma:*) pasa por la MISMA lista cerrada (js/sa-copia.js): ni títulos de
      pendientes que no son PR, ni avisos, ni conversaciones, ni proyectos, ni la agenda; sa-nav pinta lo que falta como
      raya del esqueleto y la copia no es botón (revisión de seguridad del PR #1119, 27-nov-2026);
   8. cerrar sesión en cualquiera de las dos borra las copias de las dos (una sola función: SASesion.borrarCopias).
   Todos los nombres de personas de esta prueba son INVENTADOS (no son huéspedes reales): sirven para ver que no se guardan.
   node .github/inicio-instantaneo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const BENTO = fs.readFileSync(path.join(RAIZ, 'js', 'hub-bento.js'), 'utf8');
const HUB = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
const INI = fs.readFileSync(path.join(RAIZ, 'alma', 'inicio.html'), 'utf8');
const COPIA = fs.readFileSync(path.join(RAIZ, 'js', 'sa-copia.js'), 'utf8');
const SESION = fs.readFileSync(path.join(RAIZ, 'js', 'sa-sesion.js'), 'utf8');
const NAV = fs.readFileSync(path.join(RAIZ, 'js', 'sa-nav.js'), 'utf8');
const COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
const calma = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); };

/* ── Un DOM de mentira, lo justo para js/hub-bento.js ── */
function dom() {
  const todos = [];
  class Nodo {
    constructor(tag) { this.tagName = String(tag).toUpperCase(); this.childNodes = []; this.parentNode = null; this.attrs = {}; this.style = {}; this._cls = new Set(); this.offsetHeight = 120; todos.push(this); }
    get className() { return [...this._cls].join(' '); }
    set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
    get classList() { const s = this._cls; return { add: (...c) => c.forEach((x) => s.add(x)), remove: (...c) => c.forEach((x) => s.delete(x)), contains: (c) => s.has(c), toggle: (c, f) => { const on = f === undefined ? !s.has(c) : !!f; if (on) s.add(c); else s.delete(c); return on; } }; }
    get id() { return this.attrs.id || ''; } set id(v) { this.attrs.id = v; }
    get hidden() { return 'hidden' in this.attrs; } set hidden(v) { if (v) this.attrs.hidden = ''; else delete this.attrs.hidden; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } hasAttribute(k) { return k in this.attrs; } removeAttribute(k) { delete this.attrs[k]; }
    get children() { return this.childNodes.filter((x) => x.tagName !== '#TEXT'); }
    get firstChild() { return this.childNodes[0] || null; }
    get previousSibling() { const p = this.parentNode; if (!p) return null; const i = p.childNodes.indexOf(this); return i > 0 ? p.childNodes[i - 1] : null; }
    get nextSibling() { const p = this.parentNode; if (!p) return null; const i = p.childNodes.indexOf(this); return p.childNodes[i + 1] || null; }
    appendChild(n) { return this.insertBefore(n, null); }
    insertBefore(n, ref) { if (n.parentNode) n.remove(); const i = ref ? this.childNodes.indexOf(ref) : -1; if (i < 0) this.childNodes.push(n); else this.childNodes.splice(i, 0, n); n.parentNode = this; return n; }
    replaceChild(n, viejo) { this.insertBefore(n, viejo); viejo.remove(); return viejo; }
    replaceWith(n) { const p = this.parentNode; if (p) p.replaceChild(n, this); }
    remove() { const p = this.parentNode; if (p) { p.childNodes.splice(p.childNodes.indexOf(this), 1); this.parentNode = null; } }
    get textContent() { return this.tagName === '#TEXT' ? this._t : this.childNodes.map((x) => x.textContent).join(''); }
    set textContent(v) { if (this.tagName === '#TEXT') { this._t = String(v); return; } this.childNodes.forEach((x) => { x.parentNode = null; }); this.childNodes = []; if (v !== '' && v != null) { const t = new Nodo('#text'); t._t = String(v); this.appendChild(t); } }
    set innerHTML(v) { this.textContent = ''; this._html = String(v); } get innerHTML() { return this._html || ''; }
    closest(sel) { for (let x = this; x; x = x.parentNode) if (x.tagName && x.tagName.toLowerCase() === sel) return x; return null; }
    todos() { const out = []; const ir = (n) => n.childNodes.forEach((c) => { out.push(c); ir(c); }); ir(this); return out; }
    addEventListener() {}
  }
  const html = new Nodo('html'), head = new Nodo('head'), body = new Nodo('body'); html.appendChild(head); html.appendChild(body);
  const oyentes = {};
  const document = {
    documentElement: Object.assign(html, { clientWidth: 390 }), head, body, cookie: '', visibilityState: 'visible', activeElement: null,
    createElement: (t) => new Nodo(t), createTextNode: (t) => { const n = new Nodo('#text'); n._t = String(t); return n; },
    getElementById: (id) => html.todos().find((n) => n.attrs && n.attrs.id === id) || null,
    querySelector: () => null, querySelectorAll: () => [],
    addEventListener: (t, f) => { (oyentes[t] = oyentes[t] || []).push(f); }, disparar: (t) => (oyentes[t] || []).forEach((f) => f({ type: t }))
  };
  return { document, Nodo, html, body };
}
function almacen(inicial) {
  const s = {};
  Object.defineProperties(s, {
    getItem: { value: (k) => (Object.prototype.hasOwnProperty.call(s, k) ? s[k] : null) }, setItem: { value: (k, v) => { s[k] = String(v); } },
    removeItem: { value: (k) => { delete s[k]; } }
  });
  Object.assign(s, inicial || {});
  return s;
}
const SES = Buffer.from(JSON.stringify({ email: 'juan@ejemplo.com', nombre: 'Juan Prueba', rol: 'admin', exp: Date.now() + 864e5 })).toString('base64');
/* Carga hub-bento.js con un cascarón (#sa-casc-bento) y un ALMA de mentira. */
function abrir({ alma, conAlma = true, ls, sinCascaron } = {}) {
  const D = dom(), relojes = [], cuadros = [], obs = [];
  if (!sinCascaron) { const c = new D.Nodo('div'); c.id = 'sa-casc'; c.hidden = true; c.setAttribute('data-listo', '1'); const b = new D.Nodo('div'); b.id = 'sa-casc-bento'; c.appendChild(b); D.body.appendChild(c); }
  const w = {
    document: D.document, localStorage: almacen(Object.assign({ sa_session: SES }, ls || {})), atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    matchMedia: () => ({ matches: false }), innerWidth: 390, location: { href: '' },
    setInterval: (f) => { relojes.push(f); return relojes.length; }, setTimeout: (f) => { relojes.push(f); return relojes.length; },
    requestAnimationFrame: (f) => { cuadros.push(f); return cuadros.length; },
    MutationObserver: class { constructor(f) { this.f = f; obs.push(this); } observe() {} disconnect() {} },
    Promise, JSON, Date, Math, Object, String, Array, Number, isFinite, encodeURIComponent, decodeURIComponent, escape, unescape, console
  };
  w.window = w;
  if (conAlma) w.ALMA = alma;
  vm.createContext(w);
  vm.runInContext(COPIA, w, { filename: 'sa-copia.js' });   // index.html lo carga justo antes de hub-bento.js
  vm.runInContext(BENTO, w, { filename: 'hub-bento.js' });
  const banda = () => D.html.todos().find((n) => n._cls && n._cls.has('hb'));
  const cartas = () => { const b = banda(); return b ? b.firstChild.children.filter((x) => !x._cls.has('hb-foto')) : []; };
  return { w, D, relojes, cuadros, obs, banda, cartas, estado: () => cartas().map((c) => c.getAttribute('data-hb')) };
}
function diferida() { let res; const p = new Promise((r) => { res = r; }); return { p, res }; }
/* NOMBRES INVENTADOS: ninguno es un huésped real. Van en cada lugar donde un texto libre podría traer uno (un pendiente de
   Alma, de Claude, del registro de proyectos, una vigilancia, un aviso, una conversación, un proyecto, la agenda). */
const DATOS = {
  pend: { ok: true, v: 'p1', total: 5, areas: [{ k: 'proposito', n: 'Propósito', total: 5, atencion: 5 }], atencion: [
    { id: 'p-1', titulo: 'Responder a Mariana Quetzal por su llegada', resumen: 'Mariana Quetzal llega a las 3', area: 'proposito', fuente: 'alma', responder: true },
    { id: 'p-2', titulo: 'Unir el cambio de la banda Tu día', area: 'proposito', fuente: 'pr', estado: 'listo', unir: ['https://github.com/x/y/pull/1'] },
    { id: 'p-3', titulo: 'Vigilando: la reseña de Rodrigo Tzunun', area: 'proposito', fuente: 'vigilancia', resolver: true },
    { id: 'p-4', titulo: 'Claudio pregunta por la limpieza de Inés Ajpop', area: 'proposito', fuente: 'claude', estado: 'pregunta', pregunta: 'Inés Ajpop' },
    { id: 'p-5', titulo: 'Proyecto: la mudanza de Óscar Chumil', area: 'proposito', fuente: 'proyecto', proyecto: 'Óscar Chumil', etiqueta: 'Óscar Chumil' }] },
  noti: { ok: true, v: 'n1', areas: [{ k: 'proposito', n: 'Propósito', total: 1 }], items: [{ id: 'n-1', ts: Date.now() - 6e4, area: 'proposito', titulo: 'Llegó el pago de Ximena Batz', texto: 'Ximena Batz pagó', detalle: 'Ximena Batz', proyecto: 'Ximena Batz' }],
    lista: [{ ts: Date.now() - 6e4, texto: 'Ximena Batz pagó' }] },
  areas: { ok: true, v: 'a1', areas: [{ k: 'proposito', n: 'Propósito', d: 'Tu trabajo y lo que construyes', total: 1, proyectos: [{ k: 'proy:1', n: 'La boda de Lucía Xocop', d: 'Lucía Xocop' }], conversaciones: [{ clave: 'c1', titulo: 'Fernanda Cojtí · 4B', texto: 'Fernanda Cojtí escribió', fuente: 'WhatsApp' }] },
    { k: 'relaciones', n: 'Relaciones', proyectos: 1 }],
    cajones: [{ k: 'ideas', n: 'Ideas', d: 'Proyectos en potencia', total: 1, proyectos: [], conversaciones: [{ titulo: 'Idea de Tomás Yax' }] }],
    vida: { agenda: { eventos: [{ dia: 'hoy', h: '10:00', t: 'Llamada con Andrea Sicán (huésped del 4B)' }] }, familia: { lleva: 'Lonchera', casa: 'Lectura', tarde: 'Natación', frase: 'Menos prisa.' } } }
};
const HUESPEDES = ['Mariana', 'Quetzal', 'Rodrigo', 'Tzunun', 'Ximena', 'Batz', 'Fernanda', 'Cojtí', 'Inés', 'Ajpop', 'Óscar', 'Chumil', 'Lucía', 'Xocop', 'Andrea', 'Sicán', 'Tomás', 'Yax'];

(async () => {
  /* ── 1 · Pide al cargar, sin reloj, en UNA llamada ── */
  {
    const llamadas = []; const A = { hasApi: () => true, inicio: (o) => { llamadas.push(o); return diferida().p; }, pendientes: () => { llamadas.push('pendientes'); return diferida().p; } };
    const x = abrir({ alma: A });
    ok(llamadas.length === 1 && llamadas[0] && llamadas[0].areas === 'resumen', '1 · con ALMA a mano, la banda pide «inicio» al cargar, antes de que corra ningún reloj (y una sola vez)');
    const y = abrir({ alma: A, conAlma: false }); llamadas.length = 0; y.w.ALMA = A; y.D.document.disparar('DOMContentLoaded');
    ok(llamadas.length === 1, '1 · si ALMA llega después, pide al terminar de leer la página (DOMContentLoaded), no al tic del reloj');
    ok(!/Promise\.all\(\[uno\(/.test(BENTO) && !/setInterval\([^)]*\{[^}]*if \(r && \(!H\.datos/.test(BENTO), '1 · ya no espera a la más lenta de 3 llamadas ni al primer tic del setInterval');
  }
  /* ── 2 · Lugar reservado: esqueleto sin copia, copia con «actualizando»; solo lo fresco es botón ── */
  {
    const d = diferida(), A = { hasApi: () => true, inicio: () => d.p };
    const x = abrir({ alma: A });
    ok(x.banda() && x.estado().join() === 'esq,esq,esq,esq,esq', '2 · sin copia, la banda y sus 5 cajas están desde el montaje, en esqueleto (B): ' + x.estado().join());
    ok(x.cartas().every((c) => !c.getAttribute('role')), '2 · ninguna caja del esqueleto es botón');
    ok(!x.D.document.getElementById('sa-casc').hidden, '2 · el cascarón se destapa junto con su banda');
    d.res({ ok: true, pend: DATOS.pend, noti: DATOS.noti, areas: DATOS.areas }); await calma();
    ok(x.estado().every((e) => e === 'fresco') && x.cartas()[0].getAttribute('role') === 'button', '2 · al llegar lo nuevo, las tarjetas frescas sí son botón');
    x.cuadros.splice(0).forEach((f) => f());
    const k = 'sa_foto:hub:1:juan@ejemplo.com:bento', g = x.w.localStorage.getItem(k);
    ok(!!g, '2 · lo fresco se guarda como copia en sa_foto:hub:1:<correo>:bento');
    const z = abrir({ alma: { hasApi: () => true, inicio: () => diferida().p }, ls: { [k]: g } });
    ok(z.estado().join() === 'copia,copia,copia,copia,copia', '2 · con copia, al abrir se pinta la copia de la última vez: ' + z.estado().join());
    const c0 = z.cartas()[0];
    ok(c0._cls.has('hb-copia') && !c0.getAttribute('role') && /actualizando/.test(c0.textContent), '2 · la copia va atenuada, con «actualizando» y sin ser botón');
    ok(c0.style.minHeight === '120px', '2 · cada tarjeta de la copia guarda su alto (nada salta)');
    const viejo = JSON.parse(g); viejo.t = Date.now() - 25 * 3600e3;
    const v = abrir({ alma: { hasApi: () => true, inicio: () => diferida().p }, ls: { [k]: JSON.stringify(viejo), 'sa_foto:hub:1:otra@ejemplo.com:bento': g } });
    ok(v.estado().every((e) => e === 'esq'), '2 · la copia de más de 24 h no se usa');
    ok(v.w.localStorage.getItem('sa_foto:hub:1:otra@ejemplo.com:bento') === null, '2 · la copia de otra persona en el teléfono se borra');
  }
  /* ── 3 · Cada tarjeta al llegar su dato (Apps Script sin «inicio»: las 3 sueltas) ── */
  {
    const p = diferida(), n = diferida(), a = diferida();
    const A = { hasApi: () => true, inicio: () => Promise.resolve({ ok: false, error: 'Acción desconocida' }), pendientes: () => p.p, notificaciones: () => n.p, areas: () => a.p };
    const x = abrir({ alma: A }); await calma();
    p.res(DATOS.pend); await calma();
    const e = x.estado();
    ok(e[0] === 'fresco' && e.slice(1).every((s) => s === 'esq'), '3 · Pendientes se pinta en cuanto llega, sin esperar a Notificaciones ni a las áreas: ' + e.join());
    a.res(DATOS.areas); await calma();
    ok(x.estado().join() === 'fresco,fresco,fresco,esq,fresco', '3 · las áreas traen Agenda, Familia y Tus áreas; Avisos sigue esperando: ' + x.estado().join());
    n.res({ ok: false, error: 'timeout' }); await calma();
    ok(x.estado().length === 4, '3 · sin red y sin copia, Avisos no se pinta (nada inventado)');
  }
  /* ── 4 · La copia: lista cerrada, sin huéspedes ── */
  {
    const d = diferida(), x = abrir({ alma: { hasApi: () => true, inicio: () => d.p } });
    d.res({ ok: true, pend: DATOS.pend, noti: DATOS.noti, areas: DATOS.areas }); await calma(); x.cuadros.splice(0).forEach((f) => f());
    const g = x.w.localStorage.getItem('sa_foto:hub:1:juan@ejemplo.com:bento') || '';
    const malos = HUESPEDES.filter((h) => g.indexOf(h) >= 0);
    ok(!malos.length, '4 · la copia no guarda ningún nombre de huésped' + (malos.length ? ': ' + malos.join(', ') : ''));
    ok(/Unir el cambio de la banda/.test(g) && /10:00/.test(g) && /Lonchera/.test(g) && /Relaciones/.test(g), '4 · sí guarda el título de un PR, la hora de la agenda, la familia y las áreas');
    ok(!/Claudio pregunta|Proyecto: la mudanza|Llamada con/.test(g), '4 · no guarda el título de la agenda ni el de un pendiente de Claude o del registro de proyectos (texto libre)');
    const c = JSON.parse(g), CLAVES = { v: 1, t: 1, aw: 1, forma: 1, d: 1, alto: 1 };
    ok(Object.keys(c).every((k) => CLAVES[k]) && c.d.avisos && Object.keys(c.d.avisos).join() === 'n', '4 · solo lo de la lista cerrada (de Avisos, solo cuántos)');
    const vis = { pend: { n: 1, filas: [['Propósito', 'Hablar con Mariana', 'alma', { huesped: 'Mariana' }]] }, agenda: undefined, familia: null, avisos: { n: 1, filas: [['', 'Mariana pagó']] }, areas: undefined };
    const cc = JSON.stringify(x.w.HubBento._prueba.copiaArmar(vis, null, {}, 390));
    ok(cc.indexOf('Mariana') < 0, '4 · copiaArmar no deja pasar un pendiente de Alma ni un aviso aunque traigan otros campos');
    const v2 = { pend: { n: 2, filas: [['Propósito', 'Claudio y Mariana', 'claude'], ['Propósito', 'Registro: Mariana', 'proyecto']] }, agenda: { n: 1, filas: [['Hoy 10:00', 'Cena con Mariana']] } };
    const c2 = JSON.stringify(x.w.HubBento._prueba.copiaArmar(v2, null, {}, 390));
    ok(c2.indexOf('Mariana') < 0 && c2.indexOf('Hoy 10:00') >= 0, '4 · copiaArmar no guarda títulos de Claude, del registro de proyectos ni de la agenda (la hora sí)');
    const y = abrir({ alma: { hasApi: () => true, inicio: () => diferida().p }, ls: { 'sa_foto:hub:1:juan@ejemplo.com:bento': g } });
    const ag = y.cartas()[1], pe = y.cartas()[0];
    ok(ag && ag.getAttribute('data-hb') === 'copia' && ag.todos().some((n) => n._cls && n._cls.has('hb-esq')) && /10:00/.test(ag.textContent), '4 · con la copia, la agenda muestra la hora y su título como raya del esqueleto');
    ok(pe && /Unir el cambio/.test(pe.textContent) && pe.todos().filter((n) => n._cls && n._cls.has('hb-esq')).length === 3, '4 · con la copia, Pendientes muestra el título del PR y los demás como raya');
  }
  /* ── 5 · index.html ── */
  {
    const iDc = HUB.indexOf('<x-dc>'), iCasc = HUB.indexOf('<div id="sa-casc"'), iCli = HUB.indexOf('<script src="js/alma-client.js'), iBen = HUB.indexOf('<script src="js/hub-bento.js');
    ok(iCasc > 0 && iCasc < iDc, '5 · el cascarón del inicio está fuera de la plantilla, antes de ella');
    ok(iCli > 0 && iCli < iBen && iBen < iDc && !/hub-bento\.js[^"]*"\s+defer/.test(HUB), '5 · js/alma-client.js y luego js/hub-bento.js (sin defer) van antes de la plantilla');
    ok((HUB.match(/<script src="js\/hub-bento\.js/g) || []).length === 1 && (HUB.match(/<script src="js\/alma-client\.js/g) || []).length === 1, '5 · cada uno se carga una sola vez');
    ok(!/<x-dc[\s>]/.test(HUB.slice(0, iDc)), '5 · nada antes de la plantilla dice «<x-dc>» (ni en un comentario: el runtime busca la primera)');
    const hb = (BENTO.match(/"\.hb\{[^"]*"/) || [''])[0];
    ok(hb && !/animation/.test(hb), '5 · la banda no entra con animación: está en su lugar desde el primer pintado');
    ok(/max-width:1040px; height:62px;/.test(HUB) && /\.cs-cab > div \{ max-width:1040px; height:62px;/.test(HUB), '5 · el encabezado (React y cascarón) tiene alto fijo: la campana no lo hace crecer');
    ok(/html\.sa-casc-fin \.hub-saludo\{ animation:none !important; \}/.test(HUB), '5 · el saludo de React no vuelve a entrar al cambiar el cascarón');
  }
  /* ── 6 · alma/inicio.html y el Apps Script ── */
  {
    ok(/ALMA\.inicio\(\{ areas: "todo" \}\)/.test(INI) && /inicioJunto\("areas"\)/.test(INI), '6 · el inicio de Alma pide áreas, pendientes y notificaciones en «inicio»');
    ok(/if \(VUELA\[que\]\) return VUELA\[que\];/.test(INI), '6 · nunca dos pedidos iguales a la vez (el segundo usa el que va en camino)');
    ok(/case 'inicio': return json_\(inicioApi_\(ses, body\)\);/.test(COD), '6 · el Apps Script tiene la acción «inicio»');
    ok(/inicio: 1/.test(fs.readFileSync(path.join(DIR, 'creator.js'), 'utf8')), '6 · «inicio» cuenta como lectura (creator.js)');
  }
  /* ── 7 · La copia de la app de Alma: la misma lista cerrada (js/sa-copia.js) ── */
  {
    const w = { console }; w.window = w; vm.runInNewContext(COPIA, w, { filename: 'sa-copia.js' });
    const C = w.SACopia, todo = { pend: C.pend(DATOS.pend), noti: C.noti(DATOS.noti), areas: C.areas(DATOS.areas) }, js = JSON.stringify(todo);
    const malos = HUESPEDES.filter((h) => js.indexOf(h) >= 0);
    ok(!malos.length, '7 · la copia de Alma no guarda ningún nombre de una conversación, un aviso, un pendiente que no es PR, un proyecto ni la agenda' + (malos.length ? ': ' + malos.join(', ') : ''));
    ok(/Unir el cambio de la banda/.test(js) && /Propósito/.test(js) && /Ideas/.test(js) && /10:00/.test(js), '7 · sí guarda el título del PR, los nombres de las áreas y los cajones, y la hora de la agenda');
    ok(!/"(id|responder|unir|resolver|hecho|acciones|pregunta|detalle|enlace|etiqueta|proyecto|original|tarjeta)":/.test(js), '7 · ni ids ni botones: con la copia no se decide nada');
    ok(todo.pend.copia && todo.pend.atencion.every((p) => p.copia) && todo.pend.atencion.filter((p) => p.titulo === null).length === 4 && todo.pend.atencion[0].resumen === null, '7 · lo que no se guardó queda en null (la raya) y cada cosa dice que es copia');
    ok(todo.areas.areas[0].np === 1 && todo.areas.areas[0].proyectos.length === 0 && todo.areas.areas[0].conversaciones.length === 0 && todo.noti.items[0].ts > 0, '7 · de las áreas, cuántos proyectos (no cuáles); de los avisos, cuándo');
    const fg = (INI.match(/function fotoGuardar\(que, r\) \{[^\n]*/) || [''])[0];
    ok(/SACopia\[que\]\(r\)/.test(fg) && /datos: c \}/.test(fg) && !/datos: r \}/.test(fg), '7 · alma/inicio.html guarda solo lo que devuelve SACopia (sin ese archivo, nada)');
    ok(/FOTO_V = "sa_foto:alma:2:"/.test(INI) && /\^sa_foto:alma:1:\(areas\|pend\|noti\):/.test(INI), '7 · las fotos completas de antes (versión 1) se borran');
    const iC = INI.indexOf('<script src="../js/sa-copia.js'), iN = INI.indexOf('<script src="../js/sa-nav.js');
    ok(iC > 0 && iC < iN && HUB.indexOf('<script src="js/sa-copia.js') > 0 && HUB.indexOf('<script src="js/sa-copia.js') < HUB.indexOf('<script src="js/hub-bento.js'), '7 · las dos páginas cargan js/sa-copia.js (el Hub antes de hub-bento.js)');
    ok(/function textoORaya\(/.test(NAV) && /textoORaya\(d\.createElement\("b"\), p\.titulo\)/.test(NAV) && /if \(!p\.copia\) t\.onclick/.test(NAV) && /if \(!p\.copia\) pendBotonesUnir/.test(NAV) && /if \(!x\.copia\) c\.onclick/.test(NAV), '7 · sa-nav pinta lo que la copia no trae como raya y la copia no es botón');
    ok(/AR\.copia && AR\.area/.test(INI) && /avisosTodos\(\)\.filter\(function \(a\) \{ return !\(a\.p \|\| a\.x \|\| \{\}\)\.copia; \}\)/.test(INI), '7 · dentro de un área la copia muestra la forma, y Alma no cuenta avisos de la copia');
  }
  /* ── 8 · Cerrar sesión en cualquiera borra las copias de las dos (una sola función) ── */
  {
    const s = almacen({ sa_auth: 'x', 'sa_foto:hub:1:juan@ejemplo.com:bento': '1', 'sa_foto:alma:2:pend:juan@ejemplo.com': '1', 'sa_foto:alma:1:viajes:juan@ejemplo.com': '1', sa_fotos_iphone: '1' });
    const w = { localStorage: s, document: { cookie: '', addEventListener() {} }, location: { hostname: 'localhost', host: 'localhost', protocol: 'http:' }, fetch: () => Promise.resolve(), addEventListener() {}, sessionStorage: { getItem: () => null, setItem() {} }, console };
    w.window = w; vm.runInNewContext(SESION, w, { filename: 'sa-sesion.js' });
    w.SASesion.borrar();
    ok(!Object.keys(s).some((k) => k.indexOf('sa_foto:') === 0) && s.getItem('sa_fotos_iphone') === '1', '8 · al cerrar sesión (SASesion.borrar, el que usan SA.logout y SAAuth.clearSession) se van las copias del Hub y de Alma');
    ok(/fotoBorrar\(\) \{[^\n]*SASesion\.borrarCopias\(\)/.test(HUB) && /function fotoBorrar\(\) \{ try \{ SASesion\.borrarCopias\(\);/.test(INI), '8 · el Hub y la app de Alma cierran con la misma función');
    const sueltos = ['index.html', 'alma/inicio.html', 'js/hub-bento.js', 'js/sa-nav.js'].filter((f) => /indexOf\("sa_foto:(hub|alma):"\) === 0\) localStorage\.removeItem/.test(fs.readFileSync(path.join(RAIZ, f), 'utf8')));
    ok(!sueltos.length, '8 · nadie borra solo las copias de una app al cerrar (usa SASesion.borrarCopias)' + (sueltos.length ? ': ' + sueltos.join(', ') : ''));
  }
  process.exit(fallo);
})().catch((e) => { console.log('::error::' + (e && e.stack || e)); process.exit(1); });
