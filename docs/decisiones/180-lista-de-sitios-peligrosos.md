# 180 · La lista de sitios peligrosos sale de Google y la de oficiales crece sola

**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (20-dic-2026, P2 del spec 2026-12-17-navegacion-ideal: «A · Google Safe Browsing
y lista corta que crece»); Claudio construyó los detalles, por un pedido que llegó por Alma.

## Contexto
La regla de sitio seguro (Decisión 097, `apps-script/sitioseguro.js`) solo miraba la dirección: sin candado, una IP, letras
disfrazadas, se hace pasar por el gobierno, terminaciones de estafa, la @ escondida. Un sitio de estafa con nombre normal y
https pasaba como «confiable». Y la lista de sitios oficiales que no terminan en .gob era corta y fija.

## Decisión
1. **Sitios peligrosos: Google Safe Browsing** (Lookup API v4) con la llave `GOOGLE_SAFE_BROWSING_KEY` en Ajustes → Llaves.
   `sitioSeguroRed_` = `sitioSeguro_` + Google: un sitio que Google tiene en su lista es «no seguro» aunque sea oficial, y su
   primer riesgo lo dice en simple. La usan la pestaña de agente de Los 4 (`sesEncolar_`, `sesPedirPermiso_`) y los pasos del
   Plan del trámite (`tramitePasos_`). La respuesta se guarda 30 min (limpio) o 6 h (peligroso) para no gastar el cupo.
2. **Sin llave o si Google no contesta, quedan las reglas de siempre**: la red nunca frena a Los 4 y nada se abre que antes
   no se abría. `sitioSeguro_` sigue sin red (la app y las pruebas usan los mismos casos).
3. **La lista de oficiales que crece**: cuando el Plan del trámite halla la página oficial y ese sitio es https, sin señales de
   riesgo, Google lo revisó limpio y no es un alojamiento compartido (github.io, google.com, netlify.app…), queda propuesto
   (`sitioOficialCandidato_`); entra a `SITIO_OFICIALES_EXTRA` (Propiedades del script, máximo 80) solo cuando Juan aprueba
   ese plan con «Empezar» (`sitioOficialAprender_`). Cuenta como oficial **solo el sitio exacto** (nunca sus subdominios) y
   la señal de «se parece al gobierno» sigue valiendo. Sin la llave no se aprende nada. El principal la ve y quita uno desde
   la app (`cuatro` con `sitios_oficiales` o `quitar_oficial`); uno que quitó no vuelve a entrar solo.

## Por qué
Una lista de afuera que se actualiza sola cubre las estafas nuevas que ninguna regla de nombres atrapa, y es gratis. La lista que
crece evita que Juan tenga que editar a mano qué es oficial, pero solo entra lo que ya pasó por las dos revisiones: un sitio que
se hace pasar por el gobierno nunca llega, porque ya es «no seguro».

## Lo que no se toca
- Aprender un sitio oficial sin que Google lo haya revisado limpio, sin https, sin el «Empezar» de Juan, o que sea un
  alojamiento compartido; contar sus subdominios como oficiales.
- Que un error de Google o la falta de llave frene a Los 4 o deje entrar algo que las reglas niegan.
- Abrir un sitio de la lista de Google sin el sí de Juan para ese sitio (Decisión 097).

## Dónde vive
`apps-script/sitioseguro.js` (sitioSeguroRed_, sitioPeligroso_, sitioOficialAprender_, sitioOficialQuitar_), `apps-script/sesiones.js`
(sesEncolar_ y sesPedirPermiso_), `apps-script/tramiteplan.js` (tramitePasos_ y tramitePlanPedir_), `apps-script/cuatro.js`
(cuatroApi_), `apps-script/llaves.js` (la llave) y la prueba `.github/navegacion-ideal.js` (parte 7).

## Nota
Google pide usar Safe Browsing para fines no comerciales; si el uso de Spacio AM llega a contar como comercial, el cambio es
`webrisk.googleapis.com` (Web Risk) en `sitioPeligroso_`, con la misma llave de Google Cloud y el mismo resultado.
