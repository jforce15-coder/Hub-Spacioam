---
name: checkpoint
description: "Úsalo antes de un cambio grande o riesgoso, al empezar y al terminar un trabajo, o cuando la sesión puede cortarse: anota el estado (rama, último commit, PRs abiertos, qué falta) en el registro de proyectos con el robot proyecto_upsert y deja un commit WIP en la rama de trabajo si hace falta."
argument-hint: "[nombre del proyecto o id pj…] [nota]"
---

# /checkpoint · el estado queda anotado antes de seguir

El **registro de proyectos** (`apps-script/registro.js`, vista https://hub.spacioam.com/alma/proyectos.html) es la lista única
que leen Juan, Claudio de la app y las demás sesiones. Un punto de control deja ahí dónde va el trabajo, para que nadie
dependa del chat de esta sesión. Idea tomada del /checkpoint de everything-claude-code (ver `.claude/NOTICE.md`): en vez de un
log local, el estado va al registro, y lo que la sesión guarda para sí misma sigue siendo de `/handoff-save`.

## 1. Junta los hechos (solo leer)

- Repo y rama: `git rev-parse --show-toplevel`, `git branch --show-current`.
- Último commit: `git log -1 --format='%h %s'`; sin commit: `git status --short | wc -l`.
- PRs abiertos de la rama: `gh api 'repos/jforce15-coder/<repo>/pulls?state=open&head=jforce15-coder:<rama>' --jq '.[] | "#\(.number) \(.title)"'`.
- Qué falta: lo que queda de tu lista de tareas, en una línea simple.

## 2. Commit WIP, solo si hace falta

Si hay cambios sin commit y lo que viene puede romperlos (un cambio grande, un rebase, una sesión que se puede cortar):
commit en **tu rama de trabajo**, nunca en `main` ni en el repo compartido. Mensaje en español, sin acentos graves ni
modelos: `WIP · <qué quedó a medias>` y las líneas de atribución de la sesión. Súbelo solo si el hook de `git push` pasa
(nunca `SALTAR_REVISION`); si no pasa, queda local y se dice en la nota.

## 3. Anótalo en el registro

La llave del robot **no se escribe nunca**: ni en el chat, ni en un archivo, ni en el comando. Sale de la variable de entorno
`ROBOT_TOKEN` de la sesión (o del camino que la sesión diga para cargarla en esa variable). El script la lee de ahí y no la
imprime:

```
node .claude/skills/checkpoint/robot.js proyecto_upsert '{"nombre":"<proyecto>","ruta":"<Proyecto › Subproyecto, p. ej. Alma App › Voz>","estado":"en trabajo","que_falta":"<qué falta>","quien_espera":"sesión","donde":"Hub #<pr o issue>","nota":"Punto de control · rama <rama> · <commit corto> · <N sin commit>"}'
```

- **El relevo** (`claudio/puertas/sesion.md`): en el mismo punto de control anota lo hecho, lo comprobado con su commit y lo que
  sigue, con la rama ya subida, para que otro cerebro de Claudio siga desde ahí.
- Busca primero si ya existe: `node .claude/skills/checkpoint/robot.js proyectos_listar '{"abiertos":true,"origen":"sesion_claude_code"}'`
  y usa su `id` (así no se duplica). Lee también `{"quien_espera":"sesión"}`: ahí están las respuestas de Juan.
- Estados: en trabajo · espera a Juan · por probar · espera a Claudio · espera externa · bloqueado · en pausa · listo · unido ·
  cerrado. Ruta: «Proyecto › Subproyecto» (Alma App, Spacio AM, The Gentle Stoic Parent o Personal; el subproyecto puede
  ser nuevo; `apps-script/proyectoruta.js`). La esfera es solo para archivos (Decisión 018).
- Si lo único que falta es que Juan lo pruebe: estado «por probar» con su `guion` (`banco`: el id del banco de prueba, de
  `docs/plantillas/banco-prueba.html`; 2 a 6 pasos: haces, deberia, donde app|pagina|ipad, senal; necesita, minutos, build),
  nunca «espera a Juan» ni «listo» (el robot se niega; `apps-script/pruebaguiada.js`).
- Nada personal en ningún campo (el robot rechaza correos, teléfonos, códigos de reserva y llaves).
- Si el script dice que falta `ROBOT_TOKEN`, no la pidas en el chat: deja el estado en tu respuesta y sigue.

## Respuesta

```
/checkpoint · <proyecto>
Rama       <rama> · <commit corto> · <N sin commit | limpio>
PRs        <#n título | ninguno>
Falta      <qué falta>
Registro   <id pj… creado | actualizado | sin llave: no anotado>
WIP        <commit hecho y subido | local | no hizo falta>
```
