# 078 · Lo que Juan eligió no se queda quieto: a las 12 h sin sesión, Alma se lo pasa a Claude
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (que no se quede quieto) · Claude (técnica: cómo)

## Contexto
El 14-dic-2026 Juan eligió «C · Carril» para Los 4 en su prueba. La elección dejó el proyecto en «sesión» con «Léelo y
sigue», y la tarjeta le dijo «La próxima sesión de Claude Code lo lee». Ninguna sesión lo leyó: el registro solo se mira
cuando una sesión empieza y busca `quien_espera=sesion`, y nadie empieza una sesión por eso. El 17-dic Juan: «eso ya lo
habíamos escogido, no sé qué ha pasado». Ese día había 35 proyectos así, algunos con 4 días de espera.

## Decisión
- El Hub ya sabe abrir una sesión de Claude solo: `paraClaudeCrear_` (issue + rutina de Claude, con su respaldo por API).
  Se usa ese camino, no uno nuevo.
- Cada hora (Rutina de cada hora, paso 3c, `regSeguirSolos_`): lo que Juan contestó o eligió y lleva 12 h sin que una sesión
  lo toque se le pasa a Claude. Como mucho 1 por vuelta y 6 por día (cada uno es una sesión entera). El proyecto queda
  «espera a Claudio» y guarda su pedido en la columna `sesion` como `mp:<id del microproyecto>`.
- Cuando ese microproyecto se une o se cierra, el proyecto del registro pasa a «unido» (con «Construido en #N») o «cerrado».
- La tarjeta ya no promete «la próxima sesión lo lee»: dice que, si nadie lo toma en 12 h, Alma se lo pasa a Claude.

## Por qué
Una elección de Juan es trabajo decidido. Dejarla a que alguien la encuentre por casualidad es perderla. El camino de los
pedidos a Claudio ya existe, se prueba todos los días y tiene su reintento y su respaldo: sumarle este caso es lo más chico.

## Lo que no se toca
- El issue es público: lo que Juan dijo y eligió (el historial, sus notas, su «Tu versión») va en `privado`, que solo entra
  a la instrucción de Claude. Nunca en `que_quiere`.
- No subas el tope por vuelta ni por día sin Juan: cada pedido gasta del plan de Claude.
- No lo pases si una sesión ya lo tocó después de Juan, ni lo pausado, bloqueado, externo o reabierto a mano.
- No pases un «Sí» suelto sin la pregunta que contesta: Claude no sabría a qué dijo que sí (el 14-dic hubo 16 así, y
  algunos eran mandarle un mensaje a alguien). La instrucción le dice a Claude que no le escriba a nadie de fuera.
- `RSEG_APAGADO = 1` en las Propiedades del script lo deja solo contando. El robot `proyectos_seguir` hace el ensayo
  (`ensayo: false` y `ids` lo pasa ya, hasta 3).
- Lo revisa `.github/registro-seguir.js`.

## Dónde vive
- `apps-script/registroseguir.js` (regSeguirElegir_, regSeguirPedido_, regSeguirSolos_, regSeguirGuardar_)
- `apps-script/rutinahora.js` (paso 3c) · `apps-script/registro.js` (regResponder_) · `apps-script/Código.js` (proyectos_seguir)
