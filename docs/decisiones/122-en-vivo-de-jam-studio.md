# 122 · En vivo de Jam Studio: solo cuentas de Alma, lo abre el principal, PeerJS como la Sala y se graba por la reunión
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan, 14-dic-2026, en dos rondas de banco: la sección se llama **Jam Studio**; el En vivo **graba por defecto** y la isla
dice «● En vivo · Grabando»; hay un botón para apagar la cámara (la sesión sigue con audio y grabando); quien pide unirse
**lee que la sesión se graba**; los demás piden unirse con solo audio o audio y cámara y su instrumento; quien abrió aprueba.
Eligió la forma **C · Escenario** (asientos en un escenario y la tarjeta de pedidos bajo la isla). Quedaba abierta una
rama: quién puede entrar (A solo cuentas de Alma, recomendada; B también por enlace). El 18-dic-2026 Juan pidió construirlo
sin esperar más respuestas (regla «ejecuta y entrega»).

## Decisión
1. **Quién entra: A, solo cuentas de Alma.** Pedir unirse exige la sesión de Alma (`jamVivoUnirseApi_`); sin ella, la
   tarjeta dice que se abra el enlace en la app de Alma. Por enlace sin cuenta (B) queda para después.
   Acciones de los invitados (Decisión 222): `jamVivoUnirse`.
2. **Quién abre: solo el administrador principal** en esta parte (`paraClaudePrincipalSes_`).
3. **Video y audio entre aparatos con PeerJS**, igual que la Sala de Alma (Decisión 060): sin costo ni llaves nuevas.
   Cloudflare Realtime (lo que decía el spec) solo si un día no alcanza.
4. **Tocar juntos:** cada uno manda la salida de su Jam Studio más su micrófono; el tempo y el tono los marca quien abrió y
   a los invitados se les pone candado (`Estudio.candado`). Hasta 4 asientos (`JamVivoReglas.asientos`).
5. **La grabación** es automática (sin botón) y usa la reunión de la Sala (`reunionAbrirApi_` / `reunionGrabar` /
   `reunionGuardar`) al Drive privado de alma@ (su sala lleva «jam-» delante para no confundirla con una reunión de la Sala), por partes de 10 min y trozos de 2 MiB. La hoja privada `ALMA_JAM_VIVO`
   guarda quién pidió, cuándo aceptó que se graba y si entró.
6. **La isla:** Jam Studio no carga la isla por sí sola; el cargador del En vivo trae `js/alma-isla.js` (como la Sala).
7. **Nunca en la App aparte** (Decisión 065): usa la sesión de Alma y Apps Script; `.github/jam-aparte.js` lo revisa.
8. Los **Moments de la sesión** (T4) y el **libro de la sesión** (T5) van en la parte 2, en otro PR.

## Por qué
Solo cuentas de Alma: así sabemos quién aceptó que se graba y nadie de afuera entra con un enlace reenviado. PeerJS ya
está probado en la Sala (reconexión, hielo, iOS) y no suma gasto. La reunión de la Sala ya sube por trozos a Drive con su
llave de un solo uso; repetirla sería tener dos formas de grabar.

## Dónde vive
- `js/jam-vivo.js` (la pantalla, la red y la grabación) y `js/jam-vivo-reglas.js` (asientos, texto de la isla, aviso, pulso).
- `alma/musica-estudio.html` (el botón «●» junto a Voz, la caja del En vivo, el candado del tempo y el tono (ponerCandado) y el cargador fuera de la app aparte).
- `apps-script/jamvivo.js` (hoja ALMA_JAM_VIVO y las 5 acciones) y la reunión de la Sala, apps-script/reunion.js (la grabación).
- Revisiones: `.github/jam-vivo.js` y el punto 6 de `.github/jam-aparte.js`.
- Qué cámara se graba: Decisión 134 (el Director automático).

## Lo que no se toca
- No dejes entrar a nadie sin `acepto === true` ni sin sesión de Alma (lo revisa `.github/jam-vivo.js`).
- No escribas el texto de la isla a mano: sale de `JamVivoReglas.textoIsla` («● En vivo · Grabando», la frase de Juan).
- No cargues el En vivo en la app aparte ni con un `<script src>` fijo.
- No pongas más de 4 asientos con cámara.
