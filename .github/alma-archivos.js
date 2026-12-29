/* Prueba de «Alma manda un archivo del chat» (Juan, 26-nov-2026, «B»; apps-script/adjuntos.js, agente.js): Juan suelta un
   archivo en el Chat con Alma y dice «envíaselo a …». Con dobles: sin Meta, sin Drive y sin Hospitable de verdad.
   1. La única puerta (adjAlmaLeer_): solo ids de la carpeta privada del chat con Alma o de la carpeta de adjuntos; un id de
      otro lugar del Drive, un id raro, más de 3 o un tipo que WhatsApp no acepta se niegan.
   2. Al salir, lo de la carpeta privada se copia con enlace a la de adjuntos (el original sigue privado); si no sale, la
      copia se borra. adjEnviarWa_ fuera de las 24 h no llama a Meta; dentro, sube el archivo y lo manda con el pie.
   3. enviar_a_huesped con adjuntos: primero el borrador (archivo + pie) aunque Juan diga «envíaselo»; en el mismo turno no
      sale; una pregunta no confirma; con el «sí» en un mensaje nuevo sale una vez, con el pie del borrador; otros archivos
      son otro borrador; un PDF por Airbnb dice que va por WhatsApp; fuera de las 24 h lo dice antes del borrador.
   4. escribir_a_equipo (un socio o un contacto) con adjuntos: lo mismo.
   6. Del Drive del Hub (Juan, 26-nov-2026, pc1795732181255): el principal también manda un archivo de otra carpeta del
      Drive (el de buscar_todo); quien no es el principal, no. Un Google Docs sale como PDF; el original no se toca.
   node .github/alma-archivos.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const COD = leer('Código.js');
const sacar = (nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(COD); if (!m) throw new Error('no encontré ' + nombre + ' en Código.js'); return m[0]; };

const AHORA = Date.parse('2026-11-26T18:00:00Z');
const ID = (s) => (s + '_'.repeat(28)).slice(0, 28);   // un id de Drive de mentira (20+ caracteres)
const F_ALMA = ID('carpetaAlmaPrivada'), F_ADJ = ID('carpetaAdjuntos'), F_OTRA = ID('carpetaOtraDelDrive');
const GDOC = ID('guiaLikinGoogleDocs'), PDF = ID('pdfPresentacion'), FOTO = ID('fotoTerraza'), CSV = ID('csvGastos'), AJENO = ID('contratoDeOtraCarpeta'), YA_ADJ = ID('pdfYaEnAdjuntos'), WORD = ID('wordPropuesta');
const UUID_ANA = 'c0ffee00-0000-4000-8000-000000000001';
const TEL_ANA = '50255550111', TEL_SOCIO = '50255550122';

/* Drive de mentira: carpetas y archivos con sus padres; makeCopy crea otro archivo en la carpeta destino. */
function drive() {
  const files = {}, copias = [];
  const iter = (l) => { let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; };
  const carpeta = (id) => ({ getId: () => id, createFile: (b) => {
    if (id !== F_ADJ) throw new Error('no debía crear archivos aquí');
    const c = archivo(ID('pdfde' + (copias.length + 1)), b.nombre, b.mime, id); files[c.id] = c; copias.push(c); return c; } });
  const archivo = (id, nombre, mime, padre) => {
    const f = { id, nombre, mime, padre, trashed: false, sharing: null, desc: 'Subido al chat de Alma por juan@prueba.test · 2026-11-26',
      getId: () => id, getName: () => f.nombre, getMimeType: () => f.mime, isTrashed: () => f.trashed, getParents: () => iter([carpeta(f.padre)]),
      getBlob: () => ({ nombre: f.nombre, mime: f.mime }), getAs: (m) => { const b = { nombre: f.nombre, mime: m, setName: (n) => { b.nombre = n; return b; } }; return b; }, setSharing: (a, p) => { f.sharing = a + '/' + p; }, getDescription: () => f.desc, setDescription: (t) => { f.desc = t; }, setTrashed: (t) => { f.trashed = !!t; },
      makeCopy: (n, dest) => { const c = archivo(ID('copia' + (copias.length + 1)), n, f.mime, dest.getId()); files[c.id] = c; copias.push(c); return c; } };
    return f;
  };
  [[PDF, 'presentación.pdf', 'application/pdf', F_ALMA], [FOTO, 'foto-terraza.jpg', 'image/jpeg', F_ALMA], [CSV, 'gastos.csv', 'text/csv', F_ALMA],
    [AJENO, 'contrato.pdf', 'application/pdf', F_OTRA], [YA_ADJ, 'plano.pdf', 'application/pdf', F_ADJ],
    [GDOC, 'Guía de llegada Likin', 'application/vnd.google-apps.document', F_OTRA],
    [WORD, 'propuesta.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', F_ALMA]]
    .forEach(([id, n, m, p]) => { files[id] = archivo(id, n, m, p); });
  const DriveApp = { Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK' }, Permission: { VIEW: 'VIEW' },
    getFileById: (id) => { if (!files[id]) throw new Error('no existe'); return files[id]; },
    getFolderById: (id) => carpeta(id), createFolder: () => { throw new Error('las carpetas ya existen'); } };
  return { DriveApp, files, copias };
}

function caja(opc) {
  opc = opc || {};
  const cache = {}, meta = [], hosp = [], d = drive(), estado = { ventana: opc.ventana !== false };
  const resp = (code, json) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(json || {}), getHeaders: () => ({}) });
  const props = { ALMA_ARCH_CARPETA_ID: F_ALMA, ADJ_CARPETA_ID: F_ADJ };
  const inbox = [{ conv_id: UUID_ANA, codigo: 'HMPRUEBA01', huesped: 'Ana Prueba', propiedad: 'Z10 - Brunelo - 1808', tipo: 'reserva' }];
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, Boolean, encodeURIComponent, decodeURIComponent,
    Date: class extends Date { constructor(...a) { if (!a.length) super(AHORA); else super(...a); } static now() { return AHORA; } },
    CFG: { TZ: 'America/Guatemala', TAB_RESERVAS: 'Reservas', TAB_PROPIEDADES: 'Propiedades', HOSPITABLE_API: 'https://hosp.example/v2' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    Utilities: { formatDate: (x) => new Date(x).toISOString(), sleep() {}, base64EncodeWebSafe: (b) => Buffer.from(String(b)).toString('base64'), computeDigest: (a, t) => String(t), DigestAlgorithm: { MD5: 'md5' } },
    CacheService: { getScriptCache: () => ({ get: (k) => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: (k) => { delete cache[k]; }, removeAll: (ks) => ks.forEach((k) => delete cache[k]) }) },
    DriveApp: d.DriveApp,
    s_: (v) => (v === null || v === undefined || typeof v === 'object') ? '' : String(v),
    fin8_: (t) => String(t || '').replace(/\D/g, '').slice(-8), normTel_: (t) => String(t || '').replace(/\D/g, ''),
    fecha_: (v) => String(v || '').slice(0, 10), ahora_: () => new Date(AHORA), acortarEnTexto_: (t) => t,
    leerTabla_: () => [{ code: 'HMPRUEBA01', guest_first_name: 'Ana', guest_last_name: 'Prueba', property_name: 'Z10 - Brunelo - 1808', checkin_date: '2026-11-25', checkout_date: '2026-11-28', status: 'accepted', reservation_uuid: UUID_ANA }],
    hubInbox_: () => inbox, formsOk_: () => [], estadoEs_: (x) => x, inboxUpsert_() {}, idsPropiedades_: () => [],
    /* uf_ es la única puerta a internet: Meta (subir y mandar) y Hospitable de mentira. */
    uf_: (url, o) => {
      if (/graph\.facebook\.com/.test(url)) { meta.push({ url, o }); return /\/media$/.test(url) ? resp(200, { id: 'media-' + meta.length }) : resp(200, { messages: [{ id: 'wamid.prueba' + meta.length }] }); }
      if (/\/messages$/.test(url) && o && o.method === 'post') { hosp.push(JSON.parse(o.payload)); return resp(201, { data: {} }); }
      return resp(404, {});
    },
    waCfg_: () => ({ token: 'token-de-prueba', phoneId: 'telefono-de-prueba' }), waVentana_: () => estado.ventana,
    hojaWA_: () => ({ appendRow() {} }), waEnviar_: () => { throw new Error('el texto debía ir de pie'); },
    telsReserva_: () => [{ wa: TEL_ANA, origen: 'reserva' }], waHilo_: () => [], preContexto_: () => ({}),
    hiloConv_: () => ({ code: 200, hilo: [] }), cacheEnvio_() {}, registrarEnvioInq_() {}, hoja_: () => ({ getLastRow: () => 1 }), hubDespuesEncolar_() {},
    promesasCumplir_() {}, decisionAlResponder_() {}, COLA_HEADERS: [], C: {}, FINALES: [],
    tvCandidata_() {}, consultaElegir_: () => null, consultasBuscar_: () => [], consultaPendiente_: () => null, consultaFicha_: (x) => x,
    vozWebTel_: () => '', adminPorTel_: () => null,
    /* escribir_a_equipo: a quién (destino.js) y lo que pasa después de enviar, de mentira. */
    destinoElegir_: () => ({ destinos: [{ tel: TEL_SOCIO, nombre: 'Gustavo Prueba', rol: 'socio', propiedad: 'Z10 - Brunelo - 1808', fuente: 'Mi' }] }),
    destinoAnotar_() {}, destinoPublico_: (c) => ({ nombre: c.nombre }), destinoDecir_: (c) => c.nombre, destinoPalabras_: (t) => String(t || '').split(/\s+/).filter(Boolean),
    destinoCoincide_: (pal, n) => pal.some((w) => String(n).toLowerCase().indexOf(w.toLowerCase()) >= 0), destinoPropTexto_: (p) => p,
    socioSoloPrincipal_: () => '', SOCIO_MI_PALABRAS_: /socio/i, socioGuardarFicha_() {},
    waEnviarAlguien_: () => { throw new Error('con archivo sale por adjEnviarWa_'); },
    waEntregaEsperar_: (tel, id) => (id ? { estado: 'sent' } : null), waVigilarAnotar_() {}, WA_ESTADO_PALABRA_: { sent: 'enviado', delivered: 'entregado' },
    contactoAsegurar_() {}, relevoAtender_() {}, fichaTrasEscribir_() {}, contactoEncolar_() {}, encargoCrear_() {}
  };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx);
  ['buscar.js', 'enviohuesped.js', 'enviodirecto.js', 'envioconfirma.js', 'agente.js', 'salidahuesped.js', 'adjuntos.js', 'prometer.js', 'entrega.js', 'codigoemergencia.js']
    .forEach((f) => vm.runInContext(leer(f), ctx, { filename: f }));
  vm.runInContext(['hosp_', 'hubResponder_', 'hubResponderWa_'].map(sacar).join('\n'), ctx, { filename: 'Código.js (extracto)' });
  ctx.waEntregaEsperar_ = (tel, id) => (id ? { estado: 'sent' } : null);
  return { X: ctx, d, meta, hosp, cache, estado };
}
const JUAN = { email: 'juan@prueba.test', nombre: 'Juan Prueba', tels: ['50255550101'], principal: true };
const FLOR = { email: 'flor@prueba.test', nombre: 'Flor Prueba', tels: ['50255550133'], principal: false };
const turno = (X, texto) => { X.AGENTE_TEXTO_ = texto; X.ENVIO_TURNO_ = ''; X.AGENTE_CANAL_ = 'hub'; X.AGENTE_PERMITIDAS_ = null; };
const ctxH = () => ({ hechas: [] });
const PIE = 'Hola Ana, te comparto la presentación del apartamento.';
const mensajes = (meta) => meta.filter((m) => /\/messages$/.test(m.url)).map((m) => JSON.parse(m.o.payload));

/* ── 1. La única puerta ── */
{ const { X } = caja();
  const a = X.adjAlmaLeer_(PDF + ', ' + YA_ADJ);
  ok(a.ok && a.items.length === 2 && a.items[0].de === 'alma' && a.items[1].de === 'adj' && a.items[0].tipo === 'pdf', '1 · un PDF del chat con Alma y uno de la carpeta de adjuntos pasan');
  ok(X.adjAlmaLeer_('').ok && !X.adjAlmaLeer_('').items.length, '1 · sin adjuntos: nada que leer (y no toca el Drive)');
  const fuera = X.adjAlmaLeer_(AJENO);
  ok(!fuera.ok && /Chat con Alma/.test(fuera.error), '1 · un archivo de otra carpeta del Drive se niega: ' + fuera.error);
  ok(!X.adjAlmaLeer_('abc').ok, '1 · un id raro se niega');
  ok(!X.adjAlmaLeer_('noexiste' + ID('x')).ok, '1 · un id que no existe se niega');
  ok(!X.adjAlmaLeer_([PDF, FOTO, WORD, YA_ADJ]).ok, '1 · más de 3 archivos se niega');
  const csv = X.adjAlmaLeer_(CSV);
  ok(!csv.ok && /WhatsApp/.test(csv.error), '1 · un CSV (WhatsApp no lo acepta) se niega con el porqué: ' + csv.error);
  ok(X.adjAlmaIds_([PDF, { id: PDF }, ' ' + FOTO]).join() === [PDF, FOTO].join(), '1 · ids sin repetidos ni espacios');
  const otro = { email: 'flor@prueba.test', nombre: 'Flor', principal: false };
  ok(!X.adjAlmaLeer_(PDF, otro).ok && X.adjAlmaLeer_(PDF, { email: 'juan@prueba.test', principal: false }).ok && X.adjAlmaLeer_(PDF, { email: 'juan@prueba.test', principal: true }).ok, '1 · alguien que no es el principal solo manda lo que él subió al chat (la carpeta privada es de todos)');
}
/* ── 2. Copia con enlace, deshacer y adjEnviarWa_ ── */
{ const { X, d, meta, estado } = caja();
  const a = X.adjAlmaLeer_([PDF, YA_ADJ]), p = X.adjAlmaPreparar_(a.items);
  const c = d.files[p.ids[0]];
  ok(p.copias.length === 1 && c.padre === F_ADJ && c.sharing === 'ANYONE_WITH_LINK/VIEW' && p.ids[1] === YA_ADJ, '2 · lo del chat con Alma se copia con enlace a la carpeta de adjuntos; lo que ya estaba ahí no se copia');
  ok(d.files[PDF].padre === F_ALMA && !d.files[PDF].sharing, '2 · el original sigue privado');
  X.adjAlmaDeshacer_(p); ok(c.trashed && !d.files[PDF].trashed, '2 · si no sale, la copia se borra (el original no)');
  const items = X.adjLeer_([YA_ADJ]).items;
  estado.ventana = false;
  const r0 = X.adjEnviarWa_(TEL_ANA, PIE, items, 'wa:' + TEL_ANA, 'Juan');
  ok(!r0.ok && /24 h/.test(r0.error) && meta.length === 0, '2 · fuera de las 24 h: no llama a Meta y dice por qué');
  estado.ventana = true;
  const r1 = X.adjEnviarWa_(TEL_ANA, PIE, items, 'wa:' + TEL_ANA, 'Juan'), m = mensajes(meta)[0] || {};
  ok(r1.ok && r1.id && meta.length === 2 && m.type === 'document' && m.document.caption === PIE && m.document.filename === 'plano.pdf', '2 · dentro de las 24 h: sube el PDF y lo manda con el texto de pie (y vuelve su id)');
}
/* ── 3. enviar_a_huesped con adjuntos ── */
{ const { X, d, meta } = caja();
  turno(X, '[Te mando el archivo «presentación.pdf» (quedó en el Drive del Hub, drive_id ' + PDF + ')]\nEnvíaselo a Ana de Brunelo 1808');
  const b = X.agEjecutar_(JUAN, 'enviar_a_huesped', { huesped: 'Ana', propiedad: 'Brunelo 1808', texto: PIE, canal: 'whatsapp', adjuntos: PDF }, ctxH());
  ok(b.ok && b.falta_confirmar && b.borrador && /presentación\.pdf/.test(b.borrador.archivos) && meta.length === 0, '3 · «envíaselo» con archivo: primero el borrador (archivo + pie), nada sale: ' + JSON.stringify(b.borrador || b));
  ok(/Le mando a Ana Prueba «presentación\.pdf» con este pie: Hola Ana/.test(b.nota) && /¿Lo envío\?/.test(b.nota), '3 · la nota le dice a Alma qué mostrar: «Le mando a … con este pie: … ¿Lo envío?»');
  const b2 = X.agEjecutar_(JUAN, 'enviar_a_huesped', { huesped: 'Ana', texto: PIE, canal: 'whatsapp', adjuntos: PDF, confirmado: true }, ctxH());
  ok(b2.falta_confirmar && meta.length === 0, '3 · confirmado en el MISMO turno del borrador: no sale');
  turno(X, '¿Qué pasó con el archivo para Ana? Cuéntame qué se hizo y en qué estado quedó.');
  const b3 = X.agEjecutar_(JUAN, 'enviar_a_huesped', { texto: '', canal: 'whatsapp', confirmado: true }, ctxH());
  ok(b3.falta_confirmar && meta.length === 0 && /presentación\.pdf/.test((b3.borrador || {}).archivos || ''), '3 · una pregunta no confirma: vuelve el borrador con su archivo');
  turno(X, 'Sí');
  const r = X.agEjecutar_(JUAN, 'enviar_a_huesped', { texto: 'Hola Ana, otro texto que Juan no vio.', canal: 'whatsapp', confirmado: true }, ctxH()), m = mensajes(meta);
  ok(r.ok && meta.length === 2 && m.length === 1 && m[0].to === TEL_ANA && m[0].type === 'document' && m[0].document.caption === PIE, '3 · con el «Sí» en un mensaje nuevo sale una vez por WhatsApp, con el pie del borrador: ' + JSON.stringify(m[0] || r));
  ok(d.copias.length === 1 && d.copias[0].padre === F_ADJ && !d.files[PDF].sharing, '3 · sale la copia con enlace; el original sigue privado');
  ok(!X.reservaBorradorPendiente_(JUAN), '3 · el borrador se usa una sola vez');
  const r2 = X.agEjecutar_(JUAN, 'enviar_a_huesped', { codigo: 'HMPRUEBA01', texto: PIE, canal: 'whatsapp', adjuntos: PDF, confirmado: true }, ctxH());
  ok(r2.falta_confirmar && meta.length === 2, '3 · el mismo «Sí» no vale para otro envío con archivo: queda otro borrador');
}
{ const { X, meta } = caja();
  turno(X, 'mándale a Ana la presentación');
  X.agEjecutar_(JUAN, 'enviar_a_huesped', { huesped: 'Ana', propiedad: 'Brunelo 1808', texto: PIE, canal: 'whatsapp', adjuntos: PDF }, ctxH());
  turno(X, 'Sí');
  const r = X.agEjecutar_(JUAN, 'enviar_a_huesped', { texto: PIE, canal: 'whatsapp', adjuntos: WORD, confirmado: true }, ctxH());
  ok(r.falta_confirmar && meta.length === 0 && /propuesta\.docx/.test(r.borrador.archivos), '3 · «Sí» con otro archivo: es otro borrador, nada sale');
  const fuera = X.agEjecutar_(FLOR, 'enviar_a_huesped', { huesped: 'Ana', texto: PIE, canal: 'whatsapp', adjuntos: AJENO }, ctxH());
  ok(fuera.error && /NO SE ENVIÓ/.test(fuera.error) && meta.length === 0, '3 · un archivo de fuera del chat, pedido por quien no es el principal, se niega: ' + fuera.error);
  const pdfAirbnb = X.agEjecutar_(JUAN, 'enviar_a_huesped', { huesped: 'Ana', propiedad: 'Brunelo 1808', texto: PIE, canal: 'plataforma', adjuntos: PDF }, ctxH());
  ok(pdfAirbnb.error && /solo salen fotos/.test(pdfAirbnb.error) && /WhatsApp/.test(pdfAirbnb.error), '3 · un PDF por Airbnb o Booking: dice que va por WhatsApp');
}
{ const { X, meta, hosp } = caja();
  turno(X, 'mándale a Ana la foto de la terraza por Airbnb');
  const b = X.agEjecutar_(JUAN, 'enviar_a_huesped', { huesped: 'Ana', propiedad: 'Brunelo 1808', texto: 'Ana, así quedó la terraza.', canal: 'plataforma', adjuntos: FOTO }, ctxH());
  ok(b.falta_confirmar && hosp.length === 0, '3 · una foto por la plataforma: también primero el borrador');
  turno(X, 'Sí, mándala');
  const r = X.agEjecutar_(JUAN, 'enviar_a_huesped', { texto: '', canal: 'plataforma', confirmado: true }, ctxH());
  ok(r.ok && hosp.length === 1 && (hosp[0].images || []).length === 1 && /drive\.google\.com/.test(hosp[0].images[0]) && meta.length === 0, '3 · con el sí, la foto sale por Hospitable con su enlace: ' + JSON.stringify(hosp[0] || r));
}
{ const { X, meta, estado } = caja({ ventana: false });
  turno(X, 'envíale a Ana la presentación');
  const r = X.agEjecutar_(JUAN, 'enviar_a_huesped', { huesped: 'Ana', propiedad: 'Brunelo 1808', texto: PIE, canal: 'whatsapp', adjuntos: PDF }, ctxH());
  ok(!r.ok && r.fuera_de_24h && /24 h/.test(r.error) && meta.length === 0 && !X.reservaBorradorPendiente_(JUAN), '3 · fuera de las 24 h: lo dice antes del borrador y no guarda nada: ' + r.error);
  estado.ventana = true;
}
/* ── 4. escribir_a_equipo (un socio) con adjuntos ── */
{ const { X, meta } = caja();
  turno(X, 'Envíaselo a Gustavo, el socio de Brunelo 1808');
  const b = X.agEjecutar_(JUAN, 'escribir_a_equipo', { persona: 'Gustavo', texto: 'Gustavo, te comparto la presentación.', adjuntos: PDF }, ctxH());
  ok(b.ok && b.falta_confirmar && /presentación\.pdf/.test(b.archivos) && /presentación\.pdf/.test(b.decir) && meta.length === 0, '4 · al socio: primero el borrador con su archivo: ' + JSON.stringify(b.decir || b));
  turno(X, '¿Ya le llegó a Gustavo?');
  const b2 = X.agEjecutar_(JUAN, 'escribir_a_equipo', { persona: 'Gustavo', texto: 'Gustavo, te comparto la presentación.', confirmado: true }, ctxH());
  ok(b2.falta_confirmar && meta.length === 0, '4 · una pregunta no confirma');
  turno(X, 'Sí, mándalo');
  const r = X.agEjecutar_(JUAN, 'escribir_a_equipo', { persona: 'Gustavo', texto: 'Gustavo, te comparto la presentación.', confirmado: true }, ctxH()), m = mensajes(meta);
  ok(!r.error && r.enviado_a === 'Gustavo Prueba' && m.length === 1 && m[0].to === TEL_SOCIO && m[0].document.caption === 'Gustavo, te comparto la presentación.', '4 · con el sí sale por WhatsApp con el pie: ' + JSON.stringify(r));
  ok(!X.equipoBorradorPendiente_(JUAN), '4 · el borrador se usa una vez');
}
{ const { X, meta } = caja({ ventana: false });
  turno(X, 'Envíaselo a Gustavo');
  const r = X.agEjecutar_(JUAN, 'escribir_a_equipo', { persona: 'Gustavo', texto: 'Gustavo, la presentación.', adjuntos: PDF }, ctxH());
  ok(!r.ok && r.fuera_de_24h && /Gustavo Prueba/.test(r.error) && meta.length === 0, '4 · socio fuera de las 24 h: lo dice claro y no guarda borrador');
  const r2 = X.agEjecutar_(FLOR, 'escribir_a_equipo', { persona: 'Gustavo', texto: 'Gustavo, la presentación.', adjuntos: AJENO }, ctxH());
  ok(r2.error && /NO SE ENVIÓ/.test(r2.error), '4 · un archivo de fuera del chat, de quien no es el principal, se niega');
}
/* ── 6. Del Drive del Hub: solo el principal; un Google Docs sale en PDF ── */
{ const { X, d } = caja();
  const a = X.adjAlmaLeer_(AJENO, JUAN), g = X.adjAlmaLeer_(GDOC, JUAN);
  ok(a.ok && a.items[0].de === 'drive' && a.items[0].tipo === 'pdf', '6 · el principal manda un PDF de otra carpeta del Drive del Hub');
  ok(g.ok && g.items[0].tipo === 'pdf' && g.items[0].mime === 'application/pdf' && g.items[0].nombre === 'Guía de llegada Likin.pdf', '6 · un Google Docs pasa como PDF: ' + JSON.stringify(g.items && g.items[0] && g.items[0].nombre));
  ok(!X.adjAlmaLeer_(AJENO, FLOR).ok && !X.adjAlmaLeer_(GDOC).ok, '6 · quien no es el principal (o sin saber quién) no: solo lo del chat');
  ok(!X.adjAlmaLeer_(GDOC, FLOR).ok && X.adjAlmaPdfNombre_('plano.pdf') === 'plano.pdf' && X.adjAlmaPdfNombre_('a/b') === 'a b.pdf', '6 · nombre del PDF sin barras ni .pdf repetido');
  d.files[AJENO].trashed = true; ok(!X.adjAlmaLeer_(AJENO, JUAN).ok, '6 · uno en la papelera, no'); d.files[AJENO].trashed = false;
  const p = X.adjAlmaPreparar_(g.items), c = d.files[p.ids[0]];
  ok(c && c.padre === F_ADJ && c.mime === 'application/pdf' && c.nombre === 'Guía de llegada Likin.pdf' && c.sharing === 'ANYONE_WITH_LINK/VIEW', '6 · al salir, la copia en PDF va a la carpeta de adjuntos con enlace');
  ok(d.files[GDOC].padre === F_OTRA && !d.files[GDOC].sharing && !d.files[GDOC].trashed, '6 · el original no se mueve ni se comparte');
  X.adjAlmaDeshacer_(p); ok(c.trashed && !d.files[GDOC].trashed, '6 · si no sale, la copia se borra');
}
{ const { X, d, meta } = caja();
  turno(X, 'Mándale a Ana la guía de llegada de Likin que está en el Drive');
  const b = X.agEjecutar_(JUAN, 'enviar_a_huesped', { huesped: 'Ana', propiedad: 'Brunelo 1808', texto: 'Hola Ana, te comparto la guía de llegada.', canal: 'whatsapp', adjuntos: GDOC }, ctxH());
  ok(b.ok && b.falta_confirmar && /Guía de llegada Likin\.pdf/.test(b.borrador.archivos) && meta.length === 0, '6 · del Drive: primero el borrador con el nombre del PDF: ' + JSON.stringify(b.borrador || b));
  turno(X, 'Sí');
  const r = X.agEjecutar_(JUAN, 'enviar_a_huesped', { texto: '', canal: 'whatsapp', confirmado: true }, ctxH()), m = mensajes(meta);
  ok(r.ok && m.length === 1 && m[0].type === 'document' && m[0].document.filename === 'Guía de llegada Likin.pdf' && m[0].document.caption === 'Hola Ana, te comparto la guía de llegada.', '6 · con el sí sale el PDF por WhatsApp con su pie: ' + JSON.stringify(m[0] || r));
  ok(d.copias.length === 1 && d.copias[0].padre === F_ADJ && !d.files[GDOC].sharing, '6 · sale la copia; el Google Docs original sigue privado');
}
/* ── 5. Cableado: la herramienta lo ofrece y la foto del chat trae su drive_id ── */
{ const ag = leer('agente.js'), nav = fs.readFileSync(path.join(DIR, '..', 'js', 'sa-nav.js'), 'utf8'), chat = fs.readFileSync(path.join(DIR, '..', 'js', 'sa-chat.js'), 'utf8');
  ok(/T\('enviar_a_huesped'[\s\S]{0,1500}adjuntos: AG_ADJ_/.test(ag) && /T\('escribir_a_equipo'[\s\S]{0,900}adjuntos: AG_ADJ_/.test(ag), '5 · enviar_a_huesped y escribir_a_equipo aceptan adjuntos');
  ok((ag.match(/adjAlmaLeer_\(inp\.adjuntos, adm\)/g) || []).length === 2 && !/DriveApp\.getFileById\(/.test(ag.slice(ag.indexOf("case 'enviar_a_huesped':"), ag.indexOf("case 'ruta_del_dia':"))), '5 · los dos pasan por la única puerta (adjAlmaLeer_), sin abrir el Drive por su cuenta');
  ok(/almaFotoGuardar_\(ses, foto\)/.test(COD), '5 · la foto del chat queda en la carpeta privada (almaFoto_)');
  ok(/drive_id " \+ q\.drive_id/.test(nav.slice(nav.indexOf('Te mando una foto') - 200, nav.indexOf('Te mando una foto') + 200)) && /drive_id " \+ j\.drive_id/.test(chat.slice(chat.indexOf('Te mando una foto') - 50, chat.indexOf('Te mando una foto') + 200)), '5 · el chat le pasa a Alma el drive_id de la foto (sa-nav.js y sa-chat.js)');
}
process.exit(fallo);
