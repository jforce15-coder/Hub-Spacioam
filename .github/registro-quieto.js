/* La forma de responder a Juan y «nada se queda callado 24 h» (Juan, 18-dic-2026: «me estás repitiendo y repitiendo el
   mismo texto… algunos se van quedando como en ejecución y nunca tenemos un update»; Decisión 128). Que no vuelva:
   1. Lo quieto sale de UNA función pura, regQuietoElegir_ (apps-script/registroquieto.js): lo que alguien está haciendo
      (en trabajo, espera a Claudio, o de Claudio de la app en trabajo o listo para unir) y lleva 24 h sin avance; nunca
      lo que espera a Juan, por probar, en pausa, bloqueado, externo ni lo terminado; lo ya avisado no se repite.
   2. La vuelta deja UN aviso al día (proyecto_quieto) que pide algo (Decisión 117): Ver · Reintentar · Cerrar; un segundo
      toque no reintenta ni cierra dos veces; Cerrar deja su tanda para Reabrir.
   3. La Rutina de cada hora la llama (paso 3d) y el robot proyectos_quietos hace el ensayo.
   4. La forma de responder: una sola copia en el código (CLAUDIO_FORMA_JUAN_), la misma en .github/claudio/instrucciones.md,
      en el chat de Claudio por texto y en lo que reciben las sesiones (MICRO_RESPONDER_); nadie vuelve a pedir «En cola».
   node .github/registro-quieto.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, 'apps-script', f), 'utf8');
const RQ = leer('registroquieto.js');
function fuente(T, nombre) {
  const i = T.indexOf('function ' + nombre + '(');
  if (i < 0 || T.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;
  let j = T.indexOf('{', i), n = 0, k = j;
  for (; k < T.length; k++) { if (T[k] === '{') n++; else if (T[k] === '}' && --n === 0) break; }
  return T.slice(i, k + 1);
}

/* 1 · la función pura */
const f = fuente(RQ, 'regQuietoElegir_'), elegir = f ? new Function(f + '; return regQuietoElegir_;')() : null;
ok(!!elegir, '1 · una sola regQuietoElegir_');
if (elegir) {
  const H = 3600000, ahora = 100 * H;
  const ses = (id, o) => Object.assign({ id, nombre: id, origen: 'sesion_claude_code', estado: 'en trabajo', quien_espera: 'sesión', actualizado: 50 * H, ajustes: [{ de: 'sesion', ts: 50 * H, texto: 'Empecé' }] }, o);
  const app = (id, o) => Object.assign({ id, nombre: id, origen: 'app_claudio', estado: 'en trabajo', actualizado: 60 * H, ajustes: [{ de: 'juan', ts: 60 * H, texto: 'Hazlo' }] }, o);
  const L = elegir([
    ses('viejo', { actualizado: 30 * H, ajustes: [{ de: 'sesion', ts: 30 * H, texto: 'x' }] }),
    ses('claudio', { estado: 'espera a Claudio', quien_espera: 'Claudio' }),
    app('app'), app('porunir', { estado: 'listo para unir' }),
    ses('reciente', { ajustes: [{ de: 'sesion', ts: 90 * H, texto: 'Avancé' }] }),
    ses('tocado', { actualizado: 95 * H }),
    ses('juan', { quien_espera: 'Juan' }), ses('esperajuan', { estado: 'espera a Juan', quien_espera: 'Juan' }), ses('probar', { estado: 'por probar' }),
    ses('pausa', { estado: 'en pausa' }), ses('bloq', { estado: 'bloqueado' }), ses('ext', { estado: 'espera externa' }),
    ses('listo', { estado: 'listo' }), ses('unido', { estado: 'unido' }), ses('cerrado', { estado: 'cerrado' }), ses('arch', { estado: 'archivado' }),
    app('pregunta', { estado: 'Claude pregunta' }), app('appunido', { estado: 'unido' }),
    ses('avisado'), null, {}
  ], ahora, { avisado: 50 * H }, 24);
  const ids = L.map(x => x.id);
  ok(ids.join() === 'viejo,claudio,app,porunir', '1 · fuera lo reciente, lo que espera a Juan, por probar, pausa, bloqueado, externo, lo terminado y lo ya avisado');
  ok(L[0].horas === 70 && L[0].app === false && L[2].app === true, '1 · cuenta las horas quieto y dice si es de Claudio de la app');
  const L2 = elegir([ses('avisado', { ajustes: [{ de: 'sesion', ts: 60 * H, texto: 'Se movió' }], actualizado: 60 * H })], ahora, { avisado: 50 * H }, 24);
  ok(L2.length === 1, '1 · lo ya avisado vuelve a salir solo si se movió y se volvió a quedar quieto');
}

/* 2 · la vuelta y la respuesta, con el Hub cargado y dobles */
{
  const { armar } = require('./prompts-armados.js');
  const a = armar(path.join(R, 'apps-script')), ctx = a._ctx, X = c => vm.runInContext(c, ctx);
  const H = 3600000, ahora = Date.UTC(2026, 11, 18, 16);   // 10:00 en Guatemala
  const mem = {}; ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; } }) };
  ctx.Utilities = Object.assign({}, ctx.Utilities, { formatDate: (d, tz, f) => f === 'H' ? '10' : '2026-12-18' });
  let filas = [
    { id: 'p1', nombre: 'Carril de Los 4', origen: 'sesion_claude_code', estado: 'en trabajo', quien_espera: 'sesión', sesion: '', actualizado: ahora - 40 * H, ajustes: [] },
    { id: 'p2', nombre: 'Botón de facturas', origen: 'sesion_claude_code', estado: 'espera a Claudio', quien_espera: 'Claudio', sesion: 'mp:mp9', actualizado: ahora - 30 * H, ajustes: [] },
    { id: 'mp3', nombre: 'Voz más grave', origen: 'app_claudio', estado: 'en trabajo', actualizado: ahora - 26 * H, ajustes: [] },
    { id: 'p4', nombre: 'Algo reciente', origen: 'sesion_claude_code', estado: 'en trabajo', quien_espera: 'sesión', actualizado: ahora - 2 * H, ajustes: [] }
  ];
  const avisos = [], claude = [], cierre = [];
  Object.assign(ctx, {
    microFilasTodas_: () => filas.map(f => JSON.parse(JSON.stringify(f))), chatPrincipal_: () => ({ email: 'juan@x', nombre: 'Juan' }),
    vozAvisoPoner_: (adm, texto, id, o) => avisos.push({ texto, id, o }),
    paraClaudeCrear_: (adm, inp) => { claude.push(inp); return { ok: true }; },
    colaSesionGuardar_: (id, cambiar) => { const f = filas.find(x => x.id === id); if (f && cambiar(f)) f.guardado = true; },
    regCierreAplicar_: (l, tanda, P, o) => { cierre.push({ l, tanda, o }); return l.length; }
  });
  const r0 = X('regQuietoRevisar_({ ensayo: true, ahora: ' + ahora + ' })');
  ok(r0.quietos === 3 && !avisos.length && !mem.RQZ_DIA, '2 · el ensayo cuenta 3 y no avisa ni marca el día');
  const r1 = X('regQuietoRevisar_({ ahora: ' + ahora + ' })');
  ok(r1.quietos === 3 && avisos.length === 1 && /^rq:q/.test(avisos[0].id) && avisos[0].o.tipo === 'proyecto_quieto', '2 · UN aviso proyecto_quieto con los 3');
  ok(/^Sin avance en 24 h: «Carril de Los 4» y 2 más\./.test(avisos[0].texto) && avisos[0].o.titulo === 'Sin avance en 24 h' && avisos[0].o.contexto && avisos[0].o.contexto.pasaba, '2 · dice «Sin avance en 24 h: X y N más», con su contexto (' + avisos[0].texto + ')');
  X('regQuietoRevisar_({ ahora: ' + (ahora + H) + ' })');
  ok(avisos.length === 1, '2 · una vez al día');
  filas[3].actualizado = ahora + 20 * H;   // el reciente se movió: queda fuera
  X('regQuietoRevisar_({ ahora: ' + (ahora + 25 * H) + ', forzar: true })');
  ok(avisos.length === 1, '2 · lo ya avisado no se repite al día siguiente si no se movió');
  /* Decisión 117: pide algo, con Ver · Reintentar · Cerrar */
  ok(X("mensajeIsla_({ tipo: 'proyecto_quieto' }, null)") === 'accion', '2 · es de los que piden algo (la isla lo lleva)');
  const rap = X("mensajeRapidas_({ tipo: 'proyecto_quieto' })");
  ok(rap.map(o => o.texto).join(' · ') === 'Ver · Reintentar · Cerrar' && rap[0].ir && rap[0].recomendada, '2 · sus respuestas rápidas: Ver (abre, la recomendada) · Reintentar · Cerrar');
  const id = avisos[0].id;
  ok(X("regQuietoResponder_({}, '" + id + "', 'Ver')") === null, '2 · Ver no es una respuesta: lo hace la página');
  const re = X("regQuietoResponder_({ email: 'juan@x' }, '" + id + "', 'Reintentar')");
  ok(re.ok && claude.length === 2 && claude.some(c => c.micro === 'mp9') && claude.some(c => c.micro === 'mp3') && filas[0].guardado && filas[0].quien_espera === 'sesión' && filas[0].sesion === '', '2 · Reintentar: lo de Claude vuelve como ajuste del mismo trabajo; lo de una sesión, a la fila de la sesión automática');
  const re2 = X("regQuietoResponder_({ email: 'juan@x' }, '" + id + "', 'Cerrar')");
  ok(!re2.ok && !cierre.length, '2 · un segundo toque no cierra ni reintenta otra vez');
  /* Cerrar en otra tanda */
  filas.forEach(f => { f.actualizado = ahora; });
  X('regQuietoRevisar_({ ahora: ' + (ahora + 50 * H) + ', forzar: true })');
  const id2 = avisos[avisos.length - 1].id, ce = X("regQuietoResponder_({ email: 'juan@x' }, '" + id2 + "', 'Cerrar')");
  ok(avisos.length === 2 && ce.ok && cierre.length === 1 && cierre[0].o.sinAviso && /Juan/.test(cierre[0].o.texto) && cierre[0].tanda === id2.slice(3), '2 · Cerrar: con la tanda del cierre (Reabrir la deja como estaba), sin otro aviso');
}

/* 3 · dónde se llama */
const RUT = leer('rutinahora.js'), COD = leer('Código.js'), MJ = leer('mensajes.js'), RC = leer('registrocierre.js');
ok(/regQuietoRevisar_\(\{ ahora: ahora \}\)/.test(RUT), '3 · la Rutina de cada hora lo revisa (paso 3d)');
ok(/case 'proyectos_quietos': return json_\(regQuietoRevisar_\(\{ ensayo: body\.ensayo !== false/.test(COD), '3 · el robot proyectos_quietos (ensayo de fábrica)');
ok(/regQuietoResponder_\(adm, a\.id, out\.opcion\)/.test(MJ), '3 · la respuesta desde el mensaje pasa por regQuietoResponder_');
ok(/function regCierreAplicar_\(cerrar, tanda, P, o\)/.test(RC) && /o\.sinAviso/.test(RC), '3 · el cierre acepta quién lo cerró y sin aviso');

/* 4 · la forma de responder a Juan */
const MP = leer('microproyectos.js'), INS = fs.readFileSync(path.join(R, '.github', 'claudio', 'instrucciones.md'), 'utf8'), CA = leer('claudioacciones.js');
const fm = /var CLAUDIO_FORMA_JUAN_ = ([\s\S]*?);\n/.exec(MP), forma = fm ? new Function('return ' + fm[1])() : '';
const reglas = (forma.match(/\d\) [^]*?(?= \d\) |$)/g) || []).map(s => s.replace(/^\d\) /, '').trim());
ok(reglas.length === 6, '4 · CLAUDIO_FORMA_JUAN_ tiene las 6 reglas (' + reglas.length + ')');
const faltan = reglas.filter(r => INS.indexOf(r) < 0);
ok(!faltan.length, '4 · .github/claudio/instrucciones.md dice lo mismo, palabra por palabra' + (faltan.length ? ': falta «' + faltan[0].slice(0, 60) + '»' : ''));
ok((MP.match(/var CLAUDIO_FORMA_JUAN_/g) || []).length === 1 && /var MICRO_RESPONDER_ = CLAUDIO_FORMA_JUAN_ \+/.test(MP), '4 · una sola copia en el código, al principio de lo que recibe cada sesión (MICRO_RESPONDER_)');
ok(/por_escrito = CLAUDIO_CHAT_REGLAS_\.concat\(\[CLAUDIO_FORMA_JUAN_\]\); o\.ficha_de_quien_llama = \[ficha\];/.test(CA), '4 · el chat de Claudio por texto la lleva');
/* Nadie vuelve a pedir la lista «En cola» en una respuesta a Juan (el triage de correos es otra cosa: su cola de correos). */
const pide = [];
const mirar = (dir, filtro) => { if (!fs.existsSync(dir)) return; fs.readdirSync(dir, { withFileTypes: true }).forEach(e => { const p = path.join(dir, e.name); if (e.isDirectory()) mirar(p, filtro); else if (filtro(p)) { const t = fs.readFileSync(p, 'utf8'); if (/(sigue|queda|va|van|resto|lo dem[aá]s)[^.\n]{0,20}«En cola»/i.test(t)) pide.push(path.relative(R, p)); } }); };
mirar(path.join(R, '.claude'), p => /\.md$/.test(p)); mirar(path.join(R, '.github', 'claudio'), p => /\.md$/.test(p));
['CLAUDE.md', 'ESTANDARES.md'].forEach(f => { const p = path.join(R, f); if (fs.existsSync(p) && /(sigue|queda|resto|lo dem[aá]s)[^.\n]{0,20}«En cola»/i.test(fs.readFileSync(p, 'utf8'))) pide.push(f); });
ok(!pide.length, '4 · nadie pide «lo demás en cola» al responder a Juan (Decisión 128)' + (pide.length ? ': ' + pide.join(', ') : ''));

process.exit(fallo);
