---
name: consejo
description: "Úsalo antes de entregar CUALQUIER trabajo a Juan (antes de abrir el PR, antes de decir «listo» y antes de mandarle un resultado): reúne al Consejo de expertos, varias personas con su profesión (UI/UX, diseño y sistema de estilo de Alma, imágenes, interfaz por plataforma, funcionalidad, funciones de Alma, memoria, rendimiento, marketing, calidad) que revisan en paralelo con contexto limpio, y una presidencia que junta los hallazgos y dice qué arreglar. Deja el bloque «Consejo» para la Evidencia del PR."
argument-hint: "[tipo: pagina|app|backend|voz|imagen|marketing|documento] [lo que se entrega]"
---

# /consejo · el Consejo de expertos

Juan, 18-dic-2026: «Todo lo que hagamos pase siempre por ese council… un grupo de expertos de temas clave como UI/UX,
funcionalidad, memoria, performance, diseño, marketing». Decisión 114 (`docs/decisiones/114-consejo-de-expertos.md`).

Es **un solo modelo** (Claude) que encarna a cada persona por separado: nada de otros proveedores. La idea viene del video
«Council» (Chase AI): una IA revisa mal su propio trabajo; un revisor con **contexto limpio** encuentra errores distintos.
De ahí tomamos tres cosas: cada experto revisa **en paralelo y sin ver a los otros**, las rondas tienen **tope** y al final
una **presidencia** compara lo construido contra el pedido.

Los miembros viven en `.claude/skills/consejo/miembros.json` (fuente única; Alma usa los mismos en `apps-script/consejo.js`).
**Cada miembro se llama por su aporte**, nunca por un nombre propio (Juan, 18-dic-2026: «No sé quiénes son Ofelia ni Marta»;
Decisión 139): su `nombre` dice qué cuida («La experta en pruebas», «El arquitecto de Alma») y su `aporte`, en una frase,
por qué está en el consejo. Así se le nombran a Juan y así van en el bloque.

| Nombre (su aporte) | Área | Qué cuida |
|---|---|---|
| La experta en facilidad de uso | UI/UX | Que Juan entienda y use todo sin pensar: un toque y palabras claras. |
| El guardián del estilo de Alma | Diseño y sistema de estilo de Alma | Que todo se vea de la familia de Alma: colores, vidrio, la roca y el movimiento. |
| La experta en fotos y video | Imágenes | Que fotos, íconos y videos se vean nítidos, de la marca y sin datos de huéspedes. |
| El experto en iPhone, iPad y web | Interfaz por plataforma | Que se vea y funcione bien en el iPhone, el iPad, la computadora y la app. |
| La experta en pruebas | Funcionalidad | Que haga exactamente lo pedido, completo, y que aguante los casos raros. |
| El arquitecto de Alma | Funciones de Alma y ecosistema | Que encaje con lo que Alma ya hace, sin duplicar ni contradecir lo que Juan decidió. |
| La guardiana de la memoria y lo privado | Memoria | Que Alma recuerde lo importante y que lo privado siga privado. |
| El experto en velocidad y costo | Rendimiento | Que nada se trabe ni gaste tiempo o dinero de más. |
| La experta en marketing, redes y marca | Marketing | Cómo se percibe Spacio AM: el tono, la marca y lo que se promete. |
| El ingeniero de calidad | Calidad y técnicas | Que la técnica sea la mejor y el acabado profesional, sin parches. |
| La presidencia | Presidencia del consejo | Junta lo que encontraron todos y decide qué se arregla antes de entregar. |

## Cuándo

- Siempre antes de abrir un PR (paso de `/verify`) y antes de decirle «listo» a Juan. Un kit lo corre en su fase `consejo`.
- También para lo que no es código: un texto para Juan, un banco de prueba, una imagen, un plan.
- **No aplica** solo si el cambio es chico y todo es tinta (una palabra, un número, un enlace): entonces en la Evidencia va
  `Consejo: no aplica: <por qué>` y la revisión del PR lo acepta.

## 1. Elegir a los miembros (no todos revisan todo)

1. Elige el **tipo** del trabajo en `miembros.json` → `tipos` (pagina, app, backend, voz, imagen, marketing, documento).
   Si toca dos (p. ej. una página que genera imágenes), suma los dos.
2. Siempre van los de `siempre`: **La experta en pruebas** (Funcionalidad), **El arquitecto de Alma** (Funciones de Alma y
   ecosistema) y **El ingeniero de calidad** (Calidad y técnicas). Luego los `suma` del tipo.
3. **Tope de costo:** como mucho `max_miembros` (7) por ronda y `max_rondas` (2). Si pasa de 7, quedan los que más tocan
   el diff. Un cambio de menos de ~40 líneas en un solo archivo: solo los 3 de siempre.
4. Si el cambio toca llaves, envíos, sesiones o roles, además del consejo corre el agente `revisor-seguridad` (no cuenta
   en el tope).

## 2. Ronda 1: en paralelo, con contexto limpio

En **un solo mensaje**, lanza un subagente `consejo-miembro` por cada miembro elegido (herramienta Agent, todos a la vez).
Cada encargo en JSON, con solo lo que ese experto necesita (nunca tu historial ni lo que dijeron los otros):

```json
{"rol": "<nombre> · <titulo>: <profesion>. Tu aporte: <aporte>",
 "tarea": "Revisa este trabajo con tu lista de chequeo y entrega tus hallazgos con gravedad.",
 "contexto": {"pedido_de_juan": "<tal cual>", "worktree": "<ruta>", "como_ver": "git diff origin/main...HEAD",
              "revisa": "<revisa>", "lee": ["<lee>"], "chequeo": ["<chequeo>"]},
 "pasos": ["Lee tu ficha", "Mira el trabajo", "Pasa tu lista", "Reporta"],
 "restricciones": ["Solo lees", "Solo tu área", "Máximo 8 hallazgos"],
 "formato_de_respuesta": "<Nombre> · <título>: OK | N hallazgos; luego GRAVEDAD · dónde · qué pasa · qué hacer"}
```

## 3. La presidencia: juntar y decidir

Tú haces de presidencia con lo que volvió (sin volver a leer todo el trabajo):
1. Quita duplicados (dos expertos con el mismo problema = uno, con los dos nombres).
2. Si dos chocan (p. ej. Marketing quiere más texto y UI/UX menos), decide con el pedido de Juan y las Decisiones; si es
   visual o cambia lo que Juan ve o paga, es una **pregunta** para Juan (A · B · C en su banco), no una suposición.
3. **CRÍTICO y ALTO se arreglan antes de entregar.** MEDIO se arregla si es barato; si no, queda en «Peligros al unir» o
   en un issue. BAJO solo se anota.
4. Lo que arreglaste lo dice el bloque.

## 4. Ronda 2 (solo si hizo falta)

Si hubo CRÍTICO o ALTO, después de arreglarlos lanza otra vez **solo a esos miembros**, con el arreglo. Tope: 2 rondas.
Si en la ronda 2 sigue un CRÍTICO, no se entrega: se le dice a Juan qué falta.

## Respuesta: el bloque «Consejo»

Va en la Evidencia del PR (la revisión del PR lo exige: `node .github/consejo.js --pr`) y, resumido en una línea, en lo que
se le dice a Juan. Un renglón por miembro que se sentó, con su nombre de aporte (o su título); un nombre propio viejo
(«Marta · …») no pasa la revisión:

```
### Consejo
Consejo · <tipo> · <N> expertos · <R> ronda(s)
La experta en pruebas · Funcionalidad            OK
El arquitecto de Alma · Funciones de Alma        ALTO arreglado: <qué>
El ingeniero de calidad · Calidad y técnicas     MEDIO anotado: <qué>
La experta en facilidad de uso · UI/UX           OK
Resultado                                        OK, listo para entregar | NO: <qué falta>
```

En `alma-app` el skill `/consejo` lee estos mismos miembros del Hub.
