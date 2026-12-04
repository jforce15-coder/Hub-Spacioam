# La roca: rueda, ruta y lenguaje corporal

> Estado: **la ruta y el flote (§2-§3) ya están construidos** (Hub #1209 T1, `js/sa-nav.js`), **los 8 movimientos con el
> tema y el choque con el borde (§4)** también (Hub #1209 T2) y **los gestos con su reacción (§5-§6)** también (Hub #1209
> T3) y **los avisos del halo (§6 bis)** también (Hub #1209 T4; Pendientes y Notificaciones ya los encienden en la web,
> 3-dic-2026), **los invitados del mes con «Probar la roca» (§4 bis)** también (Hub #1209 T5) y **la rueda (§1)** también
> (Hub #1209 T6; dónde va la rueda durante la llamada: por decidir). Diseño y prototipo (Juan, 3-dic-2026). Prototipo v3 en la **Prueba visual** de la pestaña
> Pruebas. Cada movimiento tiene un **nombre neutro y un ícono propio** que dibuja su camino (Juan, 3-dic-2026): aquí no
> van nombres de personajes ni películas, ni clips, sonidos o dibujos de ellos. La inspiración se anota solo en la
> cartera privada (docs/specs/microproyectos.md, 8 bis). Lo revisa `.github/correcciones.js` (regla `personaje-de-cine`).

## 1. La rueda (mantener presionada la roca)
- **En el centro**: la rueda completa alrededor de la roca (Alma, Claudio, Maricarmen, Creator, Mover).
- **En las 8 posiciones del borde**: un **abanico** que se abre hacia adentro de la pantalla. En las esquinas, un cuarto
  de círculo en diagonal; en el medio de un borde, medio círculo.
- Deslizar el dedo y soltar elige. Claudio y Maricarmen abren la llamada directa con su voz (sin pasar por Alma);
  Creator abre el Modo Creator; **Mover** deja arrastrar la roca (los iPhone actuales no miden la fuerza del dedo).

### Lo construido (Hub #1209 T6)
- **Cuándo sale**: fuera de una llamada, al mantener presionada la roca (el botón, o la piedra quieta del inicio) 420 ms.
  **En la llamada nada cambia**: mantener minimiza o mueve como antes. **Dónde va la rueda durante la llamada: por decidir**
  (Juan). También se abre con el teclado (tecla de menú o Mayús+F10) o con clic derecho.
- **Qué opciones** (`rocaRuedaOpciones`): solo lo que ese lugar y esa persona pueden abrir, en orden. Alma, si la página
  tiene su voz (o en la app). **Claudio y Creator**, solo el administrador principal (Creator sigue el permiso de hoy).
  **Maricarmen**, solo dentro de la app de iPhone (es su voz local) y para el principal. **Mover**, siempre que la roca
  se pueda mover. Si quedan solo Alma y Mover, sale igual; si queda solo Mover, la roca se mueve como antes, sin rueda
  (`rocaMantener`). Una página puede quitar opciones con `rueda: { sin: [...] }` o apagarla con `rueda: false`.
- **Dónde** (`rocaRuedaGeometria`): en el centro, rueda completa; en las 8 del borde, abanico hacia adentro. Ninguna
  opción sale del área segura, ninguna queda a menos de 52 px de otra y ninguna tapa la roca. Los números están en
  `ds/tokens/roca.json` → `rueda`.
- **Elegir** (`rocaRuedaElige`): deslizar resalta, soltar abre. Soltar en el centro (zona muerta) o afuera cierra sin hacer
  nada. Soltar sin moverse deja la rueda abierta para tocar una opción. Tocar fuera o Escape la cierra.
- **Mover** entra al arrastre de hoy: aparecen los puntos y el próximo toque arrastra la roca (6 s para empezar).
- **Adónde va cada opción**. En la app (las páginas por el puente `alma`, accion `rueda`; el navegador por `almaRoca`, tipo
  `rueda`): Swift abre Alma, la llamada directa con Claudio, la de Maricarmen o el Modo Creator. En la web: Alma como
  siempre, Claudio abre su página (`alma/claudio.html`) y Creator la suya (`alma/creator.html`); Maricarmen no sale.
- **Cuándo la llamada es con Claudio**: la app avisa a la roca con `SANav.rocaAgente("claudio")` (marca
  `data-voz-agente`, lo mismo que lee `viajeConClaudio`), y vuelve a `"alma"` al terminar.
- **Accesible**: cada opción es un botón con su nombre para el lector de pantalla, dentro de un diálogo; Escape cierra y
  el foco vuelve a la roca. Con reducir movimiento, sin animación. Sin sonido; solo una vibración corta (8 ms) al abrir.
- Para probarla: `SANav.rocaRueda(true)` la abre, `SANav.rocaRueda("alma")` elige, `SANav.rocaRueda(false)` la cierra.
  Lo revisa `.github/roca-rueda.js`.

## 2. Las posiciones y la ruta
- 9 lugares: 8 en el borde (esquinas y medios) y el **centro**. Las 8 del borde forman **la línea**:
  la roca solo viaja por ella.
- **Sentido del reloj**: arriba va de izquierda a derecha, baja por la derecha, abajo va de derecha a izquierda y sube por
  la izquierda.
- En la **fila de arriba** o la **de abajo** puede saltar 2 puntos (de una esquina a la otra, por el medio).
- **Hacia arriba, solo 1 punto** por vez: nada de saltos largos de abajo hasta arriba (tardan y hacen esperar).
- **Casa**: en la app de Alma, el centro; en una página web, abajo al centro (ahí está el menú). Al terminar la
  conversación, vuelve a casa **paso a paso** (una esquina pasa primero por el medio de al lado), por el lado más corto y
  con una pausa corta entre punto y punto; ahí se queda quieta hasta que vuelvas a hablar.
- **Cambio de tema** = un viaje al siguiente punto. Se lee en lo que Alma dice («cambiando de tema», «otra cosa:», «por
  cierto», «y sobre…»; no «¿necesitas otra cosa?» ni «y sobre todo»). La **despedida** («hasta luego», «adiós», «que
  descanses»…) gana: vuelve a casa. En la app de Alma, colgar también la regresa paso a paso.
  **También es cambio de tema** (Hub #1212, Juan 3-dic-2026): que el tema de la conversación pase a otra categoría
  (`rocaTema`: general → serio, salud → familia…; general → general no) o que llegue un tablero de tema nuevo (no el de
  reposo). Entre viaje y viaje de tema pasan **al menos ~20 s** (`viajes.tema_min_ms`): no se mueve a cada frase
  (`rocaTemaCambio`, `rocaTemaEspera`).
- **Tamaño al viajar** (decisión de Juan pendiente; va la recomendada): al salir del centro se achica al tamaño botón y en
  casa recupera el suyo. Se cambia sin tocar código en `ds/tokens/roca.json` → `viajes.grande`: «achica» o «quieta» (la
  piedra grande no sale del centro).
- No viaja en el chat, con el menú abierto, mientras la arrastras ni cuando la página la puso en otro lugar. Siempre entera
  dentro de la pantalla (`rocaEncaje`).
- **Con la tarjeta o el tablero de la llamada** (Hub #1212): la página dice qué lugares de la línea deja libres
  (`SANav.escena({ …, libres, tema })`) y la roca viaja solo por ellos, sin tapar la tarjeta (`rocaPuedeViajar`,
  `rocaSiguienteLibre`). Con el tablero (abajo a la derecha) viaja a abajo a la izquierda y los botones de la llamada pasan
  a la derecha (`data-roca-lugar="bl"` en `<html>`); con la tarjeta de siempre (arriba), por la fila de arriba. Si no queda
  nada libre más adelante, vuelve a su lugar del tablero; al despedirse, también. Sin la llamada, el tablero la ancla como
  siempre.
- Al ir del centro al chat o al tablero (y de vuelta) sigue las líneas, no la diagonal (Juan, 3-dic-2026): primero de
  lado y luego abajo (cc → mr → br); al volver, primero sube y luego de lado (`rocaPrimerEje`, `piedraPorLinea`).
- En el código: `rocaSiguiente`, `rocaPasoACasa`, `rocaCambioDeTema`, `rocaDespedida`, `rocaEstilo`, `rocaViaje` y
  `rocaTrayecto` (funciones puras de `js/sa-nav.js`; las prueba `.github/roca-ruta.js`). Hoy viaja la piedra de la
  conversación al centro (app y web); la llamada minimizada en el botón todavía no viaja.

## 3. Siempre viva durante la conversación
- En cualquier posición, mientras hay conversación, la roca **flota** (sube y baja apenas). Fuera de la conversación,
  quieta.
- La energía la pone el **Modo Weebo** que Alma ya mide (0 a 3; en la llamada llega con `nivel_weebo`, en el chat con el
  nivel de `weebo.js`): más nivel, flota un poco más y más rápido (de 3,4 a 2,1 s por vuelta) y viaja más rápido. Cuánto
  sube y baja es **proporcional a su tamaño** (Hub #1212): de ~1,5 % del diámetro con energía 0 a ~3 % con energía 3, nunca
  menos de 2 a 5 px (`rocaFlotePx`, `viajes.energia.flote_pct` y `flote_px`). Llega a la roca con `SANav.rocaEnergia(n)`
  (el evento «personalidad» de la app y `nivel_weebo` en la web); cada conversación empieza en **1** (`viajes.energia.inicio`)
  para que el flote se note desde el principio.
- Con «reducir movimiento» no flota y cambia de lugar sin animación ni cometa.

## 4. Cómo viaja: el tema y el Modo Weebo (construido, Hub #1209 T1 y T2)
**El tema manda antes que la energía.** El **tema de la conversación** se lee en el teléfono, con palabras claras de lo que
dicen Alma y la persona, sin IA ni costo (`rocaTema`): **salud**, **familia**, **bienestar**, **crecimiento** (personal),
**serio** (dinero, pagos, contratos, problemas, quejas, urgencias…) o **general** si nada coincide. Lo fija el último texto
que tiene uno; un cambio de tema sin tema claro vuelve a general; cada conversación empieza en general.

| Cuándo | Movimiento | Cómo se ve |
|---|---|---|
| Hablando con Claudio | **Correteo** | Muchos pasitos rápidos y bajos; al llegar, toc-toc (dos brinquitos) |
| Salud | **Globo** | Lento y blandito: se bambolea de un lado al otro y se infla un poco |
| Familia, bienestar, crecimiento | **Sereno** | Muy lento, como hoja sobre agua quieta: se mece cada vez menos, respira y deja una **onda** |
| Serio | **Carril** (85 %) o **Flotar** | Casi siempre por el Carril, con su cometa |
| General · energía 0 | **Carril** 75 % · **Flotar** 25 % | Flotar: se eleva, se inclina hacia donde va, planea y se asienta. Carril: tramos rectos, frena seco y se «revisa» |
| General · energía 1 | **Carril** 40 % · **Zancada** 30 % · **Globo** 30 % | Zancada: mira hacia donde va y avanza en 2 a 4 pasos largos y bajos, con pausas |
| General · energía 2 | **Carril** 15 % · **Oruga** · **Zancada** | Oruga: se asoma, duda, rueda con tropezones y llega tímida |
| General · energía 3 | **Revoloteo** | Sube hacia adentro de la pantalla, aletea con un temblor rápido, da un rizo chico y llega flotando |

- El **Carril** deja su **cometa** (una cola corta de luz detrás, de 70 px y ~260 ms como mucho; nunca una línea). La
  **onda** del Sereno son dos anillos muy suaves que se abren y se apagan en el mismo lienzo del cometa.
- **Choque con el borde**: al llegar, solo con tema general, a veces (energía 1: 15 %, 2: 35 %, 3: 60 %; nunca con energía
  0) va hacia la pared más cercana, se aplasta contra ella, se despega y vuelve a su lugar. Siempre entera dentro de la
  pantalla. Nunca con tema serio, de salud, familia, bienestar o crecimiento, con «reducir movimiento», en el chat, mientras
  la arrastras ni con el menú abierto.
- En la llamada **no suena nada** (ni acorde ni toc-toc): solo el movimiento. Con «reducir movimiento», ningún estilo anima.
- Todos los números (duraciones, alturas, pasos, la tabla por tema y por energía, la probabilidad del choque, la onda)
  están en `ds/tokens/roca.json` → `viajes` (`estilos`, `temas`, `claudio`, `choque` y uno por movimiento).
- En el código (`js/sa-nav.js`, funciones puras que prueba `.github/roca-estilos.js`): `rocaTema`, `rocaEstiloPara`,
  `rocaChoca`, la tabla `TR` de `rocaTrayecto` (los 8 movimientos) y `rocaChoque`. Lo de afuera: `viajeTemaDe` (lee el
  tema), `viajeConClaudio` (la página marca `data-voz-agente="claudio"` desde `js/alma-voz.js`), `viajeChoque` y `viajeOnda`.
- La rueda (§1) ya está (T6). Los gestos (§5) ya están (T3) y los invitados (§4 bis), también (T5).

### 4 bis. Los invitados del mes (de temporada) — construido (Hub #1209 T5)
- Cada mes trae **hasta 4 invitados**: los de la temporada más el robot del mes, que rota. En diciembre: **Noel** (tres
  rebotes de panza y un arco alto, como en trineo), **Duende** (pasitos saltados con prisa y media vuelta al llegar) y
  **Gruñón** (avanza de mala gana, niega… y al final se ablanda con luz cálida). Los demás meses se diseñan uno por uno.
- Según el **día**, unos salen más que otros (el 24 y 25 de diciembre, sobre todo Noel).
- **No se sobreexplotan** (Juan, 3-dic-2026): en una conversación sale **uno solo como mucho**, cuando hay oportunidad
  (tema general y energía 2 o más) y en versión **sutil** (más corto, sin sonido ni temblor). Completo, solo al probarlo.
- La pista del invitado es nuestra (un objeto, una adivinanza o un robot genérico), nunca la silueta de un personaje.
- **Lo construido (T5)**: los robots que rotan son **Brinco** (dos brincos con ganas; completo, una vuelta entera),
  **Chatarra** (avanza traqueteando y se asienta), **Esquive** (arranca rápido, esquiva de lado y frena exacto) y **Gigante**
  (tres pasos pesados; completo, cada paso hace temblar un poco la pantalla). El robot del mes es `robots[(mes − 1) % 4]`
  (diciembre: Gigante). Los demás meses, por ahora, solo su robot.
- **Pesos por día en diciembre**: del 1 al 15 más el Duende; del 16 al 23 parejos; el 24 y 25 sobre todo Noel (el robot
  nunca); desde el 26, más el robot.
- **Cuándo sale** (`rocaInvitadoSale`): como mucho uno por llamada (se marca usado hasta colgar), solo con tema general y
  energía 2 o más, y aun así a veces (60 %); nunca con «reducir movimiento», hablando con Claudio ni de vuelta a casa.
- **Sutil en la conversación**: amplitudes al 55 % y un poco más corto, sin vuelta entera, sin temblor de pantalla y **sin
  sonido**. Mientras viaja, su **objeto** (la pista A: regalo, gorro con cascabel, nubecita, huella…; dibujos propios de 34
  × 20) va chiquito junto a la roca (aria-hidden) y se va al llegar. Noel, Duende y Gruñón encienden un poco la luz de adentro.
- **«Probar la roca»** (Ajustes › Personalidad, **solo el administrador principal**): un escenario con la misma roca y
  botones de 44 px o más para los 8 movimientos, los 7 invitados (sutil o completo), los 8 gestos y los 4 avisos, cada uno
  con cómo se ve y cuándo sale. Completo, solo aquí: la vuelta entera, el temblor y, en Noel, un cascabel propio (WebAudio
  local). Sin red y sin guardar nada. Con «reducir movimiento», los invitados no salen.
- Los números (lista, temporada, pesos, prob, energía mínima, factor sutil, la pista y los de cada invitado con su objeto y
  su descripción) están en `ds/tokens/roca.json` → `invitados`.
- En el código (`js/sa-nav.js`, funciones puras que prueba `.github/roca-invitados.js`): `rocaInvitadosDelMes`,
  `rocaPesosDia`, `rocaInvitadoHoy`, `rocaInvitadoSale` y las trayectorias de cada invitado en la tabla `TR` de
  `rocaTrayecto` (con `o.sutil`). Lo de afuera: `viajeIr` (elige al invitado), `invPista` (su objeto), `viajeLuz`, y
  `SANav.rocaProbar(k, completo, el)` / `SANav.rocaInvitados()` para «Probar la roca» (`alma/inicio.html`).

## 5. El lenguaje corporal (los gestos) — construido (Hub #1209 T3)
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

- **Sobre el cuerpo, sin moverse de su punto**: el gesto se suma al flote y al viaje (no los interrumpe). Un gesto a la
  vez: el nuevo entra solo si el anterior ya pasó la mitad, y lo que quedaba del anterior se apaga suave (sin saltos).
- **La luz**: cada gesto sube un poco el brillo y el halo de la roca (cuánto, en los tokens); el color va en su reacción.
- **La reacción**: una tarjetita con **una palabra y un color** (el de una esfera): «¡Hola!», «Veamos…», «¿Mmm?», «¡Bien!»,
  «Uy…», «Listo». Flota **aparte**, a 12 px o más de la roca y de los subtítulos (nunca encima), la sigue con un poco de
  retraso y se va sola a los 2,6 s. Sale solo con energía 2 o más del Modo Weebo, salvo «no pudo», que siempre la lleva.
  Escucha y seria no llevan reacción. No sale si hay un GIF a la vista (la ventana del GIF o la broma), en el chat ni con
  «reducir movimiento».
- **Dentro del chat**: no hay viaje y el gesto es solo la luz. **Con «reducir movimiento»**: solo la luz. **Sin sonido**.
- Los números (duración, alturas, giros, luz, flote, la palabra y el color de cada uno, y la reacción) están en
  `ds/tokens/roca.json` → `gestos`.

## 6. De dónde sale cada gesto (sin tocar ElevenLabs)
- **Lo lee la app del texto que Alma dice** (la transcripción que ya llega): «cambiando de tema», «otra cosa» → viaja;
  una pregunta → curiosa; «listo», «ya quedó» → asiente; «no pude», «no contestó» → niega; «déjame revisar» → piensa;
  despedida → vuelve a casa. Cuando la persona habla → escucha.
- El nivel del Modo Weebo llega por `nivel_weebo` (ya existe).
- Nada de herramientas nuevas en ElevenLabs ni texto nuevo en el prompt de voz (tope de 42 800 caracteres).
- Un gesto nunca tapa la voz ni la retrasa; con «reducir movimiento» del iPhone, solo cambia la luz.
- Cómo se lee (`rocaGesto`): de Alma, «no pude», «no encontré», «no contestó», «hubo un error» → **no pudo** (gana); el
  saludo al empezar («hola», «buenos días») → **saluda**; «qué bien», «excelente», «felicidades», «buenas noticias» →
  **se alegra**; «listo», «hecho», «ya quedó», «ya lo envié» → **listo** (no «¿listo…?»); «déjame revisar», «un momento»,
  «estoy revisando» → **piensa**; si termina en «?» → **pregunta**; un tema serio (`rocaTema`) → **seria**. Al despedirse,
  ningún gesto: vuelve a casa. Cuando la persona habla → **escucha**.
- Nunca bloquea: lo que dice Alma va primero al subtítulo y al chat; la lectura del gesto se agenda después (`setTimeout 0`).
- En el código (`js/sa-nav.js`, funciones puras que prueba `.github/roca-gestos.js`): `rocaGesto`, `rocaGestoCurva` (la
  curva de cada gesto, que empieza y termina en neutro), `rocaReacSale` (si sale la reacción), `rocaReacLugar` y
  `rocaReacToca` (dónde va sin tapar la roca ni los subtítulos). Lo de afuera: `gestoOye` (desde `h.message`), `gestoPon`,
  `gestoPaso` (cuadro a cuadro con el viaje), `gestoTf` y `gestoLuz` (en `stoneRender`), `gestoReac` (`.san-reac`) y
  `gestoGif`. Para probarlo a mano: `SANav.rocaGesto("alegra")`.

## 6 bis. Los avisos del halo — el mecanismo construido (Hub #1209 T4)
La roca avisa **desde su halo** que hay algo para ti, con la misma roca en todas las páginas. **Sin sonido ni vibración.**

| Aviso | Cómo se ve | Color (clave de halo de los tokens) |
|---|---|---|
| **Suave** | Un respiro de luz lento y tenue (una vez cada ~5 s) | El halo de siempre (`estados.alma`) |
| **Importante** | Un pulso más marcado (una vez cada ~2,4 s) y el anillo teñido | Azul (`esferas.comunidad`) |
| **Urgente** | El pulso más rápido y el más visible (~1 por segundo), sin parpadeo: nunca más de 3 por segundo ni destellos | Coral (`esferas.proposito`) |
| **De Claudio** | El halo con el degradado de Claudio y el anillo ámbar | Ámbar (`estados.claudio`) |

- **Uno solo a la vez**, por prioridad: urgente > importante > de Claudio > suave. Al cambiar, el viejo se va y el nuevo
  entra con un fundido corto (sin saltos).
- **Dónde**: en la roca fuera de la conversación (el botón del Hub y la roca quieta del inicio de la app, a toda luz) y en
  la conversación (la piedra del centro, el chat y el botón minimizado con la voz) **más tenue** (45 %). Se **suma** al
  halo, a la voz y a los gestos: una capa del color del aviso alrededor, el anillo teñido y un poco más de luz adentro;
  nunca los tapa.
- **Con «reducir movimiento»**: sin pulsos; el aviso es un cambio fijo de luz y color del halo.
- **Tocar la roca** con un aviso hace lo mismo de siempre.
- **Accesible**: el lector de pantalla dice el aviso («Alma tiene algo urgente», «Claudio tiene algo para ti»).
- **Qué los enciende: Pendientes y Notificaciones** (Juan, 3-dic-2026: «las notificaciones también deben animar el botón
  roca»). Cada vez que la página trae Pendientes o Notificaciones, `rocaAvisoDeDatos` mira **solo lo nuevo** desde que
  miraste y elige uno:
  | Lo nuevo | Aviso |
  |---|---|
  | Algo de nivel 1 (un huésped que espera, algo escalado, una promesa vencida: el mismo nivel de la notificación hablada, `avisoNivel_`) | **Urgente** |
  | Lo de Claude o Claudio (una pregunta de Claudio, un cambio, una sesión de Claude Code que te espera) | **De Claudio** |
  | Lo demás de Pendientes (espera tu sí) o un aviso que pide algo de ti (nivel 2) | **Importante** |
  | Cualquier otra notificación nueva | **Suave** |

  Lo que Alma está vigilando no enciende nada (no espera tu sí). **Se apaga al abrir** Notificaciones (lo que llegó antes
  de abrirla, la misma hora que el número de la campana, `sa_noti_visto`) o Pendientes (las tarjetas que viste,
  `sa_pend_visto`); solo vuelve a encenderse con algo nuevo. El Hub manda el `nivel` (1, 2 o 3) en cada tarjeta y aviso
  (`apps-script/pendientes.js`). Usa el motivo «datos»: no apaga los avisos de otras fuentes. La jornada de Alma (#1036)
  sigue igual: lo que dice por voz y cuándo no cambia.
- La puerta: `SANav.rocaAviso(nivel, on, motivo)` («suave», «importante», «urgente» o «claudio»; `on` false lo quita;
  `motivo` dice de quién es, así varias fuentes conviven y cada una quita solo el suyo) o, sin depender de que sa-nav ya
  haya cargado, `window.dispatchEvent(new CustomEvent("sa-roca-aviso", { detail: { nivel, on, motivo } }))`.
  `SANav.rocaAvisos()` dice cuáles están encendidos.
- Los números (periodo, amplitud, opacidad, luz, tinte, el valor fijo con reducir movimiento, el color, el texto, lo tenue
  en la conversación y el fundido) están en `ds/tokens/roca.json` → `avisos`.
- En el código (`js/sa-nav.js`, funciones puras que prueba `.github/roca-avisos.js`): `rocaAvisoGana` (cuál se ve),
  `rocaAvisoCurva` (su luz, halo y tinte en el tiempo) y `rocaAvisoDeDatos` (qué enciende lo nuevo de Pendientes y
  Notificaciones; lo cablea `avisoDatos`). Lo de afuera: `avisoPon`, `avisoPaso`, `avisoBucle` (el botón),
  `avisoPinta` (en `stoneRender` para la piedra), `avisoAria`. La roca nativa de la app (`RocaAlma.swift`) todavía no los
  muestra.

## 7. Dónde se construye
La roca es una sola (`js/sa-nav.js`, la misma en las páginas y, por `RocaNavegador.swift`, en la app). Las llamadas
directas a Claudio y Maricarmen y el Modo Creator ya existen en la app; la rueda solo las abre.
