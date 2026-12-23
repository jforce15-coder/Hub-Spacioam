# 188 · El Buscador en paralelo: hasta 15 páginas públicas a la vez, desde GitHub y con un portero
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué: abrir varias pestañas a la vez para comparar, buscar opciones y posibles clientes) · Claude (técnica: cómo)

## Contexto
La búsqueda de siempre de Alma lee resúmenes de buscador. Para comparar precios o armar una lista hay que abrir cada página. Se midieron
los lectores en 17 páginas públicas: Chromium con 5 pestañas, 7 a 9 s y 15 bien; Obscura, 31 s y 14 bien, pero sacó 2 que Chromium no
pudo; juntos, 17 de 17.

## Decisión
- **Corre en GitHub Actions**, con el Chrome que ya trae la máquina. En 12 corridas de «Ver video» la máquina arrancó en unos 7 s (de 2
  a 22). Sumando la búsqueda, la lectura y la respuesta se espera alrededor de un minuto (estimado).
- **Chromium con 5 pestañas**; Obscura 0.2.9 (versión y huella fijas, sin camuflaje) solo cuando falló algo técnico. Si el sitio
  dijo que no (401, 403, 429 o un captcha), no se insiste con otro lector: insistir sería disfrazarse.
- **Solo lo público y permitido**: robots.txt, sin cuentas ni cookies guardadas, y nunca Instagram, Facebook, X ni LinkedIn. El robot se
  presenta con su nombre, AlmaBuscador.
- **El portero**: todo sale por un paso local que resuelve el nombre, se niega si alguna dirección no es pública y se conecta a esa misma.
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
- El paso «Leer», que abre páginas de otros, no tiene la llave del Hub. No se junta con los otros dos.
- Ningún lector sale sin pasar por el portero, y Obscura no lleva su modo de camuflaje.
- El Buscador de Los 4 sigue igual; de ahí se usan la envoltura de datos y la cuenta del costo.

## Dónde vive
- `apps-script/buscarparalelo.js`: el pedido, las direcciones, la comprobación y la respuesta.
- `.github/workflows/buscador-paralelo.yml` y `.github/buscador/buscador.py`: la máquina y los lectores.
- `.github/buscador/portero.py` y `.github/buscador/reglas.py`: el portero y lo que se puede leer.
- `.github/buscador-paralelo.js` y `.github/buscador/prueba.py`: las pruebas; cada regla se quita y su caso falla.
