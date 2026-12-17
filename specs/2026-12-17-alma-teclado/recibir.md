# Recibir: alma-teclado
**Pedido tal cual:** «Me gustaría que Alma esté presente cuando estoy con el iPad y conecto el teclado (como laptop). Una de
las teclas para que Alma responda por mí. Otra: yo dicto. Otro comando: corrige o mejora lo que ya está escrito. Y otro
comando de búsqueda o de instrucciones dentro de la plataforma que se está usando. Debería poder estar en una app cualquiera,
y si tengo que escribir un texto presionar un comando y decir la idea, después mejorarlo con Alma. Una vez mejorado, ponerle
a Alma un comando: ok, listo, envía esto y llévame a la página tal. Y Alma ejecuta y navega en las aplicaciones.»
(Juan, 17-dic-2026, chat de la sesión, con un video de TikTok de la app de escritorio de Claude en la Mac).
**En una frase, con palabras del glosario:** en el **Modo escritorio** del iPad (con teclado físico), que Alma ayude a
escribir en cualquier app con cinco comandos: **Responde**, **Dicta**, **Mejora**, **Pide** (instrucción o búsqueda en la app
que está abierta) y **Envía y llévame**.
**Para quién es y qué le pasa hoy:** Juan, administrador principal, cuando usa el iPad como computadora. Hoy Alma solo
escribe y navega dentro de su app (Navegador de Alma, **Navegación por voz**); en otras apps no está.
**Qué se sabe ya (hechos con su fuente):**
- La app ya sabe si hay teclado físico (alma-app `Alma/Teclado.swift`, `Alma/TecladoReglas.swift`) y la página pasa al
  **Modo escritorio** (`js/alma-escritorio.js`, Decisión 030).
- Siri y Atajos ya le hablan a Alma: «Pregúntale a Alma», «Mándale a Alma» y otros (alma-app `Alma/IntentsAlma.swift`,
  `AtajosDeAlma`).
- Dentro de su navegador Alma lee, marca y toca páginas (alma-app `Alma/ManosAlma.swift`, `Alma/NavegadorVoz.swift`;
  Decisión 084), y lo que envía o paga lo marca pero no lo toca.
- Controlar otras apps de un escritorio quedó para la Mac con Freefall y el **Puente de escritorio** (Decisión 085), que
  todavía no existe.
- El video: un atajo dicta y escribe por ti en casi cualquier app; otro redacta la respuesta en tu tono (dicho en el video;
  sin fuente de Anthropic, ver investigacion.md).
**Qué no se sabe todavía:** si una extensión de teclado se ve y funciona en el iPad de Juan con el teclado puesto (hay
reportes en los dos sentidos); con qué camino quiere empezar Juan (la prueba «Alma en el teclado»).
