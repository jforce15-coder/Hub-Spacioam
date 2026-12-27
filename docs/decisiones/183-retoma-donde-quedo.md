# 183 · Si la IA se cae a media tarea, Alma sigue donde quedó
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (que siga donde quedó) · Claude (técnica: cómo)

## Contexto
Con los dos peldaños de la escalera caídos, un pedido sin empezar pasaba a la cola, pero uno que ya había hecho algo se quedaba ahí: «lo
demás quedó sin hacer y no lo guardé». Era para no hacer nada dos veces. La conversación del turno ya trae el resultado de cada
herramienta: seguir desde ahí no repite nada.

## Decisión
- **Se guarda el turno, no el pedido** (`iaRetomaGuardar_`): va a la caché igual que el de una llamada que se corta, y en la cola de la IA
  queda un ítem con su `sg`. Al volver, `iaColaRetomar` se lo pasa a `vozSeguirPronto`, nunca a `opAgente_`, que empezaría de cero.
- **Una sola vez**: el turno guardado se saca de la caché antes de seguir.
- **En la duda, no se retoma** y se dice qué quedó hecho: la IA vuelve en 5 h o más (la caché dura 6), pasaron 5 h desde la primera caída, a una
  herramienta le falta su resultado, el turno tenía herramientas limitadas, pudo pedirlo otra voz, el mismo pedido ya esperaba a medias, o no se pudo guardar.
- **Los mismos frenos**: viajan las palabras de Juan, si vino de una llamada, si es privado y si ya había que preguntarle otra vez. Pasadas
  6 h, su sí ya no vale.
- **Sin el razonamiento guardado**: está atado al system de antes y, por Google, su error 400 queda tapado por el de Claude directo.
- **Mientras espera cuenta como pedido en curso** (`spEnCurso_`): repetirlo no abre otro.
  Sigue contando desde que sale de la cola hasta que tiene su anillo; ya vencido, no.
- **Si la persona escribió algo más mientras esperaba, su sí ya no vale**: al retomar, y otra vez antes de cada acción (`complAntes_`), se lee su chat (`seguirDijoOtra_`), así entra lo que dijo
  por cualquier canal; lo que falte por mandar o cambiar se pregunta. Si el chat no se puede leer, también se pregunta. Vale igual para un pedido entero que esperaba en la cola.
- **Un envío que terminó en error pudo haber salido**: al retomar, el código no deja mandar nada sin preguntar (`envioConError_`).
- **Nada se pierde callado**: antes de salir de la cola, el turno queda anotado en la propiedad `IA_SIGUE` (corta) y se borra tras su salida. Si
  Google corta la ejecución o el estado vence, se avisa una vez con lo hecho y no se repite, aunque la IA siga caída.
- **Un solo aviso por turno**: otra caída lo devuelve a la cola sin otra tarjeta. Para saber si ya hay IA se prueba el modelo que usa el turno.
- Interruptor: `IA_RETOMA` = 0 en las Propiedades.

## Por qué
Juan pide algo una vez y espera que se termine. Decirle «pídeme solo lo que falta» le deja a él la cuenta de qué se hizo.

## Lo que no se toca
La vuelta de cierre (tras 8 vueltas) no se guarda. Un pedido sin nada hecho sigue en la cola como antes.

## Dónde vive
- `apps-script/ia.js`: iaRetomaGuardar_, iaColaPoner_, iaColaRetomar, iaColaEsperan_, iaSigueRevisar_.
- `apps-script/retomar.js`: seguirEstadoGuardar_, seguirEncolar_, seguirRetomaMsgs_, seguirDijoOtra_, vozSeguirPronto.
- `apps-script/envioconfirma.js`: envioConError_.
- `apps-script/agente.js` (opAgenteBucle_) y `apps-script/segundoplano.js` (spEnCurso_).

## Cómo se cuida
`.github/retoma-donde-quedo.js` corre el bucle, la cola y la retoma de verdad con dobles de internet y, quitando el paso de la cola, cae.
