# 155 · Volver al inicio: las barras quietas y la roca cae a su lugar
**Estado:** vigente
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
3. **Solo cuando la app lo pide**: `alma:volver-inicio` con `detail.cae: true`. La app lo manda cuando tapa la roca de la
   página de encima en su foto del fundido (así nunca se ven dos rocas). Una app vieja no lo manda y nada cambia.
4. **Quieta** con Reducir movimiento, una escena juguetona, la conversación, la roca en la isla, una hoja encima o la página
   escondida.
5. Los botones del inicio no vuelven a caer: eso es la apertura, y volver no la repite (Decisión 138).

## Por qué
Una caída con peso dice «llegaste a casa» sin mover lo que Juan va a tocar (las barras). Reusar la entrada de la apertura
deja una sola física de la roca: no hay números nuevos que se separen con el tiempo.

## Lo que no se toca
- No se agregan otros movimientos a la vuelta sin un banco A/B/C nuevo.
- El fundido de 220 ms de la página de encima sigue igual (`InicioVivoReglas.fundido`).

## Dónde vive
- `js/sa-nav.js`: rocaVuelveCae (y SANav.volverCae para las pruebas) escucha «alma:volver-inicio»; el estilo sale de
  ROCA.volver (ds/tokens/roca.json, generado con tools/roca-generar.js).
- `.github/caida-con-peso.js` (punto 9) y `.github/volver-cae-navegador.js` (con navegador; la corren los bots al unir).
- alma-app, Alma/InicioVivoReglas.swift: jsVolvio con cae, jsRocaRect y hueco. Alma/Navegador.swift: revelarInicio pone en
  la foto del fundido el hueco de la roca y manda cae. Lo revisa Pruebas/InicioVivo/main.swift.
