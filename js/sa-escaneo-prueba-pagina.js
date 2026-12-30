/* ESCANEO DE PRUEBA · la pantalla (alma/escaneo-prueba.html; las cuentas están en js/sa-escaneo-prueba.js).
   Lleva la cámara de selfie, la voz, los pitidos, lo guardado en el teléfono y el giro.
   LO QUE NO SE TOCA: aquí no hay ninguna salida. Las fotos del cuerpo se quedan en el navegador de este teléfono (IndexedDB) y
   solo salen cuando la persona toca «Guardar en Archivos» y elige dónde. Ni una petición, ni un mensaje a otra ventana, ni un
   registro: lo exige .github/escaneo-prueba.js y lo hace cumplir la política de la página. */
(function () {
  'use strict';
  var E = window.SAEscaneo;
  var $ = function (id) { return document.getElementById(id); };
  var QUIETO = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var video = $('video'), camara = $('p-camara'), ojo = $('ojo');
  /* En un iPad dice «iPad» donde dice «teléfono»: en lo que se lee, en lo que se oye y en lo que la página ya trae escrito. */
  function ap(texto) { return E.aparato(texto || '', navigator.userAgent, navigator.maxTouchPoints); }
  Array.prototype.forEach.call(document.querySelectorAll('[data-aparato]'), function (e) { e.textContent = ap(e.textContent); });

  /* turno: cada vez que algo se cancela o se sale, sube. Lo que estaba esperando (una cuenta, una foto, la voz) ve que su
     turno ya no es el de ahora y se suelta sin tocar nada. */
  var S = { parte: 'cuerpo', turno: 0, flujo: null, candado: null, chico: null, lapiz: null, dim: null, fondo: null, chicos: [], fotos: [], marco: null, espera: null };

  /* ───── La voz y los pitidos (arrancan dentro del toque de «Empezar»: iOS no deja antes) ───── */
  var hayVoz = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window, dicho = null, audio = null;
  function vozDe() {
    var vs = [], gusto = ['es-MX', 'es-US', 'es-419', 'es-ES', 'es'], i, j;
    try { vs = window.speechSynthesis.getVoices() || []; } catch (e) {}
    for (i = 0; i < gusto.length; i++) for (j = 0; j < vs.length; j++) if (String(vs[j].lang).replace('_', '-').indexOf(gusto[i]) === 0) return vs[j];
    return null;
  }
  function callar() { if (hayVoz) try { window.speechSynthesis.cancel(); } catch (e) {} }
  /* Dice el texto y avisa cuando terminó (o cuando ya debió terminar: en algunos teléfonos la voz no avisa). */
  function decir(texto) {
    texto = ap(texto);
    return new Promise(function (listo) {
      var ya = false, fin = function () { if (!ya) { ya = true; clearTimeout(reloj); listo(); } };
      var reloj = setTimeout(fin, hayVoz ? 1100 + texto.length * 90 : 500 + texto.length * 45);
      if (!hayVoz) return;
      try {
        var sint = window.speechSynthesis;
        if (sint.speaking || sint.pending) sint.cancel();
        var u = new window.SpeechSynthesisUtterance(texto), v = vozDe();
        u.lang = v ? v.lang : 'es-MX'; if (v) u.voice = v;
        u.rate = 1; u.onend = fin; u.onerror = fin;
        dicho = u;   /* se guarda para que el navegador no la suelte a medias */
        sint.speak(u);
      } catch (e) {}
    });
  }
  function audioListo() {
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      audio = audio || new C();
      if (audio.state === 'suspended') audio.resume();
    } catch (e) {}
  }
  function pitido(hz, ms, fuerza) {
    if (!audio) return;
    try {
      var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
      o.type = 'sine'; o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(fuerza || 0.3, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + ms / 1000 + 0.03);
    } catch (e) {}
  }

  /* ───── La pantalla despierta mientras se escanea ───── */
  function despierta(si) {
    try {
      if (si && navigator.wakeLock && !S.candado) navigator.wakeLock.request('screen').then(function (c) { if (S.flujo) S.candado = c; else c.release(); }).catch(function () {});
      if (!si && S.candado) { S.candado.release().catch(function () {}); S.candado = null; }
    } catch (e) {}
  }

  /* ───── Qué se ve ───── */
  function paso(nombre) {
    $('esc').setAttribute('data-paso', nombre);
    $('p-preparar').hidden = nombre !== 'preparar';
    camara.hidden = nombre !== 'camara';
    $('p-visor').hidden = nombre !== 'visor';
    $('p-lista').hidden = nombre !== 'lista';
    document.querySelector('meta[name="theme-color"]').setAttribute('content', nombre === 'camara' ? '#151515' : '#FAF8F6');
  }
  function aviso(texto) { var a = $('aviso'); a.textContent = ap(texto); a.hidden = !texto; }
  function guia(titulo, bajo, tono) { $('guia-t').textContent = ap(titulo); $('guia-s').textContent = ap(bajo); camara.setAttribute('data-tono', tono || ''); }
  function encima(que, texto) {
    $('cuenta').hidden = que !== 'cuenta'; $('flecha').hidden = que !== 'flecha'; $('anillo').hidden = que !== 'anillo';
    if (que === 'cuenta') $('cuenta').textContent = texto;
    if (que === 'flecha') $('flecha').textContent = texto;
  }
  function botones(lista) {
    ['b-apoyado', 'b-reintentar', 'b-seguir'].forEach(function (id) { $(id).hidden = lista.indexOf(id) < 0; });
  }
  function pausa(ms, t) { return new Promise(function (r) { setTimeout(function () { r(t === S.turno); }, ms); }); }
  /* Espera un toque en un botón (o que el turno cambie). */
  function toque(id, t) {
    return new Promise(function (r) {
      S.espera = function (cual) { if (t !== S.turno) { S.espera = null; r(''); } else if (id.indexOf(cual) >= 0) { S.espera = null; r(cual); } };
    });
  }

  /* ───── La cámara ───── */
  function apagar() {
    if (S.flujo) { try { S.flujo.getTracks().forEach(function (p) { p.stop(); }); } catch (e) {} S.flujo = null; }
    try { video.pause(); video.srcObject = null; } catch (e) {}
    despierta(false);
  }
  function soltar() { S.fondo = null; S.chicos = []; S.fotos = []; }
  /* Cancelar o salir: la cámara se apaga y lo que no se guardó se descarta. */
  function cancelar(motivo) {
    S.turno++; if (S.espera) S.espera('');
    apagar(); callar(); soltar();
    encima(''); botones([]);
    paso('preparar'); aviso(motivo || '');
  }
  function cuadroChico() {
    S.lapiz.drawImage(video, 0, 0, S.dim.w, S.dim.h);
    return S.lapiz.getImageData(0, 0, S.dim.w, S.dim.h).data;
  }
  /* La mancha que ve el teléfono, pintada sobre el espejo: así la persona ve lo mismo que él. */
  function pintaOjo(m, bien) {
    var x = ojo.getContext('2d');
    if (!m) { x.clearRect(0, 0, ojo.width, ojo.height); return; }
    var im = x.createImageData(S.dim.w, S.dim.h), d = im.data, i, p;
    for (i = 0, p = 0; i < m.length; i++, p += 4) if (m[i]) { d[p] = bien ? 70 : 255; d[p + 1] = bien ? 220 : 150; d[p + 2] = bien ? 150 : 110; d[p + 3] = 255; }
    x.putImageData(im, 0, 0);
  }

  async function empezar() {
    var t = ++S.turno, parte = S.parte;
    aviso('');
    audioListo();
    decir('Vamos.');   /* dentro del toque: así iOS deja hablar después */
    /* Dentro de otra página (un marco) no se abre la cámara: quien la envuelve podría taparla o hacerse pasar por ella. */
    if (window.top !== window.self) { aviso('Abre esta página directo, no dentro de otra página: así nadie más ve tu cámara.'); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { aviso('Aquí no se puede usar la cámara. Abre esta página en Safari.'); return; }
    soltar(); encima(''); botones([]); pintaOjo(null);
    paso('camara'); guia('Abriendo la cámara', '');
    try {
      S.flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    } catch (e) {
      if (t === S.turno) cancelar(e && e.name === 'NotAllowedError' ? 'No hay permiso para la cámara. Dale permiso en los ajustes de Safari y vuelve a tocar «Empezar».' : 'No pude abrir la cámara de este aparato.');
      return;
    }
    if (t !== S.turno) { apagar(); return; }
    /* Si algo falla de aquí en adelante, la cámara no se queda prendida: cancelar la apaga y descarta lo no guardado. */
    try { await escanear(t, parte); } catch (e) { if (t === S.turno) cancelar('Algo falló. Prueba otra vez.'); }
  }
  async function escanear(t, parte) {
    video.srcObject = S.flujo;
    try { await video.play(); } catch (e) {}
    for (var i = 0; i < 60 && !video.videoWidth; i++) if (!(await pausa(100, t))) return;
    if (t !== S.turno) return;
    if (!video.videoWidth) { cancelar('La cámara no mandó imagen. Prueba otra vez.'); return; }
    despierta(true);
    S.dim = E.tamano(video.videoWidth, video.videoHeight);
    S.chico = document.createElement('canvas'); S.chico.width = S.dim.w; S.chico.height = S.dim.h;
    S.lapiz = S.chico.getContext('2d', { willReadFrequently: true });
    ojo.width = S.dim.w; ojo.height = S.dim.h;
    var k = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
    S.marco = document.createElement('canvas'); S.marco.width = Math.round(video.videoWidth * k); S.marco.height = Math.round(video.videoHeight * k);

    /* Paso 2 · Fondo */
    guia('Apoya el teléfono', 'Derecho, a la altura del pecho. Luego toca «Ya lo apoyé».');
    botones(['b-apoyado']);
    decir(parte === 'cara' ? 'Apoya el teléfono derecho, a la altura de tu cara, y toca: Ya lo apoyé.' : 'Apoya el teléfono derecho, a la altura del pecho, y toca: Ya lo apoyé.');
    if (!(await toque('b-apoyado', t))) return;
    for (;;) {
      if (!(await pasoFondo(t))) return;
      var sigue = await pasoEncuadre(t, parte);
      if (sigue === 'vuelta') break;
      if (sigue !== 'fondo') return;
    }
    await pasoVuelta(t, parte);
  }

  /* Paso 2 · Cuenta 5 y guarda en memoria el fondo vacío (el promedio de varios cuadros). Si algo se movió, va otra vez. */
  async function pasoFondo(t) {
    botones([]); pintaOjo(null);
    for (var intento = 0; intento < 3; intento++) {
      guia('Sal del cuadro', 'Voy a ver el fondo vacío.', 'mal');
      await decir(intento ? 'Algo se movió. Sal del cuadro otra vez.' : 'Ahora sal del cuadro. Voy a ver el fondo vacío.');
      if (t !== S.turno) return false;
      for (var n = 5; n >= 1; n--) {
        encima('cuenta', String(n)); pitido(660, 90);
        if (!(await pausa(1000, t))) return false;
      }
      encima(''); guia('No te muevas de ahí', 'Viendo el fondo.', '');
      var cuadros = [];
      for (var i = 0; i < 8; i++) { cuadros.push(new Uint8ClampedArray(cuadroChico())); if (!(await pausa(110, t))) return false; }
      S.fondo = E.promedio(cuadros);
      if (E.cambio(cuadros[0], cuadros[7]) < 7) break;
    }
    pitido(990, 160);
    return true;
  }

  /* Paso 3 · Encuadre: cuatro miradas por segundo; lo que falta se dice en grande y en voz alta. */
  async function pasoEncuadre(t, parte) {
    var estados = [], hablado = '', cuando = 0, inicio = Date.now(), umbral = E.UMBRAL;
    guia('Entra al cuadro', parte === 'cara' ? 'Que se vean tu cara y tus hombros.' : 'Párate donde te veas de pies a cabeza.', 'mal');
    await decir(parte === 'cara' ? 'Listo. Ahora ponte frente al teléfono, que se vean tu cara y tus hombros.' : 'Listo. Ahora entra y párate donde te veas completo, de pies a cabeza.');
    if (t !== S.turno) return '';
    cuando = inicio = Date.now();
    for (;;) {
      var m = E.mascara(cuadroChico(), S.fondo, S.dim.w, S.dim.h, { umbral: umbral });
      var g = E.encuadre(E.espejo(E.caja(m, S.dim.w, S.dim.h)), parte);
      estados.push(g.estado); if (estados.length > 12) estados.shift();
      pintaOjo(m, g.bien);
      guia(g.texto, g.bien ? 'Quédate ahí.' : '', g.bien ? 'bien' : 'mal');
      encima(g.flecha ? 'flecha' : '', g.flecha);
      if (E.firme(estados, 6)) { encima(''); return 'vuelta'; }
      var ahora = Date.now();
      if (!g.bien && ((g.estado !== hablado && ahora - cuando > 2600) || ahora - cuando > 7000)) { hablado = g.estado; cuando = ahora; decir(g.voz); }
      if (ahora - inicio > 30000) break;
      if (!(await pausa(250, t))) return '';
    }
    /* 30 segundos sin lograrlo: lo dice y deja reintentar. */
    encima(''); pintaOjo(null);
    guia('No logro verte completo', 'Acércate al teléfono y elige.', 'mal');
    botones(['b-reintentar', 'b-seguir']);
    decir('No logro verte completo. Acércate al teléfono y toca: Tomar el fondo otra vez.');
    var cual = await toque('b-reintentar b-seguir', t);
    botones([]);
    if (cual === 'b-reintentar') return 'fondo';
    if (cual === 'b-seguir') {
      guia('Regresa a tu lugar', 'Empiezo en 8 segundos.', '');
      await decir('Regresa a tu lugar. Empiezo en ocho segundos.');
      if (!(await pausa(6000, t))) return '';
      return 'vuelta';
    }
    return '';
  }

  /* Paso 4 · La vuelta: cuenta 3 y toma las fotos sola, una por segundo, con un pitido por foto y la voz avisando. */
  async function pasoVuelta(t, parte) {
    var plan = E.PARTES[parte], total = plan.fotos, largo = 289.03;
    pintaOjo(null); botones([]);
    guia(parte === 'cara' ? 'Ya te veo bien' : 'Ya te veo completo', 'Quédate ahí.', 'bien');
    pitido(990, 160);
    await decir(parte === 'cara' ? 'Ya te veo bien. Vas a girar despacio sobre tu lugar, una vuelta completa.' : 'Ya te veo completo. Vas a girar despacio sobre tu lugar, con los brazos un poco separados. Una vuelta completa.');
    if (t !== S.turno) return;
    var numeros = ['Tres', 'Dos', 'Uno'];
    for (var n = 0; n < 3; n++) {
      encima('cuenta', String(3 - n)); pitido(660, 90); decir(numeros[n]);
      if (!(await pausa(1000, t))) return;
    }
    guia('Gira despacio', parte === 'cara' ? 'Sobre tu lugar.' : 'Sobre tu lugar, brazos un poco separados.', '');
    encima('anillo'); $('anillo-a').style.strokeDashoffset = String(largo);
    $('anillo-n').textContent = '0'; decir('Gira despacio.');
    var x = S.marco.getContext('2d'), inicio = performance.now();
    for (var i = 0; i < total; i++) {
      var falta = inicio + i * plan.cadaMs - performance.now();
      if (falta > 0 && !(await pausa(falta, t))) return;
      if (t !== S.turno) return;
      x.drawImage(video, 0, 0, S.marco.width, S.marco.height);
      S.fotos.push(new Promise(function (r) { S.marco.toBlob(r, 'image/jpeg', 0.86); }));
      S.chicos.push(new Uint8ClampedArray(cuadroChico()));
      pitido(880, 70);
      $('anillo-a').style.strokeDashoffset = String(largo * (1 - (i + 1) / total));
      $('anillo-n').textContent = ''; $('anillo-n').append(String(i + 1), Object.assign(document.createElement('small'), { textContent: 'de ' + total }));
      var dice = E.avisoVuelta(i + 1, total);
      if (dice && i + 1 < total) decir(dice);
    }
    if (!(await pausa(250, t))) return;
    pitido(990, 120); setTimeout(function () { pitido(1320, 220); }, 150);
    var dim = S.dim, fondo = S.fondo, chicos = S.chicos, promesas = S.fotos, ancho = S.marco.width, alto = S.marco.height;
    apagar();   /* la cámara se apaga en cuanto sale la última foto */
    encima(''); guia('Listo', 'Ya puedes acercarte. Estoy armando tu giro.', 'bien');
    decir(E.avisoVuelta(total, total));

    /* Paso 5 · Armado, aquí mismo en el teléfono */
    var fotos = await Promise.all(promesas);
    if (t !== S.turno) return;
    if (fotos.some(function (f) { return !f; })) { cancelar('No pude guardar las fotos en la memoria de este teléfono. Prueba otra vez.'); return; }
    var siluetas = [];
    for (var k = 0; k < total; k++) {
      siluetas.push(E.mascara(chicos[k], fondo, dim.w, dim.h, { umbral: E.UMBRAL }));
      if (k % 8 === 7 && !(await pausa(0, t))) return;
    }
    var ahora = new Date();
    var meta = { id: 'e' + ahora.getTime(), fecha: ahora.toISOString(), parte: parte, total: total, cadaMs: plan.cadaMs, w: ancho, h: alto, mw: dim.w, mh: dim.h, umbral: E.UMBRAL,
      siluetas: E.apretar(siluetas, dim.w, dim.h), fondo: new Uint8Array(fondo.buffer.slice(0)) };
    var guardado = false;
    try {
      var datos = await Promise.all(fotos.map(function (f) { return aBytes(f); }));
      if (t !== S.turno) return;
      await guardar(meta, datos);
      /* Si canceló o salió de la pantalla mientras se guardaba, se borra: «no quedó nada guardado» tiene que ser cierto. */
      if (t !== S.turno) { await borrar(meta.id).catch(function () {}); return; }
      guardado = true;
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}
    } catch (e) {}
    if (t !== S.turno) return;
    soltar();
    abrirVisor(meta, fotos, siluetas, chicos, guardado ? 'Guardado en este teléfono. Para no perderlo, guárdalo también en Archivos.' : 'No se pudo guardar en este teléfono (¿navegación privada?). Guárdalo en Archivos antes de salir.', !guardado);
    S.turno++;   /* el escaneo terminó: lo que quede esperando de este turno se suelta */
  }

  /* ───── Lo guardado: solo en este teléfono (IndexedDB «sa_escaneo_prueba») ───── */
  var base = null;
  function bd() {
    if (!base) base = new Promise(function (ok, mal) {
      var p = window.indexedDB.open('sa_escaneo_prueba', 1);
      p.onupgradeneeded = function () { p.result.createObjectStore('escaneos', { keyPath: 'id' }); p.result.createObjectStore('fotos'); };
      p.onsuccess = function () { ok(p.result); };
      p.onerror = function () { base = null; mal(p.error); };
    });
    return base;
  }
  function hacer(modo, obra) {
    return bd().then(function (d) {
      return new Promise(function (ok, mal) {
        var tr = d.transaction(['escaneos', 'fotos'], modo), sale = {};
        tr.oncomplete = function () { ok(sale.v); }; tr.onerror = tr.onabort = function () { mal(tr.error); };
        obra(tr.objectStore('escaneos'), tr.objectStore('fotos'), sale);
      });
    });
  }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function rango(id) { return window.IDBKeyRange.bound(id + ':', id + ':\uffff'); }
  function guardar(meta, datos) { return hacer('readwrite', function (e, f) { e.put(meta); datos.forEach(function (b, i) { f.put(b, meta.id + ':' + dos(i)); }); }); }
  function guardarMeta(meta) { return hacer('readwrite', function (e) { e.put(meta); }); }
  function listar() { return hacer('readonly', function (e, f, sale) { e.getAll().onsuccess = function (ev) { sale.v = ev.target.result || []; }; }); }
  function leerFotos(id) { return hacer('readonly', function (e, f, sale) { f.getAll(rango(id)).onsuccess = function (ev) { sale.v = ev.target.result || []; }; }); }
  function borrar(id) { return hacer('readwrite', function (e, f) { e.delete(id); f.delete(rango(id)); }); }
  function aBytes(blob) {
    if (blob.arrayBuffer) return blob.arrayBuffer();
    return new Promise(function (ok, mal) { var l = new FileReader(); l.onload = function () { ok(l.result); }; l.onerror = function () { mal(l.error); }; l.readAsArrayBuffer(blob); });
  }
  function fechaBonita(iso) {
    var f = new Date(iso), meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], h = f.getHours();
    return f.getDate() + ' ' + meses[f.getMonth()] + ' ' + f.getFullYear() + ', ' + (h % 12 || 12) + ':' + dos(f.getMinutes()) + (h < 12 ? ' a. m.' : ' p. m.');
  }

  /* ───── Mis escaneos ───── */
  var vuelveA = 'preparar';
  function abrirLista() {
    vuelveA = $('p-visor').hidden ? 'preparar' : 'visor';
    paso('lista');
    var caja = $('lista'); caja.textContent = '';
    listar().then(function (todos) {
      todos.sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });
      if (!todos.length) { caja.append(Object.assign(document.createElement('p'), { className: 'vacio', textContent: ap('Todavía no hay escaneos guardados en este teléfono.') })); return; }
      todos.forEach(function (m) { caja.append(fila(m)); });
    }).catch(function () {
      caja.append(Object.assign(document.createElement('p'), { className: 'vacio', textContent: 'Este navegador no deja guardar aquí (¿navegación privada?).' }));
    });
  }
  function boton(texto, clase, hace) { var b = Object.assign(document.createElement('button'), { type: 'button', className: 'pill chico ' + clase, textContent: texto }); b.addEventListener('click', hace); return b; }
  function fila(m) {
    var art = Object.assign(document.createElement('article'), { className: 'esc' }), txt = document.createElement('div'), f = Object.assign(document.createElement('div'), { className: 'fila' });
    txt.append(Object.assign(document.createElement('b'), { textContent: (m.parte === 'cara' ? 'Cara' : 'Cuerpo') + ' · ' + fechaBonita(m.fecha) }), Object.assign(document.createElement('span'), { textContent: m.total + ' fotos' }));
    function normal() {
      f.textContent = '';
      f.append(boton('Abrir', '', function () { abrirGuardado(m); }), boton('Borrar', 'claro', function () {
        /* Borrar pregunta antes */
        f.textContent = '';
        txt.lastChild.textContent = '¿Borrar este escaneo? No se puede deshacer.';
        f.append(boton('Sí, borrar', 'peligro', function () {
          if (V && V.meta.id === m.id) cerrarVisor();   /* primero se cierra su giro: un Recorte en curso ya no puede reescribir lo borrado */
          borrar(m.id).then(function () { art.remove(); if (!$('lista').children.length) abrirLista(); })
            .catch(function () { txt.lastChild.textContent = 'No se pudo borrar. Prueba otra vez.'; normal(); });
        }),
          boton('No', 'claro', function () { txt.lastChild.textContent = m.total + ' fotos'; normal(); }));
      }));
    }
    normal(); art.append(txt, f);
    return art;
  }
  function abrirGuardado(m) {
    leerFotos(m.id).then(function (datos) {
      var fotos = datos.map(function (b) { return new Blob([b], { type: 'image/jpeg' }); });
      abrirVisor(m, fotos, E.soltar(m.siluetas, m.mw, m.mh, m.total), null, '', false);
    });
  }

  /* ───── Paso 5 · El giro: la silueta en sombra, sobre fondo claro, con neblina abajo, dentro de un cubo ───── */
  var V = null, lienzo = $('lienzo'), pedido = 0, antes = 0, pintado = 0;
  function nota(texto, mal) { var n = $('visor-nota'); n.textContent = ap(texto); n.className = 'nota' + (mal ? ' mal' : ''); }
  function cerrarVisor() {
    if (!V) return;
    V.urls.forEach(function (u) { URL.revokeObjectURL(u); });
    V = null; if (pedido) { cancelAnimationFrame(pedido); pedido = 0; }
  }
  function abrirVisor(meta, fotos, siluetas, chicos, texto, mal) {
    cerrarVisor();
    var urls = fotos.map(function (f) { return URL.createObjectURL(f); });
    V = { meta: meta, total: meta.total, fotos: fotos, urls: urls, imgs: urls.map(function (u) { var im = new Image(); im.decoding = 'async'; im.src = u; return im; }),
      siluetas: siluetas, chicos: chicos, caja: E.cajaDeTodas(siluetas, meta.mw, meta.mh), pos: 0, vel: 0, modo: 'sombra', dedo: null, figura: null, clave: '', zip: null, casco: null };
    $('visor-dato').textContent = (meta.parte === 'cara' ? 'Cara' : 'Cuerpo') + ' · ' + meta.total + ' fotos · ' + fechaBonita(meta.fecha);
    $('recorte').value = String(meta.umbral || E.UMBRAL);
    modo('sombra'); nota(texto, mal);
    paso('visor'); medir(); pide(); zipAntes();
  }
  function modo(cual) {
    if (!V) return;
    V.modo = cual; V.clave = '';
    $('b-sombra').setAttribute('aria-pressed', String(cual === 'sombra'));
    $('b-foto').setAttribute('aria-pressed', String(cual === 'foto'));
    $('b-volumen').setAttribute('aria-pressed', String(cual === 'volumen'));
    $('recorte-caja').classList.toggle('fuera', cual === 'foto');   /* en «Foto» no hay recorte, pero guarda su lugar: los botones no brincan */
    if (cual === 'volumen' && !V.casco) V.casco = E.tallar(V.siluetas, V.meta.mw, V.meta.mh, { lado: 56 });
    if (cual === 'volumen') nota('Volumen de prueba: supone que giraste parejo y sobre tu lugar.');
    else if (/^Volumen de prueba/.test($('visor-nota').textContent)) nota('');
    pide();
  }
  function medir() {
    var r = lienzo.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    lienzo.width = Math.max(2, Math.round(r.width * dpr)); lienzo.height = Math.max(2, Math.round(r.height * dpr));
    if (V) V.clave = '';
  }
  /* Un solo bucle: dibuja cuando se pide; sigue solo mientras respira o hay inercia, y se para si la página se esconde. */
  function pide(solo) { if (V && !solo) V.sucio = true; if (!pedido && V && !document.hidden) pedido = requestAnimationFrame(cuadro); }
  function cuadro(ms) {
    pedido = 0;
    if (!V || $('p-visor').hidden) { antes = 0; return; }
    var dt = antes ? Math.min(60, ms - antes) : 16; antes = ms;
    if (V.vel && !V.dedo) { V.pos += V.vel * dt / 1000; V.vel = E.inercia(V.vel, dt); }
    /* Con el dedo o con inercia se dibuja cada cuadro; quieto, solo respira: basta con unas 20 veces por segundo. */
    if (V.dedo || V.vel || V.sucio || ms - pintado >= 48) { V.sucio = false; pintado = ms; pinta(ms); }
    if (!QUIETO || V.vel) pide(true); else antes = 0;
  }
  var tmp = document.createElement('canvas');
  /* La figura de la vista k, del tamaño en que se va a ver: silueta oscura (sombra), la foto, o el casco con volumen. */
  function figura(k, ancho, alto) {
    var c = V.caja, m = V.meta, clave = V.modo + ':' + (V.modo === 'volumen' ? V.pos.toFixed(2) : k) + ':' + ancho + 'x' + alto;
    if (V.clave === clave && V.figura) return V.figura;
    var f = V.figura || (V.figura = document.createElement('canvas'));
    f.width = ancho; f.height = alto;
    var x = f.getContext('2d'), i, j, p, d, im;
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    if (V.modo === 'foto') {
      var foto = V.imgs[k], kx = (foto.naturalWidth || m.w) / m.mw, ky = (foto.naturalHeight || m.h) / m.mh;
      if (foto.complete && foto.naturalWidth) x.drawImage(foto, c.x * kx, c.y * ky, c.w * kx, c.h * ky, 0, 0, ancho, alto);
      else { foto.onload = function () { if (V) { V.clave = ''; pide(); } }; clave = ''; }
    } else if (V.modo === 'volumen') {
      var casco = V.casco, hondo = E.vistaCasco(casco, V.pos / V.total * 2 * Math.PI), L = casco.lado, A = casco.alto;
      tmp.width = L; tmp.height = A; im = tmp.getContext('2d').createImageData(L, A); d = im.data;
      for (j = 0; j < A; j++) for (i = 0; i < L; i++) {
        var h0 = hondo[j * L + i]; if (!h0) continue;
        /* Luz de arriba a la izquierda: lo que mira hacia allá sale más claro. */
        var hx = hondo[j * L + Math.max(0, i - 1)] || h0, hy = hondo[Math.max(0, j - 1) * L + i] || h0, luz = entre(72 + (h0 - 150) * 0.5 + (h0 - hx) * 2.2 + (h0 - hy) * 1.6, 26, 196);
        p = (j * L + i) * 4; d[p] = luz; d[p + 1] = luz; d[p + 2] = luz + 6; d[p + 3] = 255;
      }
      tmp.getContext('2d').putImageData(im, 0, 0);
      x.drawImage(tmp, 0, 0, ancho, alto);
    } else {
      /* Sombra: la silueta recortada a su caja, con la orilla suave, oscura y un poco más clara arriba. */
      var sil = V.siluetas[k]; tmp.width = c.w; tmp.height = c.h; im = tmp.getContext('2d').createImageData(c.w, c.h); d = im.data;
      for (j = 0; j < c.h; j++) for (i = 0; i < c.w; i++) {
        var q = (c.y + j) * m.mw + c.x + i, s = sil[q] * 4 + (sil[q - 1] || 0) + (sil[q + 1] || 0) + (sil[q - m.mw] || 0) + (sil[q + m.mw] || 0);
        if (!s) continue;
        p = (j * c.w + i) * 4; d[p + 3] = Math.min(255, s * 32);
      }
      tmp.getContext('2d').putImageData(im, 0, 0);
      x.drawImage(tmp, 0, 0, ancho, alto);
      x.globalCompositeOperation = 'source-in';
      var g = x.createLinearGradient(0, 0, 0, alto); g.addColorStop(0, '#3A3A40'); g.addColorStop(1, '#141416');
      x.fillStyle = g; x.fillRect(0, 0, ancho, alto);
      x.globalCompositeOperation = 'source-over';
    }
    V.clave = clave;
    return f;
  }
  function entre(v, a, b) { return v < a ? a : v > b ? b : v; }
  function pinta(ms) {
    var x = lienzo.getContext('2d'), W = lienzo.width, H = lienzo.height, c = V.caja;
    var k = E.vista(V.pos, V.total), giro = V.pos / V.total * 2 * Math.PI;
    var fondo = x.createRadialGradient(W / 2, H * 0.36, 0, W / 2, H * 0.4, Math.max(W, H) * 0.75);
    fondo.addColorStop(0, '#FFFFFF'); fondo.addColorStop(0.6, '#F6F3EE'); fondo.addColorStop(1, '#EAE5DE');
    x.fillStyle = fondo; x.fillRect(0, 0, W, H);

    /* El cubo: una caja de líneas finas que gira con la figura. */
    var altoCubo = V.meta.parte === 'cara' ? 1.8 : 2.5, medio = 0.8, u = Math.min(H * 0.8 / (altoCubo + 0.45), W * 0.37), cx = W / 2, piso = H * 0.52 + altoCubo * u * 0.5;
    var inclina = 0.16, lejos = 9, cs = Math.cos(giro + 0.45), sn = Math.sin(giro + 0.45), ci = Math.cos(inclina), si = Math.sin(inclina);
    function punto(X, Y, Z) {   /* se mira un poco desde arriba: lo de atrás sube en la pantalla */
      var x1 = X * cs + Z * sn, z1 = -X * sn + Z * cs, y2 = Y * ci + z1 * si, z2 = -Y * si + z1 * ci, e = lejos / (lejos + z2);
      return [cx + x1 * e * u, piso - y2 * e * u, z2];
    }
    var v = [], a, b;
    for (a = 0; a < 8; a++) v.push(punto(a & 1 ? medio : -medio, a & 2 ? altoCubo : 0, a & 4 ? medio : -medio));
    var aristas = [[0, 1], [1, 5], [5, 4], [4, 0], [2, 3], [3, 7], [7, 6], [6, 2], [0, 2], [1, 3], [5, 7], [4, 6]];
    function lineas(frente, tinta) {
      x.strokeStyle = tinta; x.lineWidth = Math.max(1, W / 520); x.beginPath();
      aristas.forEach(function (ar) { a = v[ar[0]]; b = v[ar[1]]; if (((a[2] + b[2]) / 2 < 0) === frente) { x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); } });
      x.stroke();
    }
    x.fillStyle = 'rgba(120,110,100,.06)'; x.beginPath();
    [0, 1, 5, 4].forEach(function (n, i) { if (i) x.lineTo(v[n][0], v[n][1]); else x.moveTo(v[n][0], v[n][1]); });
    x.closePath(); x.fill();
    lineas(false, 'rgba(62,63,63,.2)');

    /* La figura, de pie en el centro del piso; respira muy suave. */
    var respira = QUIETO ? 1 : 1 + 0.006 * Math.sin(ms / 5200 * 2 * Math.PI);
    var pies = punto(0, 0, 0), alto = altoCubo * 0.9 * u, ancho = alto * c.w / c.h, tope = u * 1.5;
    if (ancho > tope) { alto *= tope / ancho; ancho = tope; }
    alto = Math.round(alto); ancho = Math.round(ancho);
    var sombra = x.createRadialGradient(pies[0], pies[1], 0, pies[0], pies[1], ancho * 0.7);
    sombra.addColorStop(0, 'rgba(30,26,22,.26)'); sombra.addColorStop(1, 'rgba(30,26,22,0)');
    x.save(); x.translate(pies[0], pies[1]); x.scale(1, 0.24); x.translate(-pies[0], -pies[1]); x.fillStyle = sombra; x.beginPath(); x.arc(pies[0], pies[1], ancho * 0.7, 0, 7); x.fill(); x.restore();
    var delante = 'rgba(62,63,63,.3)';
    if (V.modo === 'foto') lineas(true, delante);   /* la foto va encima del cubo: ninguna arista la cruza */
    if (ancho > 1 && alto > 1) {
      var f = figura(k, ancho, alto);
      x.drawImage(f, pies[0] - ancho * respira / 2, pies[1] - alto * respira, ancho * respira, alto * respira);
    }

    /* La neblina de abajo: tres nubes claras que se mecen despacio y un velo hasta el borde. */
    if (V.modo !== 'foto') {
      var t = QUIETO ? 0 : ms / 1000;
      [[-0.55, 0.9, 0], [0.5, 1.05, 2.1], [0, 1.3, 4.2]].forEach(function (n) {
        var nx = pies[0] + (n[0] + 0.1 * Math.sin(t / 7 + n[2])) * u, ny = pies[1] + u * 0.08, r = u * n[1] * 0.8;
        var nube = x.createRadialGradient(nx, ny, 0, nx, ny, r);
        nube.addColorStop(0, 'rgba(250,248,245,.62)'); nube.addColorStop(1, 'rgba(250,248,245,0)');
        x.save(); x.translate(nx, ny); x.scale(1, 0.34); x.translate(-nx, -ny); x.fillStyle = nube; x.beginPath(); x.arc(nx, ny, r, 0, 7); x.fill(); x.restore();
      });
      var sube = u * (V.meta.parte === 'cara' ? 0.75 : 0.25), velo = x.createLinearGradient(0, pies[1] - sube, 0, pies[1] + u * 0.25);
      velo.addColorStop(0, 'rgba(246,243,238,0)'); velo.addColorStop(1, 'rgba(246,243,238,.96)');
      x.fillStyle = velo; x.fillRect(0, pies[1] - sube, W, H);
      lineas(true, delante);
    }
  }

  /* El dedo recorre las vistas; al soltar queda una inercia corta. */
  lienzo.addEventListener('pointerdown', function (e) { if (!V) return; V.dedo = { x: e.clientX, t: e.timeStamp }; V.vel = 0; try { lienzo.setPointerCapture(e.pointerId); } catch (x) {} });
  lienzo.addEventListener('pointermove', function (e) {
    if (!V || !V.dedo) return;
    var d = E.arrastre(e.clientX - V.dedo.x, lienzo.clientWidth, V.total), dt = e.timeStamp - V.dedo.t;
    V.pos += d; if (dt > 0) V.vel = V.vel * 0.5 + (d / dt * 1000) * 0.5;
    V.dedo = { x: e.clientX, t: e.timeStamp }; pide();
  });
  function suelta(e) { if (V && V.dedo) { if (QUIETO || e.timeStamp - V.dedo.t > 90) V.vel = 0; V.dedo = null; pide(); } }   /* si el dedo se detuvo antes de soltar, se queda ahí */
  lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);
  lienzo.addEventListener('keydown', function (e) {
    if (!V || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault(); V.vel = 0; V.pos = Math.round(V.pos) + (e.key === 'ArrowRight' ? 1 : -1); pide();
  });
  window.addEventListener('resize', function () { if (V) { medir(); pide(); } });

  /* Recorte: vuelve a sacar las siluetas de las mismas fotos con otro umbral (si el fondo se cuela o se come a la persona). */
  async function recortar() {
    if (!V) return;
    var yo = V, m = V.meta, umbral = Number($('recorte').value) || E.UMBRAL, k;
    nota('Ajustando el recorte…');
    if (!yo.chicos) {
      var c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), chicos = [];
      c.width = m.mw; c.height = m.mh;
      for (k = 0; k < yo.total; k++) {
        if (!yo.imgs[k].complete || !yo.imgs[k].naturalWidth) await new Promise(function (r) { yo.imgs[k].onload = yo.imgs[k].onerror = r; });
        x.drawImage(yo.imgs[k], 0, 0, m.mw, m.mh);
        chicos.push(new Uint8ClampedArray(x.getImageData(0, 0, m.mw, m.mh).data));
      }
      yo.chicos = chicos;
    }
    if (V !== yo) return;
    var fondo = new Uint8ClampedArray(m.fondo), siluetas = [];
    for (k = 0; k < yo.total; k++) {
      siluetas.push(E.mascara(yo.chicos[k], fondo, m.mw, m.mh, { umbral: umbral }));
      if (k % 8 === 7) await new Promise(function (r) { setTimeout(r, 0); });
    }
    if (V !== yo) return;
    yo.siluetas = siluetas; yo.caja = E.cajaDeTodas(siluetas, m.mw, m.mh); yo.clave = ''; yo.casco = null; yo.zip = null;
    if (yo.modo === 'volumen') yo.casco = E.tallar(siluetas, m.mw, m.mh, { lado: 56 });
    m.umbral = umbral; m.siluetas = E.apretar(siluetas, m.mw, m.mh);
    if (V === yo) guardarMeta(m).catch(function () {});   /* solo si su giro sigue abierto (borrarlo lo cierra antes) */
    nota('Recorte ajustado.'); pide(); zipAntes();
  }

  /* Guardar en Archivos: un .zip con las fotos, las siluetas y sus datos. Lo entrega el botón de compartir del sistema
     (la persona elige dónde) o, si no hay, baja como descarga. Es la única salida, y la abre ella.
     El .zip se arma solo al abrir el giro, antes del toque: iOS solo deja compartir justo después de un toque. */
  function armarZip(yo) {
    if (!yo.zip) yo.zip = (async function () {
      var m = yo.meta, siluetas = yo.siluetas, lista = [], k;
      for (k = 0; k < yo.total; k++) lista.push({ nombre: E.nombreFoto(k), datos: new Uint8Array(await aBytes(yo.fotos[k])) });
      for (k = 0; k < yo.total; k++) lista.push({ nombre: E.nombreFoto(k).replace('foto-', 'silueta-').replace('.jpg', '.png'), datos: E.png(siluetas[k], m.mw, m.mh) });
      var datos = { que: 'Escaneo de prueba de Alma', fecha: m.fecha, parte: m.parte, fotos: m.total, cada_ms: m.cadaMs || 1000,
        angulos: 'Se supone una vuelta pareja: la foto i (desde 0) va a 360 × i / ' + m.total + ' grados.',
        foto: { ancho: m.w, alto: m.h, espejo: false }, silueta: { ancho: m.mw, alto: m.mh, umbral: m.umbral } };
      var texto = unescape(encodeURIComponent(JSON.stringify(datos, null, 1))), bytes = new Uint8Array(texto.length);
      for (k = 0; k < texto.length; k++) bytes[k] = texto.charCodeAt(k);
      lista.push({ nombre: 'escaneo.json', datos: bytes });
      var fecha = new Date(m.fecha), nombre = E.nombreZip(m.parte, fecha), partes = E.zipPartes(lista, fecha);
      return typeof File === 'function' ? new File(partes, nombre, { type: 'application/zip' }) : Object.assign(new Blob(partes, { type: 'application/zip' }), { name: nombre });
    })();
    return yo.zip;
  }
  function zipAntes() { var yo = V; setTimeout(function () { if (V === yo && yo) armarZip(yo).catch(function () { yo.zip = null; }); }, 700); }
  async function archivos() {
    if (!V) return;
    var yo = V, zip;
    try {
      nota('Preparando el archivo…');
      zip = await armarZip(yo);
      if (V !== yo) return;
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [zip] })) {
        try { await navigator.share({ files: [zip] }); nota('Listo. Si lo guardaste en iCloud Drive, esa copia sí sube a tu iCloud.'); return; }
        catch (e) {
          if (e && e.name === 'AbortError') { nota(''); return; }
          if (e && e.name === 'NotAllowedError') { nota('Ya está listo. Toca otra vez «Guardar en Archivos».'); return; }
        }
      }
      var u = URL.createObjectURL(zip), a = Object.assign(document.createElement('a'), { href: u, download: zip.name });
      document.body.append(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
      nota('Listo. Búscalo en Descargas: ' + zip.name);
    } catch (e) { yo.zip = null; nota('No pude armar el archivo. Prueba otra vez.', true); }
  }

  /* ───── Los botones ───── */
  function parte(cual) { S.parte = cual; $('b-cuerpo').setAttribute('aria-pressed', String(cual === 'cuerpo')); $('b-cara').setAttribute('aria-pressed', String(cual === 'cara')); }
  $('b-cuerpo').addEventListener('click', function () { parte('cuerpo'); });
  $('b-cara').addEventListener('click', function () { parte('cara'); });
  $('b-empezar').addEventListener('click', empezar);
  $('b-cancelar').addEventListener('click', function () { cancelar(''); });
  ['b-apoyado', 'b-reintentar', 'b-seguir'].forEach(function (id) { $(id).addEventListener('click', function () { if (S.espera) S.espera(id); }); });
  $('b-mis').addEventListener('click', abrirLista);
  $('b-mis2').addEventListener('click', abrirLista);
  $('b-cerrar-lista').addEventListener('click', function () { if (vuelveA === 'visor' && V) { paso('visor'); medir(); pide(); } else paso('preparar'); });
  $('b-nuevo').addEventListener('click', function () { cerrarVisor(); paso('preparar'); aviso(''); });
  $('b-sombra').addEventListener('click', function () { modo('sombra'); });
  $('b-foto').addEventListener('click', function () { modo('foto'); });
  $('b-volumen').addEventListener('click', function () { modo('volumen'); });
  $('recorte').addEventListener('change', recortar);
  $('b-archivos').addEventListener('click', archivos);

  /* Salir de la pantalla a medio escaneo: la cámara se apaga y lo no guardado se descarta. */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (!camara.hidden) cancelar('Se detuvo porque saliste de la pantalla. No quedó nada guardado de ese intento.'); }
    else pide();
  });
  window.addEventListener('pagehide', function () { if (!camara.hidden) cancelar(''); else apagar(); });
  paso('preparar');
})();
