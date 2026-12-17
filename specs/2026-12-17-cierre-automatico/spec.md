# Cierre automático de proyectos

**Problema.** El registro de proyectos se queda abierto: 226 abiertos (125 «por probar», 42 «en trabajo») el 17-dic-2026, y
Alma le pedía a Juan «di cierra o pausa a uno viejo».

**Solución.** Alma cierra sola cada hora lo terminado (Decisión 074): señales baratas primero, IA barata con tope para lo
dudoso, aviso por tanda con «Reabrir».

**Historias de usuario**
1. Como administrador, no veo abiertos los proyectos que ya están unidos y no esperan a nadie.
2. Como administrador, recibo un solo aviso por tanda con lo que Alma cerró y por qué.
3. Como administrador, toco «Reabrir» y lo que no estaba terminado vuelve a como estaba, y no se vuelve a cerrar solo.
4. Como administrador, nunca se me cierra sola una pregunta que me espera ni una prueba de elegir que no he elegido.

**Tareas (una rebanada).** T1: regCierreAuto_ en la rutina + Reabrir en proyectos.html + cuentas + revisión y decisión.
