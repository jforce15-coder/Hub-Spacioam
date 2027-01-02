# Spec: creador-hojas-animacion
## Problema
En el Modo creador los personajes cambian de una imagen a otra porque ninguna hoja manda, el Movie still es solo texto y entre un still y el siguiente no hay nada: no se sabe qué pasa, cómo se mueve la cámara ni cuánto dura.
## Solución
Tres pasos con una sola regla: **el lápiz es gratis; el color se hace solo con un botón que dice su precio, y ese botón es el sí**. 1) **Hoja de personaje** completa, que se aprueba y queda fija como única referencia. 2) **Tablero de Movie stills**, donde cada panel pasa a su still con los personajes de su hoja. 3) **Animación**: cada hueco entre dos stills tiene su ficha y termina en un video corto que empieza en un still y acaba en el otro. Juan elige cómo se recorre (A · Pasos, B · Tira, C · Cine) antes de construir.
## Historias de usuario
### H1 · Elegir mirando (P1)
Como administrador principal, puedo hacer la misma historia de 30 segundos de tres formas y elegir una.
**Por qué esta prioridad:** lo visual se decide mirando; de esto sale la pantalla.
**Prueba sola:** el banco «De hoja a película» abre en una sola pantalla y A, B y C se recorren de punta a punta.
**Escenarios:** 1. **Dado** el banco abierto, **cuando** toco B o C, **entonces** sigo en la misma historia y con lo ya hecho.
### H2 · La hoja que manda (P1)
Como administrador principal, puedo ver a cada personaje completo (datos, colores, 6 vistas, 12 expresiones y de 6 a 8 acciones con sus objetos), aprobarlo y que quede fijo.
**Por qué esta prioridad:** sin una sola verdad, cada still inventa otro personaje.
**Prueba sola:** se aprueba una hoja, se cierra el creador, se abre otra escena y la hoja sigue ahí para usarla.
**Escenarios:** 1. **Dado** una hoja aprobada, **cuando** digo «ponle lentes», **entonces** la veo con lentes en lápiz en todas sus poses, y al hacerla se marcan solo los stills donde sale. 2. **Dado** una hoja sin aprobar, **cuando** quiero pasar a los stills, **entonces** me pide aprobarla.
### H3 · Del boceto al still (P1)
Como administrador principal, puedo ver el tablero con el número, el segundo, el plano y la cámara, la acción y los efectos de cada still, y rehacer uno sin tocar los demás.
**Por qué esta prioridad:** es la película en imágenes; de aquí sale la animación.
**Prueba sola:** con la hoja aprobada se hace un still y el personaje sale con la ropa y los colores de su hoja.
**Escenarios:** 1. **Dado** el tablero en lápiz, **cuando** toco «Pasar los 8 a still · US$0,40», **entonces** se hacen esos 8. 2. **Dado** un still listo, **cuando** pido «que mire al otro lado», **entonces** ese vuelve a lápiz con el cambio y los demás no se tocan.
### H4 · Lo que pasa en medio (P2)
Como administrador principal, puedo ver qué pasa entre un still y el siguiente (qué pasa, cámara, duración, paso y sonido), cambiarlo hablando y animarlo.
**Por qué esta prioridad:** necesita los stills hechos.
**Prueba sola:** en un hueco se cambia la duración y el sonido, se ve corrido y se anima solo ese.
**Escenarios:** 1. **Dado** dos stills seguidos, **cuando** la ropa, el lado o la luz cambian sin razón, **entonces** el hueco lo avisa y ofrece cómo arreglarlo, con su precio. 2. **Dado** un hueco animado, **cuando** cambia uno de sus stills, **entonces** queda marcado para rehacer.
### H5 · Verla antes de pagar (P1)
Como administrador principal, puedo ver la historia corrida con sus tiempos y su cámara, gratis, antes de animar.
**Por qué esta prioridad:** el gasto grande está en los huecos.
**Prueba sola:** «Ver corrido» muestra los stills en orden sin llamar a ningún servicio de pago.
**Escenarios:** 1. **Dado** los stills hechos, **cuando** toco «Ver corrido», **entonces** pasan con su movimiento de cámara y su paso, y no se cobra nada.
## Requisitos
- **R-01** Una sola hoja por personaje, guardada aparte de la escena en el Drive privado del creador, con su versión y su aprobación. Las escenas guardan su id y su versión, no una copia.
- **R-02** Todo still se genera con las láminas de la hoja aprobada como imágenes de referencia (generarImagen_, hasta 4). Sin hoja aprobada, el servidor se niega.
- **R-03** Cada still guarda con qué versión de la hoja se hizo. Si la hoja cambia, queda marcado «Lleva la hoja anterior» solo si ese personaje sale en él.
- **R-04** Un cambio por voz se aplica primero en lápiz y nunca gasta.
- **R-05** Nada se genera sin un toque en un botón que dice el precio. El servidor vuelve a calcularlo y se niega si no coincide o si, con un margen para lo que Google piense, no cabe en el tope del mes.
- **R-06** El hueco guarda: qué pasa, cámara, segundos, paso (sigue sin corte, corte, encadenado, por negro), sonido y la firma de sus dos stills.
- **R-07** generarVideo_ suma el primer y el último cuadro. El clip sale de 5 s y se ajusta a los segundos del hueco.
- **R-08** El salto se calcula de los datos de la ficha (ropa, lado al que va y luz), sin pagar.
- **R-09** Una sola cosa por pantalla en el teléfono, toques de 44 px y «reducir movimiento» quieto.
- **R-10** Ningún personaje, nombre ni imagen de otra persona entra al repo ni a los prompts.
## Rebanadas para construir (después de que Juan elija)
1. **T1 · Hoja completa y aprobada:** la hoja a lápiz con todas sus partes, su aprobación y su lugar propio; las escenas la usan.
2. **T2 · Still con la hoja:** un still de verdad desde su panel y la hoja, con su precio y su marca de versión.
3. **T3 · Tablero y ver corrido:** el tablero, rehacer solo los viejos y la vista barata.
4. **T4 · El hueco:** la ficha, el aviso del salto y el video entre dos stills.
5. **T5 · Sonido y archivo final:** el sonido de cada hueco y la historia en un solo video.
## Costo (31-dic-2026)
| Qué | Cuánto | De dónde sale |
|---|---|---|
| Hoja de personaje | US$0: a lápiz (a color serían US$0,20; se hace solo si el primer still de verdad no sale igual a su hoja, E-01) | se dibuja en el aparato |
| Still | US$0,08 como mucho calculado, con 1 o 2 personajes | US$0,0504 la imagen en 2K, más lo que Google cobra por leer y pensar (página de precios de la API de Gemini, 1-ene-2027); se cuenta lo que costó de verdad |
| Hueco | US$0,18 (5 s en 720p) | US$0,036 por segundo, wan2.2-kf2v-flash, página de precios de Model Studio |
| **Historia de 30 s** (2 hojas, 8 stills, 7 huecos) | **US$1,87**; con repeticiones, unos US$2,80 | la suma |
| La misma con motor de cine | unos US$14 | 35 créditos por hueco en el estimador de Higgsfield, a US$0,053 |

El sonido no está en la suma: el video de ese motor sale mudo.
## Éxito medible
- **E-01** En una historia de 8 stills, la ropa, los colores y los accesorios de cada personaje coinciden con su hoja en los 8.
- **E-02** Cambiar un solo still no vuelve a generar ningún otro (0 llamadas de más).
- **E-03** El precio del botón y lo que se cobra son iguales.
- **E-04** Pasar de la escena contada a verla corrida en lápiz cuesta US$0.
## Supuestos
- Un hueco dura de 3 a 6 segundos. Uno de más de 5 se completa sosteniendo el último cuadro.
- La hoja se hace en 4 láminas (giro, expresiones, acciones y datos) porque son las que caben como referencia.
- El prototipo es desechable: vive en su rama y no se une.
