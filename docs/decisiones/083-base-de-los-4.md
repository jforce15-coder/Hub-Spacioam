# 083 · La Base de Los 4: el agente que se traba vuelve a una pantalla intermedia
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan

## Contexto
El Buscador se quedó de las 2:03 a las 2:50 p. m. repitiendo «Abro Safari para acceder al correo electrónico y buscar el
certificado». Juan tocaba «Listo, sigue», el Hub cancelaba la tarea del Safari y lo despertaba con «sigue desde tu pestaña», y
el agente volvía a pedir el Safari. Su pestaña seguía en una página vieja de Airbnb y el carril quedaba tomado: el
Coordinador no podía delegar lo siguiente. Juan, 17-dic-2026: «cuando eso pase, por default, que lo regrese a una página
base… una pantalla intermedia. Cuando se queden trabados los procesos, regresan a esa pantalla y desde ahí pueden seguir
avanzando. Es como un reinicio».

## Decisión
1. **Una sola regla con nombre, REGLA_TRABADO** (`cuatroBaseTrabado_`), en este orden: prohibido (su paso pide el correo
   o una contraseña), repetido (el mismo paso 3 veces seguidas), modal (algo tapa la página 2 veces seguidas), errores
   (3 pasos seguidos fallan) y sin avance (8 min sin paso nuevo ni resultado; trabado, 2 min). Nunca cuando le toca a Juan
   («Te toca a ti», su sí, su pago).
2. **Un solo reinicio** (`cuatroReiniciar_`): guarda lo que tenía en un informe «reiniciado». La parte del plan se
   reintenta una vez (vuelve al final de la cola, con lo que ya tenía en la nota). La segunda vez, o si pidió algo
   prohibido, se entrega parcial. El agente queda libre y toma lo siguiente de su carril.
3. **La Base** (`alma/base-los4.html`): su pestaña sale de lo que corría (pasos y tarea del Safari) y abre la Base con lo
   que quedó a medias, por qué, la cola y lo siguiente, todo en el # de la dirección. Desde ahí, «Seguir» o «Darla por
   hecha» (op `base` de la app). Cómo se ve: B · Pista (Juan lo eligió en Pruebas el 17-dic-2026): paradas sobre una línea, de dónde viene a dónde va.
4. **A mano:** el robot `cuatro_reiniciar { rol }` o `{ pedido, motivo }` (cierra el pedido como «resuelto») y el botón
   «Reiniciar» de la tarjeta del agente (op `reiniciar`).
5. **La herramienta se niega:** `safari` y `pestana` niegan el correo y las contraseñas, como `planear` y `repartir`
   (Decisión 080). Por ahí entró el bucle.
6. **Lo prohibido se corta en el plan** (17-dic-2026, segunda corrección): una parte de `planear` o `repartir` que pide el
   correo o una contraseña ni se asigna. Lo del correo se le pasa a Alma (como `pedir_a_alma`); una contraseña no la abre
   nadie de Los 4. El resto del plan sigue (`cuatroLPrivadoAAlma_`).
7. **Apagado a medias** (17-dic-2026: Juan entró a ver Los 4 y los encontró apagados con «Accedo al correo… en Safari»
   como último paso; lo leyó como «se quedaron trabados y nunca avanzaron»). Si se acaba la hora o los apagan con un
   pedido sin terminar, cada agente queda en su propio estado, «apagado», con «Se apagaron a las 2:50 p. m. sin terminar ·
   quedó: …»; nunca «terminado» con el progreso a medias (`cuatroApagadoMarcar_`). La cabecera de Los 4, la tarjeta de
   cada agente, el Mapa del Coordinador y la isla lo dicen así. Su pestaña va a la Base (una vez) con «Seguir» (los
   enciende 1 h y retoman lo que tenían, con su plan; lo del correo no se retoma) y «Darla por hecha» (el pedido queda
   hecho).

7. Sin ningún aparato que abra su página no está trabado (26-dic-2026): la píldora dice «Abre Alma en tu iPhone o iPad y sigo
   solo», Juan recibe un aviso por pedido y el agente espera sin gastar hasta 24 h (`sesNadie_`, `sesNadieEspera_`). Al volver a
   latir la app, sigue solo (`sesNadieVolvio_`). Un trámite fijo en la isla dice lo mismo, sin otro aviso (`tramiteVista_`,
   `nadie`). Lo revisan `.github/cuatro-nadie.js` y `.github/tramites.js`.

## Por qué
Un agente trabado tenía el carril tomado y nadie lo soltaba: ni un plazo para el Safari, ni una regla de paso repetido.
Un reinicio único, con una regla única, hace que el equipo siempre siga avanzando y que lo hecho no se pierda.

## Lo que no se toca
- No escribas otra regla de trabado aparte: suma el caso a `cuatroBaseTrabado_` y a su prueba.
- No lleves a la Base a quien espera a Juan: eso no es estar trabado.
- La Base no guarda ni manda nada al servidor, ni trae datos personales; lo suyo viene en el #.
- No quites la guardia del correo de `safari` y `pestana`.
- Nadie queda «terminado» con el progreso a medias: solo entregar (`cuatroTerminar_`) y volver a la Base
  (`cuatroReiniciar_`) lo dejan así; apagar usa `cuatroApagadoMarcar_` (lo revisa `.github/cuatro-base.js`).

## Dónde vive
- `apps-script/cuatrobase.js` (cuatroBaseTrabado_, cuatroReiniciar_, cuatroBaseAccion_, cuatroBaseRevisar_, cuatroBaseReiniciar_, cuatroBaseLlevar_, cuatroBasePrivado_, cuatroApagadoSeguir_, cuatroApagadoHecha_, cuatroApagadoALaBase_)
- `apps-script/cuatro.js` (cuatroRepiteClave_, cuatroPaso_, cuatroEmpezar_, cuatroApagar_, cuatroApagadoMarcar_)
- `apps-script/sesiones.js` (sesResultado_, sesOp_, sesVista_)
- `apps-script/cuatrolanzar.js` (cuatroLAccion_, cuatroTicCorrer_, cuatroLPrivadoAAlma_)
- `alma/base-los4.html`
- `.github/cuatro-base.js`
- En alma-app: el botón «Reiniciar» de la tarjeta del agente, el puente de la Base en la pestaña y «Reconectando…» (SesionesReglas, SesionAgente, SesionesVista).
