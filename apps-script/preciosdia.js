/* ═══ PRECIOS DEL DÍA · la corrida (Juan, 29-dic-2026: «el análisis del otro día […] para todas las propiedades y que evaluáramos y
   cambiáramos precios a diario de forma inteligente») ═══
   Cada madrugada el Hub lee el calendario de todas las propiedades, las compara con su grupo y deja dentro de Alma qué cambiaría y
   por qué. Las cuentas son de preciosreglas.js (funciones puras); aquí se lee, se guarda y se muestra.
   Decisión 248 (docs/decisiones/248-precios-del-dia.md)

   · ES UN ENSAYO: este archivo NO escribe en Hospitable. Solo hace lecturas (hosp_('get', …)); no hay PUT, POST ni PATCH. El modo
     vive en la propiedad PRECIOS_DIA_MODO (apagado | ensayo | real); nace «apagado» y, mientras no exista la rebanada que escribe,
     «real» se trata como «ensayo».
   · Una lectura por propiedad y por día: la FOTO del día (ALMA_PRECIOS_FOTO). Es el «primer precio del día», lo que deja seguir si
     se acaba el tiempo, y lo que delata la deriva (un precio de noche libre que cambió sin un cambio nuestro: «la mueve otra
     herramienta o una persona»). El calendario de Hospitable no dice quién puso un precio.
   · Sin IA, sin correo, sin WhatsApp y sin notificación: el resumen lo arma el código y el reporte es un Reporte vivo
     (alma/precios.html, js/reporte-vivo-precios.js) que pinta lo que esta corrida dejó guardado.
   · Hojas privadas: CONFIG, SENALES y FACTORES solo se leen (las llena otro equipo); REGLAS nace con los valores de arranque;
     CAMBIOS y FOTO las escribe esta corrida y se recortan solas.
   Check con dobles: .github/precios-dia.js. */

var PDI_HORA_ = 5, PDI_ULTIMA_H_ = 22, PDI_TIEMPO_MS_ = 240000;
var PDI_CONFIG_ = 'ALMA_PRECIOS_CONFIG', PDI_REGLAS_ = 'ALMA_PRECIOS_REGLAS', PDI_SENALES_ = 'ALMA_PRECIOS_SENALES', PDI_FACTORES_ = 'ALMA_PRECIOS_FACTORES';
var PDI_CAMBIOS_ = 'ALMA_PRECIOS_CAMBIOS', PDI_FOTO_ = 'ALMA_PRECIOS_FOTO', PDI_RESERVAS_ = 'ALMA_PRECIOS_RESERVAS';
var PDI_REGLAS_CAB_ = ['regla', 'activa', 'parametros', 'nota'];
var PDI_CAMBIOS_CAB_ = ['ts', 'corrida', 'prop_id', 'propiedad', 'fecha', 'antes', 'despues', 'moneda', 'razon', 'modo', 'estado', 'estrategias'];
/* La foto: por propiedad y día, cada noche futura con su precio pedido, su estado (y por qué no está libre), su mínimo de noches y
   si deja llegar (columna «noches», prgNochesTexto_). precio_de = quién puso el precio hasta donde se puede saber: «dinamico» (la
   hoja dice que tiene los precios dinámicos de Hospitable), «otro» (cambió sin un cambio de aquí: otra herramienta o una persona) o
   «sin_dato» (Hospitable no lo dice y nada cambió). «motor» lo pondrá la rebanada que escribe. */
var PDI_FOTO_CAB_ = ['dia', 'prop_id', 'propiedad', 'moneda', 'desde', 'noches', 'deriva', 'primera', 'ult_reserva', 'precio_inicio', 'error', 'precio_de'];
/* Cada reserva nueva: la noche que entre dos fotos pasó de libre a reservada, cuándo se vio, a cuánto se pedía y con cuántos días. */
var PDI_RESERVAS_CAB_ = ['visto', 'foto_anterior', 'prop_id', 'propiedad', 'noche', 'precio_pedido', 'moneda', 'dias_antes', 'min_noches'];
var PDI_CAMBIOS_DIAS_ = 7, PDI_FOTO_DIAS_ = 90, PDI_RESERVAS_DIAS_ = 400, PDI_FOTO_LEE_DIAS_ = 21;   // cuánto se guarda (lo más viejo se borra en cada corrida) y cuántos días de fotos se leen
var PDI_P_ESTADO_ = 'PRECIOS_DIA_ESTADO', PDI_P_BASES_ = 'PRECIOS_DIA_BASES', PDI_P_PROPS_ = 'PRECIOS_DIA_PROPS', PDI_P_FECHAS_ = 'PRECIOS_DIA_FECHAS', PDI_P_GRUPOS_ = 'PRECIOS_DIA_GRUPOS';
var PDI_MESES_ = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], PDI_DOW_ = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
var PDI_ESTADOS_ = { sin_calendario: 'Hospitable no dio su calendario', apagada: 'Apagadas en la hoja', no_tocar: 'La hoja dice que no se tocan', sin_habitaciones: 'Sin habitaciones en la hoja',
  sin_comparables: 'Sin comparables suficientes', sin_base: 'Su grupo todavía no tiene base', sin_techo: 'Sin techo en la hoja', piso_sobre_techo: 'El piso queda sobre el techo' };

/* ── Fechas con zona (Guatemala), números y síes de la hoja ── */
function pdiHoy_(ms) { return Utilities.formatDate(new Date(ms || Date.now()), CFG.TZ, 'yyyy-MM-dd'); }
function pdiHora_(ms) { return Number(Utilities.formatDate(new Date(ms || Date.now()), CFG.TZ, 'H')); }
function pdiDia_(v) {
  if (v == null || v === '') return '';
  if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v.getTime()) ? '' : Utilities.formatDate(v, CFG.TZ, 'yyyy-MM-dd');
  var s = String(v).trim(), m = /^(\d{4}-\d\d-\d\d)/.exec(s); if (m) return m[1];
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : '';
}
function pdiNum_(v) { var n = typeof v === 'number' ? v : Number(String(v == null ? '' : v).replace(/[^\d.,-]/g, '').replace(',', '.')); return isNaN(n) ? 0 : n; }
function pdiSi_(v) { return v === true || /^(si|s|x|1|true|verdadero)$/.test(prgNorm_(v)); }

/* ── El modo y el estado ── */
function pdiProp_(k) { try { return PropertiesService.getScriptProperties().getProperty(k) || ''; } catch (e) { return ''; } }
function pdiJson_(k) { try { return JSON.parse(pdiProp_(k) || '{}') || {}; } catch (e) { return {}; } }
function pdiJsonPoner_(k, o) { var t = JSON.stringify(o); if (t.length > 8800) return false; PropertiesService.getScriptProperties().setProperty(k, t); return true; }
function pdiModo_() { var m = prgNorm_(pdiProp_('PRECIOS_DIA_MODO')); return m === 'ensayo' || m === 'real' ? 'ensayo' : 'apagado'; }
function pdiEstado_() { return pdiJson_(PDI_P_ESTADO_); }
function pdiEstadoPoner_(o) { pdiJsonPoner_(PDI_P_ESTADO_, o); }

/* ── Las hojas que solo se leen ── */
function pdiConfigFila_(r) {
  var nombre = String(r.propiedad || '').trim(), P = calpPartes_(nombre), hab = String(r.habitaciones == null ? '' : r.habitaciones).trim(), din = prgNorm_(r.precio_dinamico);
  return { id: String(r.prop_id || '').trim(), nombre: nombre, edificio: String(r.edificio || '').trim() || P.edificio, zona: P.zona, hab: hab === '' ? '' : String(pdiNum_(hab)), grupo: String(r.grupo || '').trim(),
    piso: Math.round(pdiNum_(r.piso) * 100), techo: Math.round(pdiNum_(r.techo) * 100), noTocar: pdiSi_(r.no_tocar), apagada: prgNorm_(r.modo) === 'apagado', calidad: pdiNum_(r.ajuste_calidad),
    descMax: pdiNum_(r.descuento_max), dinamico: din === 'si' ? 'si' : din === 'no' ? 'no' : '', prueba: String(r.prueba == null ? '' : r.prueba).trim().toUpperCase() };
}
/* La pestaña de las propiedades: ALMA_PRECIOS_CONFIG, u otra si la propiedad PRECIOS_DIA_HOJA_CONFIG la nombra. */
function pdiConfigHoja_() { return pdiProp_('PRECIOS_DIA_HOJA_CONFIG').trim() || PDI_CONFIG_; }
function pdiConfig_() {
  var sh = ssAlma_().getSheetByName(pdiConfigHoja_()); if (!sh) return null;
  var visto = {}, T = leerTablaHoja_(sh);
  if (T.length && !('prop_id' in T[0])) return 'sin_columna';
  return T.map(pdiConfigFila_).filter(function (p) { if (!p.id || visto[p.id]) return false; visto[p.id] = 1; return true; });
}
function pdiFactorFila_(r) {
  var o = {}; Object.keys(r || {}).forEach(function (k) { o[prgClave_(k)] = r[k]; });
  var curva = [], t = String(o.curva == null ? '' : o.curva).trim(), re = /(\d+)\s*[:=]\s*(\d+(?:[.,]\d+)?)/g, m;
  if (t.charAt(0) === '[') { try { curva = JSON.parse(t); } catch (e) { curva = []; } } else while ((m = re.exec(t))) curva.push([Number(m[1]), Number(m[2].replace(',', '.'))]);
  return { grupo: String(o.grupo == null ? '' : o.grupo).trim(), base: pdiNum_(o.base) || pdiNum_(o.basesemana), base_finde: pdiNum_(o.basefinde), ocup_semana: pdiNum_(o.ocupsemana), ocup_finde: pdiNum_(o.ocupfinde), pendiente: pdiNum_(o.pendiente), meses: PDI_MESES_.map(function (k, i) { return pdiNum_(o[k] != null && o[k] !== '' ? o[k] : o[PRG_MESES_[i]]); }),
    dow: PDI_DOW_.map(function (k) { return pdiNum_(o[k]); }), fechas: prgFechas_(o.fechas), curva: Array.isArray(curva) ? curva : [] };
}
function pdiFactores_() { return leerTablaHoja_(ssAlma_().getSheetByName(PDI_FACTORES_)).map(pdiFactorFila_).filter(function (f) { return f.grupo; }); }
function pdiSenalFila_(r) {
  return { fecha: pdiDia_(r.fecha), zona: String(r.zona == null ? '' : r.zona).trim(), fuerza: r.fuerza === '' || r.fuerza == null ? NaN : Number(r.fuerza), fuente: String(r.fuente == null ? '' : r.fuente).trim(),
    origen: String(r.origen == null ? '' : r.origen).trim().slice(0, 20), vigente_hasta: pdiDia_(r.vigente_hasta), confirmado: String(r.confirmado == null ? '' : r.confirmado).trim() };   // la nota de la fila no se lee: ninguna razón la cita
}
function pdiSenales_() { return leerTablaHoja_(ssAlma_().getSheetByName(PDI_SENALES_)).map(pdiSenalFila_).filter(function (s) { return s.fecha; }); }
/* Las reglas: si la hoja no existe, nace con los valores de arranque (para que se vean y se ajusten ahí). */
function pdiReglas_(sembrar) {
  var sh = ssAlma_().getSheetByName(PDI_REGLAS_);
  if (!sh && sembrar) {
    sh = hojaCrear_(PDI_REGLAS_, PDI_REGLAS_CAB_);
    var F = Object.keys(PRG_REGLAS_).map(function (k) { return [k, PRG_REGLAS_[k].activa ? 'si' : 'no', JSON.stringify(PRG_REGLAS_[k].p), PRG_REGLAS_[k].nota]; });
    sh.getRange(2, 1, F.length, PDI_REGLAS_CAB_.length).setValues(celdaSegura_(F));
  }
  return prgReglas_(leerTablaHoja_(sh));
}

/* ── La foto: una fila por (día, propiedad) ── */
function pdiFilas_(sh, cab) {
  var n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, cab.length).getValues().map(function (v) { var o = {}; cab.forEach(function (k, j) { o[k] = v[j]; }); return o; });
}
function pdiFotos_(hoy, derivaDias) {
  var sh = hojaCrear_(PDI_FOTO_, PDI_FOTO_CAB_), o = { sh: sh, hoy: {}, antes: {}, deriva: {} }, desde = prgSumar_(hoy, -Math.max(1, derivaDias || 7));
  /* Cada fila pesa (lleva todas las noches futuras): se leen solo las de los últimos días, que están al final de la hoja. */
  var n = sh.getLastRow(), corte = prgSumar_(hoy, -Math.max(PDI_FOTO_LEE_DIAS_, derivaDias || 0)), k = 0, filas = [];
  if (n >= 2) {
    var dias = sh.getRange(2, 1, n - 1, 1).getValues();
    while (k < dias.length && pdiDia_(dias[k][0]) && pdiDia_(dias[k][0]) < corte) k++;
    if (k < dias.length) filas = sh.getRange(2 + k, 1, dias.length - k, PDI_FOTO_CAB_.length).getValues().map(function (v) { var q = {}; PDI_FOTO_CAB_.forEach(function (c, j) { q[c] = v[j]; }); return q; });
  }
  filas.forEach(function (r) {
    var f = { dia: pdiDia_(r.dia), prop_id: String(r.prop_id), propiedad: String(r.propiedad), moneda: String(r.moneda), desde: pdiDia_(r.desde), noches: String(r.noches || ''), deriva: Number(r.deriva) || 0,
      primera: pdiDia_(r.primera), ult_reserva: pdiDia_(r.ult_reserva), precio_inicio: Number(r.precio_inicio) || 0, error: String(r.error || ''), precio_de: String(r.precio_de || '') };
    if (!f.dia || !f.prop_id || f.dia > hoy) return;
    if (f.dia === hoy) { if (!o.hoy[f.prop_id]) o.hoy[f.prop_id] = f; }
    else { var x = o.antes[f.prop_id]; if (!x || (f.noches ? (!x.noches || x.dia < f.dia) : (!x.noches && x.dia < f.dia))) o.antes[f.prop_id] = f; }   // la última con noches; si no hay, la última
    if (f.dia >= desde && f.deriva > 0) o.deriva[f.prop_id] = true;
  });
  return o;
}
function pdiPegar_(sh, cab, filas) { if (filas.length) sh.getRange(sh.getLastRow() + 1, 1, filas.length, cab.length).setValues(celdaSegura_(filas)); }
/* Borra las filas de arriba (las más viejas) con fecha anterior a «corte». Nunca deja la hoja sin filas. */
function pdiRecortar_(sh, corte) {
  var n = sh.getLastRow(); if (n < 3) return 0;
  var V = sh.getRange(2, 1, n - 1, 1).getValues(), k = 0;
  while (k < V.length - 1 && pdiDia_(V[k][0]) && pdiDia_(V[k][0]) < corte) k++;
  if (k) sh.deleteRows(2, k);
  return k;
}

/* ── Una lectura a Hospitable: el calendario de una propiedad, noche por noche y sin huecos. Solo GET. ── */
function pdiLeer_(id, desde, hasta) {
  var r = hosp_('get', '/properties/' + encodeURIComponent(id) + '/calendar?start_date=' + desde + '&end_date=' + hasta);
  if (!r || r.code !== 200) return { error: 'código ' + ((r && r.code) || 'sin respuesta'), code: (r && r.code) || 0 };
  var d = r.json && r.json.data, D = d && Array.isArray(d.days) ? d.days : Array.isArray(d) ? d : null;
  if (!D || !D.length) return { error: 'sin días' };
  var por = {}, mon = '';
  D.forEach(function (x) { var n = prgNoche_(x); if (n.f) { por[n.f] = n; if (!mon && n.mon) mon = n.mon; } });
  var N = [], total = prgDif_(desde, hasta);
  for (var i = 0; i <= total; i++) { var f = prgSumar_(desde, i), n = por[f]; N.push(n ? { f: f, e: n.e, c: n.c, m: n.m, x: n.x, q: n.q } : { f: f, e: 'B', c: 0, m: 0, x: 0, q: 'sindato' }); }
  return mon ? { noches: N, moneda: mon } : { error: 'sin moneda' };
}

/* ── La corrida: lee lo que falta (con guarda de tiempo), guarda la foto y arma el plan. No escribe en Hospitable.
   o: { ahora, seco, max }. → { estado: 'sin_config' | 'leyendo' (falta leer: se sigue en otra ejecución) | 'listo', plan, llamadas } ── */
function pdiCorrer_(o) {
  o = o || {};
  var t0 = Date.now(), hoy = pdiHoy_(o.ahora || t0), config = pdiConfig_();
  if (!config) return { ok: false, estado: 'sin_config', error: 'Falta la hoja ' + pdiConfigHoja_() + '.' };
  if (config === 'sin_columna') return { ok: false, estado: 'sin_config', error: 'La hoja ' + pdiConfigHoja_() + ' no tiene la columna prop_id: no es la de las propiedades.' };
  if (!config.length) return { ok: false, estado: 'sin_config', error: 'La hoja ' + pdiConfigHoja_() + ' no tiene propiedades.' };
  var rg = pdiReglas_(!o.seco), R = rg.reglas, dias = Math.round(prgAcotar_(Number(R.motor.p.dias_propone) || 30, 1, 180));
  R.motor.p.dias_propone = dias;
  /* La foto mira más lejos que la propuesta (dias_foto): con esas noches se mide después cuánto se vende a cada precio. Si
     Hospitable rechaza un rango tan largo (400 o 422), esa propiedad se lee otra vez con el corto y las demás van directo con el
     corto. Cualquier otro fallo no se reintenta. */
  var corto = prgSumar_(hoy, dias + 2), largo = prgSumar_(hoy, Math.max(dias + 2, Math.round(prgAcotar_(Number(R.motor.p.dias_foto) || 0, 0, 365)))), hasta = largo;
  var F = pdiFotos_(hoy, Number(R.motor.p.deriva_dias) || 7), nuevas = [], reservas = [], faltan = 0, llamadas = 0;
  var pend = config.filter(function (p) { return !F.hoy[p.id]; });
  for (var i = 0; i < pend.length; i++) {
    if (Date.now() - t0 > PDI_TIEMPO_MS_ || (o.max && llamadas >= o.max)) { faltan = pend.length - i; break; }
    var p = pend[i], a = F.antes[p.id] || null, c = pdiLeer_(p.id, hoy, hasta), fila; llamadas++;
    if (c.error && hasta > corto && (c.code === 400 || c.code === 422)) { var c2 = pdiLeer_(p.id, hoy, corto); llamadas++; if (!c2.error) { c = c2; hasta = corto; } }
    if (c.error) fila = { dia: hoy, prop_id: p.id, propiedad: p.nombre, moneda: a ? a.moneda : '', desde: hoy, noches: '', deriva: 0, primera: a ? a.primera : '', ult_reserva: a ? a.ult_reserva : '', precio_inicio: a ? a.precio_inicio : 0, error: c.error, precio_de: '' };
    else {
      var eran = a && a.noches ? prgNochesDe_(a.desde, a.noches) : [], h = prgHistoria_(a, eran, c.noches, hoy), der = prgDeriva_(eran, c.noches, null);
      fila = { dia: hoy, prop_id: p.id, propiedad: p.nombre, moneda: c.moneda, desde: hoy, noches: prgNochesTexto_(c.noches), deriva: der, primera: h.primera, ult_reserva: h.ult_reserva, precio_inicio: h.precio_inicio, error: '',
        precio_de: p.dinamico === 'si' ? 'dinamico' : der > 0 ? 'otro' : 'sin_dato' };
      prgReservasNuevas_(eran, c.noches).forEach(function (n) { reservas.push([hoy, a.dia, p.id, p.nombre, n.f, n.c / 100, c.moneda, prgDif_(hoy, n.f), n.m]); });
    }
    nuevas.push(fila); F.hoy[p.id] = fila;
  }
  pdiPegar_(F.sh, PDI_FOTO_CAB_, nuevas.map(function (f) { return PDI_FOTO_CAB_.map(function (k) { return f[k]; }); }));
  if (reservas.length) { var shR = hojaCrear_(PDI_RESERVAS_, PDI_RESERVAS_CAB_); pdiPegar_(shR, PDI_RESERVAS_CAB_, reservas); pdiRecortar_(shR, prgSumar_(hoy, -PDI_RESERVAS_DIAS_)); }
  if (faltan) return { ok: true, estado: 'leyendo', dia: hoy, propiedades: config.length, leidas: config.length - faltan, faltan: faltan, llamadas: llamadas };
  var G = pdiJson_(PDI_P_BASES_);
  var props = config.map(function (p) {
    var f = F.hoy[p.id] || {}, q = {}; Object.keys(p).forEach(function (k) { q[k] = p[k]; });
    q.mon = f.moneda || ''; q.noches = f.noches ? prgNochesDe_(f.desde, f.noches) : null; q.error = f.error || ''; q.primera = f.primera || ''; q.ult_reserva = f.ult_reserva || '';
    q.precio_inicio = Number(f.precio_inicio) || 0; q.deriva = !!F.deriva[p.id] || Number(f.deriva) > 0;
    return q;
  });
  /* primeros: vacío, porque el plan sale de la foto (el primer precio del día). aplicados: vacío, porque en ensayo nada se aplicó; lo
     llena la rebanada que escribe con lo que de verdad quedó puesto. */
  var plan = prgPlan_({ hoy: hoy, props: props, reglas: R, factores: pdiFactores_(), senales: pdiSenales_(), primeros: {}, aplicados: {}, bases: G.bases || {}, reparto: G.reparto || {} });
  plan.avisos = rg.avisos.concat(plan.avisos); plan.dias = dias;
  return { ok: true, estado: 'listo', dia: hoy, propiedades: config.length, llamadas: llamadas, plan: plan };
}

/* ── El resumen de tres renglones (lo arma el código) ── */
function pdiPorNoche_(plan) {
  return Object.keys(plan.fechas || {}).sort().map(function (m) {
    var v = 0, r = 0, ing = 0; plan.fechas[m].forEach(function (x) { v += x.vend; r += x.res; ing += x.ingreso; });
    return { moneda: m, vend: v, res: r, ingreso: ing, por_noche: v ? Math.round(ing / v) : 0, ocup: v ? Math.round(100 * r / v) : 0 };
  });
}
function pdiResumen_(plan) {
  var C = plan.conteos, n = C.noches_sube + C.noches_baja, sin = C.propiedades - (C.por_estado.ok || 0), pl = function (k, uno, varios) { return k + ' ' + (k === 1 ? uno : varios); };
  var l1 = n ? 'Ensayo de precios: cambiaría ' + pl(n, 'noche', 'noches') + ' en ' + pl(C.con_propuesta, 'propiedad', 'propiedades') + ' (' + C.noches_sube + ' suben, ' + C.noches_baja + ' bajan). Nada se escribió en Hospitable.'
    : 'Ensayo de precios: hoy no cambiaría ninguna noche (' + pl(C.noches_revisadas, 'noche libre revisada', 'noches libres revisadas') + '). Nada se escribió en Hospitable.';
  if (C.zona_plana) l1 += ' ' + pl(C.zona_plana, 'noche se queda', 'noches se quedan') + ' como ' + (C.zona_plana === 1 ? 'está' : 'están') + ' porque moverla' + (C.zona_plana === 1 ? '' : 's') + ' no cambiaría el ingreso.';
  var top = Object.keys(C.por_estado).filter(function (k) { return k !== 'ok'; }).sort(function (a, b) { return C.por_estado[b] - C.por_estado[a]; })[0];
  var l2 = (sin ? 'Sin propuesta: ' + pl(sin, 'propiedad', 'propiedades') + (top ? ' (lo más común: ' + PDI_ESTADOS_[top].toLowerCase() + ')' : '') + '. ' : 'Todas las propiedades tuvieron cuenta. ') +
    'Con precios dinámicos de Hospitable (no se pueden escribir): ' + C.dinamicas + '. Las mueve otra herramienta o una persona: ' + C.deriva + '.';
  var X = pdiPorNoche_(plan), l3 = X.length ? 'Ingreso por noche disponible, próximos ' + plan.dias + ' días: ' + X.map(function (x) { return prgMonto_(x.por_noche, x.moneda) + ' (' + x.ocup + ' % vendido)'; }).join(' · ') + '.'
    : 'Todavía no hay ingreso por noche disponible que contar.';
  return [l1, l2, l3];
}

/* ── Guardar el plan (bitácora), lo que muestra el reporte y la tarjeta «Para leer» ── */
function pdiCambiosGuardar_(plan, corrida, modo) {
  var sh = hojaCrear_(PDI_CAMBIOS_, PDI_CAMBIOS_CAB_), ts = new Date().toISOString();
  pdiPegar_(sh, PDI_CAMBIOS_CAB_, plan.cambios.map(function (c) { return [ts, corrida, c.prop_id, c.propiedad, c.fecha, c.antes / 100, c.despues / 100, c.moneda, c.razon, modo, c.estado, c.estrategias]; }));
  pdiRecortar_(sh, prgSumar_(plan.hoy, -PDI_CAMBIOS_DIAS_));
  return plan.cambios.length;
}
/* Tarjeta «Para leer», sin notificación: tipo aviso y un origen que no es «segundo_plano» (pendCrear_ solo avisa eso). */
function pdiTarjeta_(titulo, lineas) {
  var jefe = chatPrincipal_() || agPrincipal_(); if (!jefe) return false;
  return pendAvisar_(jefe, lineas.join('\n'), { origen: 'precios', push: false, clasif: { tipo: 'aviso', area: 'proposito', proyecto: 'Spacio AM', titulo: titulo, resumen: lineas[0], aviso: titulo + '.', importancia: 1, tarjeta: null, acciones: [] } });
}
/* Lo que pinta el Reporte vivo (alma/precios.html): el ingreso por noche disponible por fecha de estancia y por grupo. Va en dos
   propiedades porque cada una tiene tope; si los grupos no caben, se quedan los más grandes. */
function pdiVistaPoner_(plan) {
  var F = {}; Object.keys(plan.fechas).forEach(function (m) { F[m] = plan.fechas[m].map(function (x) { return [x.fecha, x.vend, x.res, x.ingreso]; }); });
  pdiJsonPoner_(PDI_P_FECHAS_, { dia: plan.hoy, fechas: F, reparto: plan.reparto.resumen, avisos: plan.avisos.slice(0, 6) });
  var G = plan.grupos.map(function (g) { return [g.nombre, g.unidades, g.moneda, g.base, g.base_de, g.ocup, g.por_noche, g.sube, g.baja, g.base_finde || 0]; });
  while (G.length && !pdiJsonPoner_(PDI_P_GRUPOS_, { dia: plan.hoy, grupos: G })) G.pop();
}
/* Lo que la herramienta de Alma puede contar de cada propiedad, sin leer otra vez las hojas. */
function pdiPropsPoner_(plan) {
  var L = plan.props.map(function (p) { return { n: p.nombre, e: p.estado, m: String(p.motivo || '').slice(0, 70), s: p.sube, b: p.baja, d: p.dinamico ? 1 : 0, v: p.deriva ? 1 : 0, f: p.no_es_precio ? 1 : 0 }; });
  if (!pdiJsonPoner_(PDI_P_PROPS_, { dia: plan.hoy, props: L })) pdiJsonPoner_(PDI_P_PROPS_, { dia: plan.hoy, props: L.map(function (x) { return { n: x.n, e: x.e, s: x.s, b: x.b, d: x.d, v: x.v, f: x.f }; }) });
}

/* ── Una vez al día, desde las 5:00 de Guatemala: lo cuelga aprender() ANTES de su compuerta de cupo, para poder decir que no
   corrió por cupo. El trabajo va en su propia ejecución (activador «preciosDia»). ── */
function pdiToca_(hoy, h, est, ahora, modo) {
  est = est || {};
  if (modo === 'apagado' || h < PDI_HORA_ || h > PDI_ULTIMA_H_ || est.dia === hoy) return false;
  return !(est.prog && ahora - est.prog < 50 * 60000);   // ya hay uno programado en esta hora
}
function pdiSinCupo_(hoy) {
  var est = pdiEstado_(); if (est.cupo === hoy) return false;
  est.cupo = hoy; pdiEstadoPoner_(est);
  try { pdiTarjeta_('Precios del día', ['Precios del día no corrió todavía hoy: el cupo de Google está en pausa para lo de fondo.', 'En cuanto el cupo vuelva, corre solo. No se escribió nada en Hospitable.']); } catch (e) { console.error('pdiSinCupo_: ' + e); }
  return true;
}
/* ¿Hay que programar la corrida? Lo pregunta la puerta del Hub (pdiSiToca_, preciospuerta.js): el activador solo lo puede crear el
   proyecto que recibe. Aquí se decide y se anota; allá se crea. → true solo si toca. Decisión 251 (docs/decisiones/251-precios-aparte.md) */
function pdiTocaProgramar_(ahora) {
  ahora = ahora || Date.now();
  var hoy = pdiHoy_(ahora);
  if (!pdiToca_(hoy, pdiHora_(ahora), pdiEstado_(), ahora, pdiModo_())) return false;
  if (!cupoPermite_('fondo')) { pdiSinCupo_(hoy); return false; }
  return true;
}
function pdiProgramada_(ahora) { var est = pdiEstado_(); est.prog = ahora || Date.now(); pdiEstadoPoner_(est); return true; }
/* La corrida del activador preciosDia (que vive en el Hub: preciospuerta.js). El candado es corto y solo para tomar la corrida:
   adentro no hay internet. */
function pdiCorrida_() {
  precQuitarDisparos_('preciosDia');
  cupoCanal_('Mejoras y fondo'); cupoFuncion_('preciosDia');
  var modo = pdiModo_(), ahora = Date.now(), hoy = pdiHoy_(ahora);
  if (modo === 'apagado') return { ok: true, estado: 'apagado' };
  if (pdiEstado_().dia === hoy) return { ok: true, estado: 'ya' };
  if (!cupoPermite_('fondo')) { pdiSinCupo_(hoy); return { ok: true, estado: 'cupo' }; }
  var mia = conCandado_(function () {
    var e = pdiEstado_(); if (e.dia === hoy || (e.tomado && Date.now() - e.tomado < 330000)) return false;
    e.tomado = Date.now(); if (e.leyendo !== hoy) { e.leyendo = hoy; e.llamadas = 0; } pdiEstadoPoner_(e); return true;
  }, { espera: 5000, ocupado: false });
  if (!mia) return { ok: true, estado: 'ocupado' };
  var r; try { r = pdiCorrer_({ ahora: ahora }); } catch (e) { r = { ok: false, estado: 'error', error: 'La corrida falló: ' + String((e && e.message) || e).slice(0, 160) }; }
  var est = pdiEstado_(); est.tomado = 0; est.llamadas = (est.llamadas || 0) + (r.llamadas || 0);
  if (r.estado === 'leyendo') {
    est.leidas = r.leidas; est.faltan = r.faltan; est.prog = Date.now(); pdiEstadoPoner_(est);
    try { precProgramar_('preciosDia'); } catch (e) { console.error('preciosDia: ' + e); }
    return { ok: true, estado: 'leyendo', leidas: r.leidas, faltan: r.faltan };
  }
  if (!r.ok) {
    pdiEstadoPoner_({ dia: hoy, fase: 'error', error: r.error, prog: 0, tomado: 0, llamadas: est.llamadas, fin: new Date().toISOString() });
    try { pdiTarjeta_('Precios del día', ['Precios del día no pudo correr hoy. ' + r.error, 'No se escribió nada en Hospitable.']); } catch (e) { console.error('preciosDia: ' + e); }
    return { ok: false, estado: r.estado };
  }
  var plan = r.plan, corrida = 'pd' + hoy.replace(/-/g, '') + '-' + Utilities.formatDate(new Date(), CFG.TZ, 'HHmm'), lineas = pdiResumen_(plan);
  pdiCambiosGuardar_(plan, corrida, modo);
  pdiRecortar_(hojaCrear_(PDI_FOTO_, PDI_FOTO_CAB_), prgSumar_(hoy, -PDI_FOTO_DIAS_));
  pdiJsonPoner_(PDI_P_BASES_, { bases: plan.bases, reparto: plan.reparto.mapa });
  pdiPropsPoner_(plan);
  try { pdiVistaPoner_(plan); } catch (e) { console.error('preciosDia vista: ' + e); }
  pdiEstadoPoner_({ dia: hoy, fase: 'listo', corrida: corrida, modo: modo, prog: 0, tomado: 0, llamadas: est.llamadas, fin: new Date().toISOString(), conteos: plan.conteos, resumen: lineas });
  try { pdiTarjeta_('Precios del día', lineas.concat(['El detalle está en Centro de mando › Reportes › Precios del día.'])); } catch (e) { console.error('preciosDia tarjeta: ' + e); }
  return { ok: true, estado: 'listo', corrida: corrida, cambios: plan.cambios.length };
}

/* ── Los robots: solo conteos y porcentajes, nunca montos ni nombres ── */
function pdiRobotSeco_(body) {
  var r; try { r = pdiCorrer_({ seco: true, max: Math.max(0, Math.min(100, Number(body && body.max) || 0)) }); } catch (e) { return { ok: false, error: 'La corrida en seco falló: ' + String((e && e.message) || e).slice(0, 160) }; }
  if (!r.ok) return { ok: false, estado: r.estado, error: r.error };
  if (r.estado === 'leyendo') return { ok: true, seco: true, modo: pdiModo_(), estado: 'leyendo', dia: r.dia, propiedades: r.propiedades, leidas: r.leidas, faltan: r.faltan, lecturas_hospitable: r.llamadas, escrituras_hospitable: 0, sigue: 'Repite la llamada para seguir leyendo.' };
  return { ok: true, seco: true, modo: pdiModo_(), estado: 'listo', dia: r.dia, propiedades: r.propiedades, lecturas_hospitable: r.llamadas, escrituras_hospitable: 0, conteos: r.plan.conteos, avisos: r.plan.avisos.length,
    reparto: r.plan.reparto.resumen, guardado: 'Solo la foto del día y las reservas nuevas que se ven en ella. Ni bitácora de cambios, ni reporte, ni tarjeta.' };
}
function pdiRobotEstado_() {
  var est = pdiEstado_(), hoy = pdiHoy_(), ss = ssAlma_(), filas = function (n) { var sh = ss.getSheetByName(n); return sh ? Math.max(0, sh.getLastRow() - 1) : -1; };
  return { ok: true, modo: pdiModo_(), hoy: hoy, dia: est.dia || '', fase: est.fase || (est.leyendo === hoy ? 'leyendo' : ''), corrio_hoy: est.dia === hoy && est.fase === 'listo', cupo_en_pausa: est.cupo === hoy && est.dia !== hoy,
    fallo: est.fase === 'error', corrida: est.corrida || '', fin: est.fin || '', lecturas_hospitable: est.llamadas || 0, escrituras_hospitable: 0, leidas: est.leidas || 0, faltan: est.faltan || 0, conteos: est.conteos || null,
    hojas: { config: filas(pdiConfigHoja_()), reglas: filas(PDI_REGLAS_), senales: filas(PDI_SENALES_), factores: filas(PDI_FACTORES_), cambios: filas(PDI_CAMBIOS_), foto: filas(PDI_FOTO_), reservas: filas(PDI_RESERVAS_) } };
}

/* ── La herramienta de lectura de Alma: por precio_por_noche con que = «ensayo» (agente.js). Solo el administrador principal. ── */
function pdiHerramienta_(adm, inp) {
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Los precios del día solo los ve el administrador principal.' };
  var o = pdiDice_(), est = pdiEstado_(), q = prgClave_(inp && inp.propiedad); if (!q) return o;
  var G = pdiJson_(PDI_P_PROPS_), L = (G.props || []).filter(function (p) { return prgClave_(p.n).indexOf(q) >= 0; }).slice(0, 5);
  if (!L.length) { o.propiedades = []; o.aviso_propiedad = 'No encontré esa propiedad en la última corrida.'; return o; }
  var F = pdiCambiosDe_(est.corrida);
  o.propiedades = L.map(function (p) {
    return { propiedad: p.n, estado: p.e === 'ok' ? 'con cuenta' : (PDI_ESTADOS_[p.e] || p.e), motivo: p.m || '', suben: p.s, bajan: p.b,
      precio_dinamico_hospitable: p.d ? 'sí: no se puede escribir mientras lo tenga encendido' : 'no', la_mueve_otra_herramienta_o_persona: !!p.v, no_es_el_precio: !!p.f,
      cambios: F.filter(function (r) { return r[1] === p.n; }).slice(0, 12).map(function (r) { return { fecha: r[0], antes: r[2], despues: r[3], moneda: r[4], razon: r[5] }; }) };
  });
  return o;
}
/* Los cambios de una corrida, como los guarda la bitácora: [fecha, propiedad, antes, después, moneda, razón, estado]. */
function pdiCambiosDe_(corrida) {
  var sh = ssAlma_().getSheetByName(PDI_CAMBIOS_); if (!sh || !corrida) return [];
  return pdiFilas_(sh, PDI_CAMBIOS_CAB_).filter(function (r) { return String(r.corrida) === corrida; }).map(function (r) { return [pdiDia_(r.fecha), String(r.propiedad), Number(r.antes) || 0, Number(r.despues) || 0, String(r.moneda), String(r.razon), String(r.estado)]; });
}
/* El Reporte vivo (alma/precios.html, acción preciosVivo): lo que guardó la última corrida. Solo el administrador principal. */
function pdiVivoApi_(ses) {
  if (!paraClaudePrincipalSes_(ses)) return { ok: false, error: 'Solo el administrador principal ve este reporte.' };
  var o = pdiDice_(), est = pdiEstado_(), V = pdiJson_(PDI_P_FECHAS_);
  o.fechas = V.fechas || {}; o.reparto = V.reparto || null; o.avisos = V.avisos || []; o.grupos = pdiJson_(PDI_P_GRUPOS_).grupos || []; o.props = pdiJson_(PDI_P_PROPS_).props || [];
  o.lecturas = est.llamadas || 0; o.cambios = pdiCambiosDe_(est.corrida).slice(0, 2500);
  return o;
}
/* Cómo va, en palabras: lo mismo para la herramienta y para el reporte. */
function pdiDice_() {
  var modo = pdiModo_(), est = pdiEstado_(), hoy = pdiHoy_(), o = { ok: true, modo: modo, dia: est.dia || '', corrio_hoy: est.dia === hoy && est.fase === 'listo', resumen: est.resumen || [], conteos: est.conteos || null,
    nota: 'Es un ensayo: dice qué cambiaría y por qué. Nada se escribe en Hospitable.', reporte: 'Centro de mando › Reportes › Precios del día' };
  if (modo === 'apagado') o.aviso = 'Precios del día está apagado.';
  else if (est.dia === hoy && est.fase === 'error') o.aviso = 'Hoy no pudo correr. ' + (est.error || '');
  else if (est.cupo === hoy && est.dia !== hoy) o.aviso = 'Hoy todavía no corrió: el cupo de Google está en pausa para lo de fondo.';
  else if (est.dia !== hoy) o.aviso = est.dia ? 'Hoy todavía no corrió; lo último es del ' + est.dia + '.' : 'Todavía no ha corrido ninguna vez.';
  return o;
}
