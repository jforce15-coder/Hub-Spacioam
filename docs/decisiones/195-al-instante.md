# 195 · Al instante: la foto borrosa, la última pantalla, tocar sin esperar y subir mientras escribes
**Estado:** vigente
**Fecha:** 24-dic-2026 · **Quién decidió:** Juan (qué: «Implementemos esto», los 4 trucos con que Instagram se siente inmediata) · Claude (técnica: cómo y hasta dónde)

## Contexto
El Hub y Alma ya tenían la copia de la última vez, la cola sin pérdidas para elegir en las pruebas, el esqueleto y las fotos rápidas.
Faltaba: las fotos del chat y del bento salían de un hueco gris; el registro de proyectos abría vacío; «Ya lo hice» se perdía sin señal y
nadie lo decía; y lo que se elegía con el «+» subía de una vez, pero con el enlace abierto a cualquiera y sin botarse al quitarlo.

## Decisión
Una sola función por truco; una pantalla nueva la usa, no la copia:
1. **La foto borrosa**: el Hub manda con el texto una copia de 16 px de cada foto de Alma (`fotoBorrosaPoner_`, 6 h en caché) y la pantalla
   la pinta con `SAFotos.fundir`: borrosa ya, la de verdad encima con un fundido. Las tres fotos fijas del bento la traen en la página.
2. **La última pantalla**: `SACopia` (su lista cerrada). Se suma el registro de proyectos: solo los números, el tipo y los días.
3. **Tocar sin esperar**: `ALMA.toque` en la pantalla y `toqueUnaVez_` en el Hub. Lista cerrada: «Ya lo hice», «Ya está» (con cola: sin
   señal quedan en el teléfono), y en la bandeja Resuelta, Posponer y Carpeta (directo: sin señal el botón vuelve y lo dice).
4. **Subir mientras escribe**: sube al elegir, **privado**; `adjPublicar_` abre el enlace solo al mandar; `ALMA.subidaDescartar` (la ✕)
   bota esa subida, solo si es de esa persona, de las últimas 24 h y no se mandó.

## Por qué
La persona mide cómo se siente la espera (ds/velocidad.md). Y cada truco tiene su trampa: un dato viejo que parece de ahora, un toque que
se perdió y nadie dijo, uno repetido, o una foto publicada antes de decidirlo. Por eso cada uno tiene una sola puerta que se niega.

## Lo que no se toca
- No sumes a `ALMA.toque` nada que no se pueda deshacer: mensajes a huéspedes o terceros, pagos, borrar, permisos, códigos, decisiones o
  unir un cambio esperan al servidor y dicen la verdad.
- No pases los toques de la bandeja a la cola del teléfono: su clave puede llevar un teléfono, y una «Resuelta» que llega horas después
  taparía un mensaje nuevo del huésped.
- No guardes nombres, preguntas ni mensajes en la copia. Conversaciones y Bandeja no tienen copia a propósito.
- No abras el enlace de un adjunto al subirlo (`adjSubir_`): se abre al mandarlo.
- Un toque que llega tarde sobre un proyecto que ya cambió se rechaza: no contesta una pregunta nueva.
- Las clases `bor-…` del bento van con `!important`: el estilo de la plantilla se parte en los puntos y coma y rompería el dato.

## Dónde vive
- `js/alma-client.js`
- `js/sa-fotos.js`
- `js/sa-chat.js`
- `js/sa-nav.js`
- `index.html`
- `alma/bandeja.html`
- `alma/proyectos.html`
- `apps-script/toque.js`
- `apps-script/fotoborrosa.js`
- `apps-script/adjuntos.js`
- `apps-script/archivosorbita.js`
- `.github/al-instante.js`
