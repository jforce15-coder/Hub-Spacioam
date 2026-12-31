# Spec: sonidos-de-alma
## Problema
Juan quiere que Alma suene a Alma en los momentos importantes: «este efecto para nuestro sonido cuando inicia una llamada y
cuando finaliza», y que la isla, la barra de arriba y la barra de abajo tengan cada una su sonido, «pesos distintos,
materiales distintos… minimalistas, no intrusivos, sutiles… sólo para algunos momentos importantes» (18-dic-2026).

## Solución
Una sola familia de **Sonidos de Alma** (la que Juan elija en el banco A · B · C), sintetizada por nosotros a partir de la
idea del video (campana con parciales de campana, entrada con un deslizamiento corto y un vaivén que se acelera solo al
empezar y se frena al terminar). Cada pieza suena a su material: la isla a **goma** (gelatina negra: tono redondo que se
estira y tiembla como resorte), la barra de arriba a **gota** (líquido duro: un tono que sube o baja de golpe), la barra de
abajo a **vidrio** (dos tintineos cortos) y el botón clave a **piedra** (un golpecito con una campanita). Abrir sube de
tono; cerrar baja y es más corto y más bajo.

## Mapa de momentos
Suenan solo estos nueve. Lo que no está aquí no suena.

| Momento | Sonido | Peso (volumen bajo la llamada) |
|---|---|---|
| Inicio de la llamada con Alma (roca, «Alma», anillo, botón del caminante) | campana que sube, vaivén que se acelera | el más fuerte (pico −9 a −12 dBFS) |
| Fin de la llamada (colgar, sueño del Modo calle) | campana que baja, vaivén que se frena | unos 5 dB menos que el inicio |
| La isla se abre (un aviso que crece, la tarjeta que baja) | goma que se estira hacia arriba | −10 dB |
| La isla se cierra (vuelve a ser la barrita) | goma que se recoge hacia abajo | −12 dB |
| La barra de arriba crece (la Tarjeta de la hora se abre) | gota que sube | −15 dB |
| La barra de arriba se encoge | gota que baja | −17 dB |
| La barra de abajo se abre (el menú se despliega o vuelve tras apartarse) | dos tintineos de vidrio que suben | −16 dB |
| La barra de abajo se cierra o se aparta | dos tintineos que bajan | −16 dB |
| Botón clave: confirmar algo que no se deshace (Elegir, Unir, Mandar, Aprobar) | piedra con campanita | −15 dB |

**No suenan (a propósito):** cambiar de pestaña en la barra de abajo (la píldora viaja en silencio), desplazar, escribir,
cada botón común, la apertura del inicio (la caída de los botones), el Gesto de la roca, el Aviso del halo, el Invitado del
mes, los avisos de Notificaciones (ya tienen su sonido de iOS) y todo lo que pasa con la app al fondo.

**Reglas de calma:**
- Nunca dos sonidos de barra encimados: si otro sonó hace menos de 0,25 s, el nuevo calla; el mismo sonido no se repite en
  2,5 s (como hoy `VozNativa.sonido`).
- **Modo calma:** solo el inicio y el fin de la llamada, a la mitad del volumen.
- **Modo conferencia** (y una reunión en la Sala): no suena ninguno de la isla ni de las barras; el inicio y el fin de
  la llamada siguen como hoy (Decisión 158).
- **Modo silencio del iPhone:** los sonidos de la isla y las barras lo respetan (sesión de audio «ambient»); el inicio y el
  fin de la llamada suenan dentro del audio de la llamada, como hoy.
- **Reducir movimiento** no los apaga (son sonido, no movimiento); **Solo texto** (`SoloTextoReglas`) sí.

## Historias de usuario
### H1 · La llamada empieza y termina con la campana nueva (P1)
Como administrador principal, oigo la campana nueva al empezar a hablar con Alma y la que baja al colgar.
**Por qué esta prioridad:** es lo que Juan pidió primero («lo principal»).
**Prueba sola:** tocar la roca, hablar, colgar.
**Escenarios:** 1. **Dado** la app abierta, **cuando** toco la roca, **entonces** suena el inicio una sola vez antes de que
Alma escuche. 2. **Dado** una llamada, **cuando** cuelgo, **entonces** suena el fin, más bajo que el inicio.

### H2 · La isla suena a goma (P2)
Como administrador principal, oigo un sonido redondo y bajito cuando la isla crece con un aviso y otro cuando vuelve a ser la
barrita.
**Prueba sola:** un aviso de prueba en la isla.
**Escenarios:** 1. **Dado** la isla en reposo, **cuando** llega un aviso, **entonces** suena la goma que sube; al irse, la
que baja. 2. **Dado** Modo calma, **cuando** llega un aviso, **entonces** no suena.

### H3 · La barra de arriba suena a gota (P2)
Como administrador principal, oigo una gota al abrir la Tarjeta de la hora y otra al cerrarla.
**Prueba sola:** tocar la hora en el inicio.

### H4 · La barra de abajo suena a vidrio (P3)
Como administrador principal, oigo un tintineo cuando la barra de abajo se despliega o vuelve, y nada al cambiar de pestaña.
**Prueba sola:** desplegar la barra y tocar sus pestañas.

### H5 · El botón clave suena a piedra (P3)
Como administrador principal, oigo un golpecito cuando confirmo algo que no se deshace.
**Prueba sola:** tocar Elegir en una prueba.

## Requisitos
- **R-01**: Cada momento del mapa tiene un solo sonido y una sola puerta (una función en la app y una en el Hub); nadie toca
  un sonido suelto.
- **R-02**: Los sonidos de barra duran menos de 0,3 s y quedan de 10 a 17 dB por debajo del inicio de la llamada.
- **R-03**: Se respetan Modo calma, Modo conferencia, Solo texto y el modo silencio como dice el mapa.
- **R-04**: Ningún audio sale de un video ni de ElevenLabs: todo se sintetiza aquí.
- **R-05**: Familia B · Cristal (más aire, más corta), elegida por Juan en su banco el 30-dic-2026 (antes, C · Madera tibia). Los archivos los hace
  `tools/sonidos-de-alma.py` (Decisión 158).

## Éxito medible
- **E-01**: Juan elige una familia en el banco y, en la app, oye los nueve momentos sin que ninguno le parezca molesto.
- **E-02**: En una llamada de 10 minutos con uso normal suenan, como mucho, el inicio, el fin y unos pocos de barra.

## Supuestos
- El botón clave son los que confirman algo que no se deshace; si Juan quiere otros, se agregan al mapa.
- La familia elegida reemplaza `alma-inicio.wav` y `alma-fin.wav`; `alma-trabaja.wav` (el sonido mientras piensa) no cambia.
