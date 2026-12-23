# 084 · Navegación por voz en el Navegador de Alma: «Navega con la voz»
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué hace) · Claude (técnica: cómo)

## Contexto
Juan (17-dic-2026): «el usuario abre el URL y luego dice qué es lo que quiere buscar… navegar hacia alguna opción que se
asemeje… Si hay pantalla de login, mostrar la pantalla de login». Y el mismo día, la entrada: «en la misma posición donde
estamos poniendo el botón de obturador de la cámara, tanto en vertical como en horizontal… un botón… va a decir navega con
la voz… si yo abro una pestaña de navegación y digo, muéstrame seguridad social de España, entonces se debería de mostrar
en pantalla esa navegación». Las manos de Alma (ManosAlma.swift) ya leían, marcaban y
tocaban una página, pero solo durante la llamada de voz. Se tomaron ideas de Freefall (github.com/walidboulanouar/freefall,
MIT) y de OpenUltron (github.com/codeWithNitish01/OpenUltron, Apache 2.0), adaptadas, sin copiar código.

## Decisión
- **El botón «Navega con la voz»** va en el mismo lugar y del mismo tamaño que el obturador de la Cámara de Alma, en
  vertical y en horizontal: sale de `ObturadorReglas.lugar` y `ObturadorReglas.lado` (alma-app), nunca de números copiados.
  Si el obturador se mueve, el botón se mueve con él. Estados: quieto · escuchando (onda) · yendo (progreso) · listo.
- Fuera de la llamada, en el navegador (también en una pestaña nueva): al tocarlo escucha; el dictado es del iPhone y,
  cuando se puede, en el teléfono (la voz no sale de él). Con lo dicho a medias ya marca la opción clara y acorta la espera;
  la frase final manda.
- El orden, del más barato al más caro: 1) **atajos** sin modelo (atrás, adelante, recargar, arriba, abajo, al principio,
  al final, «busca en la página X», cancelar); 2) **sin página** (pestaña nueva, el buscador): lo busca en la web con el
  buscador de la barra, elige el sitio que más se parece (**gana el oficial**, como .gob.es, y el del país que se dijo) y
  lo abre; si se pidió algo de adentro, sigue dentro del sitio; 3) **con página**: la **tabla** (hasta 150 elementos con
  rol, nombre, zona, ruta y sitio; lo de un aviso abierto y del menú primero) y un **puntaje local** sin acentos, sin
  palabras vacías y con sinónimos simples (precios = tarifas = pricing); si todo lo pedido ya está en el título o el
  dominio, «Ya estás en…»; 4) solo si duda entre varias, **una** llamada corta al Hub (`navVozElegir`, el modelo rápido,
  como mucho 5 opciones numeradas y «0 = ninguna», 60 por hora por persona); si no contesta en 4 s, va la mejor por
  puntaje; 5) si nada se parece, la web (o el buscador del sitio si se dijo «en esta página»).
- Antes de tocar: el **círculo durazno** marca a dónde va y, justo antes, el JS comprueba que el elemento sigue siendo el
  mismo (mismo rol y nombre, casi en el mismo lugar): si no, `stale_target` y vuelve a leer la página una vez.
- Al llegar: dice en una frase dónde está. Si es un **inicio de sesión**, se detiene: «Aquí está el inicio de sesión. Te
  toca a ti.» Lo que paga, compra, envía, borra o confirma **se marca, pero no se toca**: «si quieres, tócalo tú».

## Por qué
Lo más común (un menú con «Precios», «Contacto», «Mi cuenta») se resuelve en el teléfono, sin red y al instante. La IA
solo entra en la duda y con lo mínimo, así cada pedido cuesta casi nada. Comprobar antes de tocar evita tocar otra cosa
cuando la página cambió sola.

## Lo que no se toca
- Nunca se manda una captura ni lo escrito en la página: al Hub van el pedido y, de cada opción, rol, nombre y ruta.
- Nunca se leen ni se escriben contraseñas, códigos ni tarjetas: con la pausa de privacidad («Te toca a ti») no hay tabla.
- Nada que pague, envíe o borre se toca por voz (el mismo `riesgo` de las manos).
- No se usa durante la llamada con Alma: ahí ella ya maneja el navegador con sus manos.

## Dónde vive
- `apps-script/navegadorvoz.js` (navVozElegir_: la duda entre varias opciones, con tope por hora)
- `apps-script/Código.js` (el caso navVozElegir del enrutador)
- En alma-app (otro repo): Alma/NavegadorVozReglas.swift (reglas puras, con su prueba en Pruebas/NavegadorVoz),
  Alma/NavegadorVoz.swift (escuchar, decidir, ir, decir y el botón BotonNavegaVoz), Alma/ManosAlma.swift («tabla» e «ir»)
  y Alma/ContentView.swift (dibuja el botón encima de la página).
