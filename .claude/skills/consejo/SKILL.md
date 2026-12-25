---
name: consejo
description: "Úsalo al EMPEZAR cualquier trabajo que se le entrega a Juan (carga las guías del Consejo de expertos para ese tipo de trabajo: funcionalidad, funciones de Alma, calidad, UI/UX, diseño, plataforma, rendimiento, memoria, imágenes, marketing) y al TERMINAR, antes del PR o de decir «listo» (compruebas con ellas y dejas el bloque «Consejo» de la Evidencia). Con «auditoria», los expertos revisan una muestra de lo ya unido y corrigen sus guías; con «expertos», revisan este trabajo si Juan lo pide."
argument-hint: "[tipo: pagina|app|backend|voz|imagen|marketing|documento] | auditoria | expertos"
---

# /consejo · trabajar con las guías de los expertos

Juan, 22-dic-2026: «No que pase por todos los expertos todas las veces, sino que siempre usemos guidelines de ellos. Y si en algún
momento hay alguna corrección por parte de los del consejo en la auditoría, se actualizan los guidelines para que no vuelva a
suceder». Decisión 114 (`docs/decisiones/114-consejo-de-expertos.md`).

Cada experto escribió su **guía** (`guias/<id>.md`, una por área y corta): qué hacer, con un Bien y un Mal, y dónde está la pieza ya
hecha. Es su única lista. Quién es cada uno y qué guías lee cada tipo: `miembros.json`.

## 1. Al empezar: carga tus guías

Siempre desde el `main` recién traído (tu copia puede ser vieja). Esto no cambia ningún archivo de la copia compartida:

```
H=<carpeta de Hub-Spacioam>; T=<scratchpad>/guias-main; mkdir -p "$T"
git -C "$H" fetch -q origin main && git -C "$H" archive origin/main .github/consejo.js .claude/skills/consejo | tar -x -C "$T" && node "$T/.github/consejo.js" --guias=<tipo>
```

**Si no ves «# Guía · Funcionalidad», no cargó:** no sigas como si las hubieras leído. Salen solo las de ese trabajo (dos tipos:
`--guias=pagina,backend`). Tipos: pagina, app, backend, voz, imagen, marketing, documento. Léelas antes de diseñar: ahorran el arreglo.

- **A un subagente que construye**, su encargo se las manda leer: en `pasos`, primero
  «Carga tus guías con el comando del paso 1 de /consejo (pégaselo con su tipo y su carpeta), confirma que ves «# Guía · Funcionalidad» y
  trabaja con ellas»; y en `formato_de_respuesta`, sus renglones
  del bloque.
- **Las guías orientan, no frenan.** Ninguna quita una función. Si seguir una empeora el resultado, haz lo mejor, dilo en su renglón
  y la auditoría corrige la guía. Lo que limite algo que Juan ve o usa se le pregunta a él.

## 2. Al terminar: compruébalo tú

Pasa cada guía contra tu diff, una vez, y corre las revisiones (`/verify`). Lo que encuentres CRÍTICO o ALTO se arregla antes de
entregar.

**Seguridad revisa siempre en el momento.** Si tocas llaves, dinero, envíos, datos privados, sesiones o roles, lanza el agente
`revisor-seguridad`, aunque el cambio sea chico o «no aplique». La revisión del PR también lo pide por los archivos que cambias
y, en el resto de `apps-script/`, por las líneas de envíos,
llaves, sesiones o roles que agregas o quitas (`seguridad` de `miembros.json`).

## 3. El bloque «Consejo» de la Evidencia

Un renglón por guía de tu tipo, con lo que comprobaste y cómo. Lo exige `node .github/consejo.js --pr`; un renglón vacío, copiado o con
solo «OK» no pasa. Un CRÍTICO o ALTO pasa solo como «ALTO arreglado: <qué>»; «ALTO: …» o «ALTO anotado: …» no.

```
### Consejo
Guías · backend
Funcionalidad       <las cosas del pedido, y el caso raro que probaste>
Funciones de Alma   <qué ya existía y usaste; glosario, mapa y Decisiones>
Calidad             <la prueba, y que falla sin el arreglo>
Memoria             <qué se guarda y quién lo ve | no aplica: por qué>
Rendimiento         <qué mediste o contaste>
Toca                nada delicado | envíos, roles…
Seguridad           OK: <qué miró revisor-seguridad> | ALTO arreglado: <qué> (solo si toca algo)
Resultado           OK, listo para entregar | NO: <qué falta>
```

Un cambio chico donde todo es tinta (una palabra, un número, un enlace): `Consejo: no aplica: <por qué>`.

En los otros repos (alma-app, Hola, Epi, Mi, Grow, Docs, The Gentle Stoic Parent) es el mismo bloque: lo revisa el mismo
`.github/workflows/consejo-pr.yml` del Hub, que cada uno llama desde su `.github/workflows/consejo.yml`.

## /consejo auditoria

Los expertos revisan en paralelo una muestra de lo ya unido; cada hallazgo termina en su arreglo y en un cambio de guía o un check.
Sigue `playbooks/auditoria-consejo.md`. Cada semana la corre su agente del Hub, cuando Juan la enciende.

## /consejo expertos

Solo si Juan pide que los expertos revisen este trabajo. 2 personas, 1 ronda, una vez: la de `siempre` (con las guías de
`siempre_cubre`) y la de `suma` del tipo (con las de su `cubre`), más `revisor-seguridad` en sus casos. En un solo mensaje, un
subagente `consejo-miembro` por persona, sin tu historial ni lo que dijo el otro:

```json
{"rol": "<nombre> · <titulo>: <profesion>",
 "tarea": "Revisa este trabajo con tus guías y entrega tus hallazgos con gravedad.",
 "contexto": {"pedido_de_juan": "<tal cual>", "worktree": "<ruta>", "como_ver": "git diff origin/main...HEAD",
              "revisa": "<revisa>", "guias": [".claude/skills/consejo/guias/<id>.md"], "lee": ["<lee>"]},
 "pasos": ["Lee tus guías", "Mira el trabajo", "Pasa cada regla", "Reporta"],
 "restricciones": ["Solo lees", "Solo tus áreas", "Máximo 8 hallazgos"],
 "formato_de_respuesta": "<Nombre> · <título>: OK | N hallazgos; luego GRAVEDAD · dónde · qué pasa · qué hacer · qué guía lo habría evitado"}
```

Juntas tú (presidencia): sin repetidos; si dos chocan, manda el pedido de Juan y las Decisiones; lo CRÍTICO y ALTO se arregla y se
comprueba con una prueba. En el bloque va un renglón por persona (`La experta en pruebas · Funcionalidad  ALTO arreglado: …`) y el `Resultado`.

En `alma-app`, `/consejo` lee todo esto del Hub.
