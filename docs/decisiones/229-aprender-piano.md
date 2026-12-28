# 229 · Aprender piano: espera, repite y se proyecta en la pared, con cualquier piano
**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué: que espere si te equivocas, repetir, canciones libres de derechos, proyector con la zona marcada desde el celular o el iPad, cualquier piano) · Claude (técnica: cómo)

## Contexto
«Aprender» era una tarjeta de Música que abría una prueba. Juan quiere aprender canciones ahí mismo, con las notas bajando hacia las teclas,
en el teléfono, en el iPad o proyectadas en la pared arriba del piano.

## Decisión
- **El micrófono es la entrada de siempre.** Sirve con cualquier piano, sin cables. El cable o el Bluetooth (MIDI) es opcional.
- **No se transcribe: se comprueba.** El oído sabe qué nota espera y mira si esa es la que sonó, con un golpe nuevo, contra sus vecinas y
  su octava. Ante la duda no avanza y tampoco acusa un error. «Ya la toqué» deja seguir a mano.
- **El micrófono lo enciende la persona.** Se ve que escucha, no se graba ni sale del aparato, y se suelta al apagarlo, al salir, al esconder
  la página o si hay una llamada con Alma. Pasa por `js/sa-microfono.js`. Con el micrófono abierto, Aprender no suena: se oiría a sí mismo.
- **La pared es la misma clase.** Se dibuja igual y se acomoda con la perspectiva exacta de 4 esquinas. Sirve con la pantalla duplicada (AirPlay
  o cable): se marca mirando la pared. Con segunda pantalla propia, la pared muestra solo la clase y la zona también se marca sobre una foto.
- **La foto se queda en el aparato** y no se guarda; de la Preparación solo se recuerdan números.
- **Dos ambientes, A · Halo y B · Lago**, hechos con código. Empieza Halo, el más oscuro: en la pared lo negro es «sin luz» y las notas mandan.
- **Una canción nueva entra** solo si quien la compuso murió hace más de 100 años, o si es anónima de antes de 1850, y el arreglo es nuestro.

## Por qué
Transcribir un piano cualquiera con un teléfono falla mucho más que comprobar una nota conocida. Y en Modo espera el retraso de AirPlay o del
micrófono no estorba, porque la clase espera a la persona.

## Lo que no se toca
- La sesión de audio de las llamadas: si hay llamada, Aprender espera.
- La app aparte de Jam Studio: ahí Aprender no aparece (su Cáscara solo abre `alma/musica-estudio.html`; Decisión 065).

## Lo que falta comprobar en aparatos
Se midió con un piano sintético, no con pianos reales; tampoco con un proyector ni con AirPlay. Una octava repetida dentro de un acorde
(Do3 con Do4) no se distingue por micrófono: si la de abajo sonó, se da por buena.

## Dónde vive
- `alma/musica-aprender.html`, `js/aprender.js`, `js/aprender-escena.js`, `js/aprender-reglas.js`, `js/aprender-canciones.js`, `js/aprender-oido.js`. Lo
  cuidan `.github/aprender-reglas.js` y `.github/aprender-oido.js`.
