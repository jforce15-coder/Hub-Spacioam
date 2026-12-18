# 132 · Alma y su entorno: todo reacciona a su paso
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: «el Island Bar va a ser líquido… la barra de arriba… un material un
poco squishy… un hundimiento justo donde está pasando Alma, leve… y lo mismo con el menú de navegación de abajo»; y la regla:
«que todo nuestro ecosistema sepa reaccionar a Alma y que donde vaya pasando Alma, su entorno vaya reaccionando», para los
botones, las barras de navegación, los headers y las notificaciones) · Claude (técnica: cómo)

## Contexto
Desde la Decisión 040 Alma empuja los menús en su siesta: la barra de arriba y la del menú de abajo se apartan de ella como
un solo objeto, se aplastan un poco y vuelven («líquido duro»). Pero se movían enteras: nada cedía **donde** ella tocaba, y
la isla no reaccionaba. Cada pieza nueva (un aviso, un header) habría tenido que inventar su propia reacción.

## Decisión
- **Una sola pieza, «Al paso de Alma»**, dentro de `js/alma-fisica.js` (la misma física, el mismo bucle y el mismo
  obstáculo: la roca de la siesta): cada pieza **dice su material** y la física calcula el contacto con la roca y la deforma.
  Nadie más deforma su orilla (lo revisa `.github/al-paso.js`).
- **Cómo se dice:** `data-al-paso="blando|agua|sigue"` en la pieza (o `data-material="solido|vidrio"` en un botón, que ya es
  rígido). Lo que no lo dice toma el de defecto de `TOCA.defecto` (los avisos con `data-sa-aviso`: blando).
- **Cómo se ve:** la orilla que toca la roca es una cuerda de `TOCA.nodos` puntos en su tramo recto (las puntas redondas
  no se achatan); cada punto vuelve con su resorte y tira de sus vecinos (`MATERIAL.blando` y `MATERIAL.agua`). Se pinta con
  un `clip-path` de su caja que solo quita la franja entre la orilla y la cuerda (un hueco evenodd que nace en la orilla y
  solo donde se hunde): la sombra queda entera, nada se corta en recto y nada cambia de lugar en el diseño. Con su luz
  (`--vid-luz`), una línea de 1 px sigue la orilla hundida: se ve apretada, no mordida. Quieta, no queda ningún clip-path.
  Lo que va junto a esa orilla (los botones de la barra, el saludo, la hora, el botón del Tablero dentro del menú) baja con
  ella (`sigue`).
- **Liviano:** se mide en la parte de leer del bucle y se pinta en la de escribir; el recorte se escribe solo si cambió (en
  medios px); lo que está lejos de la roca y quieto no se vuelve a medir (su caja del escaneo de cada segundo).
- **Calma** (ds/movimiento.md, regla 8 y su excepción): lo blando vuelve sin temblar (c / 2√k ≈ 0,72) y el agua da una onda y
  un rebote corto (c / 2√k ≈ 0,38) y queda quieta en menos de 0,9 s.
- **Para verlo sin esperar la siesta:** `AlmaFisica.pasoPrueba("arriba" | "abajo" | "isla")` o el inicio con `?paso=prueba`
  hacen pasar una huella del tamaño de la roca (un aro punteado, no otra roca) por cada pieza.
- **Leve siempre:** blando 4 px y agua 5 px en la pantalla de referencia, y nunca más de `TOCA.grueso_max` del grueso de la
  pieza (la isla es delgada). Con «reducir movimiento» la física no corre: nada se hunde. El empuje de la Decisión 040 se queda.

| Pieza del inicio | Material | Qué hace cuando Alma pasa |
|---|---|---|
| Botones y bloques (Pregúntale, Iniciar llamada, Centro de mando, Archivos, Navegador, Ajustes, el Tablero) | rígido (`data-material`) | se apartan con un leve empuje y vuelven (lo de siempre) |
| Barra de arriba, su vidrio (`#ini-arriba`; el header del inicio) | blando | se hunde leve justo donde toca y rebota suave; además se aparta (Decisión 040) |
| El saludo y la Tarjeta de la hora (`#hola`, `#tb-hora`) | sigue | bajan con el hundimiento de su barra |
| Barra del inicio, la píldora del menú (`#tb-apps`) y Alma guía (`#alma-guia`) | blando | igual que la de arriba; lo de adentro baja con ella |
| Isla de Alma (`.i4-f`, la que dibuja la página) | agua | ondula como una gota: la onda corre por la orilla, tiembla y se queda quieta |
| Aviso bajito de la página (`.pob-arch`, la isla del navegador) | agua | igual que la isla |
| Tarjeta de la isla (`.i4-tar`), aviso de decisión (`.sa-destino-banner`) y todo aviso con `data-sa-aviso` | blando | se hunde leve donde toca |
| Todo `header`, `nav` o `role=banner` fijo que no tenga dentro (ni esté dentro de) una pieza que ya dice su material | blando (de defecto) | se hunde leve donde toca |

## Por qué
Juan pidió una regla para todo, no tres arreglos sueltos. Con el material dicho en cada pieza y la cuenta en un solo lugar,
una pieza nueva solo dice qué es y ya reacciona; la revisión no deja entrar una sin material ni una que se deforme sola.
El hueco evenodd es lo único que deja la sombra entera (un recorte normal cortaba la sombra en un trapecio: se vio en la
grabación del iPhone).

## Dónde vive
- `js/alma-fisica.js`: la pieza única (MATERIAL.blando, MATERIAL.agua, TOCA, tocaPaso, tocaPinta y la simulación simularToca).
- `alma/inicio.html` (las barras y el aviso bajito dicen su material), `js/alma-isla.js` (la isla y su tarjeta) y
  `js/sa-destino.js` (el aviso de decisión).
- La regla de movimiento: la regla 8 de movimiento.md, en ds.
- La revisión: `.github/al-paso.js`.

## Lo que no se toca
- La isla de verdad del iPhone (la del hardware) no se puede deformar: lo que ondula es la isla que dibuja la página (la
  simulada del iPad, de la app sin isla y de la computadora) y el aviso bajito. En el iPhone la isla dibujada casi no se
  ve (solo con un aviso), así que la onda se nota en el iPad, la computadora y la app sin isla.
- Queda fuera, para un siguiente paso: Pagar (su propia física de botones), la isla nativa de la app (`AlmaEnIsla.swift`
  de alma-app), la roca fuera de la siesta (en la conversación o arrastrada no hay obstáculo para la física) y las
  demás páginas del Hub (no corren la física).
- Nadie más escribe clip-path en las piezas que dicen `data-al-paso`: la deformación es solo de `tocaPaso` / `tocaPinta`.
- No se cambia el dibujo de Alma ni el de Los 4.
