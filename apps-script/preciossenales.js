/* ═══ SEÑALES DE DEMANDA · el recolector diario (Juan, 29-dic-2026) ═══════════════════════════════════════════════════
   «Usar estrategias inteligentes como las de ver mapas de Google para ver parqueos y ver aumento de demanda antes. Ver
   eventos importantes en redes.» Una **Señal de demanda** es una fila que dice: esta noche, en esta zona, se espera más
   (o menos) gente de lo normal, y de dónde salió el dato. Este archivo solo junta filas en la hoja privada
   ALMA_PRECIOS_SENALES; el motor «Precios del día» las lee y él decide. Aquí nunca se pone, se calcula ni se manda un
   precio, y nada sale hacia Hospitable ni hacia una persona.
   Decisión 250 (docs/decisiones/250-senales-de-demanda.md)

   LA HOJA (una fila = una noche en una zona, por una fuente):
     fecha          AAAA-MM-DD: la noche que se duerme.
     zona           la de calpPartes_ (calprops.js) o TODO.
     fuerza         −1 menos de lo normal · 0 no cuenta · 1 · 2 · 3 lo más alto. Es la que cuenta: una fila «probable»
                    se guarda ya con un nivel menos (pseFuerzaCuenta_); quien la lee no descuenta otra vez.
     fuente         de dónde salió (una ley, una dirección pública, «Reservas del Hub»). Sin fuente la fila no entra.
     nota           el porqué en una línea, con porcentajes y sin montos.
     vigente_hasta  hasta cuándo vale; nunca después de su fecha.
     origen         feriado | propia | evento | mercado | manual. Lo manual nunca se pisa ni se borra desde el código.
     creada         cuándo entró.
     confirmado     si (visto en la ley, la boletera o el dato propio) · prensa · probable.

   QUÉ LLENA CADA DÍA (pseCorrer_):
     feriado  la tabla de asuetos de abajo, la Semana Santa calculada y los fines de semana largos. Sin internet.
     propia   el ritmo de reservas y las consultas por zona, con lo que el Hub ya tiene en sus hojas (calpEstadias_).
              Cero llamadas a Hospitable: el catálogo se usa solo si ya está en caché.
   Los demás recolectores (preciosrecolectores.js) se prenden o apagan en la pestaña ALMA_PRECIOS_FUENTES y todos entran
   por la misma puerta: pseCargar_(filas, origen), que valida y guarda. Un modelo puede leer una página y resumirla,
   pero lo único que entra es la fila. Para leer la hoja ya combinada: pseCombinar_ (la mayor por fecha y zona, +1 si
   coinciden dos fuentes distintas, tope 3).

   CUÁNDO: aprender (cada hora) llama a pseSiToca_ (preciospuerta.js, en el Hub); desde las 2 de la madrugada de Guatemala programa una corrida aparte,
   una vez al día, solo con cupo de fondo. Si no pudo, la hora siguiente lo intenta otra vez. */

var PSE_HOJA_ = 'ALMA_PRECIOS_SENALES';
var PSE_CAB_ = ['fecha', 'zona', 'fuerza', 'fuente', 'nota', 'vigente_hasta', 'origen', 'creada', 'confirmado'];
var PSE_ORIGENES_ = ['feriado', 'propia', 'evento', 'mercado', 'manual'];
var PSE_CONFIRMADO_ = ['si', 'prensa', 'probable'];
var PSE_FUERZA_MIN_ = -1, PSE_FUERZA_MAX_ = 3;
var PSE_TOPE_ = 300;            // filas que acepta una corrida de pseCargar_; entran primero las más fuertes
var PSE_MAX_HOJA_ = 4000;       // con la hoja así de llena no entra ninguna fila nueva
var PSE_DIAS_FERIADO_ = 400;    // hasta dónde se anotan feriados
var PSE_DIAS_RITMO_ = 90;       // hasta dónde se mira el ritmo de reservas
var PSE_ATRAS_ = 180;           // días de historia para saber qué es normal
var PSE_MIN_UNIDADES_ = 3;      // con menos propiedades en la zona un porcentaje no dice nada
var PSE_MIN_NOCHES_ = 60;       // noches de historia con fecha de reserva para confiar en «lo normal a esa anticipación»
var PSE_VIGENCIA_DIAS_ = 8;     // una fila automática que su fuente deja de confirmar vence a los 8 días
var PSE_HORA_ = 2, PSE_ULTIMA_H_ = 22, PSE_PROP_ = 'PSE_HECHO';   // { dia, prog, res }
var PSE_F_RITMO_ = 'Reservas del Hub: ritmo de reservas por zona', PSE_F_CONSULTAS_ = 'Bandeja del Hub: consultas y solicitudes por zona';
var PSE_F_TEND_ = 'Google Trends, búsquedas en tendencia de Guatemala';   // fila de apoyo: nunca cuenta sola (pseCombinar_)

/* ── Feriados: fechas públicas, cada una con su fuente ─────────────────────────────────────────────────────────────── */
var PSE_F_ASUETOS_ = 'Código de Trabajo de Guatemala, artículo 127 (días de asueto)';
var PSE_F_EJERCITO_ = 'Decreto 19-2018 del Congreso de Guatemala (el asueto del 30 de junio se pasa al lunes)';
var PSE_F_SANTA_ = 'Semana Santa: Pascua calculada; jueves, viernes y sábado santos son asueto (Código de Trabajo, artículo 127)';
var PSE_FIJOS_ = [['01-01', 'Año Nuevo'], ['05-01', 'Día del Trabajo'], ['08-15', 'Feria de la Ciudad de Guatemala (asueto local)'],
  ['09-15', 'Día de la Independencia'], ['10-20', 'Día de la Revolución'], ['11-01', 'Día de Todos los Santos'],
  ['12-24', 'Nochebuena (asueto desde el mediodía)'], ['12-25', 'Navidad'], ['12-31', 'Fin de año (asueto desde el mediodía)']];
/* En Semana Santa la gente sale de la ciudad: estas zonas suben un nivel y las de ciudad bajan (Juan, 29-dic-2026). */
var PSE_ZONA_SALEN_ = /antigua|costa|playa|pacifico/, PSE_ZONA_CIUDAD_ = /^z ?\d{1,2}$|cayala|ciudad/;
var PSE_DIAS_TXT_ = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
var PSE_MESES_TXT_ = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/* ── Fechas (puras). Un día 'AAAA-MM-DD' se opera al mediodía UTC: sumar días nunca cambia de día por la zona. «Hoy»
   no sale de aquí: lo da pseHoy_ con la hora de Guatemala. ── */
function pseMs_(f) { return Date.parse(String(f).slice(0, 10) + 'T12:00:00Z'); }
function pseYmd_(ms) { var d = new Date(ms), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()); }
function pseMas_(f, n) { return pseYmd_(pseMs_(f) + n * 864e5); }
function pseDow_(f) { return new Date(pseMs_(f)).getUTCDay(); }
function pseDif_(a, b) { return Math.round((pseMs_(a) - pseMs_(b)) / 864e5); }
function pseFechaOk_(f) { return /^\d{4}-\d\d-\d\d$/.test(String(f)) && !isNaN(pseMs_(f)) && pseYmd_(pseMs_(f)) === String(f); }
function pseDiaTexto_(f) { return PSE_DIAS_TXT_[pseDow_(f)] + ' ' + Number(String(f).slice(8, 10)) + ' de ' + PSE_MESES_TXT_[Number(String(f).slice(5, 7)) - 1]; }
function pseNorm_(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
function pseHoy_(ahora) { return Utilities.formatDate(new Date(ahora || Date.now()), CFG.TZ, 'yyyy-MM-dd'); }

/* Domingo de Pascua de un año (calendario gregoriano; Meeus, Jones y Butcher). 2027 → 2027-03-28 · 2028 → 2028-04-16. */
function psePascua_(anio) {
  var a = anio % 19, b = Math.floor(anio / 100), c = anio % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  var g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  var l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return anio + '-' + (mes < 10 ? '0' : '') + mes + '-' + (dia < 10 ? '0' : '') + dia;
}
/* Los asuetos de un año: [{ fecha, nombre, fuente }]. El 30 de junio se goza en lunes: si cae martes o miércoles, el
   lunes anterior; de jueves a domingo, el lunes siguiente. */
function pseFeriados_(anio) {
  var y = String(anio), out = PSE_FIJOS_.map(function (x) { return { fecha: y + '-' + x[0], nombre: x[1], fuente: PSE_F_ASUETOS_ }; });
  var ej = y + '-06-30', mov = [1, 0, -1, -2, 4, 3, 2][pseDow_(ej)];
  out.push({ fecha: pseMas_(ej, mov), nombre: 'Día del Ejército' + (mov ? ' (asueto pasado al lunes)' : ''), fuente: PSE_F_EJERCITO_ });
  var p = psePascua_(anio);
  [[-3, 'Jueves Santo'], [-2, 'Viernes Santo'], [-1, 'Sábado de Gloria']].forEach(function (x) { out.push({ fecha: pseMas_(p, x[0]), nombre: x[1], fuente: PSE_F_SANTA_ }); });
  return out.sort(function (m, n) { return m.fecha < n.fecha ? -1 : 1; });
}
/* Pura. Las filas de feriado entre dos fechas. Reglas (la fecha es la noche; se anota desde la víspera del primer día
   libre hasta la víspera del último):
     · feriado suelto (o que cae en fin de semana): 1 · puente, 3 días libres seguidos o más: 2 · en TODO.
     · Año Nuevo, las noches del 30 y del 31 de diciembre: 3 · en TODO.
     · Semana Santa, por zona y sin TODO: del sábado anterior al Domingo de Ramos al Martes Santo, 2; del Miércoles Santo
       al Sábado de Gloria, 3. Las zonas a donde la gente sale (PSE_ZONA_SALEN_) suben un nivel; las de ciudad
       (PSE_ZONA_CIUDAD_) no suben y del Jueves Santo al Sábado de Gloria llevan −1. Sin lista de zonas, va en TODO. */
function pseSenalesFeriado_(desde, hasta, zonas) {
  var fer = {}, por = {}, santa = {}, y0 = Number(pseMas_(desde, -10).slice(0, 4)), y1 = Number(pseMas_(hasta, 10).slice(0, 4));
  for (var y = y0; y <= y1; y++) pseFeriados_(y).forEach(function (x) { if (!fer[x.fecha]) fer[x.fecha] = x; });
  var poner = function (fecha, zona, fuerza, fuente, nota) {
    if (fecha < desde || fecha > hasta) return;
    var k = fecha + '|' + zona, ya = por[k];
    if (!ya || Math.abs(fuerza) > Math.abs(ya.fuerza)) por[k] = { fecha: fecha, zona: zona, fuerza: fuerza, fuente: fuente, nota: nota, vigente_hasta: fecha, confirmado: 'si' };
  };
  var lista = (zonas || []).filter(function (z) { return z && z !== 'TODO'; });
  for (y = y0; y <= y1; y++) {
    var p = psePascua_(y), txt = 'Semana Santa ' + y + ' (Domingo de Resurrección: ' + pseDiaTexto_(p) + ')';
    for (var n = -8; n <= -1; n++) {
      var f = pseMas_(p, n), base = n >= -4 ? 3 : 2; santa[f] = 1;
      if (!lista.length) { poner(f, 'TODO', base, PSE_F_SANTA_, txt + '.'); continue; }
      lista.forEach(function (z) {
        var zn = pseNorm_(z);
        if (PSE_ZONA_SALEN_.test(zn)) poner(f, z, Math.min(PSE_FUERZA_MAX_, base + 1), PSE_F_SANTA_, txt + ': la gente sale hacia esta zona, sube un nivel.');
        else if (PSE_ZONA_CIUDAD_.test(zn)) { if (n >= -3) poner(f, z, -1, PSE_F_SANTA_, txt + ': la ciudad se vacía en los días de asueto.'); }
        else poner(f, z, base, PSE_F_SANTA_, txt + '.');
      });
    }
  }
  var libre = function (f) { var d = pseDow_(f); return d === 0 || d === 6 || !!fer[f]; }, visto = {};
  Object.keys(fer).sort().forEach(function (f) {
    if (visto[f]) return;
    var a = f, b = f, nombres = [];
    while (libre(pseMas_(a, -1))) a = pseMas_(a, -1);
    while (libre(pseMas_(b, 1))) b = pseMas_(b, 1);
    for (var x = a; x <= b; x = pseMas_(x, 1)) if (fer[x]) { visto[x] = 1; nombres.push(fer[x].nombre); }
    var dias = pseDif_(b, a) + 1, fuerza = dias >= 3 ? 2 : 1;
    var nota = (dias >= 3 ? 'Fin de semana largo: ' + dias + ' días libres seguidos, del ' + pseDiaTexto_(a) + ' al ' + pseDiaTexto_(b) : 'Feriado suelto, el ' + pseDiaTexto_(f)) + ' (' + nombres.join(', ') + ').';
    for (x = pseMas_(a, -1); x < b; x = pseMas_(x, 1)) if (!santa[x]) poner(x, 'TODO', fuerza, fer[f].fuente, nota);
  });
  for (y = y0 - 1; y <= y1; y++) ['-12-30', '-12-31'].forEach(function (d) { poner(y + d, 'TODO', 3, PSE_F_ASUETOS_, 'Año Nuevo: asueto el 31 desde el mediodía y el 1 de enero.'); });
  return Object.keys(por).sort().map(function (k) { return por[k]; });
}

/* ── Señales propias (puras): lo que el Hub ya sabe de sus reservas ─────────────────────────────────────────────────── */
function pseTipoNoche_(f) { var d = pseDow_(f); return d === 5 || d === 6 ? 'finde' : 'semana'; }
function pseMediana_(v) { var a = v.slice().sort(function (x, y) { return x - y; }), m = Math.floor(a.length / 2); return !a.length ? 0 : a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
/* Fracciones de 0 a 1 y las noches vendidas. 2: va al doble de lo normal y 30 puntos arriba. 1: vez y media y 15 puntos. */
function pseFuerzaRitmo_(ocup, normal, noches) {
  if (noches < 2) return 0;
  var d = ocup - normal;
  if (d >= 0.30 && ocup >= 2 * normal) return 2;
  if (d >= 0.15 && ocup >= 1.5 * normal) return 1;
  return 0;
}
/* Ritmo de reservas. estadias: [{ zona, checkin, checkout, tipo, creada }] (solo cuenta tipo 'reserva'); unidades:
   { zona: cuántas propiedades }. Para cada noche de los próximos PSE_DIAS_RITMO_ días compara su ocupación de hoy con lo
   normal a esa anticipación:
     · 'historia' (si las reservas traen su fecha de creación): de las noches de los últimos PSE_ATRAS_ días del mismo
       tipo (fin de semana o entre semana), qué parte ya estaba vendida faltando esos mismos días.
     · 'vecinas' (si no la traen): la mediana de las noches del mismo tipo tres semanas antes y después.
   → { filas, metodo: { zona: 'historia' | 'vecinas' } } */
function pseRitmo_(estadias, unidades, hoy) {
  var ini = pseMas_(hoy, -PSE_ATRAS_), fin = pseMas_(hoy, PSE_DIAS_RITMO_), tope = pseMas_(fin, 1), Z = {}, filas = [], metodo = {};
  (estadias || []).forEach(function (e) {
    if (e.tipo !== 'reserva' || !e.zona || !(unidades[e.zona] >= PSE_MIN_UNIDADES_) || !pseFechaOk_(e.checkin) || !pseFechaOk_(e.checkout)) return;
    var z = Z[e.zona] || (Z[e.zona] = { vend: {}, hist: { finde: [], semana: [] }, con: 0, todas: 0 });
    var b = e.checkout > tope ? tope : e.checkout, creada = pseFechaOk_(e.creada) ? e.creada : '';
    for (var f = e.checkin < ini ? ini : e.checkin; f < b; f = pseMas_(f, 1)) {
      z.vend[f] = (z.vend[f] || 0) + 1;
      if (f >= hoy) continue;
      z.todas++; if (!creada) continue;
      z.con++;
      var k = Math.max(0, Math.min(PSE_DIAS_RITMO_, pseDif_(f, creada))), h = z.hist[pseTipoNoche_(f)];
      h[k] = (h[k] || 0) + 1;
    }
  });
  var nF = { finde: 0, semana: 0 };
  for (var g = ini; g < hoy; g = pseMas_(g, 1)) nF[pseTipoNoche_(g)]++;
  Object.keys(Z).sort().forEach(function (zona) {
    var z = Z[zona], u = unidades[zona], historia = z.con >= PSE_MIN_NOCHES_ && z.con / z.todas >= 0.6, acum = { finde: [], semana: [] };
    metodo[zona] = historia ? 'historia' : 'vecinas';
    if (historia) ['finde', 'semana'].forEach(function (t) { var s = 0; for (var k = PSE_DIAS_RITMO_; k >= 0; k--) { s += z.hist[t][k] || 0; acum[t][k] = s; } });
    var ocup = function (f) { return Math.min(1, (z.vend[f] || 0) / u); };
    for (var k = 0; k <= PSE_DIAS_RITMO_; k++) {
      var f = pseMas_(hoy, k), t = pseTipoNoche_(f), o = ocup(f), normal = null;
      if (historia) normal = nF[t] ? Math.min(1, acum[t][k] * (z.todas / z.con) / (nF[t] * u)) : null;
      else {
        var vec = [];
        for (var d = -21; d <= 21; d++) { var v = pseMas_(f, d); if (d && v >= hoy && v <= fin && pseTipoNoche_(v) === t) vec.push(ocup(v)); }
        if (vec.length >= 4) normal = pseMediana_(vec);
      }
      if (normal === null) continue;
      var fz = pseFuerzaRitmo_(o, normal, z.vend[f] || 0); if (!fz) continue;
      filas.push({ fecha: f, zona: zona, fuerza: fz, fuente: PSE_F_RITMO_, vigente_hasta: f < pseMas_(hoy, 2) ? f : pseMas_(hoy, 2), confirmado: 'si',
        nota: 'A ' + k + ' días va en ' + Math.round(o * 100) + ' % de ocupación; ' + (historia ? 'lo normal a esa anticipación es ' + Math.round(normal * 100) + ' % (noches ' + (t === 'finde' ? 'de fin de semana' : 'entre semana') + ' de los últimos ' + PSE_ATRAS_ + ' días).'
          : 'las noches parecidas de esas semanas van en ' + Math.round(normal * 100) + ' %.') });
    }
  });
  return { filas: filas, metodo: metodo };
}
/* Consultas y solicitudes que piden una noche en una zona (tipo 'consulta' o 'solicitud', cada conversación una vez).
   1: tres o más y el doble de lo normal de la zona · 2: seis o más y el triple. Lo normal: la mediana de las noches del
   mismo tipo en la ventana (mínimo 1). */
function pseConsultas_(estadias, hoy) {
  var fin = pseMas_(hoy, PSE_DIAS_RITMO_), C = {}, filas = [];
  (estadias || []).forEach(function (e, i) {
    if ((e.tipo !== 'consulta' && e.tipo !== 'solicitud') || !e.zona || !pseFechaOk_(e.checkin) || !pseFechaOk_(e.checkout)) return;
    var z = C[e.zona] || (C[e.zona] = {}), quien = e.id || '#' + i;
    for (var f = e.checkin < hoy ? hoy : e.checkin; f < e.checkout && f <= fin; f = pseMas_(f, 1)) (z[f] || (z[f] = {}))[quien] = 1;
  });
  Object.keys(C).sort().forEach(function (zona) {
    var n = {}, por = { finde: [], semana: [] };
    for (var f = hoy; f <= fin; f = pseMas_(f, 1)) { n[f] = Object.keys(C[zona][f] || {}).length; por[pseTipoNoche_(f)].push(n[f]); }
    var med = { finde: Math.max(1, pseMediana_(por.finde)), semana: Math.max(1, pseMediana_(por.semana)) };
    Object.keys(n).forEach(function (f) {
      var m = med[pseTipoNoche_(f)], fz = n[f] >= 6 && n[f] >= 3 * m ? 2 : n[f] >= 3 && n[f] >= 2 * m ? 1 : 0; if (!fz) return;
      filas.push({ fecha: f, zona: zona, fuerza: fz, fuente: PSE_F_CONSULTAS_, vigente_hasta: f < pseMas_(hoy, 2) ? f : pseMas_(hoy, 2), confirmado: 'si',
        nota: n[f] + ' consultas o solicitudes distintas piden esta noche; lo normal en la zona es ' + Math.round(m) + '.' });
    });
  });
  return filas;
}

/* ── La fila: validar, juntar con lo que ya hay y combinar (puras) ──────────────────────────────────────────────────── */
function pseClave_(f) { return f.fecha + '|' + pseNorm_(f.zona) + '|' + pseNorm_(f.fuente); }
/* La fuerza que cuenta: una fila «probable» vale un nivel menos, hacia cero (3 → 2, 1 → 0, −1 → 0). */
function pseFuerzaCuenta_(fuerza, confirmado) { return confirmado !== 'probable' || !fuerza ? fuerza : fuerza > 0 ? fuerza - 1 : fuerza + 1; }
/* La zona como la escribe el Hub. zonas: las que existen ([] = no se pudo saber: entra como viene). '' si no existe. */
function pseZonaDe_(zona, zonas) {
  var t = String(zona == null ? '' : zona).trim().slice(0, 40), n = pseNorm_(t);
  if (!n) return '';
  if (n === 'todo' || n === 'todas' || n === 'todas las zonas') return 'TODO';
  if (!zonas || !zonas.length) return t;
  for (var i = 0; i < zonas.length; i++) if (pseNorm_(zonas[i]) === n) return zonas[i];
  return '';
}
/* → { ok: true, fila } o { ok: false, por: 'fecha' | 'pasada' | 'zona' | 'fuerza' | 'fuente' | 'vigencia' }.
   op: { hoy, zonas }. Sin «confirmado»: lo que mide el Hub, la ley o el principal es «si»; lo que trae otro recolector,
   «probable». Sin «vigente_hasta»: lo de un recolector de fuera vale PSE_VIGENCIA_DIAS_ días (si su fuente la sigue
   confirmando, cada lectura la renueva); lo demás, hasta su fecha. Nunca más allá de su fecha. */
function pseValidar_(x, origen, op) {
  x = x || {}; op = op || {};
  var fecha = String(x.fecha == null ? '' : x.fecha).trim().slice(0, 10), hoy = op.hoy;
  if (!pseFechaOk_(fecha)) return { ok: false, por: 'fecha' };
  if (fecha < hoy || fecha > pseMas_(hoy, 730)) return { ok: false, por: 'pasada' };
  var zona = pseZonaDe_(x.zona, op.zonas); if (!zona) return { ok: false, por: 'zona' };
  var fz = x.fuerza === '' || x.fuerza == null || typeof x.fuerza === 'boolean' ? NaN : Number(x.fuerza);
  if (isNaN(fz) || Math.floor(fz) !== fz || fz < PSE_FUERZA_MIN_ || fz > PSE_FUERZA_MAX_) return { ok: false, por: 'fuerza' };
  var fuente = String(x.fuente == null ? '' : x.fuente).replace(/\s+/g, ' ').trim().slice(0, 300);
  if (fuente.replace(/[^a-z0-9áéíóúñ]/gi, '').length < 3) return { ok: false, por: 'fuente' };   // una señal sin fuente no cuenta
  var auto = origen === 'evento' || origen === 'mercado';
  var vh = String(x.vigente_hasta == null ? '' : x.vigente_hasta).trim().slice(0, 10) || (auto ? pseMas_(hoy, PSE_VIGENCIA_DIAS_) : fecha);
  if (!pseFechaOk_(vh) || vh < hoy) return { ok: false, por: 'vigencia' };
  if (vh > fecha) vh = fecha;
  var conf = pseNorm_(x.confirmado === true ? 'si' : x.confirmado);
  if (PSE_CONFIRMADO_.indexOf(conf) < 0) conf = auto ? 'probable' : 'si';
  return { ok: true, fila: { fecha: fecha, zona: zona, fuerza: pseFuerzaCuenta_(fz, conf), fuente: fuente, nota: String(x.nota == null ? '' : x.nota).replace(/\s+/g, ' ').trim().slice(0, 400),
    vigente_hasta: vh, origen: origen, creada: '', confirmado: conf } };
}
/* Pura. Junta las filas nuevas de un origen con las que ya están en la hoja.
     · Sin duplicar: misma fecha, zona y fuente es la misma fila (se actualiza; conserva «creada»).
     · Lo manual nunca se pisa ni se borra desde un origen automático; solo otra entrada manual la corrige.
     · Tope: PSE_TOPE_ filas por corrida, las más fuertes primero; y nada nuevo con la hoja en PSE_MAX_HOJA_.
     · op.reemplaza: lo de este origen que ya no vino se borra (feriado y propia se calculan enteros cada día). Con
       op.solo, solo lo de ese origen cuya fuente empieza así (cada recolector de eventos borra lo suyo y nada más).
     · Siempre: lo automático vencido (vigente_hasta o fecha antes de hoy) se borra.
   op: { hoy, ahora (ISO), zonas, reemplaza, solo } → { filas, cambio, agregadas, actualizadas, iguales, borradas, vencidas,
   manual_intacta, recortadas, sin_lugar, rechazadas: { por: n } } */
function pseFusionar_(actuales, nuevas, origen, op) {
  op = op || {};
  var out = { filas: [], cambio: false, agregadas: 0, actualizadas: 0, iguales: 0, borradas: 0, vencidas: 0, manual_intacta: 0, recortadas: 0, sin_lugar: 0, rechazadas: {} };
  if (PSE_ORIGENES_.indexOf(origen) < 0) { out.filas = (actuales || []).slice(); out.rechazadas.origen = (nuevas || []).length; return out; }
  var buenas = {}, orden = [];
  (nuevas || []).forEach(function (x) {
    var v = pseValidar_(x, origen, op);
    if (!v.ok) { out.rechazadas[v.por] = (out.rechazadas[v.por] || 0) + 1; return; }
    var k = pseClave_(v.fila);
    if (!buenas[k]) orden.push(k); else out.rechazadas.repetida = (out.rechazadas.repetida || 0) + 1;
    if (!buenas[k] || Math.abs(v.fila.fuerza) > Math.abs(buenas[k].fuerza)) buenas[k] = v.fila;
  });
  orden.sort(function (a, b) { var x = buenas[a], y = buenas[b]; return Math.abs(y.fuerza) - Math.abs(x.fuerza) || (x.fecha < y.fecha ? -1 : x.fecha > y.fecha ? 1 : 0); });
  if (orden.length > PSE_TOPE_) { out.recortadas = orden.length - PSE_TOPE_; orden = orden.slice(0, PSE_TOPE_); }
  var entra = {}; orden.forEach(function (k) { entra[k] = 1; });
  var usadas = {}, esManual = function (f) { return !f.origen || f.origen === 'manual'; };
  (actuales || []).forEach(function (f) {
    var k = pseClave_(f), man = esManual(f);
    if (!man && (f.vigente_hasta || f.fecha) < op.hoy) { out.vencidas++; out.cambio = true; return; }
    if (entra[k] && !usadas[k]) {
      usadas[k] = 1;
      if (man && origen !== 'manual') { out.manual_intacta++; out.filas.push(f); return; }
      var n = buenas[k], igual = Number(f.fuerza) === n.fuerza && f.nota === n.nota && f.vigente_hasta === n.vigente_hasta && f.origen === n.origen && f.confirmado === n.confirmado && f.zona === n.zona && f.fuente === n.fuente;
      if (igual) { out.iguales++; out.filas.push(f); return; }
      n.creada = f.creada || op.ahora || ''; out.actualizadas++; out.cambio = true; out.filas.push(n); return;
    }
    if (op.reemplaza && origen !== 'manual' && f.origen === origen && (!op.solo || pseNorm_(f.fuente).indexOf(pseNorm_(op.solo)) === 0)) { out.borradas++; out.cambio = true; return; }
    out.filas.push(f);
  });
  orden.forEach(function (k) {
    if (usadas[k]) return;
    if (out.filas.length >= PSE_MAX_HOJA_) { out.sin_lugar++; return; }
    var n = buenas[k]; n.creada = op.ahora || ''; out.filas.push(n); out.agregadas++; out.cambio = true;
  });
  return out;
}
/* Pura. LA REGLA ENTRE FUENTES: para una misma fecha y zona se toma la mayor; si coinciden dos fuentes distintas que
   suben, +1 (tope 3). Una baja (−1) solo queda si nada sube esa noche. Lo vencido y lo de fuerza 0 no cuentan. Una fila
   de apoyo (las búsquedas en tendencia, PSE_F_TEND_) nunca cuenta sola: solo da el +1 a otra fuente. TODO se combina
   aparte: quien lee una zona mira su fila y la de TODO.
   → [{ fecha, zona, fuerza, fuentes: n, fuente y origen (los de la más fuerte), nota }] */
function pseCombinar_(filas, hoy) {
  var G = {}, orden = [];
  (filas || []).forEach(function (f) {
    var fz = Number(f.fuerza);
    if (!f || !pseFechaOk_(f.fecha) || !f.zona || !f.fuente || !fz || isNaN(fz) || (hoy && ((f.vigente_hasta || f.fecha) < hoy || f.fecha < hoy))) return;
    var k = f.fecha + '|' + pseNorm_(f.zona), g = G[k];
    if (!g) { g = G[k] = { fecha: f.fecha, zona: f.zona, sube: {}, baja: null, mejor: null }; orden.push(k); }
    if (fz < 0) { if (!g.baja) g.baja = f; return; }
    var q = pseNorm_(f.fuente); g.sube[q] = Math.max(g.sube[q] || 0, fz);
    if (q.indexOf(pseNorm_(PSE_F_TEND_)) === 0) return;
    if (!g.mejor || fz > Number(g.mejor.fuerza)) g.mejor = f;
  });
  return orden.sort().map(function (k) {
    var g = G[k], n = Object.keys(g.sube).length;
    if (!g.mejor) return g.baja ? { fecha: g.fecha, zona: g.zona, fuerza: -1, fuentes: 1, fuente: g.baja.fuente, origen: g.baja.origen || '', nota: g.baja.nota || '' } : null;
    return { fecha: g.fecha, zona: g.zona, fuerza: Math.min(PSE_FUERZA_MAX_, Number(g.mejor.fuerza) + (n >= 2 ? 1 : 0)), fuentes: n, fuente: g.mejor.fuente, origen: g.mejor.origen || '', nota: g.mejor.nota || '' };
  }).filter(Boolean);
}

/* ── La hoja ────────────────────────────────────────────────────────────────────────────────────────────────────────── */
function pseHoja_() { return hojaCrear_(PSE_HOJA_, PSE_CAB_); }
/* Las filas como están, leídas por el nombre de su columna. Las fechas pasan por inboxDia_ (Código.js): si Sheets
   volvió fecha un texto, se lee en la zona de la hoja y no se corre de día. */
function pseLeerFilas_(sh) {
  if (!sh || sh.getLastRow() < 2) return [];
  var v = sh.getDataRange().getValues(), cab = v[0].map(function (x) { return String(x).trim().toLowerCase(); }), col = {};
  PSE_CAB_.forEach(function (c) { col[c] = cab.indexOf(c); });
  var t = function (r, c) { var x = col[c] < 0 ? '' : r[col[c]]; return x == null ? '' : x; };
  return v.slice(1).filter(function (r) { return r.some(function (x) { return x !== '' && x != null; }); }).map(function (r) {
    var cr = t(r, 'creada'), fz = t(r, 'fuerza');
    return { fecha: inboxDia_(t(r, 'fecha')), zona: String(t(r, 'zona')).trim(), fuerza: fz === '' || isNaN(Number(fz)) ? 0 : Number(fz), fuente: String(t(r, 'fuente')).trim(), nota: String(t(r, 'nota')),
      vigente_hasta: inboxDia_(t(r, 'vigente_hasta')), origen: pseNorm_(t(r, 'origen')), creada: cr instanceof Date ? cr.toISOString() : String(cr), confirmado: pseNorm_(t(r, 'confirmado')) };
  });
}
/* Reescribe la hoja entera (encabezado y filas). Las columnas de fecha van como texto: Sheets no las convierte. */
function pseEscribir_(sh, filas) {
  var n = sh.getLastRow(), w = PSE_CAB_.length;
  sh.getRange(1, 1, 1, w).setValues([PSE_CAB_]);
  if (n > 1) sh.getRange(2, 1, n - 1, w).clearContent();
  if (!filas.length) return;
  [1, 6, 8].forEach(function (c) { sh.getRange(2, c, filas.length, 1).setNumberFormat('@'); });
  sh.getRange(2, 1, filas.length, w).setValues(celdaSegura_(filas.map(function (f) { return [f.fecha, f.zona, f.fuerza, f.fuente, f.nota, f.vigente_hasta, f.origen || 'manual', f.creada, f.confirmado || 'si']; })));
}
/* Varios lotes [{ filas, origen, reemplaza, solo }] en una sola lectura y una sola escritura, con el candado del Hub. Adentro
   no hay internet. → { ok, total, lotes: [resumen de cada uno] } u { ok: false, ocupado: true }. */
function pseGuardar_(lotes, op) {
  op = op || {};
  var hoy = op.hoy || pseHoy_(), ahora = op.ahora || new Date().toISOString();
  return conCandado_(function () {
    var sh = pseHoja_(), filas = pseLeerFilas_(sh), cambio = false, res = [];
    (lotes || []).forEach(function (l) {
      var r = pseFusionar_(filas, l.filas, l.origen, { hoy: hoy, ahora: ahora, zonas: op.zonas, reemplaza: !!l.reemplaza, solo: l.solo });
      filas = r.filas; cambio = cambio || r.cambio; delete r.filas; r.origen = l.origen; res.push(r);
    });
    if (cambio) pseEscribir_(sh, filas);
    return { ok: true, total: filas.length, lotes: res };
  }, { espera: 20000, ocupado: { ok: false, ocupado: true, error: 'La hoja de señales está ocupada. Prueba otra vez en un momento.' } });
}
/* LA PUERTA de todos los recolectores (eventos de páginas públicas, clima, tráfico, mercado): valida y guarda filas
   { fecha, zona, fuerza, fuente, nota, vigente_hasta, confirmado } de un origen. Sin duplicar, con tope y sin tocar lo
   manual. Aquí solo entran filas: nunca un precio. op.reemplaza: borra lo de ese origen que ya no vino (con op.solo,
   solo lo de esa fuente). Los orígenes de pago (mercado por API, vuelos) todavía no tienen recolector: entran por aquí. */
function pseCargar_(filas, origen, op) {
  op = op || {};
  if (PSE_ORIGENES_.indexOf(origen) < 0) return { ok: false, error: 'origen: ' + PSE_ORIGENES_.join(' | ') };
  if (!Array.isArray(filas)) return { ok: false, error: 'filas: una lista' };
  var r = pseGuardar_([{ filas: filas, origen: origen, reemplaza: !!op.reemplaza && origen !== 'manual', solo: op.solo }], { hoy: op.hoy, ahora: op.ahora, zonas: op.zonas || pseZonas_() });
  if (!r.ok) return r;
  var l = r.lotes[0]; l.ok = true; l.total = r.total;
  return l;
}

/* ── Lo que el Hub ya tiene (sin llamar a Hospitable) ───────────────────────────────────────────────────────────────── */
/* Las propiedades que se conocen: el catálogo si ya está en caché (calprops.js) y las que salen en la hoja Reservas. */
function pseNombres_(extra) {
  var n = {};
  try { (calpCatalogoGuardado_() || []).forEach(function (x) { var k = calpClave_(x.nombre); if (k) n[k] = x.nombre; }); } catch (e) { console.error('pseNombres_ catálogo: ' + e); }
  (extra || []).forEach(function (p) { var k = calpClave_(p); if (k && !n[k]) n[k] = String(p).trim(); });
  return Object.keys(n).map(function (k) { return n[k]; });
}
function pseUnidades_(nombres) { var u = {}; nombres.forEach(function (p) { var z = calpPartes_(p).zona; u[z] = (u[z] || 0) + 1; }); return u; }
/* Las zonas que existen, para validar una fila que llega de fuera. */
function pseZonas_() {
  try { return Object.keys(pseUnidades_(pseNombres_(leerTabla_(CFG.TAB_RESERVAS).map(function (r) { return s_(r.property_name); })))).sort(); }
  catch (e) { console.error('pseZonas_: ' + e); return []; }
}
/* Estadías y consultas de la ventana (calpEstadias_: la misma regla del Calendario de propiedades) con su zona y, si la
   hoja Reservas la trae, la fecha en que se hizo cada reserva. */
function pseLeer_(hoy) {
  var creadas = {}, props = [];
  leerTabla_(CFG.TAB_RESERVAS).forEach(function (r) {
    var p = s_(r.property_name); if (p) props.push(p);
    var c = s_(r.code), v = r.booking_date || r.reservation_date || r.created_at || r.booked_at;
    if (c && v) creadas[c] = fecha_(v);
  });
  var unidades = pseUnidades_(pseNombres_(props));
  var est = calpEstadias_(pseMas_(hoy, -PSE_ATRAS_), pseMas_(hoy, PSE_DIAS_RITMO_)).map(function (e) {
    return { zona: e.propiedad ? calpPartes_(e.propiedad).zona : '', checkin: e.checkin, checkout: e.checkout, tipo: e.tipo, creada: (e.codigo && creadas[e.codigo]) || '', id: s_(e.conv || e.codigo) };
  });
  return { estadias: est, unidades: unidades, zonas: Object.keys(unidades).sort() };
}

/* ── La corrida del día ─────────────────────────────────────────────────────────────────────────────────────────────── */
/* Calcula feriados y señales propias y los guarda (solo hojas y caché: ni internet ni IA); después pasan los demás
   recolectores que estén encendidos (pseRecolectores_, preciosrecolectores.js). → resumen con números.
   op.alGuardar(resumen): se llama con lo de base ya guardado y antes de salir a internet. */
function pseCorrer_(ahora, op) {
  ahora = ahora || Date.now(); op = op || {};
  var hoy = pseHoy_(ahora), d = pseLeer_(hoy), rit = pseRitmo_(d.estadias, d.unidades, hoy), on = typeof pseRecOn_ === 'function' ? pseRecOn_ : function () { return true; }, lotes = [];
  if (on('calendario')) lotes.push({ filas: pseSenalesFeriado_(hoy, pseMas_(hoy, PSE_DIAS_FERIADO_), d.zonas), origen: 'feriado', reemplaza: true });
  if (on('propias')) lotes.push({ filas: rit.filas.concat(pseConsultas_(d.estadias, hoy)), origen: 'propia', reemplaza: true });
  var r = pseGuardar_(lotes, { hoy: hoy, ahora: new Date(ahora).toISOString(), zonas: d.zonas });
  if (!r.ok) return r;
  var metodos = {}, out = { ok: true, dia: hoy, total: r.total, zonas: d.zonas.length };
  Object.keys(rit.metodo).forEach(function (z) { metodos[rit.metodo[z]] = (metodos[rit.metodo[z]] || 0) + 1; });
  r.lotes.forEach(function (l) { out[l.origen] = l; });
  if (out.propia) out.metodo_ritmo = metodos;
  if (typeof op.alGuardar === 'function') op.alGuardar(out);
  if (!op.soloBase && typeof pseRecolectores_ === 'function') { try { out.recolectores = pseRecolectores_({ hoy: hoy, ahora: ahora, zonas: d.zonas }); } catch (e) { console.error('pseRecolectores_: ' + e); out.recolectores = { error: 'fallaron' }; } }
  return out;
}
function pseEstado_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(PSE_PROP_) || '{}') || {}; } catch (e) { return {}; } }
function pseEstadoPoner_(o) { PropertiesService.getScriptProperties().setProperty(PSE_PROP_, JSON.stringify(o)); }
/* ¿Toca programarla? (pura) hoy y h: el día y la hora de Guatemala; est: PSE_HECHO. Una vez al día, desde PSE_HORA_. */
function pseToca_(hoy, h, est, ahora) {
  est = est || {};
  if (h < PSE_HORA_ || h > PSE_ULTIMA_H_ || est.dia === hoy) return false;
  return !(est.prog && ahora - est.prog < 50 * 60000);   // ya hay una programada en esta hora
}
/* ¿Hay que programar la corrida? Lo pregunta la puerta del Hub (pseSiToca_, preciospuerta.js), desde aprender y dentro de lo
   de fondo: el activador solo lo puede crear el proyecto que recibe. → true solo si toca.
   Decisión 251 (docs/decisiones/251-precios-aparte.md) */
function pseTocaProgramar_(ahora) {
  ahora = ahora || Date.now();
  return pseToca_(pseHoy_(ahora), Number(Utilities.formatDate(new Date(ahora), CFG.TZ, 'H')), pseEstado_(), ahora);
}
function pseProgramada_(ahora) { var est = pseEstado_(); est.prog = ahora || Date.now(); pseEstadoPoner_(est); return true; }
/* La corrida del disparador preciosSenales (que vive en el Hub: preciospuerta.js). Sin cupo de fondo no corre y no marca el
   día: la hora siguiente lo programa otra vez. El día se marca con lo de base ya guardado y antes de salir a internet: los
   recolectores de fuera corren una vez al día, terminen o no. */
function pseCorrida_() {
  precQuitarDisparos_('preciosSenales');
  cupoCanal_('Mejoras y fondo'); cupoFuncion_('preciosSenales');
  if (!cupoPermite_('fondo')) return;
  var n = function (l) { return l ? l.agregadas + l.actualizadas + l.iguales : 0; };
  var r = pseCorrer_(Date.now(), { alGuardar: function (b) {
    pseEstadoPoner_({ dia: b.dia, prog: 0, res: { total: b.total, feriado: n(b.feriado), propia: n(b.propia), vencidas: (b.feriado ? b.feriado.vencidas : 0) + (b.propia ? b.propia.vencidas : 0) } });
  } });
  if (!r.ok) console.error('preciosSenales: ' + (r.error || 'no se guardó'));
}

/* ── Entrada manual: el robot y Alma ────────────────────────────────────────────────────────────────────────────────── */
var PSE_FUERZA_TXT_ = { '-1': 'menos gente de lo normal', '0': 'no cuenta', '1': 'algo más de lo normal', '2': 'bastante más de lo normal', '3': 'lo más alto' };
var PSE_POR_TXT_ = { fecha: 'La fecha va como AAAA-MM-DD.', pasada: 'Esa fecha ya pasó o queda a más de dos años.', zona: 'No conozco esa zona.',
  fuerza: 'La fuerza va de −1 a 3: −1 menos de lo normal, 0 no cuenta, 1, 2 y 3 lo más alto.', fuente: 'Falta la fuente: de dónde salió el dato. Una señal sin fuente no cuenta.',
  vigencia: 'La vigencia va como AAAA-MM-DD y no puede haber pasado.' };
function pseFrase_(f) {
  return 'la noche del ' + pseDiaTexto_(f.fecha) + ' de ' + f.fecha.slice(0, 4) + ' en ' + (f.zona === 'TODO' ? 'todas las zonas' : f.zona) + ', fuerza ' + f.fuerza + ' (' + PSE_FUERZA_TXT_[String(f.fuerza)] + ')' +
    (f.confirmado === 'probable' ? ', como probable' : '') + ', fuente: ' + f.fuente;
}
/* Una señal manual { fecha, zona, fuerza, fuente, nota, vigente_hasta, confirmado }. Con soloVer solo la valida.
   → { ok, fila, frase } · { ok: false, error, falta } */
function pseAnotar_(o, soloVer) {
  o = o || {};
  var hoy = pseHoy_(), zonas = pseZonas_(), v = pseValidar_(o, 'manual', { hoy: hoy, zonas: zonas });
  if (!v.ok) return { ok: false, error: PSE_POR_TXT_[v.por] + (v.por === 'zona' ? ' Las que hay: ' + zonas.concat(['TODO']).join(', ') + '.' : ''), falta: v.por };
  if (soloVer) return { ok: true, fila: v.fila, frase: pseFrase_(v.fila) };
  var r = pseGuardar_([{ filas: [o], origen: 'manual' }], { hoy: hoy, zonas: zonas });
  if (!r.ok) return r;
  var l = r.lotes[0];
  if (!(l.agregadas + l.actualizadas + l.iguales)) return { ok: false, error: l.sin_lugar ? 'La hoja de señales está llena: no entró.' : 'No se guardó.' };
  return { ok: true, fila: v.fila, frase: pseFrase_(v.fila), nueva: l.agregadas > 0, total: r.total };
}
/* Robot precios_senal. Devuelve SOLO cuentas: nunca una fuente, un recinto, un punto, el nombre de una zona ni un texto.
     { fecha, zona, fuerza, fuente, nota?, vigente_hasta?, confirmado? }   anota una señal manual
     { filas: [...], origen: 'evento' | 'mercado' | 'manual', reemplaza? }    lo que trae otro recolector (pseCargar_)
     { ver: true }       cuántas hay por origen y por fuerza, y cómo fue la última corrida
     { correr: true }    la corrida del día, ya · { correr: 'base' } solo feriados y señales propias
     { config: … }       los recolectores y cuántas filas tiene la configuración (pseConfigRobot_, preciosrecolectores.js) */
function pseRobot_(b) {
  b = b || {};
  if (b.config) return typeof pseConfigRobot_ === 'function' ? pseConfigRobot_(b.config) : { ok: false, error: 'Los recolectores no están en este Hub.' };
  if (b.correr) return pseCorrer_(Date.now(), { soloBase: b.correr === 'base' });
  if (b.ver) {
    var por = {}, fz = {}, filas = pseLeerFilas_(pseHoja_()), est = pseEstado_(), res = est.res || {};
    filas.forEach(function (f) { var o = PSE_ORIGENES_.indexOf(f.origen) >= 0 ? f.origen : 'manual', k = String(Math.round(Number(f.fuerza)) || 0); por[o] = (por[o] || 0) + 1; fz[k] = (fz[k] || 0) + 1; });
    return { ok: true, total: filas.length, combinadas: pseCombinar_(filas, pseHoy_()).length, por_origen: por, por_fuerza: fz, zonas: pseZonas_().length,
      ultima: { dia: pseFechaOk_(est.dia) ? est.dia : '', total: Number(res.total) || 0, feriado: Number(res.feriado) || 0, propia: Number(res.propia) || 0, vencidas: Number(res.vencidas) || 0 } };
  }
  if (b.filas) {
    if (['evento', 'mercado', 'manual'].indexOf(b.origen) < 0) return { ok: false, error: 'origen: evento | mercado | manual' };
    return pseCargar_(b.filas, b.origen, { reemplaza: b.reemplaza === true });
  }
  var r = pseAnotar_(b);
  return r.ok ? { ok: true, nueva: r.nueva, total: r.total } : r.falta ? { ok: false, falta: r.falta, error: PSE_POR_TXT_[r.falta] } : { ok: false, ocupado: r.ocupado === true, error: r.ocupado ? 'La hoja de señales está ocupada. Prueba otra vez en un momento.' : 'No se guardó.' };
}
/* Lo que Alma anota (herramienta precio_por_noche con que = «senal»; llega por precSenalDeAlma_, preciospuerta.js), solo
   del administrador principal. LA PREGUNTA LA HACE EL CÓDIGO, SIEMPRE: la primera llamada de una señal devuelve la pregunta
   y la deja anotada como hecha (PSE_PREGUNTA_PROP_), diga lo que diga «confirmado». Se escribe solo en otra llamada con
   confirmado === true, para esa misma señal y dentro de PSE_PREGUNTA_MIN_ minutos. Una señal para TODAS las zonas con la
   fuerza más alta pide además que la fecha y la fuente estén en las palabras de Juan (dicho: el texto de su turno).
   Decisión 250 (docs/decisiones/250-senales-de-demanda.md) */
var PSE_PREGUNTA_PROP_ = 'PSE_PREGUNTA', PSE_PREGUNTA_MIN_ = 30;
function pseHuella_(f) { return [f.fecha, pseNorm_(f.zona), f.fuerza, pseNorm_(f.fuente), f.confirmado, f.vigente_hasta].join('|'); }
/* Pura. ¿Están la fecha y la fuente de la fila en lo que dijo Juan? La fecha, como AAAA-MM-DD, «31 de diciembre» o 31/12; la
   fuente, con todas sus palabras de cuatro letras o más (o entera, si es más corta). */
function pseDicho_(fila, dicho) {
  var t = pseNorm_(dicho), d = Number(fila.fecha.slice(8, 10)), m = Number(fila.fecha.slice(5, 7)); if (!t) return false;
  var fecha = t.indexOf(fila.fecha) >= 0 || new RegExp('(^|[^0-9])0?' + d + ' (de )?' + pseNorm_(PSE_MESES_TXT_[m - 1]) + '([^a-z]|$)').test(t) || new RegExp('(^|[^0-9])0?' + d + '[/-]0?' + m + '([^0-9]|$)').test(t);
  var entera = pseNorm_(fila.fuente).replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim(), pal = entera.split(' ').filter(function (w) { return w.length >= 4; });
  var limpio = t.replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ');
  return fecha && !!entera && (pal.length ? pal.every(function (w) { return limpio.indexOf(w) >= 0; }) : (' ' + limpio + ' ').indexOf(' ' + entera + ' ') >= 0);
}
function pseHerramienta_(adm, inp, dicho) {
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal anota señales de demanda.' };
  inp = inp || {};
  var dato = { fecha: inp.fecha, zona: inp.zona, fuerza: inp.fuerza, fuente: inp.fuente, nota: inp.nota, vigente_hasta: inp.vigente_hasta, confirmado: inp.probable === true ? 'probable' : 'si' };
  var v = pseAnotar_(dato, true);
  if (!v.ok) return v;
  var p = PropertiesService.getScriptProperties(), h = pseHuella_(v.fila), ahora = Date.now(), pend = {};
  try { pend = JSON.parse(p.getProperty(PSE_PREGUNTA_PROP_) || '{}') || {}; } catch (e) {}
  var preguntada = pend.h === h && Number(pend.t) > 0 && ahora >= Number(pend.t) && ahora - Number(pend.t) < PSE_PREGUNTA_MIN_ * 60000;
  if (inp.confirmado !== true || !preguntada) {
    if (v.fila.zona === 'TODO' && Number(dato.fuerza) === PSE_FUERZA_MAX_ && !pseDicho_(v.fila, dicho)) return { ok: false, falta: 'dicho',
      error: 'Una señal para todas las zonas con la fuerza más alta solo se anota si Juan dice él mismo la fecha y la fuente. Pídeselas y vuelve a llamar con sus palabras. No está anotada.' };
    p.setProperty(PSE_PREGUNTA_PROP_, JSON.stringify({ h: h, t: ahora }));
    return { ok: true, falta_confirmar: true, pregunta: '¿Anoto la señal de demanda: ' + v.frase + '?',
      nota: 'Todavía NO está anotada. Pregúntaselo a Juan una sola vez; con su sí, llama otra vez igual con confirmado = true. Esto no cambia ningún precio: es un dato para Precios del día.' };
  }
  p.setProperty(PSE_PREGUNTA_PROP_, '');
  var r = pseAnotar_(dato);
  if (!r.ok) return r;
  return { ok: true, hecho: 'Señal de demanda anotada: ' + r.frase + '.', nota: 'No cambia ningún precio por sí sola: Precios del día la lee en su siguiente pasada.' };
}
