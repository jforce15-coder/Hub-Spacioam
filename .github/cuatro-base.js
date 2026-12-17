/* La Base de Los 4 (apps-script/cuatrobase.js; Decisión 081 (docs/decisiones/081-base-de-los-4.md); Juan, 17-dic-2026: «cuando se queden trabados los procesos,
   regresan a esa pantalla y desde ahí pueden seguir avanzando. Es como un reinicio»). Con dobles, sin red:
   1. REGLA_TRABADO, una sola regla con nombre: prohibido, repetido, modal, errores y sin_avance; nunca cuando le toca a Juan.
   2. El bucle del 17-dic: «Abro Safari para el correo» tres veces → repetido (y prohibido); Safari esperando 8 min → sin_avance.
   3. El reinicio: guarda lo que tenía (informe «reiniciado»), la parte se reintenta una vez (al final de la cola, con su
      nota) y la segunda vez sale parcial; el agente queda libre y toma lo siguiente; la dirección de la Base lleva todo
      en el # (nada de lo que se ve llega al servidor).
   4. «Seguir» y «Darla por hecha» desde la Base; reiniciar un pedido lo cierra como resuelto.
   5. Estático: el tic corre la regla, el robot cuatro_reiniciar y las ops de la app existen, las herramientas safari y
      pestana niegan el correo, la Base es liviana, una pantalla y sin datos.
   node .github/cuatro-base.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const MIN = 60000, T0 = 1766000000000;
const ctx = { console, JSON, String, Number, Object, Array, RegExp, Date, Math, isFinite, Error, encodeURIComponent, decodeURIComponent,
  CFG: { TZ: 'America/Guatemala' }, Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty: () => {}, deleteProperty: () => {} }) },
  conCandado_: fn => fn() };
vm.createContext(ctx);
vm.runInContext(leer('cuatro.js'), ctx, { filename: 'cuatro.js' });
vm.runInContext(leer('cuatrobase.js'), ctx, { filename: 'cuatrobase.js' });
const c = ctx, topes = c.cuatroTopesDe_(() => null);

/* Un pedido con plan: el Buscador toma la parte de buscar y otra espera en la cola. */
function armar() {
  const e = c.cuatroNuevo_(); c.cuatroEncender_(e, T0, topes, 'P');
  const p = c.cuatroPedir_(e, T0, 'Buscar el certificado de nacionalidad y qué pide el trámite', 'x');
  c.cuatroPlanPoner_(e, T0, p.pedido, { texto: 'Buscar el trámite', camino: 'buscador', partes: [
    { rol: 'buscador', objetivo: 'Buscar en la web oficial qué pide el certificado de nacionalidad' },
    { rol: 'revisor', objetivo: 'Revisar la lista de requisitos del trámite de nacionalidad' }] });
  return { e, p: p.pedido };
}
const paso = (e, t, rol, texto) => c.cuatroPaso_(e, t, topes, rol, { paso: texto, porque: 'Sirve para buscar el certificado de nacionalidad del trámite', progreso: 20 });

/* 1 y 2. La regla */
{
  const { e } = armar(), b = e.agentes.buscador;
  ok(c.cuatroBaseTrabado_(b, {}, T0 + MIN) === '', 'recién empezado: no está trabado');
  paso(e, T0 + MIN, 'buscador', 'Abro Safari para acceder al correo electrónico y buscar el certificado CCSE');
  ok(c.cuatroBaseTrabado_(b, {}, T0 + MIN) === 'prohibido', 'pedir el correo es «prohibido» (Decisión 080: el correo lo trae Alma)');
  const { e: e2 } = armar(), b2 = e2.agentes.buscador;
  ['Leo la página del trámite de nacionalidad', 'Leo la página del trámite de nacionalidad.', 'LEO la página del trámite de nacionalidad'].forEach((x, i) => paso(e2, T0 + i, 'buscador', x));
  ok(b2.rep.n === 3 && c.cuatroBaseTrabado_(b2, {}, T0 + 3) === 'repetido', 'el mismo paso 3 veces seguidas (sin importar puntos ni mayúsculas) es «repetido»');
  paso(e2, T0 + 4, 'buscador', 'Abro la sección de requisitos del trámite');
  ok(b2.rep.n === 1 && c.cuatroBaseTrabado_(b2, {}, T0 + 4) === '', 'un paso distinto vuelve a contar desde 1');
  ok(c.cuatroBaseTrabado_(b2, { fallos: 2, tapado: true }, T0 + 4) === 'modal' && c.cuatroBaseTrabado_(b2, { fallos: 2 }, T0 + 4) === '' && c.cuatroBaseTrabado_(b2, { fallos: 3 }, T0 + 4) === 'errores', 'algo que tapa la página 2 veces es «modal»; 3 errores seguidos son «errores»');
  ok(c.cuatroBaseTrabado_(b2, {}, T0 + 4 + 8 * MIN) === 'sin_avance' && c.cuatroBaseTrabado_(b2, {}, T0 + 4 + 7 * MIN) === '', 'trabajando sin paso nuevo en 8 min: «sin_avance»');
  c.cuatroEsperar_(e2, T0 + 5, 'buscador', { que: 'pagina', ref: 'T171226-140300-ab', nota: 'Pedí al Safari la página del trámite; al volver, anoto los requisitos.' });
  ok(c.cuatroBaseTrabado_(b2, {}, T0 + 5 + 8 * MIN) === 'sin_avance', 'dormido esperando el Safari 8 min (el bucle del 17-dic): «sin_avance»');
  ok(c.cuatroBaseTrabado_(b2, { juan: true }, T0 + 5 + 30 * MIN) === '', '«Te toca a ti» o «¿Le doy permiso?»: espera a Juan, no está trabado');
  const { e: e4 } = armar();
  c.cuatroEsperar_(e4, T0 + 6, 'buscador', { que: 'aprobacion', ref: 'permiso-buscador', nota: 'Pedí el sí de Juan para seguir con el trámite de nacionalidad.' });
  ok(e4.agentes.buscador.espera.que === 'aprobacion' && c.cuatroBaseTrabado_(e4.agentes.buscador, {}, T0 + 6 + 60 * MIN) === '', 'esperando el sí o el pago de Juan nunca cuenta como trabado');
  ok(c.cuatroBaseTrabado_(e2.agentes.coordinador, { fallos: 9 }, T0 + 60 * MIN) === '' && c.cuatroBaseTrabado_(e2.agentes.navegador, {}, T0 + 60 * MIN) === '', 'el Coordinador (no navega) y un agente libre nunca van a la Base');
  const { e: e3 } = armar(); c.cuatroTrabar_(e3, T0 + MIN, 'buscador', 'No encuentro el botón', '');
  ok(c.cuatroBaseTrabado_(e3.agentes.buscador, {}, T0 + 2 * MIN) === '' && c.cuatroBaseTrabado_(e3.agentes.buscador, {}, T0 + 3 * MIN) === 'sin_avance', 'trabado (pidió ayuda) 2 min: a la Base, no se queda esperando');
  ok(c.cuatroBasePrivado_('', 'https://mail.google.com/mail/u/0/') && c.cuatroBasePrivado_('Escribo la contraseña', '') && !c.cuatroBasePrivado_('Abro la página del consulado', 'https://www.exteriores.gob.es/'), 'el correo (por palabra o por dirección) y las contraseñas son privados; una página pública no');
}

/* 3. El reinicio */
{
  const { e, p } = armar(), b = e.agentes.buscador;
  paso(e, T0 + MIN, 'buscador', 'Leo la página del consulado');
  b.nota = 'Ya vi que piden pasaporte y partida de nacimiento.';
  c.cuatroEsperar_(e, T0 + 2 * MIN, 'buscador', { que: 'pagina', ref: 'T171226-140300-ab', nota: 'Pedí al Safari la página; al volver, anoto los requisitos del consulado.' });
  const n0 = e.cola.length, r = c.cuatroReiniciar_(e, T0 + 11 * MIN, 'buscador', 'sin_avance');
  const pt = c.cuatroPlanParte_(c.cuatroPedido_(e, p), 'pt1');
  ok(r.ok && r.que === 'reintentar' && r.ref === 'T171226-140300-ab' && r.informe.tipo === 'reiniciado' && /Se reintenta/.test(r.informe.motivo) && /Leo la página del consulado/.test(r.informe.hecho), 'guarda lo que tenía en su informe «reiniciado» y devuelve la tarea del Safari para cancelarla');
  ok(pt.reintentos === 1 && pt.dueno === 'buscador' && e.agentes.buscador.estado === 'trabajando' && /Reintento desde la Base/.test(e.agentes.buscador.nota), 'con la cola sin otra cosa para él, retoma su parte (una vez) con lo que ya tenía en la nota');
  ok(e.cola.length === n0, 'el carril no se pierde: nada se duplica en la cola');
  const r2 = c.cuatroReiniciar_(e, T0 + 20 * MIN, 'buscador', 'repetido');
  ok(r2.ok && r2.que === 'parcial' && pt.estado === 'trabada' && pt.parcial === 1 && /Entrega parcial/.test(r2.informe.motivo), 'la segunda vez se entrega parcial: la parte queda trabada con lo que había');
  ok(e.agentes.buscador.estado === 'terminado' || e.agentes.buscador.parte !== 'pt1', 'y el agente queda libre para lo siguiente');
  const d = JSON.parse(decodeURIComponent(r2.url.split('#')[1]));
  ok(r2.url.indexOf('https://hub.spacioam.com/alma/base-los4.html?rol=buscador#') === 0 && d.r === 'buscador' && d.m === 'repetido' && d.q === 'parcial' && d.pe === p && d.pa === 'pt1' && r2.url.length < 2000, 'la dirección de la Base: lo que se muestra va en el # (no llega al servidor) y cabe en un paso');
  ok(!c.cuatroReiniciar_(e, T0, 'coordinador', 'manual').ok && !c.cuatroReiniciar_(e, T0, 'navegador', 'manual').ok, 'el Coordinador no va a la Base; un agente sin nada a medias tampoco');
  /* La siguiente tarea primero: con otra en la cola, el reintento va al final. */
  const { e: f, p: fp } = armar();
  c.cuatroPedir_(f, T0 + 1, 'Revisar la ficha del apartamento nuevo de la torre', 'x');
  const otra = c.cuatroEncargar_(f, T0 + 2, { pedido: fp, rol: 'buscador', objetivo: 'Buscar el horario de la oficina del registro civil', creado: T0 + 2 });
  ok(otra.en_cola, 'una tarea espera turno en el carril del Buscador');
  const r3 = c.cuatroReiniciar_(f, T0 + 9 * MIN, 'buscador', 'errores');
  ok(r3.siguiente === 'Buscar el horario de la oficina del registro civil' && f.agentes.buscador.objetivo === r3.siguiente && f.cola[f.cola.length - 1].parte === 'pt1', 'reiniciar libera el carril: toma la siguiente tarea y su parte espera al final para reintentar');
  /* Lo prohibido no se reintenta. */
  const { e: g } = armar(); paso(g, T0 + 1, 'buscador', 'Abro el correo para buscar el certificado');
  const r4 = c.cuatroReiniciar_(g, T0 + 2, 'buscador', 'prohibido');
  ok(r4.que === 'parcial' && !g.cola.some(x => x.parte === 'pt1'), 'lo prohibido (el correo) no se reintenta: sale parcial');
  /* 4. Seguir y Darla por hecha */
  ok(c.cuatroBaseAccion_(g, T0 + 3, 'seguir', c.cuatroPedido_(g, g.agentes.coordinador.pedido).id, 'pt1').que === 'Vuelve a la cola.' && g.cola.some(x => x.parte === 'pt1'), '«Seguir» con la parte trabada: vuelve a la cola una vez más');
  const pg = c.cuatroPlanParte_(c.cuatroPedido_(g, g.agentes.coordinador.pedido), 'pt1');
  ok(c.cuatroBaseAccion_(g, T0 + 4, 'hecha', g.agentes.coordinador.pedido, 'pt1').ok && pg.estado === 'hecha' && !g.cola.some(x => x.parte === 'pt1'), '«Darla por hecha»: la parte queda hecha y sale de la cola');
  const { e: h, p: hp } = armar();
  c.cuatroEsperar_(h, T0 + 1, 'buscador', { que: 'pagina', ref: 'T171226-140300-cd', nota: 'Pedí al Safari el correo; al volver, sigo con el certificado.' });
  const rp = c.cuatroCerrarPedido_(h, T0 + 2, hp, 'resuelto', 'La sesión ya trajo la lista.');
  ok(c.cuatroPedido_(h, hp).estado === 'resuelto' && !c.cuatroActivo_(h.agentes.buscador) && rp.informes.length >= 2, 'cerrar el pedido como resuelto: cada agente entrega lo suyo y nadie sigue en él');
}

/* 5. Estático */
{
  const L = leer('cuatrolanzar.js'), S = leer('sesiones.js'), C = leer('Código.js'), B = leer('cuatrobase.js'), K = leer('cuatro.js');
  ok(/cuatroBaseRevisar_\(adm\)/.test(L.slice(L.indexOf('function cuatroTicCorrer_'), L.indexOf('function cuatroTicCorrer_') + 3000)), 'el tic de Los 4 corre REGLA_TRABADO (cuatroBaseRevisar_) en cada vuelta');
  ok(/nombre === 'safari' && cuatroBasePrivado_\(/.test(L) && /nombre === 'pestana' && cuatroBasePrivado_\(inp\.paso, inp\.url\)/.test(L), 'las herramientas safari y pestana niegan el correo y las contraseñas (por donde entró el bucle)');
  ok(/case 'cuatro_reiniciar':[^\n]*cuatroBaseReiniciar_\(/.test(C) && /op === 'reiniciar' \|\| op === 'base'/.test(S) && /!rolSafari/.test(S.slice(S.indexOf("op === 'reiniciar' || op === 'base'") - 10, S.indexOf("op === 'reiniciar' || op === 'base'") + 80)), 'el robot cuatro_reiniciar y las ops reiniciar y base de la app (nunca desde una pestaña de Safari)');
  ok(/R\.fallos = bien \? 0/.test(S) && /R\.tapado = !bien && !!r\.tapado/.test(S), 'cada resultado de pestaña cuenta los fallos seguidos y si algo tapaba la página');
  ok(!/UrlFetchApp|claude_\(|iaMensajes_/.test(B) && /function cuatroRepiteClave_/.test(K), 'la regla y el reinicio no llaman a la red ni a la IA');
  ok((B.match(/function cuatroBaseTrabado_/g) || []).length === 1 && !/function \w*[Tt]rabad\w*_\(/.test(B.replace('function cuatroBaseTrabado_(', '')), 'una sola regla con nombre decide quién está trabado (REGLA_TRABADO)');
  const H = fs.readFileSync(path.join(R, 'alma/base-los4.html'), 'utf8');
  ok(/data-una-pantalla/.test(H) && /name="viewport"/.test(H) && /location\.hash/.test(H) && !/fetch\(|XMLHttpRequest|sendBeacon/.test(H), 'la Base: una pantalla, lee lo suyo del # y no manda nada a ningún servidor');
  ok(/messageHandlers\.almaBase/.test(H) && /Seguir/.test(H) && /Darla por hecha/.test(H), 'la Base tiene «Seguir» y «Darla por hecha», que le habla a la app (almaBase)');
  ok(!/@[a-z0-9.-]+\.[a-z]{2,}|\+?\d{8,}/i.test(H), 'la Base no trae correos ni teléfonos');
}
process.exit(fallo);
