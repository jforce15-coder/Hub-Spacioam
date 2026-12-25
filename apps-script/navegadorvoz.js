/* ── Navegación por voz: la duda entre varias opciones (alma-app NavegadorVoz.swift; Decisión 084) ──
   Decisión 084 (docs/decisiones/084-navegacion-por-voz.md)
   En el Navegador de Alma, Juan dice qué busca y la app elige sola, sin red, la opción de la página que más se parece.
   Solo cuando duda entre varias (dos con nombres parecidos), pregunta aquí: una llamada corta al modelo rápido con las
   opciones numeradas y «0 = ninguna». Idea de Freefall (github.com/walidboulanouar/freefall, MIT, live/resolve.py),
   adaptada: lo que se manda es el pedido y, de cada opción, su rol, su nombre visible y la ruta del enlace; nunca lo que hay
   escrito en la página, ni capturas. Nada se guarda. Si la IA no contesta, la app sigue con la mejor por puntaje.
   POST { hub:1, action:'navVozElegir', pedido, titulo?, opciones:[{ n, rol, nombre, ruta, zona }] } → { ok, n } */
var NAVVOZ_OPCIONES_MAX_ = 5;
var NAVVOZ_POR_HORA_ = 60;   // por persona: un uso normal son unas pocas dudas por hora

function navVozElegir_(ses, b) {
  b = b || {};
  var adm = chatSesAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  var pedido = String(b.pedido || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  var ops = (Array.isArray(b.opciones) ? b.opciones : []).slice(0, NAVVOZ_OPCIONES_MAX_).map(function (o, i) {
    o = o || {};
    return { n: i + 1, rol: String(o.rol || '').slice(0, 20), nombre: String(o.nombre || '').replace(/\s+/g, ' ').trim().slice(0, 70),
      ruta: String(o.ruta || '').slice(0, 80), zona: String(o.zona || '').slice(0, 10) };
  }).filter(function (o) { return o.nombre || o.ruta; });
  if (!pedido || !ops.length) return { ok: false, error: 'falta el pedido o las opciones' };
  if (ops.length === 1) return { ok: true, n: 1 };
  if (!navVozCupo_(adm.email || ses.email)) return { ok: false, error: 'muchas en una hora', n: 0 };
  var system = JSON.stringify({
    rol: 'Eliges la opción de una página web que corresponde a lo que una persona pidió por voz.',
    tarea: 'Devuelve el número de la opción que lleva a lo pedido, o 0 si ninguna lleva ahí.',
    contexto: 'La persona habla español; la página puede estar en otro idioma. Cada opción trae su rol (enlace, botón…), su nombre visible, la ruta del enlace y su zona (nav = menú principal, oculto = menú cerrado, modal = aviso abierto).',
    pasos: ['Lee el pedido y piensa qué sección busca (sinónimos e inglés valen: precios = pricing, facturas = billing).',
      'Prefiere el menú principal a un enlace suelto del texto o del pie.',
      'Si dos opciones llevan a lo mismo, elige la más directa.'],
    restricciones: ['Nunca elijas algo que paga, compra, envía, borra o confirma.', 'Si dudas de verdad, responde 0.'],
    formato_de_respuesta: 'Solo el número, sin texto: por ejemplo 2.'
  });
  var usuario = 'Pedido: «' + pedido + '»' + (b.titulo ? '\nPágina: «' + String(b.titulo).slice(0, 120) + '»' : '') + '\nOpciones:\n' +
    ops.map(function (o) { return o.n + '. ' + o.rol + ' · «' + o.nombre + '»' + (o.ruta ? ' · ' + o.ruta : '') + (o.zona ? ' · ' + o.zona : ''); }).join('\n') +
    '\n0. ninguna';
  var j = null;
  try { j = claudeTools_(rapidoModelo_(), system, [{ role: 'user', content: usuario }], [], 8, { sinTemperatura: true, esfuerzo: 'low', sinPensar: true, funcion: 'Navegación por voz · elegir', tarea: 'clasificar' }); } catch (e) { j = null; }
  if (!j) return { ok: false, error: 'la IA no respondió', n: 0 };
  return { ok: true, n: navVozNumero_(j, ops.length) };
}

/* El número que dijo la IA: 1…n, o 0 si dijo otra cosa. */
function navVozNumero_(j, cuantas) {
  var t = (j && j.content || []).filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join(' ');
  var m = String(t).match(/\d+/);
  var n = m ? Number(m[0]) : 0;
  return n >= 1 && n <= cuantas ? n : 0;
}

/* Cupo por hora y por persona (CacheService: se borra solo). */
function navVozCupo_(email) {
  var c = CacheService.getScriptCache(), k = 'navvoz_' + Utilities.base64EncodeWebSafe(String(email || '').toLowerCase()).slice(0, 60) + '_' + Math.floor(Date.now() / 3600000);
  var n = Number(c.get(k) || 0);
  if (n >= NAVVOZ_POR_HORA_) return false;
  c.put(k, String(n + 1), 3700);
  return true;
}
