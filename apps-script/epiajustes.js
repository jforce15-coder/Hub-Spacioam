/* ═══ AJUSTES DE EPI POR EL ROBOT (Juan, 22-dic-2026) ═══════════════════════════════════════════════════════
   «La limpieza prográmala para la 13:30» y «código permanente para este apartamento»: agendar en Epi ya se podía, pero
   cambiar la hora de un trabajo o guardar el código permanente solo se hacía a mano en Epi.
   · epiTrabajoHora_({ id, hora }): cambia la hora de UN trabajo que ya existe, sin crear otro.
   · epiCodigoPermanente_({ propiedad, codigo }): la misma forma que guarda Epi (withCodeMode de app.jsx).
   Las dos releen Epi justo antes de guardar y lo comprueban después. El código nunca sale en la respuesta ni en un registro.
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
