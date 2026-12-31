/* El estilo de los storyboards vive en UNA pieza (Juan, 18-dic-2026; Decisión 125 (docs/decisiones/125-estilo-de-storyboards-y-proceso-del-creador.md)).
   Juan acordó como referencia principal los storyboards de Disney de los 80 y 90 y de Pixar, y los storyboards de
   lanzamiento salieron con un dibujante suelto (monigotes) porque el estilo solo estaba en un comentario. Esta revisión:
   - apps-script/storyboardestilo.js tiene la referencia (Disney 80 y 90 y Pixar), los rasgos y lo prohibido (monigotes);
   - los prompts de imagen del cuadro y del movie still salen de ahí, empiezan con el estilo y no nombran estudios;
   - el prompt de Claude del Modo creador usa ese rol (storyboardRolClaude_), no uno propio;
   - nadie más arma su propio prompt de storyboard: un archivo de código que habla de storyboard y de prompt usa la pieza;
   - el proceso del Modo creador (Storyboard → Movie still → Creación): no se salta un paso, el movie still arranca con lo
     del storyboard, las notas por voz quedan pegadas a su cuadro y a su transición, y redibujar no las borra;
   - la página tiene las tres fases y habla con creadorFicha; el Hub conoce creadorFicha y creadorPrompts.
   Uso: node .github/storyboard-estilo.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
let fallas = 0;
const ok = (c, m) => { if (c) console.log('✓ ' + m); else { fallas++; console.log('::error::✗ ' + m); } };
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

// 1) La pieza única del estilo
const E = require(path.join(RAIZ, 'apps-script/storyboardestilo.js'));
const S = E.STORYBOARD_ESTILO_;
ok(/Disney/.test(S.referencia) && /80 y 90/.test(S.referencia) && /Pixar/.test(S.referencia), 'La referencia es la acordada: storyboards de Disney de los 80 y 90 y de Pixar');
ok(S.rasgos.some(r => /lápiz/.test(r)) && S.rasgos.some(r => /gesto|línea de acción/.test(r)) && S.rasgos.some(r => /staging/.test(r)) && S.rasgos.some(r => /flechas/.test(r)) && S.rasgos.some(r => /numerado/.test(r)) && S.rasgos.some(r => /notas/.test(r)),
  'Los rasgos del storyboard de estudio: lápiz expresivo, gesto, staging, flechas de cámara, cuadros numerados y notas al margen');
ok(S.prohibido.some(r => /monigotes/.test(r)) && S.prohibido.some(r => /Alma/.test(r)), 'Lo prohibido: monigotes y dibujar a Alma');
const c = E.storyboardPromptCuadro_({ seq: 1, n: 3, seg: 4, plano: 'primer_plano', camara: 'push in', ve: 'Papá mira el teléfono', dialogo: '¿Qué me queda?', personajes: ['Papá, 38'], telefono: true });
ok(c.prompt.indexOf(S.imagen.estilo) === 0 && /SEQ 01 · 03/.test(c.prompt) && /blank/.test(c.prompt) && /stick figures/.test(c.negativo) && c.formato === '16:9', 'El prompt del cuadro empieza con el estilo, lleva su número, la pantalla en blanco y el negativo sin monigotes');
const st = E.storyboardPromptStill_({ personajes: 'Papá', escena: 'mira el portón', iluminacion: 'atardecer', escenario: 'auto', efectos: 'polvo', acabado: 'animacion_3d' });
ok(st.prompt.indexOf(S.still.acabados.animacion_3d) === 0 && /Lighting \(Spanish\): atardecer/.test(st.prompt) && E.storyboardPromptStill_({}).acabado === 'cine', 'El prompt del movie still sale de la ficha (personajes, escena, iluminación, escenario, efectos) y su acabado');
ok(![c.prompt, c.negativo, st.prompt, st.negativo, S.imagen.estilo].join(' ').match(/disney|pixar/i), 'Los prompts de imagen no nombran estudios (solo su método)');
ok(E.storyboardRevisarPrompt_(c).ok && E.storyboardRevisarPrompt_(st).ok && !E.storyboardRevisarPrompt_({ prompt: 'pencil sketch storyboard of a man', negativo: '' }).ok, 'Un prompt que no salió de la pieza se rechaza diciendo cómo armarlo');

// 2) El Modo creador usa la pieza
const gas = leer('apps-script/creador.js');
const ctx = { PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) } };
vm.createContext(ctx); vm.runInContext(leer('apps-script/storyboardestilo.js'), ctx); vm.runInContext(gas, ctx);
ok(vm.runInContext('creadorPrompt_().rol === storyboardRolClaude_()', ctx) && /Pixar/.test(vm.runInContext('creadorPrompt_().rol', ctx)), 'El prompt de Claude del Modo creador usa el rol del estilo único (Disney 80 y 90 y Pixar)');
ok(/storyboardPromptCuadro_\(/.test(gas) && /storyboardPromptStill_\(/.test(gas), 'creadorPrompts arma los prompts con la pieza única');

// 3) Nadie más arma su propio estilo de storyboard
const PERMITIDOS = ['apps-script/storyboardestilo.js', 'apps-script/creador.js', 'js/creador-lapiz.js', 'alma/creador.html'];
const lista = [];
(function recorrer(d) {
  for (const n of fs.readdirSync(path.join(RAIZ, d), { withFileTypes: true })) {
    const r = path.posix.join(d, n.name);
    if (n.isDirectory()) { if (!/^(node_modules|\.git)$/.test(n.name)) recorrer(r); }
    else if (/\.(js|html|py|sh)$/.test(n.name)) lista.push(r);
  }
})('.');
const sueltos = lista.map(f => f.replace(/^\.\//, '')).filter(f => /^(js|alma|apps-script|tools|docs\/plantillas|\.github\/motion)\//.test(f) && !PERMITIDOS.includes(f)).filter(f => {
  const t = leer(f); return /story ?board|story sketch/i.test(t) && /prompt/i.test(t) && !/storyboardPromptCuadro_|storyboardPromptStill_|STORYBOARD_ESTILO_/.test(t);
});
ok(!sueltos.length, 'Nadie más arma su propio prompt de storyboard (' + (sueltos.join(', ') || 'ninguno') + '): usa storyboardPromptCuadro_ o storyboardPromptStill_ de apps-script/storyboardestilo.js');

// 4) El proceso: Storyboard → Movie still → Creación
const L = require(path.join(RAIZ, 'js/creador-lapiz.js'));
ok(JSON.stringify(L.ESQUEMA.fase) === '["storyboard","still","creacion"]' && JSON.stringify(vm.runInContext('CREADOR_FICHA_', ctx)) === JSON.stringify(L.ESQUEMA.ficha), 'Las fases van en orden y los campos del movie still son los mismos en el lápiz y en el Hub');
const e = L.normalizar({ personajes: [{ id: 'papa', nombre: 'Papá' }], paneles: [
  { seg: 5, nota: 'Llega en bici', fondo: { lugar: 'calle', luz: 'atardecer' }, figuras: [{ tipo: 'persona', personaje: 'papa' }] },
  { seg: 4, nota: 'Saluda', fondo: { lugar: 'calle', luz: 'dia' }, figuras: [{ tipo: 'persona', personaje: 'papa' }] }] });
ok(e.fase === 'storyboard' && !L.puedeFase(e, 'creacion').ok && /Movie still del panel 1/.test(L.puedeFase(e, 'creacion').falta[0]) && !L.puedeFase({ paneles: [] }, 'still').ok, 'No se salta un paso: sin storyboard no hay movie still, y sin movie still no hay creación');
const f1 = L.fichaDeStoryboard(e.paneles[0], e);
ok(f1.personajes === 'Papá' && f1.escena === 'Llega en bici' && /atardecer/.test(f1.iluminacion) && f1.escenario === 'una calle', 'El movie still arranca con lo que dice el storyboard (quién, qué pasa, luz y lugar)');
e.paneles.forEach(p => { p.still = L.fichaDeStoryboard(p, e); });
const a = L.aplicarFicha(e, 1, { efectos: 'polvo en el aire', iluminacion: 'contraluz cálido' });
ok(a.ok && a.escena.paneles[0].still.efectos === 'polvo en el aire' && L.puedeFase(a.escena, 'creacion').ok, 'Un cambio por voz del movie still cambia solo esos campos y abre la creación');
const n1 = L.agregarNota(a.escena, 1, 'escena', 'que frene de golpe y se ría', true);
const n2 = L.agregarNota(n1.escena, 1, 'transicion', 'que se funda a negro', true);
const p1 = L.normalizar(n2.escena).paneles[0];
ok(p1.notas[0].texto === 'que frene de golpe y se ría' && p1.notas[0].voz && p1.transicion.tipo === 'fundido_negro' && p1.transicion.notas.length === 1, 'Las notas dictadas quedan pegadas a su cuadro y a su transición (y la transición se entiende: fundido a negro)');
ok(!L.agregarNota(n2.escena, 2, 'transicion', 'corte').ok && !L.agregarNota(n2.escena, 9, 'escena', 'x').ok && !L.agregarNota(n2.escena, 1, 'escena', '  ').ok, 'El último cuadro no tiene transición; sin cuadro o sin texto no hay nota');
ok(['corte', 'encadenado', 'barrido', 'raccord', 'fundido'].every((t, i) => L.transicionDe(['corte directo', 'que se disuelva en la otra', 'un barrido rápido', 'match cut con la rueda', 'que se funda'][i]) === t), 'La transición dicha se entiende sin costo (corte, encadenado, barrido, raccord, fundido)');
const r = L.aplicarCambios(L.normalizar(n2.escena), { paneles: [{ n: 1, seg: 5, nota: 'Llega en bici, más rápido', fondo: { lugar: 'calle' }, figuras: [] }] });
ok(L.normalizar(r.escena).paneles[0].notas.length === 1 && L.normalizar(r.escena).paneles[0].still.efectos === 'polvo en el aire', 'Redibujar un cuadro del storyboard no borra su movie still ni sus notas');

// 5) La página y el Hub
const pag = leer('alma/creador.html'), cod = leer('apps-script/Código.js');
ok(/data-fase="storyboard"/.test(pag) && /data-fase="still"[^>]*>.*Movie still/.test(pag) && /data-fase="creacion"[^>]*>.*Creación/.test(pag) && /data-fase="video"[^>]*>.*pronto/.test(pag), 'La página muestra Storyboard · Movie still · Creación (y Video, pronto)');
ok(['L.puedeFase(', 'L.fichaDeStoryboard(', 'L.aplicarFicha(', 'L.agregarNota(', '"creadorFicha"'].every(x => pag.includes(x)) && /SAMicrofono\.oir/.test(pag), 'La página cuida el orden, cambia el movie still por voz y pega las notas dictadas con el micrófono único');
ok(['creadorFicha', 'creadorPrompts'].every(x => cod.includes("case '" + x + "'")) && (gas.match(/creadorQuien_\(ses\)/g) || []).length >= 6, 'El Hub conoce creadorFicha y creadorPrompts, solo para el principal');
// La Ficha del movie still va anclada abajo (Juan eligió A · Ficha abajo, 18-dic-2026; Decisión 125): nunca flotando sobre el corcho.
const css = (/<style>([\s\S]*?)<\/style>/.exec(pag) || ['', ''])[1].replace(/\/\*[\s\S]*?\*\//g, '');
const js = pag.replace(/<style>[\s\S]*?<\/style>/, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const reglaFicha = (/(?:^|[}\n])\s*\.ficha\s*\{([^}]*)\}/.exec(css) || ['', ''])[1];
const dec = k => ((new RegExp('(?:^|;)\\s*' + k + '\\s*:\\s*([^;]+)').exec(reglaFicha) || [])[1] || '').trim();
const fn = nombre => (new RegExp('function ' + nombre + '\\([^)]*\\)\\s*\\{[\\s\\S]*?\\n  \\}').exec(js) || [''])[0];
ok(dec('position') === 'absolute' && dec('left') === '0' && dec('right') === '0' && dec('bottom') === '0' && /var\(--ficha-h/.test(dec('height')) && /\.corcho\s*\{[^}]*padding-bottom:\s*calc\(var\(--ficha-h/.test(css)
  && /--ficha-h/.test(fn('medirFicha')) && /medirFicha\(/.test(fn('pintarFicha')) && /scrollIntoView\(/.test(fn('alVista')) && /alVista\(/.test(fn('enfocar')),
  'La ficha del movie still va anclada abajo (Juan eligió A, Decisión 125): no la pongas flotando sobre el corcho. La regla .ficha lleva left: 0, right: 0, bottom: 0 y height: var(--ficha-h); el corcho deja ese alto libre y enfocar() lleva el panel a la vista (alVista)');
/* Generar espera el sí de Juan al costo. Desde el T2 (31-dic-2026, Decisión 264) ese sí es el toque en el botón con su precio: el creador
   genera en UN solo lugar, creadorStillHacer_, que solo llama creadorStillApi_ después de comprobar el precio del botón y apartar el
   gasto bajo el tope del mes; y genera con el modelo que dio el precio. */
const llamadas = (gas.match(/generarImagen_\(/g) || []).length, stillFn = (/function creadorStillApi_\([\s\S]*?\n\}/.exec(gas) || [''])[0], hacerFn = (/function creadorStillHacer_\([\s\S]*?\n\}/.exec(gas) || [''])[0];
ok(!/generate_image|higgsfield|generarVideo_\(/i.test(gas) && !/generarImagen_|generate_image|higgsfield/i.test(leer('apps-script/storyboardestilo.js'))
  && llamadas === 1 && /generarImagen_\(\{[^}]*modelo: precio\.modelo/.test(hacerFn) && (gas.match(/creadorStillHacer_\(/g) || []).length === 2
  && stillFn.indexOf('b.precio') >= 0 && stillFn.indexOf('b.precio') < stillFn.indexOf('creadorStillHacer_(')
  && stillFn.indexOf('+ precio.usd > tope') >= 0 && stillFn.indexOf('+ precio.usd > tope') < stillFn.indexOf('creadorStillHacer_('),
  'Aquí no se genera ninguna imagen sin el sí de Juan al costo: solo creadorStillHacer_ llama a generarImagen_ (con el modelo del precio), y solo desde creadorStillApi_ después de comprobar el precio del botón y el tope del mes');

if (fallas) { console.log('::error::Storyboards: ' + fallas + ' revisión(es) fallaron. El estilo vive solo en apps-script/storyboardestilo.js; arma los prompts con storyboardPromptCuadro_ y storyboardPromptStill_.'); process.exit(1); }
console.log('Storyboards: todo bien.');
