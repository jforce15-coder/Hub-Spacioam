# 097 · Un sitio no seguro pide el sí de Juan, con sus riesgos
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan (17-dic-2026), sobre Find by ALMA: «Si es un trámite, siempre usamos las páginas oficiales del gobierno como principal,
o las autorizadas por el gobierno para ese trámite. Siempre navegamos en ambientes seguros, y si vamos a ir a páginas no
seguras, pedimos la autorización especial del usuario para seguir y le hacemos ver los riesgos que puede ser ir a navegar
por páginas que pueden ser un problema».

Antes, la pestaña de agente de Los 4 solo negaba lo que no era https (`sesUrlOk_`). Un sitio con https que se hace pasar
por el gobierno («tramites-gob-es.com») se abría igual, y en el Navegador de Alma Juan entraba a cualquier sitio sin aviso.

## Decisión
- **Una sola regla decide si un sitio es seguro**: `sitioSeguro_` (apps-script/sitioseguro.js) en el Hub y
  `SitioSeguroReglas.evaluar` (alma-app Alma/SitioSeguroReglas.swift) en la app, con los mismos casos de prueba
  (.github/navegacion-ideal.js y alma-app Pruebas/NavegacionIdeal). Niveles: **oficial** (gobierno o autorizado por él),
  **confiable** (https sin señales de riesgo) y **no seguro** (sin https, una IP, letras disfrazadas, se hace pasar por el
  gobierno, una terminación de estafas, la @ escondida).
- **Los 4**: la pestaña de agente no abre un sitio no seguro (`sesEncolar_`). Si de verdad no hay otro, el agente pide el
  sí de Juan con `pedir_permiso` y `sitio`: Juan ve en la tarjeta de permiso de siempre el sitio y sus riesgos. El sí vale
  para ese sitio por `SES_PERMISO_MIN_` minutos y nunca sirve para tocar lo que paga, envía o borra.
- **El Navegador de Alma (Juan navegando)**: antes de abrir un sitio no seguro, la app avisa con sus riesgos y dos botones,
  «Volver» y «Entrar de todos modos». El sí vale para ese sitio mientras la app está abierta. La pantalla es la de permiso
  que ya existe (un aviso de iOS) hasta que Juan elija la tarjeta en el banco A · B · C («Página no segura»).
- **Trámites**: el Plan del trámite pone primero la página oficial y marca el paso que cae en un sitio no seguro.

## Por qué
Si la regla está en un solo lugar y la herramienta se niega, ningún agente puede abrir un sitio falso sin que Juan lo vea.

## Lo que no se toca
- La pestaña de agente sigue sin abrir nada que no sea https (`sesUrlOk_`): ni con permiso.
- Las contraseñas, los códigos y las tarjetas los escribe Juan siempre («Te toca a ti»), también en un sitio oficial.
- No hay todavía una lista de sitios peligrosos de afuera (necesita una llave): es una pregunta abierta del spec.

## Dónde vive
- `apps-script/sitioseguro.js`: sitioSeguro_, sitioOficial_, sitioPermisoTexto_ y las listas cortas.
- `apps-script/sesiones.js`: la puerta en sesEncolar_ y pedir_permiso con sitio en sesPedirPermiso_.
- `apps-script/tramiteplan.js`: la fuente de cada paso del Plan del trámite.
- `.github/navegacion-ideal.js`: los casos de prueba (los mismos que la app).
- En la app (repo alma-app): Alma/SitioSeguroReglas.swift y Alma/Navegador.swift (el aviso antes de entrar).
