/* Jam Studio · EL PERFIL DE MÚSICA (Juan, 17-dic-2026: «así como hicimos el perfil de usuario del app Body Skills… para el
   área de música… los skills de la persona, las herramientas, los logros obtenidos»; specs/2026-12-17-perfil-oficio,
   Decisión 088 (docs/decisiones/088-perfil-de-oficio.md)). Lo pinta la pieza del Núcleo común (js/sa-perfil-oficio.js).
   Jam Studio suena y guarda en el aparato sin sesión (Decisión 065): aquí se CUENTA lo que la persona hace mientras toca
   (notas por instrumento, pistas grabadas, capas, estilos, Escuchar, Alma sigue, Favoritos) en este aparato
   (localStorage «alma_jam_oficio_v1»; nunca el audio ni lo que toca, solo cuántas veces). De esos números salen:
     · Skills: las técnicas (grabar a tiempo, armar capas, sacar de oído, tocar con Alma, explorar ritmos, guardar ideas) y
       lo que más toca, con su punto (Empezando · Ya suena · Fluida).
     · Herramientas: los instrumentos de Jam Studio, con cuánto los tocó (tocar uno lo abre).
     · Logros: la lista cerrada LOGROS (UNA sola, aquí). Con sesión suben al Hub (perfil_oficio, apps-script/perfiloficio.js,
       que solo acepta estas claves) y quedan con los demás logros de la persona (logros.js, Núcleo común).
   API: JamOficio.anotar(que, k)  que: nota (k = instrumento) · pista (k = cuántas capas suenan) · estilo (k = id) ·
                                  escuchar · alma · favorito
        JamOficio.abrir(op)       op: { instrumento(k), nombres: { kal: 'Kalimba', … } } → el perfil encima de Jam Studio
        JamOficio.datos() · JamOficio.ganados() · JamOficio.nivel()  (para las pruebas)
   Tu estilo (cómo se ve el perfil) lo pone la pieza común; aquí solo se le pasa lo guardado en el Hub y pedir().
   Un solo bucle: ninguno (un setTimeout para guardar, uno para avisar). */
(function (w, d) {
  if (w.JamOficio) return;
  var LLAVE = 'alma_jam_oficio_v1', AVISADOS = 'alma_jam_oficio_avisados', ESTILOS_TOTAL = 40;
  var INSTR = [['kal', 'Kalimba'], ['pno', 'Piano'], ['sin', 'Sinte'], ['flt', 'Flauta'], ['pad', 'Pads'], ['rit', 'Ritmos']];
  var IC = {
    kal: '<rect x="4" y="6" width="16" height="13" rx="3"/><path d="M7.5 6V3.5M10 6V2.5M12 6V2M14 6V2.5M16.5 6V3.5"/><circle cx="12" cy="14" r="2.2"/>',
    pno: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7.5 5v14M12 5v14M16.5 5v14"/><path d="M6 5v7.5M10 5v7.5M15 5v7.5"/>',
    sin: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="7.5" cy="10" r="1.6"/><circle cx="12" cy="10" r="1.6"/><path d="M15 10h3.5M5 14.5h14"/>',
    flt: '<path d="M4 17L17 4l3 3L7 20z"/><circle cx="10" cy="13" r=".8"/><circle cx="12.5" cy="10.5" r=".8"/><circle cx="15" cy="8" r=".8"/>',
    pad: '<circle cx="8" cy="8" r="3.5"/><circle cx="16" cy="8" r="3.5"/><circle cx="8" cy="16" r="3.5"/><circle cx="16" cy="16" r="3.5"/>',
    rit: '<path d="M4 12h3l2-6 3 12 2-8 2 4h4"/>',
    grabar: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>',
    capas: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    oido: '<path d="M8 15c-1.5-1-2.5-3-2.5-5a6.5 6.5 0 0 1 13 0c0 3-2 4-3 5.5S14 19 12 19.5"/><path d="M10 10a2.5 2.5 0 0 1 5 0"/>',
    alma: '<path d="M6.5 15L10 7l3.5 8M13.5 15L17 7l3.5 8"/>',
    estrella: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7z"/>',
    nota: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3z"/>'
  };
  /* «Crea tu video» (Video de artista, T1; specs/2026-12-17-videos-artista): abre el Modo creador en modo artista, directo
     al Tablero de corcho (Juan eligió B · Tablero primero, 17-dic-2026). */
  var VIDEO_URL = '/alma/creador.html?modo=artista';
  /* LA lista de logros de música (con sesión, el Hub acepta solo estas claves: PO_MUSICA_CLAVE_). */
  var LOGROS = [
    { clave: 'primera-pista', titulo: 'Tu primera pista', texto: 'Grabaste a tiempo con el pedal.', icono: 'grabar', puntos: 3, si: function (x) { return x.pistas >= 1; } },
    { clave: 'pistas-10', titulo: 'Diez pistas', texto: 'Diez pistas grabadas en Jam Studio.', icono: 'grabar', puntos: 4, si: function (x) { return x.pistas >= 10; } },
    { clave: 'oido', titulo: 'Sacaste el tono de oído', texto: 'Escuchar encontró el tono y el tempo.', icono: 'oido', puntos: 4, si: function (x) { return x.escuchar >= 1; } },
    { clave: 'con-alma', titulo: 'Tocaste con Alma', texto: 'Alma siguió tu ritmo.', icono: 'alma', puntos: 3, si: function (x) { return x.alma >= 1; } },
    { clave: 'estilos-5', titulo: 'Cinco estilos', texto: 'Probaste cinco estilos de ritmo.', icono: 'rit', puntos: 4, si: function (x) { return nEstilos(x) >= 5; } },
    { clave: 'favorito', titulo: 'Tu primera idea guardada', texto: 'Guardaste algo en Favoritos.', icono: 'estrella', puntos: 2, si: function (x) { return x.favs >= 1; } }
  ].concat(INSTR.filter(function (i) { return i[0] !== 'rit'; }).map(function (i) {
    return { clave: 'inst:' + i[0], titulo: 'Ahora tocas ' + i[1].toLowerCase(), texto: 'Treinta notas con ' + i[1].toLowerCase() + '.', icono: i[0], puntos: 3, si: function (x) { return (x.notas[i[0]] || 0) >= 30; } };
  }));
  var NIVELES = [[0, 'Oyente'], [6, 'Aprendiz'], [18, 'Músico de casa'], [40, 'Músico seguro'], [80, 'Productor de casa']];
  var D = null, tGuardar = 0, tAvisar = 0, capa = null;

  function vacio() { return { notas: {}, pistas: 0, capas: 0, estilos: {}, escuchar: 0, alma: 0, favs: 0, desde: new Date().toISOString().slice(0, 10) }; }
  function leer() {
    if (D) return D;
    var o = null; try { o = JSON.parse(localStorage.getItem(LLAVE) || 'null'); } catch (e) { o = null; }
    D = Object.assign(vacio(), o && typeof o === 'object' ? o : {});
    if (!D.notas || typeof D.notas !== 'object') D.notas = {};
    if (!D.estilos || typeof D.estilos !== 'object') D.estilos = {};
    return D;
  }
  function guardar() { clearTimeout(tGuardar); tGuardar = setTimeout(function () { try { localStorage.setItem(LLAVE, JSON.stringify(D)); } catch (e) {} }, 1500); }
  function nEstilos(x) { return Object.keys(x.estilos || {}).length; }
  function svg(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[k] || IC.nota) + '</svg>'; }
  function ganados() { var x = leer(); return LOGROS.filter(function (l) { return l.si(x); }); }
  function nivel() {
    var x = leer(), pts = ganados().reduce(function (s, l) { return s + l.puntos; }, 0) + Math.floor(x.pistas / 2);
    var n = 1; NIVELES.forEach(function (v, i) { if (pts >= v[0]) n = i + 1; });
    var sig = NIVELES[n] ? NIVELES[n][0] : null;
    return { n: n, nombre: NIVELES[n - 1][1], puntos: pts, desde: NIVELES[n - 1][0], siguiente: sig, faltan: sig == null ? 0 : sig - pts };
  }
  function punto(n) { return n >= 300 ? 'Fluida' : n >= 30 ? 'Ya suena' : n > 0 ? 'Empezando' : 'Por probar'; }

  /* ── Contar ── */
  function anotar(que, k) {
    var x = leer();
    if (que === 'nota') { if (!/^[a-z]{3}$/.test(String(k))) return; x.notas[k] = (x.notas[k] || 0) + 1; }
    else if (que === 'pista') { x.pistas++; x.capas = Math.max(x.capas, Number(k) || 0); }
    else if (que === 'estilo') { if (!/^[\w-]{1,24}$/.test(String(k))) return; x.estilos[k] = 1; x.notas.rit = (x.notas.rit || 0) + 1; }
    else if (que === 'escuchar') x.escuchar++;
    else if (que === 'alma') x.alma++;
    else if (que === 'favorito') x.favs++;
    else return;
    guardar();
    clearTimeout(tAvisar); tAvisar = setTimeout(avisarNuevos, 1200);
  }
  /* Un logro nuevo se avisa una sola vez en este aparato (la pieza común SALogros, si la página la cargó): C y luego A, los de
     una tanda en un solo aviso. Decisión 101 (docs/decisiones/101-aviso-de-logro-c-y-luego-a.md) */
  function avisados() { try { var a = JSON.parse(localStorage.getItem(AVISADOS) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function avisarNuevos() {
    var ya = avisados(), nuevos = ganados().filter(function (l) { return ya.indexOf(l.clave) < 0; });
    if (!nuevos.length) return;
    try { localStorage.setItem(AVISADOS, JSON.stringify(ya.concat(nuevos.map(function (l) { return l.clave; })))); } catch (e) {}
    if (w.SALogros) SALogros.avisar(nuevos.map(function (l) { return { id: l.clave, titulo: l.titulo, texto: l.texto, icono: l.icono }; }), function () {});
    subir();
  }
  /* Con sesión, lo ganado aquí sube al Hub (sin sesión, se queda en el aparato y no pasa nada). */
  var HUB = 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec';
  function sesion() { return w.SASesion && SASesion.leer && SASesion.leer(); }
  /* Una sola forma de pedirle algo al Hub con la sesión (subir los logros y «Tu estilo» del perfil). */
  function pedir(action, cuerpo) {
    var ses = sesion(); if (!ses || !w.fetch) return Promise.resolve(null);
    return fetch(HUB, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, cache: 'no-store', body: JSON.stringify(Object.assign({}, cuerpo, { hub: 1, action: action, session: ses })) })
      .then(function (r) { return r.json(); }).catch(function () { return null; });
  }
  function subir() {
    var g = ganados().map(function (l) { return { clave: l.clave, titulo: l.titulo, texto: l.texto, icono: l.icono, puntos: l.puntos }; });
    return pedir('perfil_oficio', { modulo: 'musica', ganados: g });
  }

  /* ── El perfil ── */
  var ARTE = '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;background:#0E0E0D"><defs><filter id="jo-b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter></defs>' +
    '<g filter="url(#jo-b)" opacity=".75"><circle cx="110" cy="120" r="46" fill="#F0A64A"/><circle cx="250" cy="96" r="38" fill="#7EC8E3"/><circle cx="300" cy="190" r="44" fill="#B79CE8"/><circle cx="170" cy="210" r="34" fill="#EE7B62"/></g>' +
    '<g fill="none" stroke="rgba(237,232,225,.55)" stroke-width="2"><circle cx="110" cy="120" r="40"/><circle cx="250" cy="96" r="32"/><circle cx="300" cy="190" r="38"/><circle cx="170" cy="210" r="28"/></g></svg>';
  function cfg(op, hubR) {
    var x = leer(), n = nivel(), g = ganados(), tiene = {}; g.forEach(function (l) { tiene[l.clave] = 1; });
    var yo = w.SASesion && SASesion.perfilRapido ? SASesion.perfilRapido() : null;
    var nombre = (hubR && hubR.nombre) || String((yo && yo.nombre) || '').split(/\s+/)[0] || 'Tú';
    var de = n.desde, pct = n.siguiente ? Math.max(6, Math.min(100, Math.round(100 * (n.puntos - de) / Math.max(1, n.siguiente - de)))) : 100;
    var tocados = INSTR.filter(function (i) { return (x.notas[i[0]] || 0) > 0; }).sort(function (a, b) { return (x.notas[b[0]] || 0) - (x.notas[a[0]] || 0); });
    var tec = [
      { t: 'Grabar a tiempo', s: x.pistas ? x.pistas + (x.pistas === 1 ? ' pista' : ' pistas') : 'Graba con el pedal', ok: x.pistas >= 1, i: 'grabar' },
      { t: 'Armar capas', s: x.capas >= 3 ? 'Hasta ' + x.capas + ' a la vez' : 'Tres pistas sonando juntas', ok: x.capas >= 3, i: 'capas' },
      { t: 'Sacar de oído', s: x.escuchar ? 'Con Escuchar' : 'Toca Escuchar con música cerca', ok: x.escuchar >= 1, i: 'oido' },
      { t: 'Tocar con Alma', s: x.alma ? 'Alma te siguió' : 'Enciende «Alma sigue»', ok: x.alma >= 1, i: 'alma' },
      { t: 'Explorar ritmos', s: nEstilos(x) + ' de ' + ESTILOS_TOTAL + ' estilos', ok: nEstilos(x) >= 5, i: 'rit' },
      { t: 'Guardar ideas', s: x.favs ? x.favs + ' en Favoritos' : 'Guarda con ★', ok: x.favs >= 1, i: 'estrella' }
    ].sort(function (a, b) { return (b.ok ? 1 : 0) - (a.ok ? 1 : 0); });
    var nombres = (op && op.nombres) || {};
    return {
      modulo: 'musica', marca: 'Jam Studio', atras: cerrar,
      /* Tu estilo (Decisión 088): lo que guardó en el Hub (sin respuesta todavía, la copia del aparato) y con qué guardarlo. */
      estilo: hubR ? hubR.estilo : undefined, temaPropio: hubR ? hubR.tema_propio : undefined, hub: sesion() ? pedir : null,
      portada: { arte: ARTE }, retrato: { icono: svg(tocados[0] ? tocados[0][0] : 'kal') },
      cap: 'Música · Nivel ' + n.n, nombre: nombre,
      datos: [{ icono: svg('grabar'), t: x.pistas + (x.pistas === 1 ? ' pista grabada' : ' pistas grabadas') }, { icono: svg('nota'), t: tocados.length + (tocados.length === 1 ? ' instrumento' : ' instrumentos') }],
      nota: n.nombre + (tocados[0] ? '. Lo que más tocas: ' + (nombres[tocados[0][0]] || tocados[0][1]).toLowerCase() + '.' : '. Toca algo y aquí aparece.'),
      beneficio: { titulo: 'Nivel ' + n.n + ' · ' + n.nombre, pct: pct, texto: n.faltan ? 'Te faltan ' + n.faltan + ' puntos para el siguiente. Graba una pista o prueba otro instrumento.' : 'El nivel más alto. ¡Productor de casa!' },
      inicial: 'skills',
      pestanas: [
        { id: 'skills', t: 'Skills', grupos: [
          { titulo: 'Técnicas', sub: 'Se aprenden tocando.', tarjetas: tec.map(function (t) { return { titulo: t.t, sub: t.s, icono: svg(t.i), falta: !t.ok }; }) },
          { titulo: 'Lo que más tocas', sub: 'Con 30 notas ya suena; con 300, fluye.', vacio: 'Toca un instrumento y aparece aquí.', tarjetas: tocados.map(function (i) { var c = x.notas[i[0]] || 0; return { titulo: nombres[i[0]] || i[1], sub: punto(c) + ' · ' + c + (i[0] === 'rit' ? ' ritmos' : ' notas'), icono: svg(i[0]), attrs: { 'data-jo': 'inst', 'data-v': i[0] } }; }) }
        ] },
        { id: 'herramientas', t: 'Herramientas', grupos: [
          { titulo: 'Tu video', sub: 'Tu canción en escenas: tú o tu avatar, con un mundo hecho con IA.', tarjetas: [{ titulo: 'Crea tu video', sub: 'Cuenta tu idea en el tablero', icono: svg('video'), attrs: { 'data-jo': 'video' } }] },
          { titulo: 'En Jam Studio', sub: 'Toca uno para tocarlo ahora.', tarjetas: INSTR.map(function (i) { var c = x.notas[i[0]] || 0; return { titulo: nombres[i[0]] || i[1], sub: c ? punto(c) : 'Sin tocar todavía', icono: svg(i[0]), attrs: { 'data-jo': 'inst', 'data-v': i[0] } }; }) }
        ] },
        { id: 'logros', t: 'Logros', grupos: [
          { titulo: 'Ganados', vacio: 'Graba tu primera pista y aquí aparece tu primer logro.', tarjetas: g.map(function (l) { return { titulo: l.titulo, sub: l.texto, icono: svg(l.icono) }; }) },
          { titulo: 'Por ganar', vacio: 'Ganaste todos los de hoy.', tarjetas: LOGROS.filter(function (l) { return !tiene[l.clave]; }).map(function (l) { return { titulo: l.titulo, sub: l.texto, icono: svg(l.icono), falta: true }; }) }
        ] }
      ]
    };
  }
  var O = {}, PO = null;
  function abrir(op) {
    if (!w.SAPerfilOficio) return false;
    O = op || {};
    if (!capa) {
      capa = d.createElement('div'); capa.className = 'jo-capa'; capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-modal', 'true'); capa.setAttribute('aria-label', 'Tu perfil de música');
      capa.style.cssText = 'position:fixed;inset:0;z-index:80;-webkit-user-select:none;user-select:none';
      capa.addEventListener('click', function (ev) {
        if (ev.target.closest('[data-jo="video"]')) { cerrar(); w.location.href = VIDEO_URL; return; }
        var b = ev.target.closest('[data-jo="inst"]'); if (!b) return;
        var k = b.getAttribute('data-v'); cerrar(); if (O.instrumento) O.instrumento(k);
      });
      d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && capa && capa.parentNode) cerrar(); });
    }
    d.body.appendChild(capa);
    PO = SAPerfilOficio.montar(capa, cfg(O, null));
    subir().then(function (r) { if (r && r.ok && capa.parentNode) PO.actualizar(cfg(O, r)); });
    return true;
  }
  function cerrar() { if (capa && capa.parentNode) capa.parentNode.removeChild(capa); }
  w.JamOficio = { VIDEO_URL: VIDEO_URL, anotar: anotar, abrir: abrir, cerrar: cerrar, datos: leer, ganados: ganados, nivel: nivel, LOGROS: LOGROS, cfg: cfg };
})(window, document);
