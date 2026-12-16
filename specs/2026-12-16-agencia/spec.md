# Spec: Alma App › Los 4 › Agencia de especialistas

Pedido de Juan (16-dic-2026). Kit: construir. Decisión 072. Versión corta para el repo.

## Problema
Juan, 16-dic-2026: «si hacemos un pedido de algo técnico, entonces el resultado tiene que ser de excelente nivel… que el
agente que orquesta escoja al agente correcto.» Hoy Los 4 trabajan cada parte con un prompt corto de su rol (Buscador,
Navegador, Revisor) y Alma contesta con el suyo: nadie trae la experiencia de un especialista (seguridad, diseño, SEO…).

## Solución
La **Agencia de especialistas**: los ~260 especialistas de msitarzewski/agency-agents (MIT, commit dca2ec4) en `agencia/`,
servidos por hub.spacioam.com (nunca dentro de Apps Script). Un filtro barato, sin IA, deja ~8 candidatos solo si el pedido es
técnico; el Coordinador elige uno o ninguno por parte, con su porqué en una línea; el agente de esa parte trabaja con el
**sombrero** del especialista (~1 500 tokens, en su system, cacheado 6 h); las reglas de Spacio AM mandan. Alma tiene la
herramienta `especialista` (a demanda) para elegirlo en el chat o pasárselo a Los 4.

## Historias de usuario
1. Como administrador principal, cuando pido algo técnico a Los 4, el Coordinador elige al especialista que calza para cada
   parte y la historia del agente dice «Con el sombrero de …».
2. Como administrador principal, cuando pido un mandado (un museo, comida) o charlo, nada cambia ni gasta de más.
3. Como administrador principal, cuando le pido a Alma algo técnico por chat, me dice en una línea a quién eligió y contesta
   con ese nivel, o se lo pasa a Los 4 con ese especialista.
4. Como Claude, puedo subir de versión la Agencia con `node tools/agencia.js --importar <clon>` tras revisar lo nuevo, y la
   revisión automática me avisa si el índice o los sombreros no están al día.

## Supuestos (lo más simple, anotado)
- Los nombres de los especialistas se muestran como vienen (en inglés) con su división en español: «Security Architect (Seguridad)».
- La voz no cambia (tope de 42 800 letras): Alma usa la herramienta solo en el chat escrito; por voz, Los 4 eligen igual.
- La app de iPhone ya pinta la historia del agente: la fila «Con el sombrero de …» llega sola; la línea bajo el nombre es solo de Los 4 en Safari por ahora.

## Tareas (una rama, un PR)
- T1 `agencia/` + `tools/agencia.js` (importar, índice, sombreros, revisar) + LICENSE y README con atribución.
- T2 `apps-script/agencia.js`: filtro, lectura con caché, sombrero, herramienta de Alma.
- T3 Los 4: candidatos al Coordinador, `especialista` en planear/repartir, `esp`/`espn` en parte, cola y agente, sombrero en el
  system, historia y la tarjeta de Los 4 en Safari; robot `cuatro_prueba_real` con `agencia: true`.
- T4 Glosario, Decisión 072, mapa de funciones, revisiones `.github/agencia.js` y sección 10 de `.github/cuatro-lanzar.js`.
