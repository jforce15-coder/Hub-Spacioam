/* Ahorro (#1702): el redactor de huéspedes lee la base de conocimiento general de la caché, con dobles: sin hoja, sin red.
   1 · conocimientoPartes_ da el mismo «general» para dos propiedades y distinto texto
   2 · partes.texto tiene las mismas filas que conocimiento_ (solo cambia el orden) y empieza con lo general
   3 · conocimiento_ devuelve lo mismo que antes del cambio
   4 · redactar_: la base general es el primer bloque del system (sin marca), la marca 1h sigue en el bloque fijo y el
       mensaje solo trae lo de esta propiedad; entre los dos están todas las filas
   5 · sin kbGeneral en ctx, redactar_ manda lo de siempre
   node .github/ahorro-redactor.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const src = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
const fn = n => { const m = src.match(new RegExp('\\nfunction ' + n + '\\([\\s\\S]*?\\n}\\n')); if (!m) { ok(false, 'no encontré ' + n); return ''; } return m[0]; };
const constante = n => (src.match(new RegExp('\\nconst ' + n + ' = [^\\n]*')) || [''])[0];
const codigo = ['aplicaA_', 'kbFilas_', 'kbFmt_', 'kbCola_', 'conocimiento_', 'conocimientoPartes_', 'redactar_'].map(fn).join('\n') + constante('CACHE_1H_');
const KB = [
  { tema: 'Check-in', contenido: 'GENERAL-CHECKIN desde las 15:00', aplica_a: '*' },
  { tema: 'Mascotas', contenido: 'GENERAL-MASCOTAS no se permiten', aplica_a: '' },
  { tema: 'Piscina Z10', contenido: 'PROPIO-Z10 abre a las 7', aplica_a: 'Z10' },
  { tema: 'Parqueo general', contenido: 'NO-DEBE-SALIR', aplica_a: '*' },
  { tema: 'Gimnasio Z14', contenido: 'PROPIO-Z14 en el piso 3', aplica_a: 'Z14' },
  { tema: 'Basura', contenido: 'GENERAL-BASURA en el sótano', aplica_a: '*' }];
let capt = null;
const ctx = { JSON, Math, String, Number, Object, Array, RegExp,
  s_: x => (x == null ? '' : String(x)),
  tokProp_: x => String(x || '').toLowerCase().split(/[^a-z0-9áéíóúñ]+/i).filter(Boolean),
  kbActivas_: () => KB, memoriaTexto_: p => 'MEMORIA ' + p, amenBloque_: () => '',
  weeboBloque_: () => '\n\nESTA CONVERSACIÓN: confianza · NIVEL 1',
  redactorSystem_: w => [{ type: 'text', text: 'REGLAS FIJAS', cache_control: { type: 'ephemeral', ttl: '1h' } }, { type: 'text', text: String(w) }],
  CFG: { MODELO_REDACTOR: 'm' }, claude_: (m, t, system, user) => { capt = { system, user }; return 'Hola'; },
  textoCodigos_: () => '', textoDisponibilidad_: () => '', fichaTrasRedactar_: (c, b) => b,
  extraerFactura_: t => ({ texto: t }), extraerSeguimiento_: t => ({ texto: t }), limpiarSalida_: t => ({ texto: t }),
  formatearMensaje_: t => t, fugaSinConfirmar_: () => false };
vm.createContext(ctx); vm.runInContext(codigo, ctx);
const A = 'Z10 · Ignacio · Apto 1004', B = 'Z14 · Otro · 301';
const pa = ctx.conocimientoPartes_(A), pb = ctx.conocimientoPartes_(B);
ok(pa.general && pa.general === pb.general && pa.texto !== pb.texto, '1 · mismo general en dos propiedades, distinto texto');
const secc = t => t.split('\n\n').filter(x => /^## /.test(x)).sort().join('|');
const kA = ctx.conocimiento_(A);
ok(secc(pa.texto) === secc(kA) && pa.texto.indexOf(pa.general) === 0 && !/NO-DEBE-SALIR/.test(pa.texto), '2 · mismas filas que conocimiento_, lo general primero, sin parqueo');
const antes = KB.filter(r => !/^parqueo/i.test(r.tema)).filter(r => ctx.aplicaA_(r.aplica_a, A)).map(r => '## ' + r.tema + '\n' + r.contenido).join('\n\n').slice(0, 8000) + '\n\nMEMORIA ' + A;
ok(kA === antes, '3 · conocimiento_ devuelve lo mismo que antes');
const base = { nivel: 1, hoy: '2026-12-14', estado: 'confirmed', propiedad: A, formStatus: 'completo', hiloTexto: '', texto: 'hola', ultimoGuestTexto: 'hola' };
ctx.redactar_(Object.assign({}, base, { conocimiento: pa.texto + '\n\nDISTANCIA', kbGeneral: pa.general }));
const s = capt.system, u = capt.user, todo = s.map(b => b.text).join('') + u;
ok(Array.isArray(s) && s.length === 3 && !s[0].cache_control && s[0].text.indexOf(pa.general) >= 0 && JSON.stringify(s[1].cache_control) === '{"type":"ephemeral","ttl":"1h"}' && !s[2].cache_control, '4 · system: base general sin marca, la marca 1h en el bloque fijo, lo de la conversación al final');
ok(/DE ESTA PROPIEDAD/.test(u) && !/GENERAL-CHECKIN|GENERAL-MASCOTAS|GENERAL-BASURA/.test(u) && /PROPIO-Z10/.test(u) && /DISTANCIA/.test(u), '4 · el mensaje trae solo lo de esta propiedad');
ok(['GENERAL-CHECKIN', 'GENERAL-MASCOTAS', 'GENERAL-BASURA', 'PROPIO-Z10', 'MEMORIA'].every(x => todo.indexOf(x) >= 0), '4 · entre system y mensaje están todas las filas');
ctx.redactar_(Object.assign({}, base, { conocimiento: kA }));
ok(capt.system.length === 2 && capt.system[0].text === 'REGLAS FIJAS' && capt.user.indexOf('BASE DE CONOCIMIENTO SPACIO AM (políticas y datos vigentes):\n' + kA) >= 0, '5 · sin kbGeneral, el system y el mensaje de siempre');
process.exit(fallo);
