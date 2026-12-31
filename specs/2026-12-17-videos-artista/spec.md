# Spec: videos-artista

## Problema
Juan (17-dic-2026): «que puedan producir sus propios videos de esta forma: que desarrollen un concepto, una idea; se puedan
grabar ellos mismos o usar un avatar creado, y tienen que narrar las escenas». Un artista que empieza tiene su música en Jam
Studio y su **Perfil de oficio**, pero no tiene video: una escenografía de verdad cuesta lo que no tiene. Con una cámara
normal en su sala y un mundo hecho por IA alrededor, sí.

## Solución
Un **Video de artista** se arma por pasos, reusando lo que ya hay: el concepto y las escenas narradas caen en el **Tablero de
corcho** del Modo creador; cada **panel** dice si lo graba el artista («Tú») o su avatar («Avatar») y qué **Mundo con IA**
lleva; se graba con la Cámara, la IA pone el mundo, se edita con el editor de **Moments** y queda en su perfil. El artista
entra **desde su perfil a un estudio por pasos** (Juan eligió A · Del perfil al estudio en el banco «Videos de artista»,
25-dic-2026; el 17-dic había elegido B · Tablero primero).

**Qué se reusa y qué es nuevo**

| Paso | Reusa | Nuevo |
|---|---|---|
| Concepto | Escena del Modo creador (voz o texto → JSON, escalera de la IA) | la plantilla «video de canción» (versos, coro, cierre) |
| Narrar | dictado del Modo creador | la narración por panel, con su voz |
| Storyboard | Tablero de corcho y el lápiz (`js/creador-lapiz.js`) | la marca Tú · Avatar y la línea del mundo en cada panel |
| Grabar | Cámara (Creador) y Tu material | la guía del panel en la Cámara |
| Avatar | Hoja de personaje | el avatar propio con consentimiento |
| Mundo con IA | — | el motor de video (pregunta 1) |
| Editar | editor de Moments (tramo, orden) | la canción de Jam Studio como pista |
| Publicar | Perfil de oficio y Logros | el video en el perfil (y, si Juan dice, Puerta a Clubs) |

## Historias de usuario
### H1 · Empezar un video desde mi perfil (P1)
Como artista, puedo tocar «Crea tu video» en mi perfil de Música y empezar un Video de artista con una de mis canciones.
**Por qué esta prioridad:** sin la puerta no hay nada.
**Prueba sola:** en el perfil de Música, «Crea tu video» abre el estudio con la canción elegida.
**Escenarios:** 1. **Dado** mi perfil, **cuando** toco «Crea tu video», **entonces** se abre el primer paso con mis canciones.

### H2 · Contar mi concepto (P1)
Como artista, puedo decir o escribir mi idea («yo tocando en la luna mientras cae arena dorada») y verla como escenas del
largo de mi canción (de 30 s a 2:00).
**Prueba sola:** una idea de una línea arma de 4 a 10 paneles que suman el largo de la canción, sin pasar de 2:00.
**Escenarios:** 1. **Dado** una canción de 0:45, **cuando** cuento la idea, **entonces** los paneles suman 0:45.

### H3 · Narrar cada escena con mi voz (P1)
Como artista, puedo narrar cada escena («aquí entro caminando y la arena empieza a flotar») y el panel se redibuja con lo que
dije.
**Prueba sola:** narrar un panel cambia su dibujo y su nota.
**Escenarios:** 1. **Dado** un panel, **cuando** lo narro, **entonces** su nota dice lo que narré y su dibujo cambia.

### H4 · Grabarme por escena (P1)
Como artista, puedo grabar cada panel marcado «Tú» con la Cámara, con la guía del panel en pantalla (encuadre y segundos), y
la toma queda en ese panel.
**Prueba sola:** grabar el panel 2 deja «TU TOMA · 0:06» en su tarjeta.

### H5 · Usar mi avatar (P2)
Como artista, puedo marcar un panel «Avatar» y que mi avatar (hecho con fotos mías y mi consentimiento) haga esa escena.
**Por qué esta prioridad:** depende de la pregunta 2.
**Prueba sola:** un panel «Avatar» muestra la hoja del avatar y queda «por generar».

### H6 · Poner el mundo con IA (P1)
Como artista, puedo elegir o describir el mundo de cada panel y ver mi toma real al lado de su versión con el Mundo con IA,
antes de aceptarla.
**Prueba sola:** con una toma de 6 s, «Poner el mundo» devuelve la versión con IA y el costo que gastó.
**Escenarios:** 1. **Dado** una toma, **cuando** pido el mundo, **entonces** veo real ↔ IA y puedo aceptar o pedir otra
(una sola otra vez sin costo extra si así se decide).

### H7 · Editar como un Moment (P1)
Como artista, puedo ordenar las tomas, recortarlas y poner un tramo lento con el mismo editor de Moments, con mi canción de
Jam Studio de fondo.
**Prueba sola:** el video final suena con la canción y dura lo que ella.

### H8 · Mi video en mi perfil (P1)
Como artista, veo mi Video de artista en mi perfil de Música y puedo quitarlo.
**Prueba sola:** el video sale en el perfil; al quitarlo, desaparece.

### H9 · Publicar fuera (P3)
Como artista, puedo bajar mi video o compartirlo en un club (Puerta a Clubs). Depende de la pregunta 3.

## Requisitos
- **R-01**: Un solo flujo: el Video de artista es un modo del Modo creador (mismo tablero, mismo lápiz, mismo JSON de escena),
  no una copia.
- **R-02**: El Mundo con IA lo pide solo el Hub (una sola acción), con tope por video y por mes; cada llamada queda en IA_USO
  con su costo. [ACLARAR: motor y quién paga → pregunta 1]
- **R-03**: Solo se genera lo que el artista aceptó en el tablero; nunca se genera solo ni se repite una generación para
  reintentar sin su sí.
- **R-04**: El avatar es solo de la persona misma, con su consentimiento grabado; nunca de otra persona ni de alguien famoso.
  [ACLARAR: cómo se crea → pregunta 2]
- **R-05**: Las tomas, el avatar y los videos son privados del artista (en el Drive del Hub, nunca en el repo); el artista
  los puede borrar.
- **R-06**: El video nunca pasa de 2:00 (el tope del Modo creador) y lleva la marca «hecho con IA» cuando sale del perfil.
- **R-07**: Sin personajes, marcas ni música de otros; la música es la del artista en Jam Studio.
- **R-08**: Necesita cuenta (sesión): Jam Studio sigue sin sesión para tocar (Decisión 065), pero generar cuesta y se cobra a
  alguien.

## Éxito medible
- **E-01**: Un video de 30 a 60 s cuesta lo que dice la tabla de la pregunta 1 (medido en IA_USO y anotado en el PR).
- **E-02**: Un artista arma su primer video (concepto → perfil) en menos de 20 minutos.
- **E-03**: Las páginas no se caen en el iPhone ni en el iPad (prueba liviana y capturas a 390×844 y 1180×820).

## Supuestos
- El video vive en el perfil sin cambiar las pestañas Skills · Herramientas · Logros (Decisión 088): sale como portada del
  perfil y como una tarjeta en Logros. Si Juan quiere una pestaña «Videos», eso cambia la Decisión 088.
- Primero en la app de Alma; la App aparte de Jam Studio lo recibe después, con la misma página.
- La narración se guarda como texto (lo que dijo); el audio de la narración no se guarda.

## Preguntas para Juan (en aclaraciones.md, con la opción recomendada)
1. Qué motor pone el Mundo con IA y quién lo paga.
2. Cómo se crea el avatar y con qué consentimiento.
3. Si el video sale a redes o solo vive en el perfil.
