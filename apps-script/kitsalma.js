/* ═══ ALMA USA LOS KITS (Juan, 4-dic-2026: «Kits: sí») ═══════════════════════════════════════════════════════════════
   Un kit es la receta con fases para un tipo de pedido (kits/README.md). Las sesiones de Claude los usan con /kit y guardan
   el trabajo en specs/ (repo público). Alma los usa para pedidos de operación de varios pasos y para evaluar ideas: los kits
   «para» alma viajan en kitsdatos.js (lo arma tools/kits.js, porque el Apps Script no lee el repo) y su trabajo vive en el
   registro de proyectos (privado; registro.js), con el estado del kit en el campo «kit» de la fila.
   Herramienta «kit» (solo por escrito, solo el administrador principal):
     lista            los kits con su «cuando» y los trabajos de kit abiertos
     abrir            {kit, nombre, esfera?, nota?} → crea el proyecto y da la primera fase (qué hace, hecha cuando)
     ver              {id} → la fase en la que va
     fase             {id, nota?, saltar?, resultado?} → da por hecha la fase actual y da la siguiente
     cerrar           {id, veredicto, nota?} → veredicto del kit y el proyecto se cierra
     falta            {pedido, esfera?} → ningún kit cabe: queda para que una sesión de Claude cree uno (/kit-nuevo)
   Nada personal: el registro rechaza teléfonos, correos, códigos de reserva y llaves en el nombre y las notas. */
function kitDe_(id) { return ((typeof KITS_DATOS_ !== 'undefined' && KITS_DATOS_.kits) || []).filter(function (k) { return k.id === String(id || '').trim(); })[0] || null; }
function kitHoy_() { return Utilities.formatDate(new Date(), 'Europe/Madrid', 'yyyy-MM-dd'); }
function kitFase_(k, i) {
  var f = k.fases[i]; if (!f) return null;
  return { fase: f.id, numero: i + 1, de: k.fases.length, opcional: !!f.opcional, que_hace: f.que_hace, hecha_cuando: f.hecha_cuando };
}
function kitFalta_(k, i) { return 'Kit «' + k.nombre + '» · fase ' + (i + 1) + ' de ' + k.fases.length + ': ' + k.fases[i].id; }
function kitFila_(id) {
  MICRO_LEIDAS_ = null;
  var m = regBuscar_(microFilasTodas_(), { id: String(id || '').trim() });
  if (!m || !m.kit || !m.kit.id) return { error: 'No hay un trabajo de kit con ese id (accion lista los abiertos).' };
  var k = kitDe_(m.kit.id); if (!k) return { error: 'El kit «' + m.kit.id + '» ya no está entre los de Alma.' };
  var i = k.fases.map(function (f) { return f.id; }).indexOf(m.kit.fase);
  return { m: m, k: k, i: i < 0 ? 0 : i };
}
function kitAlma_(adm, inp) {
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal usa los kits.' };
  inp = inp || {};
  var acc = String(inp.accion || 'lista').toLowerCase().trim(), nota = String(inp.nota || '').trim();
  if (acc === 'lista') {
    MICRO_LEIDAS_ = null;
    var ab = microFilasTodas_().filter(function (m) { return m.kit && m.kit.id && !m.kit.veredicto && REG_FIN_.indexOf(regEstadoNorm_(m.estado)) < 0; })
      .map(function (m) { return { id: m.id, nombre: m.nombre, kit: m.kit.id, fase: m.kit.fase }; });
    return { ok: true, regla: 'Elige el kit cuyo «cuando» cabe y su «no_cuando» no. Un pedido de un solo paso va sin kit. Si ninguno cabe y el pedido se va a repetir: accion falta.',
      kits: KITS_DATOS_.kits.map(function (k) { return { id: k.id, nombre: k.nombre, para_que: k.para_que, cuando: k.cuando, no_cuando: k.no_cuando, fases: k.fases.map(function (f) { return f.id + (f.opcional ? '?' : ''); }).join(' → '), estado: k.estado }; }),
      abiertos: ab };
  }
  if (acc === 'abrir') {
    var k = kitDe_(inp.kit);
    if (!k) return { ok: false, error: 'No tengo el kit «' + String(inp.kit || '') + '». Tengo: ' + KITS_DATOS_.kits.map(function (x) { return x.id; }).join(', ') + '.' };
    var nombre = String(inp.nombre || '').trim(); if (!nombre) return { ok: false, error: 'Falta «nombre»: el pedido en pocas palabras, sin datos personales.' };
    MICRO_LEIDAS_ = null;
    var ya = regBuscar_(microFilasTodas_(), { nombre: nombre });
    if (ya && ya.kit && !ya.kit.veredicto) return { ok: false, error: 'Ya hay un trabajo abierto con ese nombre (id ' + ya.id + ', fase ' + ya.kit.fase + '): sigue con él (accion ver).' };
    var r = regUpsert_({ nombre: nombre, esfera: inp.esfera || undefined, estado: 'en trabajo', quien_espera: '', que_falta: kitFalta_(k, 0),
      nota: 'Alma abrió el kit «' + k.id + '»' + (nota ? ': ' + nota : ''), kit: { id: k.id, fase: k.fases[0].id, hechas: {}, por: 'alma' } });
    if (!r.ok) return r;
    return { ok: true, id: r.id, kit: k.id, fase: kitFase_(k, 0), siguientes: k.fases.slice(1).map(function (f) { return f.id; }).join(' → ') };
  }
  if (acc === 'falta') {
    var ped = String(inp.pedido || inp.nombre || '').trim(); if (!ped) return { ok: false, error: 'Falta «pedido»: qué tipo de pedido no tiene kit.' };
    var rf = regUpsert_({ nombre: ('Kit nuevo: ' + ped).slice(0, 80), esfera: inp.esfera || undefined, estado: 'en trabajo', quien_espera: 'sesión',
      que_falta: 'Crear el kit con /kit-nuevo: un pedido de Alma que ningún kit cubre', nota: nota || undefined });
    return rf.ok ? { ok: true, id: rf.id, dicho: 'Queda para la próxima sesión de Claude (/kit-nuevo). Mientras, hazlo sin kit.' } : rf;
  }
  var t = kitFila_(inp.id); if (t.error) return { ok: false, error: t.error };
  var m = t.m, kk = t.k, i = t.i, hechas = Object.assign({}, m.kit.hechas || {});
  if (acc === 'ver') return { ok: true, id: m.id, nombre: m.nombre, kit: kk.id, veredicto: m.kit.veredicto || '', fase: kitFase_(kk, i), hechas: hechas };
  if (m.kit.veredicto) return { ok: false, error: 'Ese trabajo ya cerró con «' + m.kit.veredicto + '».' };
  if (acc === 'fase') {
    var f = kk.fases[i];
    if (f.id === 'cierre') return { ok: false, error: 'La última fase es cierre: usa accion cerrar con uno de estos veredictos: ' + kk.veredictos.bueno.concat(kk.veredictos.otros).join(', ') + '.' };
    if (inp.saltar && !f.opcional) return { ok: false, error: 'La fase «' + f.id + '» no es opcional: hazla.' };
    hechas[f.id] = inp.saltar ? 'saltada' : kitHoy_();
    var sig = i + 1;
    if (f.repite_hasta && inp.resultado && String(inp.resultado) !== f.repite_hasta && i > 0) sig = i - 1;   // converger: vuelve a la fase anterior
    var ru = regUpsert_({ id: m.id, que_falta: kitFalta_(kk, sig), nota: 'Fase ' + f.id + (inp.saltar ? ' saltada' : ' hecha') + (nota ? ': ' + nota : ''),
      kit: { id: kk.id, fase: kk.fases[sig].id, hechas: hechas, por: m.kit.por || 'alma' } });
    if (!ru.ok) return ru;
    return { ok: true, id: m.id, hecha: f.id, fase: kitFase_(kk, sig) };
  }
  if (acc === 'cerrar') {
    var v = String(inp.veredicto || '').trim(), todos = kk.veredictos.bueno.concat(kk.veredictos.otros);
    if (todos.indexOf(v) < 0) return { ok: false, error: 'El veredicto es uno de: ' + todos.join(', ') + '.' };
    hechas.cierre = kitHoy_();
    var rc = regUpsert_({ id: m.id, estado: 'cerrado', quien_espera: '', que_falta: '', nota: 'Kit «' + kk.id + '» cerrado: ' + v + (nota ? '. ' + nota : ''),
      kit: { id: kk.id, fase: 'cierre', hechas: hechas, veredicto: v, por: m.kit.por || 'alma' } });
    if (!rc.ok) return rc;
    var out = { ok: true, id: m.id, veredicto: v };
    if (kk.sigue_con && kk.veredictos.bueno[0] === v) out.sigue_con = kitDe_(kk.sigue_con) ? kk.sigue_con : kk.sigue_con + ' (lo hace una sesión de Claude: escálalo)';
    return out;
  }
  return { ok: false, error: 'accion es una de: lista, abrir, ver, fase, cerrar, falta.' };
}
