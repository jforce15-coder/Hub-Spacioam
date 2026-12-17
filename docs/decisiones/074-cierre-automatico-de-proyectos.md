# 074 · Cierre automático de proyectos: Alma cierra sola lo terminado, con su motivo y «Reabrir»
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan

## Contexto
El 17-dic-2026 los «Tres consejos» de Alma decían «Hay 58 proyectos en trabajo y 26 no se mueven hace más de 3 días. Antes
de pedir uno nuevo, di cierra o pausa a uno viejo». El registro tenía 226 proyectos abiertos, 125 «por probar». Cerrar solo
pasaba si una sesión lo hacía a mano (`proyecto_upsert`, `proyectos_limpiar` con ids revisados) o si Juan terminaba una prueba.

## Decisión
Juan, 17-dic-2026, tal cual: «El cierre de proyectos debería ser automático. Debe ser un proceso que Alma analice y determine
si las acciones tomadas dentro de ese proyecto ameritan que se cierre, y lo debería de cerrar en automático. No debería de
quedar abierto como lo está haciendo ahora.» Y el mismo día: en el Centro de mando solo las pruebas de elegir (A · B · C), no las de
producto.
- Una sola función, `regCierreAuto_`, cada hora dentro de la Rutina de cada hora (sin disparador nuevo).
- Señales sin IA primero (`regCierreMotivo_`): prueba de producto con su cambio unido; elección o respuesta de Juan con un
  «unido» después; PR o issues de «dónde» unidos o cerrados sin nada pendiente; listo sin nadie que espere; «Ya lo probé»;
  reemplazado por uno más nuevo del mismo tema.
- Lo dudoso (3 días quieto, sin señal): IA barata, 10 por vuelta, cada 6 h, sin repetir lo que no cambió; cierra solo con
  85 de 100 o más.
- Nunca solo: espera a Juan con pregunta, pasos o algo que revisar; prueba de elegir sin elegir; lo que una sesión tocó hoy
  o hace menos de 2 h; en pausa, bloqueado, espera externa o a Claudio; lo reabierto (30 días).
- Al cerrar: «cerrado» con su motivo y lo de antes en su historial; un aviso por tanda en Notificaciones con «Reabrir».

## Por qué
Lo que ya está unido y no espera a nadie no es trabajo abierto: dejarlo ahí ensucia las cuentas y hace que Juan crea que
tiene 58 cosas encima. El cierre es reversible (Reabrir), así que equivocarse cuesta un toque; no cerrar cuesta su atención.

## Lo que no se toca
- No vuelvas a pedirle a Juan que cierre, pause o archive proyectos a mano (revisión `cierre-a-mano` en `.github/correcciones.js`).
- No cierres sola una prueba de elegir que Juan no ha elegido, ni lo que espera su respuesta.
- `RCZ_APAGADO = 1` en las Propiedades del script lo apaga; el robot `proyectos_cerrar_solos` hace un ensayo que solo cuenta.
- Lo revisa `.github/cierre-proyectos.js`.

## Dónde vive
- `apps-script/registrocierre.js` (regCierreAuto_, regCierreMotivo_, regCierreAplicar_, regCierreReabrir_)
- `apps-script/rutinahora.js` (paso 3b) · `apps-script/registro.js` (Reabrir en proyectosVer, cerrados_solos)
- `alma/proyectos.html` (?reabrir=<tanda> y «Alma cerró sola N esta semana») · `apps-script/claudio.js` (proyectos_cierre)
