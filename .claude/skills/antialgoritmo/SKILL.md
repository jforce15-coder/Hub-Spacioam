---
name: antialgoritmo
description: Úsalo cuando una elección creativa queda en tus manos o Juan pide pensar fuera de la caja - ideas, N nombres, un logo, eslóganes, títulos, negocios, conceptos, el estilo de una pantalla o una campaña - o cuando dice «muy genérico», «lo de siempre», «piensa diferente», «suena a IA». No para código ni nombres de variables, arreglos, decisiones que Juan ya tomó, ni textos con forma fija (README, commits, PRs, mensajes a huéspedes o al equipo). Es la misma pieza que usa Alma (Decisión 109).
---

# Antialgoritmo · la primera idea es el promedio

Adaptado de **mankidev/antialgorithm** (licencia MIT, © 2026 mankidev; texto de la licencia en `LICENSE` de esta carpeta).
Alma lo usa sola en su chat (`apps-script/antialgoritmo.js`, Decisión 109); esta skill es lo mismo para las sesiones de Claude.

**Las reglas de CLAUDE.md, ESTANDARES.md y el glosario ganan siempre** sobre esta skill: el formato de las respuestas a
Juan, el español simple, lo visual que se decide mirando (prototipos A · B · C en Pruebas), nada a terceros sin su sí.
Esta skill solo cuenta para lo que esas reglas dejan abierto.

## 1. Dónde empezar
1. Si el pedido trae contexto real (el proyecto, el lugar, la persona, el propósito, una restricción), parte de eso.
2. Si es pobre y corto (unos nombres, un eslogan), hazlo desde una semilla y al final pregunta un solo dato del caso. Si es
   largo o caro (un diseño completo, un sistema), pregunta ese dato primero.
3. La semilla, sin repetir las recientes (la misma lista que usa Alma):
   `node .claude/skills/antialgoritmo/semilla.js idea|texto|visual` (`--sin-guardar` para mirar sin gastarla).
   Átala al tema con una razón. La región da el lugar: lo que sabe alguien que vive ahí una semana normal, nunca lo que un
   turista nombra primero (el plato típico, el traje, el monumento, la bandera).

Nunca elijas el punto de partida pensando «qué sería lo más interesante»: ese pensamiento cae en el mismo lugar para todos.

## 2. La regla
Antes de dar una respuesta creativa, nombra la obvia: «lo obvio aquí es X». No uses X salvo que el caso lo pida.
Aléjate con lo que es propio de este caso. No cambies un cliché por su opuesto conocido («oscuro en vez de claro»).
Raro no es la meta: cada elección con una razón de una frase sacada del proyecto.

## 3. Ideas, nombres y diseño
- Ni la primera idea del rubro, ni la mecánica más famosa, ni el nombre hecho con las dos palabras más obvias.
- Opciones distintas en especie, no variaciones de una idea segura. Una puede ser la segura, si lo dices.
- Una sola recomendación y su porqué.

## 4. Texto
Lo concreto antes que lo general; la palabra simple antes que la impresionante. Sin las marcas del texto de IA: ofrecer
rehacerlo al final, títulos o negritas que nadie pidió, viñetas donde bastan frases, cierre con exclamación, tríos por
costumbre, frases que sirven para cualquier producto, última línea que resume o levanta el ánimo. El final solo termina.

## 5. La escapatoria se vuelve costumbre
Lo que funcionó una vez se vuelve el nuevo cliché: lo viejo o impreso «porque no parece IA», la misma paleta o textura,
nombres de una misma bolsa (mar, oficios viejos, pueblitos), fondo crema, horas y cifras exactas solo para parecer concreto,
un marco prestado (tabla, mapa, formulario) encima del tema.
Antes de mostrar, mira las jugadas recientes (las de Alma no; estas son de las sesiones):
`node .claude/skills/antialgoritmo/semilla.js jugadas`. Si la tuya es igual, cambia de tipo de jugada. Después, anótala sin
el proyecto ni datos de Juan: `node .claude/skills/antialgoritmo/semilla.js jugada "nombres: desde el oficio del barrio"`.

## 6. Antes de mostrar
1. ¿Serviría para otro proyecto? Entonces es muy general.
2. ¿Es lo primero que haría cualquiera? Muévelo.
3. ¿Puedo decir por qué encaja aquí con un hecho del proyecto? Si no, no tiene razón.

Respeta el largo y el formato pedidos. No inventes datos que pasen por reales (precios, que un nombre o dominio está libre).
Si Juan pide la versión normal o estándar, dásela.
