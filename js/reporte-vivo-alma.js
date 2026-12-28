/* ═══ REPORTES VIVOS DE ALMA · alma/vivo.html (Juan, 27-dic-2026) ═══
   Decisión 228 (docs/decisiones/228-reporte-vivo.md). Dos descripciones para la pieza (js/reporte-vivo.js):
     · alma(pedir): una línea del tiempo con gasto, respuesta, fallas y cambios, y la barra de cada tema. Datos: «reporteVivo» y
       «progreso_lista» (la etapa la calcula solo el Hub, progresoEtapa_: aquí se dibuja).
     · pendientes(pedir): Pendientes, Pruebas y Proyectos en un solo campo. Datos: «proyectosVer» y «pendientes».
   pedir(accion, extra) → promesa con la respuesta del Hub: quién ve qué lo decide el servidor. Aquí no se guarda nada.
   Lo que no se pudo leer es null y se dice «sin dato»; nunca un cero. Las funciones puras las prueba .github/reporte-vivo.js. */
(function (raiz) {
  'use strict';
  var V = raiz.SAReporteVivo, esc = V.esc, HORA = 3600000;
  function dinero(x) { return x == null ? 'sin dato' : 'US$' + (x >= 100 ? Math.round(x) : x.toFixed(2)); }
  function seg(ms) { return ms == null ? 'sin dato' : (ms / 1000).toFixed(ms < 9950 ? 1 : 0) + ' s'; }
  function cuantos(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }
  function corto(ruta) { var p = String(ruta || 'Otro').split(' › '); return p[p.length - 1]; }
  function hechoOk(r) { if (!r || r.ok === false) throw new Error((r && (r.mensaje || r.error)) || 'No pude conectar con el Hub. Revisa tu internet e intenta de nuevo.'); return r; }

  /* ═══ 1 · ALMA EN VIVO ═══ */
  /* La parte de una celda (un día o una hora) que cae en [a, b]. Así las cifras cambian de a poco mientras el dedo se mueve. */
  function cruza(ini, largo, a, b) { return Math.max(0, Math.min(b, ini + largo) - Math.max(a, ini)) / largo; }
  /* Pura. Suma las celdas [día, hora | -1, clave, …números] que caen en [a, b]. */
  function suma(celdas, a, b, clave, n) {
    var t = []; for (var i = 0; i < n; i++) t.push(0);
    (celdas || []).forEach(function (c) { if (clave != null && c[2] !== clave) return; var f = c[1] < 0 ? cruza(c[0] * 24, 24, a, b) : cruza(c[0] * 24 + c[1], 1, a, b); if (f) for (var j = 0; j < n; j++) t[j] += c[3 + j] * f; });
    return t;
  }
  /* Pura. Lo del Hub, listo para medir. */
  function datosAlma(r) {
    var D = { r: r, dias: r.dias, ini: Date.parse(r.dias[0] + 'T06:00:00Z'), fin: r.dias.length * 24, prog: undefined, linea: [], nombres: {}, memo: {} };
    D.ahora = (r.ahora - D.ini) / HORA; D.hoy = r.dias.length - 1;
    D.iaDesde = !r.ia || r.ia.desde == null ? D.fin : Math.max(0, r.dias.indexOf(r.ia.desde)) * 24;
    D.cambios = (r.cambios ? r.cambios.lista : []).map(function (c, i) { return { h: (c[0] - D.ini) / HORA, id: i, titulo: c[1], repo: c[2], n: c[3], sub: c[4] }; }).filter(function (c) { return c.h >= 0 && c.h < D.fin; });
    D.cambiosDesde = r.cambios && r.cambios.desde != null ? Math.max(0, r.cambios.desde ? (r.cambios.desde - D.ini) / HORA : 0) : null;
    return D;
  }
  /* Lo que gastó la IA en [a, b], medido llamada por llamada: [usd, llamadas, ms, con_ms, fallas]; null si no se leyó. */
  function medido(D, a, b, sub) { return !D.r.ia || b <= D.iaDesde + .01 ? null : suma(D.r.ia.uso, a, b, sub ? D.r.ia.subs.indexOf(sub) : null, 5); }
  /* Pura. El gasto de Alma en [a, b]: { usd, sin, hoy, medido }. Por días, el total del día (con planes y voz repartidos); por
     horas o de una sola parte, lo medido. Un día sin leer no suma cero: se cuenta en «sin». */
  function gasto(D, a, b, sub) {
    var m;
    if (sub || b - a <= 20) { m = medido(D, a, b, sub); return { usd: m && m[0], sin: m ? Math.max(0, Math.ceil((D.iaDesde - a) / 24)) : 0, medido: true }; }
    var t = 0, hay = false, sin = 0, hoy = false;
    for (var d = Math.floor(a / 24); d < Math.ceil(b / 24 - .001); d++) {
      var f = cruza(d * 24, 24, a, b), g = D.r.gasto && D.r.gasto[d]; if (!f) continue;
      if (g) { t += g.alma * f; hay = true; }
      else if (d === D.hoy && (m = medido(D, Math.max(a, d * 24), b))) { t += m[0]; hay = hoy = true; }
      else sin++;
    }
    return { usd: hay ? t : null, sin: sin, hoy: hoy };
  }
  /* Pura. Lo que tarda en [a, b], en ms: la respuesta de Alma o, en una sola parte, cada llamada a la IA. */
  function tarda(D, a, b, sub) {
    if (sub) { var m = medido(D, a, b, sub); return m && m[3] ? m[2] / m[3] : null; }
    if (!D.r.recibos) return null; var r = suma(D.r.recibos, a, b, null, 3); return r[0] ? r[1] / r[0] : null;
  }
  function fallas(D, a, b, sub) { var m = medido(D, a, b, sub); return m ? m[4] : null; }
  /* Pura. Los que se salen de lo normal: más de `veces` la mediana de los 7 anteriores (con al menos 4) y sobre un mínimo. */
  function raros(serie, veces, minimo) {
    var out = {};
    serie.forEach(function (v, i) { if (v == null || v < minimo) return; var p = serie.slice(Math.max(0, i - 7), i).filter(function (x) { return x != null; }).sort(function (a, b) { return a - b; }); if (p.length < 4) return; var m = p[Math.floor(p.length / 2)]; if (v > m * veces) out[i] = m ? v / m : Infinity; });
    return out;
  }
  function rarosDe(D, k, sub) {
    var c = k + '|' + (sub || ''); if (D.memo[c]) return D.memo[c];
    var s = D.dias.map(function (x, d) { if (d === D.hoy) return null; if (k === 'gasto' && !sub) { var x = D.r.gasto && D.r.gasto[d]; return x && x.ia != null ? x.alma : null; }   /* un día a medias no se compara */ var m = medido(D, d * 24, d * 24 + 24, sub); return m && (k === 'gasto' ? m[0] : m[4]); });
    return D.memo[c] = k === 'gasto' ? raros(s, 2.2, 1) : raros(s, 3, 5);
  }
  /* Pura. La IA por parte en [a, b], de mayor a menor gasto. */
  function porParte(D, a, b) {
    return (D.r.ia ? D.r.ia.subs : []).map(function (s) { var m = medido(D, a, b, s) || [0, 0, 0, 0, 0]; return { sub: s, usd: m[0], n: m[1], fallas: m[4] }; }).filter(function (x) { return x.n > .01; }).sort(function (x, y) { return y.usd - x.usd; });
  }
  function horasQuieto(D, p) { return p.actualizado ? Math.max(0, (D.r.ahora - p.actualizado) / HORA) : 0; }
  function frenados(D) { return (D.prog || []).filter(function (p) { return p.grupo === 'frenada' || (p.grupo === 'trabajando' && horasQuieto(D, p) >= 24); }); }
  /* Pura. La barra de un tema: cuántos pasos cumplidos lleva. La etapa y su lugar los pone el Hub; un trámite trae sus pasos. */
  function pasosDe(p, linea, nombres) {
    var e = p.etapa || {}, tr = p.tramite, total = tr && tr.pasos && tr.pasos.length ? tr.pasos.length : linea.length, h = e.hecho ? total : tr && tr.pasos ? tr.pasos.filter(function (x) { return x.estado === 'listo'; }).length : Math.min(total - 1, Number(e.n) || 0);
    return { total: total, hechos: h, ahora: e.t || (nombres && nombres[linea[h]]) || '', mal: p.grupo === 'frenada', espera: p.grupo === 'decision' };
  }
  /* Pura. Los avisos de lo que estás viendo. Dicen qué subió y qué coincidió; nunca por qué. */
  function avisos(E, D) {
    var L = [], g = rarosDe(D, 'gasto', E.sub), f = rarosDe(D, 'fallas', E.sub), dentro = function (d) { return d * 24 < E.b - .5 && d * 24 + 24 > E.a + .5; }, veces = function (v) { return v === Infinity ? '' : v.toFixed(1) + ' veces lo normal'; };
    Object.keys(g).map(Number).filter(dentro).forEach(function (d) { var n = D.cambios.filter(function (c) { return Math.floor(c.h / 24) === d; }).length; L.push({ id: 'g' + d, k: 'gasto', dia: d, sub: E.sub, t: 'El gasto subió el ' + V.dcorto(D.dias[d]), s: (veces(g[d]) || 'Antes no gastaba') + (n ? '. Ese día ' + (n === 1 ? 'entró' : 'entraron') + ' ' + cuantos(n, 'cambio', 'cambios') : '') }); });
    Object.keys(f).map(Number).filter(dentro).forEach(function (d) { L.push({ id: 'f' + d, k: 'fallas', dia: d, sub: E.sub, t: 'Más fallas el ' + V.dcorto(D.dias[d]), s: Math.round(fallas(D, d * 24, d * 24 + 24, E.sub)) + ' en el día' + (veces(f[d]) ? ', ' + veces(f[d]) : '') }); });
    L.sort(function (a, b) { return b.dia - a.dia; });
    var q = frenados(D).length; if (q) L.push({ id: 'q', k: 'quietos', t: cuantos(q, 'trabajo sin moverse', 'trabajos sin moverse'), s: 'Frenados, o 24 horas sin avanzar' });
    return L.filter(function (a) { return !E.vistos[a.id + (a.sub || '')]; });
  }
  var PARTES = { gasto: 'gasto', ia: 'fallas', recibos: 'respuesta', cambios: 'cambios', pruebas: 'pruebas' };
  function canal(c) { return /whatsapp/i.test(c) ? 'WhatsApp' : c.charAt(0).toUpperCase() + c.slice(1); }
  var GRUPOS = [['decision', 'Te esperan'], ['frenada', 'Frenados'], ['trabajando', 'En marcha'], ['cola', 'En cola']];

  function alma(pedir) {
    function preguntaClaudio(texto) { return function () { return pedir('claudioEscribir', { texto: texto }); }; }
    function enVista(E, D) { return D.cambios.filter(function (c) { return c.h >= E.a && c.h < E.b && (!E.sub || c.sub === E.sub); }); }
    function fichaAviso(E, D, id, R) {
      var a = avisos(E, D).filter(function (x) { return x.id === id; })[0]; if (!a) return;
      if (a.k === 'quietos') { E.grupo = 'quietos'; R.seccion('desarrollo'); return; }
      var ini = a.dia * 24, dia = V.dcorto(D.dias[a.dia]), P = porParte(D, ini, ini + 24), hay = D.cambios.some(function (c) { return c.h >= ini && c.h < ini + 24; }), k = a.id + (a.sub || '');
      if (a.k === 'fallas') P = P.filter(function (p) { return p.fallas > .5; }).sort(function (x, y) { return y.fallas - x.fallas; });
      R.ficha({ titulo: a.t, texto: a.s + '.' + (hay && a.k === 'gasto' ? ' Que coincidan no prueba que sean la causa.' : '') + (P.length ? '\nLo que más pesó ese día, medido:' : ''),
        html: '<ul class="rv-pasos">' + P.slice(0, 4).map(function (p) { return '<li><span>' + esc(p.sub) + '</span><span>' + (a.k === 'gasto' ? dinero(p.usd) : cuantos(Math.round(p.fallas), 'falla', 'fallas')) + '</span></li>'; }).join('') + '</ul>',
        opciones: [
          { t: 'Que Claudio lo revise', s: 'Busca la causa y te propone un arreglo', recomendada: true, efecto: 'gasta', confirma: 'Claudio abre un trabajo para revisarlo, y eso gasta. No cambia nada sin contarte.', listo: 'Se lo pasé a Claudio',
            hacer: preguntaClaudio((a.k === 'gasto' ? 'Revisa por qué subió el gasto de Alma' : 'Revisa por qué hubo más fallas de la IA') + (a.sub ? ' en ' + a.sub : '') + ' el ' + dia + '. Dime la causa con su evidencia y propón un arreglo; no cambies nada todavía.') },
          { t: 'Ver ese día', s: 'Mueve todo el reporte al ' + dia, listo: 'Estás viendo el ' + dia, hacer: function () { R.lleva({ a: ini, b: ini + 24 }); return { ok: true }; } },
          { t: 'Es normal', s: 'Quita este aviso mientras la página siga abierta', listo: 'Quité el aviso', deshacer: function () { delete E.vistos[k]; }, hacer: function () { E.vistos[k] = 1; return { ok: true }; } }
        ] });
    }
    function fichaPedido(E, D, id, R) {
      var p = (D.prog || []).filter(function (x) { return x.id === id; })[0]; if (!p) return; var O = [], z = pasosDe(p, D.linea, D.nombres);
      if (p.motion && p.motion.reintentar) O.push({ t: 'Reintentar', s: 'Vuelve a hacer el video', efecto: 'gasta', confirma: 'Vuelve a hacer el video, y eso gasta.', listo: 'Lo estoy intentando otra vez', hacer: function () { return pedir('progreso_reintentar', { id: p.id }); } });
      O.push({ t: 'Ver su línea de tiempo', s: 'Cada etapa y, si te espera, ahí contestas', enlace: 'progreso.html#' + encodeURIComponent(p.id) });
      if (p.grupo !== 'lista') O.push({ t: 'Preguntarle a Claudio cómo va', s: 'Te contesta en su chat', efecto: 'gasta', confirma: 'Le escribe a Claudio, y eso gasta.', listo: 'Le pregunté a Claudio', hacer: preguntaClaudio('¿Cómo va «' + p.nombre + '» y qué falta para terminarlo?') });
      R.ficha({ titulo: p.nombre, texto: [z.hechos + ' de ' + z.total + ' pasos cumplidos · ' + z.ahora, p.etapa.frase, p.motivo !== p.etapa.frase && p.motivo, p.actualizado && 'Último movimiento: hace ' + V.edad(horasQuieto(D, p))].filter(Boolean).join('\n'),
        html: p.tramite ? '' : '<ul class="rv-pasos">' + D.linea.map(function (k, i) { return '<li><span>' + esc(D.nombres[k] || k) + '</span><span>' + (i < z.hechos ? 'Cumplido' : i === z.hechos ? 'Ahora' : 'Falta') + '</span></li>'; }).join('') + '</ul>', opciones: O });
    }
    function fichaCambio(E, D, id, R) {
      var c = D.cambios[+id]; if (!c) return; var d = Math.floor(c.h / 24);
      R.ficha({ titulo: c.titulo, texto: c.sub + '\nEntró el ' + V.dcorto(D.dias[d]) + ' a las ' + Math.floor(c.h % 24) + ':' + ('0' + Math.floor(c.h % 1 * 60)).slice(-2) + '. Que haya entrado no dice que alguien ya lo vio funcionar.',
        opciones: [{ t: 'Ver antes y después', s: 'El reporte de ' + corto(c.sub) + ', 3 días a cada lado', listo: 'Ahora ves solo ' + corto(c.sub), hacer: function () { if (!D.r.ia || D.r.ia.subs.indexOf(c.sub) < 0) return { ok: false, error: 'Esa parte no usó la IA en estos días: no hay nada medido que mostrar.' }; E.sub = c.sub; R.lleva({ a: Math.max(0, d * 24 - 72), b: Math.min(D.fin, d * 24 + 96) }); return { ok: true }; } },
          { t: 'Abrir el cambio', s: 'En GitHub', enlace: 'https://github.com/' + encodeURIComponent(D.r.dueno || '') + '/' + encodeURIComponent(c.repo) + '/pull/' + c.n }] });
    }
    function desarrolloHtml(E, D) {
      var n = enVista(E, D), C = D.r.comprobados, nc = C && C.filter(function (c) { var h = (c.ts - D.ini) / HORA; return h >= E.a && h < E.b && (!E.sub || c.sub === E.sub); }), P = D.prog && D.prog.filter(function (p) { return !E.sub || p.ruta === E.sub; }), h = '';
      var caja = function (k, v, t, ojo) { return '<button type="button" data-ac="grupo" data-d="' + k + '" class="' + (ojo ? 'ojo' : '') + '" aria-pressed="' + (E.grupo === k) + '"><b>' + (v == null ? '—' : v) + '</b><span>' + t + '</span></button>'; };
      h += '<div class="rv-etapas">' + GRUPOS.map(function (g) { var x = P && P.filter(function (p) { return p.grupo === g[0]; }).length; return caja(g[0], P ? x : null, g[1], x && (g[0] === 'decision' || g[0] === 'frenada')); }).join('') + caja('entraron', D.cambiosDesde == null ? null : n.length, 'Entraron') + caja('comprobados', nc && nc.length, 'Comprobados') + '</div>';
      if (E.grupo === 'comprobados') return h + ((nc || []).map(function (c) { return V.renglon({ t: c.nombre, s: corto(c.sub) + ' · alguien lo vio funcionar', r: V.dcorto(D.dias[Math.floor((c.ts - D.ini) / HORA / 24)]), ac: 'sub', d: c.sub }); }).join('') || '<p class="rv-nada">' + (nc ? 'Nada comprobado en estas fechas. Comprobado es solo lo que alguien probó y vio funcionar.' : 'Sin dato: no pude leer las pruebas.') + '</p>');
      if (E.grupo !== 'entraron') {
        var L = E.grupo === 'quietos' ? frenados(D) : (P || []).filter(function (p) { return E.grupo ? p.grupo === E.grupo : p.grupo !== 'lista'; }), ord = { decision: 0, frenada: 1, trabajando: 2, cola: 3, lista: 4 };
        L = L.slice().sort(function (a, b) { return ord[a.grupo] - ord[b.grupo] || (b.actualizado || 0) - (a.actualizado || 0); });
        h += '<h3>' + (E.grupo === 'quietos' ? 'Sin moverse' : 'En qué va cada tema, ahora') + '</h3>' + (D.prog === undefined ? '<p class="rv-nada">Trayendo en qué va cada tema…</p>' : D.prog === null ? '<div class="rv-aviso"><div><b>Sin los temas</b><span>Progreso no contestó. Lo demás sí está al día.</span></div><button type="button" class="rv-boton" data-otra>Reintentar</button></div>' :
          L.map(function (p) { var z = pasosDe(p, D.linea, D.nombres); z.t = p.corto || p.nombre; z.s = (p.etapa.quien && p.grupo === 'trabajando' ? p.etapa.quien + ' · ' : '') + (p.actualizado ? 'hace ' + V.edad(horasQuieto(D, p)) : corto(p.ruta)); z.ac = 'pedido'; z.d = p.id; return V.pasos(z); }).join('') || '<p class="rv-nada">Nada aquí ahora.</p>');
      }
      if (!E.grupo || E.grupo === 'entraron') h += '<h3>Cambios que entraron en estas fechas</h3>' + (D.cambiosDesde == null ? '<p class="rv-nada">Sin dato: GitHub no contestó.</p>' : n.slice(-60).reverse().map(function (c) { return V.renglon({ t: c.titulo, s: corto(c.sub), r: V.dcorto(D.dias[Math.floor(c.h / 24)]), ac: 'cambio', d: c.id }); }).join('') + (n.length > 60 ? '<p class="rv-nota">Ves los 60 más nuevos de ' + n.length + '. Acerca el tiempo para ver los demás.</p>' : n.length ? '' : '<p class="rv-nada">Ninguno en estas fechas.</p>'));
      return h;
    }
    function gastoHtml(E, D) {
      var P = porParte(D, E.a, E.b), g = gasto(D, E.a, E.b), mx = P.length ? P[0].usd : 0, med = 0, resto = 0, h = '<h3>Por parte · toca una para ver solo esa</h3>';
      if (!D.r.ia) h += '<p class="rv-nada">Sin dato: no pude leer el uso de la IA.</p>';
      /* Planes y voz: lo del día que no salió de una llamada a la IA (solo en días ya cerrados). */
      (D.r.gasto || []).forEach(function (x, d) { var f = x && x.ia != null && cruza(d * 24, 24, E.a, E.b); if (f) resto += Math.max(0, x.alma - x.ia) * f; });
      mx = Math.max(mx, g.medido ? 0 : resto) || 1;
      if (D.r.ia) h += P.map(function (p) { return V.barra({ ac: 'sub', d: p.sub, t: corto(p.sub), f: p.usd / mx, v: dinero(p.usd) + '<small>' + cuantos(Math.round(p.n), 'vez', 'veces') + '</small>', on: E.sub === p.sub, tenue: E.sub && E.sub !== p.sub }); }).join('') || '<p class="rv-nada">Sin uso de la IA en estas fechas.</p>';
      if (!g.medido && resto > .005) h += V.barra({ ac: 'planes', d: '', t: 'Planes y voz', f: resto / mx, v: dinero(resto) + '<small>por día</small>', tenue: !!E.sub });
      if (g.sin) h += '<p class="rv-nota">Sin dato en ' + cuantos(g.sin, 'día', 'días') + ': no los cuento como cero.</p>';
      var ap = [0, 0], hay = 0; (D.r.gasto || []).forEach(function (x, d) { var f = x && cruza(d * 24, 24, E.a, E.b); if (f) { hay = 1; ap[0] += x.desarrollo * f; ap[1] += x.operacion * f; } });
      if (hay) h += '<h3>Aparte: no se suma arriba</h3>' + V.renglon({ t: 'Desarrollo', s: 'Lo que cuesta construir', r: dinero(ap[0]), ac: 'aparte', d: '' }) + V.renglon({ t: 'Operación', s: 'Lo que usa Spacio AM', r: dinero(ap[1]), ac: 'aparte', d: '' });
      return h;
    }
    function rendimientoHtml(E, D) {
      var h = '<h3>Cuánto tarda Alma en contestar</h3>', por = {}, L, mx, ll = [0, 0, 0], hay = 0;
      (D.r.recibos || []).forEach(function (c) { por[c[2]] = 1; });
      L = Object.keys(por).map(function (c) { var s = suma(D.r.recibos, E.a, E.b, c, 3); return { c: c, n: s[0], ms: s[0] ? s[1] / s[0] : 0, e: s[2] }; }).filter(function (x) { return x.n > .3; }).sort(function (a, b) { return b.ms - a.ms; }); mx = L.length ? L[0].ms : 1;
      h += L.map(function (x) { return V.barra({ ac: 'canal', d: x.c, t: canal(x.c), f: x.ms / (mx || 1), v: seg(x.ms) + '<small>' + cuantos(Math.round(x.n), 'pedido', 'pedidos') + '</small>', mal: x.e / x.n > .1 }); }).join('') || '<p class="rv-nada">Sin dato en estas fechas.</p>';
      (D.r.gasto || []).forEach(function (x, d) { var f = x && x.llamadas && cruza(d * 24, 24, E.a, E.b); if (f) { hay = 1; for (var i = 0; i < 3; i++) ll[i] += x.llamadas[i] * f; } });
      h += '<h3>Llamadas</h3>' + (hay ? V.renglon({ t: cuantos(Math.round(ll[0]), 'llamada', 'llamadas') + ', ' + Math.round(ll[1]) + ' min', s: Math.round(ll[0]) ? cuantos(Math.round(ll[2]), 'se cortó', 'se cortaron') + ' (' + Math.round(ll[2] / ll[0] * 100) + ' de cada 100)' : 'Ninguna', ac: 'llamadas', d: '' }) : '<p class="rv-nada">Sin dato en estas fechas.</p>');
      var F = porParte(D, E.a, E.b).filter(function (p) { return p.fallas > .5; }).sort(function (a, b) { return b.fallas - a.fallas; });
      return h + '<h3>Fallas de la IA</h3>' + (!medido(D, E.a, E.b) ? '<p class="rv-nada">Sin dato en estas fechas.</p>' : F.map(function (p) { return V.barra({ ac: 'sub', d: p.sub, t: corto(p.sub), f: p.fallas / F[0].fallas, v: Math.round(p.fallas) + '<small>de ' + Math.round(p.n) + '</small>', on: E.sub === p.sub, tenue: E.sub && E.sub !== p.sub, mal: p.fallas / p.n > .1 }); }).join('') || '<p class="rv-nada">Ninguna en estas fechas.</p>');
    }
    var carril = function (k, t, alto, peso, fn, dice, tipo) { return { k: k, t: t, alto: alto, peso: peso, tipo: tipo, serie: function (E, D, a, b) { return fn(D, a, b, E.sub); }, dice: function (E, D, a, b) { return dice(fn(D, a, b, E.sub)); } }; };
    return {
      id: 'alma', titulo: 'Alma en vivo', estado: { a: 0, b: 24, sub: '', grupo: '', vistos: {} },
      sub: function (E, D) { return 'Al ' + V.dcorto(D.dias[D.hoy]) + (D.r.sin && D.r.sin.length ? ' · sin dato de ' + D.r.sin.map(function (x) { return PARTES[x] || x; }).join(', ') : ''); },
      cargar: function (fresco, R) {
        return Promise.resolve(pedir('reporteVivo', { fresco: !!fresco })).then(hechoOk).then(function (r) {
          var D = datosAlma(r);
          Promise.resolve(pedir('progreso_lista', {})).then(hechoOk).then(function (p) { D.linea = p.linea || []; (p.etapas || []).forEach(function (e) { D.nombres[e.k] = e.t; }); D.prog = p.pedidos || []; }).catch(function () { D.prog = null; }).then(function () { if (R) R.pide(); });
          return D;
        });
      },
      alLlegar: function (E, D) { if (!E.puesto) { E.puesto = 1; E.a = Math.max(0, D.fin - 168); E.b = D.fin; } },
      grafico: V.linea({
        nombre: 'Fechas del reporte. Flechas para moverlas, más y menos para acercar', dias: function (D) { return D.dias; }, ahora: function (D) { return D.ahora; }, conHoras: function (D) { return Math.max(0, D.fin - 72); },
        carriles: [carril('gasto', 'Gasto', .42, 3, function (D, a, b, s) { return gasto(D, a, b, s).usd; }, dinero), carril('tarda', 'Respuesta', .32, 1, tarda, seg, 'trazo'), carril('fallas', 'Fallas', .26, 2, fallas, function (v) { return v == null ? 'sin dato' : String(Math.round(v)); })],
        marcas: function (E, D) { return D.cambios.map(function (c) { return { h: c.h, id: c.id, tenue: !!E.sub && c.sub !== E.sub }; }); }, marcasDesde: function (D) { return D.cambiosDesde; }, marcasT: 'Cambios',
        raro: function (E, D, k, d) { return k === 'tarda' ? false : !!rarosDe(D, k || 'gasto', E.sub)[d]; }, tocaMarca: function (m, E, D, R) { fichaCambio(E, D, m.id, R); }
      }),
      lectura: function (E, D) { var g = gasto(D, E.a, E.b, E.sub); return { t: V.rango(D.dias, E.a, E.b), s: E.sub ? 'Solo ' + corto(E.sub) + ', lo medido' : g.medido ? 'Por hora: solo lo medido' : g.sin ? 'Sin dato en ' + cuantos(g.sin, 'día', 'días') : g.hoy ? 'Hoy es solo lo medido hasta ahora' : 'Todo Alma', limpia: !!E.sub }; },
      limpiar: function (E) { E.sub = ''; E.grupo = ''; },
      atajos: function (E, D) { return [['Hoy', 1], ['3 días', 3], ['Semana', 7], ['Todo', D.dias.length]].map(function (x) { var a = D.fin - x[1] * 24; return { t: x[0], on: Math.abs(E.a - a) < .6 && Math.abs(E.b - D.fin) < .6, hacer: function (e, d, R) { R.lleva({ a: a, b: D.fin }); } }; }); },
      cifras: function (E, D) {
        var g = gasto(D, E.a, E.b, E.sub).usd, t = tarda(D, E.a, E.b, E.sub), f = fallas(D, E.a, E.b, E.sub);
        return [{ antes: g == null ? '' : 'US$', v: g == null ? '—' : g >= 100 ? Math.round(g) : g.toFixed(2), t: g == null ? 'Gasto: sin dato' : 'Gasto' }, { v: t == null ? '—' : (t / 1000).toFixed(1), u: t == null ? '' : 's', t: 'Respuesta' }, { v: f == null ? '—' : Math.round(f), t: 'Fallas' }, { v: D.cambiosDesde == null || E.b <= D.cambiosDesde ? '—' : enVista(E, D).length, t: 'Cambios' }];
      },
      secciones: [
        { id: 'avisos', t: 'Avisos', html: function (E, D) { return avisos(E, D).map(function (a) { return V.aviso({ t: a.t, s: a.s, ac: 'aviso', d: a.id, boton: a.k === 'quietos' ? 'Ver' : 'Resolver' }); }).join('') || '<p class="rv-nada">Nada fuera de lo normal en estas fechas.</p><p class="rv-nota">Te aviso cuando un día gasta más de 2.2 veces lo de sus 7 días anteriores, cuando las fallas pasan de 3 veces, o cuando un trabajo lleva 24 horas quieto.</p>'; } },
        { id: 'gasto', t: 'Gasto', html: gastoHtml }, { id: 'rendimiento', t: 'Rendimiento', html: rendimientoHtml }, { id: 'desarrollo', t: 'Desarrollo', html: desarrolloHtml }
      ],
      acciones: {
        aviso: fichaAviso, pedido: fichaPedido, cambio: fichaCambio,
        sub: function (E, D, d) { E.sub = E.sub === d ? '' : d; }, grupo: function (E, D, d) { E.grupo = E.grupo === d ? '' : d; },
        planes: function (E, D, d, R) { R.ficha({ titulo: 'Planes y voz', texto: 'Lo que se paga por mes y la voz de Alma, repartido por día. No se puede saber qué parte de Alma lo usó.', pregunta: 'Más detalle', opciones: [{ t: 'Ver el gasto completo', s: 'La pantalla de siempre', enlace: 'gasto.html' }] }); },
        aparte: function (E, D, d, R) { R.ficha({ titulo: 'Gasto aparte', texto: 'No es de Alma: por eso no entra en la cifra de arriba.', pregunta: 'Más detalle', opciones: [{ t: 'Ver el gasto completo', s: 'La pantalla de siempre', enlace: 'gasto.html' }] }); },
        canal: function (E, D, d, R) { var s = suma(D.r.recibos, E.a, E.b, d, 3), n = Math.round(s[0]); R.ficha({ titulo: canal(d), texto: cuantos(n, 'pedido', 'pedidos') + ', ' + seg(s[0] ? s[1] / s[0] : null) + ' en promedio. ' + (Math.round(s[2]) ? cuantos(Math.round(s[2]), 'no se pudo contestar', 'no se pudieron contestar') : 'Todos con respuesta') + '.', opciones: [{ t: 'Que Claudio lo haga más rápido', s: 'Busca dónde se va el tiempo', efecto: 'gasta', confirma: 'Claudio abre un trabajo para revisarlo, y eso gasta.', listo: 'Se lo pasé a Claudio', hacer: preguntaClaudio('Revisa por qué Alma tarda en contestar por ' + canal(d) + ' y propón cómo hacerlo más rápido. No cambies nada todavía.') }] }); },
        llamadas: function (E, D, d, R) { R.ficha({ titulo: 'Llamadas', texto: 'Las de los días que ya cerró el reporte de cada día.', opciones: [{ t: 'Que Claudio revise los cortes', s: 'Busca qué tienen en común', efecto: 'gasta', confirma: 'Claudio abre un trabajo para revisarlo, y eso gasta.', listo: 'Se lo pasé a Claudio', hacer: preguntaClaudio('Revisa las llamadas que se cortaron (' + V.rango(D.dias, E.a, E.b) + ') y dime qué tienen en común. No cambies nada todavía.') }, { t: 'Ver las conversaciones', s: 'La pantalla de siempre', enlace: 'conversaciones.html' }] }); }
      },
      tabla: function (E, D) {
        var F = []; for (var d = Math.ceil(E.b / 24 - .001) - 1; d >= Math.floor(E.a / 24 + .001); d--) { var a = d * 24, b = a + 24, f = fallas(D, a, b, E.sub); F.push([V.dcorto(D.dias[d]), dinero(gasto(D, a, b, E.sub).usd), seg(tarda(D, a, b, E.sub)), f == null ? 'sin dato' : Math.round(f), D.cambiosDesde == null || b <= D.cambiosDesde ? 'sin dato' : enVista({ a: a, b: b, sub: E.sub }, D).length]); }
        return { cols: ['Día', 'Gasto', 'Respuesta', 'Fallas', 'Cambios'], filas: F };
      }
    };
  }

  /* ═══ 2 · PENDIENTES, PRUEBAS Y PROYECTOS ═══ */
  var FILAS = [['juan', 'Te espera a ti'], ['claudio', 'Claudio'], ['sesion', 'La sesión'], ['fuera', 'De fuera']];
  var CAPAS = { decidir: ['Decidir', 'punto'], probar: ['Probar', 'pico'], proyecto: ['Proyectos', 'cuadro'] };
  function quien(q) { q = String(q || '').toLowerCase(); return /juan/.test(q) ? 'juan' : /claudio/.test(q) ? 'claudio' : /extern|fuera|terce/.test(q) ? 'fuera' : 'sesion'; }
  function nombreFila(k) { return FILAS.filter(function (f) { return f[0] === k; })[0][1]; }
  /* Pura. ¿Lo que se contesta puede llegarle a otra persona? Esas se abren en su tarjeta, con el texto completo; aquí solo se ve su
     resumen. Se contesta aquí solo lo que se sabe que vuelve a Claudio, a una sesión o a quien preguntó; lo que no se sabe, se abre.
     Decisión 228 (docs/decisiones/228-reporte-vivo.md) */
  var MANDA = /^\s*(?:s[ií],?\s*)?(?:env[ií]|m[aá]nd|publ[ií][cq]|escr[ií]b|cont[eé]st|resp[oó]nd|av[ií]s|d[ií](?:le|les|selo)\b)/i;
  function esEnvio(t, opciones) {
    if ((t.tarjeta && t.tarjeta.envio) || /^(promesa|amenidad|resenas?)$/.test(String(t.origen || ''))) return true;
    if ((opciones || []).some(function (o) { return MANDA.test(String(o)); })) return true;
    return !(/^(proyecto|claude|pr)$/.test(String(t.fuente || '')) || (t.fuente === 'alma' && t.origen === 'vara'));
  }
  /* Pura. Las tres listas en una: cada cosa una sola vez (la tarjeta de un proyecto y el proyecto son lo mismo). */
  function juntar(pv, pe, ahora) {
    /* A Juan solo le esperan las pruebas de elegir (Decisión 075): las demás las prueban los bots, aunque el proyecto diga «por probar». */
    var elige = {}; ((pe && pe.pruebas && pe.pruebas.lista) || []).forEach(function (t) { elige[String(t.id)] = 1; });
    var L = [], ya = {}, h = function (ts) { return Number(ts) ? Math.max(0, (ahora - Number(ts)) / HORA) : null; };
    var pon = function (x) { if (ya[x.id]) return; ya[x.id] = 1; x.sin = x.h == null; if (x.sin) x.h = 0; x.forma = CAPAS[x.capa][1]; x.mal = x.fila === 'juan' && x.h >= 72; L.push(x); };
    /* La copia de un proyecto en lo que pide Alma trae su detalle y si le escribe a alguien. */
    var copia = {}; ((pe && pe.atencion) || []).forEach(function (t) { var i = String(t.id).split('~')[0], c = copia[i] || (copia[i] = { detalle: '', envio: false }); c.detalle = c.detalle || t.detalle || ''; c.envio = c.envio || !!(t.tarjeta && t.tarjeta.envio); });
    ((pv && pv.tarjetas) || []).forEach(function (t) {
      if (t.tipo === 'hecho') { ya[t.rid] = 1; return; } var capa = /^(decidir|revisar|desbloquear)$/.test(t.tipo) ? 'decidir' : t.tipo === 'probar' ? 'probar' : 'proyecto', q = t.preguntas || [], bots = capa === 'probar' && !!pe && !elige['pr:' + t.id];
      var co = copia[t.rid] || {}, ops = q.reduce(function (s, z) { return s.concat(z.o || []); }, []);
      ya['pr:' + t.id] = 1;   // su prueba guiada es la misma cosa
      pon({ id: t.rid, pid: t.id, envio: !!co.envio || esEnvio({ fuente: 'proyecto', tarjeta: t.tarjeta }, ops), detalle: co.detalle || '', capa: capa, tipo: t.tipo, fila: bots ? 'sesion' : quien(t.quien_espera), h: h(t.actualizado), titulo: t.nombre, ruta: (t.ruta && t.ruta.texto) || 'Otro', falta: bots ? 'La prueban los bots' : t.que_falta || '', pasa: t.pasa || '', si_no: t.si_no || '', pasos: t.pasos || [], url: t.url || (t.donde && t.donde[0] && t.donde[0].url) || '', prueba: t.prueba_url || '',
        preguntas: q.map(function (z) { return { id: t.rid + (q.length > 1 ? '~' + z.k : ''), p: z.p, o: z.o || [], r: Number(z.r) || 0 }; }) });
    });
    ((pe && pe.atencion) || []).forEach(function (t) {
      var o = (t.tarjeta && t.tarjeta.opciones) || [], id = String(t.id).split('~')[0], c = t.contexto || {};
      pon({ id: id, capa: 'decidir', tipo: 'alma', envio: esEnvio(t, o), detalle: t.detalle || t.original || '', fila: 'juan', h: h(t.ts), titulo: t.titulo || t.titulo_corto || 'Pendiente', ruta: (t.ruta && t.ruta.texto) || 'Otro', falta: t.resumen || '', pasa: [c.pasaba, c.problema].filter(Boolean).join('\n'), si_no: c.no || '', pasos: t.pasos || [], url: ((t.acciones || [])[0] || {}).url || '', resolver: t.resolver ? t.resolver_texto || 'Ya está' : '',
        preguntas: o.length ? [{ id: String(t.id), p: t.titulo || '', o: o, r: o.indexOf(t.recomendada) }] : [] });
    });
    ((pe && pe.pruebas && pe.pruebas.lista) || []).forEach(function (t) {
      pon({ id: String(t.id), capa: 'probar', tipo: 'elegir', fila: 'juan', h: h(t.ts || t.creado), titulo: t.titulo || t.nombre || 'Prueba', ruta: (t.ruta && t.ruta.texto) || 'Otro', falta: 'Mírala y elige', pasa: '', si_no: '', pasos: [], preguntas: [], prueba: 'prueba.html?id=' + encodeURIComponent(t.id), url: '' });
    });
    return L.sort(function (a, b) { return b.h - a.h; });
  }
  function pendientes(pedir) {
    var G = V.campo({ nombre: 'Aro que escoge pendientes. Flechas para moverlo, más y menos para agrandarlo', filas: FILAS, puntos: function (D) { return D.l; }, visible: function (E, D, x) { return !!E.capas[x.capa] && (!E.ruta || x.ruta === E.ruta); } });
    var elegidos = function (E, D) { return D.l.filter(function (x) { return G.elegido(E, D, x); }); };
    var orden = function (L) { return L.slice().sort(function (a, b) { return (b.fila === 'juan') - (a.fila === 'juan') || (b.capa === 'decidir') - (a.capa === 'decidir') || b.h - a.h; }); };
    var cta = function (x) { return x.envio ? 'Abrirla' : x.preguntas.length ? 'Decidir' : x.prueba && x.fila === 'juan' ? 'Probar' : x.tipo === 'desbloquear' ? 'Hacerlo' : x.tipo === 'revisar' ? 'Revisar' : 'Ver'; };
    var aqui = function (x) { return x.fila === 'juan' && !x.envio; };   // lo que se resuelve en esta hoja
    function opciones(E, D, x) {
      if (x.envio) return [{ t: 'Abrirla para verla completa', enlace: 'inicio.html?ver=pend:' + encodeURIComponent(x.preguntas.length ? x.preguntas[0].id : x.id) }];
      var O = [], P = x.preguntas[0], fuera = function (r) { if (r && r.ok) { if (x.preguntas.length > 1) x.preguntas.shift(); else { D.l = D.l.filter(function (z) { return z.id !== x.id; }); delete E.picks[x.id]; } } return r || { ok: false }; };
      if (P) P.o.forEach(function (o, i) { O.push({ t: o, recomendada: i === P.r, confirma: 'Queda como tu respuesta y el trabajo sigue con ella. Seguir puede gastar.', listo: 'Quedó: ' + o, hacer: function () { return pedir('pendienteResponder', { id: P.id, texto: o, canal: 'hub' }).then(fuera); } }); });
      if (x.tipo === 'revisar') ['Aprobado', 'Necesita cambios'].forEach(function (t) { O.push({ t: t, confirma: 'Queda como tu respuesta y el trabajo sigue con ella. Seguir puede gastar.', listo: 'Quedó: ' + t, hacer: function () { return pedir('pendienteResponder', { id: x.id, texto: t, canal: 'hub' }).then(fuera); } }); });
      if (x.prueba) O.push({ t: 'Probarlo ahora', s: 'Abre la prueba', enlace: x.prueba, boton: 'Probar' });
      if (V.enlace(x.url)) O.push({ t: x.tipo === 'desbloquear' ? 'Ir a hacerlo' : 'Abrir', s: 'Donde se hace', enlace: x.url });
      if (x.tipo === 'desbloquear' || x.resolver || (x.tipo === 'probar' && x.fila === 'juan')) O.push({ t: x.resolver || (x.tipo === 'probar' ? 'Ya lo probé' : 'Ya lo hice'), s: 'Sale de tu lista', confirma: 'Se cierra y sale de tu lista.', listo: 'Anotado', hacer: function () { return pedir('pendienteResolver', { id: x.id }).then(fuera); } });
      if (x.fila !== 'juan') O.push({ t: 'Preguntarle a Claudio cómo va', s: 'Te contesta en su chat', efecto: 'gasta', confirma: 'Le escribe a Claudio, y eso gasta.', listo: 'Le pregunté a Claudio', hacer: function () { return pedir('claudioEscribir', { texto: '¿Cómo va «' + x.titulo + '» y qué falta para terminarlo?' }); } });
      if (x.pid) O.push({ t: 'Ver el proyecto', s: 'Todo su historial', enlace: 'proyectos.html#' + encodeURIComponent(x.pid) });
      else if (x.tipo === 'alma') O.push({ t: 'Contestarlo con tus palabras', s: 'Abre su tarjeta en el inicio', enlace: 'inicio.html?ver=pend:' + encodeURIComponent(x.id) });
      return O;
    }
    function abre(E, D, id, R, cola) {
      var x = D.l.filter(function (z) { return z.id === id; })[0]; if (!x) return; var P = x.envio ? null : x.preguntas[0], q = cola || [], vive = function (i) { return D.l.some(function (z) { return z.id === i; }); };
      var sig = function () { if (vive(id) && x.preguntas.length && x.preguntas[0] !== P) return abre(E, D, id, R, q); var n = q.filter(vive); if (n.length) abre(E, D, n[0], R, n.slice(1)); else R.cierra(); };
      R.ficha({ titulo: x.titulo, texto: [x.ruta + ' · ' + (x.sin ? 'sin fecha' : 'hace ' + V.edad(x.h)) + (q.length ? ' · después ' + (q.length === 1 ? 'queda 1' : 'quedan ' + q.length) : ''), x.pasa, P && P.p !== x.titulo ? P.p : x.falta, x.si_no && 'Si no: ' + x.si_no, x.envio && 'Se contesta en su tarjeta, con el texto completo a la vista.'].filter(Boolean).join('\n'),
        detalle: x.envio || x.detalle === x.falta ? '' : x.detalle, html: x.pasos.length && !x.envio ? '<ul class="rv-pasos">' + x.pasos.map(function (p, i) { return '<li><span>' + esc(String(p)) + '</span><span>' + (i + 1) + '</span></li>'; }).join('') + '</ul>' : '', pregunta: P ? 'Qué decides' : 'Qué hacemos', opciones: opciones(E, D, x), despues: cola || x.preguntas.length > 1 ? sig : null, luego: q.length ? function () { abre(E, D, q[0], R, q.slice(1)); } : null });
    }
    return {
      id: 'pendientes', titulo: 'Pendientes', estado: { capas: { decidir: 1, probar: 1, proyecto: 1 }, ruta: '', aro: null, picks: {}, fila: '' },
      sub: function (E, D) { return D.falta || 'Decisiones, pruebas y proyectos'; },
      cargar: function () {
        var no = function (e) { return { ok: false, error: String((e && e.message) || '') }; }, pide = function (a) { return Promise.resolve(pedir(a, {})).catch(no); };
        return Promise.all([pide('proyectosVer'), pide('pendientes')]).then(function (r) {
          var a = r[0] && r[0].ok !== false, b = r[1] && r[1].ok !== false; if (!a && !b) hechoOk(r[0]);
          return { l: juntar(a ? r[0] : null, b ? r[1] : null, (a && r[0].ahora) || Date.now()), falta: !a ? 'Sin los proyectos: no contestaron' : !b ? 'Sin lo que pide Alma: no contestó' : '' };
        });
      },
      grafico: G,
      lectura: function (E, D) {
        var L = elegidos(E, D), n = Object.keys(E.picks).length, v = L.filter(function (x) { return x.h >= 72; }).length;
        return { t: !D.l.length ? 'Nada abierto' : n ? cuantos(n, 'escogido', 'escogidos') : E.fila ? nombreFila(E.fila) + ': ' + L.length : E.aro ? L.length + ' en el aro' : cuantos(L.length, 'cosa abierta', 'cosas abiertas'), s: E.ruta ? 'Solo ' + corto(E.ruta) : !L.length ? (D.l.length ? 'Mueve el aro a donde hay puntos' : 'Todo al día') : !E.aro && !n && !E.fila ? 'Arrastra para poner el aro, o toca varios' : v ? cuantos(v, 'lleva', 'llevan') + ' 3 días o más' : 'Ninguno lleva 3 días', limpia: !!(n || E.aro || E.fila || E.ruta) };
      },
      limpiar: function (E) { E.aro = null; E.picks = {}; E.fila = ''; E.ruta = ''; },
      atajos: function (E, D) { return Object.keys(CAPAS).map(function (k) { return { t: CAPAS[k][0] + ' ' + D.l.filter(function (x) { return x.capa === k; }).length, on: !!E.capas[k], forma: CAPAS[k][1], hacer: function (e) { e.capas[k] = e.capas[k] ? 0 : 1; if (!e.capas.decidir && !e.capas.probar && !e.capas.proyecto) e.capas = { decidir: 1, probar: 1, proyecto: 1 }; } }; }); },
      cifras: function (E, D) { var L = elegidos(E, D), m = L.reduce(function (s, x) { return Math.max(s, x.h); }, 0); return [{ v: L.filter(function (x) { return x.fila === 'juan'; }).length, t: 'Te esperan' }, { v: L.length, t: 'En total' }, { v: L.filter(function (x) { return x.h >= 24; }).length, t: 'Quietos' }, { v: !L.length ? '—' : m < 24 ? Math.floor(m) : Math.floor(m / 24), u: !L.length ? '' : m < 24 ? 'h' : 'd', t: 'El mayor' }]; },
      secciones: [
        { id: 'lista', t: 'Lo que sigue', html: function (E, D) { var L = orden(elegidos(E, D)), n = L.filter(aqui).length; if (!D.l.length) return '<p class="rv-nada">No hay nada abierto. Todo al día.</p>'; return (n > 1 ? '<button type="button" class="rv-boton todo" data-ac="todos" data-d="">Resolver ' + n + ', uno tras otro</button>' : '') + (L.slice(0, 40).map(function (x) { return V.renglon({ glifo: V.glifo(x.forma, x.mal), t: x.titulo, s: corto(x.ruta) + ' · ' + (x.sin ? 'sin fecha' : V.edad(x.h)) + (x.falta ? ' · ' + (x.falta.length > 90 ? x.falta.slice(0, 89) + '…' : x.falta) : ''), cta: cta(x), ac: 'abre', d: x.id }); }).join('') || '<p class="rv-nada">Nada con lo que elegiste. Mueve el aro o toca «Ver todo».</p>') + (L.length > 40 ? '<p class="rv-nota">Ves 40 de ' + L.length + '. Usa el aro para acercarte.</p>' : ''); } },
        { id: 'proyectos', t: 'Por proyecto', html: function (E, D) { var por = {}, K; D.l.filter(function (x) { return E.capas[x.capa] && (E.ruta || G.elegido(E, D, x)); }).forEach(function (x) { var p = por[x.ruta] || (por[x.ruta] = { n: 0, j: 0 }); p.n++; if (x.fila === 'juan') p.j++; }); K = Object.keys(por).sort(function (a, b) { return por[b].n - por[a].n; }); return K.map(function (k) { var p = por[k]; return V.barra({ ac: 'ruta', d: k, t: corto(k), f: p.n / por[K[0]].n, v: p.n + '<small>' + (p.j ? p.j + (p.j === 1 ? ' tuyo' : ' tuyos') : 'ninguno tuyo') + '</small>', on: E.ruta === k, tenue: E.ruta && E.ruta !== k }); }).join('') || '<p class="rv-nada">Nada con lo que elegiste.</p>'; } }
      ],
      acciones: {
        abre: function (E, D, d, R) { abre(E, D, d, R); }, ruta: function (E, D, d) { E.ruta = E.ruta === d ? '' : d; E.picks = {}; },
        todos: function (E, D, d, R) { var c = orden(elegidos(E, D)).filter(aqui).map(function (x) { return x.id; }); if (c.length) abre(E, D, c[0], R, c.slice(1)); }
      },
      tabla: function (E, D) { return { cols: ['Qué', 'Quién lo tiene', 'Hace'], filas: orden(elegidos(E, D)).map(function (x) { return [x.titulo, nombreFila(x.fila), x.sin ? 'sin fecha' : V.edad(x.h)]; }) }; }
    };
  }
  raiz.SAReporteVivoAlma = { alma: alma, pendientes: pendientes, datosAlma: datosAlma, gasto: gasto, medido: medido, tarda: tarda, fallas: fallas, raros: raros, avisos: avisos, porParte: porParte, pasosDe: pasosDe, juntar: juntar, esEnvio: esEnvio };
})(typeof window !== 'undefined' ? window : this);
