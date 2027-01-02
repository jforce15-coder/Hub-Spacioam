/* ═══ BOTS DE PRUEBA ═══════════════════════════════════════════════════════════════════════════════════════
   Usuarios ficticios que entran a cada página del Hub y de la app de Alma después de un cambio y la usan como
   personas distintas: con teléfono chico o grande, apurados, sin internet, escribiendo cosas raras a propósito, o con el
   servidor fallando. Buscan errores, problemas de visualización y de formato, botones tapados o muy chicos, cosas
   que se salen de la pantalla e imágenes rotas.

   NO DEJAN NINGÚN REGISTRO: todo lo que va al servidor (Apps Script, login, WhatsApp, cualquier POST) se responde aquí
   mismo con datos de prueba; nada sale a internet salvo leer archivos (fuentes, librerías). Cada bot usa un navegador
   nuevo y vacío que se borra al terminar.

   Uso:  node bots.mjs                     prueba esta copia del repositorio (antes de unir un PR)
         node bots.mjs --vivo              prueba hub.spacioam.com ya publicado (después de unir), igual sin registros
         node bots.mjs --paginas alma/inicio.html,alma/correos.html
         node bots.mjs --mapa              solo recorre el mapa de funciones (docs/mapa-funciones.json)
         node bots.mjs --parte 2/4         hace solo su parte (páginas, usuarios y mapa) y deja salida/parte.json; después
                                           node informe.mjs <carpeta con las partes> las junta en un solo informe
   Además de los usuarios ficticios, recorren el MAPA DE FUNCIONES: por cada función que Juan usa, abren su página y
   comprueban que se ve lo que debe verse (y, si dice «tocar», que al tocar aparece lo de «luego»). Lo que falta va al
   informe como «Función del mapa que no se ve».
   Sin acceso a unpkg/jsdelivr (una sesión con red cerrada): CDN_LOCAL=<carpeta node_modules con react, react-dom…>
   sirve esas librerías desde ahí. CHROMIUM_PATH=<chromium> usa otro navegador.
   Deja: salida/informe.md (para el PR o el aviso), salida/informe.json y capturas de lo que falló. */
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { revisar } from './revisar.mjs';
import { escribirInforme, leerParte, meToca } from './informe.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = path.join(RAIZ, 'pruebas', 'salida');
const ARG = process.argv.slice(2);
const VIVO = ARG.includes('--vivo');
const SOLO = (ARG[ARG.indexOf('--paginas') + 1] || '').split(',').filter((x) => ARG.includes('--paginas') && x);
const SOLO_MAPA = ARG.includes('--mapa');
const PARTE = ARG.includes('--parte') ? leerParte(ARG[ARG.indexOf('--parte') + 1]) : null;
const MAPA = JSON.parse(fs.readFileSync(path.join(RAIZ, 'docs', 'mapa-funciones.json'), 'utf8')).funciones.filter((f) => f.bot && (!SOLO.length || SOLO.includes(f.bot.pagina)));
const CDN_LOCAL = process.env.CDN_LOCAL || '';

/* Las páginas: todas las .html del repositorio menos el sistema de diseño, herramientas y redirecciones. docs/ queda fuera:
   sus .html son plantillas para las sesiones de Claude (docs/plantillas), no pantallas, y no se publican (Hub #1604). */
const FUERA = /^(ds|tools|assets|login|correo-puente|pruebas|apps-script|docs)\/|^(design-system|claude|diagnostico)\.html$|alma\/google\.html$/;
function paginas() {
  if (SOLO.length) return SOLO;
  const out = [];
  (function andar(d) {
    for (const f of fs.readdirSync(path.join(RAIZ, d), { withFileTypes: true })) {
      const r = path.posix.join(d, f.name);
      if (f.name.startsWith('.') || f.name === 'node_modules') continue;
      if (f.isDirectory()) { if (!FUERA.test(r + '/')) andar(r); }
      else if (f.name.endsWith('.html') && !FUERA.test(r)) out.push(r);
    }
  })('');
  return out.sort();
}

/* ── Los usuarios ficticios ── */
const RARO = ['', ' ', 'a'.repeat(4000), '😀🏠🔑✨'.repeat(30), '<img src=x onerror=alert("xss-bot")>', '"; DROP TABLE reservas; --', '../../etc/passwd', '-1', '9'.repeat(40), 'ñandú ÁÉÍÓÚ ü'];
const BOTS = [
  { id: 'ana', nombre: 'Ana · iPhone SE', disp: devices['iPhone SE'], estilo: 'normal' },
  { id: 'beto', nombre: 'Beto · iPhone Pro Max, impaciente', disp: devices['iPhone 15 Pro Max'], estilo: 'apurado' },
  { id: 'carla', nombre: 'Carla · iPad, se queda sin internet', disp: devices['iPad (gen 7)'], estilo: 'sin_red' },
  { id: 'dani', nombre: 'Dani · computadora, escribe cosas raras', disp: { viewport: { width: 1280, height: 800 } }, estilo: 'raro' },
  { id: 'eli', nombre: 'Eli · iPhone, el servidor falla', disp: devices['iPhone 13'], estilo: 'servidor_falla' }
];

/* ── Un servidor falso: responde lo que el Hub respondería, con datos de prueba ── */
const AHORA = new Date().toISOString();
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' } };
const FICHA = {
  verify: { ok: true, profile: PERFIL },
  areas: { ok: true, sin_clasificar: 1, archivadas: 0,
    areas: ['proposito', 'relaciones', 'finanzas', 'health', 'comunidad', 'espiritualidad'].map((k, i) => ({ k, n: ['Propósito', 'Relaciones', 'Finanzas', 'Health', 'Comunidad', 'Esencia'][i], d: 'Área de prueba', total: 1,
      proyectos: i ? [] : [{ k: 'spacio', n: 'Spacio AM', d: 'Proyecto de prueba', apps: [{ n: 'Hub', d: 'Centro', url: 'https://hub.spacioam.com' }] }],
      conversaciones: [{ clave: 'alma:p' + i, titulo: 'Conversación de prueba con un título bastante largo para ver si se corta bien', fuente: 'Alma · Chat', texto: 'Texto de prueba', ts: AHORA, guardado: 'temporal', vence: AHORA }] })),
    cajones: ['ideas', 'interes', 'ocio'].map((k) => ({ k, n: k, d: 'Cajón de prueba', proyectos: [], conversaciones: [], total: 0 })) },
  agentes: { ok: true, agentes: [{ id: 'operaciones', nombre: 'Operaciones', rol: 'Jefe de operaciones', mision: 'Prueba', horas: '7', dias: '1,2,3', estado: 'activo', presupuesto_usd: 10, gasto_mes: 1.5, ultima: AHORA, informe: 'Informe de prueba' }], propuestas: [],
    /* El organigrama vivo (apps-script/organigrama.js, orgSistema_): el Hub siempre manda «sistema»; sin él la página esconde
       #org-vivo y el mapa de funciones lo daba por roto (Hub #1653). */
    sistema: { ts: Date.now(), hechas_hoy: 1,
      nodos: [{ k: 'juan', n: 'Juan', tipo: 'persona', c: '#E8ECF9', padre: '', pr: 'Lo que pide Juan' }, { k: 'cuatro', n: 'Los 4', tipo: 'cuatro', c: '#9EABD9', ico: 'cuatro', padre: '', pr: 'Los 4 Fantásticos' },
        { k: 'operaciones', n: 'Operaciones', tipo: 'area', c: '#BCC6E8', ico: 'vuelta', padre: '', pr: 'Equipo de agentes › Operaciones' }, { k: 'claudio', n: 'Claudio', tipo: 'claudio', c: '#FF9A3C', ico: 'codigo', padre: '', pr: 'Desarrollo (Claudio)' }],
      tareas: [{ id: 't1', en: 'operaciones', e: 'curso', n: 'Tarea de prueba', pidio: 'su horario', porque: 'Prueba', destraba: '', viaje: '', desde: Date.now(), pr: '' }] } },
  /* El progreso de cada pedido (apps-script/progreso.js, progresoLista_), uno por sección. Sin esta ficha la página recibía
     una respuesta sin «pedidos» y se rompía (Hub #1856); esa defensa la cuida .github/progreso.js. */
  progreso_lista: { ok: true, linea: ['recibido', 'analizando', 'construyendo', 'probando', 'unido', 'publicado', 'en_app'], etapas: [], roles: {}, fijados: [], lugares: 3, usados: 1,
    grupos: ['trabajando', 'cola', 'decision', 'frenada', 'lista'],
    pedidos: [['decision', 'Espera tu decisión', 'decision', { tipo: 'opciones', id: 'pr1', pregunta: '¿Cuál prefieres?', opciones: ['Sí', 'No'], recomendada: 'Sí' }], ['trabajando', 'Construyendo', ''], ['cola', 'Recibido', ''],
      ['frenada', 'Detenido', 'detenido', { tipo: 'reintentar', id: 'pr4', pregunta: 'Falló la prueba' }], ['lista', 'En tu app', '']].map(([g, t, tono, accion], i) => ({ id: 'pr' + (i + 1), nombre: 'Pedido de prueba ' + (i + 1), corto: 'Prueba', grupo: g, motivo: '', turno: 1, lugar: 1,
      etapa: { k: 'construyendo', t, rol: 'buscador', quien: 'Buscador', n: 2, tono, frase: 'Va bien', hecho: g === 'lista' }, accion: accion || null, log: [{ k: 'recibido', t: 'Recibido', frase: 'Lo pediste', ts: Date.now() }] })) },
  correos: { ok: true, resumen: { responder: 1, autorizacion: 1, leer: 1, fyi: 1, seguimiento: 1 },
    hilos: [{ hilo: 'h1', cuenta: 'bot@prueba.spacioam.com', asunto: 'Reserva de diciembre', estado: 'borrador', borrador: 'Hola Ana, gracias por escribir.\n\nAlma\nSpacio AM', actualizado: AHORA },
      { hilo: 'h2', cuenta: 'bot@prueba.spacioam.com', asunto: 'Cotización de limpieza', estado: 'enviado', borrador: '', actualizado: AHORA, seguimiento: true }], cuentas: [{ cuenta: 'bot@prueba.spacioam.com', proyecto: 'Spacio AM', ultima: AHORA, entrega: {} }],
    responder: [{ id: 'c1', cuenta: 'bot@prueba.spacioam.com', de: 'huesped@ejemplo.com', de_nombre: 'Huésped de Prueba', asunto: '¿Tienen disponibilidad?', fragmento: 'Hola, quisiera saber…', fecha: AHORA, urgente: 'si' }],
    codigos: [{ de_nombre: 'Servicio', asunto: 'Tu código', codigo: '123456', cuenta: 'bot@prueba.spacioam.com', fecha: AHORA }],
    verificacion: [{ id: 'v1', de_nombre: 'Notion', asunto: 'Confirma tu correo', enlace: '#', cuenta: 'bot@prueba.spacioam.com', fecha: AHORA }],
    autorizacion: [{ id: 'a1', de_nombre: 'Banco de Prueba', asunto: 'Aprueba el cargo de US$120', fragmento: 'Compra en línea', enlace: '#', cuenta: 'bot@prueba.spacioam.com', fecha: AHORA }],
    proyectos: [{ k: 'Spacio AM', n: 'Spacio AM', total: 1, correos: [{ id: 'p1', asunto: 'Llegada tarde', de: 'x@ejemplo.com', cuenta: 'bot@prueba.spacioam.com', fecha: AHORA }] }],
    fyi: [{ id: 'f1', asunto: 'Recibo de pago', de: 'recibos@ejemplo.com', cuenta: 'bot@prueba.spacioam.com', fecha: AHORA }],
    promociones: [{ de: 'ofertas@ejemplo.com', de_nombre: 'Tienda', cuenta: 'bot@prueba.spacioam.com', total: 4, spam: 0.1, desuscribir: true, correos: [{ id: 'pr1', asunto: '50% de descuento', fragmento: 'Solo hoy' }] }],
    spam: [{ de: 'premio@ejemplo.biz', de_nombre: 'Premios', cuenta: 'bot@prueba.spacioam.com', total: 2, spam: 0.9, desuscribir: true, correos: [{ id: 's1', asunto: '¡Ganaste!', fragmento: 'Reclama ya' }] }] }
};
function respuesta(cuerpo, estilo, n) {
  if (estilo === 'servidor_falla') {   // a propósito: errores, respuestas rotas y lentitud
    const m = n % 3;
    if (m === 0) return { status: 500, body: 'Error interno de prueba' };
    if (m === 1) return { status: 200, body: '{"ok": tru' };
    return { status: 200, body: JSON.stringify({ ok: false, error: 'Falla de prueba del servidor' }), lento: 6000 };
  }
  let b = {}; try { b = JSON.parse(cuerpo || '{}'); } catch (e) {}
  const j = FICHA[b.action] || { ok: true, prueba: true };
  return { status: 200, body: JSON.stringify(j) };
}

/* ── Servidor local (para probar esta copia del repositorio) ── */
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.wav': 'audio/wav', '.webmanifest': 'application/manifest+json' };
function servir() {
  return new Promise((ok) => {
    const tipos = TIPOS;
    const s = http.createServer((q, r) => {
      let f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]));
      if (!f.startsWith(RAIZ)) { r.writeHead(403); return r.end(); }
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!fs.existsSync(f)) { r.writeHead(404); return r.end('no existe'); }
      r.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => ok({ s, base: 'http://127.0.0.1:' + s.address().port + '/' }));
  });
}

/* La entrada de Alma: los botones caen con peso y, mientras vuelan, su capa baja debajo de la roca a propósito
   (js/alma-fisica.js, capaVuelo). Lo tapado se mira cuando ya aterrizaron (Hub #1264: a los 1,5 s la barra del Tablero
   seguía en el aire y salía «tapada»). Sin física en la página, no espera nada. */
async function asentada(page) {
  await page.waitForFunction(() => { try { return !window.AlmaFisica || !window.AlmaFisica.estado().bajas; } catch (e) { return true; } }, null, { timeout: 8000, polling: 200 }).catch(() => {});
}

/* En vivo, cada archivo del sitio se baja UNA vez por corrida y los demás bots usan esa copia: cada corrida gastaba unas 7,000
   lecturas de Cloudflare y el 1-ene-2027, con varias uniones, se acabaron las 100,000 del día y se cayeron todas las páginas.
   Un archivo que falla no se guarda. Decisión 273 (docs/decisiones/273-las-paginas-no-se-caen-sin-kv.md) */
const BAJADOS = new Map();
async function delSitio(route, u) {
  if (!BAJADOS.has(u)) BAJADOS.set(u, route.fetch({ maxRedirects: 0, timeout: 20000 }).then(async (r) => ({ status: r.status(), headers: r.headers(), body: await r.body() })));
  const guardado = BAJADOS.get(u);
  let r;
  try { r = await guardado; } catch (e) { BAJADOS.delete(u); return route.continue().catch(() => {}); }
  if (r.status >= 400) BAJADOS.delete(u);
  const headers = { ...r.headers }; delete headers['content-encoding']; delete headers['content-length'];
  return route.fulfill({ status: r.status, headers, body: r.body }).catch(() => {});
}

/* ── Un bot en una página ── */
async function contexto(browser, bot, conSesion) {
  const ctx = await browser.newContext({ ...bot.disp, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
  // la sesión ficticia (el «login» lo contesta el servidor falso)
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  if (conSesion) await ctx.addInitScript((s) => { try { localStorage.setItem('sa_auth', s); } catch (e) {} }, ses);
  let n = 0;
  await ctx.route('**/*', async (route) => {
    const q = route.request(), u = q.url(), m = q.method();
    if (/script\.google(usercontent)?\.com/.test(u)) {   // Apps Script (Hub, login): servidor falso, nada se guarda
      const r = respuesta(q.postData(), bot.estilo, n++);
      if (r.lento) await new Promise((ok) => setTimeout(ok, r.lento));
      return route.fulfill({ status: r.status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: r.body });
    }
    if (!VIVO && /^https:\/\/hub\.spacioam\.com\//.test(u)) {   // esta copia, no la publicada
      let f = path.join(RAIZ, decodeURIComponent(new URL(u).pathname));
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!f.startsWith(RAIZ) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'no existe' });
      return route.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    }
    const cdn = CDN_LOCAL && u.match(/^https:\/\/(?:unpkg\.com|cdn\.jsdelivr\.net\/npm)\/((?:@[^/]+\/)?[^@/]+)@[^/]+\/([^?#]*)/);
    if (cdn && fs.existsSync(path.join(CDN_LOCAL, cdn[1], cdn[2]))) return route.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(CDN_LOCAL, cdn[1], cdn[2])) });
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"prueba":true}' });   // ninguna escritura sale
    if (/onesignal|firebase|googletagmanager|google-analytics|facebook|hotjar/.test(u)) return route.abort();
    if (VIVO && m === 'GET' && /^https:\/\/hub\.spacioam\.com\//.test(u) && !q.headers().range) return delSitio(route, u);
    return route.continue();
  });
  return ctx;
}

/* Abrir una página: si se queda colgada una vez (#1177: Ajustes → Casa no terminó de cargar en 25 s y al repetir cargó en
   2 s), se intenta otra vez antes de contarla como «no carga». Igual que con los 5xx: solo cuenta si sigue fallando. */
async function abrir(page, url) {
  try { return await page.goto(url, { waitUntil: 'load', timeout: 25000 }); }
  catch (e) { if (!/Timeout/i.test(e.message)) throw e; await page.waitForTimeout(2000); return await page.goto(url, { waitUntil: 'load', timeout: 25000 }); }
}

async function probar(browser, base, pag, bot) {
  let sinRed = false;   // Carla apaga el internet a propósito: lo que no descarga después no es un error de la página
  const hallazgos = [], anota = (nivel, que, detalle) => {
    if (sinRed && /Imágenes rotas|Archivo que no carga|Error en la consola/.test(que)) return;
    hallazgos.push({ pagina: pag, bot: bot.nombre, nivel, que, detalle: String(detalle || '').slice(0, 300) });
  };
  const ctx = await contexto(browser, bot, true);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => anota('grave', 'Error de JavaScript', e.message));
  /* Lo que no cuenta: el servidor falso que falla a propósito, la página de login de Google (respaldo sin sesión), y
     los {{ … }} que el navegador pide un instante antes de que la página los llene. */
  const ruido = (t) => /script\.google(usercontent)?\.com|accounts\.google\.com|%7B%7B|\{\{/.test(t);
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon/i.test(m.text()) && !ruido(m.text())) anota('media', 'Error en la consola', m.text()); });
  page.on('dialog', async (d) => { if (/xss-bot/.test(d.message())) anota('grave', 'Se ejecutó código escrito por el usuario (XSS)', d.message()); await d.dismiss().catch(() => {}); });
  /* Solo archivos de esta app (en vivo, base es '' y antes contaba cualquier dominio: las otras apps y el servidor falso). */
  /* Un 5xx de GitHub Pages suele ser un tropiezo de un segundo: se vuelve a pedir una vez y solo cuenta si sigue fallando. */
  const repasos = [];
  page.on('response', (r) => {
    const u = r.url(), st = r.status();
    if (st < 400 || !((base && u.startsWith(base)) || /^https:\/\/hub\.spacioam\.com\//.test(u)) || /favicon/.test(u) || ruido(u)) return;
    const nota = (s) => anota('media', 'Archivo que no carga (' + s + ')', base ? u.replace(base, '/') : u);   // en vivo base es '': antes salía «/https://…» (Hub #1856)
    if (st < 500) return nota(st);
    repasos.push(new Promise((ok) => setTimeout(ok, 2000)).then(() => ctx.request.get(u, { timeout: 10000 }))
      .then((o) => { if (!o.ok()) nota(o.status()); }, () => nota(st)));
  });
  const url = (VIVO ? 'https://hub.spacioam.com/' : base) + pag;
  try { await abrir(page, url); } catch (e) { anota('grave', 'La página no carga', e.message); await ctx.close(); return hallazgos; }
  await page.waitForTimeout(1500);
  await asentada(page);
  /* La dirección donde quedó la página: en vivo, Cloudflare manda /alma/casa.html a /alma/casa. Si se comparaba con la
     pedida, el bot creía que se había ido, daba «atrás» y quedaba en una pestaña vacía (falsas «Pantalla en blanco»). */
  const aqui = page.url().split('#')[0];
  const foto = async (que) => { try { const f = bot.id + '-' + pag.replace(/[\/.]/g, '_') + '-' + que + '.png'; await page.screenshot({ path: path.join(SALIDA, f) }); return f; } catch (e) { return ''; } };
  const mirar = async (momento) => {
    /* lo tapado solo se mira al abrir: después de tocar, un panel o una hoja abierta tapa el fondo a propósito */
    const r = await revisar(page, momento === 'al abrir').catch(() => null); if (!r) return;
    if (r.vacia) anota('grave', 'Pantalla en blanco ' + momento, await foto('blanco'));
    if (r.desborde.length) anota('media', 'Algo se sale de la pantalla (scroll horizontal) ' + momento, r.desborde.join(' · ') + ' — ' + await foto('desborde'));
    if (r.tapados.length) anota('media', 'Botones tapados por otra cosa ' + momento, r.tapados.join(' · '));
    /* Una imagen que tropezó con un 5xx de GitHub Pages queda rota aunque el archivo esté bien: se vuelve a cargar una vez
       (sin caché) y solo cuenta si sigue sin verse. Así una foto dañada o que no existe sigue contando. */
    const rotas = r.imagenes.length ? await page.evaluate((srcs) => Promise.all(srcs.map((u) => new Promise((ok) => {
      const im = new Image(), fin = (bien) => ok(bien ? '' : u); setTimeout(() => fin(false), 8000);
      im.onload = () => fin(im.naturalWidth > 0); im.onerror = () => fin(false);
      im.src = u + (u.indexOf('?') < 0 ? '?' : '&') + 'repaso=' + Date.now();
    }))).then((l) => l.filter(Boolean)), r.imagenes).catch(() => r.imagenes) : [];
    if (rotas.length) anota('media', 'Imágenes rotas', rotas.map((u) => u.slice(0, 90)).join(' · '));
    if (r.cortados.length) anota('leve', 'Texto cortado en botones o títulos', r.cortados.join(' · '));
    if (r.chicos.length && momento === 'al abrir') anota('leve', 'Botones muy chicos para el dedo (menos de 30 px)', r.chicos.join(' · '));
  };
  await mirar('al abrir');
  if (bot.estilo === 'sin_red') { await ctx.setOffline(true); sinRed = true; }
  // escribir: lo normal o, a propósito, cosas raras
  const campos = await page.$$('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]), textarea');
  for (const [i, c] of campos.slice(0, 6).entries()) {
    try { if (!(await c.isVisible())) continue; await c.fill(bot.estilo === 'raro' ? RARO[i % RARO.length] : 'Prueba ' + (i + 1), { timeout: 1500 }); if (bot.estilo === 'raro') await c.press('Enter', { timeout: 1000 }); } catch (e) {}
  }
  // tocar: todo lo que se pueda tocar (sin salir a otras páginas); el apurado toca dos y tres veces seguidas
  const toques = await page.$$('button, [role=button], a[href^="#"], summary, .area, .esf');
  for (const t of toques.slice(0, 18)) {
    try {
      if (!(await t.isVisible())) continue;
      if (bot.estilo === 'apurado') { await t.click({ timeout: 1200, clickCount: 2 }); await t.click({ timeout: 800, clickCount: 3 }).catch(() => {}); }
      else await t.click({ timeout: 1500 });
      await page.waitForTimeout(bot.estilo === 'apurado' ? 60 : 250);
      if (!page.url().startsWith(aqui)) {
        await page.goBack({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(400);
        /* Sin internet, «atrás» queda en la página de error del navegador (alma/mapas.html: Volver lleva al inicio) y el bot
           la contaba como «Pantalla en blanco» (Hub #1264): vuelve con internet un momento y lo apaga otra vez. */
        if (!page.url().startsWith(aqui)) {
          if (sinRed) await ctx.setOffline(false);
          await page.goto(aqui, { waitUntil: 'load', timeout: 25000 }).catch(() => {}); await page.waitForTimeout(400);
          if (sinRed) await ctx.setOffline(true);
        }
      }
    } catch (e) {}
  }
  await page.waitForTimeout(bot.estilo === 'servidor_falla' ? 7000 : 800);
  await mirar('después de usarla');
  if (bot.estilo === 'apurado') { try { await page.setViewportSize({ width: bot.disp.viewport.height, height: bot.disp.viewport.width }); await page.waitForTimeout(500); await mirar('con el teléfono de lado'); } catch (e) {} }
  await Promise.all(repasos);
  await ctx.close();   // el navegador del bot se borra entero: no queda nada
  return hallazgos;
}

/* ── El mapa de funciones: cada función que Juan usa, comprobada en su página ── */
const MAPA_DISP = { telefono: { id: 'mapa', nombre: 'Mapa · iPhone', disp: devices['iPhone 13'], estilo: 'normal' }, computadora: { id: 'mapa', nombre: 'Mapa · computadora', disp: { viewport: { width: 1280, height: 800 } }, estilo: 'normal' } };
async function recorrerFuncion(browser, base, f) {
  const b = f.bot, falta = []; let bot = MAPA_DISP[b.ancho || 'telefono'];
  /* pantalla_app: la app de Alma ocupa el iPhone entero (390 × 844). El iPhone 13 del navegador mide 390 × 664 (Safari con
     sus barras) y ahí Alma guía no cabe arriba de la roca y no sale a propósito (js/alma-guia.js, lugar; Hub #1856). */
  if (b.pantalla_app) bot = { ...bot, disp: { ...bot.disp, viewport: { width: 390, height: 844 } } };
  const ctx = await contexto(browser, bot, !b.sin_sesion);
  const page = await ctx.newPage();
  const verse = async (sel) => { try { await page.locator(sel).first().waitFor({ state: 'visible', timeout: 5000 }); return true; } catch (e) { return false; } };
  const dice = async (tx) => (await page.evaluate(() => document.body ? document.body.innerText : '').catch(() => '')).toLowerCase().indexOf(tx.toLowerCase()) >= 0;
  try {
    await abrir(page, (VIVO ? 'https://hub.spacioam.com/' : base) + b.pagina);
    await page.waitForTimeout(1200);
    for (const s of b.ver || []) if (!(await verse(s))) falta.push('no se ve ' + s);
    if (b.texto && !(await dice(b.texto))) falta.push('no dice «' + b.texto + '»');
    if (b.tocar && !falta.length) {
      try {
        await asentada(page);
        /* Lo que levita con la física (Ajustes, de vidrio) se mece siempre unas décimas de píxel y Playwright espera que se
           quede quieto (Hub #1264: «no se puede tocar #b-ajustes»). Si no se queda quieto, se toca igual, pero solo si en
           su centro está él (que nada lo tape). */
        const el = page.locator(b.tocar).first();
        await el.click({ timeout: 2500 }).catch(async (e) => {
          const suyo = await el.evaluate((n) => { const r = n.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === n || n.contains(t)); }).catch(() => false);
          if (!suyo) throw e;
          await el.click({ timeout: 2500, force: true });
        }); await page.waitForTimeout(600); for (const s of b.luego || []) if (!(await verse(s))) falta.push('al tocar ' + b.tocar + ' no aparece ' + s); }
      catch (e) { falta.push('no se puede tocar ' + b.tocar); }
    }
    /* llamar: abre lo que no tiene un botón fijo con una función de la página, por su nombre (p. ej. «AlmaAlice.abrir»); nada
       de código suelto: solo un nombre con puntos que lleve a una función de window */
    if (b.llamar && !falta.length) {
      const r = await page.evaluate((n) => { if (!/^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/.test(n)) return 'nombre raro'; const fn = n.split('.').reduce((o, k) => o && o[k], window); if (typeof fn !== 'function') return 'no existe'; fn(); return ''; }, b.llamar).catch((e) => 'falló (' + String(e.message || e).slice(0, 60) + ')');
      if (r) falta.push('no se puede llamar ' + b.llamar + ': ' + r);
      else {
        /* Lo que abre la función se busca DESPUÉS de llamarla (luego, luego_texto). Antes se buscaba al abrir la página y Alma
           guía y el Mandado de transporte salían como «no se ve» estando bien (Hub #1856). */
        /* Primero el texto, y se mira seguido hasta 5 s como lo demás: la frase de Alma guía cambia cada 4 s y, si se esperaba
           antes a que se vieran los botones, en una máquina lenta ya iba por la siguiente. */
        if (b.luego_texto) {
          let dicho = false; for (const fin = Date.now() + 5000; !(dicho = await dice(b.luego_texto)) && Date.now() < fin;) await page.waitForTimeout(100);
          if (!dicho) falta.push('al llamar ' + b.llamar + ' no dice «' + b.luego_texto + '»');
        }
        for (const s of b.luego || []) if (!(await verse(s))) falta.push('al llamar ' + b.llamar + ' no aparece ' + s);
        await page.waitForTimeout(2500);
      }
    }
    /* Sin textos fuera de sus botones (Juan, 17-dic-2026, Modo Alice: «hay textos que aparecen por encima de los bordes de los
       botones»): cada elemento a la vista de sin_desborde guarda su texto adentro (nada se sale de su caja por más de 1,5 px; si
       no cabe, se corta con «…»: text-overflow ellipsis) y el botón entero cabe en la pantalla. */
    if (b.sin_desborde) {
      const malos = await page.evaluate((sels) => {
        const out = [], W = innerWidth, H = innerHeight, M = 1.5, nom = (e) => (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30);
        const visible = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; for (let a = e; a; a = a.parentElement) { const c = getComputedStyle(a); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < .05) return false; } return true; };
        for (const sel of sels) for (const el of document.querySelectorAll(sel)) {
          if (!visible(el)) continue;
          const R = el.getBoundingClientRect();
          let rueda = false; for (let a = el.parentElement; a && !rueda; a = a.parentElement) { const c = getComputedStyle(a); rueda = /auto|scroll/.test(c.overflowX + c.overflowY); }   // en una fila que se desliza, lo de afuera se alcanza deslizando
          if (!rueda && (R.left < -M || R.top < -M || R.right > W + M || R.bottom > H + M)) out.push('«' + nom(el) + '» (' + sel + ') se sale de la pantalla');
          for (const h of [el, ...el.querySelectorAll('*')]) {
            if (h !== el && !visible(h)) continue;
            let r = h.getBoundingClientRect(); const c = getComputedStyle(h);
            /* lo que una caja de adentro recorta (overflow) no se ve: cuenta solo la parte visible */
            for (let a = h.parentElement; a && a !== el; a = a.parentElement) { const k = getComputedStyle(a); if (k.overflowX !== 'visible' || k.overflowY !== 'visible') { const q = a.getBoundingClientRect(); r = { left: Math.max(r.left, q.left), right: Math.min(r.right, q.right), top: Math.max(r.top, q.top), bottom: Math.min(r.bottom, q.bottom) }; } }
            if (h !== el && (r.right - r.left < .5 || r.bottom - r.top < .5)) continue;
            const tx = [...h.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
            if (h !== el && (r.left < R.left - M || r.right > R.right + M || r.top < R.top - M || r.bottom > R.bottom + M)) { out.push('«' + nom(h) + '» se sale del borde de ' + sel); break; }
            if (tx && h.scrollWidth > h.clientWidth + 1 && c.overflowX !== 'visible' && c.textOverflow !== 'ellipsis') { out.push('«' + nom(h) + '» se corta sin «…» en ' + sel); break; }
          }
        }
        return out.slice(0, 6);
      }, [].concat(b.sin_desborde)).catch(() => ['no se pudo medir el desborde']);
      for (const m of malos) falta.push(m);
    }
    /* La roca siempre visible (Juan, 4-dic-2026): lo de arriba en el centro de la roca es la roca; también con una hoja de
       pantalla completa puesta encima en el z-index más alto que permite el tope (var(--sa-capa-tope)). */
    if (b.roca_visible) {
      const mira = () => page.evaluate(() => {
        const t = window.SANav && window.SANav.tapada ? window.SANav.tapada() : null; if (!t || !t.roca) return 'no hay roca';
        const e = document.elementFromPoint(t.roca.x, t.roca.y);
        return e && e.closest('#sa-nav-root .san-rock, #sa-nav-root .san-face, .san-dockhost .san-face, .san-slothost .san-face') ? '' : 'la tapa ' + (e ? e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') : 'nada');
      }).catch(() => 'no se pudo medir');
      let r = await mira(); if (r) falta.push('la roca no se ve (' + r + ')');
      await page.evaluate(() => { const h = document.createElement('div'); h.id = 'bot-hoja'; h.style.cssText = 'position:fixed;inset:0;z-index:var(--sa-capa-tope);background:#F3EFEA'; document.body.appendChild(h); }).catch(() => {});
      await page.waitForTimeout(1500);
      r = await mira(); if (r) falta.push('con una hoja encima la roca no se ve (' + r + ')');
    }
    /* Una sola roca (#1067): cuenta las rocas a la vista (la piedra de sa-nav y cualquier mini piedra vieja); más de una es un error. */
    if (b.una_roca) {
      const n = await page.evaluate(() => [...document.querySelectorAll('.san-rock, .sa-chat-avatar--alma, .sat-stone')].filter((e) => {
        const r = e.getBoundingClientRect(); if (!(r.width > 4 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight)) return false;
        for (let a = e; a; a = a.parentElement) { const c = getComputedStyle(a); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < .05) return false; }
        return true; }).length).catch(() => -1);
      if (n > 1) falta.push('se ven ' + n + ' rocas a la vez (debe haber una sola)');
    }
  } catch (e) { falta.push('la página no carga (' + e.message.split('\n')[0].slice(0, 80) + ')'); }
  let foto = '';
  if (falta.length) { try { foto = 'mapa-' + f.id + '.png'; await page.screenshot({ path: path.join(SALIDA, foto) }); } catch (e) { foto = ''; } }
  await ctx.close();
  return { id: f.id, funcion: f.funcion, pagina: b.pagina, ok: !falta.length, falta, foto };
}

/* ── Todo ── */
fs.rmSync(SALIDA, { recursive: true, force: true }); fs.mkdirSync(SALIDA, { recursive: true });
const srv = VIVO ? null : await servir();
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const lista = paginas(), todos = [], mapa = [];
/* El trabajo en orden, uno por uno: cada página con cada usuario y, al final, cada función del mapa. Una parte (--parte i/n)
   hace los que le tocan, de n en n; todos conservan su número para que el informe junto salga en el mismo orden. */
const trabajo = [];
if (!SOLO_MAPA) for (const pag of lista) for (const bot of BOTS) trabajo.push({ pag, bot });
for (const f of MAPA) trabajo.push({ f });
for (let n = 0; n < trabajo.length; n++) {
  if (!meToca(n, PARTE)) continue;
  const { pag, bot, f } = trabajo[n];
  if (!f) { process.stdout.write('· ' + pag + ' — ' + bot.nombre + '\n'); for (const h of await probar(browser, srv ? srv.base : '', pag, bot)) todos.push({ ...h, orden: n }); continue; }
  process.stdout.write('· mapa — ' + f.funcion + '\n');
  const r = await recorrerFuncion(browser, srv ? srv.base : '', f); mapa.push({ ...r, orden: n });
  if (!r.ok) todos.push({ pagina: r.pagina, bot: 'Mapa de funciones', nivel: 'media', que: 'Función del mapa que no se ve: ' + r.funcion, detalle: r.falta.join(' · ') + (r.foto ? ' — ' + r.foto : ''), orden: n });
}
await browser.close(); if (srv) srv.s.close();

const crudo = { vivo: VIVO, soloMapa: SOLO_MAPA, paginas: SOLO_MAPA ? [] : lista, usuarios: BOTS.map((b) => b.nombre), trabajo: trabajo.length, hechos: trabajo.map((x, n) => n).filter((n) => meToca(n, PARTE)), todos, mapa };
if (PARTE) { fs.writeFileSync(path.join(SALIDA, 'parte.json'), JSON.stringify({ parte: PARTE.i, de: PARTE.n, ...crudo }, null, 1)); console.log('\nParte ' + PARTE.i + ' de ' + PARTE.n + ': ' + crudo.hechos.length + ' de ' + trabajo.length + ' hechos.'); }
else console.log('\n' + escribirInforme(SALIDA, crudo));
