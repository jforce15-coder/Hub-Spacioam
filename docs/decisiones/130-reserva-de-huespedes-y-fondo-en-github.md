# 130 · Reserva de huéspedes en el cupo de Google y lo de fondo por GitHub: una sola función decide
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: «no podemos permitir que Alma no conteste a los huéspedes; si estamos al límite, que todo se ejecute por GitHub») · Claude (técnica: cómo)

## Contexto
Juan, 18-dic-2026: «Tenemos que evitar que Google se quede sin cupo, porque quedarse sin cupo significa que Alma no va a
poder contestar los mensajes de los huéspedes. Eso no nos lo podemos permitir. Si ya estamos al límite, mejor que todo se
ejecute por GitHub, que es gratis.»

Los hechos (robot `cupo_top`, 18-dic ~11:00; specs/2026-12-18-cupo-reserva-huespedes/analisis.md): el cupo que se acaba es el
de **llamadas a internet de Apps Script** (UrlFetch por día, de toda la cuenta). En 24 h: **14 697** = 69 % del límite
aprendido el 18-nov (21 249; Workspace dice 100 000, pero Google cortó ahí). Desde el 60 % ya se pausa lo de fondo, y hoy
eso pasa casi todo el día. Lo que más gasta: «promesasRevisar_» (2 880), App Hola (2 219, otra app), el respaldo de la
bandeja (1 293), subir páginas a Cloudflare (~1 000 entre el Hub y las web apps), el webhook y la cola de huéspedes (~1 550).
Hasta hoy **nada** reservaba cupo para huéspedes: la voz, el chat, Epi y Hola podían gastarse lo último.

## Decisión
1. **Una sola función**, `cupoDonde_` (apps-script/cupodonde.js), decide dónde corre cada tarea según el % usado:
   **google** (como siempre) · **github** (un workflow hace las llamadas y le entrega al Hub el resultado por doPost, que no
   gasta este cupo) · **espera**. `cupoPermite_` le pregunta a ella. Reglas: huéspedes siempre en Google; lo que tiene camino
   en GitHub se va a GitHub **desde el 40 %** (antes de la pausa del 60 %) si su workflow dijo que tiene la llave; lo de
   fondo sin camino espera desde el 60 %; lo que Juan pidió, desde el 85 % (Decisión 049).
2. **Reserva de huéspedes**: el **último 6 %** del límite (desde el 94 %) es solo para responder a huéspedes (Hospitable y
   WhatsApp) y entrar. Ahí `uf_` no deja salir nada más, ni una tarea de fondo que corra en el canal «Huéspedes»
   (`CUPO_TAREAS_`). La URL firmada de la voz sigue pasando (esencial, #737). En ese 6 % la voz, el chat y Epi esperan:
   Juan, 18-dic, pone a los huéspedes primero (antes, 1-nov, la voz y el chat no se pausaban nunca).
3. **Lo pesado a GitHub**: subir páginas a Cloudflare KV (el Hub y las web apps) costaba una llamada por archivo. Con el
   cupo en 40 % o más y el secreto `CLOUDFLARE_KV_TOKEN` en GitHub, lo sube GitHub (`.github/cupo_kv.py`, workflows
   «Publicar páginas» y «Publicar web apps») y el Hub solo anota el commit. Sin ese secreto, todo sigue como antes.
4. **Registro de tareas** (`CUPO_TAREAS_`): cada paso de procesarCola dice su clase (huespedes · alma · pedido · fondo). Uno
   de fondo fuera de la pausa pregunta adentro o dice «sin red». Lo revisa `.github/cupo-donde.js`: una función de fondo
   nueva no se puede saltar la función que decide.
5. **Aviso a Juan** (isla, Decisión 117): `cupo_huespedes` pide algo (mirar qué gasta), **uno al día como mucho**, solo si la
   reserva peligra (a 5 puntos o menos, o si a este ritmo se llega hoy).
6. Para medir mejor: «promesasRevisar_» cuenta ahora cada parte con su nombre en «Uso» (escalar, amenidades, repaso, una por mensaje).

## Por qué
Contestar a los huéspedes es lo único que no puede faltar. Una reserva fija que nada más puede usar es la única forma de
garantizarlo con un límite compartido por todas las apps de la cuenta. GitHub Actions ya tiene los archivos y no gasta ese
cupo: mover allí lo que solo copia archivos libera ~1 000 llamadas al día sin cambiar qué se publica.

## Lo que no se toca
- No decidas por nivel fuera de `cupoDonde_` / `cupoPermite_` / `cupoDondeHoy_` (la revisión lo busca).
- No agregues un paso a procesarCola sin su clase en `CUPO_TAREAS_`.
- No saques «huespedes», «whatsapp» ni «login» de `CUPO_HUESPEDES_DEJA_`, ni marques como «huespedes» algo que no responde a huéspedes.
- No escribas la llave de Cloudflare en el repo: va en los secretos de GitHub (`CLOUDFLARE_KV_TOKEN`) y en Ajustes → Llaves.
- Ajustes sin PR (propiedades del script): `CUPO_GITHUB_PCT` (40), `CUPO_RESERVA_HUESPEDES_PCT` (6; 0 la apaga), `CUPO_PAUSAR = 0` (solo cuenta).

## Dónde vive
- `apps-script/cupodonde.js` (cupoDonde_, CUPO_TAREAS_, cupoDondeHoy_, cupoGithubListo_, cupoHuespedesAvisar_)
- `apps-script/cupo.js` (cupoPermite_, cupoReservaFrena_, cupoCalcular_, cupoRobot_)
- `apps-script/publicarkv.js` (publicarKvDonde_, marcar_github, pubWebApi_, pubWebDespachar_) · `apps-script/publicarsolo.js`
- `apps-script/promesas.js` · `apps-script/avisotexto.js` · `apps-script/mensajes.js` · `apps-script/Código.js` (doPost publicar web)
- `.github/cupo_kv.py` · `.github/publicar-paginas.py` · `.github/workflows/publicar-web.yml` · `.github/workflows/publicar-paginas.yml` · `.github/cupo-donde.js`
