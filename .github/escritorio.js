/* Escritorio de Alma en la computadora y Chat con Alma estilo messenger (Juan, 21-nov-2026), con dobles:
   1. Dock: por defecto las 6 apps (Hub, Hola, Epi, Grow, Mi, Docs); editable (quitar, reordenar, agregar) y se guarda por
      persona (la clave lleva el correo); una lista guardada rota o con claves que no existen no rompe el Dock.
   2. Buscador de Alma: siempre trae la fila «Pregúntale a Alma: <texto>» y esa fila manda ESE texto al Chat con Alma
      (SANav.chat({ texto })); reservas abren su conversación del Hub; las apps se buscan aquí mismo.
   3. El escritorio ya no tiene el botón «Chat»: es «Pregúntale a Alma» (js/sa-nav.js) y el inicio carga el escritorio.
   4. Hub (apps-script/buscador.js): solo administradores, sin teléfonos ni correos aunque la ficha los tenga, y la acción
      buscarEscritorio existe y cuenta en el canal «inicio».
   5. Chat con Alma estilo messenger: cabecera con estado «Escribiendo…», llamar y «⋯», lo fijado, la caja en píldora con
      cámara, micrófono, emoji e imagen; el hilo con separadores de hora, «Visto» y tres puntos.
   6. El panel que la app abre encima de una página (alma/index.html) con lo mismo: llamar, «⋯» y la píldora completa.
   7. «Chat recomendado» (23-nov-2026): Alma fija sola el tema de la conversación (esfera + nombre) con lo que trae la
      respuesta del chat (temaChat de opEnviar y opHilo); cambia cuando cambia el tema; lo fijado a mano gana hasta la «×».
   8. El Dock se guarda en el Hub por persona (dockLeer/dockGuardar) y se lee al abrir; el navegador es solo la copia.
   node .github/escritorio.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..'), AS = process.argv[2] ? path.resolve(process.argv[2]) : path.join(RAIZ, 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');

/* 1. Dock */
const N = require(path.join(RAIZ, 'js/alma-escritorio.js'));
ok(JSON.stringify(N.dockNormalizar(null)) === JSON.stringify(['hub', 'hola', 'epi', 'grow', 'mi', 'docs']), 'Dock por defecto: las 6 apps en orden');
ok(JSON.stringify(N.dockNormalizar('roto')) === JSON.stringify(N.DEF), 'Una lista guardada rota vuelve a las 6 apps');
ok(JSON.stringify(N.dockNormalizar(['epi', 'nada', 'epi', 'archivos'])) === JSON.stringify(['epi', 'archivos']), 'Sin claves desconocidas ni repetidas');
ok(JSON.stringify(N.dockNormalizar(null, ['hub', 'hola'])) === JSON.stringify(['hub', 'hola']), 'Solo las apps que la persona puede abrir');
ok(JSON.stringify(N.dockNormalizar([])) === '[]', 'Un Dock vaciado a propósito se queda vacío (no vuelve solo)');
let L = N.dockQuitar(N.DEF, 'grow'); ok(L.indexOf('grow') < 0 && L.length === 5, 'Quitar una app del Dock');
L = N.dockPoner(L, 'preguntar', 'hub'); ok(L[0] === 'preguntar', 'Agregar «Pregúntale a Alma» antes del Hub');
L = N.dockMover(L, 'preguntar', 1); ok(L[1] === 'preguntar' && L[0] === 'hub', 'Reordenar con las flechas');
ok(N.dockFaltan(L).some((x) => x.k === 'grow') && !N.dockFaltan(L).some((x) => x.k === 'hub'), '«+» ofrece solo lo que falta');
ok(N.dockClave('Juan@Ejemplo.com') === 'sa_dock:juan@ejemplo.com' && N.dockClave('a@x.com') !== N.dockClave('b@x.com'), 'Se guarda por persona (la clave lleva el correo)');
const esc = leer('js/alma-escritorio.js');
ok(/localStorage\.setItem\(dockClave\(correo\(\)\)/.test(esc) && /dockGuardar\(dockQuitar/.test(esc) && /dockGuardar\(dockMover/.test(esc) && /dockGuardar\(dockPoner/.test(esc), 'Cada cambio del Dock se guarda');
ok(/function activo\(\) \{ return modo\(\) === "escritorio"; \}/.test(esc) && !/matchMedia\([^)]*(?:min|max)-width/.test(esc), 'El Dock y el Buscador solo en el Modo escritorio (el teclado; sin la app, el puntero fino), nunca por el ancho (lo revisa también .github/modo-aparato.js)');

/* 2. Buscador */
const F = N.filasBuscador('¿Qué llega hoy?', null);
ok(F.length && F[0].tipo === 'preguntar' && F[0].titulo === 'Pregúntale a Alma: ¿Qué llega hoy?', 'Siempre la fila «Pregúntale a Alma: <texto>» (primero)');
ok(JSON.stringify(N.accionFila(F[0])) === JSON.stringify({ chat: '¿Qué llega hoy?' }), 'Esa fila manda la misma pregunta al chat');
ok(/w\.SANav\.chat\(\{ texto: a\.chat \}\)/.test(esc), 'El buscador abre el Chat con Alma con la pregunta ya enviada (SANav.chat con texto)');
const F2 = N.filasBuscador('hola', { reservas: [{ codigo: 'HM12345678', huesped: 'Ana Prueba', propiedad: 'Apto 1', entrada: '2026-11-22', salida: '2026-11-24' }], propiedades: [{ nombre: 'Apto 1' }], contactos: [{ nombre: 'Beto Prueba', tipo: 'Técnico' }] });
ok(F2[0].tipo === 'app' && F2[0].k === 'hola' && F2[1].tipo === 'preguntar', 'Una app con ese nombre exacto va primero');
const fr = F2.find((f) => f.tipo === 'reserva');
globalThis.SANav = { convUrl: (id) => 'enlace-de-conv:' + id };   // el enlace lo arma SANav.convUrl (js/sa-nav.js), el único
ok(fr && N.accionFila(fr).abrir === 'enlace-de-conv:HM12345678' && /22 nov – 24 nov/.test(fr.detalle), 'La reserva abre su conversación del Hub (SANav.convUrl), con sus fechas');
delete globalThis.SANav;
ok(F2.some((f) => f.tipo === 'propiedad') && F2.some((f) => f.tipo === 'contacto'), 'Propiedades y contactos en el buscador');
ok(N.filasBuscador('  ', null).length === 0, 'Sin texto no hay filas');

/* 3. Sin botón «Chat» en el escritorio */
const nav = leer('js/sa-nav.js'), ini = leer('alma/inicio.html');
ok(!/<span>Chat<\/span>/.test(nav) && /data-a="chat"[^>]*>' \+ svg\(P\.chat, 21\) \+ '<span>Pregúntale a Alma<\/span>/.test(nav), 'El botón «Chat» ahora dice «Pregúntale a Alma»');
ok(/<script src="\.\.\/js\/alma-escritorio\.js\?v=[^"]+"><\/script>/.test(ini), 'El inicio carga el escritorio (Dock y Buscador de Alma)');

/* 4. Hub */
const cod = fs.readFileSync(path.join(AS, 'Código.js'), 'utf8'), cupo = fs.readFileSync(path.join(AS, 'cupo.js'), 'utf8');
ok(/case 'buscarEscritorio': return json_\(buscadorApi_\(ses, body\)\)/.test(cod), 'La acción buscarEscritorio existe');
ok(/inicio: '[^']*\bbuscarEscritorio\b/.test(cupo), 'buscarEscritorio cuenta en el canal «inicio»');
const ctx = {
  console: { error() {} }, String, JSON, Object, Array, Math,
  CFG: { TZ: 'America/Guatemala', TAB_RESERVAS: 'Reservas' }, ahora_: () => new Date('2026-11-21T16:00:00Z'),
  Utilities: { formatDate: () => '2026-11-21', base64EncodeWebSafe: (t) => Buffer.from(t).toString('base64') },
  CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
  s_: (v) => (v == null ? '' : String(v)), fecha_: (v) => String(v || '').slice(0, 10),
  vozWebAdmin_: (ses) => (ses && ses.email === 'admin@x.com' ? { email: 'admin@x.com' } : null),
  agBuscarReservas_: () => [{ item: { code: 'hm12345678', guest_first_name: 'Ana', guest_last_name: 'Prueba', property_name: 'Apto 1', checkin_date: '2026-11-22', checkout_date: '2026-11-24', status: 'accepted', guest_phone: '+50255555555', guest_email: 'ana@x.com' } }],
  vozReservas_: () => [{ property_name: 'Apto 1' }, { property_name: 'Casa Lago' }],
  contactoBuscar_: () => [{ nombre: 'Beto Prueba', tel: '50255554444', tipo: 'tecnico', empresa: 'Aire', resumen: 'correo beto@x.com' }],
  CONTACTO_TIPOS_: { tecnico: 'Técnico' }
};
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(AS, 'buscador.js'), 'utf8'), ctx);
ok(vm.runInContext("buscadorApi_({ email: 'otro@x.com' }, { q: 'ana' })", ctx).ok === false, 'Solo administradores');
const R = vm.runInContext("buscadorApi_({ email: 'admin@x.com' }, { q: 'apto' })", ctx), RJ = JSON.stringify(R);
ok(R.ok && R.reservas[0].codigo === 'HM12345678' && R.reservas[0].huesped === 'Ana Prueba', 'Reservas con su huésped');
ok(R.propiedades.length === 1 && R.propiedades[0].nombre === 'Apto 1', 'Propiedades que coinciden, sin repetir');
ok(R.contactos[0].nombre === 'Beto Prueba' && R.contactos[0].tipo === 'Técnico', 'Contactos con su tipo');
ok(!/5025555|@x\.com|"tel"|resumen/.test(RJ), 'Nunca un teléfono ni un correo en el resultado');

/* 5. Chat con Alma estilo messenger */
ok(/class="san-estado"[^>]*>En línea</.test(nav) && /"Escribiendo…" : "En línea"/.test(nav), 'Cabecera: estado «En línea» y «Escribiendo…» mientras Alma escribe');
ok(/san-llamar/.test(nav) && /san-mas3/.test(nav) && /san-enlinea/.test(nav) && /san-insignia/.test(nav), 'Cabecera: roca con punto verde, insignia, llamar y «⋯»');
ok(/class="san-fijado"/.test(nav) && /sa_chat_fijado:/.test(nav), 'Barra de lo fijado (por persona)');
ok(/san-cam/.test(nav) && /san-mic/.test(nav) && /san-emo/.test(nav) && /class="san-pb san-mas"/.test(nav), 'Caja en píldora: cámara, micrófono, emoji e imagen');
ok((nav.match(/estilo: "messenger"/g) || []).length >= 2, 'El hilo del chat se pinta en estilo messenger');
const chat = leer('js/sa-chat.js'), css = leer('ds/chat.css');
ok(/sa-chat-sep/.test(chat) && /sa-chat-visto/.test(chat) && /sa-chat-puntos/.test(chat), 'Hilo: separadores de día, «Visto» y tres puntos');
const S = require(path.join(RAIZ, 'js/sa-chat.js')), hoy = new Date();
ok(S.separador(hoy.getTime(), hoy.getTime()) === 'Hoy' && S.separador(hoy.getTime() - 86400000, hoy.getTime()) === 'Ayer', 'Separador del día «Hoy» y «Ayer» (la hora va en cada burbuja, .github/chat-una-vez.js)');
ok(/\.sa-chat-hilo--msn \.sa-chat-burbuja--mia\{[^}]*background:var\(--msn-tuya\)/.test(css.replace(/\s+/g, '')) || /sa-chat-hilo--msn .sa-chat-burbuja--mia\{ background:var\(--msn-tuya\)/.test(css), 'Tus burbujas azules con letra blanca');

/* 6. El panel que la app abre encima de una página (alma/index.html) tiene lo mismo que el chat del inicio, con las piezas
   compartidas de js/sa-chat.js y ds/chat.css (no una copia). */
const pan = leer('alma/index.html');
ok(/id="llamar"[^>]*aria-label="Llamar a Alma"/.test(pan) && /id="mas3"[^>]*aria-haspopup="menu"/.test(pan), 'Panel: cabecera con llamar y «⋯»');
ok(['historial', 'fijar', 'desfijar', 'cerrar'].every((m) => new RegExp('data-m="' + m + '"').test(pan)) && />Cargar historial</.test(pan) && />Fijar este tema</.test(pan) && />Quitar lo fijado</.test(pan) && />Cerrar</.test(pan), 'Panel: «⋯» con Cargar historial, Fijar este tema, Quitar lo fijado y Cerrar');
const pil = (pan.match(/<div class="caja sa-chat-pil"[\s\S]*?<\/div>\s*<\/div>/) || [''])[0], orden = ['id="cam"', 'id="txt"', 'id="emo"', 'id="mas"', 'id="enviar"'].map((x) => pil.indexOf(x));
/* El micrófono es Nota de voz y va junto a Enviar con Mejorar (el trío, SAComp.trio, antes de #enviar). Decisión 158 (docs/decisiones/158-trio-junto-a-enviar.md) */
ok(orden.every((n) => n > 0) && orden.every((n, k) => !k || n > orden[k - 1]) && /SAComp\.trio\(/.test(pan) && /insertBefore\(trio\.el, \$\("enviar"\)\)/.test(pan), 'Panel: píldora con la cámara a la izquierda, emoji e imagen a la derecha y, junto a Enviar, Nota de voz y Mejorar');
ok(/id="mas"[^>]*aria-label="Foto, archivo y plantillas"/.test(pan) && /SAComp\.mas\(\{[\s\S]*?txt: "Foto"[\s\S]*?txt: "Archivo"/.test(pan), 'Panel: la imagen abre foto, archivo y plantillas (lo que abría el «+»)');
ok(/SAChat\.emojis\(/.test(pan) && /SAChat\.desplegable\(/.test(pan) && /SAChat\.fijado\.(leer|poner)/.test(pan) && /SAChat\.leerAdjunto\(/.test(pan) && /id="fijado"/.test(pan), 'Panel: emojis, «⋯», lo fijado y los adjuntos con las piezas de js/sa-chat.js');
ok(JSON.stringify(S.EMOJIS) === JSON.stringify(['👍', '🙏', '😊', '😂', '❤️', '🙌', '👌', '✅', '🎉', '🔥', '🤔', '😅', '👀', '💪', '🏠', '🧹', '🔑', '📅']) && /sa_chat_fijado:/.test(nav) && S.fijado.clave('Juan@Ejemplo.com') === 'sa_chat_fijado:juan@ejemplo.com', 'Lo fijado se guarda con la misma clave que el chat del inicio');
ok(S.tipoAdjunto('casa.jpg', 'image/jpeg').foto && S.tipoAdjunto('libro.xlsx', '').mime.indexOf('spreadsheet') > 0 && S.tipoAdjunto('x.exe', '') === null, 'Adjuntos: foto, documento o nada');
ok(/\.sa-chat-pil\{/.test(css.replace(/\s+/g, '')) && /\.sa-chat-menu3\{/.test(css.replace(/\s+/g, '')) && /\.sa-chat-fijado\{/.test(css.replace(/\s+/g, '')), 'ds/chat.css: píldora, menú «⋯» y barra de lo fijado');

/* 7. Lo fijado automático: el tema de la conversación */
const FJ = S.fijado, T0 = Date.parse('2026-11-23T15:00:00Z');
const A1 = FJ.mezclar(null, { id: 'tm1', nombre: 'Cupos de Google', esfera: 'Propósito' }, T0);
let V = FJ.elegir(null, A1, T0 + 60000);
ok(V && V.auto && V.texto === 'Cupos de Google' && V.esfera === 'Propósito', '7 · Alma fija sola el tema de la conversación (esfera + nombre)');
const A2 = FJ.mezclar(A1, { id: 'tm2', nombre: 'Narama 633 · socio', esfera: 'Finanzas' }, T0 + 120000);
V = FJ.elegir(null, A2, T0 + 130000);
ok(V && V.texto === 'Narama 633 · socio' && V.esfera === 'Finanzas', '7 · la barra cambia sola cuando cambia el tema');
ok(FJ.mezclar(A2, null, T0) === null && FJ.elegir(null, null, T0) === null, '7 · sin tema claro no hay barra');
V = FJ.elegir({ texto: 'Remodelación Rue 301', tipo: 'pedido', motivo: 'falta la cotización del plomero' }, A2, T0 + 130000);   // un pedido fijado lleva su motivo (Decisión 127)
ok(V && V.mano && !V.auto && V.texto === 'Remodelación Rue 301', '7 · lo fijado a mano gana sobre el de Alma');
const oc = Object.assign({}, A2, { oculto: 1 });
ok(FJ.elegir(null, oc, T0 + 130000) === null && FJ.mezclar(oc, { id: 'tm2', nombre: 'Narama 633 · socio' }, T0).oculto === 1 && !FJ.mezclar(oc, { id: 'tm3', nombre: 'Otra cosa' }, T0).oculto, '7 · la «×» sobre el de Alma lo esconde hasta que cambie el tema');
ok(FJ.elegir(null, A1, T0 + 7 * 3600000) === null, '7 · un tema de hace más de 6 h ya no se muestra');
/* con localStorage de mentira: quitar lo tuyo hace volver el de Alma */
{
  const mem = {}; global.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
  const yo = 'juan@ejemplo.com';
  ok(FJ.auto(yo, { id: 'tm1', nombre: 'Cupos de Google', esfera: 'Propósito' }) === true && FJ.auto(yo, undefined) === false, '7 · solo repinta si la respuesta trae otro tema (undefined = no cambia)');
  FJ.poner(yo, { texto: 'Mi pedido', tipo: 'pedido', motivo: 'espera tu respuesta para seguir' });
  ok(FJ.ver(yo).mano, '7 · fijado a mano: se ve lo tuyo');
  FJ.quitar(yo); V = FJ.ver(yo);
  ok(V && V.auto && V.texto === 'Cupos de Google', '7 · al quitar lo tuyo con la «×» vuelve el automático');
  FJ.quitar(yo); ok(FJ.ver(yo) === null, '7 · la «×» sobre el automático lo esconde');
  delete global.localStorage;
}
/* el Hub: temaChat en la respuesta del chat que ya existe */
const tem = fs.readFileSync(path.join(AS, 'temas.js'), 'utf8'), cht = fs.readFileSync(path.join(AS, 'chat.js'), 'utf8');
const sacar = (src, n) => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + n); return m[0]; };
const TEMAS = { tm1: { id: 'tm1', estado: 'abierto', titulo: 'Cupos de Google', apartamento: '', tipo: 'pedido' }, tm2: { id: 'tm2', estado: 'cerrado', titulo: 'Algo', apartamento: '' }, tm3: { id: 'tm3', estado: 'abierto', titulo: 'Pedido', apartamento: '' } };
const cx = { TEMA_CORTO_MAX_: 28, Date, isNaN, String, temaLeer_: (id) => TEMAS[id] || null, temaApto_: (a) => String(a || '').trim() };
vm.createContext(cx); vm.runInContext([sacar(tem, 'temaCorto_'), sacar(tem, 'temaParaChat_'), sacar(cht, 'chatTemaReciente_')].join('\n'), cx);
ok(JSON.stringify(cx.temaParaChat_('tm1', 'Propósito')) === JSON.stringify({ id: 'tm1', nombre: 'Cupos de Google', esfera: 'Propósito' }), '7 · Hub: el tema con su nombre corto y la esfera del turno');
ok(cx.temaParaChat_('tm2', '') === null && cx.temaParaChat_('tm3', '') === null && cx.temaParaChat_('', '') === null, '7 · Hub: cerrado, sin nombre o sin tema → null');
const ah = Date.parse('2026-11-23T15:00:00Z'), iso = (h) => new Date(ah - h * 3600000).toISOString();
ok(cx.chatTemaReciente_([{ de: 'alma', ts: iso(1), tema: 'tm1', esfera: 'Finanzas' }, { de: 'yo', ts: iso(0.5), tema: '' }], ah).esfera === 'Finanzas', '7 · Hub al abrir: el tema de la última respuesta de Alma');
ok(cx.chatTemaReciente_([{ de: 'alma', ts: iso(2), tema: 'tm1' }, { de: 'alma', ts: iso(1), tema: '' }], ah) === null && cx.chatTemaReciente_([{ de: 'alma', ts: iso(7), tema: 'tm1' }], ah) === null, '7 · Hub al abrir: sin tema en la última respuesta o de hace más de 6 h → null');
ok(/out\.temaChat = turno\.clas\.tema \? temaParaChat_\(turno\.clas\.tema, turno\.clas\.esfera\) : null/.test(cod) && /if \(canal !== 'calle'\) \{ try \{ out\.temaChat/.test(cod) && !/temaPregunta/.test(cod), '7 · opEnviar trae temaChat en su respuesta (Alma ya no pregunta a qué tema va: nada lo cambia)');
ok(/if \(!b\.antes && obj === yo\) \{ try \{ out\.temaChat = chatTemaReciente_\(filas\)/.test(cht), '7 · opHilo trae temaChat solo en la página más nueva de su propio chat');
ok(!/claude_\(|UrlFetchApp/.test(sacar(tem, 'temaParaChat_') + sacar(cht, 'chatTemaReciente_')), '7 · sin IA ni otra llamada');
ok(/alTema: fijTema/.test(nav) && /alTema: function \(info\) \{ if \(SAChat\.fijado\.auto\(yo, info\)\) fijPintar\(\)/.test(pan) && /o\.alTema\(r\.temaChat \|\| null\)/.test(chat), '7 · el chat del inicio y el panel pintan el tema que trae la respuesta');
ok(/SAChat\.fijado\.quitar\(yo\)/.test(pan) && /F\.quitar\(fijCorreo\(\)\)/.test(nav), '7 · la «×» usa quitar (lo tuyo o esconder el de Alma) en los dos chats');

/* 8. El Dock en el Hub */
const dk = fs.readFileSync(path.join(AS, 'dock.js'), 'utf8'), props = {};
let escrituras = 0;
const dx = { JSON, Array, String, Number, Date, console, PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { escrituras++; props[k] = v; } }) },
  notifQuien_: (ses) => (ses && ses.email ? String(ses.email).toLowerCase() : '') };
vm.createContext(dx); vm.runInContext(dk, dx);
ok(dx.dockLeerApi_(null).ok === false && dx.dockGuardarApi_({}, { lista: ['hub'] }).ok === false && escrituras === 0, '8 · sin sesión no lee ni guarda');
ok(dx.dockLeerApi_({ email: 'Juan@X.com' }).lista === null, '8 · quien nunca guardó: lista null (el navegador usa lo suyo)');
const gd = dx.dockGuardarApi_({ email: 'Juan@X.com' }, { lista: ['epi', 'preguntar', 'epi', 'nada', 'hub'] });
ok(gd.ok && JSON.stringify(gd.lista) === '["epi","preguntar","hub"]' && escrituras === 1, '8 · guarda solo claves del Dock, sin repetir, en una escritura');
ok(JSON.stringify(dx.dockLeerApi_({ email: 'juan@x.com' }).lista) === '["epi","preguntar","hub"]' && dx.dockLeerApi_({ email: 'ana@x.com' }).lista === null, '8 · se lee igual desde otra computadora (por correo) y no se mezcla con otra persona');
ok(/case 'dockLeer': return json_\(dockLeerApi_\(ses\)\)/.test(cod) && /case 'dockGuardar': return json_\(dockGuardarApi_\(ses, body\)\)/.test(cod) && /inicio: '[^']*\bdockLeer dockGuardar\b/.test(cupo), '8 · acciones dockLeer y dockGuardar dentro de la sesión, en el canal «inicio»');
let sy = N.dockSincronizar(['hub'], { ok: true, lista: ['epi', 'mi'] });
ok(JSON.stringify(sy.pintar) === '["epi","mi"]' && !sy.subir, '8 · al abrir, lo del Hub gana sobre la copia del navegador');
sy = N.dockSincronizar(['hub', 'docs'], { ok: true, lista: null });
ok(!sy.pintar && JSON.stringify(sy.subir) === '["hub","docs"]', '8 · si el Hub no tiene nada, lo de este navegador sube una vez');
sy = N.dockSincronizar(null, null); ok(!sy.pintar && !sy.subir, '8 · sin Hub (error o sin red) no cambia nada');
ok(/w\.ALMA\.dockGuardar\(L\)/.test(esc) && /w\.ALMA\.dockLeer\(\)/.test(esc) && (esc.match(/dockLeer\(\)\)\.then/g) || []).length === 1 && /if \(dockSync \|\|/.test(esc), '8 · una lectura del Hub al abrir; cada cambio escribe');
const cli = leer('js/alma-client.js');
ok(/dockLeer: function \(\) \{ return call\('dockLeer', \{\}\); \}/.test(cli) && /dockGuardar: function \(lista\) \{ return call\('dockGuardar', \{ lista: lista \}\); \}/.test(cli), '8 · el cliente del Hub tiene dockLeer y dockGuardar');

if (fallo) process.exit(1);
