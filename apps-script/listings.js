/* ═══ LISTINGS · aplanar los datos de una propiedad de Hospitable (solo lectura) ═══════════════════════════════════
   listingsPlano_ lo usa fuentes.js. La comparación de dos listings desde el editor (compararListings_, sin uso) se borró el
   13-dic-2026 (#1667) porque el Hub estaba en el tope de 5 MB (Decisión 021: «borra código muerto»). */

function listingsPlano_(o, pre, out) {
  out = out || {};
  Object.keys(o || {}).forEach(function (k) {
    var v = o[k], ruta = pre ? pre + '.' + k : k;
    if (/(^|\.)(id|uuid|created_at|updated_at|platform_id|listings)$/.test(ruta)) return;
    if (v && typeof v === 'object' && !Array.isArray(v)) listingsPlano_(v, ruta, out);
    else out[ruta] = v;
  });
  return out;
}
