# Plan: navegador-enfoque
**Archivos:**
- alma-app: Alma/EnfoqueReglas.swift (la pieza única: JS crudo + frases + cuándo se enfoca), SesionAgente.swift (lo carga y escucha almaEnfoque; la página de entrar cuenta como pantalla privada), TeTocaReglas.swift (frases del modo enfoque; pago y dar acceso), TeToca.swift, SesionesVista.swift, SesionesReglas.swift, Pruebas/Enfoque (JavaScriptCore), testflight.yml.
- navegador: safari/armar-los4.js (arma también EnfoqueReglas.script), safari/navegador.user.js 0.4.0 (píldora con estado, modo enfoque, nav_reemplazar, CDN, id de pestaña), mcp/navegador-mcp.mjs (nav_reemplazar, nav_pestanas, pestana), apps-script/Code.gs (carril por ventana), .github/workflows/revisar.yml, pruebas/centro-pestanas.js.
- Hub: apps-script/navegacion.js (iPad o iPhone, ejecutor auto), sesiones.js (frases y acceso), cuatro.js y cuatrolanzar.js (textos), .github/navegacion-alma.js, docs/GLOSARIO.md.
**Datos:** ninguno nuevo; la caché del centro guarda cada pestaña (seen, página, qué hace, te_toca).
**Riesgos:** falsos «te toca» en páginas normales (probado: un botón «Iniciar sesión» arriba no basta); el Code.gs nuevo lo publica Juan a mano (el userscript 0.4 funciona también con el centro viejo).
