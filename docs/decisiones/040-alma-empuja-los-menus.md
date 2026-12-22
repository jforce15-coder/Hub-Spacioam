# 040 · Alma empuja los menús: son de «líquido duro» y se apartan de ella como un solo objeto
**Estado:** vigente
**Fecha:** 12-dic-2026 · **Quién decidió:** Juan (el pedido: «Alma pasa por encima o por detrás de los menús de navegación
y se ve raro. Alma siempre debe empujarlos, como ya empuja los botones… se ven rígidos pero son blandos, como un líquido
duro: ceden, se aplastan un poco, se apartan y vuelven con un rebote amortiguado»); cómo se hace, Claude (técnica)
**Nota (22-dic-2026):** donde dice «Navegador» en la Barra de arriba, ahora es Notas (Decisión 148).

## Contexto
En la siesta Alma pasea por toda la pantalla (el área de `siestaGeo` es la pantalla entera). Los botones sueltos del inicio
(Pregúntale, Iniciar llamada, Tablero, Centro de mando, los redondos de arriba) ya eran cuerpos de `js/alma-fisica.js` y se
apartaban de ella. Pero los menús no: el vidrio de la barra de arriba (`#ini-arriba`, con la hora y el saludo) y la píldora
del menú de abajo (`#tb-apps`, de pie una fila y acostado una columna) no eran cuerpos. Como su capa (891 y 892) va encima
de la escena de la roca (890), Alma pasaba **por detrás** de ellos; cuando la revisión de «la roca siempre visible»
(`tapaCheck`) lo notaba, la subía **por encima**. En los dos casos se encimaban (medido: hasta 55 px en el iPhone y 70 px en
el iPad), y los botones redondos de arriba se salían solos de su barra.

## Decisión
- **Los menús son cuerpos de la física**: `data-fisica="menu"` (no caen en la apertura, no levitan, no se hunden al
  tocarlos porque el menú tiene su propio toque, y la roca nunca los agarra en una escena) y `data-fisica-grupo="<nombre>"`
  junta varios elementos en UN objeto: la barra de arriba es `arriba` (su vidrio, el saludo, la hora y los botones redondos
  Archivos, Navegador y Ajustes). El menú de abajo (`#tb-apps`) es un menú solo; lo que va dentro (el botón del Tablero)
  viaja con él y ya no se aparta por su cuenta.
- **El material «líquido duro»** (`MATERIAL.liquido` en `js/alma-fisica.js`): cuando la roca de paseo pasa o sube, el menú se
  aparta en su eje corto (la barra de arriba y la fila, arriba o abajo; la columna del teléfono acostado, de lado), hacia el
  lado de donde no viene la roca, lo justo para no tocar su círculo (medido con su rectángulo, no con un círculo); se
  adelanta lo que su resorte tarda en seguirla, se aplasta un poco contra su lado de afuera, se ladea si la roca lo empuja
  de una punta y vuelve con un rebote amortiguado (c / 2√k ≈ 0,6). Mientras está fuera de su lugar va debajo de la roca
  (`capaVuelo`): nunca la tapa.
- Una sola física: es la misma `apartar` de los botones (ahora con `menus` para los grupos), con los mismos `paso`,
  `capaVuelo` y el mismo reloj de pantalla. No hay otro motor.

## Por qué
El pedido es que Alma los empuje igual que a los botones. Restringir la siesta para que no llegue a los menús habría
cambiado todos sus caminos (y las escenas que van por el piso o por los bordes); medirlos como un círculo habría apartado
una barra de 360 px como si fuera una pelota. Un grupo con su rectángulo es lo que se ve: un objeto largo que cede.

## Lo que no se toca
- Los menús no caen en la apertura, no levitan y no se hunden al tocarlos: su movimiento es solo apartarse de Alma (la
  apertura y el toque del menú siguen siendo los suyos, SAMenu).
- Mientras un menú está fuera de su lugar va debajo de la roca (`capaVuelo`): nunca sube encima de ella.
- No se arma otro motor para los menús: los números van en `MATERIAL.liquido` y la cuenta en `apartar` / `menus`.
- Una escena de la siesta nunca agarra un menú entero (`AlmaFisica.cuerpos` no los da); los botones redondos de arriba sí
  se pueden agarrar, y mientras la roca los lleva dejan su grupo.

## Dónde vive
- `js/alma-fisica.js`
- `alma/inicio.html`
- `.github/menus-blandos.js`

## Cómo se revisa
`node .github/menus-blandos.js`: el inicio marca los menús y el grupo de arriba, `MATERIAL.liquido` dice sus números, la
física aparta los grupos con su rectángulo y deja quieto lo de adentro, y una simulación con una roca de mentira comprueba
que la barra se aparta sin encimarse, se aplasta poco y vuelve a su lugar.
