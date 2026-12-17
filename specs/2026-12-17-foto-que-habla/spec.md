# Spec: foto-que-habla

## Problema
Juan (17-dic-2026): «si la persona no subió un video, si simplemente habló, me gustaría que su imagen de foto de perfil como
que mueva sus labios». En **Clubs**, una **Nota del grupo** de solo voz muestra la cara quieta de quien habla; en una **Sala de
Alma**, quien no prende la cámara es un círculo mudo. Y cada persona tiene una sola foto para todo, cuando quiere «una foto en
música, otra en body skills, otra para negocios».

## Solución
Tres piezas, cada una se prueba sola:
1. **Foto por escenario:** una foto general y, si la persona quiere, una distinta por escenario (Clubs, Música, Body Skills,
   Cocina, Negocio). Se toma con la Cámara, se elige del carrete o se trae de Facebook (pregunta 3). Se guarda por persona y
   por escenario, igual que **Tu estilo** (Decisión 088).
2. **Lectura de la foto:** al poner la foto, el teléfono la lee con Apple Vision (rostro, giro, ojos, boca, manos, figura,
   mascota, texto) y la pone en uno de los **20 estereotipos** (estereotipos.md): Habla · Parcial · Por defecto. Guarda solo
   datos (el tipo y los puntos de la boca y los ojos). La cara no sale del teléfono.
3. **Foto que habla:** cuando suena una nota de solo voz (o alguien habla sin cámara en la Sala), el círculo de esa persona
   mueve la boca con la envolvente y las vocales de lo que dijo, y parpadea. Si la foto no tiene cara que mover, salen los
   **ojos de Alma** hablando con la **Expresión de Alma** que pide lo dicho. Cómo se ve lo elige Juan en el banco (A · B · C);
   con qué motor, la pregunta 2.

**Qué se reusa y qué es nuevo**

| Pieza | Reusa | Nuevo |
|---|---|---|
| Foto por escenario | Tu estilo por módulo (`apps-script/perfiloficio.js`, `PERFIL_ESTILO:<correo>`), Cámara de Alma, selector de fotos | la propiedad `PERFIL_FOTO:<correo>` y la hoja de elegir la foto |
| Traer de Facebook | — | Limited Login de Facebook en la app (solo nombre y foto) |
| Lectura de la foto | — | `FotoHablaReglas.clasificar` (pura, con prueba) y la lectura con Vision |
| Foto que habla en Clubs | `ClubsNota.envolvente` (20 por segundo) y su texto, el bucle único del centro (`ClubsCentroReglas`) | la boca que se mueve (`FotoHablaVista`) |
| Ojos por defecto | ojos de Alma y su Expresión (`ROCA.cara`, RocaAlma en la app) | los ojos dentro del círculo de una persona |
| En la Sala | Sala de Alma (`hub.spacioam.com/sala/`), Reunión | la boca en el navegador con la voz en vivo |

## Historias de usuario
### H1 · Poner mi foto (P1)
Como persona en Clubs, puedo tomarme una foto, elegirla del carrete o traer la de Facebook, y verla en mi círculo.
**Prueba sola:** elegir una foto del carrete la pone en mi círculo de Clubs y en mi Perfil de oficio.

### H2 · Una foto por escenario (P1)
Como persona, puedo poner una foto distinta en Música, Body Skills, Cocina, Negocio o Clubs; donde no puse una, sale la
general.
**Prueba sola:** con una foto en Música y otra general, Música muestra la suya y Body Skills la general.

### H3 · Saber si mi foto puede hablar (P1)
Como persona, al poner mi foto veo en una línea si «Tu foto va a hablar», «Tu foto se mueve, sin labios» o «Hablarán los ojos
de Alma», y puedo cambiarla.
**Prueba sola:** un paisaje dice «Hablarán los ojos de Alma»; una selfie de frente dice «Tu foto va a hablar».

### H4 · Elegir mi cara en una foto de grupo (P2)
Como persona con una foto en grupo, toco mi cara una vez («soy yo») y solo esa se mueve.
**Prueba sola:** en una foto con dos caras, sin marcar sale el por defecto; marcada, habla la marcada.

### H5 · Oír una nota y ver hablar a quien la mandó (P1)
Como miembro de un Grupo privado, al sonar una nota de solo voz veo la foto de quien la mandó moviendo la boca al ritmo de lo
que dice, desde el primer instante.
**Prueba sola:** la nota de ejemplo de 6 s mueve la boca mientras suena y se queda quieta al terminar.

### H6 · Los ojos de Alma cuando no hay cara (P1)
Como miembro, si quien habla tiene un logo, un paisaje o ninguna foto, veo los dos ojos de Alma en su círculo, expresándose
con lo que dice.
**Prueba sola:** una nota de alguien sin foto muestra los ojos de Alma; con «¡qué alegría!» los ojos se ponen en arco.

### H7 · Hablar sin cámara en la Sala (P2)
Como invitado de una Sala de Alma sin cámara, mi foto habla mientras hablo.
**Prueba sola:** con la cámara apagada, hablar mueve la boca de mi foto en la pantalla de los demás.

### H8 · Apagar mi foto que habla (P2)
Como persona, puedo apagar «Mi foto habla»; entonces mi foto se queda quieta y solo se mueve la onda.
**Prueba sola:** apagado, mi nota suena y mi foto no mueve la boca.

### H9 · Versión realista con Créditos (P3)
Como persona, puedo pedir que mis notas se vean con la versión realista, pagada con mis **Créditos**. Espera la pregunta 2.

## Requisitos
- **R-01**: Solo se mueve **tu propia foto** y solo con **lo que tú grabaste**. Nadie puede hacer hablar la foto de otro.
- **R-02**: La Lectura de la foto corre en el teléfono; se guardan datos (tipo y puntos entre 0 y 1), no copias de la cara.
- **R-03**: Ninguna foto ni audio de una persona sale a un servicio de terceros sin que Juan lo haya decidido (pregunta 2).
- **R-04**: Lo que no cumple los mínimos (una cara, de 64 px o más, con buena calidad) va a parcial o al por defecto; nunca se
  ve una cara deformada.
- **R-05**: En fotos con varias caras, solo la marcada «soy yo»; nunca la de un niño por su cuenta.
- **R-06**: Un solo bucle de animación por pantalla (el del centro); con «Reducir movimiento», quieto.
- **R-07**: La foto de Facebook se guarda como copia privada (la dirección de Facebook vence); se borra cuando la persona la
  cambia o cierra su cuenta.
- **R-08**: La Foto que habla está encendida de fábrica para tu propia foto y se apaga en un toque (H8).

## Éxito medible
- **E-01**: La boca empieza a moverse en el mismo cuadro en que empieza a sonar la nota (medido en la prueba del centro).
- **E-02**: La regla `FotoHablaReglas.clasificar` acierta en los 20 estereotipos con sus fotos de prueba dibujadas.
- **E-03**: 0 USD por nota con el camino recomendado (pregunta 2).
- **E-04**: La prueba liviana pasa en 390×844, 1180×820 y 820×1180.

## Supuestos
- Escenarios: Clubs, Música (Jam Studio), Body Skills, Cocina y Negocio; Moments usa la de Clubs. Si falta uno, se agrega.
- Las fotos van al Drive privado del Hub mientras Clubs no tenga su servidor (la pregunta de dónde guardar los grupos sigue en
  specs/2026-12-16-clubs-grupo-privado).
- El texto de cada nota ya viene transcrito del teléfono que la mandó: de ahí salen las vocales que mueven la boca.

## Preguntas para Juan (aclaraciones.md, una a la vez, con la recomendada)
1. Cómo se ve la foto al hablar (banco «Foto que habla»: A · B · C).
2. Con qué motor se mueve la boca.
3. De dónde se trae la foto.
