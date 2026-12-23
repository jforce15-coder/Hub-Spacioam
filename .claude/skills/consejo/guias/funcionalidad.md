# Guía · Funcionalidad
Que haga exactamente lo pedido, completo, y que aguante los casos raros.

1. **Cada cosa que Juan pidió, hecha o dicha.** Pasa su frase a una lista y márcala al terminar; nada de más que nadie pidió.
   Bien: «3 de 4 listas; falta el iPad, por esto». Mal: «listo», con una parte sin hacer.
   Pieza: `kits/fases/tareas.md` y «Contra el pedido» de `.claude/skills/verify/SKILL.md`.
2. **«Listo», «guardado» o «enviado» solo con la prueba en la mano.** El texto sale del estado real, nunca de haberlo pedido.
   Bien: «Sale en 2 minutos» mientras espera. Mal: «Guardada», cuando solo se guardó el enlace.
   Pieza: `apps-script/envioverdad.js`, `docs/decisiones/155-el-progreso-dice-la-verdad.md`. Visto en: #1949, #2018, #2037 y alma-app #440.
3. **Todo fallo dice qué pasó y qué hacer, y no pierde lo escrito.** Un rechazo pasajero se reintenta; solo uno definitivo suelta.
   Bien: se guarda primero en el aparato y sale al volver la red. Mal: un catch vacío, o borrar la nota porque el Hub dijo 429.
   Pieza: `ALMA.cola` (`js/alma-client.js`). Visto en: #1922, #1950, #2014, #2018, #2025.
4. **Dos toques, dos pestañas o una respuesta tarde no pisan lo nuevo.** Cada pedido lleva su id; lo viejo que llega después se ignora.
   Bien: los toques seguidos hacen cola y manda el último. Mal: la respuesta de A borra la elección B.
   Pieza: `conCandado_` (`apps-script/candado.js`) y el `cid` de la Decisión 137. Visto en: #1906, #1922, #1935, #2015, #2016, #2021.
5. **Irse y volver.** Prueba con la app cerrada, en segundo plano, pantalla bloqueada y de regreso con «atrás».
   Bien: al volver pide lo fresco y sigue donde iba. Mal: la isla queda invisible porque la página volvió del caché.
   Pieza: `pageshow` y `alma:volver-inicio` (`js/sa-nav.js`). Visto en: #1904, #1905, #1923, #1926, #2021.
6. **Lo que reconoce frases se prueba con lo que NO debe reconocer.** Igual número de casos de «sí» y de «no», con frases reales.
   Bien: «busca y tramita» cuenta y «¿cómo va el trámite?» no. Mal: solo probar las frases del pedido.
   Pieza: un caso por frase, como `.github/envio-confirma.js`. Visto en: #1942, #1949, #1952, #1954, #2014.
7. **Prueba lo raro antes que lo normal.** Vacío, sin red, texto largo, varios a la vez, dos monedas, sin sesión, otro rol.
   Bien: con dos límites distintos, el texto habla en la moneda más usada. Mal: probar solo con un dato bonito.
   Pieza: los dobles de `.github/` (sin red ni datos reales).
8. **A nadie de fuera le sale nada sin el sí de Juan a ese texto exacto.** Una pregunta o un pedido de estado no es un sí.
   Bien: queda el borrador con su botón. Mal: «¿qué pasó con Ana?» que dispara un mensaje.
   Pieza: `envioFreno_` (`apps-script/envioconfirma.js`).
