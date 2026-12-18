/* Alma guía (Juan, 14-dic-2026 eligió la C en el banco «Inicio › Alma guía»; registro pjmxnhbqmh420, #1898) sin
   navegador y sin la app. Revisa:
   1. las reglas de js/alma-guia.js: frases cortas, qué botones salen en cada Contexto del momento (nada de Moment en bici
      ni en ruta; el Moment primero al parar y al crear), la música (Pausar · Seguir · Sugerida) y dónde cabe;
   2. los ganchos: inicio.html carga alma-guia.js y tiene #alma-guia; el Hub pasa la sugerida en musica_control y la
      trae en musica_estado (apps-script/kindlemusica.js).
   Decisión 121 (docs/decisiones/121-alma-guia.md)
   node .github/alma-guia.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

/* 1 · reglas */
const w = {}; vm.runInNewContext(leer('js/alma-guia.js'), { window: w, Math, String, Object, Array, Number });
const R = w.AlmaGuia && w.AlmaGuia.reglas;
ok(!!R, '1 · AlmaGuia.reglas corre sin navegador');
ok(R.CONTEXTOS.every(c => R.frase(c, null).length <= 60), '1 · cada frase tiene 60 caracteres o menos');
const NADA = { ok: true, conectado: true, sonando: { hay: false }, sugerida: { n: 2, titulo: 'Green Onions' } };
const PAUSA = { ok: true, conectado: true, sonando: { hay: true, suena: false, titulo: 'Chameleon' }, sugerida: NADA.sugerida };
const SUENA = { ok: true, conectado: true, sonando: { hay: true, suena: true, titulo: 'Cissy Strut' }, sugerida: NADA.sugerida };
const ids = (c, m, cam) => R.botones(c, m, cam).map(b => b.id).join(',');
ok(['bici', 'ruta'].every(c => [NADA, PAUSA, SUENA].every(m => !/moment/.test(ids(c, m, true)))), '1 · en bici y en ruta nunca sale el Moment');
ok(ids('bici', SUENA, true) === 'pausar,siguiente' && ids('ruta', PAUSA, true) === 'seguir,sugerida', '1 · en movimiento, el segundo botón es música otra vez');
ok(ids('parado', NADA, true) === 'moment,sugerida' && ids('creando', SUENA, true) === 'moment,pausar', '1 · al parar y al crear, el Moment va primero');
ok(ids('casa', NADA, true) === 'sugerida,moment' && ids('sin', PAUSA, true) === 'seguir,moment', '1 · en casa y sin contexto, la música primero');
ok(ids('casa', null, false) === '' && ids('bici', null, true) === '', '1 · sin música y sin cámara, no hay botones (la franja no sale)');
ok(R.musica(SUENA).id === 'pausar' && R.musica(PAUSA).id === 'seguir' && R.musica(NADA).id === 'sugerida', '1 · suena → Pausar · en pausa → Seguir · nada → Sugerida');
ok(R.musica({ ok: true, conectado: false, sonando: { hay: false } }) === null && R.musica({ ok: false }) === null, '1 · Spotify sin conectar o sin permiso: sin botón de música');
ok(R.botones('casa', NADA, true)[0].fuente === 'Spotify' && R.botones('casa', NADA, true)[1].fuente === '', '1 · la fuente va marcada en la música (Spotify) y no en el Moment');
ok(R.botones('casa', NADA, true)[0].n === 2, '1 · la Sugerida lleva su número para musica_control');
ok(R.contexto({ contexto: 'sin', disponible: false }, 'casa') === 'casa' && R.contexto({ contexto: 'bici', disponible: false }, 'casa') === 'casa', '1 · iPad sin sensor o sin permiso: manda el Papel del aparato (casa)');
ok(R.contexto({ contexto: 'volando' }, 'calle') === 'sin' && R.contexto(null, 'casa') === 'casa' && R.contexto({ contexto: 'bici' }, 'casa') === 'bici', '1 · contexto desconocido → sin (o casa con el aparato casa)');
ok(/^Suena «Cissy Strut»\.$/.test(R.frase('casa', SUENA)) && R.frase('bici', SUENA) === R.FRASES.bici, '1 · si suena, la frase lo dice (no en bici)');
ok(R.lugar(null, 100, 80) === null && R.lugar({ x: 200, y: 300, d: 120 }, 100, 150) === null && R.lugar({ x: 200, y: 500, d: 120 }, 100, 150) === 322, '1 · arriba de la roca; si no cabe, no sale');

/* 2 · ganchos */
const ini = leer('alma/inicio.html'), km = leer('apps-script/kindlemusica.js');
ok(/<script src="\.\.\/js\/alma-guia\.js\?v=/.test(ini) && /id="alma-guia"/.test(ini), '2 · inicio.html carga alma-guia.js y tiene #alma-guia');
ok(/AlmaGuia\.llamada\(/.test(ini) && /data-contexto/.test(ini), '2 · la llamada la esconde y la app avisa «contexto»');
ok(/musicaControl_\(\{[^}]*sugerida: b\.sugerida/.test(km), '2 · musica_control pasa la sugerida (antes se perdía)');
ok(/function musicaSugeridaDia_\(/.test(km) && /r\.sugerida = musicaSugeridaDia_\(\)/.test(km), '2 · musica_estado trae la sugerida del día');
const ctx = { Math, Date, String, Object, Array, Number }; vm.runInNewContext(km.split('/* ── Piezas ── */')[0] + '\n' + km.match(/function musicaTxt_[^\n]+/)[0] + '\n' + km.match(/function musicaSugeridaDia_\(\) \{[\s\S]*?\n\}/)[0] + '\nthis.s = musicaSugeridaDia_();', ctx);
ok(ctx.s && typeof ctx.s.n === 'number' && ctx.s.titulo && ctx.s.artista, '2 · musicaSugeridaDia_ da { n, titulo, artista }');
process.exit(fallo);
