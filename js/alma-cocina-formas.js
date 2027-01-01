/* ═══ FORMAS · Cocina con lo que tengas a mano (Juan, 31-dic-2026: eligió «B · Tarjetas de formas» mirando el banco) ═══════════
   Decisión 265 (docs/decisiones/265-formas-de-hacer-una-receta.md); specs/2026-12-31-cocina-formas.
   Una receta se puede hacer de varias FORMAS (sous vide, en sartén, en plancha, en freidora de aire, al horno, en olla). Cada
   forma es una tarjeta; al tocarla cambian los pasos, los utensilios y los tiempos. La que se elige se recuerda en este aparato.
   Si falta un utensilio, dice con qué se reemplaza; si nada lo reemplaza, propone otra forma.
   UNA sola pieza para los dos motores de receta: el Recetario (js/alma-recetario.js, la hamburguesa) y Mi cocina
   (js/alma-cocina-mia.js: la Ficha y las Historias). Aquí viven las formas, los reemplazos, las tarjetas y la hoja «Me falta algo».
   SEGURIDAD DE LA COMIDA (lo revisa .github/cocina-formas.js):
     · SEGURO es la única tabla de temperatura del centro de esta pieza. Ninguna se escribe suelta en un paso.
     · Una forma nueva lleva su FUENTE oficial (de ahí sale su tiempo). Sin fuente no se agrega: por eso la hamburguesa no tiene
       horno (solo hay tiempo para una torta grande en bandeja, no para tortas sueltas) ni las recetas de microondas otra forma.
     · El sous vide de la hamburguesa se lee del Recetario (Recetario.sousvide()): su temperatura y su tiempo nunca se copian aquí.
     · Las formas marcadas original son la receta de siempre: sus pasos viven en su receta y aquí solo se apunta a ellos (b).
   Un paso: un número o { b } (el paso b de la receta, tal cual o con algo cambiado) o uno nuevo con su id. Dos formas con el mismo
   paso comparten el trabajo: al cambiar a media receta no se repite lo ya hecho (mover).
   Nada de esto viaja al Hub: ni la forma elegida ni lo que falta. Sin red funciona igual (las fotos las guarda el Hub instalado). */
(function (w) {
  'use strict';
  var d = w.document, FOTO = '../assets/cocina/formas/';
  /* °C en el centro: carne molida, ave, huevo y platos de huevo con carne (USDA, CDC). */
  var SEGURO = { molida: 71, ave: 74, huevo: 71, huevo_carne: 74 };
  function g(k) { return SEGURO[k] + ' °C'; }

  /* Los utensilios: nombre, «la sartén» para decirlo en una frase, foto, y equipo: con lo que se cocina (sin él, otra forma). */
  var UTENSILIOS = {
    joule: { n: 'Joule', el: 'el Joule', foto: 'sousvide-0', equipo: true }, sarten: { n: 'Sartén', el: 'la sartén', foto: 'sarten-0', equipo: true },
    plancha: { n: 'Plancha', el: 'la plancha', foto: 'plancha-0', equipo: true }, freidora: { n: 'Freidora de aire', el: 'la freidora de aire', foto: 'freidora-0', equipo: true },
    horno: { n: 'Horno', el: 'el horno', foto: 'horno-0', equipo: true }, olla: { n: 'Olla', el: 'la olla', foto: 'olla-0', equipo: true },
    ollap: { n: 'Olla a presión', el: 'la olla a presión', equipo: true },
    bolsas: { n: 'Bolsas con cierre', el: 'las bolsas', foto: 'bolsas-0' }, frascos: { n: 'Frascos de vidrio', el: 'los frascos', foto: 'frascos-0' },
    escalfador: { n: 'Escalfador de silicona', el: 'el escalfador' }, molde: { n: 'Molde de mini panquecitos', el: 'el molde' },
    termometro: { n: 'Termómetro de cocina', el: 'el termómetro', foto: 'termometro-0' }, papel: { n: 'Papel de cocina', el: 'el papel', foto: 'papel-0' },
    hornear: { n: 'Papel para hornear', el: 'el papel para hornear', foto: 'hornear-0' }, bandeja: { n: 'Bandeja de horno', el: 'la bandeja', foto: 'bandeja-0' },
    espatula: { n: 'Espátula', el: 'la espátula', foto: 'espatula-0' }, pinzas: { n: 'Pinzas', el: 'las pinzas', foto: 'pinzas-0' },
    tazon: { n: 'Tazón', el: 'el tazón', foto: 'tazon-0' }, cuchara: { n: 'Cuchara con huecos', el: 'la cuchara con huecos' },
    batidor: { n: 'Batidor', el: 'el batidor' }, separador: { n: 'Separador de yemas', el: 'el separador' }
  };
  /* Con qué se reemplaza. Sin renglón aquí, nada lo reemplaza: se propone otra forma. «sarten@sellar»: para ese uso y no otro. */
  var REEMPLAZO = {
    papel: 'Usa un trapo de cocina limpio y lávalo después.',
    hornear: 'Unta la bandeja con un poco de aceite.',
    bandeja: 'Usa un molde bajo de metal que aguante el horno.',
    espatula: function () { return falta('pinzas') ? 'Voltea con dos cucharas, sin apretar.' : 'Voltea con las pinzas, sin apretar.'; },
    pinzas: 'Usa una cuchara honda y un trapo seco para no quemarte.',
    tazon: 'Usa una olla o un plato hondo.',
    cuchara: 'Usa una cuchara grande y deja caer el agua contra la orilla.',
    batidor: 'Usa un tenedor: tarda un poco más.',
    separador: 'Rompe el huevo en tu mano limpia y deja caer la clara entre los dedos.',
    'sarten@sellar': function () { return falta('plancha') ? 'Sírvela sin dorar: el agua ya la cocinó.' : 'Séllala en la plancha bien caliente.'; }
  };
  var SIN_REEMPLAZO = { termometro: 'Nada lo reemplaza: el color engaña y sin medir no se sabe si ya está.' };

  /* Los pasos que comparten las formas de la hamburguesa (con el nombre corto c y la foto src del Recetario). */
  var MIDE = { id: 'mide', t: 'Mide el centro', c: 'Medir', d: 'Mete el termómetro por un lado, hasta el centro de cada torta: tiene que marcar ' + g('molida') + '. Si no llega, sigue 1 minuto y mide otra vez.', src: 'termometro-0', usa: ['termometro'] };
  var SIRVE = { id: 'sirve', t: 'Sirve', c: 'Servir', d: 'Al pan, con lo que te guste.', src: 'final-0' };
  var SAZONA = { b: 2, d: 'Por los dos lados, justo antes de cocinar.' };
  var F_RES = { n: 'Canada Beef', u: 'https://canadabeef.ca/ground-beef-everyones-fave/' };
  function lados(k, donde) {
    return [{ id: 'un-lado', t: 'Primer lado', c: 'Un lado', d: 'Pon las tortas ' + donde + ' sin encimarlas: 5 a 7 minutos. No las aprietes, que se va el jugo.', src: k + '-1' },
      { id: 'voltea', t: 'Voltea', c: 'Voltear', d: 'Una sola vez, y 5 a 7 minutos más por el otro lado.', src: 'espatula-0', usa: ['espatula'] }];
  }

  var FORMAS = {
    'hamburguesa-sous-vide': [
      { k: 'sousvide', original: true, n: 'Sous vide', foto: 'sousvide-0', herramientas: ['sous-vide'], usa: ['joule', 'bolsas', 'papel', 'sarten@sellar', 'espatula'], res: 'Jugosa de orilla a orilla.', nombre: 'Hamburguesa sous vide',
        pasos: [1, 2, { b: 3, usa: ['bolsas'] }, 4, 5, 6, { b: 7, usa: ['papel'] }, { b: 8, usa: ['sarten@sellar', 'espatula'] }] },
      { k: 'sarten', n: 'En sartén', foto: 'sarten-1', herramientas: ['induccion'], usa: ['sarten', 'espatula', 'termometro'], tiempo: '10 a 14 min', seguro: 'molida', fuente: F_RES,
        res: 'Con costra y bien cocida.', nombre: 'Hamburguesa en sartén', lema: 'Fuego medio alto y una sola vuelta.',
        pasos: [1, SAZONA, { id: 'calienta-sarten', t: 'Calienta la sartén', c: 'Calentar', d: 'Fuego medio alto con unas gotas de aceite, hasta que brille.', src: 'sarten-0', usa: ['sarten'] }].concat(lados('sarten', 'en la sartén'), [MIDE, SIRVE]) },
      { k: 'plancha', n: 'En plancha', foto: 'plancha-1', herramientas: ['induccion'], usa: ['plancha', 'espatula', 'termometro'], tiempo: '10 a 14 min', seguro: 'molida', fuente: F_RES,
        res: 'Marcada y con menos grasa.', nombre: 'Hamburguesa en plancha', lema: 'Plancha caliente y una sola vuelta.',
        pasos: [1, SAZONA, { id: 'calienta-plancha', t: 'Calienta la plancha', c: 'Calentar', d: 'Fuego medio alto. Úntala con un poco de aceite.', src: 'plancha-0', usa: ['plancha'] }].concat(lados('plancha', 'en la plancha'), [MIDE, SIRVE]) },
      { k: 'freidora', n: 'En freidora de aire', foto: 'freidora-1', herramientas: ['air-fryer'], usa: ['freidora', 'termometro'], tiempo: '12 min', seguro: 'molida', fuente: { n: 'Canada Beef', u: 'https://canadabeef.ca/recipes/air-fryer-quarter-pound-beef-burgers-fries/' },
        res: 'Sin humo y sin voltear.', nombre: 'Hamburguesa en freidora de aire', lema: 'Doce minutos y no se voltea.',
        pasos: [1, SAZONA, { id: 'freidora', t: 'A la freidora', c: 'Freidora', d: 'Dos tortas en una sola capa, sin encimarlas: 200 °C por 12 minutos. No hace falta voltearlas.', src: 'freidora-1', usa: ['freidora'] }, MIDE, SIRVE] }
    ],
    'huevo-poche-joule': [
      { k: 'sousvide', original: true, n: 'Sous vide', foto: 'sousvide-0', herramientas: ['sous-vide', 'silicona'], usa: ['joule', 'escalfador'], tiempo: '3 min', res: 'Clara suave y yema líquida.',
        aviso: 'Con la yema líquida no llega a ' + g('huevo') + '. Para niños, embarazadas, mayores o defensas bajas, hazlo en olla.',
        pasos: [{ b: 0, usa: ['joule'] }, { b: 1, usa: ['escalfador'] }, 2, 3, 4] },
      { k: 'olla', n: 'En olla', foto: 'olla-0', herramientas: ['induccion'], usa: ['olla', 'tazon', 'cuchara'], tiempo: '5 min', seguro: 'huevo', fuente: { n: 'Kansas State Extension', u: 'https://www.ksre.k-state.edu/historicpublications/pubs/mf2139.pdf' },
        res: 'Clara y yema firmes.', nombre: 'Huevos poché', minutos: 12, tecnica: 'poche', ingredientes: { quita: ['aceite'] },
        pasos: [{ id: 'hierve', t: 'Hierve el agua', d: 'Que cubra bien los huevos. Cuando hierva, baja un poco el fuego para que no salte.', herr: 'induccion', pot: 'alto', acc: 'calentar', usa: ['olla'] },
          { id: 'rompe', t: 'Rompe el huevo', d: 'En un tazón chico, de uno en uno: así entra al agua entero.', ing: [['huevo', '1']], acc: 'separar', usa: ['tazon'] },
          { id: 'al-agua', t: 'Al agua', d: 'Déjalo resbalar desde el tazón, cerca del agua. 5 minutos, hasta que la clara y la yema estén firmes.', herr: 'induccion', tiempo: '5′', acc: 'esperar' },
          { id: 'saca', t: 'Saca y sirve', d: 'Un adulto lo saca con la cuchara con huecos. Escúrrelo y ponle su sal.', ing: [['sal', 'pizca']], acc: 'servir', usa: ['cuchara'] }] }
    ],
    'huevitos-joule': [
      { k: 'sousvide', original: true, n: 'Sous vide', foto: 'sousvide-0', herramientas: ['sous-vide', 'utensilios'], usa: ['joule', 'frascos', 'batidor', 'pinzas'], res: 'Suaves como flan.',
        pasos: [{ b: 0, usa: ['joule'] }, { b: 1, usa: ['batidor'] }, { b: 2, usa: ['frascos'] }, 3, 4, { b: 5, usa: ['pinzas'] }] },
      { k: 'horno', n: 'Al horno', foto: 'horno-0', herramientas: ['horno', 'utensilios'], usa: ['horno', 'molde', 'batidor', 'termometro'], seguro: 'huevo_carne', fuente: { n: 'Egg Farmers of Canada', u: 'https://eggs.ca/?p=14572' },
        res: 'Doraditos por fuera.', nombre: 'Huevitos al horno', minutos: 30, tecnica: 'hornear',
        pasos: [{ id: 'prende', t: 'El horno a 200 °C', d: 'Préndelo mientras preparas lo demás.', herr: 'horno', pot: '200 °C', acc: 'calentar', usa: ['horno'] }, { b: 1, usa: ['batidor'] },
          { id: 'al-molde', t: 'Al molde', d: 'Unta con mantequilla un molde de mini panquecitos, reparte el jamón y llena cada hueco hasta ¾. Salen unos 16.', ing: [['jamon', '30 g'], ['mantequilla', 'poco']], acc: 'untar', usa: ['molde'] },
          { id: 'al-horno', t: 'Al horno', d: 'De 15 a 18 minutos, hasta que cuajen.', herr: 'horno', pot: '200 °C', tiempo: '15′', acc: 'esperar' },
          { id: 'mide', t: 'Mide el centro', d: 'Llevan huevo y jamón: el centro tiene que marcar ' + g('huevo_carne') + '. Si no llega, 2 minutos más.', acc: 'pinchar', usa: ['termometro'] },
          { id: 'desmolda', t: 'Desmolda', d: 'Un adulto saca el molde. Reposan 2′ y salen solos.', tiempo: '2′', acc: 'servir' }] }
    ],
    'tostadas-francesas': [
      { k: 'freidora', original: true, n: 'En freidora de aire', foto: 'freidora-0', herramientas: ['air-fryer'], usa: ['freidora'], res: 'Crujientes, con poca grasa.', pasos: [0, 1, { b: 2, usa: ['freidora'] }, 3] },
      { k: 'sarten', n: 'En sartén', foto: 'sarten-0', herramientas: ['induccion'], usa: ['sarten', 'espatula'], seguro: 'huevo', fuente: { n: 'Oregon State Extension', u: 'https://extension.oregonstate.edu/imported-publication/french-toast' },
        res: 'Doradas en mantequilla.', minutos: 10, tecnica: 'saltear',
        pasos: [0, 1, { id: 'a-la-sarten', t: 'A la sartén', d: 'Fuego medio con la mantequilla. Las tiras sin encimarlas, hasta que doren por abajo.', ing: [['mantequilla', '1 cdita']], herr: 'induccion', pot: 'medio', tiempo: '2′', acc: 'calentar', usa: ['sarten'] },
          { id: 'voltea', t: 'Voltea', d: '2 minutos más. Listas cuando están doradas y no queda nada líquido en el centro.', herr: 'induccion', pot: 'medio', tiempo: '2′', acc: 'voltear', usa: ['espatula'] }] },
      { k: 'horno', n: 'Al horno', foto: 'horno-0', herramientas: ['horno'], usa: ['horno', 'bandeja', 'espatula'], seguro: 'huevo', fuente: { n: 'Egg Farmers of Canada', u: 'https://eggs.ca/?p=14320' },
        res: 'Todas listas a la vez.', minutos: 35, tecnica: 'hornear',
        pasos: [{ id: 'prende', t: 'El horno a 190 °C', d: 'Préndelo primero y unta la bandeja con mantequilla.', ing: [['mantequilla', '1 cdita']], herr: 'horno', pot: '190 °C', acc: 'calentar', usa: ['horno', 'bandeja'] }, 0, 1,
          { id: 'al-horno', t: 'Al horno', d: 'Las tiras en la bandeja, sin encimarlas. 10 minutos.', herr: 'horno', pot: '190 °C', tiempo: '10′', acc: 'esperar' },
          { id: 'voltea', t: 'Voltea', d: 'De 10 a 15 minutos más. Listas cuando están doradas y no queda nada líquido en el centro.', herr: 'horno', pot: '190 °C', tiempo: '10′', acc: 'voltear', usa: ['espatula'] }] }
    ],
    'panqueques-esponjosos': [
      { k: 'sarten', original: true, n: 'En sartén', foto: 'sarten-0', herramientas: ['separador', 'utensilios', 'induccion'], usa: ['sarten', 'espatula', 'tazon', 'batidor', 'separador'], res: 'Uno por uno, dorados.',
        pasos: [{ b: 0, usa: ['separador', 'tazon'] }, 1, 2, { b: 3, usa: ['batidor'] }, 4, { b: 5, usa: ['sarten', 'espatula'] }] },
      { k: 'horno', n: 'Al horno, en bandeja', foto: 'horno-0', herramientas: ['separador', 'utensilios', 'horno'], usa: ['horno', 'bandeja', 'hornear', 'tazon', 'batidor', 'separador'], seguro: 'huevo', fuente: { n: 'Texas A&M AgriLife Extension', u: 'https://dinnertonight.tamu.edu/recipe/sheet-pan-pancakes/' },
        res: 'Uno grande, sin voltear.', nombre: 'Panqueques en bandeja', minutos: 35, tecnica: 'punto-nieve',
        pasos: [{ id: 'prende', t: 'El horno a 220 °C', d: 'Préndelo antes de empezar.', herr: 'horno', pot: '220 °C', acc: 'calentar', usa: ['horno'] }, { b: 0, usa: ['separador', 'tazon'] }, 1, 2, { b: 3, usa: ['batidor'] }, 4,
          { id: 'a-la-bandeja', t: 'A la bandeja', d: 'Una de unos 22 × 23 cm, con papel para hornear. Extiende la mezcla pareja.', acc: 'untar', usa: ['bandeja', 'hornear'] },
          { id: 'al-horno', t: 'Al horno', d: 'De 15 a 17 minutos, hasta que un palillo en el centro salga limpio.', herr: 'horno', pot: '220 °C', tiempo: '15′', acc: 'esperar' },
          { id: 'corta', t: 'Corta y sirve', d: 'En cuadros, con lo que te guste encima.', acc: 'cortar' }] }
    ],
    'avena-cremosa': [
      { k: 'ollap', original: true, n: 'En olla a presión', foto: '', herramientas: ['olla-presion'], usa: ['ollap'], res: 'Sin estar moviendo.', pasos: [{ b: 0, usa: ['ollap'] }, 1, 2, 3, 4] },
      { k: 'olla', n: 'En olla', foto: 'olla-0', herramientas: ['induccion'], usa: ['olla'], fuente: { n: 'Oregon State Extension', u: 'https://extension.oregonstate.edu/imported-publication/stovetop-oatmeal' },
        res: 'Más rápida, destapada.', minutos: 15, tecnica: '',
        pasos: [{ id: 'hierve', t: 'Hierve el agua', d: 'Las 2 tazas con la sal, a fuego alto.', ing: [['agua', '2 tazas'], ['sal', 'pizca']], herr: 'induccion', pot: 'alto', acc: 'calentar', usa: ['olla'] },
          { id: 'avena', t: 'Echa la avena', d: 'Baja el fuego y déjala sin tapa 10 minutos. Muévela de vez en cuando.', ing: [['avena', '1 taza']], herr: 'induccion', pot: 'bajo', tiempo: '10′', acc: 'mezclar' }, 3, 4] }
    ],
    'pan-gratinado': [
      { k: 'freidora', original: true, n: 'En freidora de aire', foto: 'freidora-0', herramientas: ['air-fryer'], usa: ['freidora'], res: 'En 4 minutos.', pasos: [0, 1, { b: 2, usa: ['freidora'] }, 3] },
      { k: 'horno', n: 'Al horno', foto: 'horno-0', herramientas: ['horno'], usa: ['horno', 'bandeja'], fuente: { n: 'Mississippi State Extension', u: 'https://happyhealthy.extension.msstate.edu/node/429' },
        res: 'Para hacer varios a la vez.', minutos: 25, tecnica: 'hornear',
        pasos: [{ id: 'prende', t: 'El horno a 200 °C', d: 'Préndelo y pon el pan en la bandeja.', ing: [['pan', '2']], herr: 'horno', pot: '200 °C', acc: 'calentar', usa: ['horno', 'bandeja'] },
          { id: 'tuesta', t: 'Tuesta el pan', d: '5 minutos solo, para que no se remoje.', herr: 'horno', pot: '200 °C', tiempo: '5′', acc: 'esperar' }, { b: 0, d: 'Sácalo con cuidado y ponle unas gotas de aceite.', ing: [['aceite', 'gotas']] }, 1,
          { id: 'al-horno', t: 'Al horno otra vez', d: 'De 8 a 10 minutos, hasta que el queso se derrita.', herr: 'horno', pot: '200 °C', tiempo: '8′', acc: 'calentar' }, 3] }
    ]
  };

  /* ── Lo que se recuerda, solo en este aparato ── */
  var K_FORMA = 'cocina_formas', K_SIN = 'cocina_sin', M = {};
  function leer(k, vacio) { if (M[k]) return M[k]; var v = null; try { v = JSON.parse(w.localStorage.getItem(k) || 'null'); } catch (e) {} return (M[k] = v && typeof v === 'object' && Array.isArray(v) === Array.isArray(vacio) ? v : vacio); }
  function guardar(k) { try { w.localStorage.setItem(k, JSON.stringify(M[k])); } catch (e) {} }
  function tipos() { try { var t = JSON.parse(w.localStorage.getItem('cm_tipos') || 'null'); return Array.isArray(t) ? t : []; } catch (e) { return []; } }
  function falta(u) { return leer(K_SIN, []).indexOf(String(u).split('@')[0]) >= 0; }
  function marcar(u, no) {
    u = String(u).split('@')[0]; if (!UTENSILIOS[u]) return;
    var l = leer(K_SIN, []).filter(function (x) { return x !== u; }); if (no) l.push(u);
    M[K_SIN] = l; guardar(K_SIN);
  }

  /* ── Las formas de una receta ── */
  function de(id) { return Object.prototype.hasOwnProperty.call(FORMAS, id) ? FORMAS[id] : []; }
  function forma(id, k) { return de(id).filter(function (f) { return f.k === k; })[0] || null; }
  /* ¿Las herramientas de la persona (sus tipos, Mi cocina) alcanzan para esta forma? El fuego de gas y la inducción valen igual. */
  function cuadra(f, t) { return f.herramientas.every(function (x) { return x === 'utensilios' || x === 'separador' || t.indexOf(x) >= 0 || (x === 'induccion' && t.indexOf('gas') >= 0); }); }
  /* La forma de ahora: la que eligió; si no ha elegido, la original o, si su lista de herramientas no alcanza, la primera que sí. */
  function elegida(id) {
    var l = de(id); if (!l.length) return null;
    var f = forma(id, leer(K_FORMA, {})[id]); if (f) return f;
    var t = tipos(); if (!t.length || cuadra(l[0], t)) return l[0];
    return l.filter(function (x) { return cuadra(x, t); })[0] || l[0];
  }
  function elegir(id, k) { if (!forma(id, k)) return false; leer(K_FORMA, {})[id] = k; guardar(K_FORMA); return true; }
  function clave(f, i) { var p = f.pasos[i]; return typeof p === 'number' ? 'b' + p : p && p.b != null ? 'b' + p.b : p ? p.id : ''; }
  /* Los pasos de una forma, en la lista base de su receta (base[b]). */
  function pasos(id, k, base) {
    var f = forma(id, k); if (!f) return (base || []).slice();
    return f.pasos.map(function (p) {
      if (typeof p === 'number') return base[p];
      var r = {}, q; if (p.b != null) for (q in base[p.b]) r[q] = base[p.b][q];
      for (q in p) if (q !== 'b' && q !== 'src') r[q] = p[q];
      if (p.src) r.src = FOTO + p.src + '.webp';
      return r;
    });
  }
  /* Cambiar de forma en el paso i (desde 0): si la otra tiene ese paso, ahí; si no, el primero que todavía no se hizo. */
  function mover(id, kA, i, kB) {
    var A = forma(id, kA), B = forma(id, kB); if (!A || !B) return 0;
    var c = clave(A, i), hechos = {}, j;
    for (j = 0; j < i; j++) hechos[clave(A, j)] = 1;
    for (j = 0; j < B.pasos.length; j++) if (clave(B, j) === c) return j;
    for (j = 0; j < B.pasos.length; j++) if (!hechos[clave(B, j)]) return j;
    return B.pasos.length - 1;
  }
  /* La receta de Mi cocina con su forma: mismos ingredientes; pasos, minutos, herramientas y nombre de la forma. */
  function aplicar(r, k) {
    var f = r && (k ? forma(r.id, k) : elegida(r.id)); if (!f) return r;
    var x = {}, q; for (q in r) x[q] = r[q];
    x.forma = f.k; x.pasos = pasos(r.id, f.k, r.pasos);
    if (f.original) return x;
    x.nombre = f.nombre || r.nombre; x.minutos = f.minutos || r.minutos; x.herramientas = f.herramientas; x.tecnica = f.tecnica == null ? r.tecnica : f.tecnica;
    delete x.joule; delete x.nota;   // la nota y el Joule son de la forma original
    if (f.ingredientes) x.ingredientes = r.ingredientes.filter(function (g) { return f.ingredientes.quita.indexOf(g.k) < 0; });
    return x;
  }

  /* ── Lo que falta ── */
  /* Qué decir si falta u (con su uso, «sarten@sellar»): { t: con qué, o por qué no, sirve: si se reemplaza }. */
  function reemplazo(u) {
    var r = REEMPLAZO[u] || (u.indexOf('@') > 0 ? null : REEMPLAZO[u.split('@')[0]]);
    if (r) return { sirve: true, t: typeof r === 'function' ? r() : r };
    return { sirve: false, t: SIN_REEMPLAZO[u] || 'Sin ' + UTENSILIOS[u.split('@')[0]].el.replace(/^(el|la|los|las) /, '') + ' no se puede hacer así.' };
  }
  /* Lo que le falta a una forma y nada lo reemplaza. */
  function faltantes(f) { return f.usa.filter(function (u) { return falta(u) && !reemplazo(u).sirve; }); }
  /* La mejor forma con lo que hay (sin contar la de ahora), o null. */
  function mejor(id, menos) {
    var t = tipos(), l = de(id).filter(function (f) { return f.k !== menos && !faltantes(f).length; });
    return l.filter(function (f) { return t.length && cuadra(f, t); })[0] || l[0] || null;
  }

  /* ── Lo que se ve ── */
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function min(m) { var h = Math.floor(m / 60), r = m % 60; return (h ? h + ' h' : '') + (h && r ? ' ' : '') + (r || !h ? r + ' min' : ''); }
  function recetaDe(id) { return w.CocinaRecetas && w.CocinaRecetas.de ? w.CocinaRecetas.de(id) : null; }
  function sv(id) { return id === 'hamburguesa-sous-vide' && w.Recetario && w.Recetario.sousvide ? w.Recetario.sousvide() : null; }
  function tiempo(id, f) {
    if (f.original) { var s = f.k === 'sousvide' && sv(id); if (s) return min(s.minutos); var r = recetaDe(id); return r ? min(r.minutos) : f.tiempo || ''; }
    return f.minutos ? min(f.minutos) : f.tiempo || '';
  }
  function foto(k) { return k ? '<img alt="" loading="lazy" src="' + FOTO + k + '.webp">' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5h16v7a3.5 3.5 0 0 1-3.5 3.5h-9A3.5 3.5 0 0 1 4 17.5z"/><path d="M6 10.5C6 7.5 8.7 5.5 12 5.5s6 2 6 5M12 5.5V3M2.5 12.5H4M20 12.5h1.5"/></svg>'; }
  function letra(n) { return '<b class="fm-letra">' + esc(n.charAt(0)) + '</b>'; }
  function lista(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]; }
  function mazoDentro(id, k) {
    return de(id).map(function (f) {
      var no = faltantes(f).map(function (u) { return UTENSILIOS[u.split('@')[0]].el; });
      return '<button type="button" class="fm-t' + (no.length ? ' no' : '') + '" data-fm="forma" data-v="' + f.k + '" aria-pressed="' + (f.k === k) + '"><span class="fm-f">' + foto(f.foto) + '</span><b>' + esc(f.n) + '</b>' +
        '<small>' + (no.length ? 'Te falta ' + esc(lista(no)) : esc(tiempo(id, f))) + '</small></button>';
    }).join('');
  }
  /* Las tarjetas de formas (B). '' si la receta tiene una sola. k: la que se ve ahora (sin ella, la elegida). */
  function mazo(id, k) {
    var e = k || (elegida(id) || {}).k; if (!e) return '';
    return '<div class="fm-mazo" role="group" aria-label="Cómo hacerla" data-fm-mazo="' + esc(id) + '">' + mazoDentro(id, e) + '</div>';
  }
  function datoDentro(id, f) {
    return esc(f.res) + (f.seguro ? ' Centro a <b>' + g(f.seguro) + '</b>.' : '') + (f.fuente ? ' <span>Tiempo de <a href="' + esc(f.fuente.u) + '" target="_blank" rel="noopener">' + esc(f.fuente.n) + '</a></span>' : '') + (f.aviso ? '<em>' + esc(f.aviso) + '</em>' : '');
  }
  /* Una línea bajo las tarjetas: cómo queda, su temperatura segura y de dónde sale el tiempo. */
  function dato(id, k) { var f = k ? forma(id, k) : elegida(id); return f ? '<p class="fm-dato">' + datoDentro(id, f) + '</p>' : ''; }
  function usoDentro(id, k) {
    return forma(id, k).usa.map(function (u) {
      var b = u.split('@')[0], x = UTENSILIOS[b], no = falta(b), r = no && reemplazo(u), otra = no && !r.sirve && mejor(id, k);
      return '<li' + (no ? ' class="no"' : '') + '><span class="fm-uf">' + (x.foto ? foto(x.foto) : letra(x.n)) + '</span><span class="fm-un"><b>' + esc(x.n) + '</b>' + (no ? '<small>' + esc(r.t) + '</small>' : '') +
        (otra ? '<button type="button" class="fm-otra" data-fm="forma" data-v="' + otra.k + '">Mejor ' + esc(otra.k === 'sousvide' ? 'sous vide' : otra.n.charAt(0).toLowerCase() + otra.n.slice(1)) + '</button>' : '') + '</span>' +
        '<button type="button" class="fm-si" data-fm="falta" data-v="' + b + '" aria-pressed="' + no + '" aria-label="' + (no ? 'Ya tengo ' : 'No tengo ') + esc(x.el) + '">' + (no ? 'Ya tengo' : '¿No tienes?') + '</button></li>';
    }).join('');
  }
  /* Lo que usa la forma de ahora, con «¿No tienes?» y con qué se reemplaza. */
  function uso(id, k) { var e = k || (elegida(id) || {}).k; return e ? '<ul class="fm-uso" data-fm-uso="' + esc(id) + '" data-k="' + e + '">' + usoDentro(id, e) + '</ul>' : ''; }
  function notaTxt(id, k, i) {
    var f = forma(id, k), p = f && f.pasos[i], u = (p && p.usa) || [];
    return u.filter(falta).map(function (x) {
      var r = reemplazo(x), n = UTENSILIOS[x.split('@')[0]].el;
      return r.sirve ? 'Sin ' + n.replace(/^(el|la|los|las) /, '') + ': ' + r.t.charAt(0).toLowerCase() + r.t.slice(1) : 'Te falta ' + n + '. ' + r.t + ' Toca «Me falta algo» para hacerla de otra forma.';
    }).join(' ');
  }
  /* En el paso: con qué se reemplaza lo que falta (también al abrir directo ese paso). i, desde 0. */
  function nota(id, k, i) { if (!forma(id, k)) return ''; var t = notaTxt(id, k, i); return '<p class="fm-nota" data-fm-nota="' + esc(id) + '" data-k="' + k + '" data-i="' + i + '"' + (t ? '' : ' hidden') + '>' + esc(t) + '</p>'; }
  /* El botón que abre la hoja. */
  function boton(id, clase, txt) { return de(id).length ? '<button type="button" class="' + (clase || 'fm-abre') + '" data-fm="abrir" aria-haspopup="dialog">' + esc(txt || 'Me falta algo') + '</button>' : ''; }
  /* «Usas: sartén, espátula y termómetro»: lo mismo, en un renglón que abre la hoja (la portada del Recetario). */
  function renglon(id, k) { var f = forma(id, k); return f ? boton(id, 'fm-renglon', 'Usas: ' + lista(f.usa.map(function (u) { return UTENSILIOS[u.split('@')[0]].n.toLowerCase().replace('joule', 'Joule'); })) + ' ›') : ''; }

  /* ── La hoja «Me falta algo» y los toques. Un solo oído por motor: conectar(el, op) con op:
        id() la receta de ahora ('' si no hay) · k() la forma que se ve · forma(k) cambiarla (repinta el motor) · puede() → false si ahora no ── */
  function refrescar(el, op) {
    var cada = function (s, f) { Array.prototype.forEach.call(el.querySelectorAll(s), f); }, act = d.activeElement, k = op.k(), id = op.id(), quien = null;
    if (act && el.contains(act) && act.getAttribute('data-fm')) quien = { li: !!(act.closest && act.closest('.fm-hoja')), s: '[data-fm="' + act.getAttribute('data-fm') + '"][data-v="' + act.getAttribute('data-v') + '"]' };
    cada('[data-fm-mazo]', function (x) { x.innerHTML = mazoDentro(id, k); });
    cada('[data-fm-uso]', function (x) { x.setAttribute('data-k', k); x.innerHTML = usoDentro(id, k); });
    cada('[data-fm-nota]', function (x) { var t = notaTxt(id, x.getAttribute('data-k'), Number(x.getAttribute('data-i'))); x.textContent = t; x.hidden = !t; });
    if (quien) enfocar(el.querySelector((quien.li ? '.fm-hoja ' : '') + quien.s));
  }
  function enfocar(x) { if (x) { try { x.focus({ preventScroll: true }); } catch (e) {} } }
  function centrar(el) { Array.prototype.forEach.call(el.querySelectorAll('.fm-mazo'), function (m) { var t = m.querySelector('[aria-pressed="true"]'); if (t) m.scrollLeft = t.offsetLeft - (m.clientWidth - t.offsetWidth) / 2; }); }
  /* La foto que se abre (SAMov.lugar; ds/movimiento.md, regla 18; Decisión 270 (docs/decisiones/270-efectos-sutiles.md)): la elegida se ensancha y la de antes le deja su lugar. */
  function abrirFoto(el, antes) { var M = w.SAMov; if (M && M.lugar) Array.prototype.forEach.call(el.querySelectorAll('.fm-mazo'), function (m) { M.lugar(m.querySelector('[aria-pressed="true"]'), m.querySelector('[data-v="' + antes + '"]')); }); }
  function cerrar(el, volver) {
    var v = el.querySelector('.fm-velo'); if (!v) return false;
    v.remove(); Array.prototype.forEach.call(el.children, function (x) { if (x._fmInert) { x.removeAttribute('inert'); x._fmInert = false; } });
    if (volver) enfocar(el.querySelector('[data-fm="abrir"]'));
    return true;
  }
  function abrir(el, op) {
    var id = op.id(), k = op.k(); if (!de(id).length) return;
    cerrar(el);
    Array.prototype.forEach.call(el.children, function (x) { if (x.hasAttribute('inert') || x.getAttribute('role') === 'status') return; x.setAttribute('inert', ''); x._fmInert = true; });
    var v = d.createElement('div'); v.className = 'fm-velo';
    v.innerHTML = '<div class="fm-hoja" role="dialog" aria-modal="true" aria-label="Me falta algo"><header><h3>¿Qué te falta?</h3><button type="button" class="fm-x" data-fm="cerrar" aria-label="Cerrar">×</button></header>' +
      uso(id, k) + '<h4>O hazla de otra forma</h4>' + mazo(id, k) + '</div>';
    /* la hoja se queda con sus gestos: deslizar aquí no cambia el paso de abajo */
    ['touchstart', 'touchend', 'pointerdown', 'pointerup'].forEach(function (t) { v.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    v.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); cerrar(el, true); } else if (/^Arrow/.test(e.key)) e.stopPropagation(); });
    el.appendChild(v); centrar(v); enfocar(v.querySelector('.fm-x'));
  }
  function conectar(el, op) {
    el.addEventListener('click', function (ev) {
      if (ev._fm) return;   // Mi cocina va dentro del Recetario: el toque ya lo atendió ella
      var velo = ev.target.classList && ev.target.classList.contains('fm-velo');
      var b = velo ? null : ev.target.closest && ev.target.closest('[data-fm]'); if (!velo && (!b || !el.contains(b))) return;
      ev._fm = true; if (velo) { cerrar(el, true); return; }
      var a = b.getAttribute('data-fm'), v = b.getAttribute('data-v');
      if (a === 'abrir') abrir(el, op);
      else if (a === 'cerrar') cerrar(el, true);
      else if (a === 'falta') { marcar(v, !falta(v)); refrescar(el, op); }
      else if (a === 'forma') {
        if (v === op.k()) { cerrar(el, true); return; }
        if (op.puede && !op.puede()) return;
        var antes = op.k(); elegir(op.id(), v); cerrar(el); op.forma(v); abrirFoto(el, antes);
      }
    });
  }

  w.CocinaFormas = { SEGURO: SEGURO, FORMAS: FORMAS, UTENSILIOS: UTENSILIOS, REEMPLAZO: REEMPLAZO, FOTO: FOTO, de: de, forma: forma, elegida: elegida, elegir: elegir, pasos: pasos, mover: mover, aplicar: aplicar, cuadra: cuadra,
    falta: falta, marcar: marcar, reemplazo: reemplazo, faltantes: faltantes, mejor: mejor, tiempo: tiempo, mazo: mazo, dato: dato, uso: uso, nota: nota, boton: boton, renglon: renglon, conectar: conectar, cerrar: cerrar, centrar: centrar, enfocar: enfocar };
})(window);
