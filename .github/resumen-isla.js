/* El Resumen de la isla (apps-script/resumenisla.js · js/resumen-isla.js; Juan, 14-dic-2026, eligió la C · Resumen en el
   banco «El ritmo de los avisos del día»). Con dobles, sin red ni Google:
   1. resumenIslaArmar_ (la única que decide los renglones): sin nada → null; la sugerencia sola no es un resumen; como
      mucho 4, en el orden paso · atender · viene · sugerencia; la mañana sugiere un Moment y la tarde la Música; cada
      renglón trae su botón; ningún correo, teléfono ni código en los textos.
   2. mensajeIsla_ dice «resumen» para resumen_isla (antes que «accion») y el push sale «passive» (callado).
   3. resumenIslaRonda_: solo a las 8 y a las 18 de su zona, nunca en Descanso, una vez por día y franja, y guarda antes de avisar.
   4. La página: la isla del inicio lo carga y el avance (js/progreso-isla.js) le quita el lugar.
   Decisión 154 (docs/decisiones/154-el-resumen-de-la-isla.md)
   node .github/resumen-isla.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + ' — arréglalo en apps-script/resumenisla.js (Decisión 154) o actualiza esta revisión si Juan cambió la regla'); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const PROPS = {}, AVISOS = [];
const JUAN = { email: 'principal@ejemplo.test', nombre: 'Juan', principal: true };
const ctx = { console, JSON, String, Number, Object, Array, RegExp, Date, Math, isFinite, Error,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in PROPS ? PROPS[k] : null), setProperty: (k, v) => { PROPS[k] = String(v); }, deleteProperty: k => { delete PROPS[k]; } }) },
  Utilities: { formatDate: (d, tz, f) => d.toISOString().slice(0, 10), DigestAlgorithm: { MD5: 'md5' }, computeDigest: (a, s) => Array.from(require('crypto').createHash('md5').update(String(s)).digest()) },
  CFG: { TZ: 'America/Guatemala' }, jornadaZona_: () => 'Europe/Madrid', retClave_: () => 'VOZ_RET_abcdefghijklmnop', chatPrincipal_: () => JUAN, esAdminPrincipal_: a => !!a && a.principal,
  vozWebAdmin_: () => JUAN, retLeer_: () => [], pendFilas_: () => [] };
vm.createContext(ctx);
['avisotexto.js', 'mensajes.js', 'notifajustes.js', 'pushapp.js', 'resumenisla.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
const c = ctx;

/* 1. Los renglones */
const ev = { t: 'Reunión de ejemplo', hora: '10:30 a. m.', manana: false, lugar: 'Calle de ejemplo 1', enlace: '' };
const av = [{ titulo: 'Vuelo de ejemplo aterrizó', ts: 2 }, { titulo: 'Algo viejo', ts: 1 }];
ok(c.resumenIslaArmar_('manana', {}) === null && c.resumenIslaArmar_('manana', { avisos: [], atender: 0, evento: null }) === null, '1 · sin nada que contar no hay resumen (nunca vacío ni solo con la sugerencia)');
ok(c.resumenIslaArmar_('noche', { atender: 2 }) === null, '1 · solo dos franjas: mañana y tarde');
const m = c.resumenIslaArmar_('manana', { avisos: av, atender: 3, evento: ev });
ok(m && m.renglones.length === 4 && m.renglones.length <= c.RESUMEN_ISLA_MAX_, '1 · como mucho 4 renglones');
ok(m && m.renglones.map(x => x.que).join(',') === 'paso,atender,viene,sugerencia', '1 · el orden: lo que pasó, lo que espera, lo que viene y una sugerencia');
ok(m && m.titulo === 'Resumen de la mañana' && m.renglones[3].boton.abrir.t === 'moment', '1 · la mañana sugiere un Moment');
const t = c.resumenIslaArmar_('tarde', { atender: 1 });
ok(t && t.titulo === 'Resumen de la tarde' && t.renglones.length === 2 && t.renglones[1].boton.abrir.t === 'musica', '1 · la tarde sugiere la Música');
ok(m && m.renglones.every(x => x.texto && x.boton && x.boton.texto && x.boton.abrir && x.boton.abrir.t), '1 · ningún renglón sin su botón');
ok(m && /«Vuelo de ejemplo aterrizó»/.test(m.renglones[0].texto) && /^Pasaron 2 cosas/.test(m.renglones[0].texto), '1 · lo que pasó: cuántas y la más reciente');
ok(m && m.renglones[2].boton.texto === 'Ver el camino' && c.resumenIslaArmar_('tarde', { evento: Object.assign({}, ev, { lugar: '' }) }).renglones[0].boton.texto === 'Ver', '1 · lo que viene: con lugar, «Ver el camino»; sin lugar, «Ver»');
const sucio = c.resumenIslaArmar_('manana', { avisos: [{ titulo: 'Escribe a ana@ejemplo.test o al +502 5555 1234 con código 4821#', ts: 1 }] });
ok(sucio && !/@|5555|4821/.test(JSON.stringify(sucio)), '1 · sin correos, teléfonos ni códigos en los textos');

/* 2. La isla y el push */
ok(c.mensajeIsla_({ tipo: 'resumen_isla' }, null) === 'resumen' && c.mensajeIsla_({ tipo: 'resumen_isla' }, { opciones: [{ texto: 'x' }] }) === 'resumen', '2 · resumen_isla es «resumen» para la isla (antes que «accion»)');
c.vozAvisoSalida_ = a => ({ texto: a.texto, nivel: a.nivel });
const cu = c.pushAppCuerpo_(JUAN, { id: 'resumen-1', tipo: 'resumen_isla', texto: 'Tu resumen de la mañana: 2 cosas.', nivel: 3 }, { app: 'x' });
ok(cu && cu.body && cu.body.ios_interruption_level === 'passive' && cu.body.data.alma.isla === 'resumen', '2 · el push del resumen sale callado (passive) y le dice a la app que es «resumen»');
const cu2 = c.pushAppCuerpo_(JUAN, { id: 'x1', tipo: 'vuelo_aterrizo', texto: 'Aterrizó.', nivel: 3 }, { app: 'x' });
ok(cu2 && cu2.body.ios_interruption_level === 'active', '2 · los demás avisos no cambian');

/* 3. La ronda */
let fase = { fase: 'manana', h: 8.2, dia: '2026-12-22' };
c.jornadaFase_ = () => fase;
c.mensajeHistorial_ = () => [{ id: 'a1', ts: Date.now() - 3600000, tipo: 'vuelo_aterrizo', titulo: 'Vuelo de ejemplo aterrizó', texto: 'x' }, { id: 'p1', ts: Date.now() - 1800000, tipo: 'claude_listo', titulo: 'Cambio listo', texto: 'x' }, { id: 'h1', ts: Date.now() - 600000, tipo: 'huesped_espera', titulo: 'Huésped escalado', texto: 'x' }];
c.diaAgenda_ = () => null;
c.mensajeLeidos_ = () => []; c.mensajeDespues_ = () => ({});
c.avisoPoner_ = (adm, tipo, d, id, o) => { AVISOS.push({ tipo, d, id, o, guardado: Object.keys(PROPS).some(k => /^RESUMEN_ISLA_/.test(k)) }); return d.texto; };
let r = c.resumenIslaRonda_();
ok(r && AVISOS.length === 1 && AVISOS[0].tipo === 'resumen_isla' && AVISOS[0].guardado && AVISOS[0].o.privado && AVISOS[0].o.sinVoz, '3 · a las 8 de su zona sale el resumen, guardado antes de avisar, privado (el push solo lleva la frase) y sin voz');
ok(r && /^Pasó: «Vuelo/.test(r.renglones[0].texto) && r.renglones[1].que === 'atender' && /^1 cosa/.test(r.renglones[1].texto) && AVISOS[0].d.n === 2 && AVISOS[0].d.lineas.length === 2, '3 · lo que pasó no cuenta el avance (Cambio listo) ni lo que pide algo; eso va en «por atender»; la sugerencia no cuenta como cosa');
c.resumenIslaRonda_();
ok(AVISOS.length === 1, '3 · no se repite el mismo día y franja');
fase = { fase: 'manana', h: 9.1, dia: '2026-12-22' }; c.resumenIslaRonda_();
ok(AVISOS.length === 1, '3 · si el disparador vuelve dentro del margen, no se repite');
fase = { fase: 'manana', h: 11.2, dia: '2026-12-22' }; c.resumenIslaRonda_();
ok(AVISOS.length === 1 && c.resumenIslaFranja_(11.2) === '' && c.resumenIslaFranja_(9.6) === 'manana' && c.resumenIslaFranja_(19.9) === 'tarde', '3 · margen de 2 horas por si el disparador se salta una (8 a 10 y 18 a 20); fuera de él no sale');
fase = { fase: 'descanso', h: 3, dia: '2026-12-23' }; c.resumenIslaRonda_();
ok(AVISOS.length === 1, '3 · en Descanso (3 a. m.) no sale nada');
fase = { fase: 'noche', h: 18.05, dia: '2026-12-22' };
c.mensajeHistorial_ = () => [{ id: 'a1', ts: Date.now() - 3600000, tipo: 'vuelo_aterrizo', titulo: 'Viejo', texto: 'x' }];
c.resumenIslaRonda_();
ok(AVISOS.length === 1, '3 · lo que ya contó el resumen anterior no vuelve a contar (sin nada nuevo, nada sale)');
PROPS[Object.keys(PROPS).find(k => /^RESUMEN_ISLA_/.test(k))] = JSON.stringify({ clave: '20261222_manana', ts: Date.now() - 7200000, resumen: null });
c.resumenIslaRonda_();
ok(AVISOS.length === 2 && /tarde$/.test(AVISOS[1].id), '3 · a las 18 sale el de la tarde');
const idR = c.resumenIslaApi_({}, {}).resumen.id;
ok(c.resumenIslaApi_(null, {}).ok === false && c.resumenIslaApi_({}, {}).resumen && c.resumenIslaApi_({}, { visto: true }).resumen === null && c.resumenIslaApi_({}, {}).resumen === null, '3 · la página lo pide vigente y, al verlo, ya no vuelve');
ok(c.resumenIslaApi_({}, { id: idR }).resumen && c.resumenIslaApi_({}, { id: 'resumen-otro' }).resumen === null, '3 · al tocar su notificación, abre ese resumen aunque ya lo vio');
c.mensajeHistorial_ = () => [{ id: 'a2', ts: Date.now() + 1000, tipo: 'vuelo_aterrizo', titulo: 'Nuevo', texto: 'x' }];
const antes = JSON.stringify(PROPS), f = c.resumenIslaRonda_({ forzar: 'manana' });
ok(f && f.renglones.length === 2 && AVISOS.length === 2 && JSON.stringify(PROPS) === antes, '3 · el robot (forzar) lo arma sin avisar ni guardar');

/* 4. La página */
const INI = fs.readFileSync(path.join(R, 'alma', 'inicio.html'), 'utf8'), PI = fs.readFileSync(path.join(R, 'js', 'progreso-isla.js'), 'utf8');
ok(/<script src="\.\.\/js\/resumen-isla\.js\?v=[^"]+"><\/script>/.test(INI), '4 · el inicio carga js/resumen-isla.js con su ?v=');
const RI = fs.readFileSync(path.join(R, 'js', 'resumen-isla.js'), 'utf8');
ok(/I\.estado\(\{ id: ID, avance:/.test(PI) && /I\.estado\(\{ id: ID, quien: "Resumen", corto: "Resumen",/.test(RI) && !/sigue:/.test(RI), '4 · el avance (js/progreso-isla.js) nunca espera al resumen: va en Los 4, sin texto, y el resumen no se queda en la isla (entra con su palabra y pasa al número; Decisión 198)');
ok(/case 'resumen_isla': return json_\(resumenIslaApi_/.test(leer('Código.js')) && /resumenIslaRonda_\(\)/.test(leer('Código.js')), '4 · la acción resumen_isla existe y aprender() corre la ronda');

/* 5. El de prueba del robot (guardar) no pisa al real: la ronda no lo repite y la página lo muestra */
{
  const realAntes = PROPS[c.resumenIslaK_(JUAN)];
  fase = { fase: 'manana', h: 8.5, dia: '2026-12-24' };
  c.resumenIslaRonda_(); const n0 = AVISOS.length;
  const g = c.resumenIslaRobot_({ forzar: 'manana', guardar: true });
  c.resumenIslaRonda_();
  ok(g.guardado && AVISOS.length === n0 && JSON.parse(PROPS[c.resumenIslaK_(JUAN)]).clave === '20261224_manana' && c.resumenIslaApi_({}, {}).resumen.id === 'resumen-prueba_manana', '5 · el de prueba (robot con guardar) va aparte: no pisa al real ni lo hace repetir, y la isla lo muestra');
}
if (fallo) process.exit(1); else console.log('Todo bien.');
