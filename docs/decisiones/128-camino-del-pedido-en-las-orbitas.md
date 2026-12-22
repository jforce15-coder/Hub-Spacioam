# 128 · El camino del pedido en las órbitas: procesando → plan → Los 4
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: por voz, con captura) · Claude (técnica: cómo)

## Contexto
Las dos órbitas alrededor de Alma decían de qué FUENTE venía un pedido (cercana: segundo plano; lejana: desarrollo).
Juan, 18-dic-2026: «la órbita debería de pasar en la primera órbita mientras está procesando, luego pasa a la segunda
órbita y ya cuando ya se está ejecutando debería de pasar con los 4 fantásticos… se mira cómo los 4 fantásticos lo
reciben y se ponen a trabajar».

## Decisión
- Las órbitas dicen la **fase** del pedido, sacada de su estado real (nunca de un reloj): `orbitaFase_` y
  `orbitaFaseCuatro_` (apps-script/orbita.js). **Procesando** → órbita 1 (segundo plano de Alma; Los 4 sin plan o con
  un plan sin partes). **Plan** → órbita 2 (Los 4 con su plan y las partes sin tomar; un pedido a Claude en desarrollo).
  **Los4** → alguna parte tomada, hecha o trabada: el pedido está en ejecución y se entrega a Los 4.
- La app (alma/inicio.html, `CAMINO`) recorre las fases una por una con una pausa mínima (`pausa_ms`, reloj de la roca):
  un plan que se puso y se tomó en el mismo turno igual se ve pasar por la órbita 2. Nunca inventa una fase.
- De la órbita 1 a la 2 el anillo se desliza de un radio al otro y sigue girando desde donde iba. La **entrega** es la
  forma C (Juan, 18-dic-2026, eligió C en su prueba: «El Coordinador baja a buscarlo»): Alma hace su gesto, el
  Coordinador baja de la isla con el vuelo Weebo hasta el anillo, el anillo se vuelve destello en su mano y sube con él a
  su casa; la isla dice «Para Los 4» y después Los 4 se piden al Hub para que se vean trabajando. Varios a la vez: el
  Coordinador busca el primero y los otros suben como destellos detrás de él. La A (destello con el color del
  Coordinador que vuela solo a la isla, la pieza del archivar, Decisión 062) queda solo de respaldo: sin isla a la vista
  (navegador del iPhone), con Los 4 tapados o adentro con un aviso, o si la isla se tapa a mitad del camino. Con
  «reducir movimiento», el fundido. Un pedido que la app
  no vio llegar y ya está con Los 4 no se dibuja (lo muestran Los 4).
- Lo apartado, pendiente o terminado de Los 4 no orbita. Los pedidos de Los 4 solo los ve el administrador principal.

## Por qué
Para el público de Alma (TDAH) el movimiento tiene que decir algo: ver en qué parte del camino va un pedido (lo piensa,
ya tiene plan, ya lo trabajan Los 4) calma más que un anillo que solo gira. Atar la fase al estado real evita que la
pantalla prometa avances que no pasaron; la pausa mínima deja ver un paso que el Hub dio en segundos.

## Lo que no se toca
- El dibujo de Alma, de los anillos y de Los 4; la pieza del archivar (Decisión 062) y sus tiempos.
- La fase sale del estado real: nada de temporizadores que muevan un anillo sin que el pedido haya cambiado.
- El Coordinador no se queda abajo: si algo falla, vuelve a su casa (sentar).

## Dónde vive
- `apps-script/orbita.js`: ORBITA_FASES_, orbitaFaseCuatro_, orbitaCuatro_, orbitaFase_ y el campo fase de la lista.
- `alma/inicio.html`: CAMINO, faseDe, caminar, entregarTanda, buscarTanda y entregarDestello (bloque «Pedidos en órbita»).
- `js/alma-isla-reglas.js`: R.ENTREGA y R.entregaForma (qué forma toca). `js/alma-isla.js`: AlmaIsla.puedeBuscar y
  AlmaIsla.buscar (el Coordinador baja y sube).
Lo revisan .github/orbita.js (paso 8), .github/orbita-tema.js y .github/los4-isla.js (caso 4b).
