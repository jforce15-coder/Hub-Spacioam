# Spec: esfera-pestana

## Problema
Juan quiere pedirle algo a Los 4 Fantásticos sin abrir el chat: «si presionamos a alma y hacemos swipe hacia alguno de los
lados, debería salir de alma una nueva esfera […] cuando suelto el dedo, se ponen a trabajar los 4 fantásticos. Y ya solo
me dice a mí si necesita algo […] login […] o que yo tome una decisión». Hoy el pedido sale del chat y no queda en el inicio
nada que diga «aquí va este encargo».

## Solución
En el inicio, presionar la roca de Alma y deslizar enseguida a un lado hace nacer una esfera del material de Alma hacia ese
lado. Mientras el dedo sigue abajo, Alma escucha el encargo (la esfera late con la voz y el texto se ve debajo). Al soltar,
la esfera se vuelve una pestaña de agente con su nombre, Los 4 se encienden y trabajan en ese pedido. Solo buscan a Juan con
el aviso «Te toca a ti» (entrar a una cuenta) o cuando hay que decidir; la decisión sale de la esfera (p. ej. 3 tiendas).
Mantener quieto sigue abriendo la rueda de hoy.
Tocar una esfera abre la **mesa de trabajo**: de 2 a 4 ventanas de navegador de Los 4 en mosaico (cada una con el color de
su agente, su instrucción y su estado en la píldora, como «Navegador · conectado»), una ventana con el chat con Alma y el
botón grande de grabar del Estudio, que manda notas de voz al chat. La esfera que sale de Alma es una de esas ventanas.

## Historias de usuario
### H1 · Nace la esfera (P1)
Como administrador principal, puedo presionar a Alma en el inicio y deslizar a un lado para que salga una esfera nueva.
**Por qué esta prioridad:** sin el gesto no hay nada.
**Prueba sola:** en el banco, el dedo en Alma y deslizar: sale la esfera hacia ese lado; dejarlo quieto abre la rueda.
**Escenarios:** 1. **Dado** el inicio sin llamada, **cuando** presiono a Alma y deslizo más de 18 px a un lado antes de
0,42 s, **entonces** nace una esfera hacia ese lado. 2. **Dado** el mismo inicio, **cuando** dejo el dedo quieto,
**entonces** sale la rueda como hoy. 3. **Dado** un toque corto, **entonces** pasa lo de siempre.

### H2 · Digo el encargo sosteniendo (P1)
Como administrador principal, mientras sostengo el dedo digo el encargo y lo veo escrito; la esfera late con mi voz.
**Por qué esta prioridad:** el encargo es lo que Los 4 van a hacer.
**Prueba sola:** en el banco, el encargo de ejemplo se escribe mientras sostienes.
**Escenarios:** 1. **Dado** una esfera recién nacida, **cuando** hablo, **entonces** veo el texto debajo de Alma y la
esfera late con cada palabra.

### H3 · Al soltar, la esfera es una pestaña y Los 4 trabajan (P1)
Como administrador principal, al soltar el dedo la esfera se queda en su lugar con el nombre del encargo y Los 4 empiezan.
**Por qué esta prioridad:** es el «se ponen a trabajar» del pedido.
**Prueba sola:** en el banco, al soltar se encienden los 4 puntitos, la esfera dice «trabajando» y Alma lo confirma con voz.
**Escenarios:** 1. **Dado** un encargo dicho, **cuando** suelto, **entonces** la esfera va a su lugar (A órbita · B borde ·
C píldora), Los 4 se encienden y Alma dice que ya están en eso. 2. **Dado** que tocan la esfera, **entonces** se abre su
pestaña. 3. **Dado** que Los 4 ya trabajan en otra, **entonces** la nueva espera en fila con su número.

### H4 · Solo me buscan para entrar a una cuenta (P2)
Como administrador principal, si un agente necesita que entre a una cuenta, me sale el aviso «Te toca a ti» con «Listo,
sigue», el mismo PiP de cuando un agente se traba.
**Por qué esta prioridad:** el pedido dice «solo me dice a mí si necesita algo»; el PiP ya existe (otra sesión).
**Prueba sola:** en el banco, Momentos › «Pide entrar a la cuenta».
**Escenarios:** 1. **Dado** una esfera trabajando, **cuando** el Navegador necesita entrar, **entonces** la esfera late en
azul y sale «Te toca a ti»; **cuando** toco «Listo, sigue», **entonces** sigue trabajando.

### H5 · La decisión se ve en la esfera (P1)
Como administrador principal, si el resultado es elegir (p. ej. en cuál tienda comprar), las opciones salen de la esfera y
elijo ahí mismo.
**Por qué esta prioridad:** es la última frase del pedido.
**Prueba sola:** en el banco, Momentos › «Resultado: elegir» y tocar una tienda.
**Escenarios:** 1. **Dado** un resultado con 3 tiendas, **entonces** salen de la esfera (A abanico · B hoja · C tarjeta);
**cuando** toco una, **entonces** queda elegida y Alma dice que sigue con esa; pagar vuelve a pedir el sí de Juan.

### H6 · La mesa de trabajo (P1)
Como administrador principal, veo a Los 4 trabajando en sus ventanas de navegador (Hospitable con mi sesión abierta, mi
Airbnb, el encargo de la esfera) junto al chat con Alma, y le dejo notas de voz con el botón grande de grabar.
**Por qué esta prioridad:** es cómo Juan quiere ver a Los 4 trabajar (captura del iPad, 13-dic-2026).
**Prueba sola:** en el banco, tocar una esfera (o Momentos › Mesa de trabajo) y tocar el botón grande dos veces.
**Escenarios:** 1. **Dado** dos encargos fijos y una esfera, **cuando** abro la mesa, **entonces** veo 3 ventanas, cada una
con el color de su agente y su estado, y el chat. 2. **Dado** la mesa abierta, **cuando** grabo una nota de voz, **entonces**
entra al chat como nota con su texto y Alma contesta a qué ventana se la pasó. 3. **Dado** una ventana que pide entrar a una
cuenta, **entonces** se ve en azul con «te toca» y el formulario en su miniatura.

## Requisitos
- **R-01**: El gesto vive solo en la piedra quieta del inicio, fuera de una llamada, y solo para el administrador principal
  (como cuatroHerramienta_).
- **R-02**: Mantener quieto 420 ms sigue abriendo la rueda; el deslizar a un lado tiene que empezar antes (umbral 18 px, el
  mismo margen de la piedra en la escena).
- **R-03**: La esfera usa el material de Alma (var(--san-esfera)) y los colores de Los 4 de js/alma-cuatro-colores.js; el
  movimiento usa las piezas únicas (rocaRitmo, rocaBrillo para el tinte de Alma al dar a luz, rocaHalo, capaVuelo para lo
  que pasa detrás de la roca) y respeta «reducir movimiento».
- **R-04**: Al soltar con un encargo, el pedido entra por cuatroLanzarPedido_ (origen «esfera»), con el tope por pedido.
- **R-05**: Los pedidos de entrar a una cuenta y de decidir usan el PiP «Te toca a ti» de la app (otra sesión); la decisión
  se abre desde la esfera.
- **R-10**: El botón grande de grabar de la mesa es el MISMO pedal del Estudio, no una copia: al construir, el pedal
  (marcado, CSS y estados) sale de alma/musica-estudio.html a una sola pieza compartida (p. ej. js/sa-pedal.js con su
  prueba) que cargan el Estudio y la mesa, y un check impide volver a copiarlo. El banco, que no puede cargar nada de
  fuera, lleva su CSS tal cual (fe75ed1) solo para mirarlo.
- **R-11**: Las ventanas de la mesa son las pestañas de agente de la app (sesiones.js); cada una lleva el color de su
  agente (js/alma-cuatro-colores.js), su instrucción y su estado; la sesión que se abrió en una (p. ej. Hospitable) se
  queda trabajando ahí.
- **R-12**: Las notas de voz del botón entran al chat con Alma como nota (audio + lo que entendió) y Alma decide a qué
  ventana o agente le toca; mandar algo a terceros sigue pidiendo el sí de Juan.
- **R-13**: La mesa (B): navegadores apilados a la izquierda, chat con Alma a la derecha y el botón grande de grabar abajo del chat (Juan, 13-dic-2026).
- **R-06**: Hasta 3 esferas a la vez: la primera trabaja y las otras esperan en fila con su número; con 3, Alma dice que primero termina una (Juan, 13-dic-2026).
- **R-07**: Soltar sin haber hablado: la esfera vuelve a Alma, no se lanza nada y no se gasta (Juan, 13-dic-2026).
- **R-08**: Cada esfera es un pedido de Los 4 con el tope por pedido de hoy (US$3) y suma al tope del día (US$30); si el encargo va a pasar de US$3, Alma pregunta antes con «Te toca a ti» (Juan, 13-dic-2026).
- **R-09**: B · Imán y borde: la esfera sigue al dedo, se estaciona en el borde de ese lado como pestaña y la decisión se abre como hoja desde ese borde (Juan, 13-dic-2026).

## Éxito medible
- **E-01**: Juan hace un pedido a Los 4 desde el inicio en menos de 10 s, sin abrir el chat.
- **E-02**: Ninguna rueda se abre por error al hacer el gesto, y ninguna esfera nace al dejar el dedo quieto.
- **E-04**: Desde la mesa, Juan deja una nota de voz en un toque y ve a qué ventana fue.
- **E-03**: Juan solo recibe avisos de entrar a una cuenta o de decidir mientras Los 4 trabajan.

## Supuestos
- La voz mientras se sostiene es la escucha de la app (la misma de Alma); en el banco se simula con texto escrito.
- Al terminar, la esfera vuelve a Alma y el resultado queda en su pestaña y en la tarjeta del Centro de mando (la salida de
  hoy de Los 4).
- Pagar, enviar mensajes o cualquier cosa con dinero o con terceros sigue pidiendo el sí de Juan (Decisión 038).
