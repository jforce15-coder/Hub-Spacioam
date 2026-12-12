# Plan: sesiones-de-los-4
**Hub (una rama, un PR):**
- `apps-script/sesiones.js` (nuevo, prefijo ses/SES_): lo puro (validar pasos, encolar, turno de trabajo, entregar, resultado, pantalla privada, permiso, historial de 5, vista) y lo de afuera (propiedad `SESIONES_ESTADO`, latidos en la caché `ses_lat_ipad`/`ses_lat_iphone`, hoja `ALMA_SESIONES`, despertar al agente, aviso al Centro de mando).
- `apps-script/cuatrolanzar.js`: herramientas `pestana` y `pedir_permiso`; el Navegador prefiere su pestaña y deja el Safari de respaldo; el historial de cada agente; el tic vence los pasos sin aparato.
- `apps-script/cuatro.js`: apagar cancela el paso de la pestaña.
- `apps-script/Código.js`: acción de la app `sesiones` (op latido · resultado · listo · permiso · ver) y del robot `sesiones_estado`, `sesiones_probar`, `sesiones_seco`.
- `.github/sesiones.js` (dobles) y su paso en `estandares.yml`; glosario.
**App (una rama, un PR):**
- `Alma/SesionesReglas.swift` + `Pruebas/Sesiones/main.swift` + paso «Probar sesiones» en `testflight.yml`.
- `Alma/SesionAgente.swift`: una pestaña por rol con `WKWebsiteDataStore(forIdentifier:)`, el ejecutor de pasos con el JS de las Manos de Alma en `WKContentWorld.defaultClient`, la Pausa de privacidad, descargas a la bandeja, adjuntar; `SesionesAgentes`: el latido y el puente con el Hub.
- `Alma/SesionesVista.swift`: iPad mosaico 2 × 2; iPhone tarjetas tipo selector de apps; pantalla completa con «Listo», «Sí» y «Borrar la sesión».
- `Alma/ManosAlma.swift`: el JS se puede correr en cualquier WKWebView y suma `adjuntar`.
- `Alma/Puente.swift` y `Alma/ContentView.swift`: el mensaje `sesiones` abre la pantalla.
**Datos:** propiedad `SESIONES_ESTADO` (turno, y por rol: paso en curso, url, título, aparato, último paso, historial de 5, pausa, permiso); caché de latidos (120 s); hoja privada `ALMA_SESIONES` (ts, rol, aparato, tipo, paso, resultado; sin texto de páginas, sin lo escrito, solo el sitio).
**Contra la constitución:** 1 · lo de Juan va como tinta. 2 · cinco palabras nuevas en el glosario. 3 · las ramas abiertas son supuestos con su recomendación. 4 · la vista se ve primero en el banco. 5 · cada ticket se prueba solo (robot `sesiones_seco`, `sesiones_probar`). 6 · el error no se puede escribir: la app solo conoce la lista cerrada de pasos; el permiso lo pone el Hub; un check revisa que cuatroPaso_ corra antes. 7 · PR con «Cómo probarlo». 8 · repos públicos: marcadores, nada de datos reales.
**Riesgos:** latidos que gastan cuota → cada 3 s solo con Los 4 activos, si no cada 20 s, y sin candado si no hay nada que hacer; el estado crece → un paso por rol e historial de 5 (si no cabe, baja a 3); la app en segundo plano no corre pasos → el turno pasa al otro aparato o el paso vence con aviso al agente.
