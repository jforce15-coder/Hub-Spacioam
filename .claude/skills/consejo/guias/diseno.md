# Guía · Diseño y sistema de estilo de Alma
Que todo sea de la misma familia que el inicio de Alma.

1. **Colores, letras y radios salen de `ds/`.** Si falta un tono, se agrega al sistema; nunca a ojo en una página.
   Bien: var(--fg-muted). Mal: un gris propio de Jam.
   Pieza: `ds/tokens/colors.css`, `ds/tokens/typography.css`. Visto en: #2045, #2048.
2. **El texto se lee sobre lo que de verdad tiene detrás.** 4.5:1 normal, 3:1 grande, de día, de noche y en modo oscuro.
   Bien: SATinta.aplicar(el) sobre vidrio, foto o cielo. Mal: durazno (2.56:1) como texto, o lila sobre la isla negra.
   Pieza: `SATinta` (`js/sa-nav.js`), `.sa-aviso` y la medida de `.github/contraste.js`. Visto en: #1887, #1905, #2017, #2045, #2046.
3. **Una pieza por cosa.** La roca, Alma, Los 4, un botón o una tarjeta se dibujan con su pieza; cambiar tamaño o lugar no cambia el dibujo.
   Bien: SANav.roca(el, { tam }). Mal: otra piedra pintada a mano.
   Pieza: `ds/tokens/piezas.json`, `docs/decisiones/136-una-pieza-por-cosa.md`.
4. **Vidrio solo en lo que se ve, y sin manchas al aparecer.** Lo de adentro no nace antes que su vidrio.
   Bien: aparece el grupo entero. Mal: botones detrás de un vidrio que todavía no pinta.
   Pieza: `docs/decisiones/141-un-grupo-baja-entero.md`. Visto en: #1936.
5. **El movimiento dice algo.** Motion Insignia en menús y pantallas, resorte solo en lo que se toca, quieto con «reducir movimiento».
   Un cuerpo de persona (Health, Body, el Coach, un render) cumple además «Cuerpos que se mueven».
   Bien: SAMov.insignia. Mal: transition: .3s suelto, o un plan que se muestra 1,5 s y nadie alcanza a leer.
   Pieza: `ds/movimiento.md`, `ds/movimiento.js`; para el cuerpo, `playbooks/physics-motion.md`. Visto en: #1916.
