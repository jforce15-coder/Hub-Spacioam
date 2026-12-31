/* ═══ MIS RECETAS (Juan, 31-dic-2026; specs/2026-12-31-mis-recetas) ════════════════════════════════════════════════════
   Las recetas propias de la persona, dentro de Mi cocina (js/alma-cocina-mia.js): la lista y la hoja para contarla, cambiarla
   o borrarla. Se abren con la Ficha y las Historias de siempre. Los datos, del Hub (apps-script/misrecetas.js); aquí viven solo
   en memoria: nada de esto se guarda en el aparato (son suyas y pueden llevar marcas).
   Decisión 262 (docs/decisiones/262-mis-recetas.md). Se crea con CocinaMisRecetas(K): K son las piezas de Mi cocina
   (pantalla, cab, hub, esc, ico, aviso, achicar, receta, cerrar, estado E). Check: .github/mis-recetas.js. */
(function (w) {
  'use strict';
  var d = w.document;
  function id8() { var s = '', a = 'abcdefghijklmnopqrstuvwxyz0123456789', i; for (i = 0; i < 8; i++) s += a.charAt(Math.floor(Math.random() * a.length)); return 'mia-' + s; }

  /* ── La receta como texto de los campos, y de vuelta: un ingrediente o un paso por renglón ── */
  function ingTexto(l) { return (l || []).map(function (g) { return g.n + (g.c ? ': ' + g.c : ''); }).join('\n'); }
  function ingLista(t) {
    return String(t || '').split('\n').map(function (x) { return x.replace(/^\s*[-•·*]\s*/, '').trim(); }).filter(Boolean).map(function (x) {
      var i = x.indexOf(':'); return i > 0 ? { n: x.slice(0, i).trim(), c: x.slice(i + 1).trim() } : { n: x, c: '' };
    });
  }
  function pasoTexto(l) { return (l || []).map(function (p) { return /^Paso \d+$/.test(p.t) && p.d ? p.d : p.t + (p.d ? '. ' + p.d : ''); }).join('\n'); }
  /* «Tuesta los panes. Con aceite, al horno» → título y qué hacer. Un renglón largo sin título queda como «Paso N». */
  function pasoLista(t) {
    return String(t || '').split('\n').map(function (x) { return x.replace(/^\s*(?:\d+[.)]|[-•·*])\s+/, '').trim(); }).filter(Boolean).map(function (x, n) {
      var i = x.indexOf('. '), a = i > 0 ? x.slice(0, i) : x.replace(/\.$/, '');
      return a.length <= 50 ? { t: a, d: i > 0 ? x.slice(i + 2).trim() : '' } : { t: 'Paso ' + (n + 1), d: x };
    });
  }

  function crear(K) {
    var E = K.E, esc = K.esc, ico = K.ico, hub = K.hub, S = { lista: null, error: '', desde: '', pidiendo: null };
    function fallo(r, por) { return r && r.sinSesion ? 'Entra con tu cuenta para ver y guardar tus recetas.' : r && r.error && r.error !== 'red' && r.error !== 'session' ? r.error : por; }
    /* Del Hub a lo que lee la Ficha: cada ingrediente busca su foto (el pan de hamburguesa no es el pan en rebanadas de la casa) y la receta empieza con su foto chica. */
    function propia(r) { return Object.assign({}, r, { foto: r.mini || '', ingredientes: (r.ingredientes || []).map(function (g) { return { k: /hamburguesa/i.test(g.n) ? '' : K.ingKey(g.n), n: g.n, c: g.c }; }) }); }
    function de(id) { return (S.lista || []).filter(function (r) { return r.id === id; })[0] || null; }
    function cargar() {
      if (S.pidiendo) return S.pidiendo;
      S.pidiendo = hub({ que: 'mis_recetas' }).then(function (r) {
        S.pidiendo = null;
        if (r && r.ok) { var antes = S.lista || []; S.error = ''; S.lista = (r.recetas || []).map(propia); S.lista.forEach(function (x) { antes.forEach(function (a) { if (a.id === x.id && a.rev === x.rev && a.grande) { x.grande = a.grande; x.foto = a.foto; } }); }); }
        else S.error = fallo(r, 'No pude traer tus recetas. Revisa tu internet.');
        return r;
      });
      return S.pidiendo;
    }

    /* ── La lista ── */
    function tarjeta(r) {
      return '<button type="button" class="mr-c' + (r.ambiente === 'calle' ? ' calle' : '') + '" data-mr="abrir" data-v="' + esc(r.id) + '"><span class="mr-f">' +
        (r.foto ? '<img alt="" loading="lazy" src="' + K.foto(r) + '">' : '<i aria-hidden="true">' + esc(r.nombre.charAt(0).toUpperCase()) + '</i>') + '</span>' +
        '<span class="mr-t"><b>' + esc(r.nombre) + '</b><small>' + (r.porciones ? r.porciones + (r.porciones === 1 ? ' porción · ' : ' porciones · ') : '') + r.pasos.length + (r.pasos.length === 1 ? ' paso' : ' pasos') + '</small></span></button>';
    }
    function cuerpo() {
      if (S.lista && S.lista.length) return '<div class="mr-g">' + S.lista.map(tarjeta).join('') + '</div>';
      if (S.lista) return '<div class="mr-v"><h3>Aquí van tus recetas</h3><p>Cuéntala como te salga: qué lleva y cómo la hiciste. Yo la ordeno y tú la revisas. También puedes decírmelo en el chat: «guarda esta receta».</p><button type="button" class="btn fuerte" data-mr="nueva">Contar una receta</button></div>';
      if (S.error) return '<div class="mr-v" role="alert"><h3>No se abrieron</h3><p>' + esc(S.error) + '</p><button type="button" class="btn fuerte" data-mr="otra">Reintentar</button></div>';
      return '<div class="mr-g" aria-hidden="true">' + '<span class="mr-c mr-esp"><span class="mr-f"></span></span>'.repeat(4) + '</div><p class="sp-oculto" role="status">Trayendo tus recetas…</p>';
    }
    function pintar() {
      if (E.vista !== 'mias') return;
      var c = K.cm().querySelector('#mr-cuerpo'); if (c) c.innerHTML = cuerpo();
      var b = K.cm().querySelector('.mr-mas'); if (b) b.hidden = !(S.lista && S.lista.length);
    }
    function abrir(desde) {
      if (desde) S.desde = desde;
      E.vista = 'mias';
      K.pantalla('<header class="cm-cab"><button type="button" class="cm-atras" data-mr="salir" aria-label="Volver">‹</button><div><span class="cap">Cocina</span><h2>Mis recetas</h2></div>' +
        '<button type="button" class="mr-mas" data-mr="nueva" hidden>' + ico('mas') + '<span>Agregar</span></button></header><div class="cm-scroll mr"><div id="mr-cuerpo">' + cuerpo() + '</div></div>', 'papel mias');
      pintar();
      cargar().then(pintar);
    }
    function salir() { var v = S.desde; S.desde = ''; if (v === 'mia') K.mia(); else { K.cerrar(); if (v === 'entrada' && K.entrada) K.entrada(); } }

    /* ── Abrir una: la Ficha de siempre. La foto grande llega después, sin mover nada. ── */
    function verla(r) {
      K.receta(r, 'mias');
      if (!r.conFoto || r.grande) return;
      hub({ que: 'receta_foto', id: r.id }).then(function (x) {
        if (!x || !x.ok || !/^data:image\//.test(x.foto || '')) return;
        r.foto = r.grande = x.foto;
        if (E.receta === r) { var hay = K.cm().querySelector('[data-foto-propia]'); if (hay) hay.src = x.foto; else if (E.vista === 'ficha') K.ficha(); }
      });
    }
    /* Desde un enlace (cocina.html#receta=<id>), aunque todavía no se hayan traído. */
    function abrirId(id) {
      var r = de(id); if (r) return verla(r);
      abrir();
      cargar().then(function () { if (E.vista !== 'mias') return; r = de(id); if (r) verla(r); else if (S.lista) K.aviso('Esa receta ya no está.'); });
    }

    /* ── La hoja: contarla, cambiarla o borrarla. No se cierra al tocar fuera si hay algo escrito, y lo escrito queda si algo falla. ── */
    function hoja(r) {
      var x = r || { nombre: '', porciones: 0, ingredientes: [], pasos: [], nota: '', ambiente: '' }, nuevoId = id8(), foto = '', mini = '', sinFoto = false, tocada = false, oido = null, ocupada = false;
      var el = d.createElement('div'); el.className = 'cm-velo mr-velo';
      el.innerHTML = '<form class="cm-hoja mr-hoja" role="dialog" aria-modal="true" aria-label="' + (r ? 'Cambiar receta' : 'Nueva receta') + '" novalidate><h3>' + (r ? 'Cambiar receta' : 'Cuéntame tu receta') + '</h3>' +
        '<div class="mr-cuenta"><textarea name="cuenta" rows="' + (r ? 2 : 4) + '" maxlength="6000" aria-label="' + (r ? 'Qué le cambias' : 'Cuéntala con tus palabras') + '" placeholder="' + (r ? 'Le faltó la sal cuando se cocinaba la carne' : 'Hoy hice unas quesadillas. Llevan…') + '"></textarea>' +
        '<button type="button" class="cm-mic" data-h="mic" aria-label="Decirlo con la voz" aria-pressed="false">' + ico('mic') + '</button></div>' +
        '<button type="button" class="btn suave" data-h="armar">' + (r ? 'Cambiarla así' : 'Ordenarla') + '</button>' +
        '<div class="mr-dif" role="status" aria-live="polite"></div>' +
        (r ? '' : '<button type="button" class="cm-link" data-h="mano">O escríbela tú</button>') +
        '<div class="mr-campos"' + (r ? '' : ' hidden') + '>' +
        '<label>Nombre<input name="nombre" maxlength="60" autocomplete="off"></label>' +
        '<label>Porciones<input name="porciones" type="number" inputmode="numeric" min="0" max="50" placeholder="Si lo sabes"></label>' +
        '<label>Ingredientes, uno por renglón<textarea name="ings" rows="6" placeholder="Queso: 2 rebanadas"></textarea></label>' +
        '<label>Pasos, uno por renglón<textarea name="pasos" rows="7" placeholder="Calienta la sartén. Con un poco de aceite"></textarea></label>' +
        '<label>Nota<input name="nota" maxlength="300" autocomplete="off"></label>' +
        '<fieldset class="mr-amb"><legend>Ambiente</legend><label><input type="radio" name="amb" value=""><span>El de siempre</span></label><label><input type="radio" name="amb" value="calle"><span>Calle, de noche</span></label></fieldset>' +
        '<div class="mr-foto"><img alt="" hidden><label class="cm-foto-btn">' + ico('camara') + '<span></span><input type="file" accept="image/*" hidden></label><button type="button" class="cm-link" data-h="sinfoto">Quitar foto</button></div></div>' +
        '<p class="cm-est" role="status" aria-live="polite"></p>' +
        '<div class="cm-hoja-b"><button type="submit" class="btn fuerte"' + (r ? '' : ' hidden') + '>Guardar</button><button type="button" class="btn borde" data-h="cancelar">Cancelar</button>' + (r ? '<button type="button" class="cm-link peligro" data-h="borrar">Borrar</button>' : '') + '</div>' +
        '<div class="cm-hoja-b mr-seguro" hidden><p>¿Borro esta receta? No se puede deshacer.</p><button type="button" class="btn peligro" data-h="borrarSi">Sí, borrar</button><button type="button" class="btn borde" data-h="borrarNo">No</button></div></form>';
      K.cm().appendChild(el);
      var f = el.querySelector('form'), est = el.querySelector('.cm-est'), dif = el.querySelector('.mr-dif'), campos = el.querySelector('.mr-campos'), img = el.querySelector('.mr-foto img'), q = function (h) { return el.querySelector('[data-h="' + h + '"]'); };
      function llenar(y) {
        f.nombre.value = y.nombre || ''; f.porciones.value = y.porciones || ''; f.ings.value = ingTexto(y.ingredientes); f.pasos.value = pasoTexto(y.pasos); f.nota.value = y.nota || '';
        [].forEach.call(f.amb, function (i) { i.checked = i.value === (y.ambiente || ''); });
      }
      function leer() {
        var a = [].filter.call(f.amb, function (i) { return i.checked; })[0];
        return { nombre: f.nombre.value.trim(), porciones: Number(f.porciones.value) || 0, ingredientes: ingLista(f.ings.value), pasos: pasoLista(f.pasos.value), nota: f.nota.value.trim(), ambiente: a ? a.value : '' };
      }
      function verCampos() { campos.hidden = false; f.querySelector('[type=submit]').hidden = false; if (q('mano')) q('mano').hidden = true; }
      function verFoto(src) { img.hidden = !src; if (src) img.src = src; else img.removeAttribute('src'); el.querySelector('.cm-foto-btn span').textContent = src ? 'Cambiar la foto' : 'Ponerle una foto'; q('sinfoto').hidden = !src; }
      function trabajando(si, t) { ocupada = si; q('armar').disabled = si; f.querySelector('[type=submit]').disabled = si; est.textContent = t || ''; }
      function quitar() { if (oido) { try { oido.parar(); } catch (e) {} } d.removeEventListener('keydown', tecla, true); el.remove(); }
      function cancelar(fuera) {
        if ((tocada || f.cuenta.value.trim()) && !el.dataset.salir) {   // hay algo escrito: tocar fuera no hace nada; Cancelar avisa una vez
          if (fuera) return;
          el.dataset.salir = '1'; est.textContent = 'Se pierde lo que escribiste. Toca Cancelar otra vez para salir.'; return;
        }
        quitar();
      }
      function tecla(ev) { if (ev.key === 'Escape') { ev.stopPropagation(); ev.preventDefault(); cancelar(); } }
      d.addEventListener('keydown', tecla, true);
      llenar(x); verFoto(r ? r.foto : '');
      f.addEventListener('input', function (ev) { if (ev.target.name !== 'cuenta') tocada = true; delete el.dataset.salir; });

      function armar() {
        var t = f.cuenta.value.trim(); if (ocupada) return;
        if (t.length < 4) { est.textContent = r ? 'Dime qué le cambias.' : 'Cuéntame qué lleva y cómo la hiciste.'; f.cuenta.focus(); return; }
        var hay = !campos.hidden && (r || f.nombre.value.trim()) ? leer() : null;
        trabajando(true, hay ? 'Cambiándola…' : 'Ordenándola…'); dif.innerHTML = '';
        hub({ que: 'receta_contar', palabras: t, receta: hay }).then(function (a) {
          if (!el.isConnected) return;
          if (!a || !a.ok) { trabajando(false, fallo(a, 'No pude ordenarla. Lo que contaste sigue aquí; intenta otra vez.')); return; }
          trabajando(false); verCampos(); llenar(a.receta); tocada = true; f.cuenta.value = '';
          var l = a.cambios || [];
          dif.innerHTML = hay ? '<b>' + (l.length ? 'Esto cambia' : 'No vi ningún cambio') + '</b>' + (l.length ? '<ul>' + l.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul><p>Guárdala para que quede.</p>' : '<p>Dímelo de otra forma o cámbialo abajo.</p>') :
            '<b>Así la entendí</b><p>Revísala. Lo que no dijiste, como un tiempo o una cantidad, quedó sin poner.</p>' + (a.segura ? '<p>' + esc(a.segura) + '</p>' : '');
          if (!r) q('armar').textContent = 'Cambiarla así';
        });
      }
      function mic() {
        var b = q('mic'); if (oido) { try { oido.soltar(); } catch (e) {} return; }
        if (!w.SAMicrofono || !w.SAMicrofono.oir) { est.textContent = 'Aquí no puedo oírte: escríbelo.'; return; }
        var base = f.cuenta.value.trim(); base = base ? base + ' ' : '';
        b.setAttribute('aria-pressed', 'true'); b.classList.add('on'); est.textContent = 'Te escucho. Toca otra vez para seguir contando.';
        oido = w.SAMicrofono.oir({ lang: 'es-ES', parciales: true, segundos: 30, alOir: function (t) { f.cuenta.value = base + t; },
          alTerminar: function (err) { oido = null; b.setAttribute('aria-pressed', 'false'); b.classList.remove('on'); est.textContent = err && !f.cuenta.value.trim() ? 'No te oí. Toca el micrófono otra vez o escríbelo.' : ''; } });
      }
      el.addEventListener('click', function (ev) {
        if (ev.target === el) return cancelar(true);
        var b = ev.target.closest('[data-h]'); if (!b) return; var h = b.dataset.h;
        if (h === 'cancelar') cancelar(); else if (h === 'armar') armar(); else if (h === 'mic') mic();
        else if (h === 'mano') { verCampos(); f.nombre.focus(); }
        else if (h === 'sinfoto') { foto = mini = ''; sinFoto = true; tocada = true; verFoto(''); }
        else if (h === 'borrar' || h === 'borrarNo') { var s = h === 'borrar'; el.querySelector('.mr-seguro').hidden = !s; b.closest('form').querySelector('.cm-hoja-b').hidden = s; if (s) q('borrarNo').focus(); }
        else if (h === 'borrarSi') {
          b.disabled = true; est.textContent = 'Borrándola…';
          hub({ que: 'receta_borrar', id: r.id }).then(function (z) {
            if (z && z.ok) { S.lista = (S.lista || []).filter(function (y) { return y.id !== r.id; }); quitar(); E.receta = null; abrir(); K.aviso('Receta borrada.'); }
            else { b.disabled = false; est.textContent = fallo(z, 'No pude borrarla. Revisa tu internet.'); }
          });
        }
      });
      el.querySelector('input[type=file]').addEventListener('change', function (ev) {
        var file = ev.target.files && ev.target.files[0]; if (!file) return;
        K.achicar(file, 1000).then(function (g) { return K.achicar(file, 340).then(function (m) { foto = g; mini = m; sinFoto = false; tocada = true; verFoto(g); est.textContent = ''; }); }, function () { est.textContent = 'Esa foto no la pude abrir. Prueba con otra.'; });
      });
      f.addEventListener('submit', function (ev) {
        ev.preventDefault(); if (ocupada) return;
        var y = leer(), falta = !y.nombre ? ['nombre', 'Ponle un nombre.'] : !y.ingredientes.length ? ['ings', 'Escribe al menos un ingrediente.'] : !y.pasos.length ? ['pasos', 'Escribe al menos un paso.'] : null;
        if (falta) { est.textContent = falta[1]; f[falta[0]].focus(); return; }
        if (f.cuenta.value.trim()) { est.textContent = r ? 'Toca «Cambiarla así» para aplicar lo que escribiste arriba, o bórralo.' : 'Toca «Cambiarla así» para sumar lo que escribiste arriba, o bórralo.'; f.cuenta.focus(); return; }
        trabajando(true, 'Guardando…');
        hub({ que: 'receta_guardar', id: r ? r.id : nuevoId, rev: r ? r.rev : 0, receta: y, foto: foto || undefined, mini: mini || undefined, sin_foto: sinFoto }).then(function (z) {
          if (!z || !z.ok) { trabajando(false, fallo(z, 'No pude guardarla. Lo que escribiste sigue aquí.')); return; }
          var n = propia(z.receta); if (foto && z.receta.conFoto && !z.sin_foto) n.foto = n.grande = foto; else if (r && !sinFoto && r.grande) n.foto = n.grande = r.grande;
          S.lista = [n].concat((S.lista || []).filter(function (p) { return p.id !== n.id; }));
          quitar(); verla(n); K.aviso(z.sin_foto ? 'Quedó guardada, pero la foto no se pudo guardar.' : r ? 'Receta cambiada.' : 'Guardada en Mis recetas.');
        });
      });
      if (!r) return;
      try { q('mic').focus({ preventScroll: true }); } catch (e) {}
    }

    function tocar(ev) {
      var b = ev.target.closest('[data-mr]'); if (!b || !K.cm().contains(b)) return;
      var a = b.getAttribute('data-mr'), r;
      if (a === 'salir') salir();
      else if (a === 'nueva') hoja(null);
      else if (a === 'otra') { S.error = ''; pintar(); cargar().then(pintar); }
      else if (a === 'abrir') { r = de(b.getAttribute('data-v')); if (r) verla(r); }
      else if (a === 'cambiar') hoja(E.receta);
    }
    return { abrir: abrir, abrirId: abrirId, tocar: tocar, de: de, cargar: cargar, salir: salir };
  }
  crear.texto = { ingTexto: ingTexto, ingLista: ingLista, pasoTexto: pasoTexto, pasoLista: pasoLista };   // para el check
  w.CocinaMisRecetas = crear;
})(window);
