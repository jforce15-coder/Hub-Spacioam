# 039 · Los 4 Fantásticos duermen con una nota en vez de esperar abiertos, y los topes los pone el Hub
**Estado:** vigente
**Fecha:** 12-dic-2026 · **Quién decidió:** Juan («que no se queden activos sin hacer nada; o se ponen en sleep o se
reconectan solo cuando lo necesitan, y que se vea el ahorro»; topes de 30 US$ al día y 3 US$ por tarea, 1 h encendidos,
máximo 4); cómo se hace, Claude (técnica)

## Contexto
El reporte del 11-dic midió que una sesión parada no gasta mientras está quieta, pero al despertarla vuelve a cargar todo
su contexto, y eso es lo caro: un ayudante esperó las pruebas de Juan 99 y 59 minutos y al volver recargó más de 360 mil
tokens; dos respuestas cortas tras pausas largas costaron 2,13 y 2,04 US$ solo por recargar. Si cada agente espera abierto
(una página del navegador, una aprobación, un pago), el gasto se va en recargas.

## Decisión
- **Modo descanso:** un agente sin trabajo inmediato guarda una **nota de descanso** (10 a 500 letras: dónde va y qué hace
  al despertar) y se cierra (`durmiendo`). Despierta **solo** cuando llega lo que esperaba (misma espera y misma
  referencia), con su nota, su objetivo y lo que llegó; **nunca con el historial**. Sin nota no duerme.
- **El ahorro se cuenta:** al despertar, lo que no se recargó (tokens del contexto menos los de la nota, al precio de
  escribir en la caché) se suma al agente, al pedido y al día, y se ve en el panel y en el informe.
- **Los topes los pone el Hub, no el agente:** cada agente pide permiso antes de cada paso (`cuatroPaso_`); el Hub revisa
  la bandera, el tope de la tarea (el pedido entero, lo de los 4 junto) y el del día, y la validación de foco. Al llegar
  a un tope, el agente entrega lo que tiene y se cierra.
- **4 fijos, uno por rol:** nunca hay más de 4 trabajando porque solo existen 4; un encargo para un rol ocupado espera en
  la cola. Hay un solo Navegador porque el Departamento de Navegación tiene un solo Safari (`navegacion.js`).
- **Sin avance 10 minutos → trabado:** lo dice (informe) y espera a una persona, también en descanso.

## Por qué
Es la única forma de que «no se queden activos sin hacer nada» ahorre de verdad: cerrar y recargar todo sale igual de caro
que esperar; cerrar y despertar con una nota corta no. Si el agente decidiera sus propios topes, el primero que se equivoca
gasta el día.

## Lo que no se toca
- Un agente que espera **no** se deja abierto «por si acaso»: duerme con nota.
- Al despertar **no** se le pasa el historial de la conversación: solo la nota, el objetivo y lo que llegó.
- La revisión antes de cada paso **no** se salta para ir más rápido: es donde se apaga todo de golpe y donde se cuidan los
  topes.
- El estado cabe en dos propiedades del script (nota, objetivo y cola con tope); no se agrandan sin mover el estado a una
  hoja.

## Dónde vive
- `apps-script/cuatro.js`: cuatroEsperar_, cuatroDespertar_, cuatroAhorro_, cuatroPaso_ y cuatroAlDia_.
