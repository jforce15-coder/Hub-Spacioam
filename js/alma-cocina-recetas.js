/* ═══ DESAYUNOS RÁPIDOS · recetas con Ficha (Juan, 17-dic-2026; specs/2026-12-17-cocina-disenador, T3; Decisión 086 (docs/decisiones/086-cocina-herramientas-y-disenador.md)) ═════════════════
   «Quick breakfast recipes with these tools for the kids… nothing so fancy». Recetas sencillas, cada una con su Ficha (la
   cuadrícula de ingredientes y los pasos en filas de íconos) y las herramientas que usa, por su TIPO (apps-script/cocinamia.js
   CMI_TIPOS_): nunca una marca. Las fotos son de ingredientes y platos genéricos, cenitales sobre blanco
   (assets/cocina/<k>.jpg, hechas para Spacio AM; ninguna es de un folleto ni de una marca).
   Reglas que revisa .github/cocina-mia.js:
     · Microondas a 800 W, con la nota de que cambia según el horno (NOTA_800).
     · Toda receta para niños lleva seguridad: un adulto maneja el microondas y lo caliente (SEGURIDAD).
     · Ninguna depende de un aparato que no esté en CMI_TIPOS_; ningún nombre de marca; ningún nombre de persona.
     · El Joule (sous vide) con su temperatura y tiempo reales (joule: { temp, min }) para abrir Ajustes del Joule.
   Una receta: { id, nombre, comida[], minutos, porciones, ninos, herramientas[tipos], tecnica, salud (1–5), foto,
     ingredientes: [{ k (foto), n, c }], pasos: [{ t, d, ing: [[k, cantidad]], herr, pot, tiempo, acc }], nota?, joule? }
   acc es el dibujo del paso (CocinaMia.ACC): cortar, batir, mezclar, tapar, pinchar, esperar, voltear, servir, untar,
   separar, remojar, calentar. */
(function (w) {
  'use strict';
  var NOTA_800 = 'Tiempos a 800 W: cambian un poco según el microondas. Si aún está líquido, 10″ más.';
  var SEGURIDAD = 'Un adulto maneja el microondas y todo lo caliente.';
  /* Los ingredientes con foto (assets/cocina/<k>.jpg). Los que no tienen foto se dibujan (agua). */
  var ING = { huevo: 'Huevo', jamon: 'Jamón', queso: 'Queso rallado', brocoli: 'Brócoli', pan: 'Pan', harina: 'Harina', leche: 'Leche',
    mantequilla: 'Mantequilla', azucar: 'Azúcar', sal: 'Sal', aceite: 'Aceite de oliva', canela: 'Canela', avena: 'Avena', platano: 'Plátano',
    requeson: 'Requesón', cacao: 'Cacao', polvo: 'Polvo de hornear', tomate: 'Tomate cherry', agua: 'Agua' };
  /* Los ingredientes con foto en assets/cocina/ (desde arriba, sobre blanco; generadas sin marcas). Los demás llevan su inicial dibujada. */
  var CON_FOTO = 'huevo jamon queso brocoli pan harina leche mantequilla azucar aceite canela avena platano requeson cacao polvo tomate'.split(' ');

  var RECETAS = [
    { id: 'huevo-jamon-queso', nombre: 'Huevo con jamón y queso', comida: ['desayuno', 'snack_rapido'], minutos: 2, porciones: 1, ninos: true,
      herramientas: ['microondas-huevo', 'microondas'], tecnica: 'microondas', salud: 3, foto: 'd-huevo-jamon',
      ingredientes: [{ k: 'huevo', c: '1' }, { k: 'jamon', c: '15 g' }, { k: 'queso', c: '1 cda' }, { k: 'aceite', c: 'unas gotas' }, { k: 'sal', c: '1 pizca' }],
      pasos: [
        { t: 'Unta el cocedor', d: 'Unas gotas de aceite en la base.', ing: [['aceite', 'gotas']], herr: 'microondas-huevo', acc: 'untar' },
        { t: 'Bate el huevo', d: 'Rómpelo dentro, ponle sal y bátelo con un tenedor.', ing: [['huevo', '1'], ['sal', 'pizca']], acc: 'batir' },
        { t: 'Jamón y queso', d: 'El jamón en cuadritos y el queso encima.', ing: [['jamon', '15 g'], ['queso', '1 cda']], acc: 'cortar' },
        { t: 'Al microondas', d: 'Tapa y cocina.', herr: 'microondas', pot: '800 W', tiempo: '40″', acc: 'tapar' },
        { t: 'Reposa', d: 'Deja 30 segundos tapado: termina de cuajar solo.', tiempo: '30″', acc: 'esperar' }
      ], nota: NOTA_800 },
    { id: 'huevo-brocoli', nombre: 'Huevo con brócoli', comida: ['desayuno', 'snack_rapido', 'cena'], minutos: 3, porciones: 1, ninos: true,
      herramientas: ['microondas-huevo', 'microondas'], tecnica: 'microondas', salud: 5, foto: 'd-huevo-brocoli',
      ingredientes: [{ k: 'brocoli', c: '3 arbolitos' }, { k: 'agua', c: '½ cda' }, { k: 'huevo', c: '1' }, { k: 'queso', c: '1 cda' }, { k: 'sal', c: '1 pizca' }, { k: 'aceite', c: 'unas gotas' }],
      pasos: [
        { t: 'Brócoli chiquito', d: 'Corta 3 arbolitos en trocitos y ponlos en el cocedor con el agua.', ing: [['brocoli', '3'], ['agua', '½ cda']], herr: 'microondas-huevo', acc: 'cortar' },
        { t: 'Ablanda el brócoli', d: 'Tapa y al microondas.', herr: 'microondas', pot: '800 W', tiempo: '20″', acc: 'tapar' },
        { t: 'Agrega el huevo', d: 'El huevo con su pizca de sal, batido encima del brócoli.', ing: [['huevo', '1'], ['sal', 'pizca']], acc: 'batir' },
        { t: 'Al microondas', d: 'Tapa otra vez.', herr: 'microondas', pot: '800 W', tiempo: '30″', acc: 'tapar' },
        { t: 'Queso y aceite', d: 'El queso encima y unas gotas de aceite. Reposa 30 segundos.', ing: [['queso', '1 cda'], ['aceite', 'gotas']], tiempo: '30″', acc: 'servir' }
      ], nota: NOTA_800 },
    { id: 'huevo-poche-pan', nombre: 'Huevo poché sobre pan', comida: ['desayuno'], minutos: 5, porciones: 1, ninos: true,
      herramientas: ['microondas-huevo', 'microondas', 'induccion'], tecnica: 'poche', salud: 4, foto: 'd-poche',
      ingredientes: [{ k: 'huevo', c: '1' }, { k: 'agua', c: '2 cdas' }, { k: 'pan', c: '1 rebanada' }, { k: 'mantequilla', c: '1 cdita' }, { k: 'sal', c: '1 pizca' }],
      pasos: [
        { t: 'Agua y huevo', d: 'Pon el agua en el cocedor y rompe el huevo encima, sin batir.', ing: [['agua', '2 cdas'], ['huevo', '1']], herr: 'microondas-huevo', acc: 'remojar' },
        { t: 'Pincha la yema', d: 'Una sola vez, con un palillo: así no salta.', acc: 'pinchar' },
        { t: 'Al microondas', d: 'Tapa y cocina. Para la yema más firme, 10″ más.', herr: 'microondas', pot: '800 W', tiempo: '45″', acc: 'tapar' },
        { t: 'Tuesta el pan', d: 'Sartén a fuego medio con la mantequilla, de los dos lados.', ing: [['pan', '1'], ['mantequilla', '1 cdita']], herr: 'induccion', tiempo: '2′', acc: 'voltear' },
        { t: 'Arma y sirve', d: 'Saca el huevo con una cuchara, escúrrelo y ponlo sobre el pan con su sal.', ing: [['sal', 'pizca']], acc: 'servir' }
      ], nota: NOTA_800 },
    /* Juan, 29-dic-2026: «Quiero hacer huevos poché… lo voy a hacer con el Joule», con su escalfador de silicona que flota
       («es para meterlo en agua… ya el huevo abierto adentro»). Su fabricante pide agua de 90 a 95 °C, sin hervir, y unos
       3 minutos: justo lo que sostiene el Joule. Sin escalfador, el huevo va con su cáscara (la nota). */
    { id: 'huevo-poche-joule', nombre: 'Huevos poché al Joule', comida: ['desayuno', 'cena'], minutos: 20, porciones: 2, ninos: true,
      herramientas: ['sous-vide', 'silicona'], tecnica: 'poche', salud: 4, foto: 'd-poche', joule: { temp: 93, min: 3 },
      ingredientes: [{ k: 'huevo', c: '2' }, { k: 'aceite', c: 'unas gotas' }, { k: 'sal', c: '1 pizca' }],
      pasos: [
        { t: 'El agua a 93 °C', d: 'En un recipiente que aguante el calor: metal, vidrio o cerámica. Empieza con agua caliente para que llegue antes. No tiene que hervir.', herr: 'sous-vide', pot: '93 °C', acc: 'calentar' },
        { t: 'Unta el escalfador', d: 'Unas gotas de aceite por dentro, para que el huevo salga entero.', ing: [['aceite', 'gotas']], herr: 'silicona', acc: 'untar' },
        { t: 'Rompe el huevo', d: 'Con el escalfador sobre un vaso. Por el colador cae un poco de líquido: no es la clara.', ing: [['huevo', '1']], herr: 'silicona', acc: 'separar' },
        { t: 'Cierra y al agua', d: 'Ciérralo bien y mételo enseguida, cuando el Joule diga que está listo. Flota solo.', herr: 'sous-vide', pot: '93 °C', tiempo: '3′', acc: 'tapar' },
        { t: 'Saca y sirve', d: 'Un adulto lo saca por la punta de silicona. Ábrelo y el huevo al plato, con su sal.', ing: [['sal', 'pizca']], acc: 'servir' }
      ], nota: 'Para la yema más firme, 4 minutos. Lava el escalfador enseguida o déjalo en remojo. Sin escalfador: el huevo con su cáscara, a 75 °C por 13 minutos.' },
    { id: 'panqueques-esponjosos', nombre: 'Panqueques esponjosos', comida: ['desayuno'], minutos: 20, porciones: 3, ninos: true,
      herramientas: ['separador', 'utensilios', 'induccion'], tecnica: 'punto-nieve', salud: 2, foto: 'd-panqueques',
      ingredientes: [{ k: 'harina', c: '120 g' }, { k: 'leche', c: '200 ml' }, { k: 'huevo', c: '2' }, { k: 'azucar', c: '1 cda' }, { k: 'polvo', c: '1 cdita' }, { k: 'mantequilla', c: '1 cda' }, { k: 'sal', c: '1 pizca' }],
      pasos: [
        { t: 'Separa los huevos', d: 'Las claras en un tazón limpio y seco; las yemas en otro.', ing: [['huevo', '2']], herr: 'separador', acc: 'separar' },
        { t: 'Lo seco', d: 'Mezcla la harina, el azúcar, el polvo de hornear y la sal.', ing: [['harina', '120 g'], ['azucar', '1 cda'], ['polvo', '1 cdita'], ['sal', 'pizca']], acc: 'mezclar' },
        { t: 'Lo húmedo', d: 'Las yemas, la leche y la mantequilla derretida. Junta con lo seco, sin grumos.', ing: [['leche', '200 ml'], ['mantequilla', '1 cda']], acc: 'mezclar' },
        { t: 'Punto de nieve', d: 'Bate las claras hasta que, al voltear el tazón, no se caigan.', herr: 'utensilios', tiempo: '3′', acc: 'batir' },
        { t: 'Junta con cuidado', d: 'Las claras en dos tandas, con movimientos suaves de abajo hacia arriba.', acc: 'mezclar' },
        { t: 'A la sartén', d: 'Fuego medio bajo y un poquito de mantequilla: 2 cucharadas de mezcla, 2′ y voltea, 1′ más.', herr: 'induccion', tiempo: '3′', acc: 'voltear' }
      ] },
    { id: 'huevitos-joule', nombre: 'Huevitos al Joule', comida: ['desayuno', 'snack'], minutos: 70, porciones: 4, ninos: true,
      herramientas: ['sous-vide', 'utensilios'], tecnica: 'sous-vide', salud: 4, foto: 'd-egg-bites', joule: { temp: 78, min: 60 },
      ingredientes: [{ k: 'huevo', c: '4' }, { k: 'requeson', c: '60 g' }, { k: 'queso', c: '40 g' }, { k: 'jamon', c: '30 g' }, { k: 'mantequilla', c: 'un poco' }, { k: 'sal', c: '1 pizca' }],
      pasos: [
        { t: 'El agua a 78 °C', d: 'Prende el Joule mientras preparas lo demás.', herr: 'sous-vide', pot: '78 °C', acc: 'calentar' },
        { t: 'Bate todo', d: 'Los huevos, el requesón, el queso y la sal, hasta que quede liso.', ing: [['huevo', '4'], ['requeson', '60 g'], ['queso', '40 g'], ['sal', 'pizca']], herr: 'utensilios', tiempo: '1′', acc: 'batir' },
        { t: 'A los frascos', d: '4 frascos chicos de vidrio untados con mantequilla, el jamón al fondo y la mezcla hasta ¾.', ing: [['jamon', '30 g'], ['mantequilla', 'poco']], acc: 'untar' },
        { t: 'Cierra suave', d: 'Con la punta de los dedos, sin apretar: el aire tiene que poder salir.', acc: 'tapar' },
        { t: 'Al agua', d: 'Cuando el Joule diga que está listo, mete los frascos.', herr: 'sous-vide', pot: '78 °C', tiempo: '1 h', acc: 'esperar' },
        { t: 'Desmolda', d: 'Un adulto los saca con pinzas. Reposa 2′ y voltéalos al plato.', tiempo: '2′', acc: 'servir' }
      ] },
    { id: 'tostadas-francesas', nombre: 'Tostadas francesas', comida: ['desayuno', 'snack'], minutos: 12, porciones: 2, ninos: true,
      herramientas: ['air-fryer'], tecnica: 'aire', salud: 2, foto: 'd-tostadas',
      ingredientes: [{ k: 'pan', c: '2 rebanadas' }, { k: 'huevo', c: '1' }, { k: 'leche', c: '60 ml' }, { k: 'canela', c: '½ cdita' }, { k: 'azucar', c: '1 cdita' }, { k: 'mantequilla', c: '1 cdita' }],
      pasos: [
        { t: 'La mezcla', d: 'En un plato hondo bate el huevo, la leche, la canela y el azúcar.', ing: [['huevo', '1'], ['leche', '60 ml'], ['canela', '½ cdita'], ['azucar', '1 cdita']], acc: 'batir' },
        { t: 'Remoja el pan', d: 'En tiras, 5 segundos por lado. Que no se deshaga.', ing: [['pan', '2']], acc: 'remojar' },
        { t: 'A la freidora', d: 'Unta la canasta con mantequilla y acomoda las tiras sin encimarlas.', ing: [['mantequilla', '1 cdita']], herr: 'air-fryer', pot: '180 °C', tiempo: '5′', acc: 'calentar' },
        { t: 'Voltea', d: 'Dales la vuelta y 3 minutos más, hasta que doren.', herr: 'air-fryer', pot: '180 °C', tiempo: '3′', acc: 'voltear' }
      ] },
    { id: 'avena-cremosa', nombre: 'Avena cremosa con plátano', comida: ['desayuno'], minutos: 20, porciones: 3, ninos: true,
      herramientas: ['olla-presion'], tecnica: 'presion', salud: 5, foto: 'd-avena',
      ingredientes: [{ k: 'avena', c: '1 taza' }, { k: 'agua', c: '2 tazas' }, { k: 'leche', c: '½ taza' }, { k: 'platano', c: '1' }, { k: 'canela', c: '1 pizca' }, { k: 'sal', c: '1 pizca' }],
      pasos: [
        { t: 'Todo a la olla', d: 'La avena, el agua y la sal. La leche va al final: a presión se pega.', ing: [['avena', '1 taza'], ['agua', '2 tazas'], ['sal', 'pizca']], herr: 'olla-presion', acc: 'mezclar' },
        { t: 'A presión', d: 'Tapa, válvula en sellado, presión alta.', herr: 'olla-presion', pot: 'alta', tiempo: '4′', acc: 'tapar' },
        { t: 'Que baje sola', d: 'Deja que la presión baje sola 10 minutos. La válvula la abre un adulto.', tiempo: '10′', acc: 'esperar' },
        { t: 'Ponle leche', d: 'Mezcla la leche: queda cremosa.', ing: [['leche', '½ taza']], acc: 'mezclar' },
        { t: 'Plátano y canela', d: 'En rodajas encima, con su pizca de canela.', ing: [['platano', '1'], ['canela', 'pizca']], acc: 'cortar' }
      ] },
    { id: 'pan-gratinado', nombre: 'Pan gratinado con lo que haya', comida: ['desayuno', 'snack_rapido', 'cena'], minutos: 6, porciones: 2, ninos: true,
      herramientas: ['air-fryer'], tecnica: 'aire', salud: 3, foto: 'd-pan-gratinado',
      ingredientes: [{ k: 'pan', c: '2 rebanadas' }, { k: 'queso', c: '2 cdas' }, { k: 'jamon', c: '20 g' }, { k: 'tomate', c: '4' }, { k: 'aceite', c: 'unas gotas' }],
      pasos: [
        { t: 'La base', d: 'El pan con unas gotas de aceite.', ing: [['pan', '2'], ['aceite', 'gotas']], acc: 'untar' },
        { t: 'Lo que haya', d: 'Jamón, tomate en mitades, lo que esté en la refri. El queso siempre al final.', ing: [['jamon', '20 g'], ['tomate', '4'], ['queso', '2 cdas']], acc: 'cortar' },
        { t: 'A la freidora', d: 'Hasta que el queso se derrita.', herr: 'air-fryer', pot: '180 °C', tiempo: '4′', acc: 'calentar' },
        { t: 'Espera un poco', d: 'Un minuto antes de morder: el queso quema.', tiempo: '1′', acc: 'esperar' }
      ] },
    /* Para el Snack rápido (no cuenta en los desayunos): la leche espumada de la cafetera. */
    { id: 'chocolate-espumoso', nombre: 'Chocolate espumoso', comida: ['snack_rapido', 'snack'], minutos: 5, porciones: 1, ninos: true,
      herramientas: ['cafetera'], tecnica: 'espumar', salud: 1, foto: 'd-chocolate',
      ingredientes: [{ k: 'leche', c: '200 ml' }, { k: 'cacao', c: '1 cda' }, { k: 'azucar', c: '1 cda' }],
      pasos: [
        { t: 'La pasta', d: 'En la taza, el cacao y el azúcar con 2 cucharadas de leche, hasta que no queden grumos.', ing: [['cacao', '1 cda'], ['azucar', '1 cda'], ['leche', '2 cdas']], acc: 'mezclar' },
        { t: 'Espuma la leche', d: 'La leche en la jarra, con el vapor de la cafetera hasta que la jarra se sienta tibia. Lo hace un adulto.', ing: [['leche', '200 ml']], herr: 'cafetera', tiempo: '40″', acc: 'calentar' },
        { t: 'Junta', d: 'La leche sobre la pasta y la espuma arriba.', acc: 'servir' }
      ] }
  ];
  RECETAS.forEach(function (r) {
    r.ingredientes.forEach(function (i) { i.n = ING[i.k] || i.k; i.foto = CON_FOTO.indexOf(i.k) >= 0; });
    if (r.ninos) r.seguridad = SEGURIDAD;
  });
  function desayunos() { return RECETAS.filter(function (r) { return r.comida.indexOf('desayuno') >= 0; }); }
  w.CocinaRecetas = { RECETAS: RECETAS, ING: ING, CON_FOTO: CON_FOTO, NOTA_800: NOTA_800, SEGURIDAD: SEGURIDAD, desayunos: desayunos,
    de: function (id) { return RECETAS.filter(function (r) { return r.id === id; })[0] || null; } };
})(window);
