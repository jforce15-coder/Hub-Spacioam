# Spec: alma-orquestadora (escalera de caminos y plan antes de ejecutar)
## Problema
«Nos estamos demorando mucho en navegación, en hacer cambios y todo. Tenemos que hacer rápidas esas navegaciones, no tan
rápidas que activen alarmas, pero rápidas para ejecutar.» y «cuando estamos dando una instrucción se está yendo
directamente a la ejecución y debe haber un proceso donde alguien revise, planifique la mejor ruta y después ejecute»
(Juan, 13-dic-2026).

Tres ejemplos de hoy: cambiar un texto de una regla de Hospitable se intentó a mano antes de probar la receta que sí guarda;
Los 4 buscaron en la bandeja algo que ya venía en el pedido; y los enlaces públicos de Airbnb, que salen de Hospitable por
API, se pensaban buscar con el navegador. Además, cada paso del Navegador tardaba unos 4 s y tocar un enlace no contestaba.

## Solución
Todo pedido pasa por tres momentos: **plan → revisión → ejecución**.
1. **Plan** (un solo llamado, sin navegar): Alma elige el camino con la **escalera de caminos**, del más rápido al más lento:
   1. lo que ya sabe (la respuesta está en el pedido, en la conversación o en un dato del Hub) o una **receta**/**hábito** guardado;
   2. una API o conector (Hospitable, Gmail, Drive, Calendar…);
   3. el robot o un Apps Script del Hub;
   4. el **Navegador** (solo si no hay otro camino), con sus pasos en **lote**;
   5. pedírselo a Juan.
   El plan dice en una frase: qué camino, qué aparato o pestaña, qué pasos (en lote si se saben), qué necesita de Juan y cuándo.
2. **Revisión** (sin IA cuando se puede): ¿ya se hizo antes? ¿hay una receta o un hábito? ¿el plan pasa por una sesión,
   un código, una tarjeta o un pago (eso es de Juan: «Te toca»)? ¿pide algo que ya está en el pedido? Si algo falla, el
   plan se corrige antes de ejecutar.
3. **Ejecución**: con el camino elegido. Si es el Navegador, rápido y con **ritmo de persona** (rebanada 1, ya hecha).
   Al final se anota cuánto tardó cada camino; el que funcionó se vuelve receta o hábito.

Juan ve el plan: en la píldora de Los 4 y del Navegador («Plan: …») y en la tarjeta del pedido.

## Historias de usuario
### H1 · Plan antes de ejecutar (P1)
Como administrador principal, cuando le doy un pedido a Alma (o a Los 4), veo primero «Plan: …» en una frase y después se ejecuta.
**Por qué esta prioridad:** es lo que Juan pidió explícito; evita los rodeos de hoy.
**Prueba sola:** pedirle a Los 4 «trae el enlace público de Airbnb de un apartamento». La píldora y la tarjeta dicen el plan
(«Plan: Hospitable por API, sin navegador») y no se abre ninguna pestaña.
**Escenarios:** 1. **Dado** un pedido que Hospitable cubre, **cuando** Alma lo planea, **entonces** el plan usa la API y no
navega. 2. **Dado** un pedido cuyo dato ya viene en el texto, **cuando** se planea, **entonces** el plan no busca en la bandeja.
### H2 · Revisión del plan (P1)
Como administrador principal, Alma revisa el plan antes de ejecutar: si hay una receta o un hábito lo usa; si el plan toca
una sesión, un código, una tarjeta o un pago, me dice «Te toca» en vez de intentarlo.
**Por qué esta prioridad:** el ejemplo de la regla de Hospitable: la receta que guarda existía y no se usó.
**Prueba sola:** con el hábito «cambiar un texto en el editor de Hospitable» guardado, pedir un cambio de texto: el plan dice
«Plan: receta del editor de Hospitable (reemplazar, tecla, esperar, salir)».
**Escenarios:** 1. **Dado** un hábito que calza, **cuando** se revisa el plan, **entonces** se usa el hábito.
2. **Dado** un plan que pasa por iniciar sesión, **cuando** se revisa, **entonces** el paso queda como «Te toca: …».
### H3 · Mapa de caminos (P2)
Como administrador principal, Alma sabe qué cubre cada API y conector (qué se puede leer y qué cambiar) para no abrir el
navegador cuando no hace falta.
**Por qué esta prioridad:** sin el mapa el plan adivina; con él es una consulta.
**Prueba sola:** preguntarle «¿cómo cambiarías una regla de mensajes de Hospitable?»: dice que el conector solo la lee y que
cambiarla va por el Navegador con la receta del editor.
### H4 · Aprende cuánto tarda cada camino (P2)
Como administrador principal, cada pedido anota qué camino usó y cuánto tardó; un camino que funcionó se vuelve receta o
hábito, y la próxima vez se elige primero.
**Prueba sola:** hacer dos veces el mismo pedido: la segunda va por el camino guardado y tarda menos.
### H5 · Navegador rápido (P1) — rebanada 1, hecha
Como administrador principal, cuando el Navegador hace algo, cada paso tarda lo que tarda la página, no pausas fijas;
varios pasos van juntos; tocar un enlace contesta.
**Prueba sola:** pruebas/velocidad del repo navegador (antes y después abajo).
### H6 · Sin activar alarmas (P1) — rebanada 1, hecha
Como administrador principal, el Navegador nunca hace ráfagas: pausas al azar, un tope de acciones por segundo por sitio y
escribe por trozos.
**Prueba sola:** en un lote, entre dos acciones pasan al menos 150 ms y nunca más de 2 acciones en un segundo en el mismo sitio.
### H7 · En paralelo cuando se puede (P3)
Como administrador principal, si un pedido tiene partes independientes, van a la vez en varias pestañas o agentes.
**Prueba sola:** pedir dos búsquedas independientes: terminan en el tiempo de la más larga, no en la suma. [ACLARAR: cuántas a la vez]

## Requisitos
- **R-01**: Ningún agente navega sin un plan escrito antes (camino, aparato o pestaña, pasos, qué necesita de Juan).
- **R-02**: El plan es barato: un solo llamado (el modelo chico o reglas sin IA), sin abrir páginas.
- **R-03**: La revisión mira recetas, hábitos y lo ya hecho, y nunca deja pasar una sesión, un código, una tarjeta ni un pago.
- **R-04**: El plan se ve en la píldora («Plan: …») y en la tarjeta del pedido.
- **R-05**: Cada ejecución anota camino, tiempo y si funcionó.
- **R-06** (rebanada 1): el Navegador espera señales (página quieta, el elemento ya está) en vez de pausas fijas, siempre con tope.
- **R-07** (rebanada 1): ritmo de persona con estos números (viven en safari/navegador.user.js, SONDEO, RITMO y QUIETA):

| Qué | Número |
|---|---|
| Pausa entre dos acciones que la página ve (tocar, escribir, abrir…) | al azar entre 150 y 600 ms, contada desde la acción anterior en ese sitio (si el viaje al centro ya tardó más, no se suma nada) |
| Tope por sitio | nunca más de 2 acciones en un segundo |
| Entre dos páginas nuevas del mismo sitio | al azar entre 0,7 y 1,5 s |
| Escribir | por trozos de 3 a 9 letras, 25 a 70 ms entre trozos, máximo ~1,5 s por campo |
| Página quieta | 300 ms sin cambios ni descargas nuevas y nada «cargando…» a la vista; tope 3 s después de tocar, 1,5 s después de escribir, 5 s al cargar una página |
| El elemento ya está | hasta 3 s con texto o selector; 0,6 s con un número |
| Sondeo del centro | con trabajo en los últimos 30 s: casi sin pausa (150 ms) y el centro retiene hasta 8 s; hasta 3 min: cada 1,2 s; en reposo: cada 3 s |
| Centro mirando la caché | cada 150 ms (antes 400) |
| Lote | hasta 12 pasos por comando |
| Leer, buscar, mirar archivos | sin pausa (la página no lo ve) |

- **R-08**: Las preguntas abiertas (aclaraciones.md) no bloquean la rebanada 1.

## Éxito medible
- **E-01** (medido): editar una regla en 6 pasos pasó de 23,4 s a 12,7 s; en un lote, 5,6 s.
- **E-02** (medido): tocar un enlace que cambia de página pasó de 50,7 s sin respuesta a 4,1 s.
- **E-03**: ningún pedido de Los 4 abre el navegador para algo que cubre una API (contado en la traza de Los 4 durante 2 semanas).
- **E-04**: el plan cuesta menos de 1 centavo de dólar por pedido y tarda menos de 3 s.
- **E-05**: ningún sitio le pide a Juan verificar que es humano por culpa del ritmo (lo que reporte Juan).

## Supuestos
- El centro (Code.gs del repo navegador) lo pega y lo publica Juan; el userscript 0.6 funciona también con el centro viejo.
- Las páginas que siempre se mueven (carruseles) llegan al tope de la espera, no a la señal.
- La escalera usa los caminos que ya existen; esta pieza decide y anota, no los reescribe.
