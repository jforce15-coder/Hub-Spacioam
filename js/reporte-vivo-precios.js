/* ═══ PRECIOS DEL DÍA · qué dice su Reporte vivo (Juan, 29-dic-2026: «el análisis […] para todas las propiedades y que evaluáramos
   y cambiáramos precios a diario de forma inteligente») ═══
   Decisión 248 (docs/decisiones/248-precios-del-dia.md) · la pieza es js/reporte-vivo.js (Decisión 228).
   El gráfico son las noches de estancia que vienen: cada barra es el ingreso por noche disponible de esa noche. Pasar el dedo
   elige un tramo de noches y cambia a la vez las cifras y la lista de lo que cambiaría, con su razón. Es un ENSAYO: aquí nada
   escribe en Hospitable ni manda nada; las acciones solo abren el detalle.
   Los datos los deja la corrida de la madrugada (apps-script/preciosdia.js, acción preciosVivo). Sin dependencias. */
(function (raiz) {
  'use strict';
  var V = raiz.SAReporteVivo;
  var MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], DIA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  var MOTIVO = { sin_calendario: 'Hospitable no dio su calendario', apagada: 'Apagada en la hoja', no_tocar: 'La hoja dice que no se toca', sin_habitaciones: 'Sin habitaciones en la hoja',
    sin_comparables: 'Sin comparables suficientes', sin_base: 'Su grupo todavía no tiene base', sin_techo: 'Sin techo en la hoja', piso_sobre_techo: 'El piso queda sobre el techo' };
  function fcorta(f) { var d = new Date(f + 'T12:00:00Z'); return isNaN(d) ? '' : DIA[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MES[d.getUTCMonth()]; }
  /* El dinero como llega: la bitácora en unidades y el resto en centavos (cent = true). Lo que no se leyó es «sin dato». Pura. */
  function monto(v, moneda, cent) { return v == null ? 'sin dato' : (moneda ? moneda + ' ' : '') + (cent ? v / 100 : v).toFixed(2).replace(/\.00$/, ''); }
  function pct(c) { var p = c[2] ? Math.round((c[3] / c[2] - 1) * 1000) / 10 : 0; return (p > 0 ? '+' : '−') + String(Math.abs(p)).replace('.', ',') + ' %'; }
  /* Lo que dice el reporte de un tramo de noches (de la a a la b, contadas desde hoy) en una moneda. Pura. */
  function tramo(D, mon, a, b) {
    var F = ((D.fechas || {})[mon] || []).slice(a, b + 1), v = 0, r = 0, ing = 0, desde = F.length ? F[0][0] : '', hasta = F.length ? F[F.length - 1][0] : '';
    F.forEach(function (x) { v += x[1]; r += x[2]; ing += x[3]; });
    var C = []; (D.cambios || []).forEach(function (c, i) { if (c[4] === mon && c[0] >= desde && c[0] <= hasta) C.push({ i: i, c: c }); });
    C.sort(function (x, y) { return Math.abs(y.c[3] / y.c[2] - 1) - Math.abs(x.c[3] / x.c[2] - 1); });
    return { noches: F.length, vend: v, res: r, por_noche: v ? Math.round(ing / v) : null, ocup: v ? Math.round(100 * r / v) : null, cambios: C, desde: desde, hasta: hasta,
      sube: C.filter(function (x) { return x.c[3] > x.c[2]; }).length, baja: C.filter(function (x) { return x.c[3] < x.c[2]; }).length };
  }
  function precios(pedir) {
    /* La moneda que se mira: la que eligió, o la de más noches disponibles. */
    var monedas = function (D) { var F = D.fechas || {}, n = function (k) { return F[k].reduce(function (t, x) { return t + x[1]; }, 0); }; return Object.keys(F).sort(function (a, b) { return n(b) - n(a) || (a < b ? -1 : 1); }); };
    var mon = function (E, D) { var M = monedas(D); return M.indexOf(E.mon) >= 0 ? E.mon : (M[0] || ''); };
    var N = function (E, D) { return ((D.fechas || {})[mon(E, D)] || []).length; };
    var ab = function (E, D) { var n = N(E, D); return E.a == null ? [0, n - 1] : [V.lim(E.a, 0, n - 1), V.lim(E.b, 0, n - 1)]; };
    var T = function (E, D) { var q = ab(E, D); return tramo(D, mon(E, D), q[0], q[1]); };
    var noche = function (x, w, n) { return V.lim(Math.floor((x - 16) / ((w - 32) / Math.max(1, n))), 0, Math.max(0, n - 1)); };
    var titulo = function (E, D) { var t = T(E, D); return !t.noches ? 'Sin datos todavía' : E.a == null ? 'Próximas ' + t.noches + ' noches' : t.desde === t.hasta ? fcorta(t.desde) : fcorta(t.desde) + ' a ' + fcorta(t.hasta); };
    var otras = function (D) { return (D.props || []).map(function (p, i) { return { i: i, p: p }; }).filter(function (x) { return x.p.e !== 'ok' || x.p.d || x.p.v || x.p.f; }); };
    var porque = function (p) { return p.e !== 'ok' ? (p.m || MOTIVO[p.e] || 'Sin propuesta') : p.d ? 'Tiene los precios dinámicos de Hospitable: no se puede escribir' : p.v ? 'La mueve otra herramienta o una persona' : 'Lleva mucho sin reservas nuevas: no es el precio'; };
    return {
      id: 'precios', titulo: 'Precios del día', estado: { a: null, b: null, mon: '' },
      cargar: function () { return pedir('preciosVivo').then(function (r) { if (!r || !r.ok) throw new Error((r && r.error) || 'El Hub no contestó.'); return r; }); },
      sub: function (E, D) { return D.aviso || ('Ensayo del ' + (D.dia ? fcorta(D.dia) : 'día') + ' · nada se escribió en Hospitable'); },
      grafico: {
        nombre: 'Noches de estancia',
        valor: function (E, D) { var q = ab(E, D), n = N(E, D); return { pct: n ? q[0] / n * 100 : 0, t: titulo(E, D) }; },
        svg: function (E, D, w, h) {
          var m = mon(E, D), F = (D.fechas || {})[m] || [], n = F.length, x0 = 16, W = w - 32, base = h - 26, alto = Math.max(20, base - 34), q = ab(E, D), s = '';
          var texto = function (x, y, t, c) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" class="' + (c || '') + '">' + V.esc(t) + '</text>'; };
          s += texto(x0, 16, 'Ingreso por noche disponible', 'n') + texto(x0 + W, 16, monto(T(E, D).por_noche, m, true), 'v d');
          if (!n) return s + texto(x0 + W / 2, base - 10, 'sin dato', 'c');
          var bw = W / n, mx = 0, cam = {}; F.forEach(function (x) { if (x[1]) mx = Math.max(mx, x[3] / x[1]); });
          (D.cambios || []).forEach(function (c) { if (c[4] === m) cam[c[0]] = 1; });
          if (E.a != null) s += '<rect x="' + (x0 + q[0] * bw).toFixed(1) + '" y="24" width="' + ((q[1] - q[0] + 1) * bw).toFixed(1) + '" height="' + (base - 22).toFixed(1) + '" rx="7" class="banda"/>';
          F.forEach(function (x, i) {
            var v = x[1] ? x[3] / x[1] : 0, al = Math.max(1.5, mx ? v / mx * alto : 0), on = E.a == null || (i >= q[0] && i <= q[1]), X = x0 + i * bw;
            s += '<rect x="' + (X + 1).toFixed(1) + '" y="' + (base - al).toFixed(1) + '" width="' + Math.max(1, bw - 2).toFixed(1) + '" height="' + al.toFixed(1) + '" rx="' + Math.min(3, bw / 3).toFixed(1) + '" class="cla"' + (on ? '' : ' opacity=".42"') + '/>';
            if (cam[x[0]]) s += '<circle cx="' + (X + bw / 2).toFixed(1) + '" cy="' + (base - al - 6).toFixed(1) + '" r="2.2" class="mal"' + (on ? '' : ' opacity=".42"') + '/>';
            if (i % 7 === 0 && X < x0 + W - 40) s += texto(X, h - 6, fcorta(x[0]).replace(/^\S+ /, ''));
          });
          return s + '<path d="M' + x0 + ' ' + base + 'L' + (x0 + W) + ' ' + base + '" class="hilo"/>';
        },
        baja: function (p, g, E, D) { g.n0 = noche(p.x, g.w, N(E, D)); E.a = E.b = g.n0; },
        mueve: function (p, antes, g, E, D) { var i = noche(p.x, g.w, N(E, D)), o = g.n0 == null ? i : g.n0; E.a = Math.min(o, i); E.b = Math.max(o, i); },
        tecla: function (dx, dy, dz, E, D) {
          var n = N(E, D), q = ab(E, D); if (!n) return;
          if (E.a == null) { E.a = E.b = 0; return; }
          if (dz || dy) { E.b = V.lim(q[1] + (dz || dy), q[0], n - 1); return; }
          var d = V.lim(dx, -q[0], n - 1 - q[1]); E.a = q[0] + d; E.b = q[1] + d;
        }
      },
      lectura: function (E, D) { return { t: titulo(E, D), s: 'Ensayo: nada se escribió en Hospitable', limpia: E.a != null }; },
      limpiar: function (E) { E.a = E.b = null; },
      atajos: function (E, D) { var M = monedas(D), m = mon(E, D); return M.length < 2 ? [] : M.map(function (k) { return { t: k, on: k === m, hacer: function (E2) { E2.mon = k; } }; }); },
      cifras: function (E, D) {
        var t = T(E, D), m = mon(E, D);
        return [{ v: monto(t.por_noche, m, true), t: 'por noche disponible' }, { v: t.ocup == null ? 'sin dato' : String(t.ocup), u: t.ocup == null ? '' : '%', t: 'vendido' }, { v: String(t.sube), t: t.sube === 1 ? 'noche sube' : 'noches suben' }, { v: String(t.baja), t: t.baja === 1 ? 'noche baja' : 'noches bajan' }];
      },
      secciones: [
        { id: 'cambios', t: 'Qué cambiaría', html: function (E, D) {
          var t = T(E, D); if (!t.cambios.length) return '<p class="rv-nada">' + (D.dia ? 'Ninguna noche cambiaría en estas fechas.' : 'Todavía no ha corrido ninguna vez.') + '</p>';
          return '<p class="rv-nota">Lo que cambiaría y por qué. Es un ensayo: nada se escribió en Hospitable.</p>' + t.cambios.slice(0, 60).map(function (x) {
            var c = x.c; return V.renglon({ ac: 'ver', d: x.i, t: c[1], s: fcorta(c[0]) + ' · ' + monto(c[2], c[4]) + ' → ' + monto(c[3], c[4]) + (c[6] === 'no_escribible' ? ' · no se puede escribir' : ''), r: pct(c) });
          }).join('') + (t.cambios.length > 60 ? '<p class="rv-nota">Y ' + (t.cambios.length - 60) + ' más: elige menos noches en el gráfico.</p>' : '');
        } },
        { id: 'grupos', t: 'Por grupo', html: function (E, D) {
          var G = D.grupos || []; if (!G.length) return '<p class="rv-nada">Todavía no hay grupos.</p>';
          return '<p class="rv-nota">Ingreso por noche disponible de cada grupo, sin contar lo bloqueado.</p>' + G.map(function (g, i) {
            return V.renglon({ ac: 'grupo', d: i, t: g[0], s: g[1] + ' u · ' + g[5] + ' % vendido' + (g[7] || g[8] ? ' · suben ' + g[7] + ', bajan ' + g[8] : ''), r: monto(g[6], g[2], true) });
          }).join('');
        } },
        { id: 'otras', t: 'Sin propuesta', html: function (E, D) {
          var L = otras(D); if (!L.length) return '<p class="rv-nada">Todas las propiedades tuvieron cuenta y ninguna está marcada.</p>';
          return '<p class="rv-nota">Las que no tienen propuesta, las que no se pueden escribir y las que mueve otra herramienta o una persona.</p>' + L.slice(0, 80).map(function (x) { return V.renglon({ ac: 'prop', d: x.i, t: x.p.n, s: porque(x.p), r: 'Por qué' }); }).join('');
        } }
      ],
      acciones: {
        ver: function (E, D, d, R) {
          var c = (D.cambios || [])[+d]; if (!c) return;
          R.ficha({ titulo: c[1], texto: fcorta(c[0]) + ': ' + monto(c[2], c[4]) + ' → ' + monto(c[3], c[4]) + ' (' + pct(c) + ')', detalle: c[5] + (c[6] === 'no_escribible' ? ' Esta propiedad tiene los precios dinámicos de Hospitable encendidos: mientras los tenga, no se le puede escribir el precio desde afuera.' : '') + ' Es un ensayo: nada se escribió en Hospitable.' });
        },
        grupo: function (E, D, d, R) {
          var g = (D.grupos || [])[+d]; if (!g) return;
          R.ficha({ titulo: g[0], texto: g[1] + ' unidades · ' + g[5] + ' % vendido · ' + monto(g[6], g[2], true) + ' por noche disponible', detalle: (g[3] ? 'Su base es ' + monto(g[3], g[2], true) + (g[9] ? ' entre semana y ' + monto(g[9], g[2], true) + ' viernes y sábado' : '') + (g[4] === 'hoja' ? ', la de la hoja.' : g[4] === 'vendido' ? ', calculada con lo ya vendido.' : ', calculada con la primera foto de sus precios.') : 'Todavía no tiene base.') + ' En el ensayo de hoy suben ' + g[7] + ' noches y bajan ' + g[8] + '. Se mide el ingreso del grupo y no el de cada unidad: bajar una sola le quita reservas a sus vecinas.' });
        },
        prop: function (E, D, d, R) {
          var p = (D.props || [])[+d]; if (!p) return;
          R.ficha({ titulo: p.n, texto: porque(p), detalle: [p.s || p.b ? 'En el ensayo de hoy suben ' + (p.s || 0) + ' noches y bajan ' + (p.b || 0) + '.' : '', p.d ? 'Tiene los precios dinámicos de Hospitable encendidos: no se puede escribir.' : '', p.v ? 'Algún precio de noche libre cambió de un día al otro sin un cambio de esta cuenta.' : '', p.f ? 'Bajar más ya no ayuda: toca mirar fotos, título, reseñas o estadía mínima.' : ''].filter(Boolean).join(' ') || 'Sin más detalle.' });
        }
      },
      tabla: function (E, D) {
        var m = mon(E, D), q = ab(E, D), F = ((D.fechas || {})[m] || []).slice(q[0], q[1] + 1);
        return { cols: ['Noche', 'Por noche disponible', 'Vendido', 'Suben', 'Bajan'], filas: F.map(function (x, k) { var t = tramo(D, m, q[0] + k, q[0] + k); return [fcorta(x[0]), monto(t.por_noche, m, true), t.ocup == null ? 'sin dato' : t.ocup + ' %', t.sube, t.baja]; }) };
      }
    };
  }
  raiz.SAReporteVivoPrecios = { precios: precios, tramo: tramo, monto: monto, fcorta: fcorta };
})(typeof window !== 'undefined' ? window : this);
