# Recibir: inicio-widgets
**Pedido tal cual (Juan, 18-dic-2026):** limpiar el inicio de Alma. Quitar la burbuja de pensamiento; arriba de Alma van
widgets (no cuadrados como los de Apple: píldora, círculo, una punta recta y otra redonda) que rotan información: «Escucha
lo que pienso» como CTA, la música, un dibujito de lo que piensa Alma, una notificación, etc. Ese espacio es la pantalla de
Alma en el inicio. La barra de arriba y la de abajo son constantes en todas las pantallas que parten del inicio: al pasar
al chat de voz (o de texto), la de arriba se vuelve el encabezado y la de abajo la píldora del texto, con un morph natural.
La barra de arriba se agranda para ver más o se achica para que no estorbe.
**Dato nuevo (18-dic-2026):** el chat de texto se reemplaza por el diseño C del chat de voz (Decisión 106); el morph lleva
a ese mismo diseño para voz y texto. Lo construye otro agente: este trabajo no toca el código del chat.

**En una frase, con palabras del glosario:** en el **inicio**, la **Pantalla de Alma** (los **Widgets de Alma** que rotan
arriba de la **roca**) reemplaza la nube de **Lo que pienso**, las órbitas y la frase suelta; la **barra de arriba** y la
**barra de abajo** nunca se van: al abrir el **Chat de voz** cambian su contenido (tema y colgar; la píldora para escribir).

**Qué se sabe ya (hechos con su fuente):**
- La barra de arriba es `.ini-arriba` en `alma/inicio.html` (alto `--arr-alto`, crece con `html.arriba-crece`); hoy se
  esconde con `tbo-on`, `tv-on`, `san-ocupada` y en el chat.
- La barra de abajo es `.tb-barra` con SAMenu (`js/sa-nav.js`, Decisión 047); hoy se aparta con `san-ocupada`.
- La nube «Escucha lo que pienso» es `#pob-nube` (Decisión 056, `.github/nube-piensa.js`); la frase de Alma guía es
  `#alma-guia` (Decisión 121); el chat de voz es `js/alma-chatvoz.js` (Decisión 106).
- El público de Alma (neurodivergente, TDAH) pide que nada se mueva solo y tener Modo calma
  (`.agents/brands/alma/product-marketing.md`).

**Niebla (la deciden los prototipos):** forma y composición de los widgets · ritmo y forma de la rotación · cómo es el
morph de las dos barras · tamaños de la barra de arriba · si la rotación empieza pausada.
