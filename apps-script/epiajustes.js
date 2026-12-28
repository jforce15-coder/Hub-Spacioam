/* ═══ AJUSTES DE EPI POR EL ROBOT (Juan, 22-dic-2026) ═══════════════════════════════════════════════════════
   «La limpieza prográmala para la 13:30» y «código permanente para este apartamento»: agendar en Epi ya se podía, pero
   cambiar la hora de un trabajo o guardar el código permanente solo se hacía a mano en Epi.
   · epiTrabajoHora_({ id, hora }): cambia la hora de UN trabajo que ya existe, sin crear otro.
   · epiCodigoPermanente_({ propiedad, codigo }): la misma forma que guarda Epi (withCodeMode de app.jsx).
   · epiPasarTrabajo_({ propiedad, fecha, trabajo, tecnico, por }): pasa a otra persona un trabajo que ya existe, sin crear otro
     (Juan, 26-dic-2026: alguien no puede trabajar y su ruta la toma quien ya está en ese edificio). La usa «agendar_en_epi».
     El Mapa del día (mapadeldia.js; Decisión 235 (docs/decisiones/235-mapa-del-dia.md)) manda { id, tecnico_id, de, avisa }: ese trabajo exacto, esa persona exacta, solo si todavía lo tiene «de»
     y solo si saldrá correo (o no) como lo dijo la pantalla (avisa): si la ruta se confirmó mientras tanto, no se mueve.
   Todas releen Epi justo antes de guardar y lo comprueban después. El código nunca sale en la respuesta ni en un registro.
   Límite conocido: como al agendar, se guarda la lista entera; un cambio hecho en Epi en esos segundos se perdería.
   Lo que lo quita es una acción en Epi que cambie solo esa fila, con su candado.
   Prueba: .github/epi-ajustes.js. */
function epiTrabajoHora_(p) {
  var id = String((p && p.id) || '').trim(), hora = String((p && p.hora) || '').trim();
  if (!id || !/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) return { ok: false, error: 'Falta el id del trabajo o la hora (HH:MM).' };
  var lee = function () { return epiCfg_().schedules; }, es = function (x) { return x && String(x.id) === id; };
  var l = lee(), n = l.filter(es);
  if (n.length !== 1) return { ok: false, error: n.length ? 'Hay más de un trabajo con ese id.' : 'No encontré ese trabajo en Epi.' };
  epiPost_('saveConfig', { key: 'schedules', value: l.map(function (x) { return es(x) ? Object.assign({}, x, { hora: hora, horaFin: '', ajustadaPorAdmin: true }) : x; }) });
  var d = lee().filter(es)[0];
  return d && String(d.hora).slice(0, 5) === hora ? { ok: true, id: id, propiedad: d.propiedad, fecha: String(d.fecha).slice(0, 10), hora: hora, estado: d.estado, con_persona: !!d.vendorEmail }
    : { ok: false, error: 'Epi no guardó la hora nueva.' };
}
function epiCodigoPermanente_(p) {
  var cod = String((p && p.codigo) || '').trim(), pedida = cdNorm_(p && p.propiedad);
  if (!pedida || !/^[0-9A-Za-z#*]{3,12}$/.test(cod)) return { ok: false, error: 'Falta la propiedad o el código (3 a 12 letras o números).' };
  var lee = function () { var j = epiPost_('getConfig', {}), d = j.data || j, c = d.codigos; if (typeof c === 'string') { try { c = JSON.parse(c); } catch (er) { c = null; } }   /* dañada: sin mostrar su texto */ return { props: lista_(d.props), codigos: c }; };
  var e = lee(), prop = e.props.map(propNombre_).filter(function (n) { return cdNorm_(n) === pedida; });
  if (prop.length !== 1) return { ok: false, error: 'No encontré esa propiedad con su nombre exacto en Epi.' };
  /* Sin la tabla actual no se guarda: escribir una nueva borraría los códigos de las demás propiedades. */
  if (!e.codigos || typeof e.codigos !== 'object' || Array.isArray(e.codigos) || !Object.keys(e.codigos).length) return { ok: false, error: 'No pude leer los códigos de Epi: no toqué nada.' };
  var cfg = Object.assign({}, e.codigos.__cfg || {}); cfg[pedida] = { mode: 'permanent', permCode: cod };
  epiPost_('saveConfig', { key: 'codigos', value: Object.assign({}, e.codigos, { __cfg: cfg }) });
  try { CacheService.getScriptCache().remove('epi_codigos_v1'); } catch (er) {}
  var g = ((lee().codigos || {}).__cfg || {})[pedida];
  return g && g.mode === 'permanent' && g.permCode === cod ? { ok: true, propiedad: prop[0], permanentes: Object.keys(cfg).length } : { ok: false, error: 'Epi no guardó el código.' };
}
/* Las personas que calzan con ese nombre: el nombre exacto o, si no, todas las que tengan esas palabras. Quien llama exige una sola:
   «Mora» con dos Mora no elige a nadie (opMatch_ tomaba la primera). */
function epiPersonas_(texto, vendors) {
  var t = cdNorm_(texto), ps = t.split(' '), nom = function (v) { return cdNorm_(vendNombre_(v)); }; if (!t) return [];
  var igual = vendors.filter(function (v) { return nom(v) === t; });
  return igual.length ? igual : vendors.filter(function (v) { var s = nom(v).split(' '); return ps.every(function (x) { return s.indexOf(x) >= 0; }); });
}
/* null = ese día no hay un trabajo así en esa propiedad: quien llama agenda uno nuevo. Los campos son los mismos que escribe
   Epi al cubrir una ausencia (aplicarAusenciaHoy de app.jsx), y el aviso es su mismo correo «programacionCambio», a los dos. */
function epiPasarTrabajo_(p) {
  var fecha = String((p && p.fecha) || '').slice(0, 10), prop = cdNorm_(p && p.propiedad), pide = String((p && p.trabajo) || ''), nom = function (v) { return vendNombre_(v).replace(/\s+/g, ' ').trim(); };
  var min = function (x) { return String(x || '').trim().toLowerCase(); }, clase = function (t) { return /limpi/i.test(t) ? 'limpieza' : cdNorm_(t); };
  var vivo = function (x) { return x && String(x.fecha || '').slice(0, 10) === fecha && !/cancel/i.test(String(x.estado || '')); };
  var c = epiCfg_(), l = c.schedules, son = l.filter(function (x) { return vivo(x) && cdNorm_(x.propiedad) === prop && (p.id ? String(x.id) === String(p.id) : clase(String(x.tipo || '')) === clase(pide)); });
  if (!prop || !fecha || !son.length) return null;
  if (son.length > 1) return { ok: false, error: 'Hay más de un trabajo así ese día en esa propiedad; se cambia desde Epi.' };
  var nuevo = p.tecnico_id ? c.vendors.filter(function (v) { return String(v.id) === String(p.tecnico_id) && v.active !== false && v.activo !== false; }) : epiPersonas_(p.tecnico, c.vendors), quien = nuevo.length === 1 ? nom(nuevo[0]) : '', t = son[0], correo = min(nuevo[0] && nuevo[0].email);
  if (nuevo.length !== 1 || !correo) return { ok: false, nombres: nuevo.map(nom).concat(String(p.tecnico || '')), error: 'Ese trabajo ya existe y no cambié nada: ' + (nuevo.length > 1 ? 'hay más de una persona con ese nombre (' + nuevo.map(nom).join(', ') + '); di cuál.' : 'no encontré a esa persona en el equipo de Epi.') };
  var antes = min(t.vendorEmail), viejo = c.vendors.filter(function (v) { return antes && min(v.email) === antes; })[0], r = { ok: true, id: t.id, propiedad: t.propiedad, fecha: fecha, hora: String(t.hora || '').slice(0, 5), de: viejo ? nom(viejo) : '', a: quien };
  r.nombres = [r.de, r.a].filter(Boolean);   // paraalma.js los tapa en el issue, que es público
  if (p.id && min(p.de) !== antes) return { ok: false, cambio: true, nombres: r.nombres, error: 'Ese trabajo ya cambió de persona' + (r.de ? ': ahora lo tiene ' + r.de : '') + '. Actualiza el mapa.' };
  if (p.id && p.avisa !== (t.estado === 'confirmada')) return { ok: false, cambio: true, nombres: r.nombres, error: (t.estado === 'confirmada' ? 'La ruta se confirmó mientras la mirabas' : 'La ruta cambió mientras la mirabas') + ' y no moví nada. Vuelve, mira a quién se le avisa ahora y confirma otra vez.' };
  if (antes === correo) return Object.assign(r, { igual: true });
  var suyos = function (lista, em) { return lista.filter(function (x) { return vivo(x) && min(x.vendorEmail) === em; }); };
  var cambio = { vendorEmail: correo, vendorId: String(nuevo[0].id || ''), vendorRaw: quien, orden: suyos(l, correo).length + 1, motivo: 'pasada de ' + (r.de || 'sin asignar') + ' a ' + quien + ' por ' + (p.por || 'ALMA'), ajustadaPorAdmin: true, reajustada: true, origEmail: t.origEmail || antes };
  epiPost_('saveConfig', { key: 'schedules', value: l.map(function (x) { return x && x.id === t.id ? Object.assign({}, x, cambio) : x; }) });
  var d = epiCfg_().schedules, q = d.filter(function (x) { return x && x.id === t.id; })[0];
  if (!q || min(q.vendorEmail) !== correo) return { ok: false, error: 'Epi no guardó el cambio de persona.' };
  if (t.estado !== 'confirmada' || fecha < Utilities.formatDate(ahora_(), CFG.TZ, 'yyyy-MM-dd')) return r;   // una tentativa la avisa Epi al confirmarla (6 p. m.)
  r.avisados = [];
  [nuevo[0], viejo].filter(Boolean).forEach(function (v) {
    var mias = suyos(d, min(v.email));
    try {
      epiPost_('notify', { to: [v.notifEmail || v.email], type: 'programacionCambio', data: { tecnico: nom(v), fecha: fecha.split('-').reverse().join('/'), dia: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][new Date(fecha + 'T12:00:00Z').getUTCDay()], total: String(mias.length),
        limpiezas: mias.length ? mias.map(function (x, i) { return (i + 1) + '. ' + x.propiedad + ' — ' + (x.tipo || 'Limpieza') + (x.entradaHoy ? ' · TIENE ENTRADA HOY' : ''); }).join('\n') : 'Sin limpiezas asignadas ese día.' } });
      r.avisados.push(nom(v));
    } catch (e) { console.error('epiPasarTrabajo_ aviso: ' + e); }
  });
  return r;
}
