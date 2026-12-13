/* Prueba del organigrama vivo de Tu equipo (apps-script/organigrama.js y js/alma-organigrama.js) con dobles: sin internet
   ni Google. Juan, 12-dic-2026 (specs/2026-12-12-organigrama-equipo). Revisa:
   1. la órbita de los destellos: en la mitad de adelante nunca pasan por enfrente del planeta ni lo tocan (con su brillo);
      en la de atrás sí se esconden detrás («alrededor: arriba, a un lado, abajo o al otro, pero sin tocar»);
   2. orgSistema_: cada estado va a su destello (curso · pendiente · atorada · terminada), cada destello cae en un planeta
      que existe y cada parada de su viaje también; lo viejo no crea planetas vacíos;
   3. Los 4 siempre están con sus 4 destellos (uno por rol, con su color de js/alma-cuatro-colores.js) y sus pistas salen de lo que
      saben hacer (CUATRO_PISTAS_ → un rol de CUATRO_L_PASOS_);
   4. los mapas que enlaza cada nivel existen en alma/mapas.json;
   5. alma/agentes.html carga el organigrama y js/alma-cuatro-colores.js, y nadie más copia los colores del arcoíris de Los 4.
   Decisión 053 (docs/decisiones/053-organigrama-luz-de-alma.md).
   node .github/organigrama.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..'), AS = path.join(RAIZ, 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

/* 1 · la órbita */
const win = { document: {}, matchMedia: () => ({ matches: false }) };
vm.runInNewContext(leer('js/alma-organigrama.js'), { window: win, Math, Object, String, Number, Date, JSON });
const OG = win.AlmaOrganigrama;
ok(OG && typeof OG.lunaPos === 'function', '1 · js/alma-organigrama.js deja AlmaOrganigrama.lunaPos');
['apuntar', 'entrar', 'salir', 'girar', 'acercar', 'planetas', 'irA'].forEach(k => ok(OG && typeof OG[k] === 'function', '1 · la API de gestos tiene ' + k + '()'));
ok(OG && Object.getOwnPropertyDescriptor(OG, 'nivelActual') && Object.getOwnPropertyDescriptor(OG, 'nivelActual').get, '1 · la API tiene nivelActual');
let peor = 1e9, escondidas = 0, total = 0;
for (let r = 12; r <= 45; r += 3) for (let S = 0.85; S <= 1.35; S += 0.1) for (let anillo = 0; anillo <= 2; anillo++) for (let om = 0; om < 6.3; om += 0.7)
  for (let a = 0; a < 6.3; a += 0.05) {
    const P = { x: 0, y: 0, r }, q = OG.lunaPos(P, { anillo, om }, a, S), dist = Math.hypot(q.x, q.y); total++;
    if (q.z >= 0) peor = Math.min(peor, dist - (r + 7 * S));   // adelante: fuera del planeta y del medio destello (14 px · S / 2)
    if (q.oculta) escondidas++;
  }
ok(peor >= 0, '1 · adelante ningún destello toca su planeta (margen mínimo ' + peor.toFixed(1) + ' px)');
ok(escondidas > total * 0.05, '1 · atrás los destellos se esconden detrás del planeta (' + escondidas + ' de ' + total + ')');

/* 2 y 3 · orgSistema_ con dobles */
const ahora = Date.now(), H = 3600000;
const props = {};
const ctx = { console: { log() {}, error: m => { console.log('::error::' + m); fallo = 1; } }, JSON, Date, Math, String, Number, Array, RegExp, Object, isFinite,
  Utilities: { formatDate: (d, tz, f) => { const x = new Date(d); return f === 'yyyy-MM' ? x.toISOString().slice(0, 7) : x.toISOString().slice(0, 10); } },
  CFG: { TZ: 'UTC' } };
vm.createContext(ctx);
const extraer = (f, nombres) => {   // solo las declaraciones que hacen falta (el archivo entero pide medio Hub)
  const s = fs.readFileSync(path.join(AS, f), 'utf8');
  return nombres.map(n => {
    const i = s.search(new RegExp('^(?:var|function) ' + n + '\\b', 'm')); if (i < 0) throw new Error(n + ' no está en ' + f);
    let j = i, prof = 0, vio = false;
    for (; j < s.length; j++) { const c = s[j]; if (c === '{' || c === '[') { prof++; vio = true; } else if (c === '}' || c === ']') { prof--; if (vio && prof === 0) break; } }
    return s.slice(i, j + 1) + (s[j + 1] === ';' ? ';' : '');
  }).join('\n');
};
vm.runInContext(fs.readFileSync(path.join(AS, 'organigrama.js'), 'utf8'), ctx);
vm.runInContext(extraer('equipos.js', ['EQS_', 'eqAreaDe_']), ctx);
vm.runInContext(extraer('cuatro.js', ['CUATRO_ROLES_', 'cuatroEncendido_', 'cuatroPedido_']), ctx);
vm.runInContext('var CUATRO_L_PESTANA_ = "pestaña";\n' + extraer('cuatrolanzar.js', ['CUATRO_L_PASOS_', 'CUATRO_PISTAS_']), ctx);
vm.runInContext(`
var CUATRO_PROP_ = 'CUATRO_ESTADO', MICRO_ESTADOS_ = { cerrado: 'cerrado' };
var E4_ = { encendido: { hasta: ${ahora + H} }, pedidos: [{ id: 'p1', objetivo: 'Tres hoteles' }], agentes: {
  coordinador: { estado: 'trabajando', paso: 'Reparte', pedido: 'p1' }, buscador: { estado: 'durmiendo', espera: { que: 'pagina' } },
  navegador: { estado: 'trabado', nota: 'No abre la página' }, revisor: { estado: 'libre' } } };
function cuatroLeer_() { return E4_; }
function microFilasTodas_() { return [
  { id: 'm1', proyecto: 'Alma App', subproyecto: 'Voz', nombre: 'Voz local', estado: 'en trabajo', actualizado: ${ahora - H} },
  { id: 'm2', proyecto: 'Alma App', subproyecto: 'Tu equipo', nombre: 'Organigrama', estado: 'por probar', actualizado: ${ahora - 2 * H} },
  { id: 'm3', proyecto: 'Spacio AM', subproyecto: '', nombre: 'Web', estado: 'bloqueado', que_falta: 'Falta la llave', actualizado: ${ahora - H} },
  { id: 'm4', proyecto: 'Viejo', subproyecto: 'Nada', nombre: 'Viejo', estado: 'en trabajo', actualizado: ${ahora - 40 * 86400000} }]; }
function regVista_(m) { return m; }
`, ctx);
const iso = ms => new Date(ms).toISOString();
const A = [{ id: 'operaciones', nombre: 'Operaciones', estado: 'activo', horas: '7' }, { id: 'finanzas', nombre: 'Finanzas', estado: 'activo', presupuesto_usd: 5, gasto_mes: 6, mes: iso(ahora).slice(0, 7) },
  { id: 'mantenimiento', nombre: 'Mantenimiento', estado: 'activo' }, { id: 'desarrollo', nombre: 'Desarrollo', estado: 'activo' }, { id: 'dev_pruebas', nombre: 'Desarrollo · Pruebas', estado: 'activo' }];
const T = [
  { id: 1, agente: 'operaciones', origen: 'rutina', estado: 'en_curso', creado: iso(ahora - 0.2 * H) },
  { id: 2, agente: 'operaciones', origen: 'pedido', pedido: 'Revisa 1102', estado: 'en_curso', creado: iso(ahora - 5 * H) },
  { id: 3, agente: 'dev_pruebas', origen: 'rutina', estado: 'error', informe: 'No se pudo: sin red', creado: iso(ahora - 2 * H), terminado: iso(ahora - 2 * H) },
  { id: 4, agente: 'mantenimiento', origen: 'rutina', estado: 'hecha', creado: iso(ahora - 30 * 86400000), terminado: iso(ahora - 30 * 86400000) },
  { id: 5, agente: 'finanzas', origen: 'agente:mantenimiento', pedido: 'Pagar al plomero', estado: 'en_curso', creado: iso(ahora - 0.1 * H) },
  { id: 6, agente: 'operaciones', origen: 'rutina', estado: 'hecha', creado: iso(ahora - 60000), terminado: iso(ahora - 30000) }];
const PV = [{ id: 9, agente: 'operaciones', estado: 'pendiente', titulo: 'Crear tarea', creado: iso(ahora - H) }, { id: 10, agente: 'finanzas', estado: 'pendiente', titulo: 'Nota vieja', creado: iso(ahora - 80 * H) }];
const sis = ctx.orgSistema_(T, PV, A);
const N = {}; sis.nodos.forEach(n => { N[n.k] = n; });
const tid = id => sis.tareas.filter(t => t.id === id)[0] || {};
ok(tid('agt:1').e === 'curso' && tid('agt:1').en === 'g:operaciones:horario', '2 · en_curso reciente → curso en «Su horario» de Operaciones');
ok(tid('agt:2').e === 'atorada' && /Se cayó/.test(tid('agt:2').porque), '2 · en_curso de 5 h → atorada con por qué');
ok(tid('agt:3').e === 'atorada' && tid('agt:3').en === 'ag:dev_pruebas', '2 · error → atorada en su agente (Desarrollo tiene varios)');
ok(!tid('agt:4').id && !N['g:mantenimiento:horario'], '2 · lo viejo no crea planetas vacíos');
ok(tid('agt:5').e === 'curso' && JSON.stringify(tid('agt:5').viaje) === JSON.stringify(['mantenimiento', 'g:finanzas:pedidos']), '2 · de un área a otra se ve viajar (Mantenimiento → Finanzas)');
ok(tid('agt:6').e === 'terminada' && sis.hechas_hoy >= 1, '2 · hecha hoy → terminada');
ok(tid('agp:9').e === 'pendiente' && tid('agp:9').en === 'juan:si' && tid('agp:10').e === 'atorada', '2 · espera tu sí → pendiente en Juan; de más de 48 h → atorada');
ok(tid('pres:finanzas').e === 'atorada', '2 · presupuesto agotado → atorada');
ok(tid('mp:m1').e === 'curso' && tid('mp:m1').en === 's:Alma App›Voz' && tid('mp:m2').en === 'juan:probar' && tid('mp:m3').e === 'atorada' && !tid('mp:m4').id, '2 · el registro de proyectos va a Claudio › Proyecto › Subproyecto');
const sinNodo = sis.tareas.filter(t => !N[t.en]).map(t => t.id);
ok(!sinNodo.length, '2 · cada destello cae en un planeta que existe' + (sinNodo.length ? ' (no: ' + sinNodo.join(', ') + ')' : ''));
const malViaje = sis.tareas.filter(t => (t.viaje || []).some(k => k !== 'alma' && !N[k])).map(t => t.id);
ok(!malViaje.length, '2 · cada parada de un viaje existe' + (malViaje.length ? ' (no: ' + malViaje.join(', ') + ')' : ''));
const padres = sis.nodos.filter(n => n.padre && !N[n.padre]).map(n => n.k);
ok(!padres.length, '2 · cada planeta de abajo tiene su planeta de arriba');
const ESTADOS = ['curso', 'pendiente', 'atorada', 'terminada', 'libre'];
ok(sis.tareas.every(t => ESTADOS.indexOf(t.e) >= 0), '2 · todos los estados son de la lista');
ok(sis.tareas.filter(t => t.e === 'atorada').every(t => t.porque), '2 · todo lo atorado dice por qué');

const c4 = sis.tareas.filter(t => /^c4:/.test(t.id));
ok(c4.length === 4 && N.cuatro, '3 · Los 4 siempre: su planeta y 4 destellos');
ok(JSON.stringify(c4.map(t => t.e)) === JSON.stringify(['curso', 'pendiente', 'atorada', 'libre']), '3 · trabajando · durmiendo · trabado · libre → curso · pendiente · atorada · libre');
ok(c4.every(t => /^cuatro-(naranja|verde|azul|blanco)$/.test(t.c)), '3 · sus colores vienen de js/alma-cuatro-colores.js (cuatro-<color>)');
ctx.E4_.agentes = {}; ctx.E4_.encendido = null;
const sis2 = ctx.orgSistema_([], [], []);
ok(sis2.tareas.filter(t => /^c4:/.test(t.id) && t.e === 'libre').length === 4, '3 · apagados, sus 4 destellos siguen ahí (libres)');
ok(sis2.cuatro && sis2.cuatro.pistas.length >= 3, '3 · el planeta trae sus pistas');
ok(ctx.CUATRO_PISTAS_.every(p => ctx.CUATRO_L_PASOS_[p.rol] && p.t.length <= 48), '3 · cada pista es de un rol que existe y es corta (≤ 48 letras)');

/* 4 · los mapas */
const mapas = JSON.parse(leer('alma/mapas.json')), ids = new Set((Array.isArray(mapas) ? mapas : mapas.mapas || []).map(m => m.id));
const js = leer('js/alma-organigrama.js'), m = /var MAPAS = (\{[^}]*\})/.exec(js), MAPAS = m ? vm.runInNewContext('(' + m[1] + ')') : {};
const todo = (/var MAPA_TODO = '([^']+)'/.exec(js) || [])[1];
ok(Object.keys(MAPAS).length >= 5, '4 · el organigrama enlaza los mapas por nivel');
Object.keys(MAPAS).forEach(k => ok(ids.has(MAPAS[k]), '4 · «' + (k || 'Tu equipo') + '» → mapa «' + MAPAS[k] + '» existe en alma/mapas.json'));
ok(ids.has(todo), '4 · sin su mapa, enlaza «' + todo + '» (existe)');

/* 5 · la página y una sola fuente del arcoíris */
const pag = leer('alma/agentes.html'), tag = f => pag.indexOf('<script src="../js/' + f + '?v=');
ok(/id="org-vivo"/.test(pag) && tag('alma-cuatro-colores.js') > 0 && tag('alma-cuatro-colores.js') < tag('alma-organigrama.js'), '5 · alma/agentes.html tiene #org-vivo y carga los colores de Los 4 antes del organigrama');
ok(/AlmaOrganigrama\.datos\(r\.sistema, r\.agentes\)/.test(pag), '5 · la página le pasa los agentes (los niveles «El equipo» y «Cómo trabaja»)');
ok(!/class="piedra"/.test(pag), '5 · sin piedras propias (Una sola roca)');
ok(/SANiveles\.registrar\(ADAPTADOR\)/.test(leer('js/alma-organigrama.js')) && /data-nivel-id/.test(leer('js/alma-organigrama.js')) && tag('sa-niveles.js') > 0 && tag('sa-niveles.js') < tag('alma-organigrama.js') && tag('sa-gestos.js') > 0,
  '5 · los gestos de la mano (Decisión 051) manejan el organigrama: carga SANiveles y sa-gestos, se registra y cada planeta lleva data-nivel-id');
const wc = { document: { documentElement: { style: { setProperty() {} } } } };
vm.runInNewContext(leer('js/alma-cuatro-colores.js'), { window: wc, Object, String });
const CC = wc.AlmaCuatroColores || { roles: {}, arcoiris: [] };
const HEXES = Object.keys(CC.roles).map(r => CC.roles[r][3]).concat(CC.arcoiris);   // los de punto y el arcoíris (los tonos claros se repiten en otros lados)
ok(HEXES.length === 8 && CC.punto('cuatro-naranja') === CC.roles.coordinador[3], '5 · js/alma-cuatro-colores.js trae el color de cada uno y el arcoíris');
const HEX = new RegExp(HEXES.join('|'), 'i'), copias = [];
const andar = d => fs.readdirSync(path.join(RAIZ, d), { withFileTypes: true }).forEach(e => {
  const f = path.join(d, e.name);
  if (e.isDirectory()) { if (!/^(node_modules|\.git|specs|docs)$/.test(e.name)) andar(f); return; }
  if (!/\.(html|css|js)$/.test(e.name) || f === path.join('js', 'alma-cuatro-colores.js') || f === path.join('.github', 'organigrama.js')) return;
  if (HEX.test(fs.readFileSync(path.join(RAIZ, f), 'utf8'))) copias.push(f);
});
['alma', 'js', 'ds'].forEach(andar);
ok(!copias.length, '5 · los colores de Los 4 viven solo en js/alma-cuatro-colores.js' + (copias.length ? ' (copiados en: ' + copias.join(', ') + '; usa window.AlmaCuatroColores o var(--cuatro-…))' : ''));

if (fallo) { console.log('Falló el organigrama vivo.'); process.exit(1); }
console.log('OK · organigrama vivo');
