# Cuentas de depósito en Grow (microproyecto «Preparar el proceso de onboarding», #1642)

`docs/parches/grow-cuentas-deposito.patch` es el cambio del repo Grow-spacioam. Claudio (por API) no tiene permiso de escritura en ese repo, así que
lo deja aquí, ya probado en local (`node --check` y los checks de `.github/` de Grow en verde).

Para aplicarlo (una sesión de Claude Code con acceso a Grow):

    git clone https://github.com/jforce15-coder/Grow-spacioam.git && cd Grow-spacioam
    git checkout -b claude/mejora-pc1797283789924
    git am ../Hub-Spacioam/docs/parches/grow-cuentas-deposito.patch
    node tools/aligerar.js && git push -u origin HEAD   # y abrir el PR «Alma · Cuentas reales para depósito…»

Qué hace:
- Hoja 41_CUENTAS (cuenta_id, banco, tipo, numero, nombre, activa, orden). La crea sola la op `cuentas`.
- El portal del propietario y el PDF del navegador dejan de mostrar las cuentas de ejemplo de `datos.js` en una cuenta
  real: sin filas, «Pide los datos de depósito» (al correo de hola de Spacio AM).
- Los propietarios leen las cuentas activas (regla `todos` en alcance.js) y no las pueden escribir.
- `secretaria.js`: op `cuentas` (leer y guardar; la usa `grow_cuentas` del Hub) y el bloque «Datos para depositar» en el
  PDF del presupuesto. Al guardar el correo de un dueño con la op `dato`, se le abre el portal (`acceso`, `portal`).
- `datos.js`: los números de ejemplo dicen «0000-EJEMPLO-1/2».
