/* ═══ ENCARGO PREPARADO Y LÁMINAS: Alma conversa de parte de Juan y enseña imágenes (Juan, 28-dic-2026) ═══════════════
   Juan: «que Alma actúe como mi asistente personal…» y «dale a Alma herramientas como imágenes, especificaciones técnicas,
   pero visuales, para que lo pueda estar compartiendo con la persona que lo atienda mientras transcurre la conversación».
   Un encargo preparado es una conversación personal (contacto.js) lista de antemano: a quién, el primer mensaje, qué hay que
   averiguar, a qué hora sale y qué láminas puede enseñar.
   · Vive en la carpeta privada «Encargos de Alma» (dentro de la de desarrollo de Juan): <nombre>.json y sus imágenes. Con
     alguien más dentro, con enlace o si el archivo no es de la cuenta de Juan, no se lee.
   · El archivo solo es el detalle: la orden entra por el issue «para-alma» del dueño (paraalma.js) con {"encargo":"<nombre>"}.
     Dejar un archivo en la carpeta no manda nada. Así lo personal no pasa por un issue, que es público.
   · Las láminas son una lista cerrada: Alma solo puede mandar las de ese encargo, cada una una vez. Lo que escriba la otra
     persona no agrega otras.
   Decisión 225 (docs/decisiones/225-encargo-preparado-y-laminas.md) */
var ENCARGO_CARPETA_ = 'Encargos de Alma', ENCARGO_NOMBRE_RE_ = /^[a-z0-9][a-z0-9-]{2,60}$/;
var LAMINAS_MAX_ = 8, LAMINAS_POR_TURNO_ = 4, LAMINA_BYTES_ = 4500000, LAMINAS_DIAS_ = 8;

/* La carpeta y su dueña, solo si sigue privada (hiloPrivada_, hilounico.js). */
function encargoCarpeta_() {
  var raiz = DriveApp.getFolderById(vvCarpetaDev_()), it = raiz.getFoldersByName(ENCARGO_CARPETA_);
  if (!it.hasNext()) return { error: 'no existe la carpeta de encargos' };
  var c = it.next(), duena = raiz.getOwner().getEmail();
  if (it.hasNext()) return { error: 'hay dos carpetas de encargos' };
  return hiloPrivada_(c, duena) ? { carpeta: c, duena: duena } : { error: 'la carpeta de encargos ya no es privada' };
}
/* Un archivo de la carpeta con ese nombre exacto, uno solo, de la cuenta de Juan y sin compartir aparte. */
function encargoArchivo_(k, nombre) {
  var it = k.carpeta.getFilesByName(nombre); if (!it.hasNext()) return null;
  var f = it.next(); if (it.hasNext()) return null;
  return !f.isTrashed() && hiloPrivada_(f, k.duena) && String(f.getOwner().getEmail()).toLowerCase() === String(k.duena).toLowerCase() ? f : null;
}
function encargoLeer_(nombre) {
  if (!ENCARGO_NOMBRE_RE_.test(String(nombre || ''))) return { error: 'el nombre del encargo no es válido' };
  var k = encargoCarpeta_(); if (k.error) return k;
  var f = encargoArchivo_(k, nombre + '.json'); if (!f || f.getSize() > 20000) return { error: 'no encontré ese encargo, está repetido o no es privado' };
  var j = null; try { j = JSON.parse(f.getBlob().getDataAsString()); } catch (e) {}
  if (!j || typeof j !== 'object') return { error: 'el encargo no es un JSON válido' };
  var t = function (x) { return typeof x === 'string' ? x.trim() : ''; };
  var e = { persona: t(j.persona).slice(0, 60), tel: normTel_(t(j.numero)), texto: t(j.texto), objetivo: t(j.objetivo), cuando: t(j.cuando), zona: t(j.zona) || CFG.TZ, laminas: [] };
  if (!e.persona || !e.tel || !e.texto || !e.objetivo || !e.cuando) return { error: 'al encargo le falta persona, numero, texto, objetivo o cuando' };
  if (e.texto.length > 3000 || e.objetivo.length > 1500) return { error: 'el texto pasa de 3000 letras o el objetivo de 1500' };
  var L = Array.isArray(j.laminas) ? j.laminas : []; if (L.length > LAMINAS_MAX_) return { error: 'son más de ' + LAMINAS_MAX_ + ' láminas' };
  for (var i = 0; i < L.length; i++) {
    var g = encargoArchivo_(k, t(L[i] && L[i].archivo)), que = t(L[i] && L[i].que);
    if (!g || !que || !laminaSirve_(g)) return { error: 'la lámina ' + (i + 1) + ' no está, no dice qué muestra o no es JPG o PNG de menos de 4,5 MB' };
    e.laminas.push({ id: g.getId(), que: que.slice(0, 160), inicio: L[i].inicio === true });
  }
  return e;
}
function laminaSirve_(f) { return /^image\/(png|jpeg)$/.test(String(f.getMimeType())) && f.getSize() <= LAMINA_BYTES_; }

/* Desde paraAlmaEjecutar_: deja el encargo en Mensajes programados (se ve y se cancela como cualquiera). Lo que vuelve es
   público: ni a quién, ni de qué, ni el texto. */
function encargoProgramar_(adm, nombre) {
  var e = encargoLeer_(nombre); if (e.error) return { ok: false, error: e.error };
  var mal = salidaSueltaMal_(e.texto); if (mal) return { ok: false, error: 'el primer mensaje ' + mal };
  var ya = progLista_(adm, false).filter(function (p) { return p.para === e.persona && p.texto === e.texto.slice(0, 160); });
  if (ya.length) return { ok: false, error: 'ese encargo ya estaba programado' };
  var r = progCrear_(adm, { persona: e.persona, tel: e.tel, texto: e.texto, cuando: e.cuando, zona: e.zona, tipo: 'personal', encargo: nombre, extra: { objetivo: e.objetivo, laminas: e.laminas } });
  return r.ok ? { ok: true, id: r.id, para: e.persona, cuando: r.cuando, laminas: e.laminas.length } : { ok: false, error: r.error };
}

/* ── Las láminas de una conversación ── */
function laminasLlave_(wa) { return 'LAMINAS_' + fin8_(wa); }
function laminasDe_(wa) {
  var j = null; try { j = JSON.parse(PropertiesService.getScriptProperties().getProperty(laminasLlave_(wa)) || 'null'); } catch (e) {}
  return j && j.hasta > Date.now() && Array.isArray(j.l) ? j : null;
}
function laminasGuardar_(wa, l) {
  var p = PropertiesService.getScriptProperties(), k = laminasLlave_(wa);
  if (l && l.length) p.setProperty(k, JSON.stringify({ l: l, hasta: Date.now() + LAMINAS_DIAS_ * 86400000 })); else p.deleteProperty(k);
}
/* Para la ficha de la conversación: las que faltan por enseñar, con su número. '' si no hay. */
function laminasBloque_(wa) {
  var j = laminasDe_(wa), f = j ? j.l.map(function (x, i) { return x.ya ? '' : (i + 1) + '. ' + x.que; }).filter(Boolean) : [];
  return f.length ? '\n\nLÁMINAS QUE PUEDES ENSEÑAR (imágenes listas; pon su número en «laminas» solo cuando ayude a lo que se está hablando, y tu respuesta la acompaña en una frase; nunca digas que mandas una que no está aquí):\n' + f.join('\n') : '';
}
/* Manda las de inicio ('inicio') o las que Alma eligió ([números]). Cada una se aparta antes de salir: dos mensajes seguidos
   no la repiten; si no salió, vuelve a quedar disponible. o.yaVentana: acaba de escribir. Devuelve cuántas salieron. */
function laminasSalir_(wa, cuales, o) {
  var j = laminasDe_(wa); if (!j) return 0;
  var soltar = candadoTomar_(5000); if (!soltar) return 0;
  var van = [];
  try {
    j = laminasDe_(wa); if (!j) return 0;
    j.l.forEach(function (x, i) {
      var toca = cuales === 'inicio' ? x.inicio : Array.isArray(cuales) && cuales.map(Number).indexOf(i + 1) >= 0;
      if (toca && !x.ya && van.length < LAMINAS_POR_TURNO_) { x.ya = 1; van.push(i); }
    });
    if (van.length) laminasGuardar_(wa, j.l);
  } finally { soltar(); }
  var n = 0, mal = [];
  van.forEach(function (i) {
    var x = j.l[i], r = null;
    try {
      var k = encargoCarpeta_(), f = k.error ? null : DriveApp.getFileById(x.id);
      r = f && !f.isTrashed() && hiloPrivada_(f, k.duena) && laminaSirve_(f) ? waEnviarDocumento_(wa, f.getBlob(), x.que, { imagen: true, yaVentana: !!(o && o.yaVentana) }) : { ok: false, error: k.error || 'la lámina ya no está o ya no es privada' };
    } catch (e) { r = { ok: false, error: String(e) }; }
    if (r.ok) { n++; try { personalNotar_(wa, 'alma', '[enseñé una lámina: ' + x.que + ']'); } catch (e) {} } else { mal.push(i); console.error('laminasSalir_: ' + r.error); }
  });
  if (mal.length) {
    var s2 = candadoTomar_(5000);
    if (s2) { try { var j2 = laminasDe_(wa); if (j2) { mal.forEach(function (i) { if (j2.l[i]) delete j2.l[i].ya; }); laminasGuardar_(wa, j2.l); } } finally { s2(); } }
  }
  return n;
}
