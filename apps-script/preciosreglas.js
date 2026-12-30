/* ═══ PRECIOS DEL DÍA · las reglas (Juan, 29-dic-2026: «el análisis del otro día […] para todas las propiedades y que evaluáramos y
   cambiáramos precios a diario de forma inteligente»; «Usemos las mejores estrategias de pricing»; «ver aumento de demanda antes») ═══
   Solo funciones puras: no leen hojas, no llaman a Hospitable y no escriben nada. Quien lee y guarda es preciosdia.js.
   Para juntar las señales de varias fuentes usa la regla de preciossenales.js (pseCombinar_, también pura): una sola regla.
   Decisión 248 (docs/decisiones/248-precios-del-dia.md)

   El precio de una noche libre sale de una PILA de estrategias, no de una sola regla. Cada estrategia es una función que recibe el
   contexto de (propiedad, fecha) y devuelve { factor, razon } o nada. El motor (prgPrecio_) las aplica en este orden:

     base (la de entre semana o la de viernes y sábado) × prueba × temporada × día de la semana × demanda externa × anticipación
          × (ritmo × escasez, con su tope conjunto)
          × UN solo descuento (el mayor entre último minuto, noche huérfana y anuncio frío; nunca sumados; ninguno en fecha con evento)
     → piso y techo → paso del día contra el primer precio del día → redondeo al entero → zona plana (si el ingreso estimado casi no
       cambia entre el precio de hoy y el propuesto, no se mueve)

   · La base es del GRUPO (mismo edificio y mismas habitaciones; con menos comparables de los que pide el motor, misma zona y
     habitaciones) y cada propiedad guarda su diferencia fija por calidad. Sale de la hoja o, si no, de lo ya vendido y de la primera
     foto; nunca de lo que piden hoy las demás: así ninguna baja porque bajó su vecina. Viernes y sábado tienen su propia base
     cuando la hoja la trae o lo vendido alcanza: se llenan distinto que entre semana, y eso pesa más que cualquier ajuste.
   · Unidades iguales del mismo edificio llevan el mismo nivel: bajar una sola le quita reservas a sus vecinas, así que el anuncio
     frío no baja a una que tiene gemelas y lo que se mide es el ingreso del grupo, no el de la unidad.
   · Lo bloqueado no cuenta como vendido ni como disponible. Solo se compara en la misma moneda.
   · Cada estrategia se prende, se apaga y se ajusta en la hoja ALMA_PRECIOS_REGLAS; aquí viven solo los valores de arranque.
   Check con dobles: .github/precios-dia.js. */

var PRG_ORDEN_ = ['base', 'prueba', 'temporada', 'dia_semana', 'demanda_externa', 'anticipacion', 'ritmo', 'escasez', 'ultimo_minuto', 'noche_huerfana', 'anuncio_frio', 'redondeo', 'zona_plana'];
var PRG_DESCUENTOS_ = ['ultimo_minuto', 'noche_huerfana', 'anuncio_frio'];
var PRG_MESES_ = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
var PRG_DIAS_ = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
/* El tope absoluto del paso del día. Vive aquí y no en la hoja: tope_dia_pct de la hoja solo puede bajarlo. */
var PRG_TOPE_DIA_MAX_ = 15;
/* De qué clase es una señal, por el origen que trae su fila. */
var PRG_SENAL_CLASE_ = { feriado: 'de un feriado', propia: 'de las reservas del Hub', evento: 'de un evento', mercado: 'del mercado', manual: 'anotada a mano' };
/* Los valores de arranque. «motor» no es una estrategia: son los números del motor (cuántos días propone, el paso del día, cuántos
   comparables hacen un grupo). La hoja manda: una fila con el mismo nombre cambia «activa» y solo los parámetros que traiga. */
var PRG_REGLAS_ = {
  motor: { activa: true, nota: 'Los números del motor. No se apaga.',
    p: { dias_propone: 30, dias_foto: 180, paso_dia_pct: 8, tope_dia_pct: 15, comparables_min: 3, cambio_min_pct: 2, tope_demanda_sube_pct: 30, tope_demanda_baja_pct: 20, deriva_dias: 7,
      fin_de_semana: [4, 5] } },   // paso_dia_pct: lo que se mueve en un día; tope_dia_pct: su máximo, que nunca pasa de PRG_TOPE_DIA_MAX_. fin_de_semana: 4 = viernes, 5 = sábado
  base: { activa: true, nota: 'El precio de un día normal del grupo, por la diferencia de calidad de cada propiedad. Sin base no hay propuesta.',
    p: { min_vendidas: 5, quieta_dias: 14, piso_pct: 70 } },
  prueba: { activa: false, nota: 'Prueba por edificios completos (columna «prueba» de la hoja de propiedades: A o B). Cada brazo lleva su factor y se cruzan cada «cada_dias» noches de estancia desde «desde». Apagada de arranque.',
    p: { a_pct: -12, b_pct: 12, cada_dias: 14, desde: '' } },
  temporada: { activa: true, nota: 'Factor del mes y de las fechas especiales del grupo (hoja ALMA_PRECIOS_FACTORES).', p: { min: 0.8, max: 1.6 } },
  dia_semana: { activa: true, nota: 'Factor del día de la semana del grupo (hoja ALMA_PRECIOS_FACTORES).', p: { tope_pct: 25 } },
  demanda_externa: { activa: true, nota: 'Señal vigente y con fuente de ALMA_PRECIOS_SENALES: sube según su fuerza (0 a 3); con fuerza -1 (menos demanda) baja.',
    p: { fuerza_pct: [0, 5, 10, 20], baja_pct: 5 } },
  anticipacion: { activa: true, nota: 'Prima por reservar lejos: [desde cuántos días, % que sube].', p: { tramos: [[61, 15], [31, 10]] } },
  ritmo: { activa: true, nota: 'Lo vendido del grupo para esa fecha ÷ lo esperado a esa anticipación (curva de la hoja). Tramos: [razón desde, %].',
    p: { hasta_dias: 60, min_unidades: 5, min_esperada_pct: 10, tramos: [[1.6, 15], [1.3, 10], [1.1, 5], [0.9, 0], [0.7, -5], [0, -10]] } },
  escasez: { activa: true, nota: 'Sube lo que queda cuando el grupo ya vendió casi todo esa noche. En esas noches el precio nunca baja.',
    p: { min_unidades: 4, tramos: [[90, 15], [80, 10]], ultima_pct: 20, solo_subir: true } },
  ultimo_minuto: { activa: true, nota: 'Descuento solo a pocos días y con el ritmo muy atrasado. Sin eso, 0 %.', p: { dias: 3, razon_max: 0.7, min_pct: 5, max_pct: 10 } },
  noche_huerfana: { activa: true, nota: 'Hueco corto entre dos reservas. Nunca en fin de semana ni en fecha con señal.', p: { max_noches: 2, descuento_pct: 20, fin_de_semana: [4, 5] } },
  anuncio_frio: { activa: true, nota: 'Días sin reserva nueva y ocupación bajo la de su grupo: baja poco a poco y luego deja de bajar («no es el precio»).',
    p: { desde_dias: 15, hasta_dias: 45, desde_pct: 5, hasta_pct: 15, ocupacion_pct: 80, solo_proximos_dias: 30, con_gemelas: false } },   // con_gemelas: false = no baja a una sola si tiene unidades iguales en su edificio
  zona_plana: { activa: true, nota: 'Si el ingreso estimado cambia menos que la tolerancia entre el precio de hoy y el propuesto, no se mueve. pendiente: cuánto responde la ocupación al precio (la hoja de factores puede traer la de cada grupo).',
    p: { tolerancia_pct: 3, pendiente: 4, min_noches: 20 } },
  redondeo: { activa: true, nota: 'Redondea al entero de la moneda (a: de cuánto en cuánto).', p: { a: 1 } }
};

/* ── Lo chico ── */
function prgNorm_(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
function prgClave_(t) { return prgNorm_(t).replace(/[^a-z0-9*]+/g, ''); }
function prgSumar_(ymd, n) { var d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function prgDif_(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }
function prgDow_(ymd) { return (new Date(ymd + 'T12:00:00Z').getUTCDay() + 6) % 7; }   // 0 = lunes … 6 = domingo, como las columnas de la hoja
function prgAcotar_(x, min, max) { if (min != null && !isNaN(min) && x < min) x = Number(min); if (max != null && !isNaN(max) && x > max) x = Number(max); return x; }
function prgPct_(f) { var p = Math.round((f - 1) * 100); return (p >= 0 ? '+' : '−') + Math.abs(p) + ' %'; }
function prgMonto_(c, moneda) { return (moneda ? moneda + ' ' : '') + (Number(c) / 100).toFixed(2).replace(/\.00$/, ''); }
function prgMediana_(L) {
  var v = (L || []).filter(function (x) { return typeof x === 'number' && !isNaN(x); }).sort(function (a, b) { return a - b; });
  if (!v.length) return null;
  var m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
/* Percentil p (0 a 100) con interpolación lineal; null si no hay números. */
function prgPercentil_(L, p) {
  var v = (L || []).filter(function (x) { return typeof x === 'number' && !isNaN(x); }).sort(function (a, b) { return a - b; });
  if (!v.length) return null;
  var i = prgAcotar_(Number(p) || 0, 0, 100) / 100 * (v.length - 1), a = Math.floor(i), b = Math.ceil(i);
  return v[a] + (v[b] - v[a]) * (i - a);
}
/* Una curva [[x, y], …] leída en x, con línea recta entre puntos; fuera de los extremos, el extremo. */
function prgCurva_(curva, x) {
  var C = (curva || []).filter(function (p) { return p && !isNaN(p[0]) && !isNaN(p[1]); }).map(function (p) { return [Number(p[0]), Number(p[1])]; }).sort(function (a, b) { return a[0] - b[0]; });
  if (!C.length) return null;
  if (x <= C[0][0]) return C[0][1];
  for (var i = 1; i < C.length; i++) if (x <= C[i][0]) return C[i - 1][1] + (C[i][1] - C[i - 1][1]) * (x - C[i - 1][0]) / ((C[i][0] - C[i - 1][0]) || 1);
  return C[C.length - 1][1];
}

/* ── Una noche del calendario de Hospitable: { f, e: L libre · R reservada · B bloqueada, c: centavos, m: estadía mínima, mon }.
   El precio llega en unidades menores (centavos) con su moneda; el estado lo lee calpDia_ (calprops.js), el mismo del Calendario. ── */
function prgNoche_(x) {
  var d = calpDia_(x || {}), pr = x && x.price && typeof x.price === 'object' ? x.price : null, c = pr ? Number(pr.amount) : Number(x && x.price);
  var e = d.razon === 'LIBRE' ? 'L' : d.razon === 'RESERVADO' ? 'R' : 'B', st = x && x.status && typeof x.status === 'object' ? x.status : {};
  return { f: d.fecha, e: e, c: c > 0 ? Math.round(c) : 0, m: d.min || 0, mon: String((pr && pr.currency) || '').toUpperCase(),
    x: d.sinEntrada ? 1 : 0, q: e === 'L' ? '' : prgClave_(st.source_type || st.source || '').replace(/\*/g, '').slice(0, 14) };   // q: por qué no está libre (de dónde viene la reserva o el bloqueo), sin nombres
}
/* La foto del día cabe en una celda: «12300L2 12300R2:reservation 0B1x:user» desde la primera fecha, una noche por día seguido:
   precio pedido (centavos), estado (L libre · R reservada · B bloqueada), mínimo de noches, «x» si ese día no deja llegar y, si no
   está libre, por qué (de dónde viene). */
function prgNochesTexto_(noches) { return (noches || []).map(function (n) { return (n.c || 0) + n.e + (n.m || 0) + (n.x ? 'x' : '') + (n.q ? ':' + n.q : ''); }).join(' '); }
function prgNochesDe_(desde, texto) {
  return String(texto || '').split(' ').filter(Boolean).map(function (t, i) {
    var m = /^(\d+)([LRB])(\d+)(x?)(?::([a-z0-9]+))?$/.exec(t);
    return m ? { f: prgSumar_(desde, i), e: m[2], c: Number(m[1]), m: Number(m[3]), x: m[4] ? 1 : 0, q: m[5] || '' } : { f: prgSumar_(desde, i), e: 'B', c: 0, m: 0, x: 0, q: '' };
  });
}
/* Lo que la foto arrastra de un día al otro, por propiedad: desde cuándo la miramos, cuándo entró su última reserva nueva (una
   noche que ayer estaba libre y hoy está reservada) y el precio de su primera foto (la mediana de lo que pedía antes de que nadie
   de aquí tocara nada). */
function prgHistoria_(antes, nochesAntes, nochesHoy, hoy) {
  antes = antes || {};
  var era = {}; (nochesAntes || []).forEach(function (n) { era[n.f] = n.e; });
  var nueva = (nochesHoy || []).some(function (n) { return n.e === 'R' && era[n.f] === 'L'; });
  var ini = Number(antes.precio_inicio) > 0 ? Number(antes.precio_inicio) : prgMediana_((nochesHoy || []).filter(function (n) { return n.e !== 'B' && n.c > 0; }).map(function (n) { return n.c; }));
  return { primera: antes.primera || hoy, ult_reserva: nueva ? hoy : (antes.ult_reserva || ''), precio_inicio: ini ? Math.round(ini) : 0 };
}
/* Las reservas nuevas entre dos fotos: cada noche que estaba libre y ahora está reservada, con el precio que se pedía por ella y su
   mínimo de noches. Es lo que deja medir cuánto se vende a cada precio. → [{ f, c, m }] */
function prgReservasNuevas_(nochesAntes, nochesHoy) {
  var era = {}; (nochesAntes || []).forEach(function (n) { if (n.e === 'L') era[n.f] = n; });
  return (nochesHoy || []).filter(function (n) { return n.e === 'R' && era[n.f]; }).map(function (n) { return { f: n.f, c: era[n.f].c || 0, m: era[n.f].m || 0 }; });
}
/* Deriva: cuántas noches que siguen libres cambiaron de precio de una foto a la otra sin un cambio nuestro (nuestros: { fecha: el
   precio que pusimos }). Más de cero = «la mueve otra herramienta o una persona». */
function prgDeriva_(nochesAntes, nochesHoy, nuestros) {
  var era = {}; (nochesAntes || []).forEach(function (n) { if (n.e === 'L' && n.c > 0) era[n.f] = n.c; });
  return (nochesHoy || []).filter(function (n) { return n.e === 'L' && n.c > 0 && era[n.f] && era[n.f] !== n.c && !(nuestros && nuestros[n.f] === n.c); }).length;
}

/* ── Las reglas: lo de la hoja sobre los valores de arranque. filas: [{ regla, activa, parametros }]. Un JSON que no se entiende
   deja los de arranque y lo dice en avisos. ── */
function prgReglas_(filas) {
  var R = {}, avisos = [];
  Object.keys(PRG_REGLAS_).forEach(function (k) { R[k] = { activa: PRG_REGLAS_[k].activa, p: JSON.parse(JSON.stringify(PRG_REGLAS_[k].p)) }; });
  (filas || []).forEach(function (f) {
    var k = prgNorm_(f && f.regla).replace(/\s+/g, '_'); if (!k) return;
    if (!R[k]) { avisos.push('La hoja de reglas tiene «' + String(f.regla).slice(0, 30) + '», que no existe: no se usa.'); return; }
    var a = prgNorm_(f.activa);
    if (a && k !== 'motor') R[k].activa = !/^(no|0|false|falso|apagada?|off)$/.test(a);
    var t = String(f.parametros == null ? '' : f.parametros).trim(); if (!t) return;
    try {
      var o = JSON.parse(t);
      if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('no es un objeto');
      Object.keys(o).forEach(function (q) { R[k].p[q] = o[q]; });
    } catch (e) { avisos.push('Los parámetros de «' + k + '» no son un JSON válido: uso los de arranque.'); }
  });
  return { reglas: R, avisos: avisos };
}

/* ── Los factores de un grupo: de la tabla (hoja ALMA_PRECIOS_FACTORES ya leída) toma, campo por campo, la primera fila que lo traiga
   entre los nombres que se le pasan (del más preciso al más general; el último suele ser «*»). ── */
function prgFactoresDe_(tabla, nombres) {
  var F = { base: 0, base_finde: 0, ocup_semana: 0, ocup_finde: 0, pendiente: 0, meses: null, dow: null, fechas: null, curva: null }, C = (nombres || []).map(prgClave_).filter(Boolean);
  C.forEach(function (c) {
    (tabla || []).forEach(function (r) {
      if (prgClave_(r.grupo) !== c) return;
      ['base', 'base_finde', 'ocup_semana', 'ocup_finde', 'pendiente'].forEach(function (q) { if (!F[q] && Number(r[q]) > 0) F[q] = Number(r[q]); });
      if (!F.meses && r.meses && r.meses.some(function (x) { return Number(x) > 0; })) F.meses = r.meses;
      if (!F.dow && r.dow && r.dow.some(function (x) { return Number(x) > 0; })) F.dow = r.dow;
      if (!F.fechas && r.fechas && Object.keys(r.fechas).length) F.fechas = r.fechas;
      if (!F.curva && r.curva && r.curva.length) F.curva = r.curva;
    });
  });
  return F;
}
/* «2027-03-25: 1.4, 2027-12-24..2027-12-31: 1.3» o un JSON { fecha: factor } → { fecha: factor }. */
function prgFechas_(texto) {
  var t = String(texto == null ? '' : texto).trim(), out = {}; if (!t) return out;
  if (t.charAt(0) === '{') { try { var o = JSON.parse(t); Object.keys(o).forEach(function (k) { if (/^\d{4}-\d\d-\d\d$/.test(k) && Number(o[k]) > 0) out[k] = Number(o[k]); }); return out; } catch (e) { return out; } }
  var re = /(\d{4}-\d\d-\d\d)(?:\s*\.\.\s*(\d{4}-\d\d-\d\d))?\s*[:=]\s*(\d+(?:[.,]\d+)?)/g, m;
  while ((m = re.exec(t))) {
    var f = Number(m[3].replace(',', '.')), a = m[1], b = m[2] || m[1], n = 0;
    if (!(f > 0)) continue;
    for (var d = a; d <= b && n < 60; d = prgSumar_(d, 1), n++) out[d] = f;
  }
  return out;
}

/* ── Los grupos. Primero mismo edificio (o la etiqueta «grupo» de la hoja, si la trae) y mismas habitaciones; si la propiedad no junta
   «min» comparables ahí, misma zona y habitaciones; si tampoco, queda sin grupo. Siempre en la misma moneda.
   props: [{ id, edificio, zona, hab, grupo, mon }] (solo las que tienen calendario). → { de: { id: clave }, grupos: { clave: { … } } } ── */
function prgGrupos_(props, min) {
  var G = {}, de = {};
  var poner = function (clave, nombre, nivel, p) { (G[clave] = G[clave] || { clave: clave, nombre: nombre, nivel: nivel, ids: [], zona: p.zona, mon: p.mon }).ids.push(p.id); };
  var k1 = function (p) { return 'e:' + prgClave_(p.grupo || p.edificio) + '|' + p.hab + '|' + p.mon; }, k2 = function (p) { return 'z:' + prgClave_(p.zona) + '|' + p.hab + '|' + p.mon; };
  var etiqueta = function (t, hab) { return String(t || '').trim() + ' · ' + hab + ' hab'; };
  var L = (props || []).filter(function (p) { return p && p.id && String(p.hab) !== '' && p.mon && prgClave_(p.grupo || p.edificio); });
  L.forEach(function (p) { poner(k1(p), etiqueta(p.grupo || p.edificio, p.hab), 'edificio', p); if (prgClave_(p.zona)) poner(k2(p), etiqueta(p.zona, p.hab), 'zona', p); });
  L.forEach(function (p) {
    var a = G[k1(p)], b = G[k2(p)];
    de[p.id] = a.ids.length - 1 >= min ? a.clave : (b && b.ids.length - 1 >= min ? b.clave : '');
  });
  return { de: de, grupos: G };
}
/* Vendido y vendible de un conjunto de propiedades en un rango [desde, hasta): lo bloqueado no cuenta en ninguno de los dos. */
function prgVenta_(listas, desde, hasta) {
  var o = { res: 0, vend: 0, ingreso: 0 };
  (listas || []).forEach(function (N) { (N || []).forEach(function (n) { if (n.f < desde || n.f >= hasta || n.e === 'B') return; o.vend++; if (n.e === 'R') { o.res++; o.ingreso += n.c || 0; } }); });
  return o;
}

/* ── La base del grupo, en centavos, y de dónde salió: «hoja» (la trae ALMA_PRECIOS_FACTORES), «vendido» (la mediana de lo ya vendido,
   sin la diferencia de calidad ni los factores de calendario de cada noche) o «inicio» (la mediana de la primera foto de sus
   propiedades). Nunca usa lo que piden hoy las noches libres de las demás. miembros: [{ calidad, noches, precio_inicio }]. ── */
function prgBaseGrupo_(miembros, F, reglas) {
  var p = (reglas.base && reglas.base.p) || {}, FS = (reglas.motor && reglas.motor.p.fin_de_semana) || [];
  if (F && (F.base > 0 || F.base_finde > 0)) return { valor: Math.round((F.base || F.base_finde) * 100), finde: F.base > 0 && F.base_finde > 0 ? Math.round(F.base_finde * 100) : 0, de: 'hoja' };
  var cal = function (f) {
    var c = { factores: F || {}, fecha: f, mes: Number(f.slice(5, 7)), dow: prgDow_(f) }, x = 1;
    var t = reglas.temporada && reglas.temporada.activa ? prgETemporada_(c, reglas.temporada.p || {}) : null, d = reglas.dia_semana && reglas.dia_semana.activa ? prgEDiaSemana_(c, reglas.dia_semana.p || {}) : null;
    if (t) x *= t.factor; if (d) x *= d.factor;
    return x;
  };
  var V = [], S = [], W = [], min = Number(p.min_vendidas) || 1;
  (miembros || []).forEach(function (m) {
    var q = 1 + (Number(m.calidad) || 0) / 100;
    (m.noches || []).forEach(function (n) { if (n.e !== 'R' || !(n.c > 0) || !(q > 0)) return; var v = n.c / q / cal(n.f); V.push(v); (FS.indexOf(prgDow_(n.f)) >= 0 ? W : S).push(v); });
  });
  /* Con suficientes noches vendidas de cada tipo, dos bases; si no, una sola para toda la semana. */
  if (S.length >= min && W.length >= min) return { valor: Math.round(prgMediana_(S)), finde: Math.round(prgMediana_(W)), de: 'vendido' };
  if (V.length >= min) return { valor: Math.round(prgMediana_(V)), finde: 0, de: 'vendido' };
  var I = (miembros || []).map(function (m) { var q = 1 + (Number(m.calidad) || 0) / 100; return Number(m.precio_inicio) > 0 && q > 0 ? m.precio_inicio / q : NaN; }).filter(function (x) { return !isNaN(x); });
  return I.length ? { valor: Math.round(prgMediana_(I)), finde: 0, de: 'inicio' } : null;
}
/* La base no se mueve todos los días: una calculada se queda quieta «dias» días (la de la hoja manda siempre, al momento). */
function prgBaseQuieta_(nueva, guardada, hoy, dias) {
  var igual = function (g) { return { valor: g.valor, finde: Number(g.finde) || 0, de: g.de, dia: g.dia }; };
  if (!nueva) return guardada && guardada.valor > 0 ? igual(guardada) : null;
  if (nueva.de === 'hoja' || !guardada || !(guardada.valor > 0) || guardada.de === 'hoja' || prgDif_(guardada.dia, hoy) >= (Number(dias) || 0)) return { valor: nueva.valor, finde: Number(nueva.finde) || 0, de: nueva.de, dia: hoy };
  return igual(guardada);
}

/* ── El ritmo de una fecha: lo vendido del grupo ÷ lo esperado a esa anticipación. Con menos de min_unidades en el grupo usa la zona;
   sin curva, o con una esperada muy chica, no hay razón (null) y nadie sube ni baja por ritmo. ── */
function prgRitmo_(venta, curvas, dias, p) {
  p = p || {};
  var min = Number(p.min_unidades) || 1, amb = venta && venta.grupo && venta.grupo.vend >= min ? 'grupo' : venta && venta.zona && venta.zona.vend >= min ? 'zona' : '';
  if (!amb) return null;
  var esp = prgCurva_(curvas && curvas[amb], dias); if (esp == null || !(esp >= (Number(p.min_esperada_pct) || 0)) || !(esp > 0)) return null;
  var v = venta[amb], oc = 100 * v.res / v.vend;
  return { razon: oc / esp, vendido: Math.round(oc), esperada: Math.round(esp), ambito: amb };
}

/* ── Las estrategias. c: el contexto de (propiedad, fecha); p: sus parámetros. Devuelven { factor, razon } o null. ── */
function prgEBase_(c, p) {
  if (!(c.base > 0) || !(c.precio > 0)) return null;
  var d = Math.round((c.precio / c.base - 1) * 100);
  var de = 'la base de su grupo' + (c.tipo === 'finde' ? ' para viernes y sábado' : c.tipo === 'semana' ? ' entre semana' : '');
  return { factor: c.base / c.precio, razon: d > 0 ? 'pide ' + d + ' % más que ' + de : d < 0 ? 'pide ' + (-d) + ' % menos que ' + de : 'está en ' + de };
}
/* La prueba por edificios completos: el brazo del edificio (A o B) lleva su factor y los dos se cruzan cada «cada_dias» noches de
   ESTANCIA contadas desde «desde» (sin fecha, desde un lunes fijo). Una noche anterior a «desde» no entra. */
function prgEPrueba_(c, p) {
  if (c.brazo !== 'A' && c.brazo !== 'B') return null;
  var desde = /^\d{4}-\d\d-\d\d$/.test(String(p.desde || '')) ? String(p.desde) : '2024-01-01', cada = Math.max(1, Math.round(Number(p.cada_dias) || 14)), d = prgDif_(desde, c.fecha);
  if (d < 0) return null;
  var par = Math.floor(d / cada) % 2 === 0, pct = Number((c.brazo === 'A') === par ? p.a_pct : p.b_pct) || 0;
  return pct ? { factor: 1 + pct / 100, razon: 'prueba por edificios: su edificio va en el brazo ' + c.brazo + ' (' + prgPct_(1 + pct / 100) + ' en este bloque)' } : null;
}
/* El ingreso estimado al pasar de p0 a p1, como razón (1 = igual). La ocupación responde al precio como una curva en S: con
   ocupación ocup0 (0 a 1) al precio p0 y pendiente k, su elasticidad ahí es −k × (1 − ocup0). Es una estimación gruesa: sirve para
   no mover cuando da igual, no para decidir el precio. */
function prgIngreso_(p0, p1, ocup0, k) {
  if (!(p0 > 0) || !(p1 > 0) || !(k > 0) || ocup0 == null || isNaN(ocup0)) return null;
  var o = prgAcotar_(Number(ocup0), 0.03, 0.97), L = Math.log(o / (1 - o)) - k * Math.log(p1 / p0), o1 = 1 / (1 + Math.exp(-L));
  return (p1 * o1) / (p0 * o);
}
/* Con una señal de menos demanda (fuerza -1) la fecha especial no sube: el feriado no llena esa zona. */
function prgETemporada_(c, p) {
  var F = c.factores || {}, m = F.meses ? Number(F.meses[c.mes - 1]) : 0, e = F.fechas ? Number(F.fechas[c.fecha]) : 0;
  if (e > 1 && c.senal && c.senal.fuerza < 0) e = 0;
  var f = prgAcotar_((m > 0 ? m : 1) * (e > 0 ? e : 1), p.min, p.max);
  if (f === 1) return null;
  return { factor: f, razon: e > 0 && e !== 1 ? 'fecha especial de su grupo (' + prgPct_(f) + ')' : 'temporada de su grupo en ' + PRG_MESES_[c.mes - 1] + ' (' + prgPct_(f) + ')' };
}
function prgEDiaSemana_(c, p) {
  var F = c.factores || {}, d = F.dow ? Number(F.dow[c.dow]) : 0; if (!(d > 0)) return null;
  var t = (Number(p.tope_pct) || 0) / 100, f = prgAcotar_(d, 1 - t, 1 + t);
  return f === 1 ? null : { factor: f, razon: 'los ' + PRG_DIAS_[c.dow] + ' de su grupo (' + prgPct_(f) + ')' };
}
/* El nombre de una fuente como va en una razón: el de la hoja, corto y solo con letras, números y signos simples; de una
   dirección, solo su sitio. */
function prgFuenteDice_(t) {
  var m = String(t == null ? '' : t).match(/^https:\/\/([a-z0-9.-]+)/i);
  return (m ? m[1].toLowerCase() : String(t == null ? '' : t)).replace(/[^0-9A-Za-zÁÉÍÓÚÜÑáéíóúüñ .,()-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'sin nombre';
}
/* Lo que una razón dice de una señal: su clase, la noche, la zona, la fuerza y el nombre de su fuente. Nunca su nota ni otro
   texto libre: lo que un recolector leyó afuera no llega a una razón, al reporte ni a lo que lee Alma. */
function prgSenalDice_(c) {
  var s = c.senal;
  return 'señal de ' + (s.fuerza < 0 ? 'menos demanda ' : 'demanda ') + (PRG_SENAL_CLASE_[prgNorm_(s.origen)] || 'anotada en la hoja') + ' (' + String(c.fecha || '').slice(0, 10) + (s.zona ? ', ' + prgFuenteDice_(s.zona) : '') +
    ', fuerza ' + (Number(s.fuerza) || 0) + (s.fuentes > 1 ? ', ' + Number(s.fuentes) + ' fuentes' : '') + '; fuente: ' + prgFuenteDice_(s.fuente) + ')';
}
function prgEDemandaExterna_(c, p) {
  var s = c.senal; if (!s) return null;
  if (s.fuerza < 0) { var b = Number(p.baja_pct) || 0; return b > 0 ? { factor: 1 - b / 100, razon: prgSenalDice_(c) + ' (−' + b + ' %)' } : null; }
  var pct = Number((p.fuerza_pct || [])[s.fuerza]) || 0; if (!(pct > 0)) return null;
  return { factor: 1 + pct / 100, razon: prgSenalDice_(c) + ' (+' + pct + ' %)' };
}
function prgEAnticipacion_(c, p) {
  var T = (p.tramos || []).slice().sort(function (a, b) { return b[0] - a[0]; }), t = T.filter(function (x) { return c.dias >= Number(x[0]); })[0];
  if (!t || !(Number(t[1]) > 0)) return null;
  return { factor: 1 + Number(t[1]) / 100, razon: 'faltan ' + c.dias + ' días (prima por reservar lejos, +' + Number(t[1]) + ' %)' };
}
function prgERitmo_(c, p) {
  var r = c.ritmo; if (!r || c.dias > (Number(p.hasta_dias) || 0)) return null;
  var T = (p.tramos || []).slice().sort(function (a, b) { return b[0] - a[0]; }), t = T.filter(function (x) { return r.razon >= Number(x[0]); })[0], pct = t ? Number(t[1]) || 0 : 0;
  if (!pct) return null;
  var de = r.ambito === 'zona' ? 'su zona' : 'su grupo';
  return { factor: 1 + pct / 100, razon: de + (pct > 0 ? ' va adelantado' : ' va atrasado') + ' para esa noche (' + r.vendido + ' % vendido; lo normal a ' + c.dias + ' días es ' + r.esperada + ' %)' };
}
function prgEEscasez_(c, p) {
  var g = c.venta && c.venta.grupo; if (!g || g.vend < (Number(p.min_unidades) || 1) || !g.res) return null;
  var pct = 100 * g.res / g.vend, libres = g.vend - g.res;
  if (libres === 1 && Number(p.ultima_pct) > 0) return { factor: 1 + Number(p.ultima_pct) / 100, razon: 'es la última libre de su grupo esa noche' };
  var T = (p.tramos || []).slice().sort(function (a, b) { return b[0] - a[0]; }), t = T.filter(function (x) { return pct >= Number(x[0]); })[0];
  if (!t || !(Number(t[1]) > 0)) return null;
  return { factor: 1 + Number(t[1]) / 100, razon: 'su grupo ya vendió el ' + Math.round(pct) + ' % de esa noche' };
}
function prgEUltimoMinuto_(c, p) {
  var d = Number(p.dias) || 0; if (c.dias > d || !c.ritmo || !(c.ritmo.razon < Number(p.razon_max))) return null;
  var pct = Number(p.max_pct) - (Number(p.max_pct) - Number(p.min_pct)) * (d ? c.dias / d : 0);
  if (!(pct > 0)) return null;
  return { factor: 1 - pct / 100, razon: 'último minuto con el ritmo muy atrasado (' + c.ritmo.vendido + ' % vendido; lo normal es ' + c.ritmo.esperada + ' %)' };
}
function prgENocheHuerfana_(c, p) {
  var h = c.hueco; if (!h || h.noches > (Number(p.max_noches) || 0) || (c.senal && c.senal.fuerza > 0)) return null;
  if (c.min > h.noches) return null;   // la estadía mínima no deja vender ese hueco: bajar el precio no lo arregla
  if ((p.fin_de_semana || []).indexOf(c.dow) >= 0 || !(Number(p.descuento_pct) > 0)) return null;
  return { factor: 1 - Number(p.descuento_pct) / 100, razon: h.noches === 1 ? 'noche suelta entre dos reservas' : 'hueco de ' + h.noches + ' noches entre dos reservas' };
}
function prgEAnuncioFrio_(c, p) {
  var f = c.frio; if (!f || f.dias == null || f.dias < Number(p.desde_dias) || c.dias > Number(p.solo_proximos_dias)) return null;
  if (f.ocup == null || !(f.ocupGrupo > 0) || !(f.ocup < f.ocupGrupo * Number(p.ocupacion_pct) / 100)) return null;
  if (f.gemelas > 0 && p.con_gemelas !== true) return null;   // bajar una sola le quita reservas a sus gemelas: el grupo no gana
  var a = Number(p.desde_dias), b = Number(p.hasta_dias), t = b > a ? prgAcotar_((f.dias - a) / (b - a), 0, 1) : 1;
  var pct = Number(p.desde_pct) + (Number(p.hasta_pct) - Number(p.desde_pct)) * t;
  if (!(pct > 0)) return null;
  return { factor: 1 - pct / 100, razon: 'lleva ' + f.dias + ' días sin reservas nuevas y va por debajo de su grupo' };
}
var PRG_ESTRATEGIAS_ = { base: prgEBase_, prueba: prgEPrueba_, temporada: prgETemporada_, dia_semana: prgEDiaSemana_, demanda_externa: prgEDemandaExterna_, anticipacion: prgEAnticipacion_,
  ritmo: prgERitmo_, escasez: prgEEscasez_, ultimo_minuto: prgEUltimoMinuto_, noche_huerfana: prgENocheHuerfana_, anuncio_frio: prgEAnuncioFrio_ };

/* ── El motor para una noche. c: el contexto (precio en centavos, base, factores, venta, ritmo, hueco, frio, senal, evento, feriado).
   lim: { piso, techo, primero (el primer precio del día), primeraCarga (nunca le pusimos precio a esa noche) }.
   → null si no hay base; si no, { antes, despues, pct, cambia, razon, actuaron: [{ regla, factor }], limite, objetivo }.
   Dos excepciones al paso del día, las dos solo hacia arriba y nunca sobre el techo: la primera carga de una fecha especial y la
   subida por escasez. El resto del movimiento sigue con su paso (paso_dia_pct, nunca mayor que tope_dia_pct, y este nunca
   mayor que PRG_TOPE_DIA_MAX_: sin tope en la hoja, con cero o con uno más alto, vale el del código).
   Zona plana: sin evento, señal, escasez ni prueba, si el ingreso estimado (prgIngreso_, con c.ancla = ocupación de su grupo para
   ese tipo de día) cambia menos que la tolerancia, no se mueve (plana: true). ── */
function prgPrecio_(c, reglas, lim) {
  var P = function (k) { return (reglas[k] && reglas[k].p) || {}; }, M = P('motor');
  var corre = function (k) { if (!reglas[k] || !reglas[k].activa) return null; var o = PRG_ESTRATEGIAS_[k](c, P(k)); return o && o.factor > 0 && isFinite(o.factor) ? o : null; };
  var b = corre('base'); if (!b) return null;
  var act = [{ regla: 'base', factor: b.factor, razon: b.razon }], valor = c.precio * b.factor, exento = 1, enPrueba = false;
  ['prueba', 'temporada', 'dia_semana', 'demanda_externa', 'anticipacion'].forEach(function (k) {
    var o = corre(k); if (!o || o.factor === 1) return;
    valor *= o.factor; act.push({ regla: k, factor: o.factor, razon: o.razon }); if (k === 'prueba') enPrueba = true;
    if (k === 'temporada' && c.feriado && lim.primeraCarga && o.factor > 1) exento *= o.factor;
  });
  var r = corre('ritmo'), s = corre('escasez');
  if (r && r.factor < 1 && c.evento) r = null;   // en fecha con evento o feriado, cero descuentos: tampoco el del ritmo
  var junto = (r ? r.factor : 1) * (s ? s.factor : 1);
  var tope = prgAcotar_(junto, 1 - (Number(M.tope_demanda_baja_pct) || 0) / 100, 1 + (Number(M.tope_demanda_sube_pct) || 0) / 100);
  if (r && r.factor !== 1) act.push({ regla: 'ritmo', factor: r.factor, razon: r.razon });
  if (s) { act.push({ regla: 'escasez', factor: s.factor, razon: s.razon }); if (tope > 1) exento *= Math.min(s.factor, tope); }
  valor *= tope;
  if (!c.evento) {
    var D = PRG_DESCUENTOS_.map(function (k) { var o = corre(k); return o && o.factor < 1 ? { regla: k, factor: o.factor, razon: o.razon } : null; }).filter(Boolean)
      .sort(function (x, y) { return x.factor - y.factor; });
    if (D.length) { valor *= D[0].factor; act.push(D[0]); }
  }
  var objetivo = Math.round(valor), piso = lim.piso, techo = lim.techo, limite = '';
  var soloSubir = !!s && P('escasez').solo_subir !== false;
  var noSubir = !soloSubir && !!c.senal && c.senal.fuerza < 0;   // con señal de menos demanda, esa noche no sube
  if (soloSubir && valor < c.precio) valor = c.precio;
  if (noSubir && valor > c.precio) valor = c.precio;
  if (valor < piso) { valor = piso; limite = 'el piso'; }
  if (valor > techo) { valor = techo; limite = 'el techo'; }
  var paso = Number(M.paso_dia_pct), max = Number(M.tope_dia_pct); max = max > 0 && max < PRG_TOPE_DIA_MAX_ ? max : PRG_TOPE_DIA_MAX_;
  var t = (paso > 0 ? Math.min(paso, max) : max) / 100, lo = Math.ceil(lim.primero * (1 - t)), hi = Math.floor(lim.primero * (1 + t) * exento);
  if (valor > hi) { valor = hi; limite = 'el paso del día'; }
  if (valor < lo) { valor = lo; limite = 'el paso del día'; }
  /* El rango donde cabe el precio final: dentro del paso del día siempre, y dentro de piso y techo cuando el paso lo deja. */
  var A = Math.max(lo, Math.min(piso, hi)), B = Math.min(hi, Math.max(techo, lo));
  if (soloSubir) A = Math.max(A, Math.min(c.precio, B));
  if (noSubir) B = Math.max(A, Math.min(B, c.precio));
  var v = Math.round(valor), u = reglas.redondeo && reglas.redondeo.activa ? Math.round((Number(P('redondeo').a) || 1) * 100) : 0;
  if (u > 1) {
    var red = Math.round(valor / u) * u;
    if (red < A) red = Math.ceil(A / u) * u;
    if (red > B) red = Math.floor(B / u) * u;
    if (red >= A && red <= B) v = red;
  }
  v = Math.round(prgAcotar_(v, A, B));
  var pct = Math.round((v / c.precio - 1) * 1000) / 10, cambia = v !== c.precio && Math.abs(pct) >= (Number(M.cambio_min_pct) || 0);
  var quienes = act.map(function (a) { return { regla: a.regla, factor: a.factor }; });
  var zp = reglas.zona_plana;
  if (cambia && zp && zp.activa && !c.evento && !c.senal && !s && !enPrueba) {
    var ing = prgIngreso_(c.precio, v, c.ancla, Number(c.pendiente) || Number(zp.p.pendiente) || 0);
    if (ing != null && Math.abs(ing - 1) * 100 < (Number(zp.p.tolerancia_pct) || 0)) return { antes: c.precio, despues: c.precio, pct: 0, cambia: false, plana: true, razon: '', actuaron: quienes, limite: limite, objetivo: objetivo };
  }
  if (!cambia) return { antes: c.precio, despues: c.precio, pct: 0, cambia: false, razon: '', actuaron: quienes, limite: limite, objetivo: objetivo };
  var dir = v > c.precio ? 1 : -1, peso = function (a) { return Math.abs(Math.log(a.factor)); };
  var mismos = act.filter(function (a) { return (a.factor - 1) * dir > 0; }), pr = (mismos.length ? mismos : act).slice().sort(function (x, y) { return peso(y) - peso(x); })[0];
  var frena = limite && Math.abs(v - objetivo) > Math.max(u, 1) ? ' (frenado por ' + limite + ')' : '';
  var se = act.filter(function (a) { return a.regla === 'demanda_externa' && (a.factor - 1) * dir > 0; })[0], con = se && se !== pr ? ', con ' + se.razon : '';   // la señal siempre se nombra
  return { antes: c.precio, despues: v, pct: pct, cambia: true, razon: (dir > 0 ? 'Sube ' : 'Baja ') + String(Math.abs(pct)).replace('.', ',') + ' %: ' + pr.razon + con + frena + '.',
    actuaron: quienes, limite: frena ? limite : '', objetivo: objetivo };
}

/* Las señales de una zona, ya combinadas, por fecha: { 'AAAA-MM-DD': { fuerza, fuente, origen, zona, fuentes } }. La nota de una
   fila no sale de aquí: el motor no la usa y ninguna razón la cita.
   UNA SOLA REGLA ENTRE FUENTES, la de pseCombinar_ (preciossenales.js; Decisión 250): la mayor; dos fuentes distintas que suben, +1
   (tope 3); la de menos demanda (−1) solo si nada sube; una fila de apoyo nunca cuenta sola. Las filas de zona «TODO» (o «*»)
   valen para todas: se juntan con las de la zona ANTES de combinar, así cuentan con la misma regla. Aquí solo se filtra lo que
   no es una señal (sin fuente, fuerza fuera de −1 a 3); lo vencido lo quita pseCombinar_. «probable» NO se descuenta aquí:
   la hoja ya la trae con un nivel menos (pseFuerzaCuenta_) y descontarla dos veces la borraría. */
function prgSenalesZona_(senales, zona, hoy) {
  var z = prgClave_(zona), out = {};
  var filas = (senales || []).filter(function (s) {
    if (!s || !String(s.fuente || '').trim()) return false;
    var sz = prgClave_(s.zona); if (sz !== z && sz !== '*' && sz !== 'todo' && sz !== 'todas') return false;
    var f = Number(s.fuerza); return f === Math.round(f) && f >= -1 && f <= 3;
  }).map(function (s) { return { fecha: s.fecha, zona: z || 'todo', fuerza: Number(s.fuerza), fuente: String(s.fuente).trim(), origen: prgNorm_(s.origen), vigente_hasta: s.vigente_hasta || '' }; });
  pseCombinar_(filas, hoy).forEach(function (c) { out[c.fecha] = { fuerza: c.fuerza, fuente: c.fuente, origen: c.origen || '', zona: String(zona == null ? '' : zona).trim(), fuentes: c.fuentes }; });
  return out;
}
/* La señal que vale para una zona y una fecha → { fuerza, fuente, origen, zona, fuentes } o null. */
function prgSenal_(senales, fecha, zona, hoy) { return prgSenalesZona_(senales, zona, hoy)[fecha] || null; }
/* Los huecos de una propiedad: { fecha: cuántas noches libres seguidas tiene el hueco }, solo si hay reserva a los dos lados. */
function prgHuecos_(noches) {
  var N = (noches || []).slice().sort(function (a, b) { return a.f < b.f ? -1 : 1; }), out = {}, i = 0;
  while (i < N.length) {
    if (N[i].e !== 'L') { i++; continue; }
    var j = i; while (j + 1 < N.length && N[j + 1].e === 'L') j++;
    if (i > 0 && N[i - 1].e === 'R' && j + 1 < N.length && N[j + 1].e === 'R') for (var k = i; k <= j; k++) out[N[k].f] = j - i + 1;
    i = j + 1;
  }
  return out;
}

/* ── El reparto para pruebas, preparado y sin usar: cada EDIFICIO entero va a «A» o a «B», nunca mitad y mitad, parejo en unidades
   dentro de cada zona. Lo ya repartido no cambia de lado. edificios: [{ clave, zona, unidades }]; previo: { clave: 'A' | 'B' }. ── */
function prgReparto_(edificios, previo) {
  var mapa = {}, suma = {};
  var lado = function (z, l, n) { suma[z] = suma[z] || { A: 0, B: 0 }; suma[z][l] += n; };
  var E = (edificios || []).filter(function (e) { return e && e.clave; });
  E.forEach(function (e) { var l = previo && previo[e.clave]; if (l === 'A' || l === 'B') { mapa[e.clave] = l; lado(e.zona, l, e.unidades || 0); } });
  E.filter(function (e) { return !mapa[e.clave]; }).sort(function (a, b) { return (b.unidades || 0) - (a.unidades || 0) || (a.clave < b.clave ? -1 : 1); }).forEach(function (e) {
    var s = suma[e.zona] || { A: 0, B: 0 }, l = s.B < s.A ? 'B' : 'A';
    mapa[e.clave] = l; lado(e.zona, l, e.unidades || 0);
  });
  var r = { A: { edificios: 0, unidades: 0 }, B: { edificios: 0, unidades: 0 } };
  E.forEach(function (e) { r[mapa[e.clave]].edificios++; r[mapa[e.clave]].unidades += e.unidades || 0; });
  return { mapa: mapa, resumen: r };
}

/* ── El plan del día. e: { hoy, props, reglas, factores (tabla), senales, primeros, aplicados, bases, reparto }.
   props: [{ id, nombre, edificio, zona, hab, grupo, piso, techo (centavos; 0 = no lo trae), noTocar, apagada, calidad, descMax,
             dinamico ('si' | 'no' | ''), mon, noches (null = sin calendario), error, primera, ult_reserva, precio_inicio, deriva }]
   → { cambios, props, grupos, fechas, bases, reparto, conteos, avisos }. Nada de esto escribe: solo dice qué cambiaría y por qué. ── */
function prgPlan_(e) {
  var hoy = e.hoy, R = e.reglas, M = R.motor.p, dias = Math.max(1, Number(M.dias_propone) || 30), fin = prgSumar_(hoy, dias), avisos = [];
  var props = (e.props || []).map(function (p) { var o = {}; Object.keys(p).forEach(function (k) { o[k] = p[k]; }); o.noches = p.noches && p.noches.length ? p.noches : null; return o; });
  var conCal = props.filter(function (p) { return p.noches; }), porId = {};
  props.forEach(function (p) { porId[p.id] = p; });
  var gr = prgGrupos_(conCal, Number(M.comparables_min) || 0), G = gr.grupos;
  /* Lo vendido por fecha, por grupo y por zona (para el ritmo y la escasez). */
  var ventaDe = function (ids) { var m = {}; ids.forEach(function (id) { porId[id].noches.forEach(function (n) { if (n.e === 'B') return; var x = m[n.f] = m[n.f] || { res: 0, vend: 0 }; x.vend++; if (n.e === 'R') x.res++; }); }); return m; };
  var zonas = {}; conCal.forEach(function (p) { var z = prgClave_(p.zona); if (z) (zonas[z] = zonas[z] || []).push(p.id); });
  var ventaZona = {}, senalesDe = {}; Object.keys(zonas).forEach(function (z) { ventaZona[z] = ventaDe(zonas[z]); });
  var nombresDe = function (p, g) { return g && g.nivel === 'zona' ? [g.nombre, p.zona, '*'] : [g ? g.nombre : '', p.grupo, p.edificio, p.zona, '*']; };
  var bases = {}, sinCurva = 0, FS = M.fin_de_semana || [];
  /* La prueba: el edificio entero va en un brazo. Si sus propiedades no dicen lo mismo en la hoja, ese edificio no entra. */
  var brazoDe = {}, mezcla = {};
  conCal.forEach(function (p) { var k = prgClave_(p.edificio), b = String(p.prueba || '').trim().toUpperCase(); b = b === 'A' || b === 'B' ? b : ''; if (!k) return; if (brazoDe[k] == null) brazoDe[k] = b; else if (brazoDe[k] !== b) mezcla[k] = true; });
  Object.keys(mezcla).forEach(function (k) { brazoDe[k] = ''; });
  if (Object.keys(mezcla).length) avisos.push(Object.keys(mezcla).length + (Object.keys(mezcla).length === 1 ? ' edificio tiene' : ' edificios tienen') + ' propiedades en brazos distintos de la prueba: no entra, porque el edificio va entero en uno.');
  Object.keys(G).forEach(function (k) {
    var g = G[k], m0 = porId[g.ids[0]];
    g.F = prgFactoresDe_(e.factores, nombresDe(m0, g));
    g.venta = ventaDe(g.ids);
    var calc = prgBaseGrupo_(g.ids.map(function (id) { return porId[id]; }), g.F, R), b = prgBaseQuieta_(calc, e.bases && e.bases[k], hoy, R.base.p.quieta_dias);
    g.base = b ? b.valor : 0; g.base_finde = b ? Number(b.finde) || 0 : 0; g.base_de = b ? b.de : '';
    g.sube = 0; g.baja = 0;
    /* El ancla de la zona plana: la ocupación del grupo por tipo de día. La de la hoja (medida con historia) manda; si no, la de
       sus noches a la venta en estos días, cuando son suficientes. */
    var tipo = { semana: { res: 0, vend: 0 }, finde: { res: 0, vend: 0 } }, minN = Number(R.zona_plana.p.min_noches) || 0;
    Object.keys(g.venta).forEach(function (f) { if (f < hoy || f >= fin) return; var t = tipo[FS.indexOf(prgDow_(f)) >= 0 ? 'finde' : 'semana']; t.res += g.venta[f].res; t.vend += g.venta[f].vend; });
    g.ancla = { semana: g.F.ocup_semana > 0 ? g.F.ocup_semana / 100 : tipo.semana.vend >= minN && tipo.semana.vend ? tipo.semana.res / tipo.semana.vend : null,
      finde: g.F.ocup_finde > 0 ? g.F.ocup_finde / 100 : tipo.finde.vend >= minN && tipo.finde.vend ? tipo.finde.res / tipo.finde.vend : null };
    if (b) bases[k] = b;
  });
  var cambios = [], C = { propiedades: props.length, leidas: conCal.length, con_propuesta: 0, noches_revisadas: 0, noches_sube: 0, noches_baja: 0, sin_cambio: 0,
    por_estado: {}, por_estrategia: {}, dinamicas: 0, deriva: 0, no_es_precio: 0, frenadas: 0, zona_plana: 0, en_prueba: 0 }, sumaSube = 0, sumaBaja = 0;
  var salida = props.map(function (p) {
    var o = { id: p.id, nombre: p.nombre, grupo: '', estado: 'ok', motivo: '', sube: 0, baja: 0, igual: 0, dinamico: p.dinamico === 'si', deriva: !!p.deriva, frio_dias: null, no_es_precio: false, ejemplos: [] };
    var k = gr.de[p.id] || '', g = k ? G[k] : null, k1 = 'e:' + prgClave_(p.grupo || p.edificio) + '|' + p.hab + '|' + p.mon;
    var fuera = function (estado, motivo) { o.estado = estado; o.motivo = motivo; return o; };
    if (!p.noches) return fuera('sin_calendario', p.error ? 'Hospitable no dio su calendario (' + p.error + ')' : 'sin calendario');
    if (p.apagada) return fuera('apagada', 'está apagada en la hoja');
    if (p.noTocar) return fuera('no_tocar', 'la hoja dice que no se toca');
    if (String(p.hab) === '') return fuera('sin_habitaciones', 'la hoja no dice cuántas habitaciones tiene');
    if (!g) return fuera('sin_comparables', 'solo tiene ' + (G[k1] ? G[k1].ids.length - 1 : 0) + ' comparables en su moneda (hacen falta ' + M.comparables_min + ')');
    o.grupo = g.nombre;
    if (!(g.base > 0)) return fuera('sin_base', 'su grupo todavía no tiene base (ni en la hoja, ni vendido, ni primera foto)');
    if (!(p.techo > 0)) return fuera('sin_techo', 'la hoja no trae su techo');
    var q = 1 + (Number(p.calidad) || 0) / 100, base = Math.round(g.base * q);
    var piso = p.piso > 0 ? p.piso : Math.round(base * (Number(R.base.p.piso_pct) || 0) / 100), dm = prgAcotar_(Number(p.descMax) || 0, 0, 90);
    if (dm > 0) piso = Math.ceil(piso / (1 - dm / 100));   // los descuentos de la plataforma van encima: el piso efectivo los cubre
    if (!(piso > 0) || piso > p.techo) return fuera('piso_sobre_techo', 'su piso' + (dm > 0 ? ' con los descuentos de la plataforma' : '') + ' queda sobre su techo');
    var F = prgFactoresDe_(e.factores, nombresDe(p, g)), curvas = { grupo: F.curva, zona: prgFactoresDe_(e.factores, [p.zona, '*']).curva };
    if (!curvas.grupo && !curvas.zona) sinCurva++;
    var huecos = prgHuecos_(p.noches), z = prgClave_(p.zona), propia = prgVenta_([p.noches], hoy, fin);
    var senZ = senalesDe[z] || (senalesDe[z] = prgSenalesZona_(e.senales, p.zona, hoy));   // una vez por zona, ya combinadas con la regla de pseCombinar_
    var otras = prgVenta_(g.ids.filter(function (id) { return id !== p.id; }).map(function (id) { return porId[id].noches; }), hoy, fin);
    var sinRes = p.ult_reserva ? prgDif_(p.ult_reserva, hoy) : (p.primera ? prgDif_(p.primera, hoy) : null);
    var frio = { dias: sinRes, ocup: propia.vend ? propia.res / propia.vend : null, ocupGrupo: otras.vend ? otras.res / otras.vend : null, gemelas: G[k1] ? G[k1].ids.length - 1 : 0 };
    var brazo = R.prueba.activa ? brazoDe[prgClave_(p.edificio)] || '' : '', baseF = g.base_finde > 0 ? Math.round(g.base_finde * q) : 0;
    if (brazo) { o.brazo = brazo; C.en_prueba++; }
    o.frio_dias = sinRes;
    var apl = (e.aplicados && e.aplicados[p.id]) || {}, pri = (e.primeros && e.primeros[p.id]) || {};
    p.noches.forEach(function (n) {
      if (n.e !== 'L' || !(n.c > 0) || n.f < hoy || n.f >= fin) return;
      C.noches_revisadas++;
      var venta = { grupo: g.venta[n.f] || { res: 0, vend: 0 }, zona: (ventaZona[z] || {})[n.f] || { res: 0, vend: 0 } }, d = prgDif_(hoy, n.f);
      var senal = senZ[n.f] || null, menos = !!senal && senal.fuerza < 0, fer = !menos && !!(F.fechas && Number(F.fechas[n.f]) > 1);
      var esF = FS.indexOf(prgDow_(n.f)) >= 0;
      var c = { precio: n.c, base: esF && baseF ? baseF : base, tipo: baseF ? (esF ? 'finde' : 'semana') : '', brazo: brazo, ancla: g.ancla[esF ? 'finde' : 'semana'], pendiente: F.pendiente, fecha: n.f, dias: d, dow: prgDow_(n.f), mes: Number(n.f.slice(5, 7)), min: n.m || 0, factores: F, venta: venta,
        ritmo: prgRitmo_(venta, curvas, d, R.ritmo.p), hueco: huecos[n.f] ? { noches: huecos[n.f] } : null, frio: frio, senal: senal, feriado: fer, evento: fer || (!!senal && senal.fuerza > 0) };
      var r = prgPrecio_(c, R, { piso: piso, techo: p.techo, primero: pri[n.f] > 0 ? pri[n.f] : n.c, primeraCarga: !apl[n.f] });
      if (!r || !r.cambia) { o.igual++; C.sin_cambio++; if (r && r.plana) C.zona_plana++; return; }
      if (r.despues > r.antes) { o.sube++; G[k1].sube++; C.noches_sube++; sumaSube += r.pct; } else { o.baja++; G[k1].baja++; C.noches_baja++; sumaBaja += r.pct; }
      if (r.limite) C.frenadas++;
      r.actuaron.forEach(function (a) { if (a.regla !== 'base') C.por_estrategia[a.regla] = (C.por_estrategia[a.regla] || 0) + 1; });
      cambios.push({ prop_id: p.id, propiedad: p.nombre, fecha: n.f, antes: r.antes, despues: r.despues, moneda: p.mon, razon: r.razon,
        estrategias: r.actuaron.map(function (a) { return a.regla + '×' + (Math.round(a.factor * 1000) / 1000); }).join(' '), estado: o.dinamico ? 'no_escribible' : 'ensayo' });
      if (o.ejemplos.length < 4) o.ejemplos.push({ fecha: n.f, antes: r.antes, despues: r.despues, razon: r.razon });
    });
    var pf = R.anuncio_frio.p;
    o.no_es_precio = !!(R.anuncio_frio.activa && sinRes != null && sinRes >= Number(pf.hasta_dias) && frio.ocup != null && frio.ocupGrupo > 0 && frio.ocup < frio.ocupGrupo * Number(pf.ocupacion_pct) / 100);
    o.base = base; o.moneda = p.mon;
    if (o.sube + o.baja) C.con_propuesta++;
    return o;
  });
  salida.forEach(function (o) {
    C.por_estado[o.estado] = (C.por_estado[o.estado] || 0) + 1;
    if (o.dinamico) C.dinamicas++; if (o.deriva) C.deriva++; if (o.no_es_precio) C.no_es_precio++;
  });
  C.pct_medio_sube = C.noches_sube ? Math.round(sumaSube / C.noches_sube * 10) / 10 : 0;
  C.pct_medio_baja = C.noches_baja ? Math.round(sumaBaja / C.noches_baja * 10) / 10 : 0;
  /* Lo que mide el reporte: ingreso por noche disponible, por grupo y por fecha de estancia, sin bloqueos. El «grupo» de la cuenta
     es siempre el de edificio y habitaciones, también para las que se compararon con su zona. */
  var grupos = Object.keys(G).filter(function (k) { return G[k].nivel === 'edificio'; }).map(function (k) {
    var g = G[k], v = prgVenta_(g.ids.map(function (id) { return porId[id].noches; }), hoy, fin);
    return { clave: k, nombre: g.nombre, unidades: g.ids.length, moneda: g.mon, base: g.base, base_finde: g.base_finde, base_de: g.base_de, vend: v.vend, res: v.res, ingreso: v.ingreso,
      por_noche: v.vend ? Math.round(v.ingreso / v.vend) : 0, ocup: v.vend ? Math.round(100 * v.res / v.vend) : 0, sube: g.sube, baja: g.baja };
  }).sort(function (a, b) { return b.unidades - a.unidades || (a.nombre < b.nombre ? -1 : 1); });
  C.grupos = grupos.length; C.sin_curva = sinCurva;
  var fechas = {};
  conCal.forEach(function (p) {
    p.noches.forEach(function (n) {
      if (n.e === 'B' || n.f < hoy || n.f >= fin || !p.mon) return;
      var S = fechas[p.mon] = fechas[p.mon] || {}, x = S[n.f] = S[n.f] || { fecha: n.f, vend: 0, res: 0, ingreso: 0 };
      x.vend++; if (n.e === 'R') { x.res++; x.ingreso += n.c || 0; }
    });
  });
  Object.keys(fechas).forEach(function (m) { fechas[m] = Object.keys(fechas[m]).sort().map(function (f) { return fechas[m][f]; }); });
  var ed = {}; conCal.forEach(function (p) { var k = prgClave_(p.edificio); if (!k) return; (ed[k] = ed[k] || { clave: k, zona: prgClave_(p.zona), unidades: 0 }).unidades++; });
  var reparto = prgReparto_(Object.keys(ed).map(function (k) { return ed[k]; }), e.reparto);
  if (sinCurva) avisos.push(sinCurva + (sinCurva === 1 ? ' propiedad no tiene' : ' propiedades no tienen') + ' curva de ritmo en la hoja: ahí el ritmo y el último minuto no actúan.');
  return { hoy: hoy, cambios: cambios, props: salida, grupos: grupos, fechas: fechas, bases: bases, reparto: reparto, conteos: C, avisos: avisos };
}
