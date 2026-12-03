# La roca: rueda, ruta y lenguaje corporal

> Estado: **diseño y prototipo, nada construido** (Juan, 3-dic-2026). Prototipo v3 en la **Prueba visual** de la pestaña
> Pruebas. Cada movimiento tiene un **nombre neutro y un ícono propio** que dibuja su camino (Juan, 3-dic-2026): aquí no
> van nombres de personajes ni películas, ni clips, sonidos o dibujos de ellos. La inspiración se anota solo en la
> cartera privada (docs/specs/microproyectos.md, 8 bis). Lo revisa `.github/correcciones.js` (regla `personaje-de-cine`).

## 1. La rueda (mantener presionada la roca)
- **En el centro**: la rueda completa alrededor de la roca (Alma, Claudio, Maricarmen, Creator, Mover).
- **En las 8 posiciones del borde**: un **abanico** que se abre hacia adentro de la pantalla. En las esquinas, un cuarto
  de círculo en diagonal; en el medio de un borde, medio círculo.
- Deslizar el dedo y soltar elige. Claudio y Maricarmen abren la llamada directa con su voz (sin pasar por Alma);
  Creator abre el Modo Creator; **Mover** deja arrastrar la roca (los iPhone actuales no miden la fuerza del dedo).

## 2. Las posiciones y la ruta
- 9 lugares: 8 en el borde (esquinas y medios) y el **centro**. Las 8 del borde forman **la línea**:
  la roca solo viaja por ella.
- **Sentido del reloj**: arriba va de izquierda a derecha, baja por la derecha, abajo va de derecha a izquierda y sube por
  la izquierda.
- En la **fila de arriba** o la **de abajo** puede saltar 2 puntos (de una esquina a la otra, por el medio).
- **Hacia arriba, solo 1 punto** por vez: nada de saltos largos de abajo hasta arriba (tardan y hacen esperar).
- **Casa**: en la app de Alma, el centro; en una página web, abajo al centro (ahí está el menú). Al terminar la
  conversación, vuelve a casa **paso a paso** (una esquina pasa primero por el medio de al lado).

## 3. Siempre viva durante la conversación
- En cualquier posición, mientras hay conversación, la roca **flota** (sube y baja apenas). Fuera de la conversación,
  quieta.
- La energía la pone el **Modo Weebo** que Alma ya mide (0 a 3; en la llamada llega con `nivel_weebo`, en el chat con el
  nivel de `weebo.js`): más nivel, flota un poco más y más rápido.

## 4. Cómo viaja según el Modo Weebo
| Nivel | Estilo | Cómo se ve |
|---|---|---|
| 0 · centro (temas serios) | **Flotar** | Se eleva, se inclina hacia donde va, planea despacio y se asienta |
| 1 · chispa | **Carril** | Sigue la línea en tramos rectos, frena seco en cada punto y se «revisa»; el tramo se enciende |
| 2 · suelta | **Oruga** | Se asoma hacia donde va, duda, rueda con tropezones y llega tímida |
| 3 · Weebo | **Divertido** | Alterna un salto con aplaste, rodar y planeo |

### 4 bis. Los invitados del mes (de temporada)
- Cada mes trae **hasta 4 invitados**: los de la temporada más el robot del mes, que rota. En diciembre: **Noel** (tres
  rebotes de panza y un arco alto, como en trineo), **Duende** (pasitos saltados con prisa y media vuelta al llegar) y
  **Gruñón** (avanza de mala gana, niega… y al final se ablanda con luz cálida). Los demás meses se diseñan uno por uno.
- Según el **día**, unos salen más que otros (el 24 y 25 de diciembre, sobre todo Noel).
- **No se sobreexplotan** (Juan, 3-dic-2026): en una conversación sale **uno solo como mucho**, cuando hay oportunidad
  (tema general y energía 2 o más) y en versión **sutil** (más corto, sin sonido ni temblor). Completo, solo al probarlo.
- La pista del invitado es nuestra (un objeto, una adivinanza o un robot genérico), nunca la silueta de un personaje.

## 5. El lenguaje corporal (los gestos)
| Situación | Gesto | Luz |
|---|---|---|
| Empieza la conversación | Saluda: brinquito y se inclina a un lado y al otro | Cálida, un destello |
| La persona habla | Escucha: se inclina hacia ella y flota más lento | Suave |
| Busca un dato | Piensa: gira a un lado y al otro, escaneando | Pulso |
| Pregunta algo | Curiosa: se ladea y se estira | Se aviva |
| Buena noticia | Se alegra: dos brinquitos con aplaste | Verde suave |
| Problema o tema serio | Se asienta y casi no flota | Ámbar bajo |
| No pudo hacer algo | Niega: sacude a los lados y se encoge | Rojo tenue |
| Terminó algo | Asiente una vez | Verde, un destello |
| Cambia de tema | Viaja al siguiente punto de la línea | — |
| Se despide | Vuelve a casa paso a paso y se queda quieta | Se apaga |

## 6. De dónde sale cada gesto (sin tocar ElevenLabs)
- **Lo lee la app del texto que Alma dice** (la transcripción que ya llega): «cambiando de tema», «otra cosa» → viaja;
  una pregunta → curiosa; «listo», «ya quedó» → asiente; «no pude», «no contestó» → niega; «déjame revisar» → piensa;
  despedida → vuelve a casa. Cuando la persona habla → escucha.
- El nivel del Modo Weebo llega por `nivel_weebo` (ya existe).
- Nada de herramientas nuevas en ElevenLabs ni texto nuevo en el prompt de voz (tope de 42 800 caracteres).
- Un gesto nunca tapa la voz ni la retrasa; con «reducir movimiento» del iPhone, solo cambia la luz.

## 7. Dónde se construye
La roca es una sola (`js/sa-nav.js`, la misma en las páginas y, por `RocaNavegador.swift`, en la app). Las llamadas
directas a Claudio y Maricarmen y el Modo Creator ya existen en la app; la rueda solo las abre.
