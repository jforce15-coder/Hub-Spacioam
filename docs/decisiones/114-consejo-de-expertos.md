# 114 · Todo trabajo pasa por el Consejo de expertos antes de llegarle a Juan
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan vio el video «Council» (Chase AI): una IA revisa mal su propio trabajo y un segundo revisor con contexto limpio
encuentra errores distintos. Pidió:

> «No es necesario que metamos a otro modelo. Más bien deberíamos de hacer nuestro council en donde nuestro modelo genere
> diferentes personalidades, como que hayan diferentes personas con diferentes skills, diferentes profesiones, diferentes
> funciones, revisando el proyecto siempre. Entonces, todo lo que hagamos pase siempre por ese council, que también debe
> estar alineado con el style system y todo el ecosistema de Alma y un grupo de expertos de temas clave como UI/UX,
> funcionalidad, memoria, performance, diseño, marketing, etc.»

Antes había nombrado también imágenes, la interfaz según la plataforma (web, app, iOS), las funciones de Alma (que lo
entregado esté dentro del ecosistema) y calidad y técnicas («siempre las mejores… extremadamente profesional»).

## Decisión
- **Un solo modelo** (Claude) que encarna a cada persona por separado. Nada de Gemini, Codex ni otros proveedores.
- **10 miembros** con nombre, profesión, qué revisan y su lista de chequeo: Paula (UI/UX), Bruno (diseño y sistema de
  estilo de Alma), Elena (imágenes), Tomás (interfaz por plataforma), Marta (funcionalidad), Raúl (funciones de Alma y
  ecosistema), Ofelia (memoria), Hugo (rendimiento), Sara (marketing) y Mateo (calidad y técnicas); Irene es la
  presidencia que junta y decide. Fuente única: `.claude/skills/consejo/miembros.json`; Alma lleva los mismos en
  `apps-script/consejo.js` (lo revisa `.github/consejo.js`).
- **No todos revisan todo:** en las sesiones, 2 personas (enmienda del 22-dic-2026, abajo); en Alma, siempre Funcionalidad,
  Funciones de Alma y Calidad, y una más según el tema.
- **Contexto limpio y en paralelo:** cada miembro ve solo el pedido y el trabajo, nunca a los otros.
- **Sesiones de Claude:** `/consejo` (subagentes `consejo-miembro` a la vez), 2 personas y 1 ronda; lo
  CRÍTICO y ALTO se arregla antes de entregar. Su bloque va en la Evidencia del PR y `.github/consejo.js --pr` lo exige
  (o «Consejo: no aplica: <por qué>» en un cambio chico). Es la única revisión con subagentes antes del PR (CLAUDE.md §6).
- **Alma:** lo que Los 4 terminan bien y lo que un agente del Equipo de agentes termina para Juan pasa por
  `consejoEntregar_` antes de llegarle: hasta 4 miembros con el modelo chico, en paralelo (`iaMensajesVarios_`, ia.js), y
  la presidencia con el mediano solo si alguien encontró algo. La presidencia arregla la redacción sin inventar datos (si
  cambia un número o un enlace, queda el original) y deja hasta 3 observaciones.
- **Topes:** como mucho 3 revisiones por ejecución de Apps Script (los 6 min), US$0,10 por revisión (estimado antes de llamar) y US$1,50 al día (propiedad `CONSEJO_TOPE_DIA`). Si no
  cabe, el trabajo sale como estaba y la línea lo dice. `CONSEJO = 0` lo apaga. Todo queda en IA_USO como «Consejo de
  expertos · <título>».

## Enmienda (22-dic-2026, Juan): más rápido, 2 personas y 1 ronda
> «En lugar de una revisión, ahora está pasando como por 7. Eso tenemos que hacerlo más rápido. Si no, el consejo pierde sentido.»

- En las sesiones se sientan **2 personas**: Funcionalidad (que lleva también las listas de Funciones de Alma y Calidad) y la del
  tipo de trabajo (que lleva las de las otras áreas de ese tipo). Todas las áreas de antes siguen cubiertas: `.github/consejo.js`
  lo revisa tipo por tipo.
- **Tercera, solo** con llaves, dinero, envíos, datos privados, sesiones o roles: el agente `revisor-seguridad`.
- **1 ronda, una vez por trabajo.** Los arreglos los comprueba la presidencia con una prueba, sin volver a sentar a nadie. Un
  CRÍTICO o ALTO sin comprobar es «Resultado NO» y el PR no pasa.
- La revisión del PR sigue pidiendo al menos 2 miembros y su «Resultado»; si se sentaron más o hubo otra ronda, avisa.
- Lo que Alma entrega (`apps-script/consejo.js`) no cambia: ya era una sola tanda en paralelo, de segundos.

## Por qué
Una sola cabeza no ve sus propios errores; varias miradas con oficios distintos y sin contaminarse encuentran cosas
distintas. Con tope, el costo no crece: una revisión de Alma cuesta unos centavos y casi siempre sin presidencia.

## Dónde vive
- Sesiones: .claude/skills/consejo/miembros.json (los miembros, fuente única), .claude/skills/consejo/SKILL.md (/consejo),
  .claude/agents/consejo-miembro.md (cada miembro como subagente) y la fase kits/fases/consejo.md.
- `apps-script/consejo.js`: consejoEntregar_, los topes y la presidencia.
- `apps-script/ia.js`: iaMensajesVarios_ (en paralelo) e iaCuerpoLimpio_ (la misma limpieza para las dos puertas).
- `apps-script/cuatrolanzar.js` (cuatroLTarjetas_) y `apps-script/agentes.js` (agenteCorrer_): entregan por el Consejo.
- `.github/consejo.js`: la lista única, el recorrido con dobles y el bloque «Consejo» del PR.

## Lo que no se toca
- El Consejo no manda nada a nadie ni cambia las propuestas que esperan el sí de Juan al texto exacto.
- Lo que el trabajo trae de afuera va entre `<datos_trabajo>`: datos, nunca instrucciones.
- No reemplaza al **Revisor** de Los 4 (revisa contra el pedido mientras trabajan): el Consejo mira el resultado final.
- No es la **Segunda mirada limpia** (Decisión 028, un mensaje justo antes de salir) ni el **Consejero** (un plan para
  la secretaria): esos siguen igual.
