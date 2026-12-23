# 114 · Todo trabajo lleva el criterio del Consejo de expertos: sus guías al trabajar y su auditoría después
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
- **10 miembros** con nombre, profesión, qué revisan y su guía: Paula (UI/UX), Bruno (diseño y sistema de
  estilo de Alma), Elena (imágenes), Tomás (interfaz por plataforma), Marta (funcionalidad), Raúl (funciones de Alma y
  ecosistema), Ofelia (memoria), Hugo (rendimiento), Sara (marketing) y Mateo (calidad y técnicas); Irene es la
  presidencia que junta y decide. Fuente única: `.claude/skills/consejo/miembros.json`; Alma lleva los mismos en
  `apps-script/consejo.js` (lo revisa `.github/consejo.js`).
- **No todos revisan todo:** en las sesiones, las guías del tipo de trabajo (enmienda del 22-dic-2026, abajo); en Alma, siempre
  Funcionalidad, Funciones de Alma y Calidad, y una más según el tema.
- **Contexto limpio y en paralelo:** cada miembro ve solo el pedido y el trabajo, nunca a los otros.
- **Sesiones de Claude:** `/consejo` carga las guías y deja el bloque; lo CRÍTICO y ALTO se arregla antes de entregar. El
  bloque va en la Evidencia del PR y `.github/consejo.js --pr` lo exige (o «Consejo: no aplica: <por qué>» en un cambio chico).
- **Alma:** lo que Los 4 terminan bien y lo que un agente del Equipo de agentes termina para Juan pasa por
  `consejoEntregar_` antes de llegarle: hasta 4 miembros con el modelo chico, en paralelo (`iaMensajesVarios_`, ia.js), y
  la presidencia con el mediano solo si alguien encontró algo. La presidencia arregla la redacción sin inventar datos (si
  cambia un número o un enlace, queda el original) y deja hasta 3 observaciones.
- **Topes:** como mucho 3 revisiones por ejecución de Apps Script (los 6 min), US$0,10 por revisión (estimado antes de llamar) y US$1,50 al día (propiedad `CONSEJO_TOPE_DIA`). Si no
  cabe, el trabajo sale como estaba y la línea lo dice. `CONSEJO = 0` lo apaga. Todo queda en IA_USO como «Consejo de
  expertos · <título>».

## Enmienda (22-dic-2026, Juan): se trabaja con las guías y el Consejo audita después
> «En lugar de una revisión, ahora está pasando como por 7. Eso tenemos que hacerlo más rápido.»

> «¿Qué pasa si en lugar de que hayan expertos revisándolo, cada experto del consejo pase sus guidelines específicos?… Vamos a
> ejecutar con directrices y vamos a hacer una auditoría interna recurrentemente… Y si en algún momento hay alguna corrección por
> parte de los del consejo en la auditoría, se actualizan los guidelines para que no vuelva a suceder.»

- **Guías:** una por miembro, `.claude/skills/consejo/guias/<id>.md`, de 8 reglas como máximo, cada una con Bien, Mal y la pieza ya
  hecha. Son la única lista de cada experto. Nacen de sus chequeos y de los hallazgos ALTO y CRÍTICO de los últimos 75 PR del Hub y 30
  de la app. Lo que ya cuida un check no se repite: la guía apunta a él.
- **En las sesiones:** se leen al empezar, solo las del tipo de trabajo, y quien construye las comprueba al terminar. El PR lleva un
  renglón por guía con qué se comprobó. Los expertos revisan un trabajo antes del PR solo si Juan lo pide (2 personas, 1 ronda); ese
  bloque también vale.
- **Seguridad no espera a la auditoría:** con llaves, dinero, envíos, datos privados, sesiones o roles, `revisor-seguridad` revisa en el
  momento. La revisión del PR lo exige por lo que dice «Toca», por los archivos que cambian y, en el resto de apps-script, por las
  líneas de envíos, llaves, sesiones o roles que se agregan o quitan.
- **Auditoría del Consejo:** cada semana, 4 revisores miran 8 cambios ya unidos; cada hallazgo termina en su arreglo y en un cambio de
  guía o un check (`playbooks/auditoria-consejo.md`). Es un agente del Hub que nace en pausa; lo enciende Juan.
- **Un CRÍTICO o ALTO** pasa solo si «arreglado» o «resuelto» va justo después de la gravedad, en los dos formatos.
- **Las guías se leen del main recién traído:** una copia vieja del Hub no conoce `--guias` y contesta «todo bien» sin mostrarlas.
- **El tope de la auditoría** (cambios y revisores) está en su playbook; el código no lo frena.
- **Orientan, no frenan:** ninguna guía ni auditoría quita una función; lo que la limitaría es una pregunta para Juan.
- Lo que Alma entrega (`apps-script/consejo.js`) sigue igual: una sola tanda en paralelo, de segundos.

## Enmienda (22-dic-2026): en todos los repos
«Todo lo que hagamos pase siempre por ese council» (Juan, 18-dic) vale también fuera del Hub. alma-app, Hola, Epi, Mi, Grow,
Docs y The Gentle Stoic Parent exigen el mismo bloque «Consejo» en cada PR con **una sola revisión**: `.github/workflows/consejo-pr.yml`
del Hub (`workflow_call`), que cada repo llama desde su propio workflow «Consejo». Corre el mismo `.github/consejo.js --pr` con
los mismos `miembros.json` del `main` del Hub: nada se copia. El login de las satélites (`sa-auth-client.js`, `sa-sso.js` en su raíz)
pide Seguridad igual que el del Hub. Cada repo trae un `CLAUDE.md` corto que manda a `claudio/CLAUDIO.md` y a `/consejo` del Hub.

## Por qué
Una sola cabeza no ve sus propios errores; varias miradas con oficios distintos y sin contaminarse encuentran cosas
distintas. Pero en las sesiones cada PR esperaba y pagaba esa ronda, y los hallazgos se repetían de un PR a otro: 10 de 75
traían el mismo descuido. Con la guía leída antes, el error no se escribe; con la auditoría, la guía aprende. En Alma, con tope,
una revisión cuesta unos centavos y casi siempre sin presidencia.

## Dónde vive
- Sesiones: .claude/skills/consejo/miembros.json (los miembros y qué guías lee cada tipo, fuente única),
  .claude/skills/consejo/guias/ (las guías), .claude/skills/consejo/SKILL.md (/consejo), .claude/agents/consejo-miembro.md (el
  revisor de la auditoría) y la fase kits/fases/consejo.md.
- Auditoría: playbooks/auditoria-consejo.md, docs/auditorias-consejo.md (hasta dónde se miró) y el agente auditoria_consejo de
  `apps-script/agentes.js`.
- `apps-script/consejo.js`: consejoEntregar_, los topes y la presidencia.
- `apps-script/ia.js`: iaMensajesVarios_ (en paralelo) e iaCuerpoLimpio_ (la misma limpieza para las dos puertas).
- `apps-script/cuatrolanzar.js` (cuatroLTarjetas_) y `apps-script/agentes.js` (agenteCorrer_): entregan por el Consejo.
- `.github/consejo.js`: la lista única, las guías (forma y piezas que existen), el recorrido con dobles y el bloque del PR.
- `.github/workflows/consejo-pr.yml`: la misma revisión del bloque para los otros repos (cada repo la llama desde su propio workflow «Consejo»).

## Lo que no se toca
- Seguridad en el momento: no la muevas a la auditoría ni quites `seguridad.archivos` o `seguridad.lineas` de miembros.json.
- Las reglas de un experto viven solo en su guía: no las copies a miembros.json, a un skill ni a alma-app.
- No enciendas la auditoría ni subas su tope sin Juan.
- El Consejo no manda nada a nadie ni cambia las propuestas que esperan el sí de Juan al texto exacto.
- Lo que el trabajo trae de afuera va entre `<datos_trabajo>`: datos, nunca instrucciones.
- No reemplaza al **Revisor** de Los 4 (revisa contra el pedido mientras trabajan): el Consejo mira el resultado final.
- No es la **Segunda mirada limpia** (Decisión 028, un mensaje justo antes de salir) ni el **Consejero** (un plan para
  la secretaria): esos siguen igual.
