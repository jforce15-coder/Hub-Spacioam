/* ── El reparto de Jam Studio: las reglas (lógica pura, sin DOM ni red) ──
   Decisión 152 (docs/decisiones/152-reparto-de-jam-studio.md). Lo que Juan eligió (14-dic-2026, registro «Jam Studio ›
   Monetización»; specs/2026-12-14-jam-studio):
   1. Todo el dinero entra a cuentas de Alma; primero la canción, con un distribuidor que reparte solo.
   2. Alma se queda el 20 % de lo NETO (lo que de verdad le llega, después de plataformas y distribuidor).
   3. El 80 % se reparte entre quienes tocaron 5 min o más (también quien abrió), por algoritmo: quien abrió (el anfitrión) 25 % fijo y siempre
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
  var segValidos = function (s) { return typeof s === 'number' && Number.isSafeInteger(s) && s >= 0; };

  /* Las reacciones que cuentan en el momento de cada uno. El momento de cada uno lo da el Director automático
     (JamVivoReglas.director, Decisión 134): `a` es quien estaba en pantalla; con «Tocan juntos» o «Silencio» (se ven todos)
     la reacción no es de nadie en particular y no se anota. No cuentan: las de bots (sin `bot: false`, no cuenta), las de
     quienes tocaron en la sesión (ni la propia ni entre ellos) y las repetidas: una por persona, tipo y quien estaba.
     eventos = [{ a, de, tipo: 'vista'|'reaccion'|'comentario', bot: false }] → { <id>: { vista, reaccion, comentario } }.
     sesion (opcional): todos los que tocaron, también los de menos de 5 min; sus reacciones tampoco cuentan. */
  R.reaccionesValidas = function (eventos, participantes, sesion) {
    var out = {}, deLaSesion = {}, vistas = {};
    (Array.isArray(participantes) ? participantes : []).forEach(function (p) {
      var id = idDe(p); if (id) { out[id] = { vista: 0, reaccion: 0, comentario: 0 }; deLaSesion[id] = 1; }
    });
    (Array.isArray(sesion) ? sesion : []).forEach(function (p) { var id = idDe(p); if (id) deLaSesion[id] = 1; });
    (Array.isArray(eventos) ? eventos : []).forEach(function (e) {
      if (!e || typeof e !== 'object' || e.bot !== false) return;
      var a = String(e.a == null ? '' : e.a), de = String(e.de == null ? '' : e.de);
      if (!out[a] || !de || deLaSesion[de] || R.TIPOS.indexOf(e.tipo) < 0) return;
      var k = JSON.stringify([a, de, e.tipo]);
      if (vistas[k]) return; vistas[k] = 1;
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

  /* Quien abrió siempre se lleva lo más, sin castigar a quien toca más: si alguien lo pasa, los dos (o los que lo pasen)
     quedan empatados en el nivel L donde lo que les sobra, sumado a quien abrió, lo deja justo en L. Así, más puntos nunca
     dan menos parte. v: partes (en números con decimales), ia: quien abrió. */
  var nivelarAnfitrion = function (v, ia) {
    var otros = v.map(function (x, i) { return i; }).filter(function (i) { return i !== ia; })
      .sort(function (x, y) { return v[y] - v[x]; });
    var suma = v[ia], k = 0, L = v[ia];
    while (k < otros.length && v[otros[k]] > L) { suma += v[otros[k]]; k++; L = suma / (k + 1); }
    if (k === 0) return v;
    var out = v.slice(); out[ia] = L;
    for (var j = 0; j < k; j++) out[otros[j]] = L;
    return out;
  };

  /* El piso que le toca a cada uno: 5 %, o menos si con tanta gente no cabe en el 75 % (los 25 % de quien abrió no se tocan). */
  R.pisoPara = function (n) { return n <= 1 ? R.TOTAL : Math.min(R.PISO, Math.floor((R.TOTAL - R.ANFITRION) / (n - 1))); };

  /* La propuesta de reparto del 80 % (lo que cada uno ve y acepta antes de publicar).
     participantes = [{ id, anfitrion: true|false, segundos: entero >= 0 }]; eventos como en R.reaccionesValidas.
     → { ok, partes: [{ id, anfitrion, bp, segundos }], fuera: [ids con menos de 5 min] } con bp que suman 10 000,
       o { ok: false, error: 'vacio'|'ids'|'segundos'|'anfitrion'|'anfitrion_corto'|'muchos' } */
  R.propuesta = function (participantes, eventos) {
    var no = function (error, extra) { var r = { ok: false, error: error, partes: [], fuera: [] }; if (extra) r.ids = extra; return r; };
    var l = Array.isArray(participantes) ? participantes : [];
    if (!l.length) return no('vacio');
    if (l.some(function (p) { return !p || typeof p !== 'object'; })) return no('ids');
    var todos = l.map(idDe);
    if (todos.some(function (id, i) { return !id || todos.indexOf(id) !== i; })) return no('ids');
    var malos = l.filter(function (p) { return !segValidos(p.segundos); }).map(idDe);
    if (malos.length) return no('segundos', malos);
    var anfs = l.filter(function (p) { return p.anfitrion === true; });
    if (anfs.length !== 1) return no('anfitrion');
    var anf = anfs[0];
    if (l.length === 1) return { ok: true, partes: [{ id: idDe(anf), anfitrion: true, bp: R.TOTAL, segundos: anf.segundos }], fuera: [] };
    // Los 5 min valen para todos; quien abrió sin ellos no puede repartir lo de otros (lo decide Juan si pasa).
    if (anf.segundos < R.MIN_SEGUNDOS) return no('anfitrion_corto');
    var dentro = l.filter(function (p) { return p.segundos >= R.MIN_SEGUNDOS; });
    var fuera = l.filter(function (p) { return dentro.indexOf(p) < 0; }).map(idDe);
    var ids = dentro.map(idDe), n = dentro.length, ia = dentro.indexOf(anf);
    if (R.pisoPara(n) < 1) return no('muchos');    // más de 7 501 personas: no cabe ni un punto básico para cada una
    if (n === 1) return { ok: true, partes: [{ id: ids[0], anfitrion: true, bp: R.TOTAL, segundos: anf.segundos }], fuera: fuera };

    // Los puntos (suman 1): 40 % por tiempo, 60 % por reacción. La reacción es el promedio de la parte de cada tipo que tuvo
    // algo (así las vistas, que son muchas, no tapan a los comentarios). Sin reacciones válidas: todo por tiempo.
    var seg = dentro.map(function (p) { return p.segundos; });
    var sumaSeg = seg.reduce(function (s, v) { return s + v; }, 0);
    var tiempo = seg.map(function (v) { return v / sumaSeg; });
    var reac = R.reaccionesValidas(eventos, dentro, l);
    var tipos = R.TIPOS.filter(function (t) { return ids.some(function (id) { return reac[id][t] > 0; }); });
    var puntos = ids.map(function (id, i) {
      if (!tipos.length) return tiempo[i];
      var r = tipos.reduce(function (s, t) {
        return s + reac[id][t] / ids.reduce(function (a, j) { return a + reac[j][t]; }, 0);
      }, 0) / tipos.length;
      return (R.PESO_TIEMPO * tiempo[i] + R.PESO_REACCION * r) / 100;
    });

    // 25 % fijo para quien abrió; el 75 % por puntos entre todos (quien abrió también toca).
    var resto = R.TOTAL - R.ANFITRION;
    var v = puntos.map(function (x) { return resto * x; });
    v[ia] += R.ANFITRION;

    // Piso: lo que le falta a quien quedó abajo sale, en proporción, de lo que los demás tienen por encima del piso y de lo
    // que quien abrió tiene por encima de su 25 %. No cambia quién va primero y los 25 % de quien abrió no se tocan.
    var piso = R.pisoPara(n);
    var falta = v.reduce(function (s, x, i) { return s + (i !== ia ? Math.max(0, piso - x) : 0); }, 0);
    if (falta > 0) {
      var sobre = v.map(function (x, i) { return i === ia ? Math.max(0, x - R.ANFITRION) : Math.max(0, x - piso); });
      var hay = sobre.reduce(function (s, x) { return s + x; }, 0);
      v = v.map(function (x, i) { return i !== ia && x <= piso ? piso : x - falta * sobre[i] / hay; });
    }
    v = nivelarAnfitrion(v, ia);    // después del piso: el empate con quien abrió no lo rompe nadie

    // A enteros: quien quedó en el piso, exacto; los demás por resto mayor. Un empate roto por el redondeo vuelve a quien abrió.
    var enPiso = v.map(function (x, i) { return i !== ia && x <= piso + 1e-9; });
    var libres = v.map(function (x, i) { return enPiso[i] ? 0 : Math.round(x * 1e6); });
    var bp = porPesos(R.TOTAL - piso * enPiso.filter(Boolean).length, libres)
      .map(function (x, i) { return enPiso[i] ? piso : x; });
    bp.forEach(function (x, i) { if (i !== ia && x > bp[ia]) { var d = x - bp[ia]; bp[i] -= d; bp[ia] += d; } });

    return {
      ok: true, fuera: fuera,
      partes: dentro.map(function (p, i) { return { id: ids[i], anfitrion: p === anf, bp: bp[i], segundos: seg[i] }; })
    };
  };

  /* ¿Se puede publicar con estas partes? Todos los que están dentro aceptaron, suman 100 %, cada uno tiene su piso y quien
     abrió sigue llevándose lo más (también si las cambiaron de común acuerdo). Si cambian, todos aceptan de nuevo: la
     aceptación guarda la huella de las partes que vio (R.huella). aceptaciones = { <id>: huella } */
  R.huella = function (partes) {
    return JSON.stringify((Array.isArray(partes) ? partes : []).map(function (p) { return [idDe(p), entero(p.bp)]; })
      .sort(function (x, y) { return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0; }));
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
    var piso = R.pisoPara(l.length);
    if (l.some(function (p) { return entero(p.bp) < piso; })) return { ok: false, error: 'piso' };
    var h = R.huella(l), a = aceptaciones || {};
    var faltan = ids.filter(function (id) { return a[id] !== h; });
    if (faltan.length) return { ok: false, error: 'aceptar', faltan: faltan };
    return { ok: true, huella: h };
  };

  /* ¿Alma cobra su 20 % de este ingreso? La canción siempre (la registra Alma con el distribuidor). Streaming y redes solo
     si se publicó con la cuenta de Alma: con su propia cuenta, las vistas son de quien publica (Juan, 14-dic-2026).
     → true | false; null si la vía no es una de R.VIAS. */
  R.aplicaVeinte = function (via, cuenta) {
    if (via === 'cancion') return true;
    if (via === 'streaming' || via === 'redes') return cuenta === 'alma';
    return null;    // una vía que no existe no es «no cobra»: quien llama tiene que avisar
  };

  /* Un ingreso NETO en céntimos (lo que ya le llegó a Alma) → { ok, alma, participantes: [{ id, centavos }] }.
     Alma: 20 % hacia abajo (nunca cobra un céntimo de más); el 80 % por las partes; los céntimos que sobran del redondeo van a
     quien tiene la parte más grande (quien abrió). Con cuenta propia en streaming o redes, no pasa por aquí: R.aplicaVeinte. */
  R.repartir = function (netoCentavos, partes) {
    var n = netoCentavos;
    if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0 || !Number.isSafeInteger(n * R.TOTAL)) return { ok: false, error: 'neto' };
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
