/* El Mapa del día (Decisión 235 (docs/decisiones/235-mapa-del-dia.md)): las reglas de js/mapa-del-dia-reglas.js con un día inventado, el servidor (mapadeldia.js con
   dobles) y los enganches de index.html. Todo aquí es inventado: ninguna persona, propiedad ni coordenada es real. */
const fs = require('fs'), path = require('path'), vm = require('vm'), RAIZ = path.join(__dirname, '..'), lee = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
let fallo = 0; const ok = (c, m) => { console.log(c ? '✓ ' + m : '::error::' + m); if (!c) fallo = 1; };
const w = {}; w.window = w; vm.createContext(w); vm.runInContext(lee('js/sched-engine.js'), w); const SCHED = w.SCHED, R = require('../js/mapa-del-dia-reglas.js');

/* ── Las reglas ── */
const HOY = '2030-03-06', V = [['1', 'Nora Uno'], ['2', 'Félix Dos'], ['3', 'Vera Tres'], ['4', 'Ciro Cuatro', 'Mantenimiento'], ['5', 'Lía Cinco']].map((x) => ({ id: x[0], name: x[1], email: 'p' + x[0] + '@x', categoria: x[2] || 'Limpieza', active: x[0] !== '5' }));
const s = (id, prop, v, o) => Object.assign({ id, fecha: HOY, hora: '11:00', horaFin: '15:00', propiedad: prop, habitaciones: 1, tipo: 'Limpieza', vendorEmail: v ? 'p' + v + '@x' : '', estado: 'confirmada' }, o);
const dia = (c, o) => R.dia(Object.assign({ cfg: Object.assign({ schedules: [], vendors: V, props: [], reservas: [], ausencias: [] }, c), fecha: HOY, hoy: HOY, SCHED }, o));
const A1 = 'Z10 - Ceiba - 1', A10 = 'Z10 - Ceiba - 10', B = 'Z13 - Encino - 4', k = (d) => d.problemas.map((x) => x.k + ':' + x.t.corto).join(' ');
let d = dia({ schedules: [s('b', A10, 1, { orden: 2 }), s('a', B, 1, { orden: 1 }), s('c', A1, 1, { orden: 3, estado: 'cancelada' }), s('d', A1, 2, { fecha: '2030-03-07' })] });
ok(d.trabajos.length === 2 && d.personas[0].ts.map((t) => t.id).join() === 'a,b', 'solo los trabajos vivos de ese día, en el orden de Epi');
ok(d.personas[0].ts[0].ini === 660 && d.personas[0].ts[1].ini > d.personas[0].ts[0].fin, 'las horas salen del motor de Epi: desde las 11, con el traslado');
d = dia({ schedules: [s('a', A10, 1)], reservas: [{ propiedad: A1, checkIn: '2030-03-01', checkOut: HOY }, { propiedad: A10, checkIn: '2030-03-01', checkOut: HOY }] });
ok(k(d) === 'sin:Ceiba 1', 'sale un huésped sin limpieza: sale una sola vez, y «Ceiba 10» no tapa a «Ceiba 1»');
ok(!dia({ schedules: [s('a', A1, 1, { estado: 'cancelada', canceladaPor: 'administrador' })], reservas: [{ propiedad: A1, checkIn: '2030-03-01', checkOut: HOY }] }).problemas.length, 'la que un administrador canceló no es un olvido');
d = dia({ schedules: [s('a', A1, 1), s('b', B, 5)], ausencias: [{ vendorEmail: 'P1@x', fecha: HOY, estado: 'aprobada' }] });
ok(/ausente:Ceiba 1/.test(k(d)) && /inactiva:Encino 4/.test(k(d)), 'quien está ausente o ya no está en el equipo sale por arreglar');
d = dia({ schedules: [1, 2, 3, 4].map((n) => s('t' + n, 'Z10 - Pinar - ' + n, 1, { orden: n, habitaciones: 2, entradaHoy: n === 4 })) });
ok(k(d) === 'tarde:Pinar 4', 'una limpieza que acabaría después de las 3 con entrada ese día');
let op = R.opciones(d, d.trabajos[3]);
ok(op.map((o) => o.p.id).sort().join() === '2,3' && !op[0].no, 'la pueden tomar solo las activas de limpieza que no la tienen; primero a quien le cabe');
ok(R.opciones(dia({ schedules: [s('a', A1, 1)], ausencias: [{ vendorEmail: 'p2@x', fecha: HOY }] }), d.trabajos[0]).filter((o) => o.no === 'ausente').length === 1, 'quien está ausente va al final y con su razón');
ok(!dia({ schedules: [s('a', A1, 5)] }, { hechas: [{ propiedad: A1, fecha: HOY }] }).problemas.length, 'lo que ya tiene su formulario de cierre no cuenta');
const t = d.trabajos[3]; ok(R.avisa(t, 'Vera Tres', true).va.join() === 'Vera Tres,Nora Uno' && !R.avisa(Object.assign({}, t, { estado: 'tentativa' }), 'Vera Tres', false).va.length && /no manda aviso/.test(R.avisa({ nueva: true }, 'Vera Tres', true).txt), 'antes de guardar dice a quién le escribe Epi, y cuándo no le escribe a nadie');
d = dia({ schedules: [s('a', A1, 1), s('b', A10, 1), s('c', B, 2)] }, { lugares: [{ n: A1, lat: 14.59, lng: -90.51 }, { n: A10, lat: 14.59, lng: -90.51 }] });
ok(d.lugares.length === 2 && !d.lugares[0].aprox && d.lugares[1].aprox, 'un edificio es un lugar; sin coordenadas va al centro de su zona y lo dice');
ok(!dia({}).trabajos.length && !dia({ schedules: [null, {}], vendors: [null], reservas: [null] }).problemas.length, 'un día vacío o con datos rotos no lo tumba');

/* ── El servidor ── */
function servidor(o) {
  const cfg = { vendors: V.map((v) => Object.assign({}, v)).concat(o.fichas || []), schedules: [s('a', A1, 1), s('b', A1, 2, o.trab)] }, avisos = [], g = [];
  const c = { JSON, Object, String, Array, Date, console: { error() {} }, CFG: { TZ: 'x' }, Utilities: { formatDate: () => o.hoy || HOY }, ahora_: () => new Date(), s_: (x) => String(x == null ? '' : x).trim(), lista_: (x) => (Array.isArray(x) ? x : []),
    CacheService: { getScriptCache: () => ({ remove() {} }) }, propNombre_: (p) => p.name, vendNombre_: (v) => v.name, cdNorm_: (x) => String(x || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(),
    adminPorEmail_: () => ({ nombre: 'Admin Ejemplo' }), conCandado_: (fn, x) => (o.ocupado ? x.ocupado : fn()),
    calpCatalogo_: () => [{ id: '1', nombre: A1, canales: ['x'], foto: 'f', lat: 14.5, lng: -90.5 }, { id: '2', nombre: B }], epiCfg_: () => { if (o.sinEpi) throw new Error('red'); return JSON.parse(JSON.stringify(cfg)); },
    epiPost_: (a, q) => { if (o.tumba) throw new Error('red'); if (a === 'getConfig') return JSON.parse(JSON.stringify(cfg)); if (a === 'notify') { avisos.push(q); return { ok: true }; } g.push(q.key); cfg[q.key] = q.value; return { ok: true }; } };
  vm.createContext(c); ['epiajustes.js', 'mapadeldia.js'].forEach((f) => vm.runInContext(lee('apps-script/' + f), c));
  const ses = o.ses === undefined ? { email: 'a@x', apps: { epi: 'admin_secundario' } } : o.ses;
  return { r: c.mapaPasarApi_(ses, Object.assign({ id: 'b', propiedad: A1, fecha: HOY, a: '3', de: 'p2@x', avisa: true }, o.b)), lug: c.mapaLugaresApi_(ses), cfg, avisos, g };
}
let q = servidor({});
ok(q.r.ok && q.cfg.schedules[1].vendorEmail === 'p3@x' && q.cfg.schedules[0].vendorEmail === 'p1@x' && q.avisos.length === 2 && q.r.avisados.length === 2, 'pasa ese trabajo exacto aunque haya dos iguales en la propiedad, y dice a quién le escribió');
const nada = (x, re) => !x.r.ok && !x.g.length && !x.avisos.length && re.test(x.r.error);
ok(nada(servidor({ b: { de: 'p1@x' } }), /ya cambió de persona/), 'si otra persona ya lo movió, no lo pisa');
ok(nada(servidor({ b: { a: '5' } }), /./) && nada(servidor({ b: { a: '99' } }), /./), 'a quien ya no está activa, o no existe, no se le pasa');
ok(nada(servidor({ ses: { email: 'x@x', apps: { hub: 'admin_secundario' } } }), /administrador/) && nada(servidor({ ses: null }), /administrador/), 'sin papel de administrador no cambia nada');
ok(nada(servidor({ hoy: '2030-03-07' }), /ya pasó/) && nada(servidor({ b: { id: 'zz' } }), /ya no está/) && nada(servidor({ ocupado: true }), /guardando/) && nada(servidor({ tumba: true }), /no contestó/), 'un día pasado, un trabajo que ya no está, Epi ocupada o caída: lo dice y no cambia nada');
ok(q.lug.ok && JSON.stringify(q.lug.lugares) === JSON.stringify([{ n: A1, lat: 14.5, lng: -90.5 }]) && !servidor({ ses: { email: 'x@x' } }).lug.ok && !servidor({ ses: null }).lug.ok, 'dónde queda cada propiedad: solo nombre y lugar, y solo para administradores');
/* El papel de verdad (mapaPuede_), sin dobles: con qué sesión se ve el mapa y se pasa un trabajo, y con cuál no. */
const F = (x) => Object.assign({ id: '8', name: 'Ada Ocho', email: 'Ocho@x', active: true, isAdmin: true }, x), S8 = { email: 'ocho@x', apps: { hub: 'admin_secundario' } };
const entra = (o) => { const x = servidor(o); if (x.lug.ok !== x.r.ok || (!x.r.ok && (x.g.length || x.avisos.length || !x.lug.no_puede || x.lug.lugares))) return 'mal'; return x.r.ok; };
ok([{ epi: 'admin_principal' }, { epi: 'admin_secundario' }, { hub: 'admin_principal' }].every((apps) => entra({ ses: { email: 'x@x', apps } }) === true), 'pasa el administrador de Epi (principal o secundario) y el principal del Hub');
ok([{ hub: 'admin_secundario' }, { hub: 'admin' }, { mi: 'admin_principal' }, { grow: 'admin_principal', hola: 'admin_principal' }, { hub: 'admin_secundario', mi: 'admin_principal' }, { epi: 'supervisor' }, { epi: 'admin' }, {}, undefined].every((apps) => entra({ ses: { email: 'x@x', apps } }) === false) && entra({ ses: { apps: { epi: 'admin_principal' } } }) === false, 'el papel de otra app, el secundario del Hub, supervisión o una sesión sin correo: no');
ok(entra({ ses: S8, fichas: [F()] }) === true, 'su única ficha activa en Epi, marcada como administrador: sí');
ok([[F({ isAdmin: 'true' })], [F({ isAdmin: false })], [F({ active: false })], [F(), F({ id: '9' })], [F(), F({ id: '9', isAdmin: false })], [F({ email: 'otra@x', notifEmail: 'ocho@x' })]].every((fichas) => entra({ ses: S8, fichas }) === false) && entra({ ses: S8, fichas: [F()], sinEpi: true }) === false, 'una ficha apagada, sin la marca, repetida o de otro correo, o Epi sin poder leerse: no');
/* La pantalla prometió a quién se le escribe: si la ruta cambió mientras tanto, no se mueve nada y se vuelve a preguntar. */
const otra = (x) => !x.r.ok && x.r.cambio === true && !x.g.length && !x.avisos.length;
ok(otra(servidor({ b: { avisa: false } })) && /se confirmó mientras/.test(servidor({ b: { avisa: false } }).r.error) && otra(servidor({ b: { avisa: undefined } })) && otra(servidor({ b: { avisa: 'true' } })), 'si la ruta se confirmó mientras la mirabas, o falta el dato, no se mueve ni sale un correo');
ok(otra(servidor({ trab: { estado: 'tentativa' } })) && (q = servidor({ trab: { estado: 'tentativa' }, b: { avisa: false } })).r.ok && q.g.length === 1 && !q.avisos.length, 'una tentativa se pasa sin correo solo si la pantalla dijo que no salía');
const sc = R.avisa({ per: { n: 'Nora Uno' }, estado: 'confirmada', correo: '' }, 'Vera Tres', true); ok(sc.va.join() === 'Vera Tres' && /A Nora Uno avísale tú/.test(sc.txt), 'si el trabajo no trae el correo de quien lo tenía, no promete avisarle');
q = servidor({});
const hub = lee('apps-script/Código.js'), pap = lee('apps-script/papelajustes.js');
ok(/case 'mapaLugares': return json_\(mapaLugaresApi_\(ses\)\)/.test(hub) && /case 'mapaPasar': return json_\(mapaPasarApi_\(ses, body\)\)/.test(hub) && /mapaPasar: 'admin'/.test(pap), 'las dos acciones van con la sesión, y mapaPasar la comprueba en ese momento');

/* ── La página ── */
const IX = lee('index.html'), J = lee('js/mapa-del-dia.js'), CSS = lee('ds/mapa-del-dia.css'), G = {}; G.window = G; vm.createContext(G); vm.runInContext(lee('js/mapa-guatemala.js'), G);
ok(/SAMapaDia\.hub\(\{ vista: this\.state\.vista, H: this\.state\.hoy, hub: this, toast: this\.state\.toast \}\)/.test(IX) && (IX.match(/<div class="bento">/g) || []).length === 1 && /<div class="hub-raiz">/.test(IX), '«Lo de hoy» sigue montado debajo, con su mismo bento');
ok(/ausencias: \[\] \}\) \}\);/.test(IX) && !/localStorage|sessionStorage|indexedDB/.test(J), 'el mapa no guarda nada en el teléfono, y las ausencias no van a la copia');
ok(Object.keys(G.SAMapaGuatemala).sort().join() === 'a,c,fecha,fuente,q,v' && G.SAMapaGuatemala.c.length === 5 && /ODbL/.test(G.SAMapaGuatemala.fuente) && /© OpenStreetMap/.test(J), 'el archivo de calles trae solo calles, verdes y pistas, con su fuente y su fecha; y la pantalla dice de quién son');
ok(/Las horas son un cálculo/.test(J) && /Las líneas del mapa muestran el orden de las paradas, no las calles/.test(J), 'la pantalla dice que las horas son un cálculo y que las líneas son el orden, no el camino');
ok(/avisa: R\.avisa\(t, v\.n, D\.esHoy\)\.va\.length > 0/.test(J) && /r\.no_puede/.test(J) && /href="https:\/\/www\.openstreetmap\.org\/copyright"/.test(J), 'la pantalla manda lo que prometió, deja el inicio de siempre a quien no puede, y enlaza la licencia del mapa');
const kb = fs.statSync(path.join(RAIZ, 'js/mapa-guatemala.js')).size / 1024; ok(kb < 90 && !/mapa-guatemala/.test(IX), 'las calles pesan menos de 90 KB (' + kb.toFixed(0) + ') y se piden después, sin frenar el inicio');
ok(!/\b14\.[56]\d{3}|-90\.\d{4}/.test((J + CSS + lee('js/mapa-del-dia-reglas.js')).replace(/14\.6095/g, '')), 'ninguna coordenada escrita en la página (14.6095 es el centro del dibujo de la ciudad)');
process.exit(fallo);
