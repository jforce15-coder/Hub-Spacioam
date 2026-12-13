# 048 · Alma es el primer ícono de todo menú de navegación
**Estado:** vigente
**Fecha:** 12-dic-2026 · **Quién decidió:** Juan (la regla); cómo se revisa, Claude (técnica)

## Contexto
Juan, 12-dic-2026, al contestar el banco de Ajustes: «Alma siempre tiene que estar en el menú de navegación… como el primer
ícono, o representando el primer ícono, igual que en el tablero… es una regla.» En el Tablero la roca viaja al primer lugar
del riel (.tbo-hueco) y tocarla es hablar con Alma. El menú nuevo de Ajustes no la tenía.

## Decisión
- Todo menú de navegación empieza con Alma: el riel del Tablero (la roca en .tbo-hueco, primera en el teléfono y abajo) y el
  menú de Ajustes (#aj-alma, la roca quieta oficial, antes del Menú único #aj-menu; tocarla regresa con Alma).
- Cada lugar que crea un SAMenu queda registrado en MENUS_NAV de .github/menu-unico.js con cómo va Alma de primera. Un menú
  nuevo sin registrar no pasa la revisión.
- Excepciones registradas: el inicio (Alma es la pantalla entera y el menú se guarda en ella al girar, Decisión 034) y las
  pestañas de vistas del Centro de mando (dentro de un panel que se abre desde Alma).

## Por qué
Alma es la que acompaña en toda la app: si un menú no la tiene, se pierde el camino de vuelta con ella. Una máquina lo puede
revisar, así que es un check y no una nota.

## Lo que no se toca
- No pongas otro ícono antes de Alma en un menú de navegación ni la saques de él.
- No crees un SAMenu nuevo sin poner a Alma antes y sin registrarlo en MENUS_NAV (con su porqué si es excepción).
- La roca de Ajustes es docs/plantillas/roca-quieta.svg tal cual (generada por tools/roca-generar.js): no la edites a mano.

## Dónde vive
- `.github/menu-unico.js` (paso 6)
- `alma/inicio.html` (#aj-nav)
- `js/alma-tablero.js` (.tbo-hueco)
