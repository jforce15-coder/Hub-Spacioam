# 264 · La hoja que manda: un personaje tiene una sola hoja aprobada, fuera de la escena
**Estado:** vigente
**Fecha:** 31-dic-2026 · **Quién decidió:** Juan (la forma: A · Pasos, y que la hoja mande sobre los stills y el video) · Claude (técnica: dónde vive y cómo se sabe que cambió)

## Contexto
Cada escena guardaba su propia copia del personaje: el mismo podía verse distinto en dos escenas y no había un momento de «así se
queda». Los stills y el video que siguen (specs/2026-12-31-creador-hojas-animacion) necesitan una sola verdad de cómo es.

## Decisión
- La hoja tiene cuatro partes, a lápiz y sin costo: Datos, Giro (6 vistas), Caras (12) y Acciones (8); en Datos, además, cada atuendo dibujado. La dibuja solo `js/creador-lapiz.js`.
- «Así se queda» la aprueba. Queda en `hojas.json`, en la carpeta privada del Modo creador, con su versión. La escena guarda la
  referencia (`ref: true`) y al abrirla el personaje sale de su hoja.
- **Aprobada** quiere decir que lo que se ve es igual a lo aprobado: se compara su firma (`firmaHoja`). Un cambio la deja en
  «Cambió», y ese borrador vive en la escena hasta aprobarlo; ahí sube la versión de la misma hoja.
- Del storyboard al movie still se pasa con la hoja aprobada de quienes salen. No se pide en un Video de artista (el artista es la
  persona) ni a una escena que ya iba adelante.
- Cada still guarda con qué versión de cada hoja se hizo y la firma de su panel (`estadoStill`): se rehacen solo los que cambiaron o
  llevan la hoja anterior de alguien que sale en ellos. Los segundos y las notas no lo vuelven viejo.
- Claude puede cambiar un personaje cuando se lo piden, pero nunca aprobarlo ni decir que un still está hecho: lo que mande de eso se ignora.
- Si `hojas.json` no se puede leer, no se guarda encima y se dice.

## El still de cada panel (T2)
- **Apagado de fábrica.** Hacen falta dos propiedades que pone Juan: `CREADOR_TOPE_MES` (US$ al mes, uno solo para todo el Modo creador)
  y `CREADOR_ENCENDIDO` = `si`. Sin tope no enciende, y ningún código las escribe.
- Quien genera recibe la copia exacta de lo que se aprobó: no vuelve a leer la escena ni las hojas.
- Las referencias son las láminas **a lápiz** de la hoja aprobada (entre todos los que salen, 4): dibujarlas no cuesta. Entran al pedir el precio, solo si se dibujaron con la hoja aprobada, y son parte de lo que se aprueba. Se guardan una vez por
  versión de la hoja y desde ahí mandan las guardadas.
- `stills-<escena>.json` dice qué stills hizo el Hub, con qué hoja y versión de cada personaje. Manda sobre lo que diga la escena.
- El precio suma la imagen y lo que Google cobra por leer (texto y láminas) y por pensar, calculado hacia arriba y al centavo de arriba. Se aparta
  eso; después queda lo que Google dice que costó y vuelve la diferencia. Google no deja poner un máximo a lo que piensa: se le pide lo mínimo
  y, si un still sale más caro de lo calculado, se cuenta lo real y no empieza otro que pase del precio aprobado.
- Un still solo empieza si en el tope cabe su precio y un **margen** (`genMargen_`: lo más que el modelo puede escribir y pensar en una
  respuesta; US$0,49 con Nano Banana 3). Es un freno, no una promesa: Google no dice por escrito que ese máximo incluya lo que piensa. Precio y margen
  se apartan juntos; lo que costó se ajusta en el mismo candado que anota el still, y el cierre suelta lo demás. Si se corta a medias, todo
  lo apartado queda contado ese mes; si Google no contesta, el precio y el margen también, y Gasto de Alma lo anota como dudoso.
- Gasto de Alma anota lo que Google cobró por el still, también si no dio foto. El sí solo sirve a la cuenta que vio ese precio.
- Lo que falla se devuelve al tope; lo que no se sabe si salió, no. Una respuesta sin foto cuenta lo que Google diga que gastó o, si no lo dice,
  el precio calculado completo.
- El respaldo no restaura nada del Modo creador: su tope y su encendido los pone Juan.

## Por qué
- **Una copia en cada escena:** es lo que había; dos copias terminan distintas.
- **Aprobar solo al generar el still:** se gastaría antes de haber dicho «así es».

## Lo que no se toca
- La limpieza de `normPersonaje` (lápiz) y la de `creadorHojaLimpia_` (Hub) dan lo mismo: si una cambia y la otra no, una hoja recién
  aprobada aparecería como «Cambió».
- Un dato nuevo en el personaje cambia la firma de las hojas ya aprobadas: se agrega con su valor vacío fuera de la firma.

## Dónde vive
- `js/creador-lapiz.js` (la hoja, la firma y el paso al movie still) · `apps-script/creador.js` (dónde se guarda) · `alma/creador.html`
- `.github/creador-corrido.js` revisa qué stills se rehacen.
- `apps-script/creadorprecio.js` pone la puerta de lo que cuesta: relee la escena y las hojas del Drive, exige la hoja aprobada de quienes
  salen y un sí que vale una vez para ese precio exacto. El último precio visto es el único que vale, lo que se está haciendo
  queda apartado por panel, y el modelo aprobado se usa o no se usa ninguno. Lo revisa `.github/creador-precio.js`.
- `apps-script/creadorstill.js` hace el still, y solo lo llama esa puerta. Lo revisa `.github/creador-still.js`.
- `.github/creador-hoja.js` corre el lápiz y las funciones del Hub con un Drive de mentira.
