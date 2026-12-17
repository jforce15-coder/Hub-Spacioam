# Los 4 visibles, rápidos y a la mano · Mapa del Coordinador

## Problema
Alma le daba un pedido a Los 4 y Juan no veía nada: solo texto. El diseño que eligió el 14-dic-2026 (pjmxmayhmb134, «C · Carril»:
el Coordinador arriba y 3 filas de 4 pantallas) no se construyó. El pedido tardaba de 1 a 2 min en mostrar su primer paso (el
disparador de Apps Script corre ~1 min tarde). El Coordinador repartió «revisar el correo» a quien no tiene acceso. Y no había
forma de llamar a Los 4 desde la página que Juan está viendo.

## Solución
- **A · Mapa del Coordinador** (Decisión 077): tal cual la C. El Coordinador como destello naranja que flota, con sus pasos y
  decisiones en vivo; Buscador (1), Navegador (2) y Revisor (3) con sus 4 pantallas; destellos de quién le manda a quién con los
  datos reales (`cuatroMapa_` en la vista de «sesiones»); tocar abre en grande y «Volver a Los 4»; la banda cuando necesitan a Juan.
- **B · Arranque rápido**: la página que ve el pedido corre el primer turno ya (`arrancar`), sin esperar el disparador.
- **C · Los 4 desde el navegador**: en el Navegador de Alma, Los 4 abre la **Tarjeta de ayuda de Los 4** con las opciones según la
  página; el Hub recibe `pagina` en `cuatroApi_` (`cuatroPaginaPedir_`).
- **D · Lo privado lo trae Alma** (Decisión 078): Alma pasa el contexto al pedir; repartir «leer el correo» se niega;
  `pedir_a_alma` lo trae en el tic.

## Historias de usuario
1. Como administrador principal, al abrir Los 4 veo al Coordinador arriba como destello y a los otros tres en filas, cada uno con sus 4 pantallas.
2. Como administrador principal, veo los pasos y las decisiones del Coordinador dibujarse en vivo y un destello viajar al agente que recibe la parte.
3. Como administrador principal, veo cuándo el Buscador le pasa algo al Navegador y el Navegador al Revisor.
4. Como administrador principal, toco una pantalla y la veo en grande con la historia de su agente; «Volver a Los 4» me regresa.
5. Como administrador principal, cuando Los 4 me necesitan veo una banda arriba de todo con una frase simple y un botón que me lleva a esa pantalla.
6. Como administrador principal, cuando le doy un pedido a Los 4 empiezan en segundos, no en minutos, sin gastar más.
7. Como administrador principal, en una página del navegador toco Los 4 y me preguntan qué ayuda quiero, con la mejor opción primero.
8. Como administrador principal, Los 4 nunca buscan en mi correo: Alma les pasa lo que necesitan y lo veo como un destello de Alma.

## Tickets (una rama y un PR por repo)
- A · Hub: `cuatroMapa_` + `sesVista_` + `js/alma-cuatro-mapa.js` + `alma/los4.html` + `.github/cuatro-mapa.js`. App: el mismo mapa nativo.
- B · Hub: `cuatroArrancarToca_` + `cuatroApi_ arrancar` + el inicio. App: arrancar desde el latido.
- C · Hub: `cuatroPaginaPedir_` en `cuatroApi_`. App: botón Los 4 en el Navegador y la tarjeta de ayuda.
- D · Hub: `cuatrolanzar.js` (cuatroLPrivado_, pedir_a_alma, cuatroLAlmaTraer_) + `agente.js` (los_4 con contexto) + sección 11 de `.github/cuatro-lanzar.js`.

## Niebla (preguntas a Juan en el registro, sin bloquear)
- Otros usos de la tarjeta de ayuda: hoy «Explícame esta página» y «¿Qué me falta para terminar?» (recomendado); ¿sumamos «Compara precios»?
- De dónde salen tus datos para «Rellenar mis datos»: recomendado una ficha privada en Ajustes que solo tú editas (Propiedades del script, nunca el repo).
