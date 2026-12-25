# 098 · Cola de sesión: cada 3 horas, los 3 proyectos más viejos que esperan a una sesión se le pasan a Claude
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué: cada 3 horas, 3 pedidos, los chicos primero, que se construyan y se unan) · Claude (técnica: cómo)

## Contexto
El 17-dic-2026 se revisaron 65 proyectos del registro en `quien_espera=sesion`: muchos eran elecciones de Juan en Pruebas
que nadie retomó por días, porque un proyecto solo se movía cuando Juan le escribía a una sesión de Claude Code. Seguir solo
(Decisión 078) ya pasa a Claude lo que Juan contestó y lleva 12 h quieto, pero 1 por hora y solo eso. Juan, a la pregunta
«¿pongo una sesión automática que cada 3 horas tome los 3 pedidos más viejos que esperan a una sesión y los construya y una,
empezando por los chicos? Usaría horas de tu plan de Claude y te avisaría al teléfono al terminar»: «Sí».

## Decisión
- Cada 3 horas (`colaSesionHora`; Apps Script no deja un activador cada 3 h, así que corre cada hora y una compuerta deja
  pasar cada 3 h) el Hub elige hasta 3 proyectos de una sesión que esperan a una sesión: primero los chicos (con una elección
  de Juan en su prueba o un «qué falta» de hasta 140 letras) y, dentro de cada grupo, el más viejo por «actualizado».
- Salta lo pausado, bloqueado o externo; lo ya pasado a Claude (`mp:`); lo que la cola tomó o una sesión tocó hace menos de
  6 h; lo que tiene un PR abierto; y lo que pide algo de Juan (pago, contraseña o llave, mensaje a alguien de fuera).
- Elegir y marcar van juntos, con el candado único: el proyecto queda «espera a Claudio», `sesion` = `cola:<hora>` y
  «Lo tomó la sesión automática <fecha>» en su historial. Después sale por `paraClaudeCrear_` (el camino de siempre) y
  `sesion` pasa a `mp:<microproyecto>`, así el cierre del lazo de la Decisión 078 lo deja «unido» o «cerrado».
- Si no salió, el proyecto vuelve a como estaba y espera 6 h. Solo no dispara si Claudio no tiene dónde trabajar (ni el plan
  ni la API): lo decide `claudioDonde_` (Decisión 129); antes la paraba el tope de la API lleno aunque el plan estuviera libre.
- A Juan le llega un aviso corto (tipo `cola_sesion`) con lo que tomó; los resultados llegan como cualquier pedido.

## Por qué
Lo decidido por Juan es trabajo hecho a medias: dejarlo esperando a que él abra una sesión es lo que lo dejó quieto. El
camino de los pedidos a Claudio ya existe, con su reintento y su respaldo: sumarle este caso es lo más chico. Los chicos
primero porque se cierran en una sola sesión y vacían la cola más rápido.

## Lo que no se toca
- No subas de 3 por corrida ni bajes de 3 horas sin Juan: cada pedido es una sesión entera de su plan de Claude.
- La marca va dentro de la misma función que elige y con el candado (`colaSesionTomar_`): sacarla de ahí deja que dos
  corridas tomen el mismo proyecto.
- No uses una segunda forma de disparar rutinas: siempre `paraClaudeCrear_`.
- Lo que Juan dijo y eligió va en `privado` (solo la instrucción de Claude), nunca en el issue: el repo es público.
- Lo que pide algo de Juan no se toma: la instrucción además le prohíbe a Claude escribirle a nadie de fuera.
- `COLA_SESION_ENCENDIDA = 0` (Ajustes › Los 4 Fantásticos) la apaga. El robot `cola_sesion` hace el ensayo (`ensayo: false` corre ya)
  y `cola_sesion_instalar` crea el activador sin esperar a `aprender()`.
- Lo revisa `.github/cola-sesion.js`.

## Dónde vive
- `apps-script/colasesion.js` (colaSesionElegir_, colaSesionMarcar_, colaSesionPedido_, colaSesionTomar_, colaSesionHora)
- `apps-script/avisotexto.js` (cola_sesion) · `apps-script/Código.js` (cola_sesion, cola_sesion_instalar, aprender)
