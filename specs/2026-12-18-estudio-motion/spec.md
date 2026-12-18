# Spec: estudio-motion
## Problema
Juan: «Deberíamos de armar esto para cuando tengamos que armar videos, o para cuando tengamos que desarrollar motions o graphics.» Hoy no hay un camino de un texto a un video terminado.
## Solución
Un Guion de video (JSON) entra al Hub y sale un MP4 privado con la voz de Alma, subtítulos, arte por escena y el estilo de Alma, con su gasto anotado y con tope.
## Historias de usuario
### H1 · Una sesión de Claude pide un video (P1)
Como sesión de Claude, puedo pasar un guion al robot y recibir el enlace del video en el Drive de alma@.
**Por qué esta prioridad:** es la forma principal de hacer videos y motions.
**Prueba sola:** robot hacer_video con la plantilla explica-funcion → hacer_video_estado «listo» con enlace.
**Escenarios:** 1. **Dado** un guion válido, **cuando** lo pido, **entonces** el Hub lanza el workflow y en minutos el estado es «listo» con su enlace.
### H2 · Alma pide un video (P2)
Como administrador principal, puedo pedirle a Alma por escrito un video y recibir el enlace en la conversación.
**Por qué esta prioridad:** Juan lo pidió para «cuando tengamos que armar videos».
**Prueba sola:** herramienta hacer_video con un guion → mensaje con el enlace en la conversación.
**Escenarios:** 1. **Dado** que no soy el principal, **cuando** pido un video, **entonces** Alma dice que no.
### H3 · Plantillas listas (P2)
Como sesión, puedo partir de 3 plantillas: reel de apartamento, explicación de una función, logo animado.
**Prueba sola:** cada plantilla pasa la revisión del guion y se renderiza en local.
### H4 · El gasto no se escapa (P1)
Como Juan, sé cuánto cuesta cada video y nunca pasa del tope por video ni del día.
**Prueba sola:** un guion caro no se lanza; un reintento no paga dos veces.
## Requisitos
- **R-01**: Voz con la voz de Alma, sin tocar el agente ni el prompt de voz.
- **R-02**: Subtítulos con el tiempo de cada palabra.
- **R-03**: Arte por una sola puerta, lista para la IA local.
- **R-04**: Nada de contenido en el repo, los PRs ni los issues.
- **R-05**: Motor de render con licencia abierta para uso comercial.
## Éxito medible
- **E-01**: Un video de 15 s, 9:16, sale en menos de 10 min y cuesta menos de US$0,15.
- **E-02**: Cero datos del video en GitHub.
## Supuestos
- La máquina GPU no se construye ahora; el arte usa la Ruta propia.
