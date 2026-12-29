# 227 · Alma expandida y lanzada: la roca llena la pantalla con dos dedos, y con uno abre la voz o el texto
**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué: Alma absorbe la pantalla, el brillo por dentro del borde, el zoom con margen, el Cuadrito) · Claude (técnica: cómo, el brillo Suave de fábrica y la entrada sola apagada; cómo quedó cada choque de gestos)

## Contexto
Juan pidió que, en la calle y en cualquier llamada, Alma se expanda hasta que solo se vean sus ojos, con un brillo suave alrededor por dentro; que
haya un botón para expandir; que dos dedos la agranden siguiendo la mano y, si no se pasa de cierto punto, rebote; y que la información salga un
momento debajo de los ojos. Además, `bindStone` no distinguía el segundo dedo: un zoom corto podía contar como un toque y colgar la llamada.

El mismo día pidió lanzarla: hacia arriba, el chat de voz; hacia abajo, el de texto; en pantalla completa, hacia abajo, un cuadro para escribir o
subir fotos y documentos. «Después de cierto porcentaje de recorrido ya se toma como esa acción, para evitar errores de gestos».

## Decisión
- **Una sola piedra.** No hay otra roca ni otros ojos: crece la de `js/sa-nav.js`. `EXP.fn` le dice en cada cuadro su tamaño y su lugar; el gesto,
  el borde y el Cuadrito viven en `js/alma-expandida.js`.
- **Crece solo por transform** y nunca toma su tamaño real: probado, el navegador se queda dibujando a esa resolución y volver costaba diez veces
  más por cuadro que abrir. Los ojos van en su propia capa, dibujada a su tamaño final desde el principio, y por eso se ven nítidos.
- **Dos dedos nunca cuelgan** (`dosDedos`): al bajar el segundo se suelta el toque, mantener, deslizar y la esfera, hasta que se levantan los dos.
- **Un solo halo:** llena, el halo de la roca queda fuera de la pantalla y el borde usa su mismo degradado. Sigue la frase, no cada sílaba.
- **Siempre hay salida:** Volver a la vista, juntar los dedos, Escape o el fin de la llamada. Un toque suelto no cuelga: enseña Terminar.
- **En la llamada se queda llena** (Juan, 28-dic-2026: «debe permanecer en esa pantalla completa, a menos que el usuario haga zoom out o pida
  mostrar más información»). Solo la sacan la persona (Volver, dos dedos, Escape, Terminar), que pida ver más o el fin de la llamada. Lo decide una
  sola función, `R.sale` (en la app, `AlmaExpandidaReglas.sale`), y todo cierre pasa por ella con su motivo.
  - **Lo que llega solo** (una tarjeta, el chat que abre Alma con mostrar_en_chat, «¡Llegaste!» del transporte) sale en el Cuadrito con **Ver** al
    lado de Volver. El Hub no dice si una tarjeta fue pedida: se sabe por lo que dijo la persona (`pideVer`: «muéstrame», «enséñame», «ver más»).
  - **Un corte no es el fin:** si no colgó la persona, se esperan 3 s; si la llamada vuelve, Alma sigue llena.
  - En una llamada, la que abrió sola el Modo calle tampoco se cierra; al terminar la llamada vuelven sus reglas.
- **El Cuadrito** dice un dato a la vez; el giro le gana a la traducción y esta al mensaje. En Modo calle un mensaje solo dice de quién es.
- **Sola en Modo calle** solo con el interruptor de Ajustes (apagado de fábrica), a pie o en bici y con Alma a la vista. En carro nunca, y si se
  cierra no vuelve en ese recorrido.
- **Brillo Suave de fábrica**, porque Juan lo pidió «no muy fuerte»; Más vivo queda en Ajustes.

- **Lanzarla** (`rocaLanzaDe`, `rocaLanzaMueve`, `rocaLanzaSuelta`) usa la raya, el arrepentirse y el tirón del zoom. Sigue al dedo 1 a 1, luego pesa, y
  si no pasa la raya rebota. Llama a `AlmaChat.abrir` o `AlmaChat.caja` (Decisión 230); si la página no los tiene, a la voz o al chat de siempre.

### Cómo quedó cada gesto sobre Alma
| Gesto | Sin llamada (inicio) | En la llamada | Llena |
|---|---|---|---|
| Un toque | lo de siempre | cuelga (lo de siempre) | enseña Terminar y Escribir |
| Lanzar arriba | voz | cede poquito y rebota: ya hablas | nada |
| Lanzar abajo | texto | texto, y la llamada sigue | la caja de escribir, y la llamada sigue |
| De lado | la esfera de encargo | nada | nada |
| Mantener quieta | la rueda | minimizar y arrastrar | nada |
| Dos dedos | crece | crece | vuelve |

Manda lo primero que el dedo deja claro: 18 px de arriba abajo es lanzar, de lado es la esfera, quieta es la rueda o arrastrar. Ya decidido, no se
cambia a otro gesto; volver al centro o irse de lado antes de soltar es arrepentirse. Un segundo dedo cancela lo del primero.

**Hacia abajo ya no cuelga por error, en ningún lado.** Antes colgaban, y ahora: bajar la piedra abre el texto; jalar hacia abajo el botón minimizado
no hace nada (abierta tiene su botón); bajar la cabeza del chat con una llamada viva vuelve a la llamada; el anillo, que solo sabe arriba y abajo,
pide dos seguidos («Desliza otra vez para terminar»).

## Por qué
Con otra piedra encima habría dos dibujos que mantener iguales y un relevo que se nota. Con la misma, la voz, las expresiones y los avisos siguen solos.

## Lo que no se toca
- El dibujo de la roca y de los ojos, la llamada y la sesión de audio: esto solo cambia tamaño y lugar.
- El orden en `bindStone`: `dosDedos` va antes de cualquier otra cosa del toque; si se mueve, un zoom vuelve a colgar.
- Que ningún deslizamiento hacia abajo llame a `almaEnd` con una llamada viva (lo revisa `alma-lanzar.js`).
- Que la entrada sola nazca apagada: abrir una pantalla sin que la persona la pida, en la calle, es decisión suya.

## Dónde vive
- `js/alma-expandida.js`, `js/sa-nav.js`, `alma/inicio.html`, `js/alma-guia.js`
- Los números: bloque «expandida» de los tokens de la roca (lo copia tools/roca-generar.js a sa-nav y a la app). Las pruebas: `.github/alma-expandida.js`, `.github/alma-lanzar.js` y, con navegador, `.github/alma-expandida-navegador.js`.
