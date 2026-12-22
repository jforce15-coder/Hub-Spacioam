# 153 · El progreso dice lo que de verdad pasa: un lugar es de Claudio, la etapa sale de lo que hay y la roca vive en el encabezado
**Estado:** vigente
**Fecha:** 22-dic-2026 · **Quién decidió:** Juan (qué: lo que se veía mal) · Claude (técnica: cómo)

## Contexto
La pantalla decía «9 de 3 lugares», los nueve en «Lo recibí y lo anoté» (dos ya publicados) y la roca tapaba el nombre de
una tarjeta. Tres causas: un lugar se le daba a todo lo tomado, también a lo de una sesión de Claude Code; todo pedido de la
app figuraba «en trabajo» desde que se anotaba, aunque no hubiera salido; y las tarjetas llenan el ancho, así que en
cualquier esquina de abajo la roca queda encima de alguna. Cambia en parte la 143: qué ocupa un lugar. Además, con el plan y el tope del mes llenos nada empezaba y la
pantalla no lo decía.

## Decisión
- **Un lugar es solo de un pedido de Claudio de la app que de verdad corre**, y nunca hay más ocupados que lugares
  (`progresoOrdenar_`). Lo de una sesión sale en Trabajando ahora, sin lugar, y dice quién lo lleva.
- **Qué corre** lo dice `progresoClaudio_` con dos hechos: la fila en ALMA_PARA_CLAUDE y el relevo vivo, suyo o de su
  pareja (Decisión 149). Si el relevo es de una sesión, lo lleva ella y no ocupa lugar. Salió hace
  menos de 130 minutos o tiene el relevo vivo: corre. «pendiente»: En cola, con su turno. Sin noticias más de 130 minutos,
  o falló: Frenadas, con su motivo.
- **Lo publicado se lee de lo que anotó la sesión**: un «Publicado…» al inicio de lo que falta (`progresoPublicado_`). Si solo
  falta verlo, va a Listas; si falta una parte, se dice cuál. Todo texto
  que no se reconoce cuenta como que falta algo. Si GitHub dice otra cosa, manda GitHub.
- **Si no se sabe, no se inventa**: queda en Recibido con quién lo tiene.
- **Una sola tarjeta por trabajo**: un proyecto de sesión pasado a Claudio («mp:») no sale además de su pedido.
- **Por qué no empieza**: `claudioEsperaLinea_` (apps-script/claudiodonde.js), en una línea y solo cuando pasa.
- **La roca, en el encabezado**: su ranura (`data-sa-slot="tr"`), como en Conversaciones, y el resumen en su propia línea.

## Por qué
Contar por evidencia hace imposible el «9 de 3». En la esquina de abajo la roca siempre cae sobre una tarjeta mientras se
baja: dejar espacio al final solo arregla el final.

## Lo que no se toca
- No vuelvas a dar lugar a lo que lleva una sesión ni a un pedido que no ha salido.
- No quites la ranura ni el `posFija` de alma/progreso.html.
- No calcules nada de esto en la página ni en la app: se lee de `progreso_lista`.

## Dónde vive
- `apps-script/progreso.js` (progresoClaudio_, progresoPublicado_, progresoGrupo_, progresoOrdenar_, progresoEspera_)
- `apps-script/claudiodonde.js` (claudioEsperaLinea_) y `alma/progreso.html`
- `.github/progreso.js` (la revisión) y `.github/roca-siempre-navegador.js` (2b, con navegador)

## Cómo se revisó
Con la revisión del repo, con una copia de los datos de ese día en una simulación local y con capturas en 390, 320, 844
acostado y 820 de ancho.
