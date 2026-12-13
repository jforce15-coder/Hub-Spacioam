/* Prueba de las fotos rápidas de las personas en el Hub (js/sa-fotos.js, apps-script/bandejaesfera.js, index.html y las
   páginas de Alma que leen la bandeja: alma/bandeja.html, alma/conversaciones.html) con
   dobles: sin Airbnb de verdad, sin fotos reales y sin navegador.
   Juan, 27-nov-2026: «estamos tardando demasiado en cargar las imágenes de los huéspedes. Eso debería ser inmediato y ya
   debería haber una precarga… con menor calidad». Medido: la copia del teléfono no traía fotos (las caras esperaban al Apps
   Script) y la mitad llegaba en 639 px (~100 KB) para un círculo de 50 px. Revisa que:
   1. la foto de Airbnb va en 225 px (profile_x_medium) y la previa en 48 px, y el Hub (SAFotos.mini) y el Apps Script
      (fotoMini_) dicen exactamente lo mismo; otras URL no se tocan; la bandeja manda ya la chica;
   2. la lista no vuelve a pedir la foto grande: todas las caras pasan por fotoPersona → SAFotos.de;
   3. hay caché: la miniatura se guarda por persona (no por URL) en el teléfono y en la siguiente apertura sale sin ir a
      internet aunque la fila no traiga la URL; si el sitio no deja leer la foto, se guarda la URL chica; la foto del
      contacto también se guarda y no se vuelve a pedir al Apps Script;
   4. otra persona en el mismo teléfono no ve las caras de la anterior y cerrar sesión las borra;
   5. nunca un hueco: las iniciales siempre van debajo y la foto encima, y una foto rota se esconde;
   6. a lo mucho 4 descargas a la vez, en el orden en que se piden (primero lo que se pinta), y la precarga no frena la página;
   7. toda página de Alma que lee la bandeja (ALMA.bandeja) pinta las caras con SAFotos.cara (misma clave por persona que el
      Hub: la cara que ya bajó una página sale al instante en otra), precarga al llegar la lista, abre las caras con la
      sesión de quien mira y no pone la foto directo (background-image o src): Juan, 27-nov-2026, «también en la bandeja».
   node .github/fotos-rapidas.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const SAF = fs.readFileSync(path.join(RAIZ, 'js', 'sa-fotos.js'), 'utf8');
const BE = fs.readFileSync(path.join(DIR, 'bandejaesfera.js'), 'utf8');
const HUB = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
const ALMA_DIR = path.join(RAIZ, 'alma');
const PAGINAS = fs.readdirSync(ALMA_DIR).filter((f) => /\.html$/.test(f)).map((f) => ({ f: 'alma/' + f, s: fs.readFileSync(path.join(ALMA_DIR, f), 'utf8') }));
const espera = () => new Promise((ok) => setTimeout(ok, 0));
const calma = async (n) => { for (let i = 0; i < (n || 12); i++) await espera(); };

/* ── Un IndexedDB de mentira (en memoria, compartido entre «aperturas»), lo justo para sa-fotos.js ── */
function idbFalso() {
  const bases = {};
  const evento = (fn) => setTimeout(fn, 0);
  return {
    bases,
    open(nombre) {
      const r = {};
      evento(() => {
        const nueva = !bases[nombre]; if (nueva) bases[nombre] = {};
        const datos = bases[nombre];
        r.result = {
          createObjectStore() {},
          close() {},
          transaction() {
            const tx = {}, pend = { n: 0 };
            const hecho = () => { if (--pend.n === 0) evento(() => tx.oncomplete && tx.oncomplete()); };
            const op = (fn) => { pend.n++; const q = {}; evento(() => { q.result = fn(); if (q.onsuccess) q.onsuccess(); hecho(); }); return q; };
            tx.objectStore = () => ({
              put: (v, k) => op(() => { datos[k] = JSON.parse(JSON.stringify(v)); }),
              delete: (k) => op(() => { delete datos[k]; }),
              clear: () => op(() => { Object.keys(datos).forEach((k) => delete datos[k]); }),
              openCursor: () => {
                const llaves = Object.keys(datos); let i = 0; pend.n++;
                const q = {};
                const paso = () => evento(() => {
                  if (i >= llaves.length) { q.result = null; q.onsuccess && q.onsuccess(); hecho(); return; }
                  const k = llaves[i++]; q.result = { key: k, value: datos[k], continue: paso }; q.onsuccess && q.onsuccess();
                });
                paso(); return q;
              }
            });
            pend.n++; evento(hecho);   // una transacción sin operaciones también termina
            return tx;
          }
        };
        if (nueva && r.onupgradeneeded) r.onupgradeneeded();
        r.onsuccess && r.onsuccess();
      });
      return r;
    },
    deleteDatabase(nombre) { delete bases[nombre]; return {}; }
  };
}

/* ── Una «apertura» del Hub: sa-fotos.js en una caja con red, imágenes y lienzo de mentira ── */
let nMini = 0;   // cada miniatura distinta, también entre aperturas
function abrirHub(idb, o) {
  o = o || {};
  const red = [], imgs = [], eventos = [], oyentes = {}, elementos = [];
  let enVuelo = 0, maxVuelo = 0;
  const g = {
    indexedDB: idb, console, Promise, JSON, Object, String, Number, Math, Date, RegExp, Array, Error, setTimeout, clearTimeout,
    URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} },
    CustomEvent: function (t, d) { this.type = t; this.detail = d && d.detail; },
    dispatchEvent: (e) => eventos.push(e),
    requestAnimationFrame: (fn) => setTimeout(fn, 0),
    requestIdleCallback: (fn) => setTimeout(fn, 0),
    fetch: (u, opt) => {
      red.push(u); enVuelo++; maxVuelo = Math.max(maxVuelo, enVuelo);
      return new Promise((ok, mal) => setTimeout(() => {
        enVuelo--;
        if (o.sinCors) return mal(new TypeError('Failed to fetch'));
        ok({ ok: true, status: 200, blob: () => Promise.resolve({ tam: 1 }) });
      }, 5));
    },
    Image: function () { const im = this; im.naturalWidth = 225; im.naturalHeight = 300; Object.defineProperty(im, 'src', { set(v) { imgs.push(v); setTimeout(() => im.onload && im.onload(), 0); } }); },
    document: {
      createElement: (tag) => {
        if (tag !== 'img') return { getContext: () => ({ fillRect() {}, drawImage() {} }), toDataURL: (t, q) => 'data:image/jpeg;base64,MINI' + String(q) + '-' + (++nMini) };
        const at = {}, e = { tagName: 'IMG', style: {}, setAttribute: (k, v) => { at[k] = String(v); }, getAttribute: (k) => (k in at ? at[k] : null), at };
        elementos.push(e); return e;
      },
      querySelectorAll: (q) => (q === 'img.sa-foto[data-fid]' ? elementos.filter((e) => e.className === 'sa-foto' && e.at['data-fid'] != null) : []),
      addEventListener: (t, fn) => { oyentes[t] = fn; }
    }
  };
  if (o.sesion !== undefined) g.SASesion = { perfilRapido: () => (o.sesion ? { email: o.sesion } : null) };
  g.window = g;
  vm.createContext(g); vm.runInContext(SAF, g);
  return { S: g.SAFotos, red, imgs, eventos, oyentes, elementos, max: () => maxVuelo };
}

(async () => {
  /* ── 1 · El tamaño: Hub y Apps Script dicen lo mismo ── */
  const cajaAS = { console }; vm.createContext(cajaAS);
  const mFM = /\nfunction fotoMini_\(url\) \{[\s\S]*?\n\}/.exec(BE);
  ok(!!mFM, 'el Apps Script tiene fotoMini_ (bandejaesfera.js)');
  vm.runInContext(mFM ? mFM[0] : '', cajaAS);
  const h0 = abrirHub(idbFalso());
  const CASOS = [
    'https://a0.muscache.com/im/pictures/user/User-1/original/abc.jpeg?aki_policy=profile_large',
    'https://a0.muscache.com/im/pictures/user/5a6.jpg?aki_policy=profile_x_medium',
    'https://a0.muscache.com/im/pictures/user/5a6.jpg',
    'https://a0.muscache.com/im/pictures/user/5a6.jpg?im_w=1200&aki_policy=x_large',
    'https://a0.muscache.com/im/pictures/miso/Hosting-1/original/x.jpeg?aki_policy=small',
    'https://fotos.x/huesped.jpg', 'https://lh3.googleusercontent.com/a/xyz=s96-c', ''
  ];
  const mini = CASOS.map((u) => h0.S.mini(u)), mAS = CASOS.map((u) => (cajaAS.fotoMini_ ? cajaAS.fotoMini_(u) : null));
  ok(JSON.stringify(mini) === JSON.stringify(mAS), 'SAFotos.mini y fotoMini_ dan la misma URL en todos los casos');
  ok(mini[0] === 'https://a0.muscache.com/im/pictures/user/User-1/original/abc.jpeg?aki_policy=profile_x_medium', 'la foto grande de Airbnb (profile_large) pasa a 225 px (profile_x_medium)');
  ok(mini[1] === CASOS[1] && /aki_policy=profile_x_medium$/.test(mini[2]) && mini[3] === 'https://a0.muscache.com/im/pictures/user/5a6.jpg?aki_policy=profile_x_medium', 'sin tamaño se le pone; im_w y otro tamaño se quitan; la que ya es chica queda igual');
  ok(mini[4] === CASOS[4] && mini[5] === CASOS[5] && mini[6] === CASOS[6] && mini[7] === '', 'la foto de un anuncio y las de otros sitios no se tocan');
  ok(/aki_policy=profile_small$/.test(h0.S.previa(CASOS[0])) && h0.S.previa(CASOS[5]) === CASOS[5], 'la previa es la de 48 px (profile_small)');
  ok(/o\.foto = f \? fotoMini_\(f\) : null;/.test(BE), 'la bandeja (bandejaEsferaFoto_) manda ya la foto chica');

  /* ── 2 · La lista no pide la foto grande ── */
  ok(/<script src="js\/sa-fotos\.js\?v=[^"]+"><\/script>/.test(HUB), 'el Hub carga js/sa-fotos.js');
  ok(/var fotoDe = function \(g\) \{ var ib = inboxPor\[g\.key\]; return self\.fotoPersona\(g\.key, ib\) \|\| self\.fotoContacto\(ib\); \};/.test(HUB), 'círculos y lista toman la cara por fotoPersona (y luego la del contacto)');
  ok(/\n {2}fotoPersona\(gk, ib\) \{[\s\S]*?SAFotos\.de\("p:" \+ gk, u\)[\s\S]*?\n {2}\}/.test(HUB), 'fotoPersona pide la cara a SAFotos por persona («p:<conversación>»)');
  ok(!/\? ib\.foto : self\.fotoContacto/.test(HUB), 'nadie pinta ib.foto (la URL grande) directo en la lista');

  /* ── 3 · Caché por persona ── */
  const idb = idbFalso();
  let h = abrirHub(idb); h.S.abrir('juan@x.com'); await calma(30);
  const URL1 = CASOS[0];
  const s1 = h.S.de('p:r-1', URL1);
  ok(/aki_policy=profile_small$/.test(s1), 'la primera vez sale la previa de 48 px mientras se arma la buena');
  await calma(40);
  ok(h.red.length === 1 && /profile_x_medium/.test(h.red[0]), 'se baja una sola vez y en 225 px (nunca la grande)');
  const s2 = h.S.de('p:r-1', URL1);
  ok(/^data:image\/jpeg;base64,MINI0\.8-1$/.test(s2), 'después sale la miniatura (JPEG) guardada');
  ok(h.eventos.some((e) => e.type === 'sa-fotos'), 'avisa a la página («sa-fotos») para que repinte');
  h.S.guardarDatos('ct:55550108.k1', 'data:image/jpeg;base64,GRANDE'); await calma(30);
  /* Segunda apertura: la fila viene de la copia del teléfono, sin URL. */
  h = abrirHub(idb); h.S.abrir('juan@x.com'); await calma(30);
  ok(h.S.de('p:r-1', '') === s2 && h.red.length === 0, 'segunda apertura: la cara sale del teléfono sin internet aunque la fila no traiga la URL');
  ok(h.S.de('p:r-1', URL1) === s2 && h.red.length === 0, 'con la misma URL tampoco se vuelve a bajar');
  ok(/^data:image\/jpeg;base64,MINI/.test(h.S.de('ct:55550108.k1', '')), 'la foto del contacto se guardó chica y sale sin pedirla al Apps Script');
  h.S.de('p:r-1', 'https://a0.muscache.com/im/pictures/user/otra.jpg'); await calma(40);
  ok(h.red.length === 1 && h.S.de('p:r-1', 'https://a0.muscache.com/im/pictures/user/otra.jpg') !== s2, 'si la persona cambia de foto, se baja la nueva y reemplaza a la vieja (la clave es la persona)');
  /* Sin CORS: queda la URL chica. */
  const h2 = abrirHub(idbFalso(), { sinCors: true }); h2.S.abrir('juan@x.com'); await calma(30);
  h2.S.de('p:r-9', URL1); await calma(40);
  ok(h2.S.de('p:r-9', '') === h2.S.mini(URL1), 'si el sitio no deja leer la foto, se guarda la URL chica (la pone la caché del navegador)');

  /* ── 4 · Dueño y cerrar sesión ── */
  h = abrirHub(idb); h.S.abrir('otra@x.com'); await calma(30);
  ok(h.S.de('p:r-1', '') === '' && Object.keys(idb.bases.sa_fotos || {}).filter((k) => k !== '__dueno').length === 0, 'otra persona en el mismo teléfono no ve las caras de la anterior (se vacía)');
  h.S.de('p:r-2', URL1); await calma(40); h.S.borrar();
  ok(!idb.bases.sa_fotos && h.S._cuantas() === 0, 'cerrar sesión borra las caras guardadas');
  ok(/copiasBorrar\(\) \{[\s\S]*?SAFotos\.borrar\(\)/.test(HUB) && /copiasRevisar\(\) \{[\s\S]*?if \(!yo\) \{ this\.copiasBorrar\(\); return; \}\n\s*if \(window\.SAFotos\) SAFotos\.abrir\(yo\);/.test(HUB), 'el Hub las abre con la sesión de quien mira y las borra con las demás copias');

  /* ── 5 · Nunca un hueco ── */
  const caras = ['c', 'l', 'r'].map((v) => new RegExp('<span class="bj-ini" style="background: \\{\\{ ' + v + '\\.iniBg \\}\\}">\\{\\{ ' + v + '\\.iniciales \\}\\}</span><sc-if value="\\{\\{ ' + v + '\\.hayFoto \\}\\}"[^>]*><img class="sa-foto" src="\\{\\{ ' + v + '\\.foto \\}\\}"').test(HUB));
  ok(caras.every(Boolean), 'en los círculos y en las dos listas las iniciales van siempre y la foto encima: ' + caras.join(','));
  ok(!/<sc-if value="\{\{ [clr]\.noFoto \}\}"/.test(HUB), 'las iniciales ya no dependen de que falte la foto');
  ok(/\.bj-hueco > img\.sa-foto\{ position:absolute;[^}]*background:transparent; \}/.test(HUB) && /\.bj-av > img\.sa-foto\{ position:absolute;[^}]*background:transparent; \}/.test(HUB), 'la foto va encima y transparente mientras carga (se ven las iniciales)');
  const t = { tagName: 'IMG', classList: { contains: (c) => c === 'sa-foto' }, style: {}, getAttribute: () => 'x' };
  h.oyentes.error({ target: t });
  ok(t.style.visibility === 'hidden', 'una foto rota se esconde y quedan las iniciales');

  /* ── 6 · De a 4 y en orden ── */
  const h3 = abrirHub(idbFalso()); h3.S.abrir('juan@x.com'); await calma(30);
  for (let i = 0; i < 10; i++) h3.S.de('p:q' + i, 'https://a0.muscache.com/im/pictures/user/q' + i + '.jpg');
  await calma(80);
  ok(h3.max() <= 4 && h3.red.length === 10, 'a lo mucho 4 descargas a la vez (' + h3.max() + ') y todas terminan');
  ok(/q0\.jpg/.test(h3.red[0]) && /q1\.jpg/.test(h3.red[1]), 'primero lo que se pidió primero (lo que se pinta arriba)');
  ok(/precargar\(items\) \{[\s\S]*?requestIdleCallback/.test(SAF) && /\n {2}fotosPrecargar\(inbox\) \{[\s\S]*?SAFotos\.precargar/.test(HUB) && /self\.fotosPrecargar\(data\.inbox\);/.test(HUB), 'al llegar la bandeja se precargan las caras más recientes, cuando la página está libre');
  ok(/if \(SAFotos\.de\("ct:" \+ k, ""\)\)/.test(HUB) && /SAFotos\.guardarDatos\("ct:" \+ k, f\[k\]\)/.test(HUB) && /this\._fotoCtVuelo >= 3/.test(HUB), 'la foto del contacto: lo guardado no se pide, lo que llega se guarda y hasta 3 pedidos a la vez');

  /* ── 7 · Las páginas de Alma que leen la bandeja ── */
  const caja = () => { const hijos = []; return { hijos, firstChild: null, insertBefore: (n) => { hijos.unshift(n); } }; };
  const idb7 = idbFalso();
  let h7 = abrirHub(idb7, { sesion: 'Juan@x.com' }); h7.S.abrirSesion(); await calma(30);
  h7.S.de('p:r-1', URL1); await calma(40);                         /* el Hub ya bajó la cara de la conversación r-1 */
  const enHub = h7.S.de('p:r-1', URL1);
  h7 = abrirHub(idb7, { sesion: 'juan@x.com' }); h7.S.abrirSesion(); await calma(30);   /* luego se abre la bandeja */
  const P1 = { id: 'p:r-0', nombre: 'Huésped Uno', foto: URL1, foto_contacto: '', convs: [{ conv_id: 'r-0', foto: '' }, { conv_id: 'r-1', foto: URL1 }] };
  const c1 = caja(), im1 = h7.S.cara(c1, P1);
  ok(im1 && c1.hijos[0] === im1 && im1.className === 'sa-foto' && im1.at['data-fid'] === 'p:r-1', 'SAFotos.cara pone la foto (img.sa-foto) encima de lo que ya tiene la caja, con la clave del Hub («p:<conversación de esa foto>»)');
  ok(/^data:image\/jpeg;base64,MINI/.test(enHub) && im1.at.src === enHub && h7.red.length === 0, 'la cara que ya bajó el Hub sale al instante en la bandeja, sin internet');
  const c2 = caja(), im2 = h7.S.cara(c2, { id: 'p:wa:1', nombre: 'Sin Foto', foto: '', convs: [{ conv_id: 'wa:1' }] });
  ok(im2.at.src == null && im2.style.visibility === 'hidden', 'sin foto ni copia: la foto queda escondida y se ven las iniciales (nunca un círculo vacío)');
  const URL3 = 'https://a0.muscache.com/im/pictures/user/tres.jpg?aki_policy=profile_large';
  const im3 = h7.S.cara(caja(), { id: 'p:r-3', nombre: 'Tres', foto: URL3, convs: [{ conv_id: 'r-3', foto: URL3 }] });
  ok(/aki_policy=profile_small$/.test(im3.at.src), 'una cara nueva sale primero en 48 px');
  await calma(40);
  ok(/^data:image\/jpeg;base64,MINI/.test(im3.at.src) && h7.red.length === 1 && /profile_x_medium/.test(h7.red[0]), 'y cuando llega la miniatura la foto se pone al día sola (sin repintar la página), bajada una vez en 225 px');
  h7.S.guardarDatos('ct:55550199.k2', 'data:image/jpeg;base64,CT'); await calma(30);
  const im4 = h7.S.cara(caja(), { id: 'p:wa:2', nombre: 'Contacto', foto: '', foto_contacto: '55550199.k2', convs: [{ conv_id: 'wa:2' }] });
  ok(/^data:image\/jpeg;base64,MINI/.test(im4.at.src), 'sin foto de la persona, la del contacto que el Hub ya guardó');
  const h7b = abrirHub(idb7, { sesion: 'juan@x.com' }); h7b.S.abrirSesion(); await calma(30);
  h7b.S.precargarPersonas([P1, { id: 'p:r-8', foto: 'https://a0.muscache.com/im/pictures/user/ocho.jpg', convs: [{ conv_id: 'r-8', foto: 'https://a0.muscache.com/im/pictures/user/ocho.jpg' }] }]); await calma(40);
  ok(h7b.red.length === 1 && /ocho\.jpg/.test(h7b.red[0]), 'precargarPersonas baja solo lo que falta en el teléfono');
  const h7c = abrirHub(idb7, { sesion: '' }); h7c.S.abrirSesion(); await calma(10);
  ok(!idb7.bases.sa_fotos, 'sin sesión, las caras guardadas se borran');
  /* Leer un solo hilo ({ op: "hilo" }, los Mensajes del huésped del Tablero bento, #1639) no pinta caras: no cuenta. */
  const conBandeja = PAGINAS.filter((p) => /\b(ALMA|A)\.bandeja\((?!\{ op: "hilo")/.test(p.s));
  ok(conBandeja.length >= 2 && ['alma/bandeja.html', 'alma/conversaciones.html'].every((f) => conBandeja.some((p) => p.f === f)), 'las páginas de Alma que leen la bandeja: ' + conBandeja.map((p) => p.f).join(', '));
  conBandeja.forEach((p) => {
    const falta = [];
    if (!/<script src="\.\.\/js\/sa-fotos\.js\?v=[^"]+"><\/script>/.test(p.s)) falta.push('cargar ../js/sa-fotos.js');
    if (!/SAFotos\.cara\(/.test(p.s)) falta.push('pintar cada cara con SAFotos.cara(caja, persona)');
    if (!/SAFotos\.precargarPersonas\(/.test(p.s)) falta.push('SAFotos.precargarPersonas(lista) al llegar la lista');
    if (!/SAFotos\.abrirSesion\(\)/.test(p.s)) falta.push('SAFotos.abrirSesion() al abrir');
    if (/(backgroundImage|\.src)\s*=[^;\n]*\b(foto_contacto|foto)\b(?!s)/.test(p.s.replace(/\b(m|x)\.fotos\b/g, ''))) falta.push('no poner la foto directo (background-image o src): pásala por SAFotos.cara');
    if (!/\.av > img\.sa-foto \{ position: absolute;[^}]*background: transparent; \}/.test(p.s)) falta.push('la regla .av > img.sa-foto (encima y transparente)');
    ok(!falta.length, p.f + ' pinta las caras con SAFotos' + (falta.length ? ': falta ' + falta.join('; ') : ''));
  });
  process.exit(fallo);
})().catch((e) => { console.log('::error::' + (e.stack || e)); process.exit(1); });
