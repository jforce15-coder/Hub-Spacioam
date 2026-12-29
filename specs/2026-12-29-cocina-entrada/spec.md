# Spec: Entrada de Cocina y control del Joule
## Problema
Para precalentar el Joule había que abrir una receta o Ajustes del Joule y subir de medio grado en medio grado. Al abrir Cocina nadie preguntaba qué se quería cocinar.
## Solución
Al abrir Cocina, la Entrada de Cocina pregunta «¿Qué quieres cocinar hoy?» según la hora, con el Joule arriba y las recetas de esa comida abajo. Joule → Preparar (utensilios y tres pasos) → la Rueda del Joule (A · Perilla, elegida en el banco «Cocina y Joule») con Encender y Apagar ahí mismo. Decisión 245.
## Historias de usuario
### H1 · La pregunta según la hora (P1)
Como administrador principal, al abrir Cocina veo «¿Qué quieres cocinar hoy?» con la comida de esta hora y sus recetas.
**Prueba sola:** a las 8:00 dice «Buenos días · Desayuno» y lista desayunos; tocar uno abre su Ficha.
### H2 · Preparar el Joule (P1)
Como administrador principal, toco «Joule» y veo qué hace falta y tres pasos cortos antes de elegir la temperatura.
### H3 · La rueda (P1)
Como administrador principal, giro la perilla con el dedo grado por grado, entre 20 y 99, o toco un atajo (56, 63, 75, 93).
### H4 · Encender y apagar ahí mismo (P1)
Como administrador principal, toco «Encender» en la rueda, veo cómo sube el agua, me avisa cuando está lista y puedo apagar siempre.
**Prueba sola:** sin conexión y con una cocción en curso, «Apagar» lleva a «El Joule no responde. ¿Cerrar la cocción aquí?».
### H5 · Alma sabe dónde estoy (P2)
Como administrador principal, si le hablo a Alma desde la rueda, sabe que estoy en la Rueda del Joule y, al volver, regreso ahí.
## Decidí (pedido por Alma)
- Solo el Joule en «Precalentar»: el horno y la freidora no se controlan todavía.
- Encender sin tiempo; el tiempo sigue en Ajustes del Joule y en las recetas.
- La Entrada no sale con #joule, #volver ni ?jam=.
