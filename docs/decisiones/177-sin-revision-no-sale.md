# 177 · Sin revisión no sale: si el revisor falla, la respuesta espera
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (el mismo proceso con cualquier cerebro) · Claude (técnica: cómo)

## Contexto
Juan: «indiferentemente de cuál es el cerebro que esté contestando, el proceso siempre debe ser el mismo». Toda respuesta de la cola
pasa por `verificar_`, pero si el revisor no contestaba (caído, vacío, JSON roto), en VERDE se daba por aprobada y salía. Ninguna
decisión lo pedía: era el «ante la duda, aprueba» del prompt, que habla del revisor que leyó y dudó, no del que no leyó. En AMARILLO se
retenía sin otro intento, con un correo por mensaje.

## Decisión
- **Estricto para aprobar, amplio para frenar** (`veredicto_`). Aprueba solo si la respuesta entera es un JSON con «ok» en sí y sin ningún
  reparo: el revisor puede estar citando un veredicto que escribió el huésped. Rechaza con un «ok» en no o una categoría que empieza en
  1 a 4, aunque venga cortado o con texto alrededor: se corrige y se revisa de nuevo, sin pedirle otra opinión al segundo modelo. Lo que
  no es ni una cosa ni la otra es «sin revisión». El formato va también en la regla fija del código, por si el prompt de Ajustes cambia.
- **El hilo y el borrador van como datos**, en campos JSON: un «BORRADOR:» escrito por el huésped no se confunde con el título.
- **Reintento corto**: el segundo intento, que ya existía, va con el otro modelo del Hub por la misma escalera. Si el primero tardó más
  de 60 s, no se hace.
- **Si tampoco, no sale en ningún nivel** (`sinRevision_`): el turno vuelve a la cola y se escribe y revisa de nuevo, con lo que el
  huésped haya escrito mientras tanto. Al tercer intento queda retenido, con su borrador en el Hub.
- **Avisa la red de la Decisión 172**, no un correo por mensaje: suelto con el borrador dentro, y junto si son muchos. Un «gracias» no avisa.
- **Si el revisor leyó y rechazó dos veces, avisa la misma red** (`chicoRetenido_`): en el mismo minuto, una vez, con el reparo, e insiste si
  nadie contesta. Si la conversación ya tenía su aviso y nadie contestó, no sale otro, salvo
  que lo nuevo sea urgente; si ya le habían contestado, es un caso nuevo y avisa al momento (hasta 3 sueltos en 20 min; lo demás, junto). Lo que la red no atiende (apagada, un «gracias») sigue con su correo;
  de quien escribe sin reserva también, y la red solo insiste, sin nombre ni texto.
- **El borrador sale en el aviso con •••• donde hay un código o un dato de contacto** (`borradorFuera_`). Quedan las fechas, las horas y el
  número de apartamento o torre si es claro que lo son y la frase no habla de un código; en duda, tapa.
- **Completo, en la conversación** (`bandejaRetenidos_`): una nota del hilo desde el primer fallo, solo para quien puede verla, que se va
  al contestar. En el Hub, el que espera dice «no salió, falta revisarla» y el retenido queda como nota.
- **Con la red apagada** (`CHICO_RED`), lo urgente avisa al primer fallo y lo demás, al tercero.
- **Un socio espera igual**: la frase fija «lo consulto con Juan» (Decisión 017) sale solo al tercer intento, o si el revisor sí
  leyó y rechazó. A un simple «gracias» le va el acuse, sin consultar a Juan.
- **Lo mismo para los otros textos de la cola**: la despedida que se pide dos veces, el segundo intento con un socio y lo que reescribe la Escritura clara (si no pasa, sale el que ya había pasado).

## Por qué
Una respuesta que tarda unos minutos se arregla; una equivocada ya la leyó el huésped. Y el aviso trae el borrador para que contestar
cueste una lectura.

## Lo que no se toca
- El prompt del revisor y lo que considera error. Un reparo que no es grave sigue sin frenar, y uno grave se corrige una vez.
- Los textos fijos (dirección, contención, código de emergencia) salen igual: no los escribe la IA.
- **Fuera de la cola quedan caminos con sus propias protecciones y sin este revisor**: consultas (`inquiryResponder_`, `inqOcupada_`), promesas
  vencidas (`rutinahora.js`, `promesadueno.js`), reseñas (`resenas.js`) y la voz en vivo. Llevarlos por aquí es otro cambio. Consultas y promesas vencidas ya pasan por el revisor: Decisión 189.

## Dónde vive
- `apps-script/Código.js`: verificar_, veredicto_, revisado_, sinRevision_, borradorFuera_ y sus llamadas en procesarTurno_.
- `apps-script/agentechico.js`: chicoRetenido_, y chicoBorradorFila_ y chicoBorradores_, que ponen el borrador en el aviso.
- `apps-script/bandejaunica.js` (bandejaRetenidos_), `alma/bandeja.html` (pintarHilo) e `index.html`: el borrador en la conversación.
- `apps-script/socioresponde.js`: el segundo intento con un socio.

## Cómo se cuida
`.github/sin-revision.js` corre la cola de verdad y solo dobla internet y las hojas: los fallos del revisor y los veredictos dudosos, la recuperación, 40 huéspedes a la vez y,
quitando cada arreglo, que la prueba caiga. También mira que nadie nuevo use `redactar_` sin revisar.
