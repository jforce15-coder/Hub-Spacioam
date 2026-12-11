# Tareas: alma-te-sigue
Todo en un PR de alma-app (la app) y este del Hub (spec y glosario). Cada rebanada se prueba sola.

- [x] T1 · El seguimiento puro: Alma/SeguimientoReglas.swift (recuadro, elegir a la persona, orientación y campo, Control con
  zona muerta, límite, suavizado, Sport con histéresis, perder y volver, signos de la calibración y el que aprende; cuándo se
  enciende; la medida) y Pruebas/Seguimiento, paso «Probar el seguimiento» (H1, H2, H3, H7).
- [x] T2 · La cabeza pura: Alma/CabezaAlmaReglas.swift (la gelatina de la roca a 1/60 s, 2,5° y 1°, vuelve a 0) y
  Pruebas/CabezaAlma, paso «Probar la cabeza de Alma» (H4).
- [x] T3 · La cámara en modo mínimo y el motor: CamaraSeguimiento.swift (352 x 288 a 12 cuadros, Vision cada 6 cuadros y el
  rastreador entre medio, sin tocar el audio) y AlmaTeSigue.swift (10 veces por segundo, una orden de velocidad 04·0C; el
  centro del usuario espera mientras sigue). EstabilizadorServicio: velocidad, esperarCentro, signos, conPantalla (H1, H3, H4).
- [x] T4 · El iconito = el interruptor «Seguirme» en el inicio y en la llamada; mantener presionado abre la hoja con la cámara
  y el recuadro (H5, H6).
- [x] T5 · «Seguirme» en Wearables → Estabilizador (encendido de fábrica) y el permiso de cámara en español simple (H5).
- [x] T6 · Glosario: Seguimiento y Cabeza de Alma.
- [ ] T7 · Prueba de Juan con el estabilizador: medir batería (la nota «Seguimiento: N cuadros/s, Vision N ms») y afinar
  zona muerta, ganancias y el tamaño de la cabeza.
