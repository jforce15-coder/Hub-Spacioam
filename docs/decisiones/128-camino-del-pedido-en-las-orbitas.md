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
- De la órbita 1 a la 2 el anillo se desliza de un radio al otro y sigue girando desde donde iba. La **entrega** usa la
  misma pieza del archivar (Decisión 062): destello con el color del Coordinador, vuelo en curva a la isla, Los 4 lo
  reciben y la isla dice «Para Los 4»; después Los 4 se piden al Hub para que se vean trabajando. Un pedido que la app
  no vio llegar y ya está con Los 4 no se dibuja (lo muestran Los 4).
- Lo apartado, pendiente o terminado de Los 4 no orbita. Los pedidos de Los 4 solo los ve el administrador principal.
- La forma de la entrega se puede cambiar por la que Juan elija en su prueba (A · B · C): la lógica de fases no cambia.

## Por qué
Para el público de Alma (TDAH) el movimiento tiene que decir algo: ver en qué parte del camino va un pedido (lo piensa,
ya tiene plan, ya lo trabajan Los 4) calma más que un anillo que solo gira. Atar la fase al estado real evita que la
pantalla prometa avances que no pasaron; la pausa mínima deja ver un paso que el Hub dio en segundos.

## Lo que no se toca
- El dibujo de Alma, de los anillos y de Los 4; la pieza del archivar (Decisión 062) y sus tiempos.
- La fase sale del estado real: nada de temporizadores que muevan un anillo sin que el pedido haya cambiado.

## Dónde vive
- `apps-script/orbita.js`: ORBITA_FASES_, orbitaFaseCuatro_, orbitaCuatro_, orbitaFase_ y el campo fase de la lista.
- `alma/inicio.html`: CAMINO, faseDe, caminar, entregarTanda (bloque «Pedidos en órbita»).
Lo revisan .github/orbita.js (paso 8) y .github/orbita-tema.js.
