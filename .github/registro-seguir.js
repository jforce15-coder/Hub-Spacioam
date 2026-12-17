/* Lo que Juan eligió no se queda quieto (Juan, 17-dic-2026: «eso ya lo habíamos escogido, no sé qué ha pasado»; Decisión 076).
   Que no vuelva:
   1. Lo que Juan contestó y espera a una sesión hace 12 h o más sale de UNA función pura, regSeguirElegir_
      (apps-script/registroseguir.js): solo filas de sesión, con la última palabra de Juan, sin lo pausado, bloqueado, externo,
      ya pasado a Claude («mp:»), lo reabierto ni un «Sí» suelto sin su pregunta; lo más viejo primero.
   2. La Rutina de cada hora la llama (regSeguirSolos_, paso 3c) y se lo pasa a Claude por el camino de siempre
      (paraClaudeCrear_), con tope por vuelta y por día; el robot proyectos_seguir hace el ensayo.
   3. El issue es público: lo que Juan dijo (el historial) va en «privado», nunca en que_quiere.
   4. Nadie le dice a Juan «la próxima sesión lo lee»: esa frase era la promesa que nadie cumplía.
   node .github/registro-seguir.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, 'apps-script', f), 'utf8');
const SEG = leer('registroseguir.js'), RUT = leer('rutinahora.js'), COD = leer('Código.js');
function fuente(T, nombre) {
  const i = T.indexOf('function ' + nombre + '(');
  if (i < 0 || T.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;
  let j = T.indexOf('{', i), n = 0, k = j;
  for (; k < T.length; k++) { if (T[k] === '{') n++; else if (T[k] === '}' && --n === 0) break; }
  return T.slice(i, k + 1);
}

/* 1 · la función pura */
const f = fuente(SEG, 'regSeguirElegir_'), elegir = f ? new Function(f + '; return regSeguirElegir_;')() : null;
ok(!!elegir, '1 · una sola regSeguirElegir_');
if (elegir) {
  const H = 3600000, ahora = 100 * H, fila = (id, o) => Object.assign({ id, origen: 'sesion_claude_code', estado: 'en trabajo', quien_espera: 'sesión', sesion: '', actualizado: 80 * H, ajustes: [{ de: 'juan', ts: 80 * H, texto: 'C · Carril' }] }, o);
  const L = elegir([
    fila('viejo', { ajustes: [{ de: 'juan', ts: 50 * H, texto: 'A' }], actualizado: 50 * H }),
    fila('nuevo'),
    fila('reciente', { ajustes: [{ de: 'juan', ts: 95 * H, texto: 'B' }], actualizado: 95 * H }),
    fila('tocado', { actualizado: 95 * H }),
    fila('sesion', { ajustes: [{ de: 'juan', ts: 50 * H, texto: 'A' }, { de: 'sesion', ts: 60 * H, texto: 'Empecé' }] }),
    fila('pausa', { estado: 'en pausa' }), fila('bloq', { estado: 'bloqueado' }), fila('ext', { estado: 'espera externa' }),
    fila('pasado', { sesion: 'mp:mp123' }), fila('claudio', { estado: 'espera a Claudio', quien_espera: 'Claudio' }),
    fila('juan', { quien_espera: 'Juan' }), fila('app', { origen: 'app_claudio' }), fila('unido', { estado: 'unido' }),
    fila('reabierto', { ajustes: [{ de: 'juan', ts: 50 * H, texto: 'Reabierto: no estaba terminado.' }] }),
    fila('sisuelto', { ajustes: [{ de: 'juan', ts: 50 * H, texto: 'Sí' }] }),
    fila('siconpregunta', { ajustes: [{ de: 'juan', ts: 60 * H, texto: 'A «¿Lo enciendo?»: Sí' }], actualizado: 60 * H }),
  ], ahora, 12).map((m) => m.id);
  ok(L.join() === 'viejo,siconpregunta,nuevo', '1 · solo lo que Juan contestó hace 12 h o más y nadie tocó, lo más viejo primero (salió: ' + L.join() + ')');
}

/* 2 · la rutina lo llama, por el camino de siempre y con tope */
ok(/regSeguirSolos_\(\{ ahora: ahora \}\)/.test(RUT), '2 · la Rutina de cada hora llama regSeguirSolos_ (paso 3c)');
ok(/paraClaudeCrear_\(adm, \{/.test(fuente(SEG, 'regSeguirSolos_') || ''), '2 · se lo pasa a Claude con paraClaudeCrear_ (issue + rutina), no con un camino nuevo');
ok(/RSEG_POR_VUELTA_ = \d+, RSEG_POR_DIA_ = \d+/.test(SEG) && /RSEG_POR_DIA_ - cuenta\.n/.test(SEG), '2 · con tope por vuelta y por día');
ok(/case 'proyectos_seguir': return json_\(regSeguirSolos_\(\{ ensayo: body\.ensayo !== false/.test(COD), '2 · robot proyectos_seguir con ensayo por defecto');
ok(/conCandado_\(/.test(fuente(SEG, 'regSeguirGuardar_') || ''), '2 · escribe con el candado único');

/* 3 · lo privado no va al issue */
const ped = fuente(SEG, 'regSeguirPedido_') || '', pub = (/var publico = ([\s\S]*?);\n/.exec(ped) || [])[1] || '';
ok(!!pub && !/microHistorialTexto_|pruebaAnotaciones_|eleccion/.test(pub) && /microHistorialTexto_/.test(ped), '3 · el historial y las elecciones van en privado, no en el texto público del issue');
ok(/que_quiere: t\.publico/.test(SEG) && /privado: t\.privado/.test(SEG), '3 · que_quiere lleva solo lo público');

/* 4 · nadie promete «la próxima sesión lo lee» */
const malos = fs.readdirSync(path.join(R, 'apps-script')).filter((x) => /\.js$/.test(x) && /pr[oó]xima sesi[oó]n de Claude Code lo lee/.test(leer(x)));
ok(!malos.length, '4 · nadie le dice a Juan «La próxima sesión de Claude Code lo lee»' + (malos.length ? ' (está en ' + malos.join(', ') + '): di que Alma se lo pasa a Claude sola a las 12 h' : ''));

process.exit(fallo);
