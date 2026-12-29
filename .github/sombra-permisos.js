/* Revisión de permisos (temporal, apps-script/sombrapermisos.js): compara dos versiones de la regla de permisos y solo
   cuenta. Aquí, con cuentas inventadas: que cuente bien, que solo guarde números, que no lea hojas en una llamada,
   que un error nunca la frene y que solo el principal la vea. Uso: node .github/sombra-permisos.js [raíz] [puertaadmin.js] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const RAIZ = process.argv[2] || path.join(__dirname, '..'), leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8'), SRC = leer('apps-script/sombrapermisos.js');
const CUPO_ACC = leer('apps-script/cupo.js').match(/var CUPO_ACCIONES_ = \{[\s\S]*?\n?\};/)[0] + '\n';
let fallos = 0; const ok = (b, q) => { console.log((b ? '✓ ' : '::error::✗ ') + q); if (!b) fallos++; };
const P = 'principal@ejemplo.test', E = 'equipo@ejemplo.test', N = 'nuevo@ejemplo.test', CAB = ['email', 'nombre', 'telefono', 'email_alterno', 'perm_mi', 'perm_epi', 'perm_grow', 'perm_hola'];
const FP = { email: P, alternos: ['otro@ejemplo.test'], principal: true, tels: ['1'] }, FE = { email: E, alternos: [], principal: false, tels: ['2'] }, FS = { email: 'solo@ejemplo.test', alternos: [], principal: true, tels: [] };
const FILAS = [CAB, [P, 'Persona Uno', '1', 'otro@ejemplo.test', 'admin_principal', '', '', ''], [E, 'Persona Dos', '2', '', '', 'admin_secundario', '', ''], ['solo@ejemplo.test', 'Persona Tres', '', '', '', 'admin', '', '']];
function caja(o) {
  o = Object.assign({ lista: [FP, FE], filas: FILAS, candado: true }, o); const S = { props: {}, cache: {}, hojas: 0, puso: 0, aviso: [] };
  if (o.lista) S.cache.op_admins3 = JSON.stringify(o.lista);
  const g = vm.createContext({ console: { log() {}, error() {}, warn: x => S.aviso.push(String(x)) }, CFG: { TZ: 'America/Guatemala' }, OP_ADM_: null, AGENTE_CANAL_: o.canal || 'app', PARA_ALMA_CANAL_: 'instruccion', SHEET_ACCESOS_ID: 'x',
    CacheService: { getScriptCache: () => { if (o.cacheFalla) throw new Error('caché de ' + P); return { get: k => S.cache[k] || null, getAll: ks => { const r = {}; ks.forEach(k => { if (S.cache[k]) r[k] = S.cache[k]; }); return r; }, put: (k, v, s) => { S.cache[k] = v; S.ttl = s; } }; } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in S.props ? S.props[k] : null), setProperty: (k, v) => { if (o.propFalla) throw new Error('propiedad'); S.puso++; S.props[k] = v; } }) },
    Utilities: { formatDate: () => o.dia || '2026-12-27' }, paraClaudeHuella_: t => crypto.createHash('sha256').update(t).digest('hex'),
    candadoTomar_: () => (o.candado ? () => { S.suelto = 1; } : null), adminsOp_: () => o.lista || [],
    SpreadsheetApp: { openById: () => { S.hojas++; if (!o.filas) throw new Error('hoja'); return { getSheets: () => [{ getDataRange: () => ({ getDisplayValues: () => o.filas }) }] }; } } });
  vm.runInContext(CUPO_ACC + SRC, g); if (o.puerta) vm.runInContext(o.puerta, g, { filename: 'puertaadmin.js' }); return { g, S, o, d: () => JSON.parse(S.props.SOMBRA_PERMISOS || '{}') };
}
/* 1. Qué cambiaría: [caso, sesión, acción, entra, principal, ficha]. */
{ const g = caja().g, l = [FP, FE];
  [['perfil 1, acción normal', { email: P, apps: { mi: 'admin_principal' } }, 'opEnviar', 0, 0, 0], ['perfil 2, acción normal', { email: 'otro@ejemplo.test', apps: {} }, 'opEnviar', 0, 0, 0], ['perfil 3, acción normal', { email: E, apps: { epi: 'admin_secundario' } }, 'opEnviar', 0, 0, 0],
    ['perfil 4, acción normal', { email: N, apps: { mi: 'propietario' } }, 'opEnviar', 1, 0, 0], ['perfil 4, acción de la lista', { email: N, apps: { mi: 'propietario' } }, 'cocina', 0, 0, 0],
    ['perfil 5, acción normal', { email: N, email_alterno: P, apps: { mi: 'admin_principal' } }, 'opEnviar', 0, 1, 1], ['perfil 6, acción normal', { email: N, email_alterno: E, apps: { epi: 'admin2' } }, 'opEnviar', 0, 0, 1]
  ].forEach(([q, s, a, e, p, f]) => { const r = g.sombraComparar_(s, l, a); ok(+r.e === e && +r.p === p && +r.f === f, 'compara: ' + q); });
  ok(g.sombraComparar_({ email: E, apps: { epi: 'admin' } }, [FE], 'opEnviar').p === true, 'compara: lista 2'); }
/* 2. Contar: una vez por perfil, solo números, sin hojas. */
{ const c = caja(), s = { email: P, nombre: 'Persona Uno', apps: { mi: 'admin_principal' } }, x = { email: N, nombre: 'Persona Nueva', email_alterno: E, apps: { mi: 'propietario' } };
  c.g.sombraPermisos_(s, 'opEnviar'); c.g.sombraPermisos_(s, 'calleRapida'); ok(c.d().igual === 1 && c.S.puso === 1 && c.S.ttl === 21600 && c.S.suelto === 1, 'un perfil se cuenta una vez, no en cada llamada');
  c.g.sombraPermisos_(x, 'opEnviar'); c.g.sombraPermisos_(x, 'opEnviar'); c.g.sombraPermisos_(x, 'gasto'); const d = c.d(), h = d.dias['2026-12-27'];
  ok(d.cambian === 2 && h.entra === 2 && h.igual === 1 && h.principal_igual === 1 && h.admin_igual === 0 && d.acciones.opEnviar === 1 && d.acciones.gasto === 1 && d.desde === '2026-12-27', 'las demás, una vez por acción, con su día y la fecha de inicio');
  ok(!/@|Persona|ejemplo/.test(c.S.props.SOMBRA_PERMISOS) && !Object.keys(c.S.cache).some(k => /@/.test(k)) && c.S.hojas === 0, 'solo números y nombres de acciones; ninguna hoja');
  for (const a of ['a@b.c', 'Persona', 'inventada', 'z'.repeat(90), '', null, 'constructor']) c.g.sombraPermisos_(x, a); ok(Object.keys(c.d().acciones).sort().join() === 'gasto,opEnviar,otra' && c.d().acciones.otra === 1, 'solo nombres de acciones conocidas; el resto, «otra»');
  c.g.sombraPermisos_({ email: E, apps: { epi: 'admin_secundario' } }, 'opEnviar'); ok(c.d().dias['2026-12-27'].admin_igual === 1 && c.d().dias['2026-12-27'].principal_igual === 1, 'principal_igual y admin_igual, por día');
  c.S.props.SOMBRA_PERMISOS = JSON.stringify({ dias: Object.fromEntries([...Array(40)].map((_, i) => ['2026-10-' + String(i).padStart(2, '0'), { igual: 1 }])) }); c.g.sombraPermisos_({ email: 'mas@ejemplo.test', apps: {} }, 'opEnviar'); ok(Object.keys(c.d().dias).length === 31, 'guarda 31 días'); }
/* 3. Nunca frena una llamada. */
[['la caché falla', { cacheFalla: 1 }], ['la propiedad falla', { propFalla: 1 }], ['el candado está ocupado', { candado: false }], ['no hay lista en caché', { lista: null }]].forEach(([q, o]) => { const c = caja(o); let r = 'x';
  try { r = c.g.sombraPermisos_({ email: P, apps: {} }, 'calleRapida'); } catch (e) { r = 'lanzó'; } ok(r === undefined && c.S.hojas === 0 && !c.S.props.SOMBRA_PERMISOS && !c.S.aviso.some(a => /@/.test(a)), q + ': la llamada sigue, sin leer hojas'); });
{ const c = caja(); [null, {}, { email: '' }].forEach(s => c.g.sombraPermisos_(s, 'opEnviar')); ok(!c.S.puso, 'sin sesión no cuenta');
  const cod = leer('apps-script/Código.js'), i = cod.indexOf('sombraPermisos_(ses, body.action);'), L = cod.slice(cod.lastIndexOf('\n', i), cod.indexOf('\n', i));
  ok((cod.match(/sombraPermisos_\(/g) || []).length === 1 && cod.indexOf("if (ses) marcaAcceso_('HUB_ULTIMA_SESION')") > 0 && i > cod.indexOf("if (ses) marcaAcceso_('HUB_ULTIMA_SESION')") && i < cod.indexOf('switch (body.action)', cod.indexOf('function hubApi_(')) && /^\s*if \(ses && typeof sombraPermisos_ === 'function'\) sombra/.test(L), 'hubApi_ la llama una vez, con la sesión comprobada, y no usa su respuesta'); }
/* 4. Los principales y la línea de Ajustes. */
{ const c = caja({ lista: [FP, FE, FS] }), t = c.g.sombraAjustes_(), p = c.d().principales; c.g.sombraAjustes_();
  ok(p.hay === 2 && p.solo_por_admin === 1 && p.con_telefono === 1 && p.siguen === 2 && c.S.hojas === 1 && !/@|Persona/.test(c.S.props.SOMBRA_PERMISOS), 'cuenta los principales, con el perfil del login, una vez por hora'); ok(/todavía sin entradas/.test(t) && !/@/.test(t), 'la línea, sin entradas: ' + t);
  c.g.sombraPermisos_({ email: P, apps: {} }, 'opEnviar'); ok(/^Revisión de permisos: todo igual, desde el 27\/12\./.test(c.g.sombraAjustes_()), 'la línea: ' + c.g.sombraAjustes_());
  c.g.sombraPermisos_({ email: N, apps: {} }, 'opEnviar'); ok(/^Revisión de permisos: 1 entrada cambiaría de 2 \(entrar al Hub, 1; ser el principal, 0; su ficha, 0\), desde/.test(c.g.sombraAjustes_()), 'la línea: ' + c.g.sombraAjustes_());
  [['1', 'encendido'], ['0', 'apagado'], [undefined, 'apagado']].forEach(([v, d]) => { if (v === undefined) delete c.S.props.HUB_SOLO_SESION; else c.S.props.HUB_SOLO_SESION = v; const l = c.g.sombraAjustes_(); ok(/^Revisión de permisos/.test(l) && l.endsWith(' Modo «solo con sesión»: ' + d + '.') && !/HUB_|\n/.test(l), 'la línea dice si el modo «solo con sesión» está ' + d + (v === undefined ? ' (sin configurar)' : '')); });
  const v = caja({ filas: null }); ok(/^Revisión/.test(v.g.sombraAjustes_()) && !v.S.puso, 'si la hoja no se puede leer, la línea sale igual');
  /* La Puerta de administradores apagada a mano se dice en la misma línea (cuando puertaadmin.js está). */
  { const pf = process.argv[3] || path.join(RAIZ, 'apps-script/puertaadmin.js');
    if (fs.existsSync(pf)) { const w = caja({ puerta: fs.readFileSync(pf, 'utf8') }), fin = ' Modo «solo con sesión»: apagado.', linea = x => { if (x === undefined) delete w.S.props.HUB_PUERTA_ADMIN; else w.S.props.HUB_PUERTA_ADMIN = x; return w.g.sombraAjustes_(); };
      const off = linea('0'); ok(/^Revisión de permisos/.test(off) && off.includes(fin + ' Puerta de administradores: apagada a mano') && off.endsWith('.') && !/HUB_|\n|@/.test(off), 'la línea dice cuando la Puerta de administradores está apagada a mano: ' + off.slice(off.indexOf(fin) + fin.length));
      ok([undefined, '1', ''].every(x => linea(x).endsWith(fin)), 'con la puerta encendida, la línea no la nombra');
      w.g.sombraLinea_ = () => { throw new Error('de prueba'); }; ok(/^Puerta de administradores: apagada a mano/.test(linea('0')) && linea('1') === '', 'si la línea falla, la frase de la puerta apagada sale igual'); }
    else console.log('· puertaadmin.js todavía no está: la frase de la puerta apagada se prueba cuando llegue'); }
  const h = c.S.hojas, a = c.g.sombraParaAlma_(FP); ok(a.ok && /cambiaría/.test(a.resumen) && a.principales.hay === 2 && !/@|Persona/.test(JSON.stringify(a)) && c.S.hojas === h && c.g.sombraParaAlma_(FE).ok === false && c.g.sombraParaAlma_(null).ok === false, 'Alma se lo dice solo al principal, sin leer hojas');
  c.g.AGENTE_CANAL_ = 'instruccion'; const q = c.g.sombraParaAlma_(FP); ok(q.ok === false && Object.keys(q).join() === 'ok,error' && !/\d/.test(q.error) && c.S.hojas === h, 'en un issue público se niega, sin números'); }
{ const T = leer('apps-script/tarjetadatos.js'), i = T.indexOf('function historialSinPrivado_('), g = vm.createContext({}); vm.runInContext(T.slice(i, T.indexOf('\n}', i) + 2), g);
  const c = caja(); c.g.sombraPermisos_({ email: N, apps: {} }, 'opEnviar'); const f = ['¿Cómo va la revisión de permisos?', c.g.sombraAjustes_(), 'Va bien: 2 entradas cambiarían.', 'Llegan 3 mañana'].map(texto => ({ texto }));
  ok(g.historialSinPrivado_(f).map(x => x.texto).join() === 'Llegan 3 mañana', 'el historial sin lo privado tampoco la lleva'); }
{ const ll = leer('apps-script/llaves.js'), f = ll.slice(ll.indexOf('function llaveEstadoApi_'), ll.indexOf('\n}', ll.indexOf('function llaveEstadoApi_'))), H = leer('alma/inicio.html');
  ok(f.indexOf('!llavesAdmin_(ses)') > 0 && f.indexOf('!llavesAdmin_(ses)') < f.indexOf('sombraAjustes_()') && /data-pag="diagnostico"[\s\S]*?id="n-permisos"[^>]*hidden[\s\S]*?<\/section>/.test(H) && /\$\("n-permisos"\)\.textContent = r\.permisos/.test(H), 'Ajustes › Diagnóstico: una línea, después de comprobar que es el principal');
  ok(/APP_KEYS\s*=\s*\['mi','epi','grow','hola'\]/.test(leer('login/apps-script/03-auth-endpoint.js')) && SRC.includes("['mi', 'epi', 'grow', 'hola']"), 'las apps del perfil son las del login'); }
{ const cod = leer('apps-script/Código.js'), i = cod.indexOf('function hubApi_('), acc = [...new Set([...cod.slice(i, cod.indexOf('\n}\n', i)).matchAll(/case '(\w+)'/g)].map(m => m[1]))], g = caja().g, faltan = acc.filter(a => g.sombraAccion_(a) !== a);
  ok((g.SOMBRA_INVITADOS_ + g.SOMBRA_OTRAS_).trim().split(/\s+/).every(a => acc.includes(a)), 'las acciones de las listas existen en hubApi_'); if (faltan.length) console.log('· se cuentan como «otra»: ' + faltan.join(', ')); }
/* 5. La copia es la misma regla (cuando puertaadmin.js está). */
{ const f = process.argv[3] || path.join(RAIZ, 'apps-script/puertaadmin.js'), saca = (t, n) => (t.match(new RegExp('^function ' + n + '\\([\\s\\S]*?^}', 'm')) || [''])[0];
  if (fs.existsSync(f)) { const T = fs.readFileSync(f, 'utf8'); ['RolAdmin_', 'RolSes_', 'FichasDe_'].forEach(n => ok(saca(T, 'hub' + n) && saca(T, 'hub' + n).replace(/\bhub(?=[A-Z])/g, 'sombra') === saca(SRC, 'sombra' + n), 'sombra' + n + ' es copia exacta'));
    ok((T.slice(T.indexOf('HUB_PUERTA_INVITADOS_ = ['), T.indexOf('];')).match(/^\s*'\w+'/gm) || []).map(x => x.trim().slice(1, -1)).join(' ') === (SRC.match(/SOMBRA_INVITADOS_ = ' (.*?) '/) || [])[1], 'las acciones de invitados son las mismas'); }
  else console.log('· puertaadmin.js todavía no está: la copia se compara cuando llegue'); }
if (fallos) { console.log('::error::Revisión de permisos: ' + fallos + ' fallo(s). Mira apps-script/sombrapermisos.js.'); process.exit(1); }
console.log('Revisión de permisos: OK');
