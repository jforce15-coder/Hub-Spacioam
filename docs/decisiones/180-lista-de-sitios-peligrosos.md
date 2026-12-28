# 180 · La lista de sitios peligrosos sale de Google y la de oficiales crece sola

**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (20-dic-2026, P2 del spec 2026-12-17-navegacion-ideal: la opción A, la lista de
Google y la lista corta que crece); Claudio construyó los detalles, por un pedido que llegó por Alma, y cambió Safe Browsing por Web Risk.

## Contexto
La regla de sitio seguro (Decisión 097, `apps-script/sitioseguro.js`) solo mira la dirección: sin candado, una IP, letras
disfrazadas, se hace pasar por el gobierno, terminaciones de estafa, la @ escondida. No sabe de sitios que Google ya marcó.
Y la lista de sitios oficiales que no terminan en .gob es corta y fija.

## Decisión
1. **Sitios peligrosos: Google Web Risk** (`uris:search`) con la llave `GOOGLE_WEB_RISK_KEY` en Ajustes → Llaves.
   `sitioSeguroRed_` = `sitioSeguro_` + Google: un sitio que Google tiene en su lista es «no seguro» aunque sea oficial, y su
   primer riesgo lo dice en simple. La usan la pestaña de agente de Los 4 (`sesEncolar_`, `sesPedirPermiso_`; también al volver a la Base,
   `cuatroBaseLlevar_`) y los pasos del Plan del trámite (`tramitePasos_`). Se pregunta siempre antes del candado (`sitioPrevio_`).
2. **Por qué Web Risk y no Safe Browsing**: Google deja Safe Browsing solo para uso no comercial y manda a las empresas a Web
   Risk (https://developers.google.com/safe-browsing/v4/usage-limits).
3. **Casi nunca cobra**: las primeras 100,000 consultas del mes son gratis; después cuesta US$0.50 cada 1,000
   (https://cloud.google.com/web-risk/pricing, visto el 28-dic-2026). El Hub pregunta como mucho 750 veces cada 6 horas
   (`SITIO_TOPE_6H_`: 93,000 en un mes de 31 días), pero el que cobra es Google: al crear la llave se le pone también
   un tope a su cuota en Google Cloud (es por minuto y viene en 6,000; con 10 alcanza,
   https://docs.cloud.google.com/web-risk/quotas) y, si se quiere, un aviso de presupuesto. Lo limpio se guarda 30 min; un peligro, hasta que Google diga (`expireTime`), máximo 6 h.
4. **A Google le llega el sitio y solo la parte pública de la ruta** (`sitioPregunta_`): los tramos que son palabras simples,
   hasta el primero que no lo es o que nombra algo de una persona; ni ese tramo ni lo que sigue se mandan.
5. **Sin llave, sin cupo o si Google no contesta, quedan las reglas de siempre**: la red nunca frena a Los 4 y nada se abre que
   antes no se abría. `sitioSeguro_` sigue sin red (la app y las pruebas usan los mismos casos).
6. **La lista de oficiales que crece**: cuando el Plan del trámite halla la página oficial y ese sitio es https, sin señales de
   riesgo, Google lo revisó limpio y no es un alojamiento compartido (github.io, google.com, netlify.app…), queda propuesto
   (`sitioOficialCandidato_`). El plan lo devuelve en `oficial_propuesta` (nunca en `oficial`) y se lo dice a Juan con su nombre
   en `que_sigue`: «No reconozco … como página del gobierno. Si tocas «Empezar», la recordaré como oficial; si no lo es, quita ese
   paso». Entra a `SITIO_OFICIALES_EXTRA` (Propiedades del script, máximo 80) solo cuando Juan aprueba ese mismo plan con
   «Empezar» y el paso sigue ahí (`sitioOficialAprender_`); la app no cambia. Cuenta como oficial **solo el sitio exacto** (nunca sus subdominios) y
   la señal de «se parece al gobierno» sigue valiendo. Sin la llave no se aprende nada. El principal la ve y quita uno con la
   acción `cuatro` (`sitios_oficiales` o `quitar_oficial`); uno que quitó no vuelve a entrar solo.

## Por qué
Una lista de afuera que se actualiza sola cubre lo que ninguna regla de nombres atrapa. La lista que crece evita que Juan tenga
que editar a mano qué es oficial, y solo entra lo que ya pasó por las dos revisiones.

## Lo que no se toca
- Aprender un sitio oficial sin que Google lo haya revisado limpio, sin https, sin que Juan haya visto su nombre en ese plan y tocado
  «Empezar», o que sea un alojamiento compartido; contar sus subdominios como oficiales.
- Que un error de Google o la falta de llave frene a Los 4 o deje entrar algo que las reglas niegan.
- Abrir un sitio de la lista de Google sin el sí de Juan para ese sitio (Decisión 097).
- Mandar a Google más que la parte pública de la ruta.
- Volver a Safe Browsing, o subir el tope por encima de lo gratis sin el sí de Juan.

## Dónde vive
`apps-script/sitioseguro.js` (sitioSeguroRed_, sitioPeligroso_, sitioOficialAprender_, sitioOficialQuitar_), `apps-script/sesiones.js`
(sesEncolar_ y sesPedirPermiso_), `apps-script/tramiteplan.js` (tramitePasos_ y tramitePlanPedir_), `apps-script/cuatro.js`
(cuatroApi_), `apps-script/llaves.js` (la llave) y la prueba `.github/navegacion-ideal.js` (parte 7).
