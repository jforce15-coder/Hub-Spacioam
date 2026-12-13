# Aclaraciones: cuatro-fantasticos
| Rama | Tinta o niebla | Respuesta | Fuente o fecha del sí de Juan |
|---|---|---|---|
| Tope de gasto | tinta | 30 US$ al día y 3 US$ por tarea, equivalente a precio de lista (la B del reporte) | Juan, 12-dic-2026 |
| Tiempo encendidos | tinta | 1 h de fábrica, con «una hora más» a un toque (la B del reporte) | Juan, 12-dic-2026 |
| Quién cambia tiempo y topes | tinta | Solo el administrador principal, en Ajustes › Los 4 Fantásticos | Juan, 12-dic-2026 |
| Cuántos a la vez | tinta | Máximo 4; lo demás espera en la cola | Juan, 12-dic-2026 |
| Pagos | tinta | El agente llega al pago y se detiene: «Aprobar pago» (qué, sitio, monto); Juan paga con Apple Pay o Google Pay en su aparato; el agente nunca ve ni guarda datos de tarjeta | Juan, 12-dic-2026 |
| Modo descanso | tinta | Sin trabajo inmediato, nota corta y se cierra; despierta con la nota, no con el historial; el ahorro se ve en el panel y en el informe (Decisión 039) | Juan, 12-dic-2026 |
| Foco | tinta | Un solo objetivo; cada paso se valida contra él; lo que no sirve se niega; si se traba, lo dice y espera en descanso | Juan, 12-dic-2026 |
| Progreso | tinta | 0 a 100 % y el paso actual de cada uno; al tocarlos, qué hace cada uno; abajo, los informes | Juan, 12-dic-2026 |
| Mensajes a terceros fuera de Hora loca | tinta | Siempre con el sí de Juan al texto exacto (regla fija) | Regla fija del repo |
| Mensajes con Hora loca | tinta | **C:** con Hora loca encendida (por tiempo, el tope que él configura), los 4 mandan mensajes a huéspedes, al equipo o a terceros sin el sí a cada texto. Siguen fijos: los pagos en «Aprobar pago»; nunca llaves, contraseñas, códigos ni tarjetas; cada mensaje pasa por la guardia de envíos (envioconfirma.js y el juez de envíos) contra la ficha; cada mensaje queda en el informe con a quién, qué y por qué; fuera de Hora loca vuelve el sí al texto exacto (Decisión 038) | Juan, 12-dic-2026 |
| Apagar todo | tinta | Un botón y «Alma, apaga a los 4»: el Hub baja la bandera, cada agente la revisa antes de cada paso, lo pendiente queda como informe | Juan, 12-dic-2026 |
| Lo visual (píldora y panel) | tinta | Lo prototipa otro agente en Pruebas (cuatro puntitos naranja, verde, azul y blanco en la píldora de la hora, con brillo arcoíris); el motor solo deja estado, progreso y color | Juan, 12-dic-2026 |
| ¿El Hub puede usar create_session o las tareas programadas de Claude Code? | tinta (hecho) | No: son herramientas de una sesión de Claude con la cuenta de Juan. El Hub lanza la rutina del plan (paraclaude.js), el workflow «Claudio» por API (claudioapi.js) o un bucle en Apps Script (como agentes.js) | Código, 12-dic-2026 |
| ¿El Departamento de Navegación lleva varias pestañas o aparatos? | tinta (hecho) | Un solo ejecutor (el Safari del iPad), tareas en fila, 30 pasos o 15 min. Por eso hay un solo Navegador; más navegadores a la vez necesitarían un aparato por agente | navegacion.js, 12-dic-2026 |
| ¿Hay Apple Pay o Google Pay en el código? | tinta (hecho) | Solo abrir_apple_pay (abre el atajo de Apple Pay o Wallet; no paga ni lee tarjetas). Nada de pago con comercio ni de Google Pay: el pago lo hace Juan en la página de pago del sitio, en su aparato (T5) | manos.js, #662 |
| ¿Existía Hora loca en el Hub? | tinta (hecho) | No; ahora es la bandera HORA_LOCA, con tiempo y que vence sola | Código, 12-dic-2026 |
| «Tarea» del tope de 3 US$ | supuesto | El pedido entero: suma lo que gastan los 4 en él | — |
| Varios pedidos a la vez | supuesto | Un Coordinador lleva un pedido a la vez; el siguiente espera en la cola (4 fijos, uno por rol, con su color) | — |
| Quién ve la píldora y el panel | supuesto | Solo el administrador principal (es su equipo, como el Equipo de agentes) | — |
| Cuánto dura Hora loca | supuesto | El mismo tope de horas que el encendido (1 h de fábrica, lo cambia el principal) | — |
| Dónde corre cada agente de verdad (T4) | **niebla** | **Pregunta para Juan antes de T4** (cambia lo que paga): recomiendo **A · en el Hub (Apps Script), con modelo chico para Buscador y Revisor y mediano para el Coordinador**, como el Equipo de agentes: el costo se mide en cada paso y el tope es exacto. B · el workflow «Claudio» por API (Claude Code completo, se paga por uso y el costo llega al final). C · la rutina del plan (no gasta tokens aparte, pero no se puede medir ni topar por pedido). | pendiente |
| Cómo se ve la píldora y el panel (T3) | tinta | Brillo C (borde y halo); cada uno independiente según su estado y arcoíris cuando trabajan los 4; blanco B · Péndulo; los 4 puntitos ordenados reemplazan la hora y el día (la hora queda ultra chiquita en una esquina); apagados, puntitos con animación de siesta mínima | Juan, 12-dic-2026 (banco pjmxkiic0g336 y su pedido del 12-dic) |
