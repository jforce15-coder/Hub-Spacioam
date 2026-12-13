# 026 · Lo que Juan da por resuelto deja de avisarse, y la guardia no vuelve a pedir lo ya pedido
**Estado:** vigente
**Fecha:** 9-dic-2026 · **Quién decidió:** Juan («me está notificando sobre Maribel y sobre Javier y son cosas que ya se
resolvieron en la última llamada con Alma»); el diseño, Claude (técnica)

## Contexto
En una llamada (9-dic, 18:26 UTC) Juan pidió escribirle a Javier y la secretaria lo pidió. Después dijo «con lo de Maribel ya se
resolvió», «De momento, sería solo eso» y «Lo de Javier lo tienes que mandar tú, no yo»; la voz contestó «lo envío ahora mismo…
me encargo». Al colgar, la guardia del «me encargo» vio un compromiso sin secretaria en su tramo y volvió a pedir las tres
frases: a Javier le salió un segundo mensaje y a Juan le llegaron avisos de Javier y de Maribel, ya resueltos.

## Decisión
- Si un administrador dice en una llamada o en el chat que algo «ya se resolvió» («lo de Maribel ya se resolvió», «el caso
  de Brunelo 1808 ya está resuelto»), se anota el nombre (`vigResueltoAnotar_`, `VIG_RESUELTOS`, 3 días). La vigencia
  (`vigente_`, `vigFiltrar_`, `vigAvisos_`) cierra lo vivo que lo nombra y nació antes, con el motivo «Juan dijo en la llamada
  que lo de Maribel ya se resolvió». Un aviso que sale de esa misma llamada (hasta 20 min después) tampoco se dice; lo que la
  persona escribe después, sí.
- El nombre sale de la frase (palabra con mayúscula, o tras «lo de» en minúscula), sin IA. Palabras que nombran a muchos
  casos (Airbnb, Booking, WhatsApp…) no cuentan.
- La guardia: d) si lo que Juan dijo justo antes del compromiso nombra a alguien que ya va en un pedido con resultado antes en
  la llamada, y no trae más de 2 palabras de tema nuevas, el compromiso está respaldado; e) cerrar o dar por resuelto («ya se
  resolvió», «sería solo eso») no es un pedido y no se vuelve a pedir. 13-dic-2026 (#1543 parte 2): también la frase sola «No, solo eso.», «Nada más» o «Solo eso, gracias» (con o sin «no» y «gracias»), que es la respuesta a «¿Necesitas algo más?».

## Por qué
Lo que Juan ya resolvió no puede volver como aviso: le quita confianza en Alma y llena la app. Cerrar con motivo (sin borrar)
deja la historia y se puede reabrir.

## Lo que no se toca
- No quites la gracia de 20 min ni la condición «nació antes»: sin ellas, un huésped que escribe un problema nuevo se callaría.
- No cierres por un nombre sin la frase de resuelto.
- No vuelvas a meter en el pedido de la guardia las frases que cierran.

## Dónde vive
- `apps-script/vigencia.js`
- `apps-script/guardia.js`
- `.github/resuelto-dicho.js`
- `.github/guardia.js`
