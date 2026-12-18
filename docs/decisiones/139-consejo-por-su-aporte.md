# 139 · El Consejo de expertos se nombra por su aporte, nunca por un nombre propio
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
El Consejo de expertos (Decisión 114) nació con nombres propios: Paula, Bruno, Elena, Tomás, Marta, Raúl, Ofelia, Hugo,
Sara, Mateo y la presidencia Irene. Juan los leía en los PR y en las tarjetas de Los 4 y no sabía quién era quién:

> «Vamos a dar características en lugar de decir Ofelia, Marta, etcétera. Que no sé ni quiénes son. Cada uno tiene una
> característica única y por eso están en el consejo. Entonces, cada uno debe tener cuál es su aporte. Si ella es la de
> marketing, ella es la experta en redes, en marketing, en branding.»

## Decisión
- Cada miembro se llama por su **aporte**, con el artículo según su género: la experta en facilidad de uso (UI/UX), el
  guardián del estilo de Alma, la experta en fotos y video, el experto en cada aparato, la experta en pruebas, el
  arquitecto de Alma, la guardiana de la memoria, el experto en velocidad y costo, la experta en marketing y
  marca, el ingeniero de calidad y **la presidencia**.
- El nombre va sin comas y con 35 letras o menos: la línea de Alma junta los nombres con comas («Consejo de expertos
  (la experta en pruebas, el arquitecto de Alma, …)») y una coma dentro de un nombre lo partiría en dos.
- Cada uno tiene además una frase `aporte` que dice qué cuida. Un aporte por miembro, sin repetir.
- Así se le nombran a Juan (la línea «Consejo de expertos (la experta en pruebas, …)» de Alma) y así van en el bloque
  «Consejo» de la Evidencia del PR (o por su título de área).
- Lo que revisa cada miembro (su `revisa`, `lee` y `chequeo`), quién va siempre y los topes no cambian.

## Por qué
Un nombre propio no le dice nada a Juan; «la experta en pruebas» le dice qué miró y por qué importa lo que encontró.
Un nombre que es su función tampoco se puede repetir: dos miembros con el mismo aporte serían el mismo.

## Lo que no se toca
- Ningún miembro vuelve a tener nombre propio: `.github/consejo.js` exige que cada `nombre` empiece con «El» o «La», que
  no sea un nombre viejo, que no lleve comas, que tenga 35 letras o menos y que nombres y aportes no se repitan; Alma (`apps-script/consejo.js`) lleva los mismos.
- Un bloque «Consejo» nuevo con «Marta · …» u otro nombre viejo falla la revisión del PR. Los PR ya unidos no se
  vuelven a revisar (solo se lee el cuerpo del PR actual) y los registros viejos de specs/ se quedan como están.
- Los `id` (ux, diseno, funcionalidad…) no cambian: los usan los tipos, «siempre» y Alma.

## Dónde vive
- La fuente única de los nombres y aportes es .claude/skills/consejo/miembros.json; el skill /consejo los muestra en su tabla.
- `apps-script/consejo.js`: CONSEJO_MIEMBROS_ y CONSEJO_PRESIDENCIA_ con nombre y aporte; consejoMinus_ para la línea.
- `.github/consejo.js`: la lista única, la regla sin nombres propios y la revisión del bloque del PR.
