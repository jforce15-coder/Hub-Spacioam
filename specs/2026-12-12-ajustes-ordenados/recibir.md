# Recibir: ajustes-ordenados

**Pedido tal cual:** «En settings, el tema de wearables: necesito que pongamos fotos que abarquen, así como estamos haciendo
ahora en el área de cocina. Así debería ser el área de wearables: fotos editoriales del anillo, de lentes… Más abajo debería
estar el estabilizador, Joule, todos los dispositivos que podrían estar conectados de alguna forma, wearables, y después otros
que son de otro tipo, pero todo muy editorial. Y el menú en general: en ajustes deberíamos usar el mismo menú que estamos
usando en el tablero, un menú inteligente. Está muy complicado el menú, tenemos que organizarlo mejor. Hay cosas que no
deberían de ir acá.» (Juan, 12-dic-2026, por la sesión de Claude).

**En una frase, con palabras del glosario:** **Ajustes** usa el **Menú único** (el del **Tablero**) con pocos grupos claros,
saca lo que no es un ajuste, y la página **Wearables** pasa a ser editorial como la **Cocina**: una foto grande por cada
aparato conectado (primero los wearables, luego el estabilizador, el **Joule** y los demás).

**Para quién es y qué le pasa hoy:** el administrador principal. Hoy Ajustes es una lista larga de 24 filas en 4 grupos
(Wearables… · Alma · Equipo · Avanzado) que mezcla ajustes con apps (Bandeja, La lista, Correos, Casa, Cocina, Health) y con
un enlace que solo manda a otro lado (Reportes). Wearables es una lista técnica sin fotos.

**Qué se sabe ya (hechos con su fuente):**
- Filas y páginas de Ajustes: `alma/inicio.html` (section.aj-pag, filas .aj-ir con data-ir y .aj-enlace); quién las ve:
  `alma/inicio.html` línea ~3321 (todas las de «solo el principal» siguen a `p-health-f`).
- No hay dato de cuántas veces se abre cada fila (no se mide; buscado en apps-script y js).
- Menú único: `SAMenu` en `js/sa-nav.js`, glosario «Menú único» (píldora de vidrio; la elegida con icono y nombre).
- Cocina editorial: registro pr:pjmxktr4ze199, Juan eligió look A «Documental sutil» y pantalla completa con animación
  constante que invita a pasar la hoja.
- Estabilizador DJI Osmo Mobile 3: en Wearables desde el 11-dic-2026 (glosario «Wearables»), solo el principal.
- Joule: glosario «Joule»; hoy vive en Ajustes → Cocina (`alma/cocina.html#joule`).

**Qué no se sabe todavía:** cuál de las tres formas del menú y de Wearables (A · B · C) prefiere Juan; qué filas acepta sacar
de Ajustes y a dónde (ver `aclaraciones.md`).
