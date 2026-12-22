/* ═══ Tarjeta de Alma (Decisión 071 (docs/decisiones/071-tarjeta-de-alma.md); specs/2026-12-16-tarjeta-alma) ═══
   La tarjeta de agente de Mercury paga lo que el dueño le encargó a Alma (Juan, 16-dic-2026):
   · El dueño fija en Ajustes › Los 4 Fantásticos › Tarjeta de Alma su monto sin preguntar (al día) y su máximo mensual;
     viven en la propiedad TARJETA_ALMA, nunca en el repo. El máximo mensual nunca se pasa, ni con su sí.
   · Sin preguntar solo paga lo que pertenece a una tarea que el dueño le asignó: un pedido de Los 4 en curso que él pidió
     (nunca una prueba del robot), cuyas palabras piden comprar algo, y la compra nombra algo de ese pedido. Sin tarea
     que la respalde, «Aprobar compra» aunque sea de US$1: Alma nunca gasta por iniciativa propia.
   · Arriba del monto sin preguntar del día, siempre «Aprobar compra» (un toque del dueño).
   · Número, vencimiento y CVC: el Hub los pide a Mercury (Vault API) solo al entregar el paso «tarjeta» a la pestaña de
     la app, y van solo en esa entrega. Nunca pasan por el modelo, el estado, la bitácora, ALMA_LOG ni el registro.
   · Una autorización = una compra (un sitio, un monto, 15 min); al llenar se cuenta (día y mes) y se anota en el Libro.
   · La tarjeta del dueño en su iPhone (Juan, 22-dic-2026): si el aparato dice en su latido que tiene una, la entrega lleva
     solo { local: true } y la compra autorizada (sitio, monto, segundos); la app usa la suya después de Face ID. El Hub
     nunca la recibe ni la guarda, y no le pide nada a Mercury.
   · Sin tarjeta en el aparato y sin MERCURY_TOKEN o sin el id de la tarjeta: modo seco (decide, autoriza y cuenta; no pide la tarjeta ni llena). ═══ */
var TJA_PROP_ = 'TARJETA_ALMA', TJA_GASTO_ = 'TARJETA_ALMA_GASTO', TJA_AUT_MS_ = 15 * 60000, TJA_TOPE_ = 5000;
var TJA_COMPRA_ = /(^|[^a-z])(compr|pid|pedir|pag|reserv|orden|encarg|consig)/, TJA_NO_COMPRA_ = /(sin|no) (pag|compr)/;
function tjaProps_() { return PropertiesService.getScriptProperties(); }
function tjaLee_(k) { try { return JSON.parse(tjaProps_().getProperty(k) || '{}') || {}; } catch (e) { return {}; } }
function tjaCfg_() { var c = tjaLee_(TJA_PROP_); return { dia: Number(c.dia) || 0, mes: Number(c.mes) || 0, tarjeta: String(c.tarjeta || '') }; }
function tjaSeco_(c) { var t = ''; try { t = String(tjaProps_().getProperty('MERCURY_TOKEN') || ''); } catch (e) {} return !t || !c.tarjeta; }
function tjaR2_(n) { return Math.round((Number(n) || 0) * 100) / 100; }
function tjaSitio_(s) { return String(s || '').trim().toLowerCase().replace(/^https?:\/\//, '').split(/[\/?#:]/)[0].replace(/^www\./, ''); }
/* Una terminación que comparten todos (com.gt, co.uk) no es un sitio. */
function tjaEnSitio_(url, sitio) { var h = tjaSitio_(url); return !!sitio && !/^(com|co|org|net|gob|gov|edu|ac)\.[a-z]{2}$/.test(sitio) && (h === sitio || h.slice(-sitio.length - 1) === '.' + sitio); }
/* Lo que se paga en dólares (la tarjeta es en dólares): el monto si es USD, si no monto_usd. 0 = no se puede contar. */
function tjaUsd_(p) { p = p || {}; var m = Number(!p.moneda || p.moneda === 'USD' ? p.monto : p.monto_usd); return m > 0 && m <= TJA_TOPE_ ? tjaR2_(m) : 0; }
/* El gasto de hoy y del mes (zona del Hub; al cambiar vuelve a 0) y res: lo autorizado que todavía no se llenó. */
function tjaGasto_(ahora) {
  var g = tjaLee_(TJA_GASTO_), d = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd');
  if (g.d !== d) { g.dia = 0; g.d = d; }
  if (g.m !== d.slice(0, 7)) { g.mes = 0; g.m = d.slice(0, 7); }
  g.dia = tjaR2_(g.dia); g.mes = tjaR2_(g.mes); g.aut = g.aut || {}; g.res = 0;
  Object.keys(g.aut).forEach(function (k) { if (Number(g.aut[k].hasta) > ahora) g.res += Number(g.aut[k].usd) || 0; else delete g.aut[k]; });
  return g;
}
function tjaGuardaGasto_(g) { var x = JSON.parse(JSON.stringify(g)); delete x.res; tjaProps_().setProperty(TJA_GASTO_, JSON.stringify(x)); }
/* ¿La compra pertenece a una tarea que el dueño le asignó? Solo cuentan las palabras del dueño (ped.objetivo), nunca las
   del Coordinador ni las de la página. → { ok, motivo } */
function tjaTarea_(ped, a, que) {
  if (!ped || !a || a.pedido !== ped.id || ped.estado !== 'en_curso') return { ok: false, motivo: 'ningún pedido del dueño en curso la respalda' };
  if (ped.prueba || ped.origen === 'robot') return { ok: false, motivo: 'es una prueba, no un pedido del dueño' };
  var o = String(ped.objetivo || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (!TJA_COMPRA_.test(o) || TJA_NO_COMPRA_.test(o)) return { ok: false, motivo: 'el pedido del dueño no pide comprar nada' };
  var obj = cuatroPalabras_(ped.objetivo), mio = cuatroPalabras_(que);
  return mio.some(function (w) { return obj.indexOf(w) >= 0; }) ? { ok: true } : { ok: false, motivo: 'la compra no nombra nada del pedido del dueño' };
}
/* La regla (una sola función). → 'sola' (paga sin preguntar) · 'pide_si' (Aprobar compra) · 'no' (pasa el máximo mensual,
   falta el monto en dólares o falta configurarla: Juan paga él). conSi: el dueño ya dijo sí. */
function tjaDecidir_(cfg, g, usd, tarea, conSi) {
  if (!(usd > 0) || !(cfg.mes > 0) || g.mes + g.res + usd > cfg.mes) return 'no';
  return conSi || (tarea && tarea.ok && g.dia + g.res + usd <= cfg.dia) ? 'sola' : 'pide_si';
}
function tjaAutPoner_(g, ahora, rol, pago, usd, pedido) {
  g.aut[rol] = { id: 'tja' + ahora.toString(36), sitio: tjaSitio_(pago.sitio), usd: usd, hasta: ahora + TJA_AUT_MS_, pedido: String(pedido || ''), que: cuatroCorta_(pago.que, 80) };
  tjaGuardaGasto_(g);
}
/* El Navegador llegó al pago (cuatrolanzar llegue_al_pago, con el candado de Los 4). Con 'sola' deja la autorización. */
function tjaAlPago_(e, ahora, rol, pago) {
  if (String(pago.que || '').trim().length < 3 || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(tjaSitio_(pago.sitio))) return { error: 'Falta qué se paga y el sitio (ej. ubereats.com).' };
  var cfg = tjaCfg_(), usd = tjaUsd_(pago), a = e.agentes[rol], ped = cuatroPedido_(e, a && a.pedido), t = tjaTarea_(ped, a, pago.que);
  return conCandado_(function () {
    var g = tjaGasto_(ahora), como = tjaDecidir_(cfg, g, usd, t, false);
    if (como === 'sola') tjaAutPoner_(g, ahora, rol, pago, usd, ped.id);
    return { como: como, usd: usd, motivo: como === 'no' ? (!(cfg.mes > 0) ? 'la Tarjeta de Alma no está configurada' : !usd ? 'falta el monto en dólares (monto_usd)' : 'pasa el máximo mensual de la Tarjeta de Alma')
      : como === 'pide_si' ? (t.ok ? 'pasa el monto sin preguntar de hoy' : t.motivo) : '' };
  });
}
/* El sí o el no del dueño a «Aprobar compra» (la app: sesiones op 'compra'). El máximo mensual se vuelve a mirar aquí. */
function tjaCompra_(rol, si) {
  var ce = sesCuatroEstado_(), a = ce && ce.agentes ? ce.agentes[rol] : null, esp = a && a.estado === 'durmiendo' && a.espera && a.espera.que === 'pago' ? a.espera : null;
  if (!esp || !esp.pago) return { ok: false, error: 'Ese agente no espera una compra.' };
  if (si) {
    var r = conCandado_(function () {
      var ahora = Date.now(), g = tjaGasto_(ahora), cfg = tjaCfg_(), usd = tjaUsd_(esp.pago);
      if (tjaDecidir_(cfg, g, usd, null, true) !== 'sola') return { ok: false, error: !(cfg.mes > 0) ? 'La Tarjeta de Alma no está configurada (Ajustes › Los 4 Fantásticos).' : 'Esa compra pasa el máximo mensual de la Tarjeta de Alma: ni con tu sí. Págala tú.' };
      tjaAutPoner_(g, ahora, rol, esp.pago, usd, a.pedido); return { ok: true };
    });
    if (!r.ok) return r;
  }
  var w = sesDespertar_('pago', esp.ref, { pagado: false, tarjeta: !!si, nota: si ? 'Juan dijo sí: paga con la Tarjeta de Alma (pestana accion tarjeta; pagar true si el botón de pago es claro). Vale una vez, ' + TJA_AUT_MS_ / 60000 + ' min, solo en ' + tjaSitio_(esp.pago.sitio) + '.' : 'Juan dijo que no a la compra: no compres y entrega lo que tienes.' });
  return { ok: true, si: !!si, despierto: !!(w && w.ok) };
}
/* Al entregar un paso «tarjeta» (sesOp_ latido, fuera del candado): con la autorización vigente de ese rol y su pestaña
   en el sitio autorizado, esta copia del paso lleva la compra (sitio, monto y los segundos que le quedan: la app los vuelve
   a mirar antes de escribir) y { local: true } si el aparato tiene su tarjeta (local); si no, la de Mercury, SOLO aquí. Si
   no se puede, va con el motivo (la app contesta que no, sin tocar la página). */
function tjaEntrega_(o, url, safari, local) {
  if (o.accion !== 'tarjeta') return o;
  var c = JSON.parse(JSON.stringify(o)), ahora = Date.now(), au = tjaGasto_(ahora).aut[o.rol], cfg = tjaCfg_();
  c.datos = { pagar: (o.datos || {}).pagar === true };
  var no = safari ? 'El Safari no llena tarjetas: solo la pestaña de la app.' : !au ? 'No hay una compra autorizada vigente: vuelve a llegue_al_pago.'
    : !tjaEnSitio_(url, au.sitio) ? 'La pestaña no está en ' + au.sitio + ': la tarjeta solo se llena ahí.' : !local && tjaSeco_(cfg) ? 'Modo seco: falta agregar la tarjeta en este aparato (Ajustes › Los 4 Fantásticos › Tarjeta de Alma). Esta vez paga Juan.' : '';
  if (!no) { c.datos.sitio = au.sitio; c.datos.usd = au.usd; c.datos.segundos = Math.floor((Number(au.hasta) - ahora) / 1000); }
  if (!no && local) c.datos.local = true;
  else if (!no) { var t = tjaMercury_(cfg); if (t.ok) c.datos.tarjeta = t.tarjeta; else no = t.error; }
  if (no) c.datos.no = no;
  return c;
}
/* Mercury Vault API: la tarjeta de agente completa (solo tarjetas de agente). Nada de la respuesta se registra. */
function tjaMercury_(cfg) {
  try {
    var r = uf_('https://vault-api.mercury.com/api/v1/cards/' + encodeURIComponent(cfg.tarjeta) + '/reveal', { headers: { Authorization: 'Bearer ' + tjaProps_().getProperty('MERCURY_TOKEN') }, muteHttpExceptions: true, followRedirects: false }, 'mercury', true);
    if (r.getResponseCode() !== 200) return { ok: false, error: 'Mercury no dio la tarjeta (' + r.getResponseCode() + '): esta vez paga Juan.' };
    var j = JSON.parse(r.getContentText()) || {}, ex = String(j.expirationDate || j.expiration || j.expiry || ''), m1 = ex.match(/^(\d{4})-(\d{1,2})/), m2 = ex.match(/^(\d{1,2})\/(\d{2,4})$/);
    var n = String(j.cardNumber || j.pan || j.number || '').replace(/\D/g, ''), cvc = String(j.cvc || j.cvv || j.securityCode || '').replace(/\D/g, '');
    var mes = Number(j.expMonth || j.expirationMonth || (m1 ? m1[2] : m2 ? m2[1] : 0)), anio = Number(j.expYear || j.expirationYear || (m1 ? m1[1] : m2 ? m2[2] : 0));
    if (anio > 0 && anio < 100) anio += 2000;
    if (!/^\d{13,19}$/.test(n) || !/^\d{3,4}$/.test(cvc) || !(mes >= 1 && mes <= 12) || !(anio >= 2024)) return { ok: false, error: 'Mercury contestó sin la tarjeta completa: esta vez paga Juan.' };
    return { ok: true, tarjeta: { numero: n, mes: mes, anio: anio, cvc: cvc } };
  } catch (x) { return { ok: false, error: 'Mercury no contestó: esta vez paga Juan.' }; }
}
/* Resultado de un paso «tarjeta»: si la app la llenó, la autorización se gasta (una compra), se cuenta y va al Libro. */
function tjaGastar_(rol, lleno) {
  if (!lleno) return;
  var au = conCandado_(function () { var g = tjaGasto_(Date.now()), x = g.aut[rol]; if (!x) return null; delete g.aut[rol]; g.dia = tjaR2_(g.dia + x.usd); g.mes = tjaR2_(g.mes + x.usd); tjaGuardaGasto_(g); return x; });
  if (au) try { libroAnotar_({ nombre: 'Alma (Tarjeta de Alma)' }, { concepto: au.que, costo: au.usd, moneda: 'USD', proveedor: au.sitio, tipo_cliente: 'otro', tipo_comision: 'gestion', comision: 0, nota: 'Tarjeta de Alma · pedido ' + au.pedido }); } catch (e) { console.error('tjaGastar_: ' + e); }
}
/* Ajustes › Los 4 Fantásticos › Tarjeta de Alma (solo el principal, por cuatroApi_): { ver } o { guardar: { dia, mes,
   tarjeta } }; lo que no viene no cambia. El id de la tarjeta vuelve solo con sus últimos 4. */
function tjaAjustes_(b) {
  var c = tjaCfg_(), x = b && typeof b.guardar === 'object' ? b.guardar : null, err = '';
  if (x) {
    var dia = x.dia == null || x.dia === '' ? c.dia : Number(x.dia), mes = x.mes == null || x.mes === '' ? c.mes : Number(x.mes), tj = x.tarjeta == null || x.tarjeta === '' ? c.tarjeta : String(x.tarjeta).trim();
    if (!(dia >= 0 && dia <= TJA_TOPE_ && mes >= 0 && mes <= TJA_TOPE_)) err = 'Los montos van de 0 a ' + TJA_TOPE_ + ' US$.';
    else if (dia > mes) err = 'El monto sin preguntar del día no puede ser mayor que el máximo mensual.';
    else if (tj && !/^[A-Za-z0-9-]{6,64}$/.test(tj)) err = 'El id de la tarjeta de Mercury: letras, números y guiones.';
    else { c = { dia: tjaR2_(dia), mes: tjaR2_(mes), tarjeta: tj }; tjaProps_().setProperty(TJA_PROP_, JSON.stringify(c)); }
  }
  var g = tjaGasto_(Date.now());
  return { ok: !err, error: err, dia: c.dia, mes: c.mes, tarjeta: c.tarjeta ? '…' + c.tarjeta.slice(-4) : '', seco: tjaSeco_(c), gasto_dia: g.dia, gasto_mes: g.mes, guardado: !!x && !err };
}
