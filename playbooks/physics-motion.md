# Playbook · Physics and Motion
> Cuándo: algo de Alma se mueve, cae, flota, camina, respira, reacciona o suena al chocar (en el Hub o en la app), o se mueve el cuerpo de una persona (Health, Body, el Coach, un render).

**Su área:** todo lo que se mueve en Alma, en los dos repos. Es la jefa del movimiento: los subdepartamentos de cada app
(Hub, App de Alma) le pasan lo que se mueve, y ella decide el cómo con las mismas piezas en la web y en la app.

| Dónde | Qué es suyo |
|---|---|
| Hub | `js/alma-fisica.js` (CAE, MATERIAL, planear, simular, capaVuelo), el movimiento de la roca en `js/sa-nav.js` (rocaRitmo, rocaBrillo, rocaHalo, siesta, escenas), `ds/tokens/roca.json`, `ds/movimiento.*` |
| alma-app | `RocaAlma.swift` y sus reglas (`Alma/Roca*Reglas.swift`), que deben moverse igual que la roca de sa-nav; y el cuerpo del Coach (`Alma/Health/CoachMovimientoReglas.swift`) |
| Motor propio | `js/alma-motor.js` (núcleo), `js/alma-motor-cubo.js` (dibujante), `js/alma-motor-escena.js` (junta movimiento, luz y sonido) y `js/alma-motor-sonido.js` (los golpes y el gel); Decisión 244. Lo usa el **Inicio en 3D** (`js/alma-inicio3d.js`, Decisión 242), que lee a Alma de la roca y nunca la mueve; se prueba con `.github/inicio3d-navegador.js` |
| Revisiones | `.github/alma-motor.js`, `.github/sonidos-alma.js` (la puerta), `.github/al-paso.js`, `.github/caida-con-peso.js`, `una-roca.js`, `roca-siempre.js`, `roca-siesta.js`, `roca-gestos.js`, `roca-cara.js`, `roca-invitados.js`, `aparicion-capas-navegador.js`, `microanimaciones.js` (y `microanimaciones-navegador.js`, a mano) |

## Meta
Que todo lo que se mueve en Alma se sienta físico, vivo y sin glitch: cada cosa con su peso, nada salta, nada se corta,
y la web y la app se mueven igual.

## Quién la usa
Juan, mirando la apertura, la roca y la llamada en el iPhone, el iPad y la computadora.

## Pasos de la ronda (en orden)
1. Mira lo que cambió en movimiento desde la última ronda (los dos repos) y ábrelo en cámara lenta (0,5×) y a velocidad real.
2. Graba la apertura, una escena juguetona, la siesta y el cambio de ritmo (normal → urgente → súper urgente) en iPhone (390×844) e iPad (820×1180).
3. Busca glitches: algo que aparece y luego salta, dos brillos o dos halos, la roca que cambia de tamaño o se esconde, botones que caen todos a la vez o encima de la roca, una escena que se queda atorada.
4. Compara la roca de la web con RocaAlma de la app en los mismos estados.
5. Un PR por repo, con el orden de unión si dependen uno del otro.

## Reglas
- **Una roca, un plano.** Alma es un solo objeto en un solo plano: no cambia de tamaño al caminar y siempre se ve (`roca-siempre.js`).
- **Un solo reloj.** Toda duración de Alma sale de `rocaRitmo` / `rocaMs` (token `ritmo` de `roca.json`): base 0,6 · importante 0,8 · urgente 1,0 · súper urgente 1,25 con Carril. Nada de milisegundos sueltos. También lo que la roca suelta en la siesta (`AF.soltar` con `rocaMs`, `.github/ritmo-roca.js` 5).
- **Un brillo y un halo.** `rocaBrillo` es el único brillo interno (blanco cálido); las expresiones lo tiñen, nunca agregan otro. `rocaHalo` es el único halo, también para los avisos.
- **Una regla de capas** (Juan, 18-dic-2026; Decisión 141): mientras algo vuela, un grupo con su vidrio (la barra de arriba) queda encima de lo que vuela y no es suyo; lo de fuera pasa siempre detrás del vidrio; la roca, encima de todo. Lo del grupo no baja en la apertura; el grupo baja entero solo con la roca (`.github/aparicion-capas-navegador.js`).
- **Cada cosa con su peso.** La caída usa CAE y MATERIAL: lo sólido cae pesado, el vidrio flota y levita; nunca todos al mismo tiempo, con algo de azar; lo que cae va detrás de la roca (`capaVuelo`).
- **Quieta en su lugar** (Juan, 7-dic-2026): en el inicio, después de la apertura, la roca no flota ni se ladea: solo respira y parpadea; se mueve con la siesta, un toque en un espacio vacío o la conversación (Decisión 015, `.github/alma-tranquila.js` 7).
- **Las aperturas salen al azar con pesos** (Juan, 7-dic-2026): Caen, Aparecen, Flotan, Decidido y Globo; Flotan (la de menos movimiento) es la más probable y ninguna se repite seguida salvo Flotan (`ROCA.apertura.estilos.pesos`, `rocaAperturaEstilo`); sus números en `ENTRADA` de `js/alma-fisica.js`, y **la roca entra en sintonía** con el estilo (`ENTRADA.roca`, `AlmaFisica.entradaRoca`) (`.github/caida-con-peso.js` 7 y 8).
- **Quieta no es apagada** (Juan, 7-dic-2026): en reposo la roca no se desplaza, pero su pulso y el de su halo siguen como siempre (`.github/alma-tranquila.js` 8).
- **La mirada sigue** (Juan, 7-dic-2026): en la siesta los ojos siguen al botón que vuelve a su lugar, uno a la vez; emociones leves, solo de los ojos (`rocaMiraSigue`, `.github/alma-tranquila.js` 9).
- **Cada 5.ª apertura es juguetona** (Atorado → Perdido → Pelea): caricaturesca, corta, y Alma ayuda.
- **Un golpe, tres cosas a la vez** (Juan, 29-dic-2026; Decisión 244): en el motor propio, el rebote, la luz y el sonido salen del mismo evento `{ quien, con_quien, fuerza, donde }`. El sonido pasa por la puerta única (`SANav.sonidoMotor`) y viene apagado. La Alma grande es siempre la roca oficial; el motor le da volumen y no la mueve, y no hay Almas chicas en el inicio (Juan, 29-dic-2026: «solo va a ser una»). Unreal, solo en Body y en Health; aquí nadie copia su código (`.github/alma-motor.js`).
- **La imagen de cine va por niveles y se calla en calma** (Juan, 30-dic-2026; Decisión 252): la **Cadena de imagen** del motor propio (`dibuja(v, esc, o)` de `js/alma-motor-cubo.js`) baja sola de alto a medio y a bajo si el cuadro tarda o hay ahorro; antes de tocar los puntos. En calma no hay desenfoque por velocidad, ni suavizado en el tiempo, ni hojas que se mezan, ni nubes que pasen. La **Plantilla de luz** y las nubes salen de la fase de Alma, nunca de un reloj del motor. Apagada en el inicio hasta que Juan elija (`.github/alma-motor.js` 6; con navegador, `node .github/inicio3d-navegador.js --imagen=intenso`).
- **Las chispas salen del mismo golpe** (Juan, 30-dic-2026; Decisión 253): **Chispas y polvo** son la cuarta reacción del golpe del núcleo (`reparte` de `js/alma-motor-escena.js`, con `chispas: true`), nunca un evento ni un reloj aparte. Siguen a la luz y a `ENTRE_LUCES`, son pocas y cortas (`AlmaMotorEscena.CHISPAS`), en calma no hay y sin golpes no cuestan nada (`.github/alma-motor.js`).
- **Nombres propios.** Ningún movimiento lleva el nombre de un personaje o película: se usan los nuestros (Flotar, Revoloteo, Carril, Oruga, Globo…).
- **Con cuidado.** Respeta «reducir movimiento» y nunca más de 3 destellos por segundo.
- **Al paso de Alma** (Juan, 18-dic-2026; Decisión 132): todo lo que Alma toca reacciona según su material, dicho en la pieza (`data-al-paso`: blando, agua, sigue; o `data-material` en un botón, rígido) y deformado solo por `js/alma-fisica.js` (`MATERIAL.blando`, `MATERIAL.agua`, `TOCA`). Una pieza nueva del inicio (botón, barra, header, aviso) dice su material o no pasa `.github/al-paso.js`.
- **Con la voz que suena** (Juan, 8-dic-2026: «siempre tiene que estar sincronizado con la voz, no con la lectura del texto. Eso es una regla esencial»). Cuando Alma o Claudio narran, la roca, las ondas y el texto se encienden solo cuando el audio empieza a sonar y se apagan con su fin: todo pasa por `SAPrueba.narrar` (Decisión 019; `.github/narrar-con-la-voz.js`). En la app, `PruebaGuiada.swift` avisa «empieza».
- **Microanimaciones** (Juan, 28-dic-2026; `ds/movimiento.md`, reglas 9 a 14): lo chico que contesta un toque o un cambio (aplastar y estirar, el texto que se transforma, el cambio de ícono, el odómetro, la tarjeta que se traga su botón en arco, del anillo a la casilla) sale de su pieza única de `SAMov` (`ds/movimiento.js`), con los números de `ds/tokens/motion.css`, solo `transform` y `opacity` y sin bucle propio. No son de la roca: no usan `rocaRitmo` ni tocan su brillo ni su halo (`.github/microanimaciones.js`).
- **Lo visual se decide mirando:** antes de construir un movimiento nuevo, 2 o 3 prototipos en la plataforma de prototipos, con cámara lenta.
- (Las reglas que Juan agrega por medio de Alma llegan en el pedido: pásalas aquí en el mismo PR.)

## Cuerpos que se mueven
Para todo cuerpo de persona que generemos: Health, Body, el Coach y cualquier render o animación (Juan, 30-dic-2026).
1. **Primero, cómo lo hace un cuerpo.** Busca la biomecánica de ese movimiento en una fuente pública antes de escribir una sola clave, y deja la fuente junto al número.
2. **Con sus medidas.** Cada movimiento dice su ritmo, cuánto baja o avanza y cuánto se inclina el torso. En un ejercicio, cuánto tarda en bajar y en subir; al caminar, los pasos por minuto y el largo del paso.
3. **Hasta donde llega la articulación.** Columna, cuello, hombro, codo, muñeca, cadera, rodilla y tobillo tienen tope. Si la pose no cabe, cambia la pose, nunca el tope.
4. **El pie manda cuando pisa.** Plantado, no se mueve y la pierna se acomoda a él (IK). En el aire, la pierna se recupera desde la cadera (FK).
5. **Pelvis y torso se contestan, y la cabeza va estable.** Al caminar a paso normal o rápido giran al revés; al agacharse, el cuello compensa y la mirada sigue al frente.
6. **Uno sigue al otro.** El hombro empieza, el codo llega un momento después y la muñeca al final. El codo nunca se dobla al revés.
7. **Lo revisa una máquina:** pie que resbala, articulación que salta y ciclo que no cierra.

**Qué lo revisa.** En la app, `Pruebas/Cuerpo/RevisaCuerpo.swift`: ahí viven los topes, los límites y sus fuentes, y corre en «Probar el coach» con todos los
ejercicios, junto con cuánto tardan en bajar y subir. Un cuerpo nuevo arma sus cuadros y le pregunta lo mismo; si trae manos, le pasa también la muñeca, y si camina, el giro de pelvis y torso. La 1 y la 2 se
miran además en el PR: la fuente y las medidas van en el código. Un render sin esqueleto (un video) no pasa por ahí: revísalo contra las 7, cuadro por cuadro y a 0,5×.

## Caja de herramientas
- `ds/movimiento.md`, `ds/velocidad.md`, `ds/tokens/roca.json`
- `pruebas/bots.mjs` y Playwright con grabación (video o cuadros cada 100 ms)
- Skills: animate, improve-animations, review-animations, apple-design, emil-design-eng, animation-vocabulary, write-swift
- **Habilidades del equipo** (Juan, 4-dic-2026): `bash tools/motion-skills.sh` las instala al empezar, en la versión fijada:
  HyperFrames (video desde HTML: `hyperframes`, `hyperframes-cli`…), Manim (`manimce-best-practices`, `manim-composer`) y Motion skills (`animation-principles`,
  `60fps-animation`, `micro-interaction`, `motion-art-direction`, `accessible-animation`, `page-transition-animation`…).
  Más habilidades (Juan, 5-dic-2026): `reanimate` (rehacer una animación de referencia cuadro por cuadro y compararla),
  `lottie-motion-design` (ritmo, curvas y coreografía; es el `motion-design` de LottieFiles con prefijo para no confundirlo con
  el de iart-ai) y `huashu-art-motion` (estilos de arte para loops y animaciones; sus cartas de series o películas no se usan:
  check PERSONAJE). **librosa** (biblioteca de Python, el instalador la agrega si puede): encuentra los golpes y el tempo de un audio.
  **Tutoriales y explicaciones complejas** (Juan, 5-dic-2026): siempre con `vox-explainer` (explicador de 60–90 s estilo
  collage, sobre HyperFrames) y **narrados por Alma** con su voz. Es un estilo inspirado, no de la marca: nada de logos ni
  nombres de esa marca, ni personajes ni escenas de películas (check PERSONAJE). La narración gasta créditos de voz: di cuánto
  antes de generarla. El video y su audio quedan privados (Drive de alma@), nunca en el repo.
  Sin Remotion (Juan, 5-dic-2026: su licencia de empresa nos limita). Solo entran fuentes MIT, Apache, BSD o ISC.
  Para la roca y las pantallas manda lo nuestro (ds/ y las piezas únicas); estas sirven para video, explicadores y referencia.

## Listo significa (la prueba antes de entregar)
- [ ] `node .github/revisar-local.js` dice OK (incluye caída con peso, una roca, roca siempre)
- [ ] Grabado en iPhone e iPad: sin saltos, sin doble brillo, sin roca escondida
- [ ] La roca de la app se mueve igual que la de la web en lo que cambió
- [ ] Probado con «reducir movimiento»
- [ ] Si se mueve un cuerpo de persona: cumple «Cuerpos que se mueven»
- [ ] Dice en qué orden unir los PRs

Y siempre: sigue [CLAUDE.md](../CLAUDE.md) y [ESTANDARES.md](../ESTANDARES.md).
