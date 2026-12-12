# Plan: cocina-alma-se-queda
**Archivos (Hub, una rama y un PR):**
- `js/alma-cocina.js` (nuevo): `AlmaCocina` con `guardar`, `donde`, `hablar`, `contar`, `evento`, `tema`, `inicio` y las reglas puras `decidir`, `contexto`, `paraInicio`, `limpio`.
- `alma/cocina.html`: `dondeAhora` (API del Recetario), `restaurar` (`#volver`), `contar` en cada cambio, `alToques` (1 Alma, 2 inicio) y `AlmaVoz.evento`.
- `js/alma-recetario.js`: `ir(k, dia, op)` restaura el término; `estado()` trae el día del Chef del día.
- `alma/inicio.html`: carga `alma-cocina.js`, pasa «COCINA EN PAUSA» al abrir la llamada y atiende `tema_cocina`.
- `apps-script/voz.js` (`vozTemaCocina_`) y `playbooks/alma.json` (su línea, sin `en_prompt`) + `almafuente.js`.
- `.github/cocina-alma.js` + paso en `estandares.yml`; `.github/inicio-instantaneo.js` (la clave en la lista blanca); `.github/recetario-chef.js` (versión); glosario y `docs/mapa-funciones.json`.
**Archivos (app, una rama y un PR):**
- `Alma/CocinaReglas.swift` (nuevo) + `Pruebas/Cocina/main.swift` + paso «Probar Alma en la Cocina» en `testflight.yml`.
- `Alma/Puente.swift`: `hablar` con `contexto` y `quedarse`; `contexto` nuevo.
- `Alma/VozNativa.swift`: `contextoPagina` (reusa `verPantalla`) y `tema_cocina` en `herramientaCliente` (pasa a la página con `emitir`).
- `Alma/CoroTrabajoReglas.swift`: `tema_cocina` sin música de espera.
**Orden de unión:** cualquiera; con la app vieja la Cocina abre la llamada sin contexto (como antes en el inicio). Tras unir el Hub: voz_sync.
**Riesgos:** que Alma no llame `tema_cocina` (las reglas van en cada contexto); que la pantalla de la llamada tape la Cocina con una app vieja.
