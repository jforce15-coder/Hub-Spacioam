/* NOTAS (Juan, 22-dic-2026). Decisión 148 (docs/decisiones/148-notas.md)
   apps-script/notasalma.js corrido con dobles y js/alma-notas.js:
   1. Repetir un envío no duplica; la nota queda en la hoja ANTES de llamar a la IA y, sin cerebro, se queda por ordenar.
   2. «métela en X» lo decide el código, sin IA; la instrucción sale del texto; «ponlo en marcha» no es un tema.
   3. Si la IA pierde ideas o un enlace, se guarda lo original entero en Ideas sueltas.
   4. Nadie toca notas de otra persona.
   5. Implementar pide una sola vez aunque el aparato repita; si no salió la nota vuelve a quedar lista y se dice; lo que se
      cortó a la mitad no se da por hecho; quitarla borra su texto; una nota nunca es una orden de enviar.
   6. Se tacha sola solo cuando su pedido se unió después de pedirlo.
   8. La cola del aparato (js/alma-notas.js corrido con un aparato lleno, sin sesión, con otra persona y con un Hub que falla).
   7. La pantalla: el aparato guarda antes de decir «Guardada»; nada entra como HTML; Notas arriba y Navegación solo abajo.
   Con navegador (node .github/notas-alma.js --navegador [carpeta de capturas]): sin internet guarda, al volver sale y se
   ordena; una nota de voz sin transcribir no se pierde; pestañas, índice, mover, copiar, implementar y tachar.
   node .github/notas-alma.js [--navegador] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..'), leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function servidor() {
  const filas = [['cab']], T = { ia: () => '', chat: [], micros: [], iaVeces: 0, chatDice: { ok: true, alma: { texto: 'Listo, quedó pedido.' }, claude: { ok: true, id: 'pc1', micro: 'pj1' } }, candado: true, voces: 0 };
  const sin = (v) => (typeof v === 'string' && v[0] === "'" ? v.slice(1) : v);
  const sh = { getLastRow: () => filas.length, getRange: (f, c, n, m) => ({ getValues: () => filas.slice(f - 1, f - 1 + n).map((r) => r.slice(c - 1, c - 1 + m)), setValues: (v) => v.forEach((r, i) => { filas[f - 1 + i] = r.map(sin); }) }) };
  const g = { console: { error() {}, log() {} }, CFG: { MODELO_CLASIFICADOR: 'x' }, MICRO_ESTADOS_: { unido: 'unido' }, celdaSegura_: x => x, hojaCrear_: () => sh, candadoTomar_: () => (T.candado ? () => {} : null), esAdminOp_: (a) => !/^externo/.test(a.email),
    chatSesAdm_: (s) => (s && s.email ? { email: s.email } : null), chatPrincipal_: () => ({ email: 'a@x' }), regLista_: () => [{ ruta: { proyecto: 'Alma App', subproyecto: 'Clubs' } }],
    claude_: (...a) => { T.iaVeces++; T.enHoja = filas.length; return T.ia(...a); }, chatEnviar_: (s, b) => { T.chat.push(b.texto); return T.chatDice; }, microFilasTodas_: () => T.micros,
    transcribirDiag_: (b, o) => { T.voces++; T.sinEleven = o.sinEleven; return { texto: T.voz || '', intentos: T.intentos || [] }; }, Utilities: { newBlob: () => ({}), base64Decode: () => [] } };
  vm.createContext(g); vm.runInContext(leer('apps-script/notasalma.js'), g);
  return { g, T, filas, api: (b, e) => g.notasApi_({ email: e || 'a@x' }, b), subir: (n, e) => g.notasApi_({ email: e || 'a@x' }, { op: 'sincronizar', subir: [].concat(n) }) };
}
const nota = (id, texto, x) => Object.assign({ id: 'n' + id + '000000', texto, creada: 1 }, x);

const vmNota = (t) => { const g = {}; vm.createContext(g); vm.runInContext(/var ENVIO_NOTA_RE_ = [^\n]*/.exec(leer('apps-script/envioconfirma.js'))[0], g); return g.ENVIO_NOTA_RE_.test(t); };
{ const s = servidor(); s.T.ia = () => { throw new Error('sin saldo'); };
  let r = s.subir(nota('a', 'Un reloj para la cocina')); ok(r.ok && r.notas.length === 1 && r.notas[0].estado === 'por_ordenar' && s.T.enHoja === 2, '1 · guardada antes de llamar a la IA; sin cerebro queda por ordenar');
  s.T.ia = () => '{"ideas":[{"tema":"Cocina","texto":"Un reloj para la cocina"}]}'; r = s.subir(nota('a', 'Un reloj para la cocina'));
  ok(r.notas.length === 1 && r.notas[0].estado === 'lista' && r.notas[0].tema === 'Cocina', '1 · repetir no duplica y, al volver el cerebro, se ordena');
  ok(!s.g.notasApi_(null, {}).ok, '1 · sin sesión, nada'); }
{ const s = servidor(), p = (t, l) => JSON.parse(JSON.stringify(s.g.notasPideTema_(t, l || ['Clubs', 'IA local'])));
  const casos = [['Probar el modelo nuevo, quiero que lo metas dentro de las notas de IA local', 'IA local', 'Probar el modelo nuevo'], ['Un saludo al entrar. Métela en clubs.', 'Clubs', 'Un saludo al entrar.'], ['En las notas de Clubs: un ranking', 'Clubs', 'un ranking'], ['Pintar la sala, por favor ponla en el tema Casa nueva', 'Casa nueva', 'Pintar la sala'], ['Otra idea, métela en Clubs por favor', 'Clubs', 'Otra idea']];
  casos.forEach(([t, tema, tx]) => { const r = p(t); ok(r && r.tema === tema && r.texto === tx, '2 · «' + t + '» → ' + JSON.stringify(r)); });
  ['Cuando esté listo, ponlo en marcha', 'La luz se mete en la sala', 'Un reloj para la cocina'].forEach((t) => ok(p(t) === null || p(t).duda, '2 · «' + t + '» no pide un tema'));
  ['Hacer copia de las fotos y guárdalas en Drive', 'Comprar leche y guárdala en la nevera', 'Terminar la pantalla y agrégala a la app del iPhone', 'Un botón rojo y guárdala en Diseño'].forEach((t) => { s.T.ia = () => JSON.stringify({ ideas: [{ tema: 'Otro', texto: t }] }); const n = s.subir(nota('q' + t.length, t)).notas.pop(); ok(n.texto === t && n.tema === 'Otro', '2 · con un nombre que no es un tema decide la IA y no se corta nada: «' + t + '»'); });
  s.T.iaVeces = 0; s.subir(nota('ya', 'Algo, métela en el tema Clubs'));
  const r = s.subir(nota('b', 'Un ranking, métela en Clubs')); ok(s.T.iaVeces === 0 && r.notas.find((x) => x.id === 'nb000000').tema === 'Clubs' && r.notas.find((x) => x.id === 'nb000000').texto === 'Un ranking', '2 · lo que pide la persona no pasa por la IA'); }
{ const s = servidor(), largo = 'Primero la cámara con fondo. Después el juego de cartas para niños. Y mirar esto https://x.co/abc';
  s.T.ia = () => '{"ideas":[{"tema":"Cámara","texto":"cámara"}]}'; let r = s.subir(nota('c', largo)); ok(r.notas.length === 1 && r.notas[0].texto === largo && r.notas[0].tema === 'Ideas sueltas', '3 · si la IA resume, queda lo original entero');
  s.T.ia = () => '{"ideas":[{"tema":"Cámara","texto":"Primero la cámara con fondo."},{"tema":"clubs","texto":"Después el juego de cartas para niños. Y mirar esto https://x.co/abc"}]}'; r = s.subir(nota('d', largo));
  ok(r.notas.length === 3 && r.temas.includes('Cámara'), '3 · varias ideas, cada una en su tema');
  s.T.ia = () => '{"ideas":[{"tema":"Cámara","texto":"Primero la cámara con fondo. Después el juego de cartas para niños. Y mirar esto"}]}'; r = s.subir(nota('e', largo)); ok(r.notas.find((x) => x.id.startsWith('ne')).texto === largo, '3 · un enlace perdido devuelve lo original');
  const t = 'Una frase corta. '.repeat(900), tr = s.g.notasTrozos_(t); ok(tr.length > 1 && tr.every((x) => x.length <= 7000) && tr.join(' ').replace(/\s+/g, ' ') === t.trim(), '3 · una nota muy larga se parte sin perder nada'); }
{ const s = servidor(); s.subir(nota('f', 'Mía, métela en el tema Casa'));
  s.g.notasApi_({ email: 'b@x' }, { op: 'sincronizar', cambios: [{ id: 'nf000000', estado: 'quitada' }] }); s.api({ op: 'implementar', cid: 'i1234567', ids: ['nf000000'] }, 'b@x');
  const b = s.api({ op: 'sincronizar' }, 'b@x'), a = s.api({ op: 'sincronizar' }); ok(b.notas.length === 0 && a.notas[0].estado === 'lista' && s.T.chat.length === 0, '4 · otra persona no la ve, no la quita y no la implementa');
  s.subir(nota('f', 'Con el mismo id, métela en el tema Casa'), 'b@x'); ok(s.api({ op: 'sincronizar' }, 'b@x').notas.length === 1, '4 · el mismo id en otra persona no se confunde'); }
{ /* La persona la tocó cuando era una sola y, mientras viajaba, la IA la separó en dos. */
  const dos = () => { const s = servidor(); s.T.ia = () => '{"ideas":[{"tema":"Casa","texto":"Una lámpara para la sala"},{"tema":"Clubs","texto":"Un secreto para el club"}]}'; const r = s.subir(nota('h', 'Una lámpara para la sala. Un secreto para el club')); ok(r.notas.length === 2, '4 · una nota con dos ideas queda en dos'); return s; };
  let s = dos(); s.api({ op: 'sincronizar', cambios: [{ id: 'nh000000', estado: 'quitada', entera: 1 }] }); ok(!s.api({ op: 'sincronizar' }).notas.length && !/secreto|lámpara/.test(JSON.stringify(s.filas)), '4 · quitarla entera borra todo lo que salió de ella');
  s = dos(); s.T.ia = () => '{"ideas":[{"tema":"Casa","texto":"Una lámpara para el patio"}]}'; let r = s.api({ op: 'sincronizar', cambios: [{ id: 'nh000000', texto: 'Una lámpara para el patio', entera: 1 }] }); r = s.api({ op: 'sincronizar' });
  ok(r.notas.length === 1 && r.notas[0].texto === 'Una lámpara para el patio' && !/secreto/.test(JSON.stringify(s.filas)), '4 · corregirla entera no deja la idea vieja aparte');
  s = dos(); r = s.api({ op: 'sincronizar', cambios: [{ id: 'nh000000', estado: 'quitada' }] }); ok(r.notas.length === 1, '4 · ya separada, quitar una deja la otra'); }
{ const s = servidor(); s.subir([nota('g', 'Uno, métela en el tema Casa'), nota('h', 'Dos, métela en el tema Casa')]);
  const b = { op: 'implementar', cid: 'i7654321', ids: ['ng000000', 'nh000000'], ajuste: 'solo en el iPad' }; let r = s.api(b); s.api(b);
  ok(s.T.chat.length === 1 && /• Uno\n\n• Dos/.test(s.T.chat[0]) && /Ajuste: solo en el iPad/.test(s.T.chat[0]) && r.notas.every((x) => x.estado === 'va'), '5 · implementar va una sola vez, con las notas y el ajuste');
  ok(s.g.notasPedido_([{ texto: 'x', tema: '' }], '').length && vmNota(s.T.chat[0]) && vmNota(s.g.notasPedido_([{ texto: 'x', tema: '' }], '')), '5 · el freno de envíos reconoce el pedido que arma Notas');
  s.T.micros = [{ id: 'pj1', estado: 'unido', unido: '2020-01-01T00:00:00Z', actualizado: Date.now() + 1e6 }]; ok(s.api({ op: 'sincronizar' }).notas.every((x) => x.estado === 'va'), '6 · un cambio unido de antes no la tacha');
  s.T.micros[0].unido = ''; s.T.micros[0].estado = 'en trabajo'; ok(s.api({ op: 'sincronizar' }).notas.every((x) => x.estado === 'va'), '6 · mientras se trabaja sigue abierta');
  s.T.micros[0].estado = 'unido'; s.T.micros[0].unido = new Date(Date.now() + 1000).toISOString(); ok(s.api({ op: 'sincronizar' }).notas.every((x) => x.estado === 'hecha'), '6 · unido el cambio, se tacha sola');
  const z = servidor(); z.T.chatDice = { ok: true, claude: { ok: false }, alma: { texto: 'No salió' } }; z.subir(nota('g', 'Uno, métela en el tema Casa')); r = z.api(b); ok(!r.ok && r.definitivo && r.notas[0].estado === 'lista', '5 · si no salió, la nota vuelve a quedar lista');
  z.T.chatDice = { ok: true, fallo: true, alma: { texto: 'Tuve un problema' } }; r = z.api(b); ok(!r.ok && r.definitivo && r.notas[0].estado === 'lista', '5 · sin cerebro no dice que salió');
  z.T.candado = false; r = z.api(b); ok(!r.ok && r.reintentar && !r.definitivo, '5 · con el candado ocupado se repite, no se pierde'); z.T.candado = true;
  z.T.chatDice = { ok: true, paraJuan: true, alma: { texto: 'Quedó con Juan' } }; r = z.api(b); ok(r.ok && r.notas[0].como === 'juan', '5 · dice la verdad: quedó con Juan');
  r = z.api({ op: 'implementar', cid: 'i9999999', ids: ['ng000000'] }); ok(!r.ok && r.definitivo && z.T.chat.length === 3, '5 · una nota que ya no está pendiente no dice que salió');
  /* Google cortó la ejecución entre marcarla y contestar */
  const f = z.filas[1]; f[8] = 'i1111111 ? ' + Date.now(); f[6] = 'va'; r = z.api({ op: 'implementar', cid: 'i1111111', ids: ['ng000000'] }); ok(!r.ok && r.reintentar, '5 · mientras Alma la lee, el aparato espera');
  f[8] = z.filas[1][8] = 'i1111111 ? ' + (Date.now() - 9e5); r = z.api({ op: 'sincronizar' }); ok(r.notas[0].estado === 'lista' && /no sé si salió/.test(r.notas[0].respuesta), '5 · cortada a la mitad, vuelve a lista y lo dice');
  r = z.api({ op: 'implementar', cid: 'i1111111', ids: ['ng000000'] }); ok(!r.ok && r.definitivo && z.T.chat.length === 3, '5 · y no se manda otra vez a ciegas');
  z.api({ op: 'sincronizar', cambios: [{ id: 'ng000000', texto: 'Uno corregido' }] }); ok(z.filas[1][3] === 'Uno corregido', '5 · se puede corregir');
  z.T.ia = () => '{"ideas":[{"tema":"Casa","texto":"Una lámpara para la sala"},{"tema":"Casa","texto":"Un código que no quiero aquí"}]}'; z.subir(nota('p', 'Una lámpara para la sala. Un código que no quiero aquí'));
  z.api({ op: 'sincronizar', cambios: [{ id: 'np000000-1', estado: 'quitada' }] }); ok(!JSON.stringify(z.filas).includes('no quiero aquí') && z.api({ op: 'sincronizar' }).notas.some((x) => x.texto === 'Una lámpara para la sala'), '5 · quitarla borra lo que decía, también de la nota de la que salió');
  ok(z.g.notasApi_({ email: 'externo@x' }, { op: 'sincronizar' }).error === 'Solo administradores.', '4 · solo administradores'); }
{ const s = servidor(), a = (id) => ({ id: 'n' + id + '000000', audio: 'AAAA', mime: 'audio/mp4', creada: 1 }); let r = s.subir(a('v')); ok(r.malas[0].por === 'sin_transcribir' && s.T.sinEleven === true, '1 · la voz nunca va a ElevenLabs; si nadie la oyó, se reintenta');
  s.T.intentos = [{ via: 'gemini', error: 'inaudible' }]; r = s.subir(a('v')); ok(r.malas[0].por === 'inaudible', '1 · si se oyó y no se entendió, no se paga otra vez');
  s.T.ia = (m, n, x, u) => (/mala/.test(u) ? '' : '{"ideas":[{"tema":"Casa","texto":"' + JSON.parse(u).nota + '"}]}'); s.subir([nota('x', 'Una mala nota'), nota('y', 'Una buena nota')]);
  ok(s.api({ op: 'sincronizar' }).notas.find((x) => x.id === 'ny000000').estado === 'lista', '1 · una nota que la IA no contesta no frena a las demás');
  s.subir(nota('y2', 'Otra buena')); r = s.subir(nota('y3', 'Una más')); ok(r.notas.find((x) => x.id === 'nx000000').tema === 'Ideas sueltas' && r.notas.find((x) => x.id === 'nx000000').texto === 'Una mala nota', '1 · tras tres intentos queda entera en Ideas sueltas'); }
{ const s = servidor(); ['=1+1', '12/3', "'hola", '2026', 'true'].forEach((t) => ok(s.g.notasCelda_(t)[0] === "'", '1 · «' + t + '» se guarda como texto')); ok(s.g.notasCelda_('hola') === 'hola', '1 · lo demás, igual'); }

const JS = leer('js/alma-notas.js'), INI = leer('alma/inicio.html'), TAB = leer('js/alma-tablero.js'), COD = leer('apps-script/Código.js');
ok(/if \(turno\.claude\) out\.claude = turno\.claude;/.test(COD) && /if \(r\.fallo\) out\.fallo = true;/.test(COD) && /Intenta de nuevo\.', fallo: true \}/.test(COD), '5 · el chat dice qué pasó con el pedido (opProcesar_)');
ok((JS.match(/innerHTML/g) || []).length === 1 && /s\.innerHTML = ICO\[k\]/.test(JS), '7 · solo los iconos propios usan innerHTML; las notas entran como texto');
ok(!/sa_foto:[^"]*"[^;]*COLA_K|COLA_K = "sa_foto/.test(JS), '7 · lo que no ha salido no se va al cerrar la sesión');
ok(/id="b-notas"/.test(INI) && !/id="b-nav"/.test(INI) && /AlmaTablero\.pantalla\("notas"\)/.test(INI) && /window\.AlmaNavegador = function/.test(INI), '7 · Notas arriba; el Navegador ya no tiene botón ahí');
ok(/calle: \["musica", "camara", "nav"/.test(TAB) && /casa: \["cocina", "musica", "camara", "lectura", "nav"/.test(TAB) && /data-p="notas"/.test(TAB), '7 · Navegación, fácil de encontrar en el menú de abajo de los dos aparatos');
ok(/case 'notas': return json_\(notasApi_\(ses, body\)\)/.test(COD), '7 · la acción «notas» pide sesión');

/* 8. La cola del aparato, corrida de verdad */
async function aparato() {
  const caja = (hub) => {
    const T = { ls: {}, lleno: false, yo: 'a@x', viajes: [], red: true, sinBase: false }, g = { console: { warn() {}, error() {} }, JSON, Date, Math, Promise, Object, Array, String, Number, Error, Uint8Array, clearTimeout() {}, setTimeout: () => 0 };
    g.window = g; g.addEventListener = () => {}; g.btoa = (x) => Buffer.from(x, 'binary').toString('base64'); g.navigator = { get onLine() { return T.red; } }; g.document = { hidden: false, addEventListener() {} };
    g.localStorage = { getItem: (k) => (k in T.ls ? T.ls[k] : null), setItem: (k, v) => { if (T.lleno) throw new Error('quota'); T.ls[k] = v; } };
    g.indexedDB = { open: () => { const r = {}; setImmediate(() => r.onerror()); return r; } };
    g.SAAuth = { session: () => (T.yo ? { e: T.yo } : null) }; g.ALMA = { notas: (b) => { T.viajes.push(JSON.parse(JSON.stringify(b))); return Promise.resolve(hub(b, T)); } };
    vm.createContext(g); vm.runInContext(JS, g); return { T, N: g.AlmaNotas, cola: () => g.AlmaNotas._.cola(), g };
  };
  const bien = (b) => ({ ok: true, malas: [], notas: [] }), textos = (T) => T.viajes.flatMap((v) => (v.subir || []).map((x) => x.texto));
  { const c = caja(bien); ok(c.N.recibir('Una') === true && c.T.ls['alma-notas:cola'].includes('Una'), '8 · dice que guardó cuando ya está en el aparato'); await c.N.sincronizar(); ok(textos(c.T).join() === 'Una' && !c.cola().notas.length, '8 · sale y se vacía');
    ok(c.N.recibir('De otra app', 'nabc1234') && c.N.recibir('De otra app', 'nabc1234') && c.cola().notas.length === 1, '8 · lo compartido dos veces es una sola nota'); }
  { const c = caja(bien); c.N.recibir('Vieja'); c.T.lleno = true; ok(c.N.recibir('Con el aparato lleno') === false, '8 · con el aparato lleno no dice que guardó'); await c.N.sincronizar(); ok(textos(c.T).includes('Con el aparato lleno') && !c.cola().notas.length, '8 · y aun así sale al Hub'); }
  { const c = caja(() => ({ ok: false, error: 'session' })); c.N.recibir('Terca'); await c.N.sincronizar(); await c.N.sincronizar(); ok(c.cola().notas.length === 1 && c.N._.N.falla === 'session', '8 · si el Hub no la recibe, se queda y se sabe por qué'); }
  { const c = caja(bien); c.N.recibir('De A'); c.T.yo = 'b@x'; await c.N.sincronizar(); ok(!textos(c.T).length && !c.N._.vista().temas.length, '8 · otra persona en el mismo aparato no la ve ni la sube');
    const z = caja(bien); z.T.yo = ''; ok(z.N.recibir('Sin nadie') === false && !z.cola().notas.length, '8 · sin saber de quién es, no se guarda a nombre de nadie'); z.T.yo = 'a@x'; z.N.recibir('x'); z.T.yo = ''; ok(z.N.recibir('Con la sesión vencida') === true && z.cola().notas[1].de === 'a@x', '8 · con la sesión vencida queda a su nombre'); }
  { let dice = { ok: false, reintentar: true, error: 'ocupado', notas: [] }; const c = caja((b) => (b.op === 'implementar' ? dice : bien())); c.N._.pedir(['n1'], 'ya'); await c.N.sincronizar(); ok(c.cola().pedidos.length === 1, '8 · un pedido que no salió no se borra'); const cid = c.cola().pedidos[0].cid;
    dice = { ok: true, notas: [] }; await c.N.sincronizar(); ok(!c.cola().pedidos.length && c.T.viajes.filter((v) => v.op === 'implementar').every((v) => v.cid === cid), '8 · se repite con el mismo cid y al salir se borra');
    c.T.viajes.length = 0; c.N._.cambiar(['n2'], { estado: 'lista' }); c.N._.pedir(['n2'], ''); await c.N.sincronizar(); ok(c.T.viajes.map((v) => v.op).join() === 'sincronizar,implementar', '8 · primero el cambio de la nota y después su pedido');
    c.N._.pedir(Array.from({ length: 90 }, (_, i) => 'm' + i), ''); ok(c.cola().pedidos.map((p) => p.ids.length).join() === '40,40,10', '8 · un tema de 90 notas va completo'); }
  { const c = caja(bien); c.N._.pedir(['n1', 'n2'], ''); c.N._.cambiar(['n1'], { estado: 'lista' }); ok(c.cola().pedidos[0].ids.join() === 'n2', '8 · lo que se vuelve a dejar pendiente ya no sale a implementar'); c.N._.cambiar(['n2'], { estado: 'quitada' }); await c.N.sincronizar(); ok(!c.cola().pedidos.length && !c.T.viajes.some((v) => v.op === 'implementar'), '8 · cancelado del todo, no se pide nada');
    c.T.viajes.length = 0; c.N.recibir('Una sola', 'nabc1234'); c.N._.cambiar(['nabc1234'], { texto: 'Corregida' }); await c.N.sincronizar(); await c.N.sincronizar(); ok(c.T.viajes.some((v) => (v.cambios || []).some((k) => k.id === 'nabc1234' && k.entera)), '8 · lo que se toca «Por ordenar» vale para toda la nota'); }
  { const c = caja((b) => ({ ok: true, notas: [], malas: (b.subir || []).filter((x) => x.audio).map((x) => ({ id: x.id, por: 'sin_transcribir' })) }));
    await c.N._.guardarVoz({ type: 'audio/mp4', arrayBuffer: () => Promise.resolve(new Uint8Array([1, 2]).buffer) }, 3); ok(c.cola().notas.length === 1, '8 · si la base del aparato falla, la voz sigue en memoria'); for (let i = 0; i < 9; i++) await c.N.sincronizar();
    ok(c.T.viajes.filter((v) => (v.subir || []).some((x) => x.audio)).length === 5 && c.cola().notas[0].agotada, '8 · la voz se intenta cinco veces y después espera un toque'); }
}

async function navegador(salida) {
  const { chromium } = require('playwright'), http = require('http'), s = servidor(); let caida = true;
  s.T.ia = (m, n, sis, u) => { const t = JSON.parse(u).nota; return JSON.stringify({ ideas: t.split('\n').map((x) => ({ tema: /jard/i.test(x) ? 'Jardín' : 'Cocina', texto: x })) }); };
  const pag = '<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;background:#ddd6cf}.tbo-pantallas{position:fixed;inset:12px 8px 80px}.tbo-pantalla{position:absolute;inset:0}</style><div class="tbo" data-pantalla="notas"><div class="tbo-pantallas"><section class="tbo-pantalla tbo-on"></section></div></div><script>window.SAAuth={session:function(){return{e:"a@x"}}};window.ALMA={notas:function(b){return fetch("/hub",{method:"POST",body:JSON.stringify(b)}).then(function(r){return r.json()})}}</script><script src="/n.js"></script><script>AlmaNotas.montar(document.querySelector("section"))</script>';
  const srv = http.createServer((q, r) => { if (q.url === '/n.js') { r.end(JS); return; } if (q.url !== '/hub') { r.setHeader('content-type', 'text/html;charset=utf-8'); r.end(pag); return; }
    let b = ''; q.on('data', (d) => b += d).on('end', () => { if (caida) { r.statusCode = 500; r.end('x'); return; } r.end(JSON.stringify(s.api(JSON.parse(b)))); }); }).listen(0);
  const u = 'http://localhost:' + srv.address().port + '/', nav = await chromium.launch(), errs = [];
  for (const [w, h] of [[390, 844], [1180, 820], [820, 1180], [844, 390]]) {
    s.filas.length = 1; caida = false; s.T.voz = ''; const cx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }), p = await cx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); const N = w + '×' + h + ' · ';
    const foto = (n) => salida ? p.screenshot({ path: path.join(salida, w + '-' + n + '.png') }) : null, txt = (q) => p.locator(q).allInnerTexts();
    const escribe = async (t) => { await p.fill('.anx-escribe textarea', t); await p.click('.anx-mic'); };
    await p.goto(u); await foto('vacia'); await cx.setOffline(true); await escribe('Un reloj para la cocina'); await escribe('Regar solo el jardín'); 
    ok((await txt('.anx-c')).length === 2 && /Sin internet/.test((await txt('.anx-estado')).join()), N + 'sin internet, guardadas y a la vista'); await foto('sin-internet');
    await cx.setOffline(false); await p.waitForFunction(() => document.querySelectorAll('.anx-tab').length === 2 && !AlmaNotas._.cola().notas.length, null, { timeout: 9000 }).catch(() => {});
    ok((await txt('.anx-tab')).sort().join() === 'Cocina,Jardín', N + 'al volver internet se ordenan solas: ' + (await txt('.anx-tab')));
    /* de voz: primero sin transcribir, después sí */
    await p.evaluate(() => new Promise((ok) => { const q = indexedDB.open('alma-notas', 1); q.onupgradeneeded = () => q.result.createObjectStore('voz'); q.onsuccess = () => { const t = q.result.transaction('voz', 'readwrite'); t.objectStore('voz').put(new Uint8Array([1, 2, 3]).buffer, 'nvoz000001'); t.oncomplete = () => { q.result.close(); const k = 'alma-notas:cola', c = AlmaNotas._.cola(); c.notas.push({ id: 'nvoz000001', texto: '', voz: 1, mime: 'audio/mp4', dur: 4, origen: 'voz', creada: Date.now(), de: 'a@x' }); localStorage.setItem(k, JSON.stringify(c)); ok(); }; }; }));
    await p.evaluate(() => AlmaNotas.sincronizar()); ok(await p.evaluate(() => AlmaNotas._.cola().notas.length === 1), N + 'una nota de voz sin transcribir se queda en el aparato');
    s.T.voz = 'Cambiar el horno'; await p.evaluate(() => AlmaNotas.sincronizar()); await p.waitForTimeout(150); ok(await p.evaluate(() => !AlmaNotas._.cola().notas.length) && s.filas.some((f) => f[3] === 'Cambiar el horno'), N + 'transcrita, sale');
    await escribe('<img src=x onerror=window.mal=1> una lámpara, métela en el tema Iluminación de la terraza'); await p.waitForFunction(() => /Iluminación/.test(document.querySelector('.anx-tabs').innerText), null, { timeout: 5000 }).catch(() => {});
    ok(await p.evaluate(() => !window.mal && !document.querySelector('.anx img')) && (await txt('.anx-tab')).includes('Iluminación de la terraza'), N + 'va al tema que pides y el HTML es texto');
    await p.evaluate(() => AlmaNotas.recibir(['Aceite', 'Pan', 'Sal gruesa', 'Cuchillos nuevos', 'Una tabla de madera'].join('\n') + '\nPodar el jardín')); await p.waitForTimeout(500);
    await p.click('.anx-idx'); await foto('indice'); await p.fill('.anx-busca', 'cuchillos'); ok((await txt('.anx-fila')).join().includes('Cocina') && (await txt('.anx-fila')).length === 1, N + 'el índice encuentra un tema por lo que dice una nota'); await p.click('.anx-fila');
    ok(await p.evaluate(() => AlmaNotas._.N.tema === 'Cocina'), N + 'y salta a él'); await foto('tema');
    const antes = s.T.chat.length; await p.click('.anx-c .anx-b.si >> nth=0'); await p.fill('.anx-hoja textarea', 'en negro'); await foto('implementar'); await p.click('.anx-hoja .anx-b.si'); await p.waitForTimeout(500);
    ok(s.T.chat.length === antes + 1 && /Ajuste: en negro/.test(s.T.chat[antes]) && (await txt('.anx-c.va')).length === 1, N + 'implementar la manda a Alma con su ajuste'); await p.click('.anx-c.va .anx-b'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.anx-c.hecha > p')).textDecorationLine === 'line-through'), N + 'implementada: tachada y a la vista');
    await p.click('.anx-c.lista .anx-r[aria-label="Más opciones"] >> nth=0'); await p.click('.anx-fila >> nth=0'); await p.fill('.anx-busca', 'Regalos'); await p.click('.anx-fila'); await p.waitForTimeout(400); ok((await txt('.anx-tab')).includes('Regalos'), N + 'mover a un tema nuevo'); await foto('final');
    { await p.evaluate(() => { const t = document.querySelector('.anx-tabs'); t.scrollLeft = 60; window.tx = t.scrollLeft; }); await escribe('Una olla nueva'); await p.waitForTimeout(500); ok(await p.evaluate(() => document.querySelector('.anx-tabs').scrollLeft === window.tx), N + 'las pestañas se quedan donde las dejaste'); }
    { await escribe('Una red de aparatos.\n\nLímites\n\n' + 'Cada equipo se puede apagar y hay que repetir el trabajo en otro. '.repeat(30) + 'FINAL'); await p.waitForTimeout(500); const c = p.locator('.anx-c', { has: p.locator('.anx-ver') }).first(), alto = async () => (await c.boundingBox()).height, a0 = await alto(); await foto('larga');
      await c.locator('.anx-ver').click(); ok(a0 < 360 && await alto() > a0 + 100 && await c.locator('.anx-ver').innerText() === 'Ver menos', N + 'una nota larga se ve recortada y «Ver todo» la abre'); await c.locator('.anx-ver').click(); }
    await p.setViewportSize({ width: w, height: 260 }); await p.focus('.anx-escribe textarea'); await p.waitForTimeout(150); ok(await p.evaluate(() => { const s = document.querySelector('section').getBoundingClientRect(), t = document.querySelector('.anx-escribe').getBoundingClientRect(); return t.top >= s.top && t.bottom <= s.bottom; }), N + 'con el teclado y poco alto, lo que escribes se ve entero'); await foto('bajo'); await p.setViewportSize({ width: w, height: h });
    await p.evaluate(() => { document.activeElement.blur(); document.documentElement.setAttribute('data-tbo-estilo', 'a'); }); await p.waitForTimeout(100); await foto('noche'); await p.evaluate(() => document.documentElement.removeAttribute('data-tbo-estilo'));
    ok(await p.evaluate(() => { const s = document.querySelector('section').getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.anx button')].every((b) => { const r = b.getBoundingClientRect(); return !r.width || (r.height >= 43.5 && (b.closest('.anx-tabs') || (r.left >= s.left - 1 && r.right <= s.right + 1))); }); }), N + 'nada se sale y todo botón mide 44 o más');
    await cx.close();
  }
  ok(!errs.length, 'sin errores en la página ' + errs.join(' | ')); await nav.close(); srv.close();
}
/* Traer las notas que ya existían (robot «notas_importar»): sin IA, sin duplicar, y la respuesta sin el texto. */
{ const s = servidor(), l = [{ id: 'nimp000001', tema: 'Clubs', texto: 'Un ranking', creada: 1 }, { id: 'nimp000002', tema: 'clubs', texto: '12/3', estado: 'hecha' }, { id: 'mal', texto: 'x' }];
  let r = s.g.notasImportarRobot_({ notas: l }); ok(r.ok && r.agregadas === 2 && r.total === 2 && r.temas.join() === 'Clubs' && s.T.iaVeces === 0 && !/ranking/.test(JSON.stringify(r)), '10 · importar: entran sin IA, un tema no se repite y la respuesta no trae el texto');
  r = s.g.notasImportarRobot_({ notas: l }); const v = s.api({ op: 'sincronizar' }).notas; ok(r.agregadas === 0 && v.length === 2 && v.find((x) => x.id === 'nimp000002').estado === 'hecha' && v.find((x) => x.id === 'nimp000002').texto === '12/3', '10 · repetir no duplica; la implementada llega tachada y «12/3» sigue siendo texto'); }
/* Una nota es una idea completa: el análisis no se separa de ella (Juan, 22-dic-2026). */
{ const s = servidor(), t = 'Una red de aparatos. Veredicto: empezar con los nuestros. Un reloj para la cocina, aparte.';
  s.T.ia = () => JSON.stringify({ ideas: [{ tema: 'Red', texto: 'Una red de aparatos.' }, { tema: 'Red', texto: 'Veredicto: empezar con los nuestros.' }, { tema: 'Cocina', texto: 'Un reloj para la cocina, aparte.' }] });
  let r = s.subir(nota('u', t)); ok(r.notas.length === 2 && r.notas.some((x) => /red de aparatos[^]*Veredicto/.test(x.texto)), '11 · si la IA separa el veredicto, vuelve a su idea; la idea distinta sí va aparte');
  ok(['Los tres límites\n\n1. Uno', 'Veredicto (22 de diciembre)\n\nVa', 'Recomendación: probar', 'Por decidir\n¿Cuál?', '**Veredicto**: sí', '1. Riesgos: x', 'Veredicto final: sí'].every((x) => s.g.notasEsParte_(x)) && !['Ajustes de la cámara: subir la luz', 'Análisis semanal de ventas', 'Propuesta de matrimonio en el jardín', 'Un reloj', 'Ajustes: modo oscuro en la app'].some((x) => s.g.notasEsParte_(x)), '11 · sabe qué es un pedazo y qué es una idea'); }
{ const s = servidor(), n = (i, x) => ({ id: 'njun00000' + i, tema: 'Red', texto: x, creada: i });
  s.g.notasImportarRobot_({ notas: [n(1, 'La idea'), n(2, 'Para qué'), n(3, 'Otra cosa'), n(4, 'Más'), n(5, 'Y más')] });
  ok(s.g.notasImportarRobot_({ notas: [n(6, 'Veredicto: sí')] }).sueltas.length === 1, '11 · un pedazo sin su idea no entra');
  s.api({ op: 'implementar', cid: 'iaaaaaa1', ids: ['njun000002'], ajuste: 'con cifrado' }); const g = [['njun000001', 'njun000002'], ['njun000003', 'noexiste1']];
  ok(!s.g.notasJuntarRobot_({ grupos: g }).juntas.length, '11 · con una ya pedida no se junta sola'); g.forEach(() => 0);
  let r = s.g.notasJuntarRobot_({ grupos: g, ver: true, con_pedida: true }); ok(r.juntas.length === 1 && r.total === 5, '11 · ver no cambia nada');
  r = s.g.notasJuntarRobot_({ grupos: g, con_pedida: true }); let v = s.api({ op: 'sincronizar' }).notas, a = v.find((x) => x.id === 'njun000001');
  ok(r.juntas.length === 1 && r.saltadas.length === 1 && v.length === 4 && a.texto === 'La idea\n\nPara qué' && a.estado === 'va' && !/idea/.test(JSON.stringify(r)), '11 · juntar: todo en la primera, con lo que ya se pidió; al grupo incompleto no se le toca nada');
  v = s.api({ op: 'sincronizar', cambios: [{ id: 'njun000002', texto: 'Una corrección tardía', estado: 'lista' }] }).notas; ok(v.length === 4 && /La idea[^]*Una corrección tardía/.test(v.find((x) => x.id === 'njun000001').texto), '11 · lo corregido en un aparato que no sabía de la junta llega a la idea, y el pedazo no revive');
  s.api({ op: 'implementar', cid: 'iaaaaaa2', ids: ['njun000003'] }); s.api({ op: 'implementar', cid: 'iaaaaaa3', ids: ['njun000004'] });
  ok(s.g.notasJuntarRobot_({ grupos: [['njun000003', 'njun000004']] }).saltadas.length === 1, '11 · dos que ya se pidieron por separado no se juntan solas');
  /* Juan tocó Implementar en cinco pedazos de una idea y los cinco cayeron en el mismo trabajo: sí se juntan (22-dic-2026). */
  const w = (x) => s.g.notasTrabajos_(x.map((pedido, i) => ({ id: 'n' + i, pedido })));
  ok(w(['i1 pc1 mpmabc1 9 sigue', 'i2 pc2 mpmabc1 9 sigue']) === 1 && w(['i1 pc1 mpmabc1 9', 'i2 pc2 mpmabc2 9']) === 2 && w(['i1', 'i2']) === 2, '11 · pedazos pedidos en el mismo trabajo cuentan como uno; sin trabajo conocido, cada uno es aparte'); }
{ const s = servidor(), u = (l) => JSON.stringify(s.g.notasUnirPartes_(l.map(([tema, texto]) => ({ tema, texto }))).map((x) => x.texto));
  ok(u([['Red', 'Red'], ['Cocina', 'Reloj'], ['Red', 'Veredicto: sí']]) === JSON.stringify(['Red\n\nVeredicto: sí', 'Reloj']) && u([['Red', 'Red'], ['App', 'Ajustes: modo oscuro']]) === JSON.stringify(['Red', 'Ajustes: modo oscuro']), '11 · cada pedazo vuelve a la idea de su tema');
  s.T.ia = () => JSON.stringify({ ideas: [{ tema: 'A', texto: 'Una cosa.' }, { tema: 'B', texto: 'Otra cosa.' }] }); s.subir(nota('r', 'Una cosa. Otra cosa.'));
  const r = s.api({ op: 'sincronizar', cambios: [{ id: 'nr000000', texto: 'Una cosa. Otra cosa.', entera: 1 }] }); ok(r.notas.length === 2, '11 · corregir entera una nota separada no pierde la segunda idea'); }
/* La nota larga le llega entera a quien la implementa: la idea del principio y el ajuste. */
{ const s = servidor(), g = {}; vm.createContext(g); vm.runInContext(/var ENVIO_NOTA_RE_ = [^\n]*/.exec(leer('apps-script/envioconfirma.js'))[0] + '\n' + leer('apps-script/literal.js'), g);
  const t = s.g.notasPedido_([{ tema: 'Red', texto: 'EMPIEZA ' + 'x '.repeat(4000) + 'TERMINA' }], 'con cifrado'), l = g.literalCortar_(t);
  ok(/EMPIEZA/.test(l) && /TERMINA/.test(l) && l.indexOf('con cifrado') < 200 && g.literalCortar_('y '.repeat(4000)).length <= 3000, '12 · una nota larga se pide entera, con el ajuste arriba; lo demás sigue con su tope'); }
(async () => { await aparato(); if (process.argv.includes('--navegador')) await navegador(process.argv[process.argv.indexOf('--navegador') + 1]); process.exit(fallo); })();
