# Spec: modo-creador-escena

## Problema
Juan quiere contar escenas (con su familia, sus viajes, sus apartamentos) y hoy la Cámara solo graba. «Cada concepto va por
pasos; el paso 0 nuestro es la Escena» (Juan, 14-dic-2026). Quiere ver la escena dibujada como un storyboard de película antes
de grabar o generar nada, y usar lo que ya grabó: «usamos la referencia de videos que ya tenemos con la historia que queremos
contar».

## Solución
Un cuarto botón en la Cámara, **Creador**, abre el Modo creador. Primero **Tu material** (videos y fotos propios, opcional);
luego Juan describe la escena (voz o texto) y aparece el **Tablero de corcho**: tarjetas clavadas con el dibujo a lápiz al
estilo story sketch (lápiz azul, grafito, grises de marcador, flechas rojas de cámara, nota a mano) o con el cuadro real de su
video. Cada personaje tiene su **hoja** (giro, expresiones, atuendos) que cambia al decirlo, y el storyboard se redibuja
primero. La escena nunca pasa de 2:00.

## Historias de usuario
### H1 · Abrir el Modo creador desde la Cámara (P1)
Como administrador principal, puedo tocar «Creador» junto a Foto · Video · Moments y abrir el Modo creador a pantalla completa.
**Por qué esta prioridad:** sin la puerta no hay nada.
**Prueba sola:** en la app, Cámara → Creador abre la página del Modo creador; la X vuelve a la cámara.
**Escenarios:** 1. **Dado** la cámara en vivo, **cuando** toco Creador, **entonces** se abre el Tablero de corcho con la tira de pasos.

### H2 · Describir una escena y ver su storyboard (P1)
Como administrador principal, puedo decir o escribir una escena y ver sus paneles dibujados a lápiz en el Tablero de corcho.
**Por qué esta prioridad:** es el paso 0.
**Prueba sola:** escribir «un papá y su hija en bici por una calle empedrada; un perro los persigue» arma de 6 a 10 tarjetas.
**Escenarios:** 1. **Dado** el tablero vacío, **cuando** describo, **entonces** cada tarjeta trae SEQ, tiempo, cámara, dibujo y nota.

### H3 · Tu material: usar mis videos y fotos (P1)
Como administrador principal, puedo agregar mis videos y fotos al inicio (del carrete, o las tomas del rollo si vengo de la
Cámara) y la escena usa tramos de ellos donde sirven; lo que falta queda a lápiz «por generar».
**Por qué esta prioridad:** Juan lo pidió el mismo día; cambia cómo se arma toda escena.
**Prueba sola:** con un video agregado, al menos una tarjeta dice «TU VIDEO · 0:04–0:09» con el cuadro real y otra «POR GENERAR».
**Escenarios:** 1. **Dado** un video en Tu material, **cuando** describo, **entonces** los paneles que lo usan muestran su cuadro
y su tramo. 2. **Cuando** digo «este hazlo con mi video de la bici», **entonces** ese panel pasa a propio.

### H4 · La hoja de personaje y los cambios por voz (P1)
Como administrador principal, puedo abrir la hoja de un personaje (giro frente · 3/4 · perfil · espalda, expresiones,
atuendos), girarlo con el dedo y decir «me parece bien, pero con lentes de aviador»: primero se redibujan sus paneles y luego
la hoja.
**Prueba sola:** después del cambio, los lentes salen en cada pose de la hoja y en cada panel donde está.

### H5 · El tope de 2:00 (P1)
Como administrador principal, veo «0:42 / 2:00» con cada toma como segmento; la escena nunca pasa de 2:00 (tomas de 3 a 8 s;
los tramos propios con su duración real) y, si algo sobra, se recorta y me lo dice.
**Prueba sola:** pedir «hazla de 3 minutos» deja 2:00 y un aviso de lo recortado.

### H6 · Los pasos 1 a 5, «pronto» (P3)
Como administrador principal, veo en la tira Tomas · Animación gris · Referencias · Indicación · Video como «pronto»; no hacen nada.

## Requisitos
- **R-01**: Un solo dibujante (js/creador-lapiz.js) convierte el JSON de un panel o de un personaje en su dibujo; nadie más dibuja.
- **R-02**: El mismo JSON da siempre el mismo dibujo; lo que llega mal se rechaza con un mensaje que dice qué hacer.
- **R-03**: Lo que Juan describe lo convierte Claude en JSON (escalera de la IA, prompt en JSON); cada llamada queda en IA_USO.
- **R-04**: Escenas, personajes y fotos clave se guardan privados en el Drive de alma@; nunca en el repo. Los videos completos se quedan en el teléfono.
- **R-05**: Solo el administrador principal.
- **R-06**: Sin servicios de imágenes ni video de pago; sin personajes ni arte de marcas.

## Éxito medible
- **E-01**: Una escena de ~8 paneles cuesta unos centavos de dólar (medido y anotado en el PR).
- **E-02**: La página no se cae en el iPhone ni en el iPad (prueba liviana y capturas a 390×844 y 1180×820).

## Supuestos
- Lo que se dice en un video (su audio) queda para otro pedido: Claude ve las fotos clave y el nombre del archivo.
- Se abre una escena a la vez; la última abierta vuelve al entrar.
