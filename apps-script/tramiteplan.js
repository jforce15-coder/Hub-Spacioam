/* ── Plan del trámite (Find by ALMA; Juan, 17-dic-2026: «le quisiera decir al navegador: tengo que hacer el trámite para la
   nacionalidad española. Una vez que el usuario lo dice, ya se toma como una acción: enumera los pasos y, una vez
   enumerados, se va a la primera página y empieza a ejecutar») ──
   1. La app (Pregunta de Los 4 o «Navega con la voz») manda { action:'cuatro', plan_tramite:'<lo que dijo>' } y muestra
      «Calculando los pasos…». Aquí: una sola llamada al modelo chico, con hasta 2 búsquedas web para dar con la página
      oficial, que devuelve los pasos numerados (cada uno con su sitio y si le toca a Juan: entrar, pagar, firmar, la cita).
   2. Juan los ve, los cambia si quiere (quitar, reescribir, agregar) y toca «Empezar» o «Cancelar». Nada corre antes.
   3. «Empezar» manda { pagina: { modo:'tarea', que, pasos } } (cuatroPaginaPedir_): los pasos pasan otra vez por
      tramitePasos_ (lo que Juan escribió tampoco lleva claves ni tarjetas) y van al contexto del pedido como el plan que
      Juan aprobó; Los 4 empiezan por la página oficial del paso 1.
   La fuente de cada paso la juzga sitioSeguro_ (sitioseguro.js): oficial primero; un sitio no seguro se marca y, al
   abrirlo, pide el sí de Juan. Nada se guarda aquí: el plan vive en la app hasta «Empezar».
   Decisión 097 (docs/decisiones/097-sitio-no-seguro-pide-permiso.md) */
var TRAMITE_PASOS_MAX_ = 10, TRAMITE_PASO_MAX_ = 160, TRAMITE_POR_HORA_ = 20, TRAMITE_BUSQUEDAS_ = 2, TRAMITE_TOKENS_ = 900;
/* Lo que es de Juan en un paso: entrar (login), pagar, firmar o ir en persona a la cita. Los 4 se detienen ahí. */
var TRAMITE_TOCA_ = ['login', 'pago', 'firma', 'cita'];

/* Un paso tal como llega (de la IA o de Juan) → { t, sitio, toca } o null. */
function tramitePaso_(x) {
  x = x && typeof x === 'object' ? x : { t: x };
  var t = String(x.t || x.texto || '').replace(/\s+/g, ' ').trim().replace(/^(paso\s*)?\d{1,2}\s*[.):\-–]\s*/i, '').replace(/^[-•·]\s*/, '');
  if (t.length < 4) return null;
  if (t.length > TRAMITE_PASO_MAX_) t = t.slice(0, TRAMITE_PASO_MAX_ - 1) + '…';
  var s = String(x.sitio || '').trim().toLowerCase(), sitio = s ? sitioHost_(/^[a-z]+:\/\//.test(s) ? s : 'https://' + s) : '';
  var toca = TRAMITE_TOCA_.indexOf(String(x.toca || '').toLowerCase()) >= 0 ? String(x.toca).toLowerCase() : tramiteToca_(t);
  return { t: t, sitio: sitio, toca: toca };
}
/* Si el paso no dice qué le toca a Juan, se lee del texto (entrar, pagar, firmar, ir a la cita). */
function tramiteToca_(t) {
  var n = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/\b(inicia(r)? sesion|login|entra(r)? (con|a tu)|cl@ve|clave pin|certificado digital|identificate|accede con)\b/.test(n)) return 'login';
  if (/\b(paga(r)?|pago|abona(r)?|tasa|modelo 790)\b/.test(n)) return 'pago';
  if (/\b(firma(r)?|firma electronica)\b/.test(n)) return 'firma';
  if (/\b(acude|presentate|ir en persona|comparece(r)?|jura|juramento)\b/.test(n)) return 'cita';
  return '';
}
/* LA validación de los pasos (de la IA al pedirlos y de la app al empezar). → { ok, pasos } o { ok: false, error } */
function tramitePasos_(lista) {
  if (!Array.isArray(lista) || !lista.length) return { ok: false, error: 'Faltan los pasos del trámite.' };
  var pasos = [];
  for (var i = 0; i < lista.length && pasos.length < TRAMITE_PASOS_MAX_; i++) {
    var p = tramitePaso_(lista[i]); if (!p) continue;
    var sec = typeof cuatroSecreto_ === 'function' ? cuatroSecreto_(p.t) : ''; if (sec) return { ok: false, error: 'Paso ' + (pasos.length + 1) + ': ' + sec };
    if (p.sitio) { var sg = sitioSeguro_('https://' + p.sitio); p.nivel = sg.nivel; if (sg.nivel === 'no_seguro') p.riesgo = sg.riesgos[0] || 'No es seguro.'; }
    pasos.push(p);
  }
  if (!pasos.length) return { ok: false, error: 'Faltan los pasos del trámite.' };
  return { ok: true, pasos: pasos };
}
/* El plan aprobado, para el contexto del pedido (lo leen el Coordinador y los demás). */
function tramitePlanTexto_(pasos) {
  var de = { login: 'te toca: entrar', pago: 'te toca: pagar', firma: 'te toca: firmar', cita: 'te toca: ir en persona' };
  return pasos.map(function (p, i) {
    return (i + 1) + '. ' + p.t + (p.sitio ? ' (' + p.sitio + (p.nivel === 'oficial' ? ', oficial' : p.nivel === 'no_seguro' ? ', NO SEGURO: pide el sí de Juan antes de abrirlo' : '') + ')' : '') + (p.toca ? ' · ' + de[p.toca] : '');
  }).join('\n');
}
/* Lo que la IA contestó → la lista (el primer bloque JSON del texto). */
function tramiteLeer_(j) {
  var t = (j && j.content || []).filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join('\n');
  var a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { var o = JSON.parse(t.slice(a, b + 1)); return o && Array.isArray(o.pasos) ? o : null; } catch (e) { return null; }
}

/* Pide el plan. adm: el principal (cuatroApi_ ya lo revisó). → { ok, plan: { que, pasos, oficial, que_sigue } } */
function tramitePlanPedir_(adm, que) {
  que = String(que || '').replace(/\s+/g, ' ').trim().slice(0, 280);
  if (que.length < 6) return { ok: false, error: 'Dime qué trámite quieres hacer.' };
  var sec = cuatroSecreto_(que); if (sec) return { ok: false, error: sec };
  if (!tramiteCupo_(adm && adm.email)) return { ok: false, error: 'Ya pedí muchos planes en esta hora: prueba en un rato.' };
  var system = JSON.stringify({
    rol: 'Planeas trámites para una persona que los hará con ayuda de un equipo de agentes que navega por ella.',
    tarea: 'Enumera los pasos del trámite que pide, en orden, empezando por la página oficial donde se hace.',
    contexto: 'La persona habla español. Los agentes abren páginas, leen, llenan lo que la persona ya dio y se detienen donde le toca a ella: entrar con su cuenta, pagar, firmar o ir en persona.',
    pasos: ['Busca en la web (máximo ' + TRAMITE_BUSQUEDAS_ + ' búsquedas) la página oficial del gobierno donde se hace el trámite, o la autorizada por el gobierno para él.',
      'El paso 1 abre esa página oficial.', 'Entre 3 y 8 pasos cortos, con verbo, en orden.',
      'En cada paso, el sitio (solo el dominio) donde se hace, si es en la web.',
      'Marca en «toca» lo que es de la persona: login (entrar), pago, firma o cita (en persona).'],
    restricciones: ['Primero las páginas oficiales del gobierno (.gob, .gov…) o las autorizadas por él: nunca gestorías ni intermediarios si existe la oficial.',
      'Nunca pidas contraseñas, códigos ni datos de tarjeta.', 'Nada inventado: si no hallaste la página oficial, deja el sitio vacío.'],
    formato_de_respuesta: 'Solo JSON: {"pasos":[{"t":"Abrir la sede electrónica del Ministerio de Justicia","sitio":"sede.mjusticia.gob.es","toca":""}],"oficial":"sede.mjusticia.gob.es"}'
  });
  var j = null;
  try { j = claudeTools_(CFG.MODELO_CLASIFICADOR, system, [{ role: 'user', content: 'Trámite: ' + que }], [{ type: 'web_search_20250305', name: 'web_search', max_uses: TRAMITE_BUSQUEDAS_ }], TRAMITE_TOKENS_, { funcion: 'Find by ALMA · plan del trámite' }); } catch (e) { j = null; }
  var o = tramiteLeer_(j);
  if (!o) return { ok: false, error: 'No pude calcular los pasos ahora. Prueba otra vez o díselo a Los 4 sin plan.' };
  var v = tramitePasos_(o.pasos); if (!v.ok) return v;
  var of = String(o.oficial || '').trim() ? sitioSeguro_('https://' + String(o.oficial).replace(/^https?:\/\//i, '')) : null;
  return { ok: true, plan: { que: que, pasos: v.pasos, oficial: of && of.nivel === 'oficial' ? of.sitio : '',
    que_sigue: 'Revisa los pasos: puedes quitar, cambiar o agregar. Al tocar «Empezar», Los 4 abren la primera página. Sigue aunque cierres la app.' } };
}
/* Cupo por hora y por persona (CacheService: se borra solo). */
function tramiteCupo_(email) {
  var c = CacheService.getScriptCache(), k = 'tramplan_' + Utilities.base64EncodeWebSafe(String(email || '').toLowerCase()).slice(0, 60) + '_' + Math.floor(Date.now() / 3600000);
  var n = Number(c.get(k) || 0);
  if (n >= TRAMITE_POR_HORA_) return false;
  c.put(k, String(n + 1), 3700);
  return true;
}
