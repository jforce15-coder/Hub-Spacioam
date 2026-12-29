# Modelo Alma: qué modelo conviene para cada función

**Estado:** rebanadas 1 y 2. Solo recomienda y se consulta; no cambia qué modelo contesta. Código: `apps-script/modeloalma.js` y el examen
propio en `apps-script/examenpropio.js` (Decisión 193).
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
3. Como administrador, sé que todas las marcas compiten con la misma regla, y que nada con datos personales se le recomienda a una
   ruta cuyas condiciones no estén comprobadas.
4. Como administrador, si una fuente se cae, sigo viendo su último dato bueno, con su fecha y marcado como viejo.
5. Como administrador, veo los 3 primeros de cada función, su costo, cuáles ya están conectados y por qué quedó fuera cada uno.
6. Como administrador, sé que un modelo que falla nuestro examen propio (o comete un error grave) no se recomienda, aunque las tablas lo pongan arriba.
7. Como administrador, sé lo más que costaría el examen antes de encenderlo, y que nunca pasa de US$5.

## El examen propio (rebanada 2, Decisión 193)
- Casos inventados de Spacio AM en 4 funciones: clasificar (12), revisar (10: 5 buenos y 5 con un error puesto), redactar (8) y usar
  herramientas (10). Se califican con código, sin juez. Nota de 0 a 100; un error grave la deja en 0.
- Aprueba con 80 (exigencia baja), 85 (media) o 90 (alta): `MODELO_ALMA_APRUEBA_`. La escalera usa la misma vara (`iaMinimo_`).
- Examina a los modelos con una ruta ya conectada, al esfuerzo con que Alma los usa. Robot `modelo_alma_examen`: `casos`,
  `presupuesto` (gratis), `correr` (con `funcion` y `modelo`; apagado de fábrica: `MODELO_ALMA_EXAMEN` = 1), `resultados` y `gasto`.
- Tope fijo de US$5 en total. Cada llamada queda en IA_USO como «Modelo Alma · examen».
- El que lo hizo y reprueba sale de la recomendación de esa función, con el motivo; el que no lo hizo sigue con lo de las fuentes.

## Fuentes
| Fuente | Peso | Por qué | Ojo |
|---|---|---|---|
| LiveBench | 30 | Corre ella misma todos los modelos, con preguntas privadas (CC BY 4.0) | La patrocina Abacus.AI. No publica un índice de ediciones: se lee de su JS |
| Artificial Analysis | 30 | Corre sus propias pruebas | Entre sus clientes hay laboratorios de IA. Uso interno, con atribución, sin redistribuir: su dato no sale del Hub |
| Epoch AI (ECI) | 20 | Sin fines de lucro (CC BY) | Un solo número por modelo; junta pruebas propias y ajenas |
| Arena | 20 | Votos y sesiones de personas; tiene español, búsqueda y agentes (CC BY 4.0) | Un estudio de 2025 dijo que favorecía a los grandes laboratorios; Arena lo niega |

Los precios salen de OpenRouter (de lista, y el de en medio entre los proveedores sin retención) o de la página de quien lo corre.
No son una fuente del puntaje ni una factura.

## La regla de datos
Cada función dice qué datos ve: `programar`, sin personales; `buscar` y `comprar`, de administradores; las demás, de huéspedes. Una
ruta es un modelo y dónde corre. Con datos personales solo pasa la que no entrena, no comparte, guarda 30 días o menos como rutina y
dice dónde corre. Condiciones leídas el 23-dic-2026; el enlace de cada una va en `MODELO_ALMA_RUTAS_`:

| Ruta | Entrena | Guarda | Dónde | Lo marcado por abuso | ¿Conectada? |
|---|---|---|---|---|---|
| Anthropic, directo | No | Hasta 30 días | Global | Hasta 2 años | Sí |
| Google Cloud, modelos de socios (Claude) | No | 0; Opus 5.6 y Fable, 30 | Global | Sin comprobar | Sí, de respaldo |
| Google Cloud, modelos abiertos (DeepSeek, Gemma) | No | 0 | Global | Sí; plazo sin comprobar | Sí, en sombra |
| Google Cloud, modelos de Google (Gemini) | No | 0 o 30 según el modelo: se toma 30 | Global | Hasta 90 días | No |
| OpenRouter, solo proveedores sin retención | No | 0 | El proveedor que toque | Solo abuso infantil | No |
| OpenRouter → Alibaba (Qwen4-Max) | No | 30 días | Singapur | Sin comprobar | No |
| OpenRouter, cualquier proveedor | Sin comprobar | Sin comprobar | Sin comprobar | Cambia | No |

- La ruta sin retención de OpenRouter solo vale con la cuenta en «ZDR only». Lo de Alibaba lo dice OpenRouter; sus términos propios no se pudieron leer.
- Las páginas de OpenAI y de xAI no se pudieron leer: sus modelos entran solo donde OpenRouter tiene un proveedor sin retención.
- Los 30 días son de arranque. Con 0 para huéspedes, Anthropic directo y Qwen4-Max quedarían fuera.

## Fórmula
1. Cada señal va de 0 a 100 por su **distancia real** entre los **modelos en común** (los que tienen al menos 2 fuentes de esa
   función). La escala va del 10 % más bajo al 10 % más alto, para que uno muy raro no aplaste a los demás. Con menos de 5 en
   común, la señal no cuenta. No es percentil: agrandaba diferencias mínimas.
2. Puntaje = promedio de las fuentes por su peso. El peso de la que falta se reparte entre las que hay.
3. Con menos de 2 fuentes: «sin datos», nunca cero.
4. Confianza: alta con 80 o más de peso, media con 50 o más, baja con menos; una fuente vieja (21 días sin leerla) baja un escalón.
5. Mínimo de la función: el puntaje que supera a un tercio (exigencia baja), la mitad (media) o dos tercios (alta) del grupo
   comparado. La exigencia sale de lo que cuesta un error, no de quién ganaría. No hay tope de precio: siempre gana el más barato de los que llegan.
6. De los que cumplen la regla de datos y llegan al mínimo, el más barato **por tarea** (lo que midió Arena). Al que no tiene ese dato
   se le calcula con su precio por token y la relación típica del grupo; el robot dice cuál se usó. Si cuestan igual, el de mejor puntaje.
   Costo por token: 3 partes de entrada por 1 de salida.

Las funciones, sus señales, datos y exigencia viven en una sola tabla: `MODELO_ALMA_FUNCIONES_`.

## Lo que este puntaje no sabe
- Las fuentes miden casi siempre al esfuerzo más alto y Alma usa el bajo: el resultado real puede ser peor.
- El mínimo y la exigencia están **sin validar** con casos propios. El examen propio solo saca a quien reprueba; no cambia el mínimo de las fuentes.
- El examen usa casos inventados y cortos: un modelo puede aprobarlo y equivocarse con un caso real largo.
- El costo por tarea es de tareas de agente, al precio que pagó Arena: en una ruta más cara el modelo costará más.
- El recomendado puede puntuar menos que el de hoy: `puntaje_contra_hoy` lo dice.
- Si el de hoy sale «sin datos», `comparado_con_hoy` es false: no se sabe si el recomendado es mejor.
- La escala es contra los mejores: un puntaje bajo no quiere decir que haga mal algo sencillo.
- Las fuentes no miden a los mismos modelos: uno con 2 fuentes y otro con 3 no se comparan del todo parejo.
- Ninguna fuente abierta mide la velocidad. «Esperando» se muestra, no puntúa.
- Un modelo nuevo no aparece hasta que alguien lo suma a la tabla de nombres con un PR. El workflow lista los que faltan.

## Rebanadas siguientes
2. ~~**Examen propio**~~ hecho (Decisión 193), con casos inventados. Falta: casos reales que se quedan en el Hub, y buscar, comprar, programar y documentos.
3. **Encender función por función**, con interruptor y vuelta atrás.
4. **Agentes por tipo de pedido**: qué agentes y qué modelos se le asignan a cada clase de solicitud.
