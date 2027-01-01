# 116 · Los 4 bloquean el valor de una llave, no la palabra
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan le pidió a Los 4 (pedido pc1797550473825, #1852):

> «Los 4, llévenme a crear la llave de DashScope en Alibaba Model Studio, región Singapur. Yo inicio sesión; ustedes
> llévenme hasta “API Key” y toquen “Create API Key”.»

El encargo murió en `cuatroSecreto_` (`apps-script/cuatro.js`): frenaba cualquier texto con las palabras «api key»,
«token» o «llave del api», aunque solo fuera el nombre de un botón. Y lo peligroso estaba al revés: cuando la página
muestra la llave nueva, nada la tapaba; un «leer» la habría mandado al Hub, a la bitácora y al modelo.

## Decisión
- `cuatroSecreto_` ya no frena la **palabra** «API Key» ni «token»: ir a la página de las llaves y tocar «Create API Key»
  sí se puede.
- Sí frena el **valor** de una llave (`CUATRO_LLAVE_RE_`: sk-…, AIza…, gh?_…, xox?-… y un JWT) y pedir que el agente
  la escriba, pegue, copie, guarde, lea, diga o mande.
- También frena un código de un solo uso dicho en una frase («el código es…», «mi pin…», «your code is…»); un código postal,
  de producto o de descuento sí pasa (1-ene-2027).
- Todo lo que vuelve de una pestaña pasa por `cuatroTaparLlaves_` en `sesResultado_` (`apps-script/sesiones.js`): una
  llave nunca se guarda ni llega al modelo; queda «llave tapada».
- La pausa nueva «llave» (`SES_MOTIVOS_.llave`: «Guarda tu llave nueva de…»): en la app, con una llave a la vista la
  pestaña entra en Pausa de privacidad y «Te toca a ti»; Juan la copia él a Ajustes › Llaves. «Listo» no la libera:
  sigue al cerrar el cuadro de la llave o cambiar de página (alma-app, NavegadorReglas.swift).

## Por qué
La palabra «API Key» es el nombre de un botón; lo secreto es el valor. Frenar la palabra no protegía nada y frenaba el
encargo; tapar el valor protege en todas las rutas (el texto del encargo, lo que lee la pestaña y la bitácora).

## Lo que no se toca
- Volver a frenar la palabra «api key» deja a Los 4 sin poder llevar a Juan a crear llaves.
- Quitar la regex de verbos (escribir, copiar, leer, guardar… una llave) deja que un agente maneje una llave.
- Quitar `cuatroTaparLlaves_` de `sesResultado_` deja que una llave a la vista llegue al Hub y al modelo.

## Dónde vive
- `apps-script/cuatro.js`: CUATRO_LLAVE_RE_, cuatroPareceLlave_, cuatroTaparLlaves_ y cuatroSecreto_.
- `apps-script/sesiones.js`: SES_MOTIVOS_.llave y sesResultado_ (tapa lo que vuelve).
- alma-app (otro repo): Alma/NavegadorReglas.swift (Motivo.llave, pausar), Alma/Navegador.swift (jsPrivada, LLAVE),
  Alma/EnfoqueReglas.swift, Alma/TeTocaReglas.swift y Alma/SesionesReglas.swift.

## Cómo se cuida
- `.github/cuatro.js` y `.github/sesiones.js` prueban que «Create API Key» pasa, que el valor y pedir manejarlo se frenan
  y que una llave que vuelve de la pestaña llega tapada. En alma-app, Pruebas/Navegador/main.swift.
