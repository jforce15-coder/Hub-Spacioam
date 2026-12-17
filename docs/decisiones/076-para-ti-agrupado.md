# 076 · Para ti agrupado: lo que se repite va en una sola tarjeta
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan

## Contexto
El día que salió Para ti (Decisión 075) traía 66 tarjetas. Casi todas se repetían: 24 «Promesa vencida», 19 «Ticket … listo»
y 5 «Hoy/Mañana: N salidas…» de revisiones viejas, casi todas en Spacio AM › Operación. Algunos títulos quedaban cojos
(«Mañana: 2 salidas sin») porque el recorte de 4 palabras cortaba por cantidad.

## Decisión
Juan, 17-dic-2026: en Para ti tiene que estar todo lo que necesitamos de él, ordenado, claro y fácil.
- **Promesas vencidas** (`promesadueno.js`): UNA tarjeta por subproyecto, «N promesas vencidas · Elige en cada una», con cada
  promesa adentro y sus opciones. No hay «sí a todas»: lo que se le manda a un huésped pide el sí de Juan para ese texto.
- **Encargos listos** («Ticket … listo», `segundoplano.js`): UNA tarjeta por subproyecto, «N encargos listos · Revísalos», la
  lista adentro y una acción para todos: «Ya los revisé».
- Un encargo listo que **solo avisa** no le pide nada a Juan: va a Notificaciones (Leer), no a Para ti
  (`pendEncargoSoloAvisa_`). Se queda si su resumen pregunta o pide algo, si dejó un borrador sin enviar o si falló. Su
  título corto dice qué se encargó, no «Ticket T-… listo».
- **Red de salidas** (`redsalidas.js`): solo la revisión más nueva. Al hacer la siguiente, Alma cierra las viejas
  (`pendReemplazar_`), con su motivo.
- Dos tarjetas con el **mismo título y subproyecto** van juntas.
- El Hub arma los grupos una sola vez (`pendAgrupar_`, `apps-script/pendientes.js`) para Pendientes y para el robot
  `para_juan`; la app solo los junta (`pvParaGrupos`) y pinta la tarjeta agrupada (`pvParaGrupo`). El número del botón cuenta
  cada grupo una vez.
- El título corto nunca termina en una palabra débil (de, del, sin, con, para, por, a, al, el, la, los, las, y, o, en, un, una,
  que…): `tituloEnCuatro_` las quita del final.
- Pirámide: `para_juan` trae `avisos` si hay más de 15 tarjetas sueltas o dos iguales, y `.github/pendientes-para-ti.js`
  lo prueba con un caso como el de ese día.

## Por qué
Una pila de tarjetas casi iguales tapa lo que de verdad pide a Juan. Una por tipo, con la lista adentro, se lee de un vistazo
y se resuelve con un toque.

## Lo que no se toca
- No agregues un «sí a todas» a las promesas vencidas: cada mensaje a un huésped necesita el sí de Juan para ese texto.
- No dupliques la agrupación en la app ni en otro archivo: es `pendAgrupar_`.
- No copies la regla del título: es `tituloEnCuatro_` de `apps-script/pruebaguiada.js`.

## Dónde vive
- `apps-script/pendientes.js` (pendAgrupar_, pendGrupoDe_, pendEncargoSoloAvisa_, pendVestir_, pendParaTiTarjetas_, pendParaTiAvisos_, pendReemplazar_, pendParaJuanRobot_)
- `js/sa-nav.js` (pvParaGrupos, pvParaGrupo, pendNumero)
- `apps-script/redsalidas.js` (redSalidasRevisar_: la revisión nueva cierra las viejas)
- `apps-script/pruebaguiada.js` (tituloEnCuatro_ · TITULO_DEBIL_)
- `.github/pendientes-para-ti.js` (la revisión, parte 7)
