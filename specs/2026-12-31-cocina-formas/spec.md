# Cocina con lo que tengas a mano: Formas, consumibles y Utensilios como tienda

Kit: construir · Alma App › Cocina · Parte de las Decisiones 086 (Herramientas y Diseñador), 043 (Foto final) y 245 (entrada de Cocina)
Prototipo: rama `prototipos/cocina-formas` (A · B · C en Alma › Pruebas). No se une: se tira al elegir.

## Problema
Una receta está atada a un solo aparato. La hamburguesa vive en `js/alma-recetario.js` como «Hamburguesa sous vide»: 5 de sus 8 pasos
(embolsar, término, al agua, esperar y secar) solo existen por el sous vide, el tiempo sale de `horas()` y el paso de esperar es de
tipo `joule`. Si faltan las bolsas, no hay receta, aunque haya sartén, carne y sal. Y la app no sabe qué se acabó: las Herramientas
guardan aparatos, no lo que se gasta, y todo lo de mano cabe en un solo tipo («utensilios»).

## Solución
1. **Una receta tiene Formas.** Sous vide, sartén, plancha, freidora de aire u horno: cada una con sus pasos, su tiempo, su resultado y lo
   que usa. Al abrirla sale primero la mejor que se puede hacer con lo que hay hoy.
2. **«No tengo esto»** en cada paso, con el nombre de lo que toca («No tengo bolsas»). En este orden:
   un **Reemplazo**, si alcanza, y sigue la misma forma (sin papel, un trapo limpio); si no, **otra forma**, sin repetir lo ya hecho y
   diciendo cuánto queda y cómo va a salir; y si no hay ninguna, qué falta.
3. **Consumibles.** Lo que se acaba (bolsas, papel, carbón) se marca «Hay» o «Se acabó», aparte de los utensilios.
4. **Utensilios como tienda**, con la forma del Closet: foto 4:5 sobre beige, varias tomas que se deslizan, filtros, «Lo tengo» o
   «Sugerido», y una ficha con «Qué puedes cocinar con esto» y «Si no lo tienes». «Agregar» con una foto (ya existe: `cmiReconocer_`).

**Qué se elige en la prueba:** A · Se cambia sola (recomendada: con las manos en la carne, un toque alcanza, y se puede deshacer) ·
B · Tarjetas de formas para deslizar · C · Eliges primero con qué cocinas.

## Palabras para el glosario (propuesta)
| Palabra | Qué es | Evitar |
|---|---|---|
| **Forma (de hacerla)** | Una de las maneras completas de hacer una receta, con sus pasos, su tiempo, su resultado y lo que usa: «Hamburguesas, en sartén». Una receta tiene una o más. | método, variante, versión, modo |
| **Consumible (de cocina)** | Lo que se gasta al cocinar y no es ingrediente: bolsas, papel, carbón. Está en «Hay» o «Se acabó». En la pantalla, el filtro dice «Se acaban». | insumo, desechable, stock |
| **Reemplazo** | Otra cosa que hace el mismo trabajo en ese paso, sin cambiar de forma. | sustituto, alternativa, plan B |

«Herramientas (de cocina)» sigue en el código y en los datos. En la pantalla dirá **Utensilios**, que es como lo dice Juan; se anota en su entrada.

## Historias de usuario
1. Como persona que cocina, al abrir una receta veo primero la mejor forma con lo que tengo hoy, con su tiempo y cómo sale.
2. Como persona que cocina, a mitad de un paso toco «No tengo bolsas» y sigo en sartén sin repetir las tortas ni la sal.
3. Como persona que cocina, antes de seguir veo cuánto me queda, qué cambia en el resultado, y puedo deshacer.
4. Como persona que cocina, si me falta algo chico (papel, espátula), la receta sigue igual y me dice con qué hacerlo.
5. Como persona que cocina, marco un consumible como «Se acabó» y todas las recetas lo tienen en cuenta hasta que diga «Ya hay».
6. Como persona que cocina, veo mis utensilios como la tienda del Closet y sé cuáles tengo y cuáles me abrirían más formas.
7. Como persona que cocina, toco un utensilio y veo qué puedo cocinar con él y qué pasa si no lo tengo.
8. Como persona que cocina, agrego un utensilio con una foto; Alma dice qué es y yo confirmo.
9. Como persona que cocina para niños, marco «También comen niños» y toda forma termina midiendo 71 °C en el centro.
10. Como persona que cocina, si la carne ya pasó por el agua y me falta la sartén, no se cambia de forma: solo cambia con qué se dora.

## Cambio mínimo en los datos
- **Tipos** (`CMI_TIPOS_` y `TIPOS`, que ya se comparan en el check): `grupo` (Al fuego, Aparatos, De mano, Se acaban) y `consumible: true`.
  Nuevos: `sarten`, `plancha`, `olla`, `bandeja`, `termometro`, `espatula`, `pinzas`, `tazon`, `frascos`, `bolsas`, `papel`, `papel-hornear`, `carbon`.
  `utensilios` se queda para lo ya guardado y cuenta como espátula, pinzas y tazones: nadie pierde nada.
- **Herramienta** (`COCINA_HERR:<correo>`): se suman `hay` (solo consumibles; sin él, cuenta como que hay) y `tomas` (ids de fotos en el Drive
  privado; `foto` sigue siendo la portada).
- **Receta**: `formas: [{ id, herramienta, resultado, pasos }]`. Una receta sin `formas` es una receta con una sola: las de hoy no se tocan.
  Cada paso gana `id` y `usa: [tipos]`; el mismo `id` en dos formas es el mismo trabajo y no se repite.
- **Reemplazos**: una sola tabla `tipo` o `tipo@paso` → `[tipo que hace falta o ninguno, frase]`.
- **La regla en un solo lugar**: `js/alma-cocina-formas.js`, sin pantalla: `falta`, `reemplazo`, `mejor` y `cambiar`. La usan la receta, el
  Recetario, los Utensilios y el Diseñador. En el Hub, `cocinaGanchoInventario_` deja de volver vacío y dice qué consumibles se acabaron.
- «La mejor» = la forma que más usa la persona; sin historial, el orden de la receta.

## La hamburguesa, en sus cinco formas (2 tortas de 2 cm, 300 g)
Todas empiezan con «Forma las tortas» y «Sal y pimienta» y terminan con «Arma y sirve».

| Forma | Pasos propios | En total | Cómo sale | Usa |
|---|---|---|---|---|
| Sous vide | embolsar · agua a 60 °C, 1 h 30 min · secar · dorar 1 min por lado | 1 h 45 min | Jugosa de orilla a orilla, apenas rosada | sous vide, olla, bolsas, papel, sartén |
| Sartén | calentar 3 min a fuego medio alto · 5 min por lado, una sola vuelta · medir | 23 min | Más costra, centro bien cocido | sartén, espátula, termómetro |
| Plancha | calentar 5 min · 5 min por lado · medir | 25 min | Con rayas; caben muchas | plancha, espátula, termómetro |
| Freidora de aire | 190 °C, 3 min · 5 min por lado, sin encimar · medir | 23 min | Doradita, poca costra | freidora, espátula, termómetro |
| Horno | 220 °C, 12 min · 10 min · voltear, 6 min · medir | 38 min | Parejas, costra suave | horno, bandeja, papel para hornear, espátula, termómetro |

**Los minutos son una guía; el que decide es el termómetro.** Los tiempos de sartén, plancha, freidora y horno son de cocina casera (5 min por
lado coincide con las guías comunes para esa altura) y ninguna fuente oficial los garantiza: hay que cocinarlos una vez, medir y ajustar antes de publicarlos.

## Otras 5 recetas que hoy dependen de un solo aparato
| Receta (`js/alma-cocina-recetas.js`) | Hoy | Formas que se suman |
|---|---|---|
| Huevos poché al Joule | sous vide y escalfador | olla con agua casi hirviendo, 4 min · sartén honda |
| Huevitos al Joule | sous vide y frascos, 1 h | horno a 160 °C en agua, 25 min · sartén tapada, a fuego bajo |
| Tostadas francesas | freidora de aire | sartén, 3 min por lado · horno a 200 °C, 15 min |
| Pan gratinado con lo que haya | freidora de aire | sartén tapada, 6 min · horno a 220 °C, 7 min |
| Panqueques esponjosos | placa y sartén | plancha, seis a la vez · bandeja al horno a 220 °C, 14 min |

Le sigue la Avena cremosa (hoy, solo olla a presión; se suma olla común). Las del microondas se quedan como están: son rápidas por eso.

## Seguridad de la carne molida (y un hallazgo en lo publicado)
**Regla:** carne molida a **71 °C (160 °F) en el centro**, medida de lado con termómetro. Vale para niños siempre y para toda forma que no sea sous
vide con su tiempo completo. El color no sirve. Sin termómetro no hay Reemplazo: la receta lo dice y no la recomienda para niños.

**Hallazgo:** la receta publicada ofrece 52 °C con 2 h, y desde 58 °C da 1 h para tortas de hasta 2,5 cm.
- 52 °C queda debajo de 54,4 °C, la temperatura más baja que recomienda Baldwin para sous vide y la primera fila de la tabla del USDA. Está fuera de sus tablas: con su modelo haría falta casi 8 h.
- Para carne de 5 °C, Baldwin pide 1 h 30 min a 58 °C y 1 h 15 min a 60 °C con 20 mm; con 25 mm, 1 h 45 min y 1 h 30 min. **1 h es poco.**
- 56 °C con 2 h alcanza solo hasta 20 mm (25 mm: 2 h 15 min).

Por eso el prototipo usa 60 °C por 1 h 30 min. El arreglo de lo publicado es el ticket 1 (PR #2469). El Reino Unido va más allá: en casa,
ninguna hamburguesa rosada.

| Dato | Fuente |
|---|---|
| 71 °C en carne molida, en casa | CDC, [Ground Beef Handling](https://www.cdc.gov/restaurant-food-safety/php/practices/ground-beef-handling.html) |
| Menores de 5: molida a 71 °C; huevo con clara y yema firmes; platos de huevo a 71 °C, y con carne a 74 °C | CDC, [Children Under 5](https://www.cdc.gov/food-safety/foods/children-under-5.html) |
| Termómetro de lado si la torta es delgada; el color no es confiable | Universidad de Arizona, [Ground Beef](https://extension.arizona.edu/publication/cooking-recommendations-ground-beef) |
| Molida cocida por completo, nada rosado en casa; iguala 60 °C por 45 min y 70 °C por 2 min en el centro | Gobierno del Reino Unido, [Cooking your food](https://www.gov.uk/government/publications/cooking-your-food/cooking-your-food) |
| Tabla de sous vide por grosor; 54,4 °C como mínimo; crudo o sin pasteurizar, nunca a personas en riesgo | Douglas Baldwin, [Sous Vide](https://douglasbaldwin.com/sous-vide.html) (referencia técnica, no oficial) |
| Freidora: sin llenar de más y midiendo | USDA, [Air Fryers](https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/air-fryers-and-food-safety) (leída por el buscador: su página no abrió desde la sesión) |
| 54,4 °C: 112 a 121 min, primera fila | USDA, [Apéndice A](https://www.fsis.usda.gov/sites/default/files/media_file/2021-12/Appendix-A.pdf) (igual, por el buscador; es para carne cocida de la industria) |

## Estética: lo que se toma del Closet
Foto 4:5 que manda, sin bordes; beige cálido; nombres en Cormorant y datos en Montserrat; dos por fila en el teléfono y cuatro en el iPad; el
deslizador con parallax; filtros con raya de óxido; ficha con la foto grande y dos botones. De las fotos del Closet, ninguna: son privadas.

## Portadas que faltan
**La regla (Juan, 31-dic-2026):** «Ojo con las imágenes que me estás mandando de la cocina. […] tenemos que mantener la misma línea gráfica que
venimos trabajando». Los dibujos en 3D quedaron descartados: ninguno llega a la app. La vara es la **foto de producto del Closet**:
- fotografía creíble, con materiales reales; luz natural suave y sombra larga y suave;
- fondo arena o piedra; encuadre 4:5; un solo objeto, sin marcas.
- Nada de dibujos ni de mezclarlos con fotos. Si a algo le falta su foto, esa toma no se muestra; «De cerca» es un recorte de la misma foto.

**Ya hechas y puestas en el prototipo (20):** la hamburguesa armada, los 15 utensilios (las bolsas, con la torta adentro) y cuatro con comida:
sartén, plancha, freidora y bandeja. Las otras recetas usan las fotos que ya tenía la app.

**Faltan:** microondas, olla a presión, cafetera, cocedor de huevos, separador, escalfador, carbón y palillos. Se hacen con `/foto-json`, con la misma
vara y solo cuando Juan apruebe el gasto.

## Tickets, en orden (cada uno se prueba solo)
1. **Término seguro en la hamburguesa (PR #2469, sin unir).** Sin 52 °C y con una sola tabla: 56 °C 2 h 15 min, 58 °C 1 h 45 min y 60 °C 1 h 30 min; congelada, 1 h más. Cambia
   `js/alma-recetario.js`, la entrada «Término» del glosario y su check. Va primero y solo: ya está publicado. **Pide el sí de Juan**, porque cambia sus términos.
2. **Hamburguesas en sartén.** `js/alma-cocina-formas.js` con su prueba, la hamburguesa con dos formas (sous vide y sartén) y «No tengo bolsas» con la
   opción que Juan elija. Resuelve el caso que lo trajo aquí.
3. **Consumibles.** Los tipos nuevos, `hay` en el Hub (`que: 'hay'`), «Hay» o «Se acabó» en la receta, recordado entre aparatos, y el gancho del Diseñador.
4. **Utensilios como tienda.** La pantalla con filtros, deslizador, ficha y «Sugerido», con las fotos. Reemplaza la lista de Herramientas de «Mi cocina».
5. **Tus fotos en los utensilios.** Varias tomas por utensilio desde «Agregar con una foto», sin fondo.
6. **Las otras tres formas de la hamburguesa** (plancha, freidora y horno), cocinadas y medidas una vez, y «También comen niños».
7. **Las otras 5 recetas con sus formas**, y el Diseñador proponiendo «esta, pero en sartén».
8. **Alma lo sabe por voz**: «se me acabaron las bolsas» marca el consumible y ofrece la otra forma.

## Lo que decide Juan
- Cómo cambia la receta: A · B · C, en Pruebas.
- Ticket 1: 52 °C se quitó en el PR #2469. Falta el sí de Juan para unirlo.

## Lo que no se toca
- Nada de marcas ni de lo que cada quien tiene en el repo (Decisión 086). El prototipo es una cocina de ejemplo.
- El control y el paro del Joule (Decisiones 243 y 245): la forma sous vide sigue usando el mismo puente.
