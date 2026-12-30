/* ═══ Tarjeta de Alma (Decisión 071 (docs/decisiones/071-tarjeta-de-alma.md); specs/2026-12-16-tarjeta-alma) ═══
   La tarjeta de agente de Mercury paga lo que el dueño le encargó a Alma (Juan, 16-dic-2026):
   · El dueño fija en Ajustes › Tú › Tarjeta hasta cuánto prepara Alma al día sin preguntar y su máximo mensual; viven
     en la propiedad TARJETA_ALMA, nunca en el repo. El máximo mensual nunca se pasa, ni con su sí.
   · Sin preguntar solo paga lo que pertenece a una tarea que el dueño le asignó: un pedido de Los 4 en curso que él pidió
     (nunca una prueba del robot), cuyas palabras piden comprar algo, y la compra nombra algo de ese pedido. Sin tarea
     que la respalde, «Aprobar compra» aunque sea de US$1: Alma nunca gasta por iniciativa propia.
   · Arriba del monto sin preguntar del día, siempre «Aprobar compra» (un toque del dueño).
   · Número, vencimiento y CVC: el Hub los pide a Mercury (Vault API) solo al entregar el paso «tarjeta» a la pestaña de
     la app, y van solo en esa entrega. Nunca pasan por el modelo, el estado, la bitácora, ALMA_LOG ni el registro.
   · Una autorización = una compra (un sitio, un monto en dólares, 15 min). Se gasta y se cuenta AL ENTREGARLA a la app, con
     su id, dentro del candado; vuelve solo si la app contesta que no escribió nada (no_escrito). Un resultado perdido no la devuelve.
   · La tarjeta del dueño en su iPhone (Juan, 22-dic-2026): si el aparato dice en su latido que tiene una, la entrega lleva
     solo { local: true } y la compra autorizada (id, sitio, monto, segundos); la app usa la suya después del toque en «Llenar» y de Face ID. El Hub
     nunca la recibe ni la guarda, y no le pide nada a Mercury. Con ella Alma SOLO LLENA: nunca toca Pagar (Juan ve el total
     y lo toca él), así que esa compra no se anota en el Libro ni se dice «pagada».
   · Sin tarjeta en el aparato y sin MERCURY_TOKEN o sin el id de la tarjeta: modo seco (decide, autoriza y cuenta; no pide la tarjeta ni llena). ═══ */
var TJA_PROP_ = 'TARJETA_ALMA', TJA_GASTO_ = 'TARJETA_ALMA_GASTO', TJA_AUT_MS_ = 15 * 60000, TJA_MIN_MS_ = 60000, TJA_TOPE_ = 5000, TJA_NO_ = 'tja_no_';
var TJA_DIJO_NO_ = 'Juan dijo que no a la compra: no compres y entrega lo que tienes.';
var TJA_COMPRA_ = /(^|[^a-z])(compr|pid|pedir|pag|reserv|orden|encarg|consig)/, TJA_NO_COMPRA_ = /(sin|no) (pag|compr)/;
function tjaProps_() { return PropertiesService.getScriptProperties(); }
function tjaLee_(k) { try { return JSON.parse(tjaProps_().getProperty(k) || '{}') || {}; } catch (e) { return {}; } }
function tjaCfg_() { var c = tjaLee_(TJA_PROP_); return { dia: Number(c.dia) || 0, mes: Number(c.mes) || 0, tarjeta: String(c.tarjeta || '') }; }
function tjaSeco_(c) { var t = ''; try { t = String(tjaProps_().getProperty('MERCURY_TOKEN') || ''); } catch (e) {} return !t || !c.tarjeta; }
function tjaR2_(n) { return Math.round((Number(n) || 0) * 100) / 100; }
function tjaSitio_(s) { return String(s || '').trim().toLowerCase().replace(/^https?:\/\//, '').split(/[\/?#:]/)[0].replace(/^www\./, ''); }
/* Una terminación que comparten todos (com.gt, co.uk) o un alojamiento con páginas de cualquiera (myshopify.com) no es un
   sitio: ahí se declara la tienda completa (mitienda.myshopify.com). La misma lista, en alma-app TarjetaReglas.compartidos. */
var TJA_COMPARTIDOS_ = ['myshopify.com', 'shopify.com', 'web.app', 'firebaseapp.com', 'github.io', 'gitlab.io', 'vercel.app', 'netlify.app', 'pages.dev', 'workers.dev', 'herokuapp.com', 'onrender.com', 'fly.dev', 'railway.app', 'replit.app', 'repl.co', 'glitch.me', 'surge.sh', 'azurewebsites.net', 'cloudfront.net', 'amazonaws.com', 'appspot.com', 'run.app', 'blogspot.com', 'wordpress.com', 'wixsite.com', 'weebly.com', 'webflow.io', 'square.site', 'squarespace.com', 'godaddysites.com', 'carrd.co', 'bigcartel.com', 'mybigcommerce.com', 'ngrok.io', 'ngrok-free.app', 'framer.website', 'lovable.app'];
/* Con un país al final (dos letras), dos etiquetas valen solo si la primera tiene 4 letras o más y no es una terminación
   conocida: «tienda.com.gt» sí, «or.jp» no. Una marca de 3 letras en un país (kfc.gt) la paga Juan. En .us, lo que cuelga de un
   estado (k12.ca.us) nunca. La misma regla y los mismos casos, en alma-app (TarjetaReglas.sitioSirve). */
var TJA_TERMINA_ = /^([a-z0-9-]{1,3}|info|name|firm|shop|store|gouv|govt|asso|school|coop|mobi|aero|arts|press|ecom|indie|blogspot)\.[a-z]{2}$|(^|\.)[a-z]{2}\.us$|^blogspot\.com\.[a-z]{2}$/;
var TJA_TERMINA_COM_ = /^((ae|br|cn|co|de|eu|gb|gr|hu|jpn|kr|mex|no|qc|ru|sa|se|uk|us|uy|za)\.com|(gb|hu|in|jp|se|uk)\.net|(ae|us)\.org)$/;
function tjaSitioVale_(s) { return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(s) && !TJA_TERMINA_.test(s) && !TJA_TERMINA_COM_.test(s) && TJA_COMPARTIDOS_.indexOf(s) < 0; }
function tjaEnSitio_(url, sitio) { var h = tjaSitio_(url); return tjaSitioVale_(String(sitio || '')) && (h === sitio || h.slice(-sitio.length - 1) === '.' + sitio); }
/* Lo que se paga, solo si el total está en dólares: el Hub no tiene una tasa propia y no le cree al agente una conversión (el
   monto_usd que diga nunca cuenta). «$» solo no dice de qué país es. 0 = no se puede contar: la paga Juan. */
function tjaUsd_(p) { p = p || {}; var m = /^\s*(USD|US\$)\s*$/i.test(String(p.moneda || '')) ? Number(p.monto) : 0; return m > 0 && m <= TJA_TOPE_ ? tjaR2_(m) : 0; }
/* El gasto de hoy y del mes (zona del Hub; al cambiar vuelve a 0), res: lo autorizado que todavía no se entregó, y ent: lo
   entregado hoy por paso (ya contado). */
function tjaGasto_(ahora) {
  var g = tjaLee_(TJA_GASTO_), d = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd');
  if (g.d !== d) { g.dia = 0; g.d = d; }
  if (g.m !== d.slice(0, 7)) { g.mes = 0; g.m = d.slice(0, 7); }
  g.dia = tjaR2_(g.dia); g.mes = tjaR2_(g.mes); g.aut = g.aut || {}; g.ent = g.ent || {}; g.no = g.no || {}; g.res = 0;
  Object.keys(g.no).forEach(function (k) { if (!(ahora - Number(g.no[k]) < 30 * 86400000)) delete g.no[k]; });
  Object.keys(g.ent).forEach(function (k) { if (!(ahora - Number(g.ent[k].te) < 86400000)) delete g.ent[k]; });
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
/* La compra autorizada de ese rol, solo para un paso del mismo pedido (el pedido del paso lo pone el Hub). La única puerta: la
   miran quien acepta el paso (sesValidarPaso_) y quien lo entrega (tjaEntrega_). */
function tjaAutDe_(g, rol, pedido) { var au = g.aut[rol], p = String(pedido || ''); return au && p && String(au.pedido || '') === p ? au : null; }
/* Un pedido cerró, o Los 4 se apagaron (cuatroCon_, con el candado de Los 4; antes: los que vivían al empezar; apago: estaban
   encendidos y ya no): su autorización (al apagar, todas) se borra y lo que ya se entregó no la trae de vuelta. */
function tjaCierra_(e, antes, apago) {
  var ya = antes.filter(function (id) { return !cuatroVivo_(cuatroPedido_(e, id)); }); if (!ya.length && !apago) return;
  var g = tjaGasto_(Date.now()), n = 0, suyo = function (au) { return !!apago || ya.indexOf(String((au || {}).pedido || '')) >= 0; };
  Object.keys(g.aut).forEach(function (k) { if (suyo(g.aut[k])) { delete g.aut[k]; n++; } });
  Object.keys(g.ent).forEach(function (k) { if (!g.ent[k].cerrado && suyo(g.ent[k].au)) { g.ent[k].cerrado = 1; n++; } });
  if (n) tjaGuardaGasto_(g);
}
/* Juan dijo que no a una compra de este pedido, o dos veces no contestó: desde ahí ninguna compra suya va sola, siempre
   «Aprobar compra». Queda en el gasto (g.no) y en la caché, por si el candado estaba ocupado. */
function tjaNo_(pedido) {
  var p = String(pedido || ''); if (!p) return;
  try { CacheService.getScriptCache().put(TJA_NO_ + p, '1', 21600); } catch (e) {}
  try { conCandado_(function () { var g = tjaGasto_(Date.now()); if (!g.no[p]) { g.no[p] = Date.now(); tjaGuardaGasto_(g); } }); } catch (e) { console.error('tjaNo_: queda solo en la caché: ' + e); }
}
function tjaDijoNo_(g, pedido) {
  var p = String(pedido || ''); if (g.no[p]) return true;
  try { return !!p && CacheService.getScriptCache().get(TJA_NO_ + p) === '1'; } catch (e) { return false; }
}
/* El Navegador llegó al pago (cuatrolanzar llegue_al_pago, con el candado de Los 4). Con 'sola' deja la autorización. */
function tjaAlPago_(e, ahora, rol, pago) {
  if (String(pago.que || '').trim().length < 3 || !tjaSitioVale_(tjaSitio_(pago.sitio))) return { error: 'Falta qué se paga y el sitio completo (ej. ubereats.com; en un alojamiento compartido, la tienda: mitienda.myshopify.com).' };
  var cfg = tjaCfg_(), usd = tjaUsd_(pago), a = e.agentes[rol], ped = cuatroPedido_(e, a && a.pedido), t = tjaTarea_(ped, a, pago.que);
  return conCandado_(function () {
    var g = tjaGasto_(ahora); if (t.ok && tjaDijoNo_(g, ped.id)) t = { ok: false, motivo: 'ya hubo un no a una compra de este pedido' };
    var como = tjaDecidir_(cfg, g, usd, t, false);
    if (como === 'sola') tjaAutPoner_(g, ahora, rol, pago, usd, ped.id);
    return { como: como, usd: usd, motivo: como === 'no' ? (!(cfg.mes > 0) ? 'la Tarjeta de Alma no está configurada' : !usd ? 'el total no está en dólares y el Hub no convierte' : 'pasa el máximo mensual de la Tarjeta de Alma')
      : como === 'pide_si' ? (t.ok ? 'pasa el monto sin preguntar de hoy' : t.motivo) : '' };
  });
}
/* El sí o el no del dueño a «Aprobar compra» (la app: sesiones op 'compra'). El máximo mensual se vuelve a mirar aquí. */
function tjaCompra_(rol, si) {
  var ce = sesCuatroEstado_(), a = ce && ce.agentes ? ce.agentes[rol] : null, esp = a && a.estado === 'durmiendo' && a.espera && a.espera.que === 'pago' ? a.espera : null;
  if (!esp || !esp.pago) return { ok: false, error: 'Ese agente no espera una compra.' };
  if (si && esp.pago.tarjeta !== true) return { ok: false, error: 'Esa compra la pagas tú: no va con la Tarjeta de Alma.' };
  if (si) {
    var r = conCandado_(function () {
      var ahora = Date.now(), g = tjaGasto_(ahora), cfg = tjaCfg_(), usd = tjaUsd_(esp.pago);
      if (tjaDecidir_(cfg, g, usd, null, true) !== 'sola') return { ok: false, error: !(cfg.mes > 0) ? 'La Tarjeta de Alma no está configurada (Ajustes › Tú › Tarjeta).' : !usd ? 'Esa compra no está en dólares: págala tú.' : 'Esa compra pasa el máximo mensual de la Tarjeta de Alma: ni con tu sí. Págala tú.' };
      tjaAutPoner_(g, ahora, rol, esp.pago, usd, a.pedido); return { ok: true };
    });
    if (!r.ok) return r;
  } else tjaNo_(a.pedido);
  var w = sesDespertar_('pago', esp.ref, { pagado: false, tarjeta: !!si, nota: si ? 'Juan dijo sí: usa la Tarjeta de Alma (pestana accion tarjeta; pagar true si el botón de pago es claro; con la tarjeta de su teléfono solo se llena y Juan toca Pagar). Vale una vez, ' + TJA_AUT_MS_ / 60000 + ' min, solo en ' + tjaSitio_(esp.pago.sitio) + '.' : TJA_DIJO_NO_ });
  return { ok: true, si: !!si, despierto: !!(w && w.ok) };
}
/* Al entregar un paso «tarjeta» (sesOp_ latido, fuera del candado de sesiones): con la autorización vigente de ese rol y de ese pedido, 60 s
   o más por delante y su pestaña en el sitio autorizado, la autorización se gasta y se cuenta AQUÍ, dentro del candado, y esta
   copia del paso lleva su id, la compra (sitio, monto y los segundos que le quedan) y { local: true } si el aparato tiene su
   tarjeta (local); si no, la de Mercury, SOLO aquí. Con local nunca lleva pagar: Juan toca el botón. Un paso ya entregado no
   se entrega otra vez. Si no se puede, va con el motivo (la app contesta que no, sin tocar la página). */
function tjaEntrega_(o, url, safari, local) {
  if (o.accion !== 'tarjeta') return o;
  var c = JSON.parse(JSON.stringify(o)), cfg = tjaCfg_();
  c.datos = {};
  var r = conCandado_(function () {
    var ahora = Date.now(), g = tjaGasto_(ahora), au = tjaAutDe_(g, o.rol, o.pedido), no = safari ? 'El Safari no llena tarjetas: solo la pestaña de la app.'
      : g.ent[o.id] ? 'Esa compra ya se entregó a la pestaña y no se repite: puede que la tarjeta ya esté puesta. Que Juan mire la pestaña.' : !au ? 'No hay una compra autorizada vigente: vuelve a llegue_al_pago.'
      : !tjaEnSitio_(url, au.sitio) ? 'La pestaña no está en ' + au.sitio + ': la tarjeta solo se llena ahí.' : Number(au.hasta) - ahora < TJA_MIN_MS_ ? 'A la compra autorizada le queda menos de un minuto: vuelve a llegue_al_pago.'
      : !local && tjaSeco_(cfg) ? 'Modo seco: en este aparato la tarjeta falta o venció (Ajustes › Tú › Tarjeta). Esta vez paga Juan.' : '';
    if (no) return { no: no };
    delete g.aut[o.rol]; g.dia = tjaR2_(g.dia + au.usd); g.mes = tjaR2_(g.mes + au.usd);
    g.ent[o.id] = { rol: o.rol, te: ahora, d: g.d, m: g.m, local: !!local, au: au }; tjaGuardaGasto_(g);
    return { au: au, segundos: Math.floor((Number(au.hasta) - ahora) / 1000) };
  }, { ocupado: { no: 'El Hub estaba ocupado y no se entregó nada: pide otra vez el paso tarjeta.' } });
  if (r.no) { c.datos.no = r.no; return c; }
  c.datos = { aut: r.au.id, sitio: r.au.sitio, usd: r.au.usd, monto: r.au.usd, moneda: 'USD', segundos: r.segundos, pagar: !local && (o.datos || {}).pagar === true };
  if (local) { c.datos.local = true; return c; }
  var t = tjaMercury_(cfg);
  if (t.ok) c.datos.tarjeta = t.tarjeta; else { tjaDevolver_(o.id); c.datos = { no: t.error }; }
  return c;
}
/* Nada se escribió (Mercury no dio la tarjeta o la app lo dijo con no_escrito): la compra se descuenta y la autorización
   vuelve con su mismo id, por el tiempo que le quede. No vuelve si su pedido ya cerró, si Juan dijo que no (como: 'no') ni la
   segunda vez que no contesta (como: 'callo'; la primera queda anotada en ella). Única puerta de vuelta. Con el candado ocupado se queda contada y sigue:
   nunca corta el resultado del paso, que es lo que despierta al agente. */
function tjaDevolver_(paso, como) {
  try { conCandado_(function () {
    var g = tjaGasto_(Date.now()), x = g.ent[paso]; if (!x) return;
    delete g.ent[paso];
    if (x.d === g.d) g.dia = Math.max(0, tjaR2_(g.dia - x.au.usd));
    if (x.m === g.m) g.mes = Math.max(0, tjaR2_(g.mes - x.au.usd));
    var vuelve = !x.cerrado && como !== 'no' && !(como === 'callo' && x.au.callo);
    if (como === 'callo') x.au.callo = 1;
    if (vuelve && !g.aut[x.rol]) g.aut[x.rol] = x.au;
    tjaGuardaGasto_(g);
  }); } catch (e) { console.error('tjaDevolver_: no se devolvió una compra y queda contada: ' + e); }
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
/* Resultado de un paso «tarjeta» (r: lo que contestó la app; dato: lo que verá el agente; null: llegó tarde). Ya se contó
   al entregar: aquí solo vuelve si la app dice que no escribió nada, y lo que llenó Mercury va al Libro. Nunca dice «pagada» si
   solo se llenó. juan_no: Juan tocó «No» en la hoja; no_contesto: nadie la tocó a tiempo. Tarde, solo cuenta el no de Juan. */
function tjaResultado_(r, dato) {
  var id = String((r || {}).id || ''), x = tjaGasto_(Date.now()).ent[id];
  if (!x) return;
  if (r.juan_no === true && r.ok !== true) {
    tjaNo_(x.au.pedido); if (dato === null) return;
    if (dato) { dato.ok = false; dato.error = TJA_DIJO_NO_; }
    return tjaDevolver_(id, 'no');
  }
  if (dato === null) return;
  if (r.no_escrito === true && r.ok !== true) {
    if (r.no_contesto === true && x.au.callo) tjaNo_(x.au.pedido);
    return tjaDevolver_(id, r.no_contesto === true ? 'callo' : '');
  }
  if (!dato || !dato.ok) return;
  dato.cambio = !x.local && r.pago_tocado === true ? 'La tarjeta quedó puesta y se tocó el botón de pago. Comprueba que la compra se confirmó antes de decir que está pagada.'
    : 'La tarjeta quedó puesta, pero la compra NO está pagada: Juan mira el total y toca Pagar en la pestaña. No la des por pagada.';
  if (x.local) return;
  var au = x.au;
  try { libroAnotar_({ nombre: 'Alma (Tarjeta de Alma)' }, { concepto: au.que, costo: au.usd, moneda: 'USD', proveedor: au.sitio, tipo_cliente: 'otro', tipo_comision: 'gestion', comision: 0, nota: 'Tarjeta de Alma · pedido ' + au.pedido }); } catch (e) { console.error('tjaResultado_: ' + e); }
}
/* Ajustes › Tú › Tarjeta (y la sección de Mercury en Los 4 Fantásticos; solo el principal, por cuatroApi_): { ver } o { guardar: { dia, mes,
   tarjeta } }; lo que no viene no cambia. El id de la tarjeta vuelve solo con sus últimos 4. */
function tjaAjustes_(b) {
  var c = tjaCfg_(), x = b && typeof b.guardar === 'object' ? b.guardar : null, err = '';
  if (x) {
    var dia = x.dia == null || x.dia === '' ? c.dia : Number(x.dia), mes = x.mes == null || x.mes === '' ? c.mes : Number(x.mes), tj = x.tarjeta == null || x.tarjeta === '' ? c.tarjeta : String(x.tarjeta).trim();
    if (!(dia >= 0 && dia <= TJA_TOPE_ && mes >= 0 && mes <= TJA_TOPE_)) err = 'Los montos van de 0 a ' + TJA_TOPE_ + ' US$.';
    else if (dia > mes) err = 'Lo de un día no puede ser mayor que el máximo del mes.';
    else if (tj && !/^[A-Za-z0-9-]{6,64}$/.test(tj)) err = 'El id de la tarjeta de Mercury: letras, números y guiones.';
    else { c = { dia: tjaR2_(dia), mes: tjaR2_(mes), tarjeta: tj }; tjaProps_().setProperty(TJA_PROP_, JSON.stringify(c)); }
  }
  var g = tjaGasto_(Date.now());
  return { ok: !err, error: err, dia: c.dia, mes: c.mes, tarjeta: c.tarjeta ? '…' + c.tarjeta.slice(-4) : '', seco: tjaSeco_(c), gasto_dia: g.dia, gasto_mes: g.mes, guardado: !!x && !err };
}
