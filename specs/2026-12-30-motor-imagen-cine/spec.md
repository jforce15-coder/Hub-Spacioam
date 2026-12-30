# Spec: motor-imagen-cine
## Problema
Juan quiere que el inicio en 3D se vea de cine («Todo debe verse cinemático…») sin perder nitidez ni fluidez («Aguantó 700 pelotas a la vez sin perder fluidez»), y hoy el cuarto se ve parejo y sin ambiente.
## Solución
El motor propio gana una cadena de imagen hecha con fórmulas propias. Juan ve tres versiones del mismo cuarto en Alma › Pruebas (como hoy · cine suave · cine intenso) y elige. Hasta que elija, su inicio no cambia.
## Historias de usuario
### H1 · Elegir mirando (P1)
Como administrador principal, puedo ver el cuarto de mi inicio como está hoy, en cine suave y en cine intenso, a cada hora del día, y elegir.
**Por qué esta prioridad:** lo visual se decide mirando; sin esto nada más se prende.
**Prueba sola:** el banco «Imagen de cine» abre en una sola pantalla y sus tres botones cambian el cuarto.
**Escenarios:** 1. **Dado** el banco abierto, **cuando** toco B o C, **entonces** el cuarto gana contraste y una sombra con dibujo, y lo escrito se lee igual. 2. **Dado** B o C, **cuando** cambio la hora, **entonces** cambia la sombra (persiana, hojas o ventana) sin salto.
### H2 · Fluido en mi aparato (P1)
Como administrador principal, puedo usar el inicio con la imagen de cine sin que se trabe: si mi aparato no alcanza o está en ahorro, la imagen baja sola de nivel antes de perder nitidez.
**Por qué esta prioridad:** Juan no quiere perder fluidez ni nitidez.
**Prueba sola:** `node .github/alma-motor.js` (el nivel baja con cuadros lentos y con ahorro; en bajo no hay ni un paso más que hoy).
**Escenarios:** 1. **Dado** el nivel alto, **cuando** el cuadro tarda más de 21 ms, **entonces** baja a medio y luego a bajo. 2. **Dado** el ahorro de batería, **entonces** va en bajo.
### H3 · En calma, quieto (P1)
Como persona con «reducir movimiento» o en ahorro, veo la imagen de cine sin nada que se mueva de más.
**Por qué esta prioridad:** es regla de Alma.
**Prueba sola:** `node .github/alma-motor.js` (en calma no hay desenfoque, ni suavizado en el tiempo, ni grano que se mueva, ni hojas que se mezan).
**Escenarios:** 1. **Dado** «reducir movimiento», **cuando** Alma viaja, **entonces** no se desenfoca y nada deja estela.
### H4 · Mi inicio no cambia hasta que elija (P1)
Como administrador principal, mi inicio en 3D se ve igual que hoy mientras no haya elegido.
**Prueba sola:** `node .github/alma-motor.js` (sin pedir la cadena, los pasos de siempre) y las capturas de antes y después con la cadena apagada.
## Requisitos
- **R-01**: El sistema debe dibujar cada técnica del pedido con fórmulas propias, sin archivos ni código de terceros, o decir cuál queda adaptada o fuera y por qué.
- **R-02**: El sistema debe tomar la plantilla de luz y su giro de la fase de Alma, no de un reloj propio.
- **R-03**: El sistema debe mantener la luz mínima y la lectura de lo escrito en el gel (4,5:1 textos, 3:1 íconos) en las cinco fases.
- **R-04**: El sistema debe aplicar la misma curva al cuarto, al gel y a Alma.
## Éxito medible
- **E-01**: Juan elige una de las tres en Pruebas.
- **E-02**: Con la cadena en bajo, el cuadro cuesta lo mismo que hoy (los mismos pasos).
- **E-03**: La prueba con navegador pasa con `--imagen=intenso` en las cinco fases.
## Supuestos
- «Rocas» es Alma, la única del inicio (Decisión 242). Hoy no hay piezas del núcleo dibujadas; cuando las haya, usarán estas mismas piezas del dibujante.
- La parte de Unreal no entra en este trabajo.
