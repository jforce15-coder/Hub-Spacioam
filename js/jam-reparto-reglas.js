/* ── El reparto de Jam Studio: las reglas (lógica pura, sin DOM ni red) ──
   Decisión 152 (docs/decisiones/152-reparto-de-jam-studio.md). Lo que Juan eligió (14-dic-2026, registro «Jam Studio ›
   Monetización»; specs/2026-12-14-jam-studio):
   1. Todo el dinero entra a cuentas de Alma; primero la canción, con un distribuidor que reparte solo.
   2. Alma se queda el 20 % de lo NETO (lo que de verdad le llega, después de plataformas y distribuidor).
   3. El 80 % se reparte entre quienes tocaron 5 min o más, por algoritmo: quien abrió (el anfitrión) 25 % fijo y siempre
      el que más se lleva; el resto por puntos, 40 % tiempo + 60 % reacciones (vistas, reacciones y comentarios) en los
      momentos de cada uno; piso de 5 %; sin reacciones propias ni de bots; cada uno ve su parte y acepta antes de publicar;
      se puede ajustar de común acuerdo antes de publicar.
   4. Si alguien publica con su propia cuenta, sus vistas son suyas: Alma cobra su 20 % solo por la canción.
   Todo en enteros: las partes en puntos básicos (10 000 = 100 %) y el dinero en céntimos. Nadie calcula un reparto a mano:
   lo cuida `node .github/jam-reparto.js`. */
(function (raiz) {
  'use strict';
  var R = {};
  R.TOTAL = 10000;                 // 100 % en puntos básicos
  R.ALMA = 2000;                   // 20 % para Alma, sobre lo neto (Juan, 14-dic-2026)
  R.ANFITRION = 2500;              // 25 % fijo del 80 % para quien abrió (Juan, 14-dic-2026)
  R.PISO = 500;                    // 5 % como mínimo para quien tocó 5 min o más (Juan, 14-dic-2026)
  R.MIN_SEGUNDOS = 300;            // 5 min para entrar al reparto (Juan, 14-dic-2026)
  R.PESO_TIEMPO = 40;              // de los puntos: 40 % por tiempo tocado
  R.PESO_REACCION = 60;            //               60 % por la reacción en sus momentos
  R.TIPOS = ['vista', 'reaccion', 'comentario'];
  R.VIAS = ['cancion', 'streaming', 'redes'];
  /* Qué redes primero (niebla al 22-dic-2026; pedido por Alma: eligió Claudio la recomendada, Juan puede cambiarla). */
  R.REDES_PRIMERO = ['youtube', 'tiktok'];

  var entero = function (n) { n = Math.floor(Number(n)); return isFinite(n) && n > 0 ? n : 0; };
  var idDe = function (p) { return p && (typeof p.id === 'string' || typeof p.id === 'number') ? String(p.id) : ''; };

  /* Las reacciones que cuentan: las de cada momento, sin las de quien está en ese momento (propias) ni las de bots.
     eventos = [{ a: id de quien estaba en su momento, de: id de quien reaccionó, tipo: 'vista'|'reaccion'|'comentario',
     bot: true|false }] → { <id>: { vista, reaccion, comentario } } solo para los ids de participantes. */
  R.reaccionesValidas = function (eventos, participantes) {
    var out = {};
    (Array.isArray(participantes) ? participantes : []).forEach(function (p) {
      var id = idDe(p); if (id) out[id] = { vista: 0, reaccion: 0, comentario: 0 };
    });
    (Array.isArray(eventos) ? eventos : []).forEach(function (e) {
      if (!e || typeof e !== 'object' || e.bot !== false) return;      // sin marca de «no es bot», no cuenta
      var a = String(e.a == null ? '' : e.a), de = String(e.de == null ? '' : e.de);
      if (!out[a] || !de || de === a || R.TIPOS.indexOf(e.tipo) < 0) return;
      out[a][e.tipo]++;
    });
    return out;
  };

  /* Reparte un total en enteros según pesos, con el método del resto mayor (suma exacta). Empates: primero en la lista. */
  var porPesos = function (total, pesos) {
    var suma = pesos.reduce(function (s, w) { return s + w; }, 0);
    if (!(suma > 0)) return pesos.map(function () { return 0; });
    var base = pesos.map(function (w) { return Math.floor(total * w / suma); });
    var resto = total - base.reduce(function (s, v) { return s + v; }, 0);
    var orden = pesos.map(function (w, i) { return { i: i, f: total * w / suma - base[i] }; })
      .sort(function (x, y) { return y.f - x.f || x.i - y.i; });
    for (var k = 0; k < resto; k++) base[orden[k % orden.length].i]++;
    return base;
  };

  /* La propuesta de reparto del 80 % (lo que cada uno ve y acepta antes de publicar).
     participantes = [{ id, anfitrion: true|false, segundos }]; eventos como en R.reaccionesValidas.
     → { ok, partes: [{ id, anfitrion, bp, segundos }], fuera: [ids con menos de 5 min], error } con bp que suman 10 000. */
  R.propuesta = function (participantes, eventos) {
    var l = (Array.isArray(participantes) ? participantes : []).filter(function (p) { return idDe(p); });
    var vistos = {}; l = l.filter(function (p) { var id = idDe(p); if (vistos[id]) return false; vistos[id] = 1; return true; });
    var anfs = l.filter(function (p) { return p.anfitrion === true; });
    if (anfs.length !== 1) return { ok: false, error: 'anfitrion', partes: [], fuera: [] };
    var anf = anfs[0];
    var dentro = l.filter(function (p) { return p === anf || entero(p.segundos) >= R.MIN_SEGUNDOS; });
    var fuera = l.filter(function (p) { return dentro.indexOf(p) < 0; }).map(idDe);
    var ids = dentro.map(idDe);
    if (dentro.length === 1) return { ok: true, partes: [{ id: ids[0], anfitrion: true, bp: R.TOTAL, segundos: entero(anf.segundos) }], fuera: fuera };

    // Los puntos (0..1 por persona, suman 1): 40 % por tiempo, 60 % por reacción. La reacción es el promedio de la parte
    // de cada tipo que tuvo algo (así las vistas, que son muchas, no tapan a los comentarios). Sin reacciones: todo por tiempo.
    var seg = dentro.map(function (p) { return entero(p.segundos); });
    var sumaSeg = seg.reduce(function (s, v) { return s + v; }, 0);
    var tiempo = seg.map(function (v) { return sumaSeg > 0 ? v / sumaSeg : 1 / dentro.length; });
    var reac = R.reaccionesValidas(eventos, dentro);
    var tipos = R.TIPOS.filter(function (t) { return ids.some(function (id) { return reac[id][t] > 0; }); });
    var reaccion = ids.map(function (id) {
      if (!tipos.length) return null;
      return tipos.reduce(function (s, t) {
        var tot = ids.reduce(function (a, j) { return a + reac[j][t]; }, 0);
        return s + reac[id][t] / tot;
      }, 0) / tipos.length;
    });
    var puntos = ids.map(function (id, i) {
      return reaccion[i] === null ? tiempo[i] : (R.PESO_TIEMPO * tiempo[i] + R.PESO_REACCION * reaccion[i]) / 100;
    });

    // 25 % fijo para quien abrió; el 75 % por puntos entre todos (quien abrió también toca).
    var resto = R.TOTAL - R.ANFITRION;
    var bp = porPesos(resto, puntos.map(function (x) { return Math.round(x * 1e6); }));
    var ia = dentro.indexOf(anf);
    bp[ia] += R.ANFITRION;

    // Quien abrió siempre se lleva lo más: lo que alguien tenga por encima, vuelve a quien abrió (puede empatar, no pasarlo).
    var tope = bp[ia];
    bp.forEach(function (v, i) { if (i !== ia && v > tope) { bp[ia] += v - tope; bp[i] = tope; } });

    // Piso de 5 %: lo que le falta a quien quedó abajo sale de lo que los demás tienen por encima del piso, en proporción
    // (no cambia quién va primero). Con tanta gente que el piso no cabe, el piso baja a partes iguales.
    var piso = Math.min(R.PISO, Math.floor(R.TOTAL / dentro.length));
    var falta = bp.reduce(function (s, v) { return s + Math.max(0, piso - v); }, 0);
    if (falta > 0) {
      var sobre = bp.map(function (v) { return Math.max(0, v - piso); });
      var quita = porPesos(falta, sobre);
      bp = bp.map(function (v, i) { return v < piso ? piso : v - quita[i]; });
      tope = bp[ia];    // el redondeo del piso no puede dejar a quien abrió un punto básico abajo
      bp.forEach(function (v, i) { if (i !== ia && v > tope) { bp[ia] += v - tope; bp[i] = tope; } });
    }
    var suma = bp.reduce(function (s, v) { return s + v; }, 0);
    bp[ia] += R.TOTAL - suma;    // cualquier punto básico suelto va a quien abrió (nunca pasa: porPesos suma exacto)

    return {
      ok: true, fuera: fuera,
      partes: dentro.map(function (p, i) { return { id: ids[i], anfitrion: p === anf, bp: bp[i], segundos: seg[i] }; })
    };
  };

  /* ¿Se puede publicar con estas partes? Todos los que están dentro aceptaron, suman 100 %, cada uno tiene su piso y quien
     abrió sigue llevándose lo más (también si las cambiaron de común acuerdo). Si cambian, todos aceptan de nuevo: la
     aceptación guarda la huella de las partes que vio (R.huella). aceptaciones = { <id>: huella } */
  R.huella = function (partes) {
    return (Array.isArray(partes) ? partes : []).map(function (p) { return idDe(p) + ':' + entero(p.bp); }).sort().join('|');
  };
  R.validarPartes = function (partes, aceptaciones) {
    var l = Array.isArray(partes) ? partes : [];
    if (!l.length) return { ok: false, error: 'vacio' };
    var ids = l.map(idDe);
    if (ids.some(function (id) { return !id; }) || ids.filter(function (id, i) { return ids.indexOf(id) !== i; }).length) return { ok: false, error: 'ids' };
    if (l.some(function (p) { return Number(p.bp) !== entero(p.bp) || (l.length > 1 && entero(p.bp) === 0); })) return { ok: false, error: 'enteros' };
    var suma = l.reduce(function (s, p) { return s + entero(p.bp); }, 0);
    if (suma !== R.TOTAL) return { ok: false, error: 'suma' };
    var anfs = l.filter(function (p) { return p.anfitrion === true; });
    if (anfs.length !== 1) return { ok: false, error: 'anfitrion' };
    if (l.some(function (p) { return entero(p.bp) > entero(anfs[0].bp); })) return { ok: false, error: 'anfitrion_mayor' };
    var piso = Math.min(R.PISO, Math.floor(R.TOTAL / l.length));
    if (l.some(function (p) { return entero(p.bp) < piso; })) return { ok: false, error: 'piso' };
    var h = R.huella(l), a = aceptaciones || {};
    var faltan = ids.filter(function (id) { return a[id] !== h; });
    if (faltan.length) return { ok: false, error: 'aceptar', faltan: faltan };
    return { ok: true, huella: h };
  };

  /* ¿Alma cobra su 20 % de este ingreso? La canción siempre (la registra Alma con el distribuidor). Streaming y redes solo
     si se publicó con la cuenta de Alma: con su propia cuenta, las vistas son de quien publica (Juan, 14-dic-2026). */
  R.aplicaVeinte = function (via, cuenta) {
    if (via === 'cancion') return true;
    if (via === 'streaming' || via === 'redes') return cuenta === 'alma';
    return false;
  };

  /* Un ingreso NETO en céntimos (lo que ya le llegó a Alma) → { ok, alma, participantes: [{ id, centavos }] }.
     Alma: 20 % hacia abajo (nunca cobra un céntimo de más); el 80 % por las partes; los céntimos que sobran del redondeo van a
     quien tiene la parte más grande (quien abrió). Con cuenta propia en streaming o redes, no pasa por aquí: R.aplicaVeinte. */
  R.repartir = function (netoCentavos, partes) {
    var n = Number(netoCentavos);
    if (!(n >= 0) || n !== Math.floor(n)) return { ok: false, error: 'neto' };
    var v = R.validarPartes(partes, (Array.isArray(partes) ? partes : []).reduce(function (a, p) { a[idDe(p)] = R.huella(partes); return a; }, {}));
    if (!v.ok) return { ok: false, error: v.error };
    var alma = Math.floor(n * R.ALMA / R.TOTAL), pozo = n - alma;
    var c = partes.map(function (p) { return Math.floor(pozo * entero(p.bp) / R.TOTAL); });
    var mayor = 0; partes.forEach(function (p, i) { if (entero(p.bp) > entero(partes[mayor].bp) || (entero(p.bp) === entero(partes[mayor].bp) && p.anfitrion === true)) mayor = i; });
    c[mayor] += pozo - c.reduce(function (s, x) { return s + x; }, 0);
    return { ok: true, alma: alma, participantes: partes.map(function (p, i) { return { id: idDe(p), centavos: c[i] }; }) };
  };

  /* Para mostrar: 2500 → «25 %», 1234 → «12,34 %». */
  R.textoParte = function (bp) {
    bp = entero(bp); var e = Math.floor(bp / 100), d = bp % 100;
    return e + (d ? ',' + (d < 10 ? '0' : '') + d : '') + ' %';
  };

  if (typeof module === 'object' && module.exports) module.exports = R;
  if (raiz) raiz.JamRepartoReglas = R;
})(typeof window !== 'undefined' ? window : null);
