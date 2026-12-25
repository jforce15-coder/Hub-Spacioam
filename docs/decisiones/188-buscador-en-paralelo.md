# 188 · El Buscador en paralelo: hasta 15 páginas públicas a la vez, desde GitHub y con un portero
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué: abrir varias pestañas a la vez para comparar, buscar opciones y posibles clientes) · Claude (técnica: cómo)

## Contexto
La búsqueda de siempre de Alma lee resúmenes de buscador. Para comparar precios o armar una lista hay que abrir cada página. Se midieron
los lectores en 17 páginas públicas: Chromium con 5 pestañas, 7 a 9 s y 15 bien; Obscura, 31 s y 14 bien, pero sacó 2 que Chromium no
pudo; juntos, 17 de 17.

## Decisión
- **Corre en GitHub Actions**. En 12 corridas de «Ver video» la máquina arrancó en unos 7 s (de 2 a 22). Bajar la imagen de la caja (1 GB)
  tardó 26 s en una prueba fuera de GitHub. Con la búsqueda, la lectura y la respuesta se esperan de uno y medio a dos minutos (estimado).
- **La caja**: Chromium y Obscura corren en un contenedor sin red, con un usuario sin permisos (ni forma de ganarlos), sin dónde
  escribir, con topes de memoria y de procesos, y con la imagen fijada por su digest. El pedido entra por la entrada del programa y lo
  leído sale por su salida: no comparten ninguna carpeta donde la caja pueda escribir. Los lectores comprueban que están ahí antes de
  abrir nada. Dentro, Chromium va sin su propia caja, a propósito, porque pide permisos que el contenedor no da.
- **Chromium con 5 pestañas**; Obscura 0.2.9 (versión y huella fijas, sin camuflaje) solo cuando falló algo técnico. Si el sitio
  dijo que no (401, 403, 429 o un captcha), no se insiste con otro lector: insistir sería disfrazarse.
- **Solo lo público y permitido**: robots.txt, sin cuentas ni cookies guardadas, y nunca Instagram, Facebook, X ni LinkedIn. El robot se
  presenta con su nombre, AlmaBuscador.
- **El portero**: corre en otro contenedor, el único con red, y la caja solo lo alcanza por un socket. Resuelve el nombre, se niega si
  alguna dirección no es pública y se conecta a esa misma. Solo http y https, también en las redirecciones de robots.txt.
- **Lo leído es un dato de afuera**: fuera de la caja se revisa entero (tamaño, forma y medidas) y, si algo no calza, no se usa. La
  respuesta queda en el historial entre <datos_web>, la envoltura de siempre, y la pantalla no la muestra.
- **Nada inventado**: las direcciones salen de la búsqueda o de la persona; el modelo que lee no tiene herramientas y solo señala página
  y dato; el código comprueba que nombre, números y contacto estén en esa página y pone el enlace.
- **Posibles clientes**: solo empresas, con el contacto que publican en su propio sitio. La lista queda en la hoja privada del Hub.
- **Topes**: 15 páginas, 3 por sitio, 3 búsquedas y una lectura por pedido; 20 pedidos al día. Costo estimado: de 0,06 a 0,12 US$ por pedido,
  anotado en cada uno. Solo administradores, por escrito, y nace apagado (BUSCADOR_PARALELO).

## Por qué
Con Cloud Run arrancaría unos 15 s antes (estimado, no medido), pero pide una instalación, una cuenta de servicio y otra llave. GitHub
ya está conectado y no cuesta en un repo público. Si un minuto se siente largo, se cambia solo el lugar donde corre: el Hub manda un id y
recibe lo leído igual.

El robots.txt se lee con reglas propias porque el lector que trae Python no entiende los comodines y entraría donde no debe.

## Lo que no se toca
- El repo y los registros son públicos: el pedido, las direcciones y lo leído nunca se imprimen, ni van en el nombre de la corrida, ni
  quedan como artefacto. A GitHub viaja solo el id.
- La llave del Hub solo está en «Pedir» y «Entregar». Lo que se instala va antes, con huellas; «Entregar» corre solo si «Cerrar» comprobó
  que la caja ya no existe.
- La caja no tiene red ni carpeta donde escribir, y sus argumentos viven en un solo lugar (`caja.py`), que es lo que corre la prueba.
- Si Chromium no abre, no se lee: nunca se reintenta con menos protección. Obscura no lleva su modo de camuflaje.
- La imagen (`caja.py`) y Playwright (`requisitos.txt`) suben de versión juntos, con su digest y sus huellas nuevas.
- El Buscador de Los 4 sigue igual; de ahí se usan la envoltura de datos y la cuenta del costo.

## Dónde vive
- `apps-script/buscarparalelo.js`: el pedido, las direcciones, la comprobación y la respuesta.
- `.github/workflows/buscador-paralelo.yml` y `.github/buscador/buscador.py`: la máquina y los lectores.
- `.github/buscador/caja.py` (con sus huellas en requisitos.txt, al lado): los contenedores, lo que se instala y la revisión de lo leído.
- `.github/buscador/portero.py` y `.github/buscador/reglas.py`: el portero y lo que se puede leer.
- `.github/buscador-paralelo.js` y `.github/buscador/prueba.py`: las pruebas; cada regla se quita y su caso falla. Con
  la opción --docker, la caja de verdad (`.github/workflows/buscador-caja.yml`).

## Lo que se acepta y queda para después
- Chromium corre sin su caja interna porque ya corre dentro de la nuestra. Una página hostil podría falsear lo leído de otra en ese mismo pedido; por eso cada opción lleva su enlace y Alma nunca compra ni escribe con eso.
- Más adelante: «Leer» en un trabajo aparte, sin secretos, y el portero sin salida a redes internas también desde el cortafuegos.
