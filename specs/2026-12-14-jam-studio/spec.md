# Spec: jam-studio

## Problema
Lo que se crea en Jam Studio se queda en el aparato y no deja nada. Juan quiere que la gente se conecte a tocar, que la sesión
se grabe, se vea en internet y se convierta en Moments, y que lo que gane (la canción, el streaming y lo publicado en redes) se
reparta entre los que tocaron, con Alma quedándose siempre con el 20 % (recibir.md, definicion.md).

## Solución
Tres fases, cada una se prueba sola:
1. **Jam Studio + En vivo privado:** el nombre nuevo (este PR), un En vivo entre cuentas de Alma que se graba por defecto, la
   isla dice «● En vivo · Grabando», la cámara se puede apagar (la sesión sigue con audio) y al terminar salen Moments en cámara
   lenta. Cada sesión deja su **libro**: quién tocó, cuánto tiempo, con qué y qué aceptó al entrar.
2. **Publicar:** al entrar se acepta el acuerdo de reparto; la sesión o sus Moments se publican en las cuentas que Juan elija,
   con su revisión antes.
3. **Dinero:** entra por vía (canción, streaming, redes), se anota en el libro de la sesión y se reparte 80/20; primero la
   canción, con el reparto automático del distribuidor (forma.md, camino C).

## Historias de usuario
1. Como administrador principal, veo «Jam Studio» en el menú de Música y en la página, en vez de «Estudio». (Fase 1, este PR)
2. Como administrador principal, al ponerme En vivo la sesión se graba sola y la isla dice «● En vivo · Grabando». (Fase 1)
3. Como quien toca, antes de entrar leo «esta sesión se graba» y acepto; si no acepto, no entro. (Fase 1)
4. Como quien toca, apago mi cámara y sigo en la sesión con audio. (Fase 1)
5. Como administrador principal, al terminar veo los Moments que salieron de la sesión, con capturas en cámara lenta, y los
   guardo. (Fase 1)
6. Como quien toca, al unirme a una sesión que se puede publicar veo mi parte del reparto (por defecto la propuesta de
   `JamRepartoReglas`, Decisión 152) y la acepto; si alguien la cambia, todos la vuelven a aceptar. (Fase 2)
7. Como administrador principal, elijo qué se publica (la sesión, la canción o los Moments) y dónde, y nada sale sin mi sí.
   (Fase 2)
8. Como quien toca, veo cuánto ganó cada sesión por vía y cuánto me toca, con el 20 % de Alma a la vista. (Fase 3)
9. Como quien toca, cobro mi parte sin que Juan pague a mano. (Fase 3)
10. Como persona que hace música sola en casa, publico mi jam y gano con ella con el mismo 80/20. (Fase 3)

## Fuentes de ingreso (detalle en forma.md; fuentes en investigacion.md)
| Vía | Cómo entra | Reparto |
|---|---|---|
| Canción distribuida | Distribuidor con reparto automático (DistroKid Splits o TuneCore Splits). Spotify paga desde 1 000 reproducciones al año por canción. | Lo hace el distribuidor: Alma 20 % como colaboradora; el 80 % por las partes aceptadas. |
| Streaming de la sesión | Anuncios y suscripciones del canal (YouTube 55 % de anuncios; Twitch 55 % anuncios y 50 % suscripciones), a una sola cuenta. | Si el canal es de Alma, Alma guarda 20 % y paga el 80 % (Stripe Connect, fase 3). |
| Publicaciones en redes | Pago por vistas de la cuenta que publica (Shorts 45 % de un fondo; TikTok y Facebook con mínimos altos). | Igual que el streaming. |

Regla del reparto: vive en `JamRepartoReglas` (`js/jam-reparto-reglas.js`, Decisión 152), con lo que Juan eligió el 14-dic-2026:
por cada ingreso neto, 20 % Alma y 80 % entre quienes tocaron 5 min o más (quien abrió 25 % fijo y siempre lo más; el resto
40 % tiempo + 60 % reacciones; piso 5 %); las partes suman 100 % y valen igual para la composición y la grabación.

## Riesgos
- **Poco dinero al inicio:** los mínimos de Spotify, YouTube, TikTok y Facebook hacen que las primeras jams ganen céntimos.
- **Alma como plataforma de pagos:** cobrar y repartir pide verificar identidad, impuestos y responder por devoluciones
  (Stripe ayuda, no lo quita). Pagos a Guatemala sin confirmar en Stripe.
- **Consentimiento:** grabar por defecto exige aviso y aceptación antes de entrar; publicar la imagen de alguien pide su sí;
  menores de 14 años, el de sus padres (España, AEPD).
- **Música de terceros:** YouTube puede cortar el vivo aunque haya licencia; un cover no se monetiza para nosotros. Jam Studio
  solo con sonidos propios (ya es así: todo se genera en el aparato).
- **Dos derechos:** composición y grabación se reparten por separado; un acuerdo solo de la composición deja la grabación sin
  dueño claro.
- **Compras en el iPhone:** si el fan paga dentro de la app (propinas, entrar a ver), Apple se queda su parte antes del reparto.
- **Lo público se modera:** nada se publica sin el sí de Juan (historia 7); hace falta poder reportar y bajar algo.

## Lo que falta decidir (resuelto por Juan el 14-dic-2026; Decisión 152)
1. ✅ De qué cuentas entra el dinero: de cuentas de Alma, primero la canción.
2. ✅ Sobre qué se calcula el 20 %: sobre lo neto.
3. ✅ Cómo se reparte el 80 %: por algoritmo (Decisión 152).
Siguen esperando a Juan: su sí para abrir la cuenta del distribuidor (costo anual) y la alternativa al 20 % con cuenta propia.

## Rebanadas verticales (cada una: pantalla + Apps Script + hoja, y se prueba sola)
**Fase 1 · Jam Studio + En vivo privado**
- T1 · Nombre: «Jam Studio» en la página, el menú de Música y el glosario (este PR).
- T2 · ✅ Hecho (18-dic-2026, specs/2026-12-18-jam-en-vivo; PeerJS como la Sala en vez de Cloudflare: Decisión 122) · En vivo privado: abrir y cerrar una sesión entre cuentas de Alma (Cloudflare Durable Objects + Realtime), la isla con
  `AlmaIsla.estado` («● En vivo · Grabando»), la hoja de sesiones (id, anfitrión, inicio, fin). Espera la elección del banco
  En vivo (A, B o C) y la respuesta de quién puede entrar.
- T3 · ✅ Hecho (18-dic-2026, specs/2026-12-18-jam-en-vivo; Decisión 122) · Grabar por defecto y consentimiento: aviso al pedir unirse («esta sesión se graba»), aceptar o no entrar; botón para
  apagar la cámara (sigue con audio); la grabación a Drive privado; la hoja guarda quién aceptó y cuándo.
- T4 · (parte 2) Moments de la sesión: recorte automático de los mejores momentos con capturas en cámara lenta; se ven al terminar y se
  guardan en la carpeta privada; la hoja guarda cada Moment con su sesión.
- T5 · (parte 2) Libro de la sesión: quién tocó, cuánto tiempo, con qué instrumento (base del reparto); se ve en la sesión terminada.

**Fase 2 · Publicar**
- T6 · Acuerdo de reparto: al entrar a una sesión publicable, la parte de cada uno (composición y grabación) y aceptar; se
  guarda en el libro; si cambia, todos aceptan de nuevo.
- T7 · Publicar con el sí de Juan: elegir la sesión, la canción o Moments y el destino; se manda a revisión al Centro de mando.
- T8 · Moderación y edad: reportar y bajar lo publicado; la edad mínima que decida Juan antes de tocar en público.

**Fase 3 · Dinero**
- T9 · Canción con reparto del distribuidor: Alma 20 % como colaboradora y el 80 % según el libro (sin pagos propios).
- T10 · ✅ Regla lista (22-dic-2026, Decisión 152: `js/jam-reparto-reglas.js` con lo que Juan eligió; falta el libro de la sesión de T5 y la hoja) · Libro de ingresos: cada ingreso por sesión y vía, con su reparto 80/20 calculado por una sola función con su prueba.
- T11 · Pagos a creadores (Stripe Connect) cuando streaming y redes dejen lo bastante para justificarlo; primero verificar
  países (Guatemala sin confirmar) y el asesor de impuestos.
- T12 · «Lo que ganaste»: cada participante ve sus sesiones, lo que entró por vía, su parte y lo cobrado.
