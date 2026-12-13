# Spec: navegador-enfoque
## Problema
«me metí a ver cuál de los 4 fantásticos estaba trabado y se había quedado en la pantalla del login, pero no me daban ningún hint ni nada que me dijera qué necesitaba de mí» (Juan, 13-dic-2026).
## Historias de usuario
1. (P1) Como Juan, veo en la píldora de Safari qué hace el Navegador («tocando «Reservar»», «listo, esperando un encargo»). Prueba: mandar un paso y mirar la píldora.
2. (P1) Como Juan, cuando le toca a Juan, la píldora y la tarjeta de Los 4 dicen qué necesito en una frase con verbo («Te toca: inicia sesión en airbnb.com»). Prueba: abrir una página de entrar.
3. (P1) Como Juan, en una página de entrar la pestaña esconde avisos, cookies y chats, toca «Iniciar sesión» si hace falta y deja el cursor en el primer campo, sin escribir nada. Prueba: página de ejemplo con cookies y chat.
4. (P1) Como Juan, en el pago la pestaña deja el pago a la vista y nunca paga. Prueba: checkout de ejemplo.
5. (P2) Como agente, subo fotos de los dos CDN de Higgsfield y cambio un trozo de texto en un editor rico de modo que se guarde.
6. (P2) Como Alma, cuento como conectado el Safari del iPad o del iPhone.
7. (P2) Como Juan, varias ventanas de Safari trabajan a la vez sin robarse las órdenes.
8. (P1) Zoom al área (Juan, 13-dic-2026: «cuando necesitamos una acción del usuario, tenemos que hacer zoom en el área donde queremos que el usuario se enfoque […] y luego de eso tenemos que hacer zoom out»). Como Juan, en cualquier pestaña del Navegador (Safari del iPad o del iPhone, la pestaña de agente de la app) la página hace zoom al área de la acción: el formulario de entrar, la parte del pago, el botón que tengo que presionar o el permiso que reviso; lo demás queda atenuado. Cuando termino (el formulario se fue, la página cambió, el paso desapareció o toqué el botón), zoom de vuelta a la página completa. Con varias pantallas a la vez (el mosaico de la app, la mesa de trabajo del Hub), solo la que me necesita hace zoom; las demás siguen como están. Prueba: páginas de ejemplo de entrar, pago, botón y permiso en 390 × 844 y 1180 × 820 (antes · zoom · después).
## Éxito
- La frase es la misma en Safari, en la app y en el Hub.
- La detección y la limpieza viven en un solo lugar y hay una revisión que impide copiarlas.
- Nunca se escribe una contraseña, un código ni una tarjeta, ni se paga.
- El zoom no rompe los toques (tocar el campo agrandado pone el cursor en él) ni el transform de la página, y respeta «reducir movimiento».
## Zoom al área: lo que decidió Claude (niebla, con criterio)
- **Cuánto**: que el área llene la pantalla con aire alrededor (6 % del lado corto, al menos 16 px), sin pasar de 2,4 veces ni de letras de 28 px (lo legible); si no gana al menos un 12 % (en el iPhone el formulario ya suele llenar el ancho), no se mueve: solo se centra y se atenúa lo demás. El área no se mete debajo de la píldora «Te toca» (sube arriba). `EnfoqueReglas.encuadre` en Swift y `encuadre` en el JS, iguales (prueba en JavaScriptCore).
- **Cómo se mueve**: CSS `scale` y `translate` sobre la capa del área (su diálogo fijo o el body), que no pisan el `transform` de la página; nada de recargas. Entra con el resorte «levantar» (0,4 s · 0,85) y vuelve con «soltar» (0,55 s · 0,8) de la roca (ds/tokens/roca.json, RocaTokens.Resortes); un solo bucle que se apaga al quedarse quieto; con «reducir movimiento», directo.
- **Con el velo A Atenuar**: zoom + atenuar a la vez; el recorte del velo sigue al área mientras crece. Al terminar, el velo se apaga y el zoom vuelve; lo escondido (cookies, chats, cabeceras fijas) reaparece cuando la página ya está quieta.
- **Botón**: el agente lo pide con `pedir` (en Safari, `nav_enfocar`); el área es el botón con lo que lo rodea (hasta un cuarto de la pantalla). Nunca lo toca: al tocarlo Juan, zoom de vuelta.
- **Mosaico de la app**: la tarjeta que necesita a Juan hace zoom sin poner el cursor ni tocar nada (`soloVer`: el teclado no sale en una tarjeta). **Mesa de trabajo del Hub**: no hay foto de la página (de una pantalla privada no sale nada), así que la pantalla del navegador que necesita a Juan crece y adentro se agranda un esquema de su área (entrar · pago · permiso · botón) con la frase; las demás siguen ahí.
## [ACLARAR]
- Cómo se ve el enfoque y la píldora: banco A · B · C (decisión visual de Juan).
