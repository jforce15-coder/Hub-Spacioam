# Cocina con lo que tengas a mano: las Formas de hacer una receta

Kit: construir · Alma App › Cocina · Decisión 265 · Parte de las Decisiones 043 (Foto final), 086 (Herramientas y Diseñador) y 123 (Jam)
Prototipo: rama `prototipos/cocina-formas` (A · B · C). **Juan eligió B · Tarjetas de formas (31-dic-2026).** El prototipo no se une.

## Problema
Una receta estaba atada a un solo aparato: la hamburguesa, al sous vide; las tostadas, a la freidora de aire. Si faltaban las bolsas,
no había receta, aunque hubiera sartén, carne y sal.

## Solución
En la receta, unas tarjetas con cada **Forma** de hacerla. Al tocar una cambian los pasos, los utensilios y los tiempos, y se recuerda en
el aparato. «Lo que usas» y «Me falta algo» dicen con qué **reemplazar** lo que falta; si nada lo reemplaza, proponen otra forma.

## Historias de usuario
1. Como persona que cocina, abro una receta y veo en tarjetas de qué formas se hace y cuánto tarda cada una.
2. Como persona que cocina, toco «En sartén» y cambian los pasos, lo que uso y el tiempo; la próxima vez abre así.
3. Como persona que cocina, a media receta toco «Me falta algo», cambio de forma y sigo sin repetir lo que ya hice.
4. Como persona que cocina, si me falta algo chico (papel, espátula) la receta me dice con qué hacerlo, en su paso.
5. Como persona que cocina para niños, la forma me dice a qué temperatura tiene que llegar el centro y la mide antes de servir.

## Qué receta tiene formas
Los tiempos son los de su fuente, leída el 31-dic-2026. Los lee la app de `js/alma-cocina-formas.js` y los cuida `.github/cocina-formas.js`.

| Receta | La de siempre | Formas nuevas | Fuente |
|---|---|---|---|
| Hamburguesa | Sous vide (su tabla está en el Recetario) | Sartén o plancha: 5 a 7 min por lado, 71 °C · Freidora de aire: 200 °C, 12 min, 71 °C | [Canada Beef](https://canadabeef.ca/ground-beef-everyones-fave/) · [freidora](https://canadabeef.ca/recipes/air-fryer-quarter-pound-beef-burgers-fries/) |
| Huevos poché | Sous vide (yema líquida: lo avisa) | Olla: 5 min, clara y yema firmes | [Kansas State Extension](https://www.ksre.k-state.edu/historicpublications/pubs/mf2139.pdf) |
| Huevitos | Sous vide | Horno: 200 °C, 15 a 18 min, 74 °C | [Egg Farmers of Canada](https://eggs.ca/?p=14572) |
| Tostadas francesas | Freidora de aire | Sartén: 2 min por lado · Horno: 190 °C, 10 min y 10 a 15 más | [Oregon State](https://extension.oregonstate.edu/imported-publication/french-toast) · [horno](https://eggs.ca/?p=14320) |
| Panqueques | Sartén | Horno en bandeja: 220 °C, 15 a 17 min (un tercio de la receta, en un tercio de la bandeja) | [Texas A&M](https://dinnertonight.tamu.edu/recipe/sheet-pan-pancakes/) |
| Avena | Olla a presión | Olla: 10 min, sin tapa | [Oregon State](https://extension.oregonstate.edu/imported-publication/stovetop-oatmeal) |
| Pan gratinado | Freidora de aire | Horno: 200 °C, 5 min y 8 a 10 más | [Mississippi State](https://happyhealthy.extension.msstate.edu/node/429) |

**Sin formas, a propósito:** las tres del microondas (son rápidas por eso) y el chocolate de la cafetera.
**Formas que no se ofrecen, por falta de un tiempo oficial:** hamburguesa al horno (solo hay para una torta grande en bandeja), huevitos en
sartén tapada, panqueques en plancha y pan gratinado en sartén.

## Seguridad
Carne molida y huevo, 71 °C en el centro; ave y platos de huevo con carne, 74 °C
([Nebraska Extension con USDA](https://food.unl.edu/sites/unl.edu.ianr.extension.food/files/articles/documents/food-safety-air-fryers-fffyc.pdf), [CDC](https://www.cdc.gov/restaurant-food-safety/php/practices/ground-beef-handling.html)).
Nada reemplaza al termómetro. Una forma sin fuente no se agrega: el check no la deja.

## Lo que sigue (otros PR)
1. Lo que se acaba (bolsas, papel) recordado entre aparatos, en el Hub.
2. Los utensilios como tienda, con sus fotos.
3. Alma lo sabe por voz: «se me acabaron las bolsas» marca lo que falta y ofrece otra forma.
