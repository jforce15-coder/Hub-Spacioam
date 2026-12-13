# Plan: ajustes-ordenados

Una sola rama y un PR (ajustes-ordenados) que toca solo la web (`alma/inicio.html`, `js/sa-nav.js`); la app de iPhone no cambia:
ya manda los wearables (`estado.wearables`) y abre su pantalla con `{ accion: "dispositivos", id }`.

1. **SAMenu estirado** (`js/sa-nav.js`): opción `estira: "der" | "izq"` en la columna; la elegida crece de lado con su nombre.
   Sube el `?v=` de sa-nav en todas las páginas.
2. **Menú de Ajustes** (`alma/inicio.html`, `#aj-nav`): Alma primero (la roca quieta oficial; tocarla regresa con Alma) y el
   Menú único con Dispositivos · Tú · Alma · Equipo · Sistema. La raíz muestra solo el grupo elegido (`data-ver`); en el
   iPad, la página de la derecha es la primera del grupo. Lugar del menú (`data-nav`) guardado en este aparato.
3. **Dispositivos** (`ajDisp`): batería de todos arriba, hoja documental que rota (un temporizador, solo a la vista),
   «Ver todos» (portada y estantes) y «Configurar» con lo mismo que su fila o tarjeta.
4. **Regla Alma primero**: Decisión 048, paso 6 de `.github/menu-unico.js` (con sus pruebas), ESTANDARES.md y glosario.
