# Tareas: menu-unico
Cada rebanada se prueba sola. El banco de prueba de todo: pv:1qXUQn-cpxEcFjqPYYw5sWHWOs8hVZb_o.

- [x] T1 · La fase del día: faseDia() en js/sa-nav.js (SAVidrio.fase), el lugar por la zona del aparato (js/alma-fondo.js), check .github/fase-dia.js, Decisión 035 (H1).
- [x] T2 · El vidrio claro por fase (--vid-* de amanecer, día, atardecer, noche y básico); la Tarjeta de la hora con el mismo vidrio que la barra de abajo (H3).
- [x] T3 · El cielo por fase en el inicio (js/alma-fondo.js): Día el de siempre, atardecer las fotos, amanecer y noche pintados (H1).
- [x] T4 · El brillo de Alma por fase: rocaHalo con la fuente «fase» y ROCA.halo.fases (H1).
- [x] T5 · El astro alrededor de Alma: ROCA.astro y astroPon (H2).
- [x] T6 · El menú único: una sola pieza para la barra del inicio, el riel del Tablero y las pestañas del Centro de mando, con los movimientos al azar del banco (H4): SAMenu en js/sa-nav.js, check .github/menu-unico.js.
- [x] T7 · El Giro del inicio con Alma: el menú se guarda en Alma, ella lo lleva y lo despliega; arregla #1558 (H5): biGiro y fotoBarra en js/alma-tablero.js, Decisión 034.
- [x] T8 · La barra de arriba única con el saludo que se vuelve la hora (H6): .ini-arriba en alma/inicio.html (arribaForma, thCrecer, arribaSaludoMs); y la corrección del atardecer pintado (js/alma-fondo.js).
- [ ] T9 · alma-app: el brillo por fase y el astro en RocaAlma.swift, si la app dibuja el inicio con la roca nativa.
  Pendiente (12-dic-2026): la app muestra el inicio web (WKWebView), que ya trae el brillo por fase y el astro; la roca nativa
  (RocaAlma.swift: el Portal y la llamada) todavía no los lee. Va en su propio PR de alma-app.
