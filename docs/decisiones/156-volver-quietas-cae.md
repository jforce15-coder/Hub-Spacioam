# 156 · La caída de vuelta: al volver al inicio, las barras quietas y la roca cae a su lugar
**Estado:** reemplazada por 271
**Fecha:** 22-dic-2026 · **Quién decidió:** Juan (qué: B en el banco A/B/C del 18-dic) · Claude (técnica: cómo)

## Contexto
Con el Inicio vivo (Decisión 138), volver al inicio en la app es un cuadro: la página de encima se desvanece en 220 ms y
debajo está el inicio tal como lo dejaste. Juan pidió que volver no fuera solo «¡pum!», y el punto 5 de la 138 dejó el
movimiento de vuelta para un banco A/B/C. En ese banco (18-dic-2026) eligió **B · «Quietas, cae»**.

## Decisión
1. **Las barras quietas.** La Barra de arriba y la Barra del inicio no se animan al volver: nadie las mueve.
2. **La roca cae a su lugar** con la misma pieza de la apertura: la entrada «cae» de la roca (`ENTRADA.roca.cae` de
   `js/alma-fisica.js`, con el reloj de la roca). Primero queda en su casa exacta sin resorte, así la caída termina ahí
   sin salto. El estilo vive en `ds/tokens/roca.json` (`volver.estilo`).
3. **Solo cuando la app lo pide**: `alma:volver-inicio` con `detail.cae: true`. Antes de cambiar de vista, la app le pregunta
   a la página de encima dónde está su roca y, en el mismo cuadro, pone la foto del fundido con un hueco ahí, destapa el
   inicio y manda `cae` (así nunca se ven dos rocas). Si la página de encima no tiene roca, cae igual; si no responde a
   tiempo (`esperaRoca`, 80 ms) o el Portal tapaba una carga, `cae: false`. Una app vieja no lo manda y nada cambia.
4. **Quieta** con Reducir movimiento, una escena juguetona, la conversación, la roca en la isla, una hoja encima
   (Pendientes, Notificaciones, una prueba) o un viaje. Si el aviso llega con la página todavía escondida, cae al volver a
   verse dentro de `volver.tope_ms` (300 ms); más tarde, quieta.
5. Los botones del inicio no vuelven a caer: eso es la apertura, y volver no la repite (Decisión 138).

## Por qué
Una caída con peso dice «llegaste a casa» sin mover lo que Juan va a tocar (las barras). Reusar la entrada de la apertura
deja una sola física de la roca: no hay números nuevos que se separen con el tiempo.

## Lo que no se toca
- No cambia la Decisión 105: en el arranque la roca del inicio sigue sin entrada propia (el portal aterriza en ella); al
  volver no hay portal.
- No se agregan otros movimientos a la vuelta sin un banco A/B/C nuevo.
- El fundido de 220 ms de la página de encima sigue igual (`InicioVivoReglas.fundido`).

## Dónde vive
- `js/sa-nav.js`: rocaVuelveCae escucha «alma:volver-inicio»; el estilo sale de
  ROCA.volver (ds/tokens/roca.json, generado con tools/roca-generar.js).
- `.github/caida-con-peso.js` (punto 9, en cada PR) y `.github/volver-cae-navegador.js` (con navegador; la corre
  bots-prueba.yml después de unir).
- alma-app, Alma/InicioVivoReglas.swift: jsVolvio con cae, jsRocaRect, esperaRoca y hueco. Alma/Navegador.swift:
  revelarInicio pregunta y destapar pone la foto con el hueco y manda cae. Lo revisa Pruebas/InicioVivo/main.swift.
