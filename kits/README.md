# Kits: un proceso con fases para cada tipo de pedido

Idea tomada de [spec-kit](https://github.com/github/spec-kit) de GitHub (MIT; ver `.claude/NOTICE.md`) y hecha nuestra
(Juan, 3-dic-2026): «ellos tienen ciertas clasificaciones, pero nosotros, conforme vayamos usando, podríamos crear kits
para otros usos… que se vayan creando dependiendo de las necesidades, que sea dinámico».

## Qué es un kit

Un **kit** es la receta para un tipo de pedido: sus **fases** en orden, qué deja cada una y cuándo está hecha.
- Construir algo nuevo lleva el kit `construir`.
- Arreglar algo roto lleva `arreglar`.
- Decidir si una idea vale la pena lleva `evaluar-idea`.

Cuando llega un pedido que no cabe en ninguno, **nace un kit nuevo** con `/kit-nuevo`. Desde ese momento, el próximo pedido
parecido ya lo tiene.

Las fases son piezas que se reusan (`kits/fases/`). Hoy hay 15: recibir, investigar, definir, dar forma, decidir,
especificar, aclarar, planear, tareas, construir, converger, analizar, causa, verificar y cierre. Un kit nuevo arma su receta
con esas piezas. Solo si de verdad falta algo agrega una fase propia, dentro de su carpeta.

## Cómo se usa

| Qué | Cómo |
|---|---|
| Empezar un pedido | `/kit <el pedido en palabras de Juan>`: elige el kit (o propone uno nuevo), abre `specs/<fecha>-<nombre>/` y corre la primera fase |
| Seguir | `/kit seguir <nombre>`: corre la siguiente fase pendiente de ese trabajo |
| Ver lo abierto | `node tools/kits.js --abiertos` |
| Crear un kit | `/kit-nuevo <para qué>` |
| Revisar todo | `node tools/kits.js --revisar` (también corre en `estandares.yml` y en `revisar-local.js`) |

## Dónde vive cada cosa

- `kits/constitucion.md`: los principios que todo kit respeta. Apunta a CLAUDE.md, ESTANDARES.md, la pirámide y el glosario;
  no los copia.
- `kits/fases/<fase>.md`: qué hace cada fase y la plantilla de lo que deja.
- `kits/<kit>/kit.json`: la receta (para qué, cuándo sí, cuándo no, las fases y el veredicto final).
- `kits/catalogo.json`: la lista corta que lee `/kit` para elegir. La arma `node tools/kits.js --catalogo`; nunca se edita
  a mano.
- `specs/<AAAA-MM-DD>-<nombre>/`: un trabajo hecho con un kit. Guarda el `estado.json` (kit, fase en la que va, fases
  hechas, veredicto, PRs) y un archivo por fase.

## Cómo crece solo

1. **Nace:** `/kit` no encuentra un kit que quepa y arma uno con `/kit-nuevo`, en el mismo PR del trabajo. A Juan se le dice
   en una línea («Nació el kit «X» para Y»); no necesita su sí, igual que un archivo nuevo.
2. **Se prueba:** el kit es «nuevo» mientras no tenga un trabajo cerrado con buen veredicto. Con el primero pasa a
   «probado». Esto lo calcula `tools/kits.js` desde `specs/`; nadie lo marca a mano.
3. **Mejora:** la última fase de todo kit es **cierre**. Ahí se anota el veredicto y qué le faltó o le sobró al kit. Si algo
   se repite, se cambia la receta (CLAUDE.md §8).

## Alma también usa kits

Juan, 4-dic-2026: «Kits: sí». Alma usa los kits que dicen `"para": ["alma", …]` en su `kit.json`; hoy son **operacion**
(un pedido del día a día de varios pasos: hacer y comprobar) y **evaluar-idea**. Los de código (construir, arreglar) siguen
siendo de las sesiones de Claude.

- Alma no lee el repo: `node tools/kits.js --catalogo` también arma `apps-script/kitsdatos.js` con esos kits y el
  «Qué hace» y «Hecha cuando» de cada fase. Por eso toda fase lleva esas dos líneas (la revisión lo pide).
- Su herramienta `kit` (chat y WhatsApp, solo el administrador principal) elige, abre, avanza fase por fase y cierra.
- Su trabajo vive en el **registro de proyectos** (privado), en el campo «kit» de la fila, no en `specs/`.
- Si ningún kit cabe y el pedido se va a repetir, Alma lo anota con `falta`: queda «espera a sesión» y la próxima sesión
  de Claude crea el kit con `/kit-nuevo`. Así el catálogo crece con lo que pide la operación.

## Reglas fijas

- El repo es **público**: en `specs/` no van teléfonos, correos, nombres de huéspedes ni llaves. A cada persona se le nombra
  como la conoce Alma («la recepción de un edificio»). `tools/kits.js --revisar` lo vigila.
- A Juan se le pregunta igual que siempre (CLAUDE.md §2): solo lo que cambia lo que ve o paga, de una pregunta a la vez, con
  la opción recomendada. Lo visual se decide con un prototipo en un Artifact.
- Un kit nunca salta el método del repo: PR chico con prueba, `/verify` antes del PR, unir cuando está en verde.
