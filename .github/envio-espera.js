/* Prueba de la ventana para deshacer (apps-script/envioespera.js; Juan, 6-dic-2026: «poner algún tiempo de espera antes de
   enviar en caso el usuario quiera revertir el envío. Quizás 2 o 3 min»). Decisión 013 (docs/decisiones/013-ventana-para-deshacer.md). Con dobles, sin Google ni internet;
   nombres, unidades y textos de ejemplo.
   Revisa:
   1. una orden normal queda guardada 2 min (no sale) y Alma dice «Sale en 2 minutos…», nunca «enviado»; en el chat, los
      botones «No lo mandes» y «Mándalo ya»;
   2. «no lo mandes» dentro de la ventana: no sale nunca, el texto queda como borrador y el freno de duplicado lo olvida;
   3. a los 2 minutos sale exactamente una vez (ni antes, ni dos veces);
   4. «mándalo ya mismo, es urgente» (el juez da ya = true): sale en el momento;
   5. la contención y lo que no ordenó Juan no esperan;
   6. «¿ya salió?» dentro de la ventana: «sale en X min», nunca «salió»; y después de salir, «sí, salió»;
   7. si falla al salir: aviso a Juan y el texto vuelve a ser borrador; «Mándalo ya» sale una vez;
   8. el juez del entregable razona la prisa (criterio 4, campo ya) y la red de reglas nunca la da;
   9. cableado: cada función que manda retiene al empezar, agEjecutar_ envuelve, procesarCola corre la salida, el turno
      trae la nota y el atajo, el cierre pone la frase, la herramienta está, y la constante con su Decisión 013.
   node .github/envio-espera.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const JUAN = { email: 'juan@prueba.test', nombre: 'Juan Prueba', principal: true };
const T0 = Date.parse('2026-12-06T18:00:00Z');
const TEXTO = 'Hola Ana, el técnico llega a las 4 para revisar la ducha.';
const CONV = 'c0ffee00-0000-4000-8000-000000000071';

function hoja() {
  const rows = [];
  return { rows, appendRow(r) { rows.push(r.slice()); }, getLastRow() { return rows.length; },
    getRange(r, c, nr, nc) { nr = nr || 1; nc = nc || 1; return {
      getValues() { return rows.slice(r - 1, r - 1 + nr).map(x => x.slice(c - 1, c - 1 + nc)); },
      setValue(v) { rows[r - 1][c - 1] = v; } }; } };
}

function caja(o) {
  o = o || {};
  const reloj = { t: T0 };
  const D = class extends Date { constructor(...a) { if (!a.length) super(reloj.t); else super(...a); } static now() { return reloj.t; } };
  const props = {}, cache = {}, enviados = [], pend = [], chat = [], borr = { reserva: [], equipo: [] }, disparadores = [];
  const sh = hoja();
  const enviar = (fn, ret) => function () { const h = ctx.envioEsperaRetener_(fn, arguments); if (h) return h; enviados.push({ fn, args: Array.from(arguments) }); return typeof ret === 'function' ? ret.apply(null, arguments) : (ret || { ok: true }); };
  const ctx = { console: { log() {}, warn() {}, error(e) { if (o.verErrores) console.log('  (error) ' + e); } }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, Boolean, Date: D,
    AGENTE_TEXTO_: o.texto || 'Mándale a Ana que el técnico llega a las 4', AGENTE_CANAL_: o.canal || 'app', AGENTE_PERMITIDAS_: null, CONSULTA_APROBADA_: false, ENVIO_FONDO_: false,
    ENVIO_ULTIMO_JUICIO_: null,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    Utilities: { getUuid: () => 'aaaaaaaa-bbbb-4ccc-8ddd-' + String(Math.random()).slice(2, 14).padEnd(12, '0') },
    ScriptApp: { getProjectTriggers: () => disparadores.map(h => ({ getHandlerFunction: () => h })), deleteTrigger: () => { disparadores.length = 0; },
      newTrigger: h => ({ timeBased: () => ({ after: () => ({ create: () => { disparadores.push(h); } }) }) }) },
    candadoTomar_: () => () => {}, hojaCrear_: (n, cab) => { if (!sh.rows.length) sh.appendRow(cab); return sh; }, cupoCanal_: () => {},
    adminPorEmail_: e => (e === JUAN.email ? JUAN : null),
    opGuardar_: (adm, de, canal, texto, acciones) => { chat.push({ texto, acciones }); },
    pendAvisar_: (adm, t, x) => { pend.push({ t, x }); return true; },
    envioGuardiaAplica_: () => /^(app|hub|calle|whatsapp|llamada)$/.test(ctx.AGENTE_CANAL_),
    envioJuzgar_: () => { ctx.ENVIO_ULTIMO_JUICIO_ = { ok: true, ya: !!o.urgente }; return ctx.ENVIO_ULTIMO_JUICIO_; },
    envioTurnoTexto_: () => ctx.AGENTE_TEXTO_, envioConversacionTurno_: t => 'Juan: ' + t,
    reservaFichaDeConv_: rid => ({ conv_id: rid, codigo: 'HMPRUEBA71', huesped: 'Ana Prueba', propiedad: 'Ciudad 12B' }),
    reservaBorradorGuardar_: (adm, ficha, texto, canal) => { borr.reserva.push({ ficha, texto, canal }); return { huesped: ficha.huesped, texto }; },
    equipoBorradorGuardar_: (adm, dest, texto) => { borr.equipo.push({ dest, texto }); },
    HUESPED_DUP_PROP_: 'HUESPED_ENVIADOS', huespedEnvioClave_: (rid, t) => 'k_' + rid + '_' + String(t).length,
    huespedEnviadosLeer_: () => JSON.parse(props.HUESPED_ENVIADOS || '{}'),
    adjLeer_: ids => ({ ok: true, items: ids.map(id => ({ id })) }),
    hubResponder_: enviar('hubResponder_', o.falla ? { ok: false, error: 'Hospitable no respondió' } : { ok: true }),
    hubResponderWa_: enviar('hubResponderWa_'), waEnviarAlguien_: enviar('waEnviarAlguien_'), adjEnviarWa_: enviar('adjEnviarWa_'),
    personalEnviar_: enviar('personalEnviar_'), correoSimple_: enviar('correoSimple_'), correoResponderEnviar_: enviar('correoResponderEnviar_', { ok: true, enviado: true }) };
  /* La herramienta enviar_a_huesped, reducida a lo que importa aquí (agente.js): el juez, el freno de duplicado y el envío. */
  ctx.agEjecutar_ = function (adm, nombre, inp, cx) {
    if (typeof ctx.envioEsperaAplica_ === 'function' && !ctx.ENVIO_ESPERA_ACTIVA_ && ctx.envioEsperaAplica_(nombre)) return ctx.envioEsperaEnvolver_(adm, nombre, inp, cx);
    ctx.envioJuzgar_();
    const kH = 'aghu_' + ctx.huespedEnvioClave_(CONV, inp.texto);
    const r2 = ctx.hubResponder_(CONV, inp.texto, 'ALMA · pedido de Juan', 'plataforma', null);
    if (r2.ok) { cache[kH] = '1'; const l = ctx.huespedEnviadosLeer_(); l[ctx.huespedEnvioClave_(CONV, inp.texto)] = reloj.t; props.HUESPED_ENVIADOS = JSON.stringify(l); }
    if (r2.en_espera) ctx.envioEsperaMeta_(r2.espera_id, { cache: [kH], dup_rid: CONV, dup_txt: inp.texto });
    cx.hechas.push({ tipo: 'mensaje', canal: 'plataforma', huesped: 'Ana Prueba', resumen: 'Mensaje al huésped (plataforma) · Ana Prueba, Ciudad 12B', error: r2.ok ? '' : r2.error });
    return r2.ok ? { ok: true, enviado_a: { huesped: 'Ana Prueba' } } : { error: 'NO SE ENVIÓ: ' + r2.error };
  };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx);
  ['envioespera.js'].concat(o.archivos || []).forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
  const ordenar = () => { const cx = { hechas: [] }; const r = ctx.agEjecutar_(JUAN, 'enviar_a_huesped', { texto: TEXTO }, cx); return { r, cx }; };
  return { X: ctx, reloj, enviados, pend, chat, borr, sh, props, cache, ordenar };
}
const filasEn = (sh, estado) => sh.rows.slice(1).filter(r => r[4] === estado).length;

/* ── 1 · Una orden normal espera 2 min ── */
{ const { X, enviados, sh, ordenar, props } = caja();
  const { r, cx } = ordenar();
  ok(enviados.length === 0, '1 · la orden de Juan no sale en el momento');
  ok(filasEn(sh, 'espera') === 1 && Date.parse(sh.rows[1][3]) === T0 + 2 * 60000, '1 · queda guardada para salir a los 2 minutos (hoja ALMA_ENVIOS_ESPERA)');
  ok(Number(props.ENVIO_ESPERA_PROX) === T0 + 2 * 60000, '1 · la propiedad del próximo vence a los 2 min (procesarCola no lee la hoja sin nada pendiente)');
  ok(r.en_espera && /TODAVÍA NO SALIÓ/.test(r.nota) && /Sale en 2 minutos; si cambias de idea, dime «no lo mandes»/.test(r.nota), '1 · el resultado le dice a Alma «todavía no salió» y la frase exacta');
  ok(cx.hechas[0].en_espera && /^⏳ Sale en 2 min/.test(cx.hechas[0].resumen), '1 · la acción del chat dice «Sale en 2 min» (en camino, no salió)');
  const fin = X.envioEsperaCierre_('Listo, mensaje enviado a Ana. ¿Algo más?', cx, 'app');
  ok(/^Sale en 2 minutos; si cambias de idea, dime «no lo mandes»\./.test(fin) && !/enviad/i.test(fin) && /\[\[opciones\]\]No lo mandes\|Mándalo ya\[\[\/opciones\]\]/.test(fin), '1 · el cierre quita «enviado», pone la frase y, en el chat, los botones: ' + JSON.stringify(fin));
  ok(!/\[\[opciones/.test(X.envioEsperaCierre_('Lo estoy enviando.', cx, 'llamada')), '1 · en la llamada, la frase sin botones');
  ok(X.envioEsperaCierre_('Listo, enviado.', { hechas: [] }, 'app') === 'Listo, enviado.', '1 · sin nada en la ventana, el cierre no toca nada');
  ok(/VENTANA PARA DESHACER/.test(X.envioEsperaBloque_(JUAN)) && /envio_en_espera/.test(X.envioEsperaBloque_(JUAN)), '1 · la nota del turno le dice a Alma qué puede deshacerse y con qué herramienta');
}

/* ── 2 · «No lo mandes» dentro de la ventana ── */
{ const { X, enviados, sh, borr, reloj, ordenar, cache, props } = caja();
  ordenar(); reloj.t += 60000;
  const a = X.envioEsperaAtajo_(JUAN, '¡No lo mandes!', 'app');
  ok(a && /^Listo, no lo mandé\. Quedó como borrador/.test(a.respuesta) && a.respuesta.indexOf(TEXTO) >= 0, '2 · «no lo mandes», solo, se atiende sin el modelo y muestra el borrador');
  ok(filasEn(sh, 'deshecho') === 1 && filasEn(sh, 'espera') === 0, '2 · queda deshecho en la hoja');
  ok(borr.reserva.length === 1 && borr.reserva[0].texto === TEXTO && borr.reserva[0].ficha.conv_id === CONV, '2 · el texto vuelve a ser el borrador de esa reserva (editable, sale con su sí)');
  ok(!Object.keys(cache).some(k => /^aghu_/.test(k)) && !Object.keys(JSON.parse(props.HUESPED_ENVIADOS || '{}')).length, '2 · el freno de duplicado lo olvida: si Juan lo pide otra vez, sale');
  reloj.t += 5 * 60000; X.envioEsperaProcesar_();
  ok(enviados.length === 0, '2 · pasados los 2 minutos, no sale nunca');
  ok(['espera', 'cancela', 'No lo mandes'].every(t => X.ENVIO_ESPERA_NO_RE_.test(X.envioEsperaNorm_(t))), '2 · «espera», «cancela» y el botón «No lo mandes» también deshacen');
  ok(X.envioEsperaAtajo_(JUAN, 'no lo mandes', 'app') === null, '2 · sin nada en la ventana, «no lo mandes» sigue el camino de siempre');
}
{ const { X, ordenar } = caja();
  ordenar();
  ok(X.envioEsperaAtajo_(JUAN, 'No lo mandes todavía, que cambie la hora a las 5', 'app') === null, '2 · si dice más, lo razona Alma con la nota del turno (no el atajo)');
  const h = X.envioEsperaHerramienta_(JUAN, { accion: 'deshacer' }, 'llamada');
  ok(h.ok && h.decir === 'Listo, no lo mandé; quedó como borrador.' && h.hechas[0].tipo === 'deshecho', '2 · la herramienta envio_en_espera deshace; por voz, una frase corta');
}

/* ── 3 · A los 2 minutos sale una sola vez ── */
{ const { X, enviados, sh, reloj, ordenar, pend, chat } = caja();
  ordenar();
  reloj.t += 60000; X.envioEsperaProcesar_();
  ok(enviados.length === 0, '3 · al minuto todavía no sale');
  reloj.t += 61000; X.envioEsperaProcesar_(); X.envioEsperaProcesar_(); X.envioEsperaSalirPronto();
  ok(enviados.length === 1 && enviados[0].fn === 'hubResponder_' && enviados[0].args[0] === CONV && enviados[0].args[1] === TEXTO, '3 · a los 2 minutos sale exactamente lo que Juan aprobó, una sola vez');
  ok(filasEn(sh, 'salio') === 1, '3 · queda «salio» en la hoja');
  ok(!pend.length && !chat.length, '3 · al salir no se anuncia nada');
  const a = X.envioEsperaAtajo_(JUAN, 'no lo mandes', 'app');
  ok(a === null || /Ya había salido/.test(a.respuesta), '3 · «no lo mandes» después de salir no promete nada');
}

/* ── 4 · Urgente: sale ya ── */
{ const { enviados, sh, ordenar } = caja({ urgente: true, texto: 'Mándale a Ana ya mismo que el técnico llega a las 4, es urgente' });
  const { r } = ordenar();
  ok(enviados.length === 1 && !r.en_espera && sh.rows.length <= 1, '4 · con ya = true del juez («mándalo ya mismo, es urgente») sale en el momento');
}

/* ── 5 · Lo que no ordenó Juan no espera ── */
{ const { X, enviados } = caja();
  const r = X.hubResponder_(CONV, 'Recibido. Ya lo estamos revisando y una persona del equipo te escribe aquí en breve.', 'ALMA', 'plataforma', null);
  ok(r.ok && !r.en_espera && enviados.length === 1, '5 · la contención (fuera de una herramienta de Juan) sale en el momento');
}
{ const { enviados, sh, ordenar } = caja({ canal: 'segundo_plano' });
  ordenar();
  ok(enviados.length === 1 && sh.rows.length <= 1, '5 · un agente en segundo plano (sin orden de Juan) no espera');
}
{ const { X } = caja();
  X.AGENTE_PERMITIDAS_ = ['enviar_a_huesped'];
  ok(!X.envioEsperaAplica_('enviar_a_huesped'), '5 · la familia (herramientas limitadas) no espera');
  X.AGENTE_PERMITIDAS_ = null;
  ok(!X.envioEsperaAplica_('programar_mensaje') && !X.envioEsperaAplica_('buscar_reservas'), '5 · solo las herramientas que envían esperan');
  X.PropertiesService.getScriptProperties().setProperty('ENVIO_ESPERA', '0');
  ok(!X.envioEsperaAplica_('enviar_a_huesped'), '5 · ENVIO_ESPERA = 0 la apaga');
}

/* ── 6 · «¿Ya salió?» dentro de la ventana ── */
{ const extra = { opFilas_: null };
  const c = caja({ archivos: ['enviodirecto.js', 'envioconfirma.js', 'envioverdad.js', 'turnovivo.js', 'prometer.js'] });
  const { X, reloj, ordenar } = c;
  Object.assign(X, { hubInbox_: () => [], spEnCurso_: () => [], microAbiertos_: () => [], reservaBorradorPendiente_: () => null, consultaPendiente_: () => null, equipoBorradorPendiente_: () => null,
    fluidaPedido_: t => String(t || ''), spNombreCorto_: n => String(n || '') });
  const { cx } = ordenar();
  const fila = { ts: new Date(T0).toISOString(), de: 'alma', canal: 'app', texto: 'Sale en 2 minutos.', acciones: cx.hechas };
  X.opFilas_ = () => [fila];
  reloj.t += 50000;
  const v = X.vivoEstado_(JUAN, '¿Ya le escribiste a Ana?');
  ok(v && /Todavía no salió/.test(v.texto) && /sale en 2 min/.test(v.texto) && !/Sí, (le )?sali/.test(v.texto), '6 · «¿ya le escribiste?» en la ventana: «todavía no salió, sale en X min»: ' + JSON.stringify(v && v.texto));
  ok(X.envioVerdad_(JUAN, 'Ana Prueba Ciudad 12B', { filas: [fila] }).estado === 'en_espera', '6 · la función de verdad lo cuenta «en camino» (en_espera), no «salió»');
  reloj.t += 80000; X.envioEsperaProcesar_();
  const v2 = X.vivoEstado_(JUAN, '¿Ya le escribiste a Ana?');
  ok(v2 && /sali[óo]/.test(v2.texto) && !/Todavía no/.test(v2.texto), '6 · cuando ya salió de la ventana, dice que salió: ' + JSON.stringify(v2 && v2.texto));
}

/* ── 7 · Falla al salir, y «Mándalo ya» ── */
{ const { X, reloj, ordenar, pend, chat, borr, sh } = caja({ falla: true });
  ordenar(); reloj.t += 125000; X.envioEsperaProcesar_();
  ok(filasEn(sh, 'error') === 1 && pend.length === 1 && /No salió el mensaje para Ana Prueba/.test(pend[0].t) && chat.length === 1, '7 · si falla al salir, a Juan le llega el aviso (chat y Pendientes)');
  ok(borr.reserva.length === 1 && borr.reserva[0].texto === TEXTO, '7 · y el texto vuelve a ser borrador');
}
{ const { X, enviados, ordenar } = caja();
  ordenar();
  const a = X.envioEsperaAtajo_(JUAN, 'Mándalo ya', 'app');
  X.envioEsperaProcesar_();
  ok(a && a.respuesta === 'Listo, ya salió.' && enviados.length === 1, '7 · el botón «Mándalo ya» lo manda en el momento, una vez');
}

/* ── 8 · El juez razona la prisa ── */
{ const ctx = { console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, Date, ENVIO_FONDO_: false, ENVIO_TURNO_: false, ENVIO_LLAMADA_: null, ENVIO_PREVIO_: '',
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) }, CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
    claude_: () => '{"resultado":"envio","costo":false,"retirado":false,"ya":true,"por":"pidió que salga ya, es urgente"}' };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx);
  ['enviodirecto.js', 'envioconfirma.js', 'entregable.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
  ok(/4\. Prisa/.test(ctx.ENTREGABLE_SYSTEM_) && /"ya":false/.test(ctx.ENTREGABLE_SYSTEM_), '8 · el juez tiene el criterio 4 (prisa) y el campo ya');
  const d = ctx.envioJuzgar_('Mándale a Ana ya mismo, es urgente', '', 'Juan: Mándale a Ana ya mismo, es urgente');
  ok(d.ok && d.ya === true && ctx.ENVIO_ULTIMO_JUICIO_ === d, '8 · con prisa razonada: ya = true y queda como el último juicio');
  ctx.claude_ = () => '';
  ctx.ENTREGABLE_CACHE_ = {};
  const r = ctx.entregableDe_('Mándale a Ana que el técnico llega a las 4', '', 'Juan: Mándale a Ana que el técnico llega a las 4.');
  ok(r.fuente === 'reglas' && r.ya === false, '8 · la red de reglas (sin modelo) nunca da ya: espera');
}

/* ── 9 · Cableado ── */
{ const fuente = { 'Código.js': ['hubResponder_', 'hubResponderWa_'], 'contacto.js': ['waEnviarAlguien_', 'personalEnviar_'], 'adjuntos.js': ['adjEnviarWa_'], 'agente.js': ['correoSimple_'], 'correohilo.js': ['correoResponderEnviar_'] };
  Object.keys(fuente).forEach(f => { const s = leer(f); fuente[f].forEach(fn => {
    const m = new RegExp('\\nfunction ' + fn + '\\([^)]*\\) \\{\\n(.*)\\n').exec(s);
    ok(m && m[1].indexOf("envioEsperaRetener_('" + fn + "', arguments)") >= 0, '9 · ' + fn + ' retiene al empezar (' + f + ')');
  }); });
  const E = leer('envioespera.js');
  Object.keys(fuente).forEach(f => fuente[f].forEach(fn => ok(new RegExp('\\n  ' + fn.replace('$', '\\$') + ': function').test(E), '9 · ' + fn + ' está en el mapa de salida')));
  const A = leer('agente.js'), C = leer('Código.js');
  ok(/function agEjecutar_\(adm, nombre, inp, ctx\) \{\n.*\n  if \(typeof envioEsperaAplica_ === 'function' && !ENVIO_ESPERA_ACTIVA_ && envioEsperaAplica_\(nombre\)\) return envioEsperaEnvolver_/.test(A), '9 · agEjecutar_ envuelve las herramientas que envían, antes de todo');
  ok(/envioEsperaProcesar_\(\); \} catch/.test(C), '9 · procesarCola corre la salida cada minuto');
  ok(/envioEsperaCierre_\(respFinal, ctx, AGENTE_CANAL_\)/.test(A) && /envioEsperaAtajo_\(adm, texto, canal\)/.test(A) && /envioEsperaBloque_\(adm\)/.test(A), '9 · el cierre, el atajo y la nota del turno están en el agente');
  ok(/T\('envio_en_espera'/.test(A) && /case 'envio_en_espera'/.test(A) && /'vigilar', 'envio_en_espera'\]/.test(A), '9 · la herramienta envio_en_espera existe y está siempre cargada');
  ok(/if \(r2\.en_espera\) envioEsperaMeta_/.test(A) && /ok && !rw\.en_espera \? waConfirmacion_/.test(A), '9 · huésped y equipo anotan su freno de duplicado; el equipo no espera la confirmación de Meta de algo que no salió');
  ok(/var ENVIO_ESPERA_MIN_ = 2;\s+\/\/ Decisión 013/.test(E) && fs.existsSync(path.join(DIR, '..', 'docs', 'decisiones', '013-ventana-para-deshacer.md')), '9 · ENVIO_ESPERA_MIN_ = 2 con su Decisión 013');
  ok(/\*\*Ventana para deshacer\*\*/.test(fs.readFileSync(path.join(DIR, '..', 'docs', 'GLOSARIO.md'), 'utf8')), '9 · «Ventana para deshacer» está en el glosario');
}

/* ── 10 · Un «sí» a un borrador ya rebasado no sale (Juan, 9-dic-2026, #1140) ── */
{ const ag = leer('agente.js'), eh = leer('enviohuesped.js');
  ok((ag.match(/'aghu_rid_' \+ rid2/g) || []).length >= 2 && /cH\.get\('aghu_rid_' \+ rid2\)/.test(ag) && /cH\.put\('aghu_rid_' \+ rid2, String\(Date\.now\(\)\), 21600\)/.test(ag), '10 · enviar_a_huesped anota y lee el último envío a cada reserva (aghu_rid_)');
  ok(/ultRid > pendR\.t && !HUESPED_OTRA_VEZ_RE_\.test\(turnoA\)/.test(ag) && /siBorR && pendR/.test(ag), '10 · el «sí» al borrador no sale si después ya salió otro mensaje a esa reserva (salvo «otra vez»)');
  const g = eh.slice(eh.indexOf('function reservaBorradorGuardar_('), eh.indexOf('\n}', eh.indexOf('function reservaBorradorGuardar_(')));
  ok(/t: Date\.now\(\)/.test(g), '10 · el borrador guarda cuándo quedó (t)');
}

if (fallo) { console.log('\nLa ventana para deshacer no pasa.'); process.exit(1); }
console.log('\nOK · ventana para deshacer');
