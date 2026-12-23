# 086 · Mi cocina: Herramientas por persona, el Diseñador de cocina con una más sana y los Logros en el Núcleo común
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué hace) · Claude (técnica: cómo)

## Contexto
Juan (17-dic-2026, con fotos de un folleto y de sus aparatos): «very simple, very minimalistic»; «I want to have the tools…
so the recipe recommendations take into consideration the tools that we have»; «Breakfast, snacks, lunch, snack, dinner…
a cooking designer area… tell me what are you thinking»; «always give an option that is the healthier»; «achievements…
should be the same in both» (Cocina y Body Skills); y «add this tools to my inventory and create some breakfast recipes».

## Decisión
1. **Las Herramientas (de cocina) viven por persona en el Hub** (`apps-script/cocinamia.js`, `COCINA_HERR:<correo>`), nunca
   en el repo. El nombre comercial es dato privado de la persona; al modelo y al repo solo va el **tipo** genérico, de una
   lista fija que comparten el Hub (`CMI_TIPOS_`) y la página (`TIPOS`). La foto va a una carpeta privada del Drive de Alma.
2. **Sin marcas en el repo ni en la app**: el folleto es solo referencia de estilo. Las fotos de `assets/cocina/` son
   generadas (fondo blanco, desde arriba), sin logos. Lo vigila `.github/cocina-mia.js`.
3. **El Diseñador de cocina** hace UNA llamada al modelo rápido del Hub (`claude_`, que tacha secretos: Decisión 081) y el
   Hub limpia lo que vuelve: de 3 a 4 opciones, nada que pida una herramienta que la persona no tiene (los utensilios se
   dan por hechos), exactamente una «más sana» y primero. Si falla o contesta raro, la página propone de su recetario y
   lo dice. Los ganchos `cocinaGanchoNutricion_` (Body Skills) y `cocinaGanchoInventario_` (la cocina) existen y hoy
   vuelven vacíos: se llenan cuando existan esos datos, sin tocar el Diseñador.
4. **Los Logros son una sola pieza del Núcleo común** (`apps-script/logros.js` + `js/sa-logros.js`) para Cocina y Body
   Skills: por persona, únicos por módulo y clave, avisados una vez. El **Nivel de cocina** = puntos de Logros de cocina
   + 2 por receta distinta + 1 por cada 3 videos. Sembrar herramientas por el robot no da logros.
5. **La receta se ve en Ficha o en Historias.** Las Historias de Mi cocina son un reproductor genérico (el documental del
   Recetario está hecho para la hamburguesa). Cómo se elige entre las dos, cómo se ve el Diseñador y cómo se ve el aviso
   de un logro lo decide Juan en Pruebas (A · B · C); mientras, las opciones recomendadas.
6. **Desayunos rápidos en el repo** (`js/alma-cocina-recetas.js`): sin nombres de los niños, microondas a 800 W con su nota
   y la regla «Un adulto maneja el microondas y todo lo caliente».

## Por qué
Que recomendar con lo que hay en casa no saque datos privados al repo público, que la opción sana siempre se vea, y que
Body Skills no tenga que copiar los Logros el día que los use.

## Lo que no se toca
- No pongas nombres comerciales (de Juan ni de nadie) en el repo, en `assets/cocina/` ni en lo que va al modelo: solo tipos.
- No dejes pasar una respuesta del Diseñador sin `cmiOpcionesLimpias_` (una más sana, primero; nada sin la herramienta).
- No copies los Logros a Body Skills: usa `logroOtorgar_` y `SALogros` del Núcleo común.
- No des logros al sembrar por el robot: se ganan cocinando o agregando con la mano.
- No le des el foco solo al campo del antojo: en el iPhone abre el teclado y el encabezado se va a la píldora.

## Dónde vive
- `apps-script/cocinamia.js` (CMI_TIPOS_, cmiDisenar_, cmiOpcionesLimpias_, cocinaGanchoNutricion_, cocinaGanchoInventario_,
  cmiHechoReg_, cmiNivel_, cocinaApi_, cocinaHerrSembrarRobot_); rutas en `apps-script/Código.js`
- `apps-script/logros.js` (logroOtorgar_, logrosApi_) y `js/sa-logros.js` (el aviso: C y luego A, Decisión 101)
- `js/alma-cocina-mia.js` (Diseñador, Ficha, Historias, Mi cocina), `js/alma-cocina-recetas.js` (Desayunos rápidos),
  `js/alma-cocina-libro.js` (las Comidas del día y «Mi cocina») y `alma/cocina.html`
- `.github/cocina-mia.js` (la revisión, con dobles)
- specs/2026-12-17-cocina-disenador/spec.md
