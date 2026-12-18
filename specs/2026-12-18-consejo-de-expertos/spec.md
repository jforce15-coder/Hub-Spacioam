# Spec: Consejo de expertos
**Problema:** una IA revisa mal su propio trabajo; a Juan le llegan cosas que un diseñador, un QA o alguien que conoce Alma habría frenado.
**Solución:** un Consejo de 10 expertos (un solo modelo con 10 personas) más una presidencia. En las sesiones, el skill `/consejo` con subagentes en paralelo y su bloque obligatorio en el PR; en Alma, `consejoEntregar_` antes de cada entrega de Los 4 y del Equipo de agentes, con tope de gasto. Decisión 113.

## Historias de usuario
1. Como administrador principal, cada PR que recibo trae el bloque «Consejo» con quiénes revisaron y qué se arregló.
2. Como administrador principal, la tarjeta de Los 4 trae la línea del Consejo y el «Qué hice» ya arreglado.
3. Como administrador principal, lo que un agente termina para mí llega revisado por el Consejo, sin tocar sus propuestas.
4. Como administrador principal, el Consejo nunca gasta más de US$0,10 por revisión ni US$1,50 al día, y lo apago con CONSEJO = 0.
5. Como sesión de Claude, sé qué expertos sentar según el tipo de trabajo, con tope de 7 miembros y 2 rondas.

## Tickets (una rama, un PR por repo)
- T1 Miembros (miembros.json), agente consejo-miembro y skill /consejo; enlazado en CLAUDE.md §6/§7, /verify, /kit y la fase consejo.
- T2 Check `.github/consejo.js` (lista única, dobles, bloque del PR) y sus pasos en estandares.yml; plantilla del PR.
- T3 `apps-script/consejo.js` + `iaMensajesVarios_` en ia.js; ganchos en cuatroLTarjetas_ y agenteCorrer_.
- T4 Decisión 113, glosario, ESTANDARES, mapa de funciones.
- T5 alma-app: el mismo /consejo (puente al Hub), el agente y su paso en /verify.
