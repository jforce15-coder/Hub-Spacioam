# Mi cocina: Herramientas, Ficha, Comidas del día con el Diseñador de cocina, Desayunos rápidos y Logros

Kit: construir · Registro: Alma App › Cocina (pjmxron6l8697) · Decisión 086

## Problema
Juan (17-dic-2026, con fotos de un folleto de recetas y de sus aparatos) quiere que la Cocina le proponga qué cocinar
**con lo que tiene en casa**, en una receta «very simple, very minimalistic», con desayunos rápidos para los niños; que
cada comida del día abra un «cooking designer» que pregunte «¿qué estás pensando?» y que siempre traiga una opción más
sana; y que lo que se logra cocinando (logros) sea lo mismo que en Body Skills. Hoy la Cocina solo tiene el Recetario de
la hamburguesa y el Libro: no sabe qué herramientas hay, no propone nada y no lleva cuenta de lo aprendido.

## Solución
- **Herramientas (de cocina)** por persona en el Hub (privadas; con su nombre comercial si quiere), con tipo genérico,
  foto o ícono y lo que permite. Se agregan con una foto (la IA propone) o a mano, en **Mi cocina**.
- **Ficha**: la receta en una hoja blanca; ingredientes en cuadrícula de fotos desde arriba; pasos en filas de íconos.
  «Empezar a cocinar» abre las **Historias** (un paso por pantalla, con temporizador y el Joule cuando toca).
- **Comidas del día** en el Libro → **Diseñador de cocina**: «¿Qué se te antoja?» (voz o texto) → 3 o 4 opciones con
  las herramientas, el Nivel de cocina y dos ganchos vacíos hoy (nutrición de Body Skills, inventario de la cocina);
  siempre una «más sana», primero. Una llamada barata al modelo rápido del Hub; sin red, del recetario guardado.
- **Desayunos rápidos**: 8 recetas sencillas con las herramientas de Juan, microondas a 800 W, seguridad de los niños.
- **Logros** en el Núcleo común (Cocina y Body Skills) y **Nivel de cocina**.
- Tres bancos A/B/C para Juan: cómo se elige Ficha o Historias, cómo se ve el Diseñador y cómo se ve el aviso de un logro.

## Historias de usuario
1. Como persona que cocina, puedo ver mis herramientas en «Mi cocina» con su foto o su ícono y lo que me dejan hacer.
2. Como persona que cocina, puedo agregar una herramienta tomándole una foto (Alma propone nombre y tipo) o a mano, y quitarla.
3. Como persona que cocina, puedo tocar «Desayuno», «Snack rápido», «Almuerzo», «Snack» o «Cena» y decir o escribir qué se me antoja.
4. Como persona que cocina, recibo de 3 a 4 platos que se pueden hacer con mis herramientas, y siempre veo primero el más sano.
5. Como persona que cocina, si escribo «sin jamón» o «alérgico al maní», no me propone platos con eso.
6. Como persona que cocina, sin internet o si Alma contesta algo raro, igual recibo opciones de mis recetas guardadas y me dice por qué.
7. Como persona que cocina, veo la receta en una Ficha minimalista y con «Empezar a cocinar» la sigo paso a paso en Historias, con su temporizador.
8. Como persona que cocina con niños, encuentro Desayunos rápidos con mis herramientas, con los tiempos a 800 W y la regla de seguridad.
9. Como persona que cocina, al terminar toco «¡Lo cociné!» y, si es mi primera vez con una herramienta o una técnica, desbloqueo un Logro y sube mi Nivel de cocina.
10. Como persona que entrena en Body Skills, mis logros usan la misma pieza que los de Cocina.

## Árbol de decisiones (niebla y tinta)
- Dónde viven las herramientas → **tinta**: Hub, por persona, nunca en el repo (pedido).
- Marcas → **tinta**: ni en el repo ni en la app; en el inventario privado de Juan, sí.
- Cómo se elige Ficha o Historias → **niebla visual** → banco A/B/C; mientras, B (Ficha primero).
- Cómo se ve el Diseñador → **niebla visual** → banco A/B/C; mientras, A (pregunta al centro).
- Cómo se ve el aviso de un logro → **niebla visual** → banco A/B/C; mientras, A (insignia).
- Fotos → **tinta**: primero las del Hub (no había de desayunos) → Higgsfield (26 fotos, unos US$1,90 de US$10).
- Puntos del Nivel → **Claude (técnica)**: logros + 2 por receta distinta + 1 por cada 3 videos.

## Tickets (rebanadas verticales, un PR)
- **T1 Herramientas** — `apps-script/cocinamia.js` (CMI_TIPOS_, guardar, quitar, reconocer con foto, robot sembrar/ver) +
  «Mi cocina» en `js/alma-cocina-mia.js` + propiedad COCINA_HERR:<correo> y carpeta privada del Drive.
- **T2 Ficha** — `ficha()` e `historia()` en `js/alma-cocina-mia.js`, fotos en `assets/cocina/`, estilos en `alma/cocina.html`.
- **T3 Desayunos rápidos** — `js/alma-cocina-recetas.js` (8 desayunos + 1 snack) y su hoja en el Libro.
- **T4 Comidas del día + Diseñador** — la fila en `js/alma-cocina-libro.js`, `cmiDisenar_` / `cmiOpcionesLimpias_` en el Hub,
  `disenarLocal` en la página, los ganchos `cocinaGanchoNutricion_` y `cocinaGanchoInventario_`.
- **T5 Logros** — `apps-script/logros.js` + `js/sa-logros.js` (Núcleo común), `cmiHechoReg_` y `cmiNivel_`.
- Revisión: `.github/cocina-mia.js` en `estandares.yml`.
