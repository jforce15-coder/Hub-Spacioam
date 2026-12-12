/* Clips sin cortes imposibles (Juan, 12-dic-2026; specs/2026-12-12-recetario, H8 · T5): en los borradores de hamburguesa el
   cuchillo bajaba en una dirección y la carne se abría en otra, y la carne molida parecía bistec. Sin red. Revisa el armador
   de prompts (tools/recetario-clip.js) con dobles de campos y de marcas:
     1. ARMA BIEN: un prompt completo sale en inglés, en el orden de la plantilla, con el resultado de la tabla de física y
        el cierre fijo; cada combinación del catálogo arma y ninguna trae palabras prohibidas ni dos acciones (escalón 2);
     2. SE NIEGA: falta un campo, alguien escribe el resultado, dos acciones, acción y dirección que no cuadran, herramienta
        que no es, una palabra prohibida del alimento (steak, fibers, grain con carne molida), paisaje o retrato con comida,
        lente o movimiento fuera de su toma, física secundaria que no pasa con ese alimento;
     3. LA FÍSICA: la hoja vertical da mitades izquierda y derecha; la horizontal, capa de arriba y capa de abajo; nadie más
        escribe el resultado;
     4. LA REVISIÓN DE FOTOGRAMAS: la lista que le toca a cada clip, completa; un «no» → rechazado; todo sí → aceptado;
     5. EL HUB al día: el bloque CHEF de apps-script/recetariochef.js tiene la rotación y los puntos de la revisión
        (tools/recetario-generar.js --revisar), y Apps Script no acepta un clip sin esa lista.
   node .github/recetario-clip.js */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m, hacer) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + (hacer ? ' → ' + hacer : '')); fallo = 1; } };
const C = require(path.join(RAIZ, 'tools', 'recetario-clip.js'));
const niega = (campos, rx) => { try { C.armar(campos); return false; } catch (e) { return e instanceof C.ErrorArmador && rx.test(e.message); } };

/* Doble: el clip del corte de la hamburguesa (el ejemplo de la guía) */
const BUENO = { tipo_toma: 'manos', lente: 100, movimiento: 'slider_izq_der', luz: 'ventana_izquierda', color: 'documental', alimento: 'hamburguesa_carne_molida', accion: 'cortar_por_la_mitad', herramienta: 'cuchillo_de_sierra', direccion: 'arriba_abajo', mano: 'derecha', sujeta: 'pan_de_arriba', secundaria: ['jugo_baja', 'queso_se_estira'] };
const con = x => Object.assign({}, BUENO, x), sin = k => { const c = Object.assign({}, BUENO); delete c[k]; return c; };

/* 1 · Arma bien */
const r = C.armar(BUENO), L = r.prompt.split('\n');
ok(r.ok && L.length === 7 && /^Close-up of hands/.test(L[0]) && /^Shot on a 100mm cinema prime/.test(L[1]) && /^Camera: /.test(L[2]) && /^Lighting: single /.test(L[3]) && /^Color grade: /.test(L[4]) && /^Action \(one continuous physical action only\): /.test(L[5]) && L[6] === 'Documentary food cinematography, realistic physics, single continuous shot, no cut, no extra hands, no text, no logos.', '1 · el prompt sale en el orden de la plantilla (plano, lente, movimiento, luz, color, acción, cierre)');
ok(/straight down through the center of a stacked burger/.test(L[5]) && /left and right halves along the vertical knife line/.test(L[5]) && /coarse, loose, crumbly ground meat/.test(L[5]) && /left hand fingertips hold the top bun flat/.test(L[5]), '1 · la acción dice el gesto, la mano que sujeta, el resultado de la tabla y la textura del catálogo');
ok(!/[áéíóúñ¿¡]/i.test(r.prompt) && r.prompt.length < 2200, '1 · en inglés y de un largo que el modelo lee entero');
ok(r.generar.model === 'seedance_2_5' && r.generar.resolution === '720p' && r.generar.duration === 5 && r.generar.aspect_ratio === '9:16', '1 · cada clip: seedance_2_5, 720p, 5 s, 9:16 (Juan, 12-dic-2026)');
let combos = 0, malas = [];
Object.keys(C.ALIMENTOS).forEach(al => Object.keys(C.ALIMENTOS[al].acciones).forEach(ac => {
  const a = C.ALIMENTOS[al].acciones[ac];
  a.herramientas.forEach(h => a.direcciones.forEach(d => {
    const toma = Object.keys(C.TOMAS).find(t => C.TOMAS[t].tipos.indexOf(a.tipo) >= 0);
    const T = C.TOMAS[toma];
    const c = { tipo_toma: toma, lente: T.lentes[0], movimiento: T.movimientos[0], luz: 'contraluz_calido', color: 'documental', alimento: al, accion: ac, herramienta: h, direccion: d, mano: 'izquierda', sujeta: 'ninguna', secundaria: C.ALIMENTOS[al].secundaria };
    try {
      const p = C.armar(c).prompt, verbos = (p.match(/Action \(one continuous physical action only\)/g) || []).length;
      const prohib = C.ALIMENTOS[al].prohibidas.concat(C.PROHIBIDAS_SIEMPRE).filter(w => new RegExp('(?<!\\b(?:no|not|never)\\s+(?:\\w+\\s+)?)\\b' + w.replace(/ /g, '\\s+') + '\\b').test(p.toLowerCase()));
      if (verbos !== 1 || prohib.length) malas.push(al + '/' + ac + ': ' + (prohib.join(',') || verbos + ' acciones')); else combos++;
    } catch (e) { malas.push(al + '/' + ac + '/' + h + '/' + d + ': ' + e.message); }
  }));
}));
ok(combos >= 15 && !malas.length, '1 · las ' + combos + ' combinaciones del catálogo arman, cada una con UNA acción y sin palabras prohibidas' + (malas.length ? ' (fallan: ' + malas.join(' | ') + ')' : ''), 'corrige el catálogo de tools/recetario-clip.js');

/* 2 · Se niega */
const CASOS = [
  [sin('direccion'), /Falta dirección/, 'sin dirección del corte'],
  [sin('alimento'), /Falta alimento/, 'sin alimento'],
  [sin('tipo_toma'), /Falta tipo de toma/, 'sin tipo de toma'],
  [sin('lente'), /Falta lente/, 'sin lente'],
  [sin('movimiento'), /Falta movimiento/, 'sin movimiento'],
  [sin('luz'), /Falta luz/, 'sin luz'],
  [sin('color'), /Falta color/, 'sin color'],
  [sin('herramienta'), /Falta herramienta/, 'sin herramienta'],
  [sin('mano'), /Falta mano/, 'sin la mano que trabaja'],
  [con({ resultado: 'the burger opens' }), /no se escribe: lo calcula el armador/, 'alguien escribe el resultado'],
  [con({ prompt: 'cut the burger' }), /no se escribe a mano/, 'alguien escribe el prompt'],
  [con({ accion: ['cortar_por_la_mitad', 'tapar'] }), /Una sola acción/, 'dos acciones en un clip'],
  [con({ direccion: 'horizontal' }), /no cuadran/, 'cuchillo horizontal en una hamburguesa que se parte de arriba abajo'],
  [con({ herramienta: 'cuchara' }), /la herramienta es cuchillo_de_sierra/, 'cortar con cuchara'],
  [con({ escenario: 'next to a juicy steak' }), /«steak»/, 'steak con carne molida'],
  [con({ escenario: 'showing long fibers' }), /«fibers»/, 'fibers con carne molida'],
  [con({ escenario: 'against the grain' }), /«grain»/, 'grain con carne molida'],
  [con({ escenario: 'juice bursts out' }), /«bursts»/, 'una explosión de jugo'],
  [con({ tipo_toma: 'paisaje', lente: 24, movimiento: 'dron_avanza' }), /no lleva alimento/, 'paisaje con comida'],
  [con({ lente: 24 }), /el lente va entre/, 'un lente fuera de su toma'],
  [con({ movimiento: 'dron_avanza' }), /el movimiento es uno de/, 'un dron en un primer plano de manos'],
  [con({ secundaria: ['grasa_chisporrotea'] }), /no pasa con/, 'física secundaria que no le toca'],
  [con({ alimento: 'pizza' }), /no es un valor de alimento/, 'un alimento fuera del catálogo'],
  [con({ hora: 'noche' }), /no conoce/, 'un campo que el armador no conoce']
];
CASOS.forEach(([c, rx, nom]) => ok(niega(c, rx), '2 · se niega: ' + nom));
const neg = C.armar(BUENO).prompt;
ok(/no muscle grain/.test(neg), '2 · «no muscle grain» (negado) sí puede ir: dice lo contrario de bistec');

/* 3 · La física */
const pan = C.armar({ tipo_toma: 'manos', lente: 50, movimiento: 'fija', luz: 'ventana_derecha', color: 'documental', alimento: 'pan_brioche', accion: 'abrir_a_lo_largo', herramienta: 'cuchillo_de_sierra', direccion: 'horizontal', mano: 'derecha', sujeta: 'pieza' });
ok(r.resultado === C.FISICA.partir.arriba_abajo.resultado && /left and right halves/.test(r.resultado) && r.resultado_es === 'mitades izquierda y derecha', '3 · hoja vertical → mitades izquierda y derecha');
ok(/top layer lifts off the bottom layer along the horizontal knife line/.test(pan.prompt) && !/left and right/.test(pan.prompt), '3 · hoja horizontal → capa de arriba y capa de abajo');
ok(Object.keys(C.FISICA).every(t => Object.keys(C.FISICA[t]).every(d => C.DIRECCIONES[d] && C.FISICA[t][d].resultado && C.FISICA[t][d].es)), '3 · cada fila de la tabla de física tiene su dirección, su resultado y cómo se dice en español');
const SRC = fs.readFileSync(path.join(RAIZ, 'tools', 'recetario-clip.js'), 'utf8');
ok((SRC.match(/\.resultado\b/g) || []).filter(x => x).length >= 1 && !/c\.resultado/.test(SRC.replace(/'resultado' in c/, '')), '3 · el resultado sale solo de la tabla (el armador nunca lee c.resultado)');

/* 4 · La revisión de fotogramas */
const lista = C.revision(BUENO), ids = lista.map(x => x.id);
ok(ids.indexOf('corte_misma_linea') >= 0 && ids.indexOf('queso_se_estira') >= 0 && ids.indexOf('liquidos_bajan') >= 0 && C.REVISION_SIEMPRE.every(k => ids.indexOf(k) >= 0), '4 · el corte de la hamburguesa con queso revisa corte, queso, líquidos y lo de siempre');
ok(C.revision({ tipo_toma: 'manos', lente: 50, movimiento: 'fija', luz: 'ventana_derecha', color: 'documental', alimento: 'torta_carne_molida', accion: 'meter_al_agua', herramienta: 'bolsa_sellada', direccion: 'arriba_abajo', mano: 'derecha', sujeta: 'ninguna' }).every(x => !/^corte_|queso/.test(x.id)), '4 · meter la bolsa al agua no revisa el corte ni el queso');
const todoSi = {}; ids.forEach(k => { todoSi[k] = true; });
const unNo = Object.assign({}, todoSi, { corte_separa_en_linea: false });
ok(C.veredicto(BUENO, todoSi).estado === 'aceptado', '4 · todo sí → aceptado');
const v2 = C.veredicto(BUENO, unNo);
ok(v2.estado === 'rechazado' && v2.noes.join() === 'corte_separa_en_linea', '4 · un clip con el corte al revés (un solo «no») → rechazado');
let incompleta = false; try { const m = Object.assign({}, todoSi); delete m.sin_salto; C.veredicto(BUENO, m); } catch (e) { incompleta = /falta marcar sin_salto/.test(e.message); }
ok(incompleta, '4 · la revisión va completa: sin un punto se niega');
let sobra = false; try { C.veredicto(C.armar(con({ secundaria: [] })).campos, todoSi); } catch (e) { sobra = /no le tocan/.test(e.message); }
ok(sobra, '4 · un punto que no le toca a ese clip se niega');

/* 5 · El Hub al día y su candado */
let gen = ''; try { gen = cp.execFileSync('node', [path.join(RAIZ, 'tools', 'recetario-generar.js'), '--revisar'], { encoding: 'utf8' }); } catch (e) { gen = String(e.stdout || ''); }
ok(/Bloque CHEF al día/.test(gen), '5 · el bloque CHEF de apps-script/recetariochef.js está al día', 'corre node tools/recetario-generar.js');
const GS = fs.readFileSync(path.join(RAIZ, 'apps-script', 'recetariochef.js'), 'utf8');
ok(/if \(o\.clip_estado === 'aceptado'\) \{ var mal = rctChefRevisionOk_\(o\.revision\)/.test(GS) && /clip_url: o\.clip_estado === 'aceptado' \? o\.clip_url : ''/.test(GS), '5 · el Hub no acepta un clip sin su revisión completa y solo muestra los aceptados');

if (fallo) process.exit(1);
console.log('Armador de clips OK');
