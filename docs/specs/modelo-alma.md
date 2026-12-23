# Modelo Alma: qué modelo conviene para cada función

**Estado:** rebanada 1. Solo recomienda y se consulta; no cambia qué modelo contesta. Código: `apps-script/modeloalma.js`.
No es el **Modelo de Alma** (la IA con la que conversa, `modelo-de-alma.md`) ni el **Cerebro de Alma** (la memoria donde busca).

## Problema
Cada función de Alma tiene su modelo escrito a mano. Nadie compara si otro lo haría mejor o más barato, y las tablas públicas
cambian cada semana. Juan (23-dic-2026) pidió un puntaje propio, con al menos 4 fuentes que hagan sus pruebas, cada una con su peso,
que se actualice solo y diga qué modelo toca en cada función.

## Solución
- Un workflow semanal lee las fuentes abiertas y se las entrega al Hub. Artificial Analysis la lee el Hub, en privado.
- El Hub calcula el puntaje por función y dice el recomendado, cuánto creerle y el que se usa hoy: robot `modelo_alma`.

## Historias
1. Como administrador, puedo preguntar qué modelo conviene en cada función y ver con qué fuentes y de qué fecha sale.
2. Como administrador, veo el de hoy al lado, para saber si vale la pena cambiar.
3. Como administrador, sé que nada que toque huéspedes, envíos, pagos o llaves se le recomienda a un modelo que no sea Claude.
4. Como administrador, si una fuente se cae, sigo viendo su último dato bueno, con su fecha y marcado como viejo.

## Fuentes
| Fuente | Peso | Por qué | Ojo |
|---|---|---|---|
| LiveBench | 30 | Corre ella misma todos los modelos, con preguntas privadas (CC BY 4.0) | La patrocina Abacus.AI. No publica un índice de ediciones: se lee de su JS |
| Artificial Analysis | 30 | Corre sus propias pruebas | Entre sus clientes hay laboratorios de IA. Uso interno, con atribución, sin redistribuir: su dato no sale del Hub |
| Epoch AI (ECI) | 20 | Sin fines de lucro (CC BY) | Un solo número por modelo; junta pruebas propias y ajenas |
| Arena | 20 | Votos y sesiones de personas; tiene español, búsqueda y agentes (CC BY 4.0) | Un estudio de 2025 dijo que favorecía a los grandes laboratorios; Arena lo niega |

Los precios salen de OpenRouter. No son una fuente del puntaje, y los de modelos que no son Claude son de referencia.

## Fórmula
1. Cada señal va de 0 a 100 por su **distancia real** entre los **modelos en común** (los que tienen al menos 2 fuentes de esa
   función). La escala va del 10 % más bajo al 10 % más alto, para que uno muy raro no aplaste a los demás. Con menos de 5 en
   común, la señal no cuenta. No es percentil: agrandaba diferencias mínimas.
2. Puntaje = promedio de las fuentes por su peso. El peso de la que falta se reparte entre las que hay.
3. Con menos de 2 fuentes: «sin datos», nunca cero.
4. Confianza: alta con 80 o más de peso, media con 50 o más, baja con menos; una fuente vieja (21 días sin leerla) baja un escalón.
5. De los permitidos que llegan a la calidad mínima, no son peores que el de hoy y caben en el tope de costo, el más barato. Si
   cuestan igual, el de mejor puntaje. Costo por token: 3 partes de entrada por 1 de salida.

Las funciones, sus señales, mínimos y topes viven en una sola tabla: `MODELO_ALMA_FUNCIONES_`.

## Lo que este puntaje no sabe
- Las fuentes miden casi siempre al esfuerzo más alto y Alma usa el bajo: el resultado real puede ser peor.
- Los mínimos y los topes son de arranque, elegidos viendo los datos del 23-dic-2026 y **sin validar**. Los afina la rebanada 2.
- El costo es por token, no por tarea: no dice cuántos tokens gasta cada modelo. El costo por tarea de agente que mide Arena se
  muestra (`costo_tarea_agente`), no decide.
- Si el de hoy sale «sin datos», `comparado_con_hoy` es false: no se sabe si el recomendado es mejor.
- La escala es contra los mejores: un puntaje bajo no quiere decir que haga mal algo sencillo.
- Las fuentes no miden a los mismos modelos: uno con 2 fuentes y otro con 3 no se comparan del todo parejo.
- Ninguna fuente abierta mide la velocidad. «Esperando» se muestra, no puntúa.
- Un modelo nuevo no aparece hasta que alguien lo suma a la tabla de nombres con un PR. El workflow lista los que faltan.

## Rebanadas siguientes
2. **Examen propio** con casos de Spacio AM, como en `modelos-nuevos-comparacion.md`, al esfuerzo que usa Alma y con su costo real.
3. **Encender función por función**, con interruptor y vuelta atrás.
4. **Agentes por tipo de pedido**: qué agentes y qué modelos se le asignan a cada clase de solicitud.
