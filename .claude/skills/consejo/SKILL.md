---
name: consejo
description: "Úsalo antes de entregar CUALQUIER trabajo a Juan (antes de abrir el PR, antes de decir «listo» y antes de mandarle un resultado): reúne al Consejo de expertos: 2 personas con su profesión, en 1 ronda, que entre las dos cubren las áreas del trabajo (UI/UX, diseño y sistema de estilo de Alma, imágenes, interfaz por plataforma, funcionalidad, funciones de Alma, memoria, rendimiento, marketing, calidad) y revisan en paralelo con contexto limpio (una tercera, de seguridad, solo con llaves, dinero, envíos, datos privados, sesiones o roles); una presidencia junta los hallazgos y dice qué arreglar. Deja el bloque «Consejo» para la Evidencia del PR."
argument-hint: "[tipo: pagina|app|backend|voz|imagen|marketing|documento] [lo que se entrega]"
---

# /consejo · el Consejo de expertos

Juan, 18-dic-2026: «Todo lo que hagamos pase siempre por ese council… un grupo de expertos de temas clave como UI/UX,
funcionalidad, memoria, performance, diseño, marketing». Decisión 114 (`docs/decisiones/114-consejo-de-expertos.md`).

Es **un solo modelo** (Claude) que encarna a cada persona por separado: nada de otros proveedores. La idea viene del video
«Council» (Chase AI): una IA revisa mal su propio trabajo; un revisor con **contexto limpio** encuentra errores distintos.
De ahí tomamos tres cosas: cada experto revisa **en paralelo y sin ver a los otros**, hay **tope** (2 personas y 1 ronda) y al final
una **presidencia** compara lo construido contra el pedido.

Los miembros viven en `.claude/skills/consejo/miembros.json` (fuente única; Alma usa los mismos en `apps-script/consejo.js`).

## Cuándo

- Siempre antes de abrir un PR (paso de `/verify`) y antes de decirle «listo» a Juan. Un kit lo corre en su fase `consejo`.
- También para lo que no es código: un texto para Juan, un banco de prueba, una imagen, un plan.
- **No aplica** solo si el cambio es chico y todo es tinta (una palabra, un número, un enlace): entonces en la Evidencia va
  `Consejo: no aplica: <por qué>` y la revisión del PR lo acepta.

## 1. Elegir a los miembros: 2 personas, 1 ronda

Juan, 22-dic-2026: «En lugar de una revisión, ahora está pasando como por 7. Eso tenemos que hacerlo más rápido. Si no, el
consejo pierde sentido». Menos personas, la misma lista: cada una lleva también el chequeo de las sillas vacías.

1. Elige el **tipo** del trabajo en `miembros.json` → `tipos` (pagina, app, backend, voz, imagen, marketing, documento).
   Si toca dos, manda el que más pesa en el diff y su experto lleva también el `suma` y el `cubre` del otro.
2. **Primera persona:** la de `siempre` (**Marta · Funcionalidad**), con su lista y las de `siempre_cubre` (Funciones de Alma y
   Calidad).
3. **Segunda persona:** la de `suma` del tipo, con su lista y las de su `cubre`.
4. **Tercera, solo si toca llaves, dinero, envíos, datos privados, sesiones o roles:** el agente `revisor-seguridad`, a la vez que
   las otras dos. Va en el bloque como «Seguridad».
5. **Una vez por trabajo:** un arreglo pequeño, un choque con `main` o un texto cambiado después no vuelve a sentar al Consejo.
   **Seguridad es la excepción:** si el cambio, o un arreglo posterior, toca uno de sus casos, revisa siempre, aunque sea chico o «no aplique».

## 2. La ronda: en paralelo, con contexto limpio

En **un solo mensaje**, lanza un subagente `consejo-miembro` por persona (herramienta Agent, todos a la vez) y, mientras
revisan, corre `node .github/revisar-local.js` (en la app, `python3 -I .github/revisar-local.py`).
Cada encargo en JSON, con solo lo que ese experto necesita (nunca tu historial ni lo que dijeron los otros):

```json
{"rol": "<nombre> · <titulo>: <profesion>",
 "tarea": "Revisa este trabajo con tu lista de chequeo y entrega tus hallazgos con gravedad.",
 "contexto": {"pedido_de_juan": "<tal cual>", "worktree": "<ruta>", "como_ver": "git diff origin/main...HEAD",
              "revisa": "<revisa>", "lee": ["<lee>"], "chequeo": ["<su chequeo>"],
              "tambien_cubres": {"<título de la silla vacía>": ["<su chequeo>"]}},
 "pasos": ["Lee tu ficha", "Mira el trabajo", "Pasa tu lista y las que también cubres", "Reporta"],
 "restricciones": ["Solo lees", "Solo tus áreas", "Máximo 8 hallazgos"],
 "formato_de_respuesta": "<Nombre> · <título>: OK | N hallazgos; luego GRAVEDAD · dónde · qué pasa · qué hacer"}
```

## 3. Presidencia (Irene): juntar y decidir

Tú haces de presidencia con lo que volvió (sin volver a leer todo el trabajo):
1. Quita duplicados (dos expertos con el mismo problema = uno, con los dos nombres).
2. Si dos chocan (p. ej. Marketing quiere más texto y UI/UX menos), decide con el pedido de Juan y las Decisiones; si es
   visual o cambia lo que Juan ve o paga, es una **pregunta** para Juan (A · B · C en su banco), no una suposición.
3. **CRÍTICO y ALTO se arreglan antes de entregar.** MEDIO se arregla si es barato; si no, queda en «Peligros al unir» o
   en un issue. BAJO solo se anota.
4. Lo que arreglaste lo dice el bloque.

## 4. Comprobar los arreglos (sin otra ronda)

Lo CRÍTICO y ALTO que arreglaste lo compruebas tú: el diff del arreglo contra el hallazgo y una prueba que lo muestre (un check,
un doble o la página corriendo). Si un CRÍTICO o ALTO no quedó comprobado, no se entrega: el «Resultado» dice «NO» y a Juan se
le dice qué falta.

## Respuesta: el bloque «Consejo»

Va en la Evidencia del PR (la revisión del PR lo exige: `node .github/consejo.js --pr`) y, resumido en una línea, en lo que
se le dice a Juan. Un renglón por miembro que se sentó, con su nombre o su título:

```
### Consejo
Consejo · <tipo> · 2 expertos · 1 ronda
Marta · Funcionalidad         ALTO arreglado: <qué> (comprobado con <qué>)
<la segunda> · <su título>    OK
Seguridad                     OK (este renglón, solo si se sentó)
Resultado                     OK, listo para entregar | NO: <qué falta>
```

En `alma-app` el skill `/consejo` lee estos mismos miembros del Hub.
