---
name: kit
description: "Úsalo al empezar cualquier pedido de Juan que no sea un cambio chico donde todo es tinta, o para seguir un trabajo abierto: elige el kit que le toca (construir, arreglar, evaluar-idea o uno nacido después), abre specs/<fecha>-<nombre>/ y corre sus fases una por una; si ningún kit cabe, crea uno con /kit-nuevo."
argument-hint: "<el pedido en palabras de Juan> | seguir <nombre> | lista"
---

# /kit · el proceso que le toca a cada pedido

Idea de spec-kit (GitHub), hecha nuestra: ver `kits/README.md`. Antes de la primera fase, lee `kits/constitucion.md`. Trabaja
en un worktree del scratchpad, nunca en el repo compartido.

## 1. Elegir el kit

1. Lee `kits/catalogo.json` (lista corta: para qué, cuándo sí, cuándo no, fases y si está probado).
2. Repite el pedido en una frase con palabras de `docs/GLOSARIO.md` y compáralo con el «cuando» y el «no_cuando» de cada kit.
   - **Cabe uno:** ese.
   - **Caben dos** (p. ej. evaluar una idea y después construirla): el primero, y su `sigue_con` dice cuál sigue.
   - **No cabe ninguno:** corre `/kit-nuevo` con el pedido. El kit nace en la misma rama del trabajo.
   - **Es chico y todo es tinta:** no hace falta kit. Constrúyelo directo (CLAUDE.md §2).
3. Abre el trabajo: `node tools/kits.js --trabajo <kit> <nombre-corto>`. Esto crea `specs/<fecha>-<nombre>/estado.json`.
4. Anótalo en el registro: robot `proyecto_upsert` (origen sesion_claude_code), y guarda su id en `estado.json` → `registro`.

## 2. Correr las fases

Para cada fase del kit, en orden:
1. Lee `kits/fases/<fase>.md` (o `kits/<kit>/fases/<fase>.md` si es propia). Ahí dice qué hace, qué deja y cuándo está hecha.
2. Hazla y deja su archivo en la carpeta del trabajo con la forma de la plantilla.
3. Compárala con su «Hecha cuando». Si no se cumple, no sigas.
4. En `estado.json`, anota la fase en `hechas` con la fecha y mueve `fase` a la siguiente.
5. **Para donde decide Juan:**
   - en la fase aclarar, si queda una rama en niebla que cambia lo que ve o paga;
   - en la fase decidir, si el veredicto toca dinero o lo que Juan ve;
   - cuando la decisión es visual.

   Al parar, pregunta una sola cosa, con la opción recomendada (y un Artifact si es visual). Anota el trabajo como `quien_espera: juan` en el registro. Lo demás vive en el registro de proyectos y se nombra solo cuando avanza, se traba o necesita a Juan (sin lista de lo que espera; Decisión 128).

Antes de cerrar, construir y arreglar pasan por la fase **consejo** (`/consejo`, Decisión 114): nada se entrega sin el
Consejo de expertos. Las fases marcadas `"opcional": true` se saltan si no aportan. Las que dicen `"repite_hasta"` (converger) vuelven a
construir hasta que salga ese veredicto.

`/kit seguir <nombre>` retoma la fase de `estado.json` en `specs/*-<nombre>/`. `/kit lista` corre
`node tools/kits.js --abiertos`.

## 3. Cerrar

La fase **cierre** anota el veredicto en `estado.json` (uno de `veredictos` del kit) y en el registro. También deja la retro
del kit: qué le faltó y qué le sobró. Si a un kit le falta lo mismo dos veces, cambia su `kit.json` (CLAUDE.md §8). Después
corre `node tools/kits.js --catalogo`: el kit pasa solo a «probado» con su primer veredicto bueno.

## Reglas

- `node tools/kits.js --revisar` antes del PR (también lo corren `revisar-local.js` y `estandares.yml`).
- En `specs/` nunca van teléfonos, correos, nombres de huéspedes ni llaves: el repo es público.
- La carpeta del trabajo va en el mismo PR que el código. El PR enlaza `specs/<carpeta>/spec.md` en su Resumen.
- A Juan, en español simple y con el formato de tarjetas. Los archivos del kit son internos.
