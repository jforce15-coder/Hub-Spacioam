# 133 · Reserva de cupo para huéspedes y lo de fondo por GitHub: una sola función decide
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
Hasta hoy **nada** reservaba cupo para huéspedes: lo de fondo y lo pedido podían gastarse lo último.

## Decisión
1. **Una sola función**, `cupoDonde_` (apps-script/cupodonde.js), decide dónde corre cada tarea según el % usado:
   **google** (como siempre) · **github** (un workflow hace las llamadas y le entrega al Hub el resultado por doPost, que no
   gasta este cupo) · **espera**. `cupoPermite_` siempre le pregunta a ella. Reglas: huéspedes, la voz y el chat siempre en
   Google; lo que tiene camino en GitHub se va a GitHub **desde el 40 %** (antes de la pausa del 60 %) si GitHub está listo;
   lo de fondo sin camino espera desde el 60 %; lo que Juan pidió, desde el 85 % (Decisión 049).
2. **Reserva de cupo para huéspedes**: desde el **94 %** (el último 6 % del límite) esperan **lo de fondo, lo pedido y el
   Modo inicio**, también una tarea de fondo que corra en el canal «Huéspedes» (`CUPO_TAREAS_`). Siguen: huéspedes, WhatsApp,
   entrar y todo lo que ya estaba protegido (la voz, el chat, Epi, Hola, la lectura de las otras apps y la limpieza: las
   decisiones del 1-nov, `CUPO_NUNCA_`, `CUPO_RESERVA_SIEMPRE_` y #836 siguen en pie). El respaldo de la bandeja corre la mitad
   de seguido. Queda la escalera: 90 % entrar · 94 % huéspedes · 97 % la voz (donde también se para el respaldo).
   Pausar también la voz o el chat en ese 6 % sería otra decisión: Juan la puede pedir (pregunta abierta, no decidida).
   Esto **reduce mucho** el riesgo, pero no lo deja garantizado: Hola y las otras apps comparten el cupo y todavía no frenan
   solas. Desde esta versión el Hub les manda en cada lectura `{ nivel, pct, reserva_huespedes }` (`__cupo`); que Hola lo use
   es otra tarea (spec, T7).
3. **Lo pesado a GitHub**: subir páginas a Cloudflare KV (el Hub y las web apps) costaba una llamada por archivo. Con el
   cupo en 40 % o más y el secreto `CLOUDFLARE_KV_TOKEN` en GitHub, lo sube GitHub (`.github/cupo_kv.py`, workflows
   «Publicar páginas» y «Publicar web apps») y el Hub solo anota el commit. GitHub **solo cuenta como listo tras una subida
   que salió bien** (2 h); si falla (o Cloudflare dice 401/403) se lo dice al Hub, que vuelve a subir, y a los 2 fallos
   seguidos avisa a Juan (diciendo si mientras tanto las sube el Hub o esperan). Cada camino lleva su estado (`kv_hub` las
   páginas, `kv_web` las web apps, con fallos por app); el «listo» de las web apps se da solo al final de una corrida sin
   fallos. Con nada que subir, la llave se le pregunta a Cloudflare antes de dar el «listo». `pubSoloWeb_` vuelve a
   preguntar a `cupoDonde_` sin GitHub si la última subida buena de las web apps tiene más de 1 h: sube Google solo si dice
   «google» (en la reserva, espera). Sin ese secreto, todo sigue como antes.
   La llave de Cloudflare vive en **dos lugares**: Ajustes → Llaves del Hub y el secreto de GitHub. Si se cambia, se cambia
   en los dos. En los workflows va solo en el paso que la usa, que corre el script de `main` con un commit que ya está en `main`.
4. **Registro de tareas** (`CUPO_TAREAS_`): cada paso de procesarCola dice su clase (huespedes · alma · pedido · fondo). Uno
   de fondo fuera de la pausa pregunta adentro o dice «sin red». Lo revisa `.github/cupo-donde.js`: una función de fondo
   nueva no se puede saltar la función que decide.
5. **Aviso a Juan** (isla, Decisión 117, nivel 2): `cupo_huespedes` pide algo (mirar qué gasta), **uno al día como mucho**,
   solo si la reserva peligra (a 5 puntos o menos, o si a este ritmo se llega hoy). Sale de un solo lugar
   (`cupoAvisarSiToca_`) y el día se marca solo si salió. «Uso» y `cupo_top` dicen «a este ritmo la reserva dura X h».
6. Para medir mejor: «promesasRevisar_» cuenta ahora cada parte con su nombre en «Uso» (escalar, amenidades, repaso, una por
   mensaje). Escalar promesas a huéspedes (`promesasEscalar_`) es de clase huéspedes.
7. **Primera parte**: `promesasRevisar_` (el que más gasta) y el respaldo de la bandeja siguen en Google; bajarlos es la
   tarea T5 y T6 del spec.

## Por qué
Contestar a los huéspedes es lo único que no puede faltar. Una reserva fija donde lo que puede esperar se para deja el
último pedazo del cupo para huéspedes, la voz y entrar; con un límite que comparten todas las apps de la cuenta, falta que
las otras apps también frenen (Hola, T7) para acercarse a garantizarlo. GitHub Actions ya tiene los archivos y no gasta ese
cupo: mover allí lo que solo copia archivos libera ~1 000 llamadas al día sin cambiar qué se publica.

## Lo que no se toca
- No decidas por nivel fuera de `cupoDonde_` / `cupoPermite_` / `cupoDondeHoy_` (la revisión lo busca).
- No agregues un paso a procesarCola sin su clase en `CUPO_TAREAS_`.
- No saques nada de `CUPO_HUESPEDES_DEJA_` (huéspedes, WhatsApp, entrar y todo `CUPO_VOZ_DEJA_` y `CUPO_NUNCA_`; el check lo
  compara), ni marques como «huespedes» algo que no responde a huéspedes.
- No repitas la cuenta de la reserva (`100 - …`) ni compares `.nivel` suelto fuera de cupo.js y cupodonde.js: usa
  `cupoEnReservaHuespedes_`, `cupoPermite_`, `cupoDondeHoy_` o `cupoEsAgotado_` (el check lo busca).
- No escribas la llave de Cloudflare en el repo: va en los secretos de GitHub (`CLOUDFLARE_KV_TOKEN`) y en Ajustes → Llaves.
  Nunca en el `env` del workflow ni del job: solo en el paso que la usa.
- Ajustes sin PR (propiedades del script): `CUPO_GITHUB_PCT` (40), `CUPO_RESERVA_HUESPEDES_PCT` (6; de 0 a 20, 0 la apaga;
  fuera de eso, el 6), `CUPO_PAUSAR = 0` (solo cuenta).

## Dónde vive
- `apps-script/cupodonde.js` (cupoDonde_, CUPO_TAREAS_, cupoHuespedesFrena_, cupoEnReservaHuespedes_, cupoDondeHoy_, cupoGithubAnotar_, cupoGithubListo_, cupoHuespedesAvisar_)
- `apps-script/cupo.js` (cupoPermite_, cupoReservaFrena_, cupoCalcular_, cupoAvisarSiToca_, cupoApps_, cupoRobot_) · `apps-script/ia.js` (iaErrorCupo_) · `apps-script/jornada.js`
- `apps-script/publicarkv.js` (publicarKvDonde_, marcar_github, pubWebApi_, pubWebDespachar_) · `apps-script/publicarsolo.js`
- `apps-script/promesas.js` · `apps-script/avisotexto.js` · `apps-script/mensajes.js` · `apps-script/Código.js` (doPost publicar web)
- `.github/cupo_kv.py` · `.github/publicar-paginas.py` · `.github/workflows/publicar-web.yml` · `.github/workflows/publicar-paginas.yml` · `.github/cupo-donde.js`
