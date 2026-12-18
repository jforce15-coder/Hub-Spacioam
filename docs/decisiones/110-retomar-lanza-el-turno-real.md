# 110 · Nadie de Los 4 queda «trabajando» sin su turno real
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
El 18-dic, después de la Decisión 104, Juan encendió a Los 4 con pedidos pendientes y los encontró «atorados nuevamente»:
el Coordinador decía «Empezando», con la nota de retomar, y a los 10 minutos pasó a «Espera algo de ti», sin pregunta.
El gasto del día no se movió: nadie corrió. Causa: `cuatroRetomar_` lo ponía «trabajando», pero el único que programaba el
tic que corre los turnos era `cuatroLanzarPedido_` (un pedido nuevo). Encender, «Una hora más», «Seguir» o la cola no lo
lanzaban. El vigilante (`cuatroAlDia_` → `cuatroTrabar_`) lo trabó con espera «persona», que la app muestra como «Espera
algo de ti». Y `cuatro_reiniciar` no aceptaba al Coordinador: no había forma de destrabarlo.

## Decisión
- **Un solo lugar lanza**: `cuatroCon_` compara la firma de quién trabaja antes y después de cada cambio
  (`cuatroFirmaCorre_`, `cuatroLanzaToca_`); si alguien empezó, despertó, retomó o se relanzó, programa el tic. Dentro del
  tic no (`CUATRO_EN_TIC_`): el tic ya sigue solo.
- **Atasco técnico ≠ pregunta para Juan**: sin un paso en 10 min, se relanza solo una vez (`a.reintento`); la segunda vez
  queda «trabado» con espera «tecnico» y el paso «Se trabó: …» (la isla lo dice). «persona» solo la pone el agente al
  dormir con su pregunta escrita (`cuatroEsperar_`).
- **El Coordinador se puede destrabar**: `cuatro_reiniciar { rol: 'coordinador' }` y el botón «Reiniciar» lo relanzan con
  su nota (`cuatroCoordRelanzar_`); libre con su cola esperando, toma el siguiente.
- **El Coordinador que no cierra su turno no mata el pedido**: si su equipo ya trabaja en el plan, duerme esperándolo
  (`cuatroCoordAlEquipo_`) y despierta para juntar; sin equipo, se cierra como antes con su tarjeta.
- **Unir repetidos en curso**: `cuatro_pendientes` con `unir` también une pedidos en curso, y `agrega` suma al que queda lo
  que traían los otros (p. ej. «solo leer»).

## Por qué
Un estado que dice «trabajando» tiene que tener un turno corriendo detrás; si no, la pantalla miente y Juan espera.

## Lo que no se toca
- La Decisión 104 (la hora vencida no apaga) y los topes de gasto: no cambian.
- «persona» sigue siendo la espera del agente que duerme con su pregunta para Juan (`cuatroEsperar_`).
- Los 4 nunca pagan, ni llenan formularios ni envían nada por su cuenta.

## Dónde vive
- `apps-script/cuatro.js`: cuatroCon_, cuatroFirmaCorre_, cuatroLanzaToca_, cuatroAlDia_, cuatroTrabar_, cuatroCoordRelanzar_, cuatroCoordAlEquipo_ y la unión de repetidos.
- `apps-script/cuatrolanzar.js`: la marca del tic y un disparador por ejecución.
- `apps-script/cuatrobase.js`: reiniciar acepta al Coordinador.
- `.github/cuatro-pendiente.js` (punto 8).

## Cómo se revisa
`.github/cuatro-pendiente.js` (punto 8), con dobles: encender con un pendiente programa el tic; sin avance se relanza una
vez y luego se traba sin «Espera algo de ti»; reiniciar al Coordinador lo relanza; unir repetidos en curso.
