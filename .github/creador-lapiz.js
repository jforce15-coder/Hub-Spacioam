/* Modo creador · paso 0 «Escena» (Juan, 14-dic-2026; registro pjmxnc57n8715).
   Una sola pieza dibuja el storyboard: js/creador-lapiz.js (JSON de paneles → SVG). Esta revisión, sin red:
   - el mismo JSON da el mismo SVG (semilla fija), con el lápiz azul de construcción, los tres grises, el papel crema y su grano;
   - lo que Claude manda mal se rechaza con un mensaje que dice qué hacer en su lugar;
   - el tope de 2:00 (tomas de 3 a 8 s; lo propio cuenta lo que dura) recorta o avisa, nunca pasa de 2:00;
   - la tarjeta mixta: TU VIDEO · 0:04–0:09 con el cuadro real, o POR GENERAR · B-ROLL a lápiz; solo cuadros seguros;
   - un cambio por voz redibuja primero los paneles y lo que usa al personaje que cambió;
   - nadie más dibuja: ni la página ni el Apps Script escriben trazos; las listas del prompt son las del lápiz;
   - la llamada a Claude va por la escalera (iaMensajes_), con el prompt en JSON y solo para el principal; nada en el repo.
   Uso: node .github/creador-lapiz.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
let fallas = 0;
const ok = (c, m) => { if (c) console.log('✓ ' + m); else { fallas++; console.log('::error::✗ ' + m); } };

const L = require(path.join(RAIZ, 'js/creador-lapiz.js'));
const escena = {
  titulo: 'Prueba', seq: 3,
  personajes: [{ id: 'papa', nombre: 'Papá', edad: 'adulto', pelo: 'corto', bigote: true, atuendos: ['diario', 'ciclista'], atuendo: 'diario', notas: ['bigote ancho'] },
    { id: 'nina', nombre: 'Niña', edad: 'nino', pelo: 'chongos', atuendos: ['vestido'], atuendo: 'vestido' }],
  material: [{ id: 'M1', tipo: 'video', nombre: 'bici', dur: 24 }],
  paneles: [
    { seg: 6, encuadre: 'general', camara: { mov: 'grua', dir: 'abajo' }, fondo: { lugar: 'calle', luz: 'dia', cosas: [{ tipo: 'volcan', x: 0.7 }] }, figuras: [], nota: 'Amanece.', fuente: { tipo: 'por_generar', clase: 'b-roll' } },
    { seg: 5, encuadre: 'conjunto', camara: { mov: 'paneo', dir: 'der' }, fondo: { lugar: 'fachadas' }, figuras: [{ tipo: 'persona', personaje: 'papa', x: 0.5, en: 'bici' }], nota: 'Entra papá en bici.', fuente: { tipo: 'propio', material: 'M1', desde: 4, hasta: 9 } },
    { seg: 4, encuadre: 'primer_plano', camara: { mov: 'zoom_in' }, fondo: { lugar: 'fachadas' }, figuras: [{ tipo: 'persona', personaje: 'nina', x: 0.5, giro: 'frente', expresion: 'sonrie', pose: 'saluda' }], nota: 'Ríe.', fuente: { tipo: 'por_generar', clase: 'toma' } }
  ]
};

// 1) Mismo JSON → mismo SVG, y es story sketch (azul, grises, papel, grano)
const v = L.validarEscena(escena);
ok(v.ok && !v.errores.length, 'La escena de ejemplo es válida (' + v.errores.join(' | ') + ')');
const e = L.normalizar(escena);
const t1 = L.tarjeta(e.paneles[0], e, { seq: 3, inicio: 0 }), t1b = L.tarjeta(e.paneles[0], e, { seq: 3, inicio: 0 });
ok(t1 === t1b && L.panel(e.paneles[2], e) === L.panel(e.paneles[2], e) && JSON.stringify(L.hojaParte(e.personajes[0], 'giro')) === JSON.stringify(L.hojaParte(e.personajes[0], 'giro')), 'El mismo JSON da el mismo SVG (tarjeta, panel y hoja)');
const p3 = L.tarjeta(e.paneles[2], e, { seq: 3, inicio: 11 });
ok(/#7FA2DE/i.test(p3), 'El dibujo lleva el lápiz azul de construcción (#7FA2DE)');
ok(/#A99F90/i.test(t1) && /#7E766B/i.test(t1 + p3) && /#3C3834/i.test(t1 + p3), 'El dibujo lleva los tres grises de marcador');
ok(/class="papel"/.test(t1) && /#F3E7D0/i.test(t1) && /<pattern id="g/.test(t1), 'La tarjeta es de papel crema con grano');
ok(/SEQ 03 · 01/.test(t1) && /0:00–0:06/.test(t1), 'La tarjeta lleva «SEQ 03 · 01» y su tiempo');
ok(/#B5432F/i.test(t1), 'Las flechas y palabras de cámara van en rojo');
const parte = q => L.hojaParte(e.personajes[0], q);
ok(parte('giro').length >= 4 && parte('caras').length >= 4 && parte('ropa').length === e.personajes[0].atuendos.length && L.hojaGrande(e.personajes[0], 1) !== L.hojaGrande(e.personajes[0], 0), 'La Hoja de personaje trae giro, caras, cada atuendo y la figura grande que gira');

// 2) Tarjeta mixta y cuadros seguros
const foto = 'data:image/jpeg;base64,' + Buffer.alloc(30, 7).toString('base64');
const tp = L.tarjeta(e.paneles[1], e, { seq: 3, inicio: 6, foto });
ok(/TU VIDEO · 0:04–0:09/.test(tp) && /<image href="data:image\/jpeg;base64,/.test(tp), 'Un panel propio muestra el cuadro real con «TU VIDEO · 0:04–0:09»');
ok(/POR GENERAR · B-ROLL/.test(t1) && /POR GENERAR/.test(p3), 'Un panel por generar queda a lápiz con «POR GENERAR · B-ROLL»');
const malo = L.tarjeta(e.paneles[1], e, { seq: 3, foto: 'javascript:alert(1)' });
ok(!/javascript:/.test(malo) && !L.fotoOk('javascript:x') && !L.fotoOk('data:text/html;base64,AA') && L.fotoOk(foto), 'Solo entran cuadros seguros (data:image, blob: o https:)');
ok(!/<script/i.test(L.tarjeta(L.normPanel({ nota: '<script>x</script>' }, 0), e, {})), 'El texto de Claude se escapa: nunca un <script> en el SVG');

// 3) Lo malo de Claude se rechaza diciendo qué hacer
const r1 = L.validarEscena({ paneles: [{ encuadre: 'plano_americano', seg: 5, nota: 'x', figuras: [{ tipo: 'dragon', pose: 'vuela', personaje: 'tio' }] }] });
const msj = r1.errores.join(' | ');
ok(!r1.ok && /usa uno de: general, conjunto/.test(msj) && /usa uno de: persona, perro/.test(msj) && /agrégalo a «personajes»/.test(msj), 'Un valor fuera de la lista se rechaza con «usa uno de: …»');
ok(/una toma dura de 3 a 8 s/.test(L.validarEscena({ paneles: [{ seg: 20, nota: 'x' }] }).errores.join(' ')), 'Una toma de 20 s se rechaza: de 3 a 8 s');
ok(/usa el id de un material/.test(L.validarEscena({ paneles: [{ seg: 5, nota: 'x', fuente: { tipo: 'propio', material: 'M9' } }] }).errores.join(' ')), 'Un tramo propio sin material válido se rechaza diciendo qué usar');
ok(/falta «nota»/.test(L.validarEscena({ paneles: [{ seg: 5 }] }).errores.join(' ')) && !L.validarEscena(null).ok, 'Sin nota o sin escena se rechaza');

const rep = L.reparar({ personajes: [{ id: 'papa', edad: 'adulto' }, { id: 'perro', nombre: 'Perro', edad: 'adulto' }], paneles: [{ seg: 5, nota: 'x', encuadre: 'encuadre general', camara: { mov: 'Zoom in' },
  figuras: [{ tipo: 'bici', personaje: 'papa', pose: 'ciclista' }, { tipo: 'perro', personaje: 'perro', pose: 'corre' }], fuente: { tipo: 'por generar', clase: 'B-roll' } }] });
ok(L.validarEscena(rep).ok && rep.paneles[0].encuadre === 'general' && rep.paneles[0].camara.mov === 'zoom_in' && rep.paneles[0].figuras[0].tipo === 'persona' && rep.paneles[0].figuras[0].en === 'bici' &&
  rep.paneles[0].figuras[1].personaje === '' && rep.personajes.length === 1 && rep.paneles[0].fuente.tipo === 'por_generar' && rep.paneles[0].fuente.clase === 'b-roll',
  'Lo casi bien de Claude se arregla antes de validar: «encuadre general», una bici con personaje (persona en bici) y un perro como personaje');
ok(/L\.reparar\(/.test(fs.readFileSync(path.join(RAIZ, 'alma/creador.html'), 'utf8')), 'La página arregla lo casi bien (L.reparar) antes de validar');
const soloPerro = L.panel(L.normPanel({ seg: 4, nota: 'x', encuadre: 'medio', figuras: [{ tipo: 'perro', pose: 'corre', x: 0.5 }] }, 0), e);
ok(soloPerro !== L.panel(L.normPanel({ seg: 4, nota: 'x', encuadre: 'medio', figuras: [] }, 0), e), 'Un encuadre cercano sin personas se acerca al perro (no lo deja fuera del cuadro)');

// 4) Tope de 2:00
const muchos = []; for (let i = 0; i < 20; i++) muchos.push(L.normPanel({ seg: 8, nota: 'x' }, i));
const tp1 = L.tope(muchos);
ok(tp1.total <= 120 && tp1.total === 120 && tp1.paneles.length === 15 && tp1.avisos.length >= 1, 'Nunca pasa de 2:00: lo que no cabe se quita y avisa');
const tp2 = L.tope([L.normPanel({ seg: 2, nota: 'x' }, 0), L.normPanel({ seg: 30, nota: 'x' }, 1), L.normPanel({ nota: 'x', fuente: { tipo: 'propio', material: 'M1', desde: 0, hasta: 12 } }, 2)]);
ok(tp2.paneles[0].seg === 3 && tp2.paneles[1].seg === 8 && tp2.paneles[2].seg === 8 && tp2.paneles[2].fuente.hasta === 8, 'Tomas de 3 a 8 s; un tramo propio cuenta lo que dura (y se corta a 8 s con aviso)');
const casi = []; for (let i = 0; i < 14; i++) casi.push(L.normPanel({ seg: 8, nota: 'x' }, i)); casi.push(L.normPanel({ seg: 8, nota: 'x' }, 14)); casi.push(L.normPanel({ seg: 8, nota: 'x' }, 15));
ok(L.tope(casi).total === 120, 'El contador llega justo a 2:00');
ok(L.TOPE_S === 120 && L.TOMA_MIN === 3 && L.TOMA_MAX === 8 && L.mmss(42) === '0:42' && L.mmss(120) === '2:00', 'Tope 2:00, tomas de 3 a 8 s, y el contador en m:ss');

// 4b) Video de artista (specs/2026-12-17-videos-artista, T1): los paneles suman el largo de la canción; redes hasta 2:00,
//     musical hasta 4:00 con escenas de 3 a 15 s; cada panel marca TÚ o AVATAR y su mundo con IA.
const redes45 = { video: { formato: 'redes', cancion: { nombre: 'Luna', seg: 45 } } };
const lr = L.limites(redes45), lm = L.limites({ video: { formato: 'musical', cancion: { seg: 210 } } });
ok(lr.tope === 45 && lr.tomaMax === 8 && lm.tope === 210 && lm.tomaMax === 15 && L.limites({}).tope === 120 && L.limites({ video: { formato: 'redes', cancion: { seg: 300 } } }).tope === 120 && L.limites({ video: { formato: 'musical', cancion: { seg: 900 } } }).tope === 240,
  'Video de artista: redes dura lo que la canción hasta 2:00; musical, la canción completa hasta 4:00 con escenas de hasta 15 s; sin video, 2:00');
const v8 = []; for (let i = 0; i < 10; i++) v8.push(L.normPanel({ seg: 8, nota: 'x' }, i));
const tv = L.tope(v8, [], lr);
ok(tv.total === 45 && tv.avisos.some(a => /0:45/.test(a)) && L.tope(v8).total === 80, 'Los paneles se recortan al largo de la canción (0:45) y lo avisan; sin límites, el tope de siempre');
const mus = []; for (let i = 0; i < 16; i++) mus.push(L.normPanel({ seg: 15, nota: 'x' }, i));
ok(L.tope(mus, [], lm).total === 210 && L.tope(mus, [], lm).paneles.every(p => p.seg <= 15), 'Un Video musical de 3:30 llega a 3:30 con 16 paneles de hasta 15 s');
ok(/una toma dura de 3 a 15 s/.test(L.validarEscena({ video: { formato: 'musical', cancion: { seg: 200 } }, paneles: [{ seg: 20, nota: 'x' }] }).errores.join(' ')) && L.validarEscena({ video: { formato: 'musical', cancion: { seg: 200 } }, paneles: [{ seg: 12, nota: 'x' }] }).ok,
  'En el Video musical una escena de 12 s vale y una de 20 s se rechaza diciendo «de 3 a 15 s»');
ok(/usa uno de: tu, avatar/.test(L.validarEscena({ paneles: [{ seg: 5, nota: 'x', quien: 'doble' }] }).errores.join(' ')), '«quien» fuera de la lista se rechaza: usa tu o avatar');
const ev = L.normalizar(Object.assign({ paneles: [{ seg: 5, nota: 'Canta en la luna.', quien: 'tu', mundo: 'desierto de arena dorada, luna enorme' }, { seg: 5, nota: 'Vuela.', quien: 'avatar' }] }, redes45));
const tt = L.tarjeta(ev.paneles[0], ev, { seq: 1 }), ta = L.tarjeta(ev.paneles[1], ev, { seq: 1 });
ok(ev.video.formato === 'redes' && ev.video.cancion.seg === 45 && L.normalizar({}).video === null, 'La escena guarda su video (formato y canción); una escena normal no lleva video');
ok(/data-quien="tu"/.test(tt) && />TÚ</.test(tt) && /Mundo: desierto de arena dorada/.test(tt) && /data-quien="avatar"/.test(ta) && />AVATAR</.test(ta) && !/data-quien/.test(t1), 'La tarjeta marca TÚ o AVATAR y escribe la línea del mundo; una escena normal no lleva marca');
ok(L.tarjeta(ev.paneles[0], ev, { seq: 1 }) === tt && !/<script/.test(L.tarjeta(L.normPanel({ seg: 5, nota: 'x', quien: 'tu', mundo: '<script>x</script>' }, 0), ev, {})), 'El mismo panel da la misma tarjeta y el mundo se escapa');

// 5) Cambios por voz: primero el storyboard
const cb = L.aplicarCambios(e, { personajes: [{ id: 'papa', accesorios: ['lentes_aviador'] }] });
ok(cb.paneles.join(',') === '2' && cb.personajes.join(',') === 'papa' && cb.escena.personajes[0].accesorios.indexOf('lentes_aviador') >= 0, '«Con lentes de aviador» cambia la hoja y redibuja los paneles donde sale');
ok(/lt|#1d1b19|lente/i.test(L.panel(cb.escena.paneles[1], cb.escena)) && L.panel(cb.escena.paneles[1], cb.escena) !== L.panel(e.paneles[1], e), 'El panel con el personaje cambiado se dibuja distinto');
const cb2 = L.aplicarCambios(e, { paneles: [Object.assign({}, escena.paneles[2], { n: 3, fuente: { tipo: 'propio', material: 'M1', desde: 10, hasta: 14 } })], quitar: [1] });
ok(cb2.escena.paneles.length === 2 && cb2.escena.paneles[1].fuente.tipo === 'propio' && cb2.paneles[0] === 2, '«Este hazlo con mi video» cambia el tipo del panel; quitar renumera');

// 6) Nadie más dibuja, las listas son las mismas, la llamada a Claude va por la escalera
const pag = fs.readFileSync(path.join(RAIZ, 'alma/creador.html'), 'utf8');
const gas = fs.readFileSync(path.join(RAIZ, 'apps-script/creador.js'), 'utf8');
ok(!/<path\b|<ellipse\b|<polyline\b/.test(pag.replace(/<svg class="ic"[\s\S]*?<\/svg>/g, '').replace(/<a class="[^"]*\bsa-inicio"[\s\S]*?<\/a>/, '')) && !/<svg|<path/.test(gas), 'Solo js/creador-lapiz.js dibuja: ni la página ni el Apps Script escriben trazos');
ok(/js\/creador-lapiz\.js/.test(pag) && /var L = window\.CreadorLapiz;/.test(pag) && ['tarjeta', 'hojaParte', 'hojaGrande', 'aplicarCambios', 'tope', 'validarEscena'].every(f => pag.includes('L.' + f + '(')), 'La página dibuja con CreadorLapiz (tarjeta, hoja, aplicarCambios y tope)');
ok(/js\/sa-microfono\.js/.test(pag) && /SAMicrofono\.oir/.test(pag), 'El micrófono de Describir va por SAMicrofono');
ok(/data-una-pantalla/.test(pag) || /name="viewport"/.test(pag), 'La página tiene su etiqueta viewport');
ok(/Storyboard/.test(pag) && /Movie still/.test(pag) && /Creación/.test(pag) && /Video <small>pronto/.test(pag), 'Las fases: Storyboard · Movie still · Creación; Video dice «pronto» (Juan, 18-dic-2026; lo revisa a fondo .github/storyboard-estilo.js)');
ok(/CreadorMaterialApp/.test(pag) && /type="file"/.test(pag) && /accept="video\/\*,image\/\*"/.test(pag), 'Tu material: del carrete (input de archivo) y del rollo de la app (CreadorMaterialApp)');
ok(!/higgsfield|gemini|openai|replicate|stability/i.test(pag + gas), 'Sin servicios de imágenes ni de video de pago en este paso');
const ctx = { PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) } };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(RAIZ, 'apps-script/storyboardestilo.js'), 'utf8'), ctx); vm.runInContext(gas, ctx);
const LS = vm.runInContext('CREADOR_LISTAS_', ctx);
ok(JSON.stringify(LS) === JSON.stringify(L.ESQUEMA), 'Las listas del prompt (CREADOR_LISTAS_) son las del lápiz (ESQUEMA)');
ok(JSON.stringify(vm.runInContext('CREADOR_VIDEO_TOPE_', ctx)) === JSON.stringify(L.VIDEO_TOPE) && vm.runInContext('CREADOR_VIDEO_TOMA_.musical', ctx) === L.limites({ video: { formato: 'musical' } }).tomaMax,
  'Los topes del Video de artista del prompt son los del lápiz (VIDEO_TOPE y la toma del musical)');
const vctx = vm.runInContext('creadorVideoContexto_(creadorVideo_({ formato: "redes", cancion: { nombre: "Luna", seg: 45 } }))', ctx);
ok(/EXACTAMENTE 45 s/.test(vctx) && /quien/.test(vctx) && /mundo/.test(vctx) && /coro/.test(vctx) && vm.runInContext('creadorVideo_(null)', ctx) === null && vm.runInContext('creadorVideo_({ formato: "x", cancion: { seg: 999 } }).cancion.seg', ctx) === 120,
  'El Video de artista le pide a Claude la plantilla «video de canción» (los paneles suman el largo, quien y mundo); lo raro se acota');
ok(/\?modo=artista/.test(fs.readFileSync(path.join(RAIZ, 'js/jam-oficio.js'), 'utf8')) && /data-jo': 'video'/.test(fs.readFileSync(path.join(RAIZ, 'js/jam-oficio.js'), 'utf8')) && /ARTISTA = \/\[\?&\]modo=artista/.test(pag) && /L\.limites\(/.test(pag),
  '«Crea tu video» del perfil de Música abre el Modo creador en modo artista y la página cuenta con los límites del video');
ok(/pie: \{ titulo: 'Crea tu video'/.test(fs.readFileSync(path.join(RAIZ, 'js/jam-oficio.js'), 'utf8')) && /class="spo-pie"/.test(fs.readFileSync(path.join(RAIZ, 'js/sa-perfil-oficio.js'), 'utf8')) && /\["Concepto"[^\n]*\["Narra"[^\n]*\["Tablero"/.test(pag) && /if \(ARTISTA && S\.paso === 1\) return contarIdea/.test(pag) && !/Al tablero<\/button>/.test(pag),
  'Del perfil al estudio (Juan, 25-dic-2026): el botón grande está abajo del perfil y abre los pasos Concepto → Narra → Tablero, no directo al tablero');
ok(/cfg\.posFija \|\| getCk\("sa_nav_hint"\)/.test(fs.readFileSync(path.join(RAIZ, 'js/sa-nav.js'), 'utf8')) && /:has\(> \.aviso:not\(\[hidden\]\)\)/.test(pag) && /\.lamina:has\(~ \.aviso/.test(pag),
  'Nada tapa los títulos del estudio (Juan, 31-dic-2026): la guía de la roca no sale donde la página le da su lugar (cfg.posFija en showHint, js/sa-nav.js) y el aviso se abre su hueco (.centro:has(> .aviso) y .lamina:has(~ .aviso), alma/creador.html)');
const pr = vm.runInContext('creadorPrompt_()', ctx);
ok(['rol', 'tarea', 'contexto', 'pasos', 'restricciones', 'formato_de_respuesta'].every(k => pr[k]) && /exagerad/.test(JSON.stringify(pr)) && /línea de acción/.test(JSON.stringify(pr)) && /80 y 90/.test(JSON.stringify(pr)),
  'El prompt va en JSON (rol, tarea, contexto, pasos, restricciones, formato_de_respuesta) y pide poses exageradas, línea de acción y encuadres de los 80 y 90');
ok(/iaMensajes_\(/.test(gas) && !/api\.anthropic\.com|ANTHROPIC_KEY/.test(gas) && /registrarUso_\(\{ app: 'ALMA', funcion: 'Modo creador'/.test(gas), 'Claude se llama por la escalera (iaMensajes_), sin llaves, y el costo queda en IA_USO como «Modo creador»');
ok((gas.match(/creadorQuien_\(ses\)/g) || []).length >= 4 && /paraClaudePrincipalSes_/.test(gas), 'Solo el administrador principal usa el Modo creador');
ok(!/setSharing|ANYONE/.test(gas), 'Las escenas y los cuadros quedan privados en el Drive (nunca con enlace)');
const cod = fs.readFileSync(path.join(RAIZ, 'apps-script/Código.js'), 'utf8');
ok(['creador', 'creadorDescribir', 'creadorGuardar', 'creador_probar'].every(a => cod.includes("case '" + a + "'")), 'El Hub conoce las acciones del Modo creador');

if (fallas) { console.log('::error::Modo creador: ' + fallas + ' revisión(es) fallaron. El dibujo vive solo en js/creador-lapiz.js; las listas de apps-script/creador.js deben ser las de su ESQUEMA.'); process.exit(1); }
console.log('Modo creador: todo bien.');
