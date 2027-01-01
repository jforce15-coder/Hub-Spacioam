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
   5. index.html muestra UNA pantalla (Juan, 28-nov-2026: «el Hub está mostrando 2 pantallas… la otoñal es la única que
      permanece»): no carga js/hub-bento.js ni monta la banda «Tu día» (que queda apagada detrás de HubBento.montarBanda);
      el cascarón está fuera de la plantilla (x-dc), dibuja la forma del bento otoñal con la misma cuadrícula de React,
      pinta sus números de la copia (SACopia, solo números) atenuados o una raya, y nada en él es botón; el encabezado
      tiene alto fijo y las tarjetas de React no vuelven a entrar al quitarse el cascarón;
   6. alma/inicio.html pide las tres cosas en «inicio» y nunca dos pedidos iguales a la vez; el Apps Script tiene la
      acción y la cuenta como lectura;
   7. la copia de la app de Alma (sa_foto:alma:*) pasa por la MISMA lista cerrada (js/sa-copia.js): ni títulos de
      pendientes que no son PR, ni avisos, ni conversaciones, ni proyectos, ni la agenda; sa-nav pinta lo que falta como
      raya del esqueleto y la copia no es botón (revisión de seguridad del PR #1119, 27-nov-2026);
   8. cerrar sesión en cualquiera de las dos borra las copias de las dos (una sola función: SASesion.borrarCopias).
   10. la Pantalla de reposo (Juan, 28-nov-2026, eligió A): en pantalla ancha y desde el inicio, tras 3 min sin tocar, la
      fecha, el saludo y la banda «Tu día» cubren la pantalla, para mirar (nada es botón); un toque la quita. index.html
      pide js/hub-bento.js en tiempo ocioso y solo en pantalla ancha (en el teléfono nunca), nunca con su etiqueta.
   9. nada se guarda en el teléfono (localStorage o IndexedDB) de las páginas del Hub o de Alma sin pasar por SACopia.guardar
      (js/sa-copia.js), salvo la lista blanca de abajo, cada clave con su motivo: una clave nueva, o otro lugar que escriba
      una clave ya anotada, falla aquí. El abanico de conversaciones (sa-nav), «Tu viaje» y la personalidad de Alma pasan
      por su lista cerrada (SACopia.conv, .viajes, .personalidad): ni nombres, ni fotos, ni la confirmación del vuelo.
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
    addEventListener: (t, f) => { (oyentes[t] = oyentes[t] || []).push(f); }, disparar: (t) => (oyentes[t] || []).forEach((f) => f({ type: t, preventDefault() {}, stopPropagation() {} }))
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
/* Carga hub-bento.js con un ALMA de mentira y monta la banda en un lugar (HubBento.montarBanda), salvo sinMontar. */
function abrir({ alma, conAlma = true, ls, sinMontar } = {}) {
  const D = dom(), relojes = [], cuadros = [], obs = [];
  const lugar = new D.Nodo('div'); lugar.id = 'lugar-banda'; D.body.appendChild(lugar);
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
  if (!sinMontar) w.HubBento.montarBanda(lugar);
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
    const q = abrir({ alma: A, sinMontar: true });
    ok(!q.banda() && !llamadas.length && !q.relojes.length && typeof q.w.HubBento.montarBanda === 'function', '1 · cargar js/hub-bento.js no pinta, no pide datos ni arma relojes: la banda está apagada hasta HubBento.montarBanda(dónde)');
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
  /* ── 5 · index.html: una sola pantalla, el bento otoñal, con su cascarón ── */
  {
    const iDc = HUB.indexOf('<x-dc>'), iCasc = HUB.indexOf('<div id="sa-casc"'), iFinCasc = HUB.indexOf('<script', iCasc), iCli = HUB.indexOf('<script src="js/alma-client.js'), iCop = HUB.indexOf('<script src="js/sa-copia.js');
    const casc = iCasc > 0 ? HUB.slice(iCasc, iFinCasc) : '', cascJs = (HUB.slice(iFinCasc).match(/<script>([\s\S]*?)<\/script>/) || ['', ''])[1];
    const dos = [/<script[^>]+js\/hub-bento\.js/.test(HUB) && 'carga js/hub-bento.js', /id="hub-bento"/.test(HUB) && 'tiene #hub-bento', /montarBanda\s*\(/.test(HUB) && 'llama a HubBento.montarBanda', /sa-casc-bento/.test(HUB) && 'el cascarón guarda lugar para la banda', /HubBento\.(montar|cargar|reposo)\b/.test(HUB) && 'usa HubBento'].filter(Boolean);
    ok(!dos.length, '5 · el inicio muestra UNA pantalla, el bento otoñal: no monta la banda «Tu día» encima (Juan, 28-nov-2026)' + (dos.length ? ': ' + dos.join(', ') + '. La banda queda apagada detrás de HubBento.montarBanda(dónde); no la llames en el inicio' : ''));
    ok((HUB.match(/<div class="bento">/g) || []).length === 1, '5 · React dibuja un solo bento en el inicio');
    ok(iCasc > 0 && iCasc < iDc, '5 · el cascarón del inicio está fuera de la plantilla, antes de ella');
    const TARJ = ['cs-hoy', 'cs-accion', 'cs-rv', 'cs-tareas', 'Calendario', 'cs-alma', 'cs-grow', 'cs-mi'];
    ok(/class="cs-bento"/.test(casc) && TARJ.every((t) => casc.indexOf(t) > 0) && /cs-hoy"><img src="assets\/hub-hoy-v2\.jpg" fetchpriority="high"/.test(casc) && /hub-reviews-v2\.jpg/.test(casc), '5 · el cascarón dibuja la forma del bento otoñal (Hoy con su foto, Necesita tu acción, Reviews, Tareas, Calendario, ALMA, Grow, mi)');
    const T = (re) => (HUB.match(re) || [''])[0].replace(/\s+/g, '');
    ok(/\.cs-bento \{ display:grid; grid-template-columns:repeat\(2,1fr\); grid-auto-rows:128px; gap:12px; grid-auto-flow:dense; \}/.test(HUB) && /\.bento\{ display:grid; grid-template-columns:repeat\(2,1fr\); grid-auto-rows:128px; gap:12px; grid-auto-flow:dense; \}/.test(HUB)
      && /\.cs-bento \{ grid-template-columns:repeat\(4,1fr\); grid-auto-rows:168px; gap:16px; \}/.test(HUB) && /\.bento\{ grid-template-columns:repeat\(4,1fr\); grid-auto-rows:168px; gap:16px; \}/.test(HUB)
      && /\.cs-hoy \{ order:-3; \} \.cs-alma \{ order:-2; grid-column:span 1; grid-row:span 1; \} \.cs-accion \{ order:-2; \} \.cs-grow \{ grid-column:span 1; \}/.test(HUB) && /\.bento-hoy\{ order:-3; \} \.bento-alma\{ order:-2; grid-column:span 1; grid-row:span 1; \} \.bento-accion\{ order:-2; \}/.test(HUB), '5 · la cuadrícula del cascarón es la misma de React (teléfono y pantalla ancha): nada salta al cambiar');
    ok(!/<button|role="button"|onclick|href=/i.test(casc) && !/onclick|addEventListener\("click"/.test(cascJs), '5 · nada del cascarón es botón: con la copia no se decide nada');
    ok(iCop > 0 && iCop < iFinCasc + 1 && /SACopia\.leer\("sa_foto:hub:1:inicio:" \+ String\(s\.email\)\.toLowerCase\(\)\)/.test(cascJs) && /SACopia\.inicio\(f\.datos\)/.test(cascJs) && /cs-c/.test(cascJs) && /cs-esq/.test(cascJs) && /actualizando…/.test(cascJs) && !/localStorage\.setItem/.test(cascJs), '5 · los números del cascarón son la copia (SACopia.leer + SACopia.inicio: solo números), atenuados, con «actualizando…»; sin copia, la raya; el cascarón no escribe nada');
    ok(/c\.hidden = false;   \/\/ sale ya/.test(cascJs) && !/DOMContentLoaded/.test(cascJs), '5 · el cascarón sale apenas se pinta, sin esperar a que termine de leerse la página');
    ok(iCli > 0 && iCli < iDc && (HUB.match(/<script src="js\/alma-client\.js/g) || []).length === 1 && (HUB.match(/<script src="js\/sa-copia\.js/g) || []).length === 1, '5 · js/alma-client.js va antes de la plantilla; cada archivo se carga una sola vez');
    ok(!/<x-dc[\s>]/.test(HUB.slice(0, iDc)), '5 · nada antes de la plantilla dice «<x-dc>» (ni en un comentario: el runtime busca la primera)');
    const hb = (BENTO.match(/"\.hb\{[^"]*"/) || [''])[0];
    ok(hb && !/animation/.test(hb), '5 · la banda (apagada) no entra con animación si algún día se monta');
    ok(/max-width:1040px; height:62px;/.test(HUB) && /\.cs-cab > div \{ max-width:1040px; height:62px;/.test(HUB), '5 · el encabezado (React y cascarón) tiene alto fijo: la campana no lo hace crecer');
    ok(/html\.sa-casc-fin \.hub-saludo, html\.sa-casc-fin \.bento > \*\{ animation:none !important; \}/.test(HUB), '5 · el saludo y las tarjetas de React no vuelven a entrar al cambiar el cascarón');
    const w = { console }; w.window = w; vm.runInNewContext(COPIA, w, { filename: 'sa-copia.js' });
    const ini = w.SACopia.inicio({ limp: { v: '16', t: 5 }, accion: { v: '71', t: 5 }, rv: { v: '4.67', t: 5 }, tareas: { v: '18 abiertas', t: 5 }, alma: { v: 'Mariana Quetzal', t: 5 }, cin: { v: '—', t: 5 }, huesped: { v: '3', t: 5 }, grow: { v: '3' } });
    ok(JSON.stringify(ini) === JSON.stringify({ limp: { v: '16', t: 5 }, accion: { v: '71', t: 5 }, rv: { v: '4.67', t: 5 }, tareas: { v: '18 abiertas', t: 5 } }), '5 · SACopia.inicio guarda solo números de las tarjetas del bento (ni textos, ni «—», ni claves de fuera): ' + JSON.stringify(ini));
    ok(/fotoGuardar\(que, datos\) \{ var k = this\.fotoClave\(que\); if \(k && window\.SACopia\) SACopia\.guardar\(k, que, datos\); \}/.test(HUB) && /fotoLeer\(que\) \{ var k = this\.fotoClave\(que\); return k && window\.SACopia \? SACopia\.leer\(k\) : null; \}/.test(HUB), '5 · React guarda y lee la foto del inicio por SACopia (la misma que pinta el cascarón)');
    ok(['limp', 'mant', 'cin', 'cout'].every((k) => HUB.indexOf('n("' + k + '", ') > 0) && /this\.deFoto\("grow", true,/.test(HUB) && /self\.deFoto\("alma", !convCargando,/.test(HUB) && /opacity: \{\{ s\.op \}\}/.test(HUB) && /opacity: \{\{ opAccion \}\}/.test(HUB) && /opacity: \{\{ opAlma \}\}/.test(HUB), '5 · Hoy, ALMA y Grow también salen de la copia en React, atenuados mientras no llega lo fresco');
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
    ok(/SACopia\.guardar\(k, que, r\)/.test(fg) && !/localStorage/.test(fg), '7 · alma/inicio.html guarda solo por SACopia.guardar (la lista cerrada; sin ese archivo, nada)');
    ok(/FOTO_V = "sa_foto:alma:2:"/.test(INI) && /\^sa_foto:alma:1:\(areas\|pend\|noti\|viajes\|personalidad\):/.test(INI), '7 · las fotos completas de antes (versión 1) se borran');
    const iC = INI.indexOf('<script src="../js/sa-copia.js'), iN = INI.indexOf('<script src="../js/sa-nav.js');
    ok(iC > 0 && iC < iN && HUB.indexOf('<script src="js/sa-copia.js') > 0 && HUB.indexOf('<script src="js/sa-copia.js') < HUB.indexOf('<x-dc>'), '7 · las dos páginas cargan js/sa-copia.js (el Hub antes de su cascarón y de la plantilla)');
    ok(/function textoORaya\(/.test(NAV) && /textoORaya\(d\.createElement\("b"\), p\.titulo\)/.test(NAV) && /if \(!p\.copia\) t\.onclick/.test(NAV) && /if \(!p\.copia\) pendBotonesUnir/.test(NAV) && /if \(!x\.copia\) c\.onclick/.test(NAV), '7 · sa-nav pinta lo que la copia no trae como raya y la copia no es botón');
    ok(/AR\.copia && AR\.area/.test(INI) && /avisosTodos\(\)\.filter\(function \(a\) \{ return !\(a\.p \|\| a\.x \|\| \{\}\)\.copia; \}\)/.test(INI), '7 · dentro de un área la copia muestra la forma, y Alma no cuenta avisos de la copia');
  }
  /* ── 8 · Cerrar sesión en cualquiera borra las copias de las dos (una sola función) ── */
  {
    const s = almacen({ sa_auth: 'x', 'sa_foto:hub:1:juan@ejemplo.com:bento': '1', 'sa_foto:alma:2:pend:juan@ejemplo.com': '1', 'sa_foto:alma:1:viajes:juan@ejemplo.com': '1', sa_fotos_iphone: '1', 'sa_alma_hilos:juan@ejemplo.com': '1', 'sa_rv2:juan@ejemplo.com': '1', 'sa_borradores:juan@ejemplo.com': '1', sa_alma_cache: '1', sa_rv2x: '1' });
    const bases = [], w = { indexedDB: { deleteDatabase: (n) => { bases.push(n); return {}; } }, localStorage: s, document: { cookie: '', addEventListener() {} }, location: { hostname: 'localhost', host: 'localhost', protocol: 'http:' }, fetch: () => Promise.resolve(), addEventListener() {}, sessionStorage: { getItem: () => null, setItem() {} }, console };
    w.window = w; vm.runInNewContext(SESION, w, { filename: 'sa-sesion.js' });
    w.SASesion.borrar();
    ok(!Object.keys(s).some((k) => k.indexOf('sa_foto:') === 0) && s.getItem('sa_fotos_iphone') === '1' && s.getItem('sa_rv2x') === '1' && !Object.keys(s).some((k) => /^(sa_alma_hilos|sa_rv2|sa_borradores|sa_alma_cache)(:|$)/.test(k)), '8 · al cerrar sesión (SASesion.borrar, el que usan SA.logout y SAAuth.clearSession) se van las copias del Hub y de Alma');
    ok(bases.join() === 'sa_hub', '8 · y la copia de Hoy y la bandeja (IndexedDB), se cierre desde donde se cierre');
    {
      const corta = (a) => { const i = HUB.indexOf('\n  ' + a); return HUB.slice(i, HUB.indexOf('\n  }\n', i) + 5); }, una = (a) => { const i = HUB.indexOf('\n  ' + a); return HUB.slice(i, HUB.indexOf('\n', i + 1)); };
      const H = vm.runInNewContext('(new (class {' + una('get COPIA_REGISTRO()') + una('get COPIA_EQUIPO()') + corta('sinDocs(v) {') + corta('sinCodigos(l) {') + corta('copiaLimpia(key, val) {') + '\n})())');
      const ficha = { id: 'v1', name: 'Prueba', email: 'p@ejemplo.com', categoria: 'EPI Limpieza', active: true }, demas = { phone: '1', dpi: '2', salarioBase: 3, tarifaLimpieza: 4, prevEmails: ['a@ejemplo.com'], foto: 'data:x', cualquiera: 5 };
      const c = JSON.parse(JSON.stringify(H.copiaLimpia('hoy', { ts: 1, roster: [{ id: 'r', guests: [1] }], cfg: { schedules: [{ id: 's' }], props: [], reservas: [], codigos: {}, vendors: [Object.assign({}, ficha, demas)] } })));
      ok(JSON.stringify(c.cfg.vendors) === JSON.stringify([ficha]) && c.cfg.schedules.length === 1 && c.roster[0].id === 'r', '8 · del equipo de Epi, la copia de Hoy guarda solo lo que Hoy usa');
      ok(JSON.stringify(H.copiaLimpia('hoy', { cfg: { vendors: null } }).cfg.vendors) === '[]' && H.copiaLimpia('hoy', { ts: 1 }).cfg === undefined && H.copiaLimpia('hoy', null) === null, '8 · sin lista, no guarda nada de ella');
      const con = H.copiaLimpia('hoy', { cfg: { vendors: [], reservas: [{ code: 'HM1' }], codigos: { '2026-01-10': { casa: '4821' }, __cfg: { casa: { permCode: '4821' } } }, schedules: [{ id: 's', fecha: '2026-01-10', hora: '11:00', propiedad: 'Casa', vendorId: 'v1', tipo: 'Limpieza', estado: 'ok', codigoAcceso: '4821', notas: 'la puerta es 4821' }], props: [{ name: 'Casa', tarifaEspecial: 9, codigo: '4821', wifiClave: '4821' }] } });
      ok(!/4821/.test(JSON.stringify(con)) && con.cfg.schedules[0].propiedad === 'Casa' && con.cfg.schedules[0].estado === 'ok' && con.cfg.props[0].tarifaEspecial === 9 && con.cfg.reservas[0].code === 'HM1', '8 · la copia de Hoy no guarda códigos de entrada y conserva lo demás');
      ok(/key === "hoy" \? self\.copiaLimpia\(key, v\)/.test(HUB) && /sinCodigo: !cod && !enCopia, codigoEspera: !cod && enCopia/.test(HUB), '8 · una copia de antes se lee ya sin códigos, y mientras llega Epi no se dice «sin código»');
      const usa = HUB.slice(HUB.indexOf('var vNom = function (v)'), HUB.indexOf('var visto = {};', HUB.indexOf('var vNom = function (v)'))), pide = [...new Set([...usa.matchAll(/\bv\.(\w+)/g)].map((m) => m[1]))].filter((k) => k !== 'label');
      ok(pide.length > 5 && pide.every((k) => /COPIA_EQUIPO\(\) \{ return (\[[^\]]*\])/.exec(HUB)[1].includes('"' + k + '"')), '8 · Hoy pinta con la copia todo lo que lee de una persona: ' + pide.join(', '));
    }
    ok(/fotoBorrar\(\) \{[^\n]*SASesion\.borrarCopias\(\)/.test(HUB) && /function fotoBorrar\(\) \{ try \{ SASesion\.borrarCopias\(\);/.test(INI), '8 · el Hub y la app de Alma cierran con la misma función');
    const sueltos = ['index.html', 'alma/inicio.html', 'js/hub-bento.js', 'js/sa-nav.js'].filter((f) => /indexOf\("sa_foto:(hub|alma):"\) === 0\) localStorage\.removeItem/.test(fs.readFileSync(path.join(RAIZ, f), 'utf8')));
    ok(!sueltos.length, '8 · nadie borra solo las copias de una app al cerrar (usa SASesion.borrarCopias)' + (sueltos.length ? ': ' + sueltos.join(', ') : ''));
  }
  /* ── 10 · La Pantalla de reposo: la banda «Tu día» cubre la pantalla ancha tras 3 min sin tocar (Juan eligió A) ── */
  {
    const d0 = diferida(), A = { hasApi: () => true, inicio: () => d0.p };
    const tam = (x, W, Hh) => { x.D.document.documentElement.clientWidth = W; x.w.innerWidth = W; x.w.innerHeight = Hh; };
    const rep = (x) => x.D.html.todos().find((n) => n._cls && n._cls.has('hb-rep'));
    const x = abrir({ alma: A, sinMontar: true }); tam(x, 1180, 820);
    let inicio = true; x.w.HubBento.vigilarReposo({ enInicio: () => inicio });
    ok(x.relojes.length === 1 && !x.banda(), '10 · vigilarReposo arma un solo reloj y no monta la banda (el inicio sigue siendo el bento otoñal)');
    x.relojes[0](); ok(!rep(x), '10 · antes de 3 min sin tocar no hay reposo');
    x.w.HubBento._prueba.H.ultimo = Date.now() - 181000; inicio = false; x.relojes[0]();
    ok(!rep(x), '10 · fuera del inicio no sale el reposo');
    inicio = true; x.relojes[0]();
    const r = rep(x);
    ok(r && x.banda() && r.todos().indexOf(x.banda()) >= 0 && x.D.body.childNodes.indexOf(r) >= 0, '10 · tras 3 min sin tocar, en pantalla ancha, el reposo cubre la pantalla con la banda «Tu día»');
    ok(r && /Buen(os días|as tardes|as noches), Juan Prueba\./.test(r.textContent) && r.getAttribute('aria-label') === 'Pantalla de reposo', '10 · con la fecha y el saludo con el nombre de la sesión');
    d0.res({ ok: true, pend: DATOS.pend, noti: DATOS.noti, areas: DATOS.areas }); await calma();
    ok(x.estado().length === 5 && x.estado().every((e) => e === 'fresco') && x.cartas().every((c) => !c.getAttribute('role') && !c.onclick), '10 · es para mirar: en el reposo ni las tarjetas frescas son botón');
    x.D.document.disparar('pointerdown'); x.relojes.splice(1).forEach((f) => f());
    ok(!rep(x), '10 · un toque quita el reposo y deja el inicio como estaba, sin recargar');
    const y = abrir({ alma: A, sinMontar: true }); tam(y, 390, 844); y.w.HubBento.vigilarReposo({ enInicio: () => true });
    y.w.HubBento._prueba.H.ultimo = Date.now() - 181000; y.relojes[0]();
    ok(!rep(y) && !y.banda(), '10 · en el teléfono no sale el reposo ni se monta la banda');
    /* index.html: el cargador del reposo, corrido con dobles */
    const carg = (HUB.match(/<script>((?:(?!<\/script>)[\s\S])*HubBento\.vigilarReposo[\s\S]*?)<\/script>/) || ['', ''])[1];
    ok(!/<script[^>]*src="[^"]*hub-bento/.test(HUB) && carg && HUB.indexOf(carg) < HUB.indexOf('<x-dc>'), '10 · index.html no carga js/hub-bento.js con su etiqueta: lo pide su cargador del reposo, fuera de la plantilla');
    const correr = (W, Hh) => {
      const puestos = [], vig = [], ocio = [];
      const doc = { readyState: 'complete', documentElement: { clientWidth: W }, head: { appendChild: (n) => puestos.push(n) }, createElement: () => ({}), querySelector: () => null };
      const win = { document: doc, innerWidth: W, innerHeight: Hh, addEventListener: () => {}, requestIdleCallback: (f) => ocio.push(f), setTimeout: (f) => ocio.push(f) };
      win.window = win; vm.runInNewContext(carg, win);
      const antes = puestos.length; ocio.splice(0).forEach((f) => f());
      if (puestos[0]) { win.HubBento = { vigilarReposo: (o) => vig.push(o) }; puestos[0].onload(); }
      return { antes, puestos, vig };
    };
    const tel = correr(390, 844), ipad = correr(1180, 820);
    ok(!tel.puestos.length, '10 · en el teléfono el cargador nunca pide js/hub-bento.js');
    ok(ipad.antes === 0 && ipad.puestos.length === 1 && /^js\/hub-bento\.js\?v=/.test(ipad.puestos[0].src) && ipad.vig.length === 1 && typeof ipad.vig[0].enInicio === 'function', '10 · en el iPad y la computadora lo pide en tiempo ocioso (no al cargar) y arma HubBento.vigilarReposo({ enInicio })');
  }
  /* ── 9 · Nada se guarda en el teléfono sin pasar por SACopia (lista blanca explícita) ── */
  {
    const w = { console, localStorage: almacen() }; w.window = w; vm.runInNewContext(COPIA, w, { filename: 'sa-copia.js' });
    const C = w.SACopia, js = (x) => JSON.stringify(x);
    const conv = C.conv({ ok: true, burbujas: [
      { tipo: 'persona', id: 'wa:50255550123', nombre: 'Mariana Quetzal', ini: 'MQ', foto: 'https://x/mariana.jpg', canal: 'whatsapp', esfera: 'Propósito', momento: 'Urgente', rojo: true, anillo: 1, ts: '2026-11-27 05:37' },
      { tipo: 'persona', id: 'p2', nombre: 'Rodrigo Tzunun', canal: 'airbnb', momento: 'Rodrigo Tzunun llega a las 3', anillo: 2 },
      { tipo: 'tema', id: 't1', nombre: 'La boda de Lucía Xocop', esfera: 'Relaciones', momento: 'Tocaste', ts: 1764220000000, anillo: 2 }] });
    const malosC = HUESPEDES.filter((h) => js(conv).indexOf(h) >= 0);
    ok(!malosC.length && !/55550123|"(id|ini|foto)":/.test(js(conv)), '9 · la copia del abanico de conversaciones no guarda nombres, iniciales, fotos, ids ni el momento escrito por la IA' + (malosC.length ? ': ' + malosC.join(', ') : ''));
    ok(conv.burbujas.length === 3 && conv.burbujas[0].canal === 'whatsapp' && conv.burbujas[0].rojo && conv.burbujas[0].anillo === 1 && conv.burbujas[0].momento === 'Urgente' && conv.burbujas[1].momento === null && conv.burbujas.every((b) => b.copia && b.nombre === null), '9 · sí guarda la forma: lugar, canal, esfera, urgente, la hora y el momento de la lista fija (lo demás, raya)');
    const vj = C.viajes({ ok: true, cuenta: 'juan@ejemplo.com', viajes: [{ id: 'vj_QX7Z2K', confirmacion: 'QX7Z2K', pasajero: 'Mariana Quetzal', aerolinea: 'Delta', codigo_aerolinea: 'DL',
      checkin_url: 'https://www.delta.com/checkin?conf=QX7Z2K', pases: [{ id: 'drive1', tipo: 'pdf', nombre: 'pase-Mariana.pdf' }], avisar_al_aterrizar: ['Rodrigo Tzunun'],
      tramos: [{ vuelo: 'DL 8632', origen: { ciudad: 'GUATEMALA', iata: 'GUA', pais: 'GT', terminal: '' }, destino: { ciudad: 'ATLANTA', iata: 'ATL', pais: 'US' }, sale: '2026-11-03T05:55:00-06:00', llega: '2026-11-03T10:10:00-05:00', asiento: '14C', puerta: '', trayecto: 0, vivo: { numero: 'DL 8632', salas: { salas: [] } } }] }] });
    const vs = js(vj), malosV = HUESPEDES.filter((h) => vs.indexOf(h) >= 0);
    ok(!malosV.length && vs.indexOf('QX7Z2K') < 0 && vs.indexOf('juan@ejemplo.com') < 0 && vs.indexOf('drive1') < 0 && !/"(id|pases|pasajero|confirmacion|cuenta|vivo|recibido)":/.test(vs), '9 · la copia de «Tu viaje» no guarda la confirmación, el pasajero, los pases, la cuenta, a quién avisar ni lo vivo' + (malosV.length ? ': ' + malosV.join(', ') : ''));
    ok(vj.viajes[0].tramos[0].vuelo === 'DL 8632' && vj.viajes[0].tramos[0].origen.iata === 'GUA' && vj.viajes[0].tramos[0].asiento === '14C' && vj.viajes[0].checkin_url === '', '9 · sí guarda el itinerario (vuelo, aeropuertos, horas, asiento) y no el enlace de check-in que lleva la confirmación');
    const pp = C.personalidad({ ok: true, clasico: false, adapt: { nivel_juan: 40, tope: 60, tope_huesped: 20, mensajes: 12, paso: 5, cada: 10, nota: 'Mariana' }, weebo: { modo: 'fijo', nivel_fijo: 2, nivel_actual: 2, max_huesped: 1, ultimo: 'Rodrigo' }, otra: 'Ximena' });
    ok(js(pp).indexOf('Mariana') < 0 && js(pp).indexOf('Rodrigo') < 0 && js(pp).indexOf('Ximena') < 0 && pp.adapt.tope === 60 && pp.weebo.modo === 'fijo' && pp.copia, '9 · la copia de la personalidad de Alma guarda solo sus números y el modo');
    ok(C.guardar('sa_conv_relev', 'conv', { ok: true, burbujas: [] }) === null && C.guardar('sa_foto:nav:1:conv:a@b.c', 'nada', { ok: true }) === null && !Object.keys(w.localStorage).length, '9 · SACopia.guardar se niega fuera de sa_foto:<app>:<versión>: (lo que borra cerrar sesión) o sin lista cerrada');
    C.guardar('sa_foto:nav:1:conv:a@b.c', 'conv', { ok: true, burbujas: [{ nombre: 'Mariana Quetzal', canal: 'whatsapp' }] });
    const g = w.localStorage.getItem('sa_foto:nav:1:conv:a@b.c') || '', f = C.leer('sa_foto:nav:1:conv:a@b.c');
    ok(g && g.indexOf('Mariana') < 0 && f && f.datos.burbujas[0].canal === 'whatsapp', '9 · SACopia.guardar escribe solo lo de la lista cerrada y SACopia.leer lo devuelve');
    w.localStorage.setItem('sa_foto:nav:1:conv:a@b.c', JSON.stringify({ t: Date.now() - 25 * 3600e3, datos: { ok: true } }));
    ok(C.leer('sa_foto:nav:1:conv:a@b.c') === null, '9 · una copia de más de 24 h no se lee');
    ok(!/sa_conv_relev"\s*,/.test(NAV) && /localStorage\.removeItem\("sa_conv_relev"\)/.test(NAV) && /SACopia\.leer\(k\)/.test(NAV), '9 · sa-nav ya no escribe sa_conv_relev (la borra) y lee su copia con SACopia.leer');
    ok(/function textoORaya\(/.test(NAV) && /if \(!b\.copia\) x\.onclick = function \(\) \{ convIr\(HUB \+ "\/alma\/bandeja\.html/.test(NAV) && /if \(!b\.copia\) x\.onclick = function \(\) \{ convIr\(HUB \+ "\/alma\/conversaciones\.html/.test(NAV) && /convPintar\(CV\.datos \? "Actualizando…"/.test(NAV), '9 · en el abanico, la copia sale con rayas, dice «Actualizando…» y sus burbujas no son botón');
    ok(/SACopia\.guardar\(k, "viajes", r\)/.test(INI) && /SACopia\.guardar\(k, "personalidad", r\)/.test(INI) && /sa_foto:alma:1:\(areas\|pend\|noti\|viajes\|personalidad\)/.test(INI), '9 · «Tu viaje» y la personalidad pasan por SACopia.guardar (versión 2) y las copias completas de la versión 1 se borran');
    for (const pag of ['alma/bandeja.html', 'alma/conversaciones.html']) {
      const h = fs.readFileSync(path.join(RAIZ, pag), 'utf8'), iC = h.indexOf('<script src="../js/sa-copia.js'), iN = h.indexOf('<script src="../js/sa-nav.js');
      ok(iC > 0 && iC < iN, '9 · ' + pag + ' carga js/sa-copia.js antes de sa-nav (sin él, el abanico no guarda nada)');
    }
    /* La lista blanca: clave (tal como se escribe en el código) → [cuántos lugares la escriben, motivo]. «deuda» = guarda
       texto que puede traer a un huésped; ya va por correo, vence y se borra al salir, pero le falta su lista cerrada. */
    const BLANCA = {
      'js/paginas-guia.js': { 'CLAVE': [1, 'propio: dónde se quedó la persona en una Página que te guía y lo que tocó (opciones fijas de js/paginas-caminos.js y cuántos vienen); no sale del aparato, y «Empezar de nuevo» lo borra (Decisión 239)'] },
      'js/sa-escaneo-prueba-pagina.js': { "'sa_escaneo_prueba'": [1, 'propio: el Escaneo de prueba (Juan, 29-dic-2026). Las fotos del cuerpo que la persona se toma, sus siluetas y el fondo vacío, en la IndexedDB de este teléfono: guardarlas ahí es el fin de la página. No vienen del Hub ni salen a ningún lado (la página no lleva sesión y su política cierra las salidas; .github/escaneo-prueba.js); no vencen y solo las borra ella en «Mis escaneos»'] },
      'js/alma-habitacion.js': { 'LLAVE': [1, 'preferencia: cómo se ve el fondo del inicio (la versión, el color y qué tan cerca está Alma); tres números, nunca datos de nadie (Decisión 238)'] },
      'js/alma-inicio3d.js': { 'k || LLAVE': [1, 'preferencia: si el inicio en 3D y el sonido del gel están prendidos en este aparato (un 1 o nada); nunca datos de nadie (Decisión 242)'],
        'LUZ': [1, 'preferencia: la luz que la persona eligió con el solecito (la altura del sol, hasta qué hora y si fueron 1, 2 o 3 horas): tres números que vencen solos en 3 horas como mucho; nunca datos de nadie (Decisión 246)'] },
      'js/alma-expandida.js': { 'k': [1, 'preferencia: el brillo de Alma expandida (suave o viva) y si se abre sola en Modo calle (sa_exp_*); nunca datos de nadie (Decisión 227)'] },
      'js/alma-isla.js': { '"isla_entro"': [1, 'solo la hora en que entró el último aviso a la isla (un número), para no repetir en 10 minutos; nada de lo que dice (Decisión 198)'] },
      'js/alma-chat.js': { 'clave()': [1, 'propio: el borrador del Chat único (Decisión 230): lo que la persona escribió y todavía no mandó, por su correo y su tema; nada que mande el Hub. Se borra al enviarlo y al cerrar sesión (sa_borradores:, js/sa-sesion.js)'] },
      'js/alma-notas.js': { 'k': [1, 'propio: Notas (Decisión 148). La cola de lo que la persona escribió y todavía no llega al Hub (perderla es perder la nota: por eso no vence ni se va con la sesión; solo la ve su dueño), su borrador, y la copia de sus notas (sa_foto:notas:1:<persona>, que sí se va con la sesión)'], '"alma-notas"': [1, 'propio: la voz de cada nota (IndexedDB) hasta que el Hub devuelve su texto'] },
      'js/jam-vivo.js': { 'k': [1, 'propio: el id de este aparato para el En vivo de Jam Studio y el id del En vivo abierto (para volver a él si la página recarga); nunca nombres ni datos de nadie (Decisión 122)'] },
      'js/sa-destino.js': { 'k': [1, 'preferencia: hasta cuándo están calladas las ventanitas de los mensajes y los ids (av:…) de las que ya salieron solas; solo ids, nunca el texto (Decisión 099)'] },
      'sala/index.html': { 'k': [1, 'preferencia y propio: el nombre que escribiste, el id de este aparato, tu color y si eres el escenario de cada sala; en el escenario, las notas de la reunión y la cola que falta mandar al Hub con la llave de esa reunión (se vacía al llegar; nunca datos de huéspedes)'] },
      'js/alma-cocina-mia.js': { "'cm_tipos'": [2, 'propio y genérico: solo los tipos de herramienta de la persona (air fryer, microondas…), sin nombres ni fotos, para que el Diseñador de cocina sin red filtre igual'] },
      'alma/conectar.html': { K: [1, 'propio: lo que Juan escribió para Mi código (su Instagram, LinkedIn o WhatsApp); nada de la persona nueva. Se va al cerrar la sesión (sa_foto:)'] },
      'alma/creator.html': { '"creator_ver"': [1, 'preferencia: qué versión mira'] },
      'js/alma-client.js': { 'k': [1, 'propio: la cola sin pérdidas de lo que la persona decidió con un toque (hoy solo pruebaElegir: proyecto o prueba, pregunta, letra, el nombre de la prueba, el correo de su sesión y, si escribió su versión, ese texto suyo) hasta que el Hub dice ok, lo que no llegó (para avisarlo) y la marca «yendo» de 30 s; vence a los 7 días; nunca datos de huéspedes (Decisión 137)'] },
      'alma/director.html': { 'CLAVE_PLAN': [1, 'propio: el plan del Modo director (las tomas puestas en la maqueta y la luz), nunca datos de nadie'], 'CLAVE_ENTRADA': [1, 'preferencia: ya vio la entrada del Ensayo'], '"alma-director"': [1, 'propio: las tomas que grabó en el mundo 3D (videos del set, nunca de personas), en IndexedDB hasta que las guarda o borra'] },
      'alma/estudio.html': { '"estudio"': [1, 'propio: la cola de grabaciones del Estudio (la voz de quien graba) hasta que el Drive la confirma'], '"estudio." + k': [1, 'preferencia: avance del Estudio (micrófono, sala, tema, línea)'] },
      'js/sa-novedades.js': { '"nov-filtro"': [1, 'preferencia: el filtro Todas · Por probar de Novedades'] },
      'alma/inicio.html': { '"alma_esfera_vista"': [1, 'preferencia: vista de las áreas'], '"aj-nav-lado"': [1, 'preferencia: dónde va el menú de Ajustes (izquierda, derecha, arriba o abajo)'], '"pob_vistos"': [1, 'ids de los checks ya mostrados (20 min)'], 'CLAVE': [1, 'preferencia: Modo compañero encendido'], 'CLAVE_SON': [1, 'preferencia: sonido del Modo compañero'] },
      'alma/mapas.html': { 'LS + k': [1, 'propio: los borradores de Juan sobre los mapas (sus ajustes y el mapa propuesto, nunca datos de huéspedes), la copia del Drive privado para no perderlos al cerrar'] },
      'js/aprender.js': { 'LLAVE': [1, 'propio: los ajustes de Aprender (canción, manos, velocidad, tramo) y la Preparación (cuántas teclas, afinación y las 4 esquinas, solo números); nunca el sonido ni la foto (Decisión 229)'] },
      'alma/musica-estudio.html': { 'LLAVE': [1, 'propio: la sesión del Estudio en el aparato (tempo, tono, personajes, pistas, favoritos y escenas), nunca datos de nadie'] },
      'js/sa-perfil-oficio.js': { 'COPIA': [1, 'preferencia: «Tu estilo» del perfil de oficio (la línea o el tema propio, solo colores, letra y dos textos que la persona escribió de sí), copia del Hub para pintar al instante (Decisión 088)'] },
      'js/jam-oficio.js': { 'LLAVE': [1, 'propio: cuántas notas, pistas y estilos tocó la persona en Jam Studio (solo números, nunca el audio), para su Perfil de oficio (Decisión 088)'], 'AVISADOS': [1, 'propio: las claves de los logros de música ya avisados en este aparato, para avisar cada uno una sola vez'] },
      'alma/correos.html': { 'VISTA_K': [1, 'preferencia: revisar deslizando o ver la lista en Correos'] },
      'alma/lista.html': { '"sa_lista_vista"': [1, 'preferencia: vista de La lista'] },
      'alma/proyectos.html': { '"sa_proy_filtro"': [1, 'preferencia: filtro de proyectos'] },
      'alma/roca.html': { '"alma_roca_pos"': [1, 'preferencia: dónde va la roca'] },
      'js/sa-publico.js': { 'CLAVE': [1, 'preferencia: Modo calma encendido en este aparato (1), nunca datos de nadie (Decisión 153)'] },
      'js/sa-gestos.js': { 'CLAVE': [1, 'preferencia: «Controlar la pantalla con la mano» encendido en esta computadora (1 o 0), nunca datos de nadie'] },
      'js/sa-qr.js': { "'saqr.bolsa'": [1, 'propio: el orden en que rotan las obras del QR con arte y cuál fue la última (ids de obras de dominio público; ningún dato de nadie)'] },
      'js/sa-prueba.js': { 'fuiClave()': [1, 'una marca «ya fui a probarlo» (1) por prueba en la app: sin datos de nadie, se borra al terminar'],
        '"alma-notas-voz"': [1, 'la nota de voz del principal sobre una prueba, mientras no llega al Hub (sin huéspedes): se borra en cuanto el Hub dice ok (Juan, 7-dic-2026: no debe perderse)'],
        '"sap-despedida"': [1, 'preferencia: el número de la última despedida de Alma en las pruebas, para que rote (Pruebas v2); sin datos de nadie'],
        '"sap-callar"': [1, 'preferencia: Alma callada en las pruebas (el botón de la voz de Instrucciones, Juan 16-dic-2026: que se recuerde); sin datos de nadie'] },
      'kindle/kindle.js': { 'CLAVE': [1, 'propio: la llave del dispositivo del Kindle (#1128), nunca datos de nadie; la revisa .github/kindle.js'] },
      'index.html': {
        '"sa_hub"': [2, 'deuda: IndexedDB de la bandeja (copiaLimpia, por correo, 24 h, se borra al salir); trae conversaciones'],
        'k': [2, 'deuda: copiaGuardar (hilos, reseñas) y sa_borradores (borradores de respuesta); por correo, 24 h, se borran al salir (fotoGuardar ya pasa por SACopia.guardar)'],
        '"sa_alma_resman"': [3, 'deuda: conversaciones resueltas a mano (clave de la conversación, estado, hora, quién)'],
        '"sa_rvh"': [1, 'deuda: respuesta a una reseña en curso (texto)'],
        '"sa_ultima"': [1, 'la última vista abierta (y la clave de la conversación elegida)'],
        '"sa_rv_resp"': [1, 'ids de reseñas ya respondidas'], '"sa_rvh_visto"': [1, 'ids de reseñas ya vistas'],
        '"sa_auto_tut"': [1, 'preferencia: tutorial cerrado'],
        '"sa_faceid"': [1, 'sesión: la llave de Face ID de este teléfono'], '"sa_m_vista"': [8, 'preferencia: vista de Mensajes'],
        '"sa_push_email"': [1, 'sesión: a qué correo van los avisos'], '"sa_push_preg"': [2, 'cuándo se preguntó por los avisos'],
        '"sa_res_min"': [1, 'preferencia: resumen plegado'], 'LS': [1, 'sa_fotos_iphone: cuándo se pidieron las fotos de contactos (sin fotos)'],
        'this.GCAL_KEY': [1, 'sesión: el calendario conectado'] },
      'js/alma-tablero.js': { '"alma_tablero_acomodo"': [1, 'preferencia: el Acomodo del Tablero (a, b o c)'], 'entClave()': [1, 'preferencia: Tus servicios de Entretenimiento (nombre y enlace), por correo, como el dock'] },
      'js/alma-gif.js': { 'SALT': [2, 'cuántos GIF no se mostraron (pausa, pantalla, ocupado), solo números, hasta el próximo pedido al Hub'] },
      'js/alma-escritorio.js': { 'dockClave(correo())': [2, 'preferencia: qué apps van en el dock, por correo'] },
      'js/alma-cocina-formas.js': { 'k': [1, 'preferencia: de qué forma se hace cada receta y qué utensilios genéricos marcó como que faltan («papel», «espátula»; sin nombres, fotos ni datos de nadie), para abrir igual y sin red (Decisión 265)'] },
      'js/alma-cocina-gif.js': { 'CLAVE': [1, 'el catálogo del GIF de la cocina: solo URLs de GIPHY, su título y su momento (ningún dato de nadie); vence a las 12 h'], 'ULT': [1, 'propio: la hora del último GIF de la cocina (la pausa de 90 s; un número)'] },
      'js/alma-cocina.js': { 'CLAVE': [1, 'preferencia: dónde quedó la Cocina (pantalla, receta, paso y término; sin datos de nadie), para volver ahí cuando Juan vuelve a hablar de la cocina; vence a las 4 h'] },
      'js/alma-recetario.js': { 'FAV_LOCAL': [1, 'preferencia: los ids de las recetas favoritas (sin datos de nadie), para pintar al instante; la de verdad vive en el Hub'] },
      'js/alma-voz.js': { 'KEY': [1, 'deuda: la ficha de voz (variables de la llamada, 12 h, se borra al salir)'], 'FKEY': [1, 'sesión: enlace firmado de voz (9 min)'], '"sa_musica_espera"': [1, 'preferencia: la canción de espera de la última llamada, para que la siguiente sea otra'] },
      'js/hub-bento.js': { 'k': [1, 'revisado: la copia de «Tu día» (copiaArmar, lista cerrada; prueba 4); la banda está apagada en el inicio'] },
      'js/noti-center.js': { 'KEY': [1, 'cuándo se vieron los avisos'] },
      'js/push.js': { "'sa_push_email'": [2, 'sesión: a qué correo van los avisos'], "'sa_push_nuevos'": [2, 'preferencia: avisos nuevos'], "'sa_push_on'": [4, 'preferencia: avisos encendidos'] },
      'js/sa-auth-client.js': { 'SES_KEY': [1, 'sesión firmada'] },
      'js/sa-chat.js': { 'fijado.clave(correo)': [1, 'deuda: el tema fijado del chat (texto, 120 letras, por correo)'], 'fijado.claveAuto(correo)': [2, 'deuda: el tema fijado solo (texto, por correo)'] },
      'js/sa-copia.js': { 'k': [1, 'SACopia.guardar: la única puerta de las copias'] },
      'js/sa-fotos.js': { 'DB': [1, 'revisado: las caras guardadas (sa_fotos), por correo, se vacían al salir'] },
      'js/sa-nav.js': { '"sa_anillo"': [1, 'preferencia: dónde va el anillo'], '"sa_vuelta"': [1, 'propio: dónde estaban la roca y las barras de la última página (su ruta sin la consulta y unas medidas en px; ni textos ni datos de nadie), para la vuelta al inicio (Decisión 271)'], '"sa_alma_apertura_cara"': [1, 'propio: cuál de las dos aperturas de la cara toca (un número que se turna; ningún dato de nadie)'], '"sa_alma_apertura_estilo_ult"': [1, 'propio: qué estilo de apertura salió la vez anterior (para no repetirlo; ningún dato de nadie)'], '"sa_alma_apertura_ts"': [1, 'propio: la hora de la última apertura (al reabrir en 5 min o menos sale Aparecen; ningún dato de nadie)'], '"sa_modo_voz"': [1, 'preferencia: Modo conversación o instrucción (copia del Hub, ningún dato de nadie)'], '"sa_pv_vista"': [1, 'preferencia: Pendientes en Temas o Tareas (ningún dato de nadie)'], '"sa_cmb_recientes"': [1, 'propio: Recientes del Buscador del Centro de mando, las últimas 8 búsquedas que escribió quien usa el aparato (como Recientes de Archivos), solo aquí; se quitan con su × o con «Borrar»'], '"sa_alma_personaje"': [1, 'propio: el invitado de la última siesta (el personaje de Alma; ningún dato de nadie)'], '"sa_alma_cara_dia"': [1, 'propio: la fecha en que se vio el logo volverse cara (una vez al día; ningún dato de nadie)'], '"sa_alma_ojos"': [1, 'propio: la hora en que Alma estuvo activa por última vez (si sus ojos se ven; ningún dato de nadie)'], '"sa-siesta-dia"': [1, 'propio: cuántas escenas de la siesta van hoy (el día y un número; ningún dato de nadie)'], '"sa_alma_apertura_n"': [1, 'propio: cuántas aperturas del inicio van (un número; la 5.ª es la escena juguetona, ROCA.apertura; ningún dato de nadie)'], '"sa_noti_visto"': [1, 'cuándo se vieron los avisos (notiMarcar: al abrir Notificaciones, su pestaña en Pendientes y mientras está abierta)'], '"sa_pend_visto"': [1, 'qué tarjetas de Pendientes ya se vieron, solo sus ids (el aviso del halo)'], '"sa_revisado"': [1, 'copia rápida de Revisado: solo ids y la hora en que se abrieron (pruebas, pendientes, avisos); lo de verdad vive en el Hub (pruebahistorial.js)'] },
      'js/sa-sesion.js': { "'sa_salidas'": [1, 'sesión: por qué se cerró (diagnóstico)'], 'KEY': [1, 'sesión firmada'] },
      'js/sa-session.js': { 'LS_KEY': [1, 'sesión firmada'] },
      'js/sa-tutoriales.js': { 'CK': [1, 'preferencia: tutoriales vistos'] }
    };
    const FUERA = new Set(['apps-script', 'tools', 'pruebas', 'node_modules', 'docs', 'correo-puente']);
    const andar = (d, out) => { for (const n of fs.readdirSync(d, { withFileTypes: true })) { if (n.isDirectory()) { if (!FUERA.has(n.name) && !n.name.startsWith('.')) andar(path.join(d, n.name), out); } else if (/\.(html|js)$/.test(n.name)) out.push(path.join(d, n.name)); } return out; };
    const arg = (s, i) => { let p = 0, j = i, q = null; for (; j < s.length; j++) { const c = s[j]; if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; continue; } if (c === '"' || c === "'" || c === '`') { q = c; continue; } if ('([{'.includes(c)) p++; else if (')]}'.includes(c)) { if (!p) break; p--; } else if (c === ',' && !p) break; } return s.slice(i, j).replace(/\s+/g, ' ').trim(); };
    const vistos = {}, sueltos = [];
    for (const f of andar(RAIZ, [])) {
      const rel = path.relative(RAIZ, f).split(path.sep).join('/'), s = fs.readFileSync(f, 'utf8'), RX = /\blocalStorage\s*\.\s*setItem\s*\(|\bindexedDB\s*\.\s*open\s*\(|\blocalStorage\s*\[/g; let m;
      while ((m = RX.exec(s))) {
        const k = /^localStorage\s*\[/.test(m[0]) ? '[' + arg(s, m.index + m[0].length) : arg(s, m.index + m[0].length);
        const id = rel + ' · ' + k; vistos[id] = (vistos[id] || 0) + 1;
      }
    }
    Object.keys(vistos).forEach((id) => { const [f, k] = id.split(' · '); const b = (BLANCA[f] || {})[k]; if (!b) sueltos.push(id + ' (' + vistos[id] + ')'); else if (vistos[id] > b[0]) sueltos.push(id + ' (' + vistos[id] + ' lugares; la lista dice ' + b[0] + ')'); });
    ok(!sueltos.length, '9 · nada se guarda en el teléfono sin SACopia.guardar o su motivo en la lista blanca' + (sueltos.length ? ': ' + sueltos.join(' · ') + '. Usa SACopia.guardar(clave, que, r) con una lista cerrada en js/sa-copia.js; si no trae datos de nadie (una preferencia), anótalo en la lista blanca de .github/inicio-instantaneo.js con su motivo' : ''));
    const viejas = []; Object.keys(BLANCA).forEach((f) => Object.keys(BLANCA[f]).forEach((k) => { const n = vistos[f + ' · ' + k] || 0; if (n < BLANCA[f][k][0]) viejas.push(f + ' · ' + k + ' (' + n + ' de ' + BLANCA[f][k][0] + ')'); }));
    ok(!viejas.length, '9 · la lista blanca no tiene claves de más (bájala cuando un lugar deja de escribir)' + (viejas.length ? ': ' + viejas.join(' · ') : ''));
  }
  process.exit(fallo);
})().catch((e) => { console.log('::error::' + (e && e.stack || e)); process.exit(1); });
