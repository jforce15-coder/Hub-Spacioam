# 082 · Abrir con un toque: de pie, recorrer el menú no abre nada
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
En el inicio, deslizar el dedo por el menú de navegación mueve la píldora opción por opción y, al soltar, se abría la que
quedó elegida. El 17-dic Juan: «en la pantalla de inicio, en el modo vertical, al navegar por el menú de navegación, solo
mostramos la pantalla elegida una vez que la persona haya hecho tap en el botón… No deberíamos de abrir en la versión
vertical mientras navegamos». Y acostado: que siga como está, que «se va mostrando lo que la pantalla».

## Decisión
- Una sola regla, en js/alma-tablero.js: `ABRE_AL_RECORRER = { vertical: false, horizontal: true }`, leída con
  `abreAlRecorrer(lado)`.
- Los dos menús de navegación (el del inicio, #tb-apps, y el del Tablero, .tbo-tira) se la pasan a SAMenu
  (`abreAlRecorrer`), y SAMenu la pregunta **al soltar el dedo**, así vale cómo está el aparato en ese momento.
- De pie: recorrer solo resalta (la píldora queda en la opción); la pantalla se abre con un toque en el botón, o con Enter
  desde el teclado.
- Acostado: igual que antes; al soltar se abre la que quedó elegida.
- Sin la opción, SAMenu abre al soltar como siempre (Ajustes y el Centro de mando no cambian).

## Por qué
De pie el menú es una fila corta y el dedo pasa por varias opciones para llegar a una: abrir al soltar abría pantallas que
la persona no quería. Acostado el menú es una columna al lado de lo que muestra, y ver la pantalla mientras se recorre ayuda.

## Lo que no se toca
- No abras al recorrer de pie, ni con otra regla aparte: es `ABRE_AL_RECORRER`. Lo revisa .github/menu-unico.js (paso 8, y
  con navegador: de pie no da click al soltar; acostado, sí).
- El toque sigue abriendo siempre, de pie y acostado (toque() de js/alma-tablero.js).
- Mantener o deslizar hacia arriba la Cámara sigue abriendo Moments (Decisión 064).

## Dónde vive
- `js/alma-tablero.js` (ABRE_AL_RECORRER, abreAlRecorrer, BI.menu y T.menu)
- `js/sa-nav.js` (SAMenu: la opción abreAlRecorrer y suelta) · `.github/menu-unico.js` (paso 8)
