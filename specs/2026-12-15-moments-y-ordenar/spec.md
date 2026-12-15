# Spec: Moments y Ordenar el teléfono (#1732)

Pedido de Juan (15-dic-2026, por Alma). Microproyecto «Moments y pantalla ordenar». Kit: construir.

## Problema
Un **Moment** (5 s a la mayor velocidad de cuadros, con su tramo lento) todavía se siente como una herramienta y no como
algo mágico: la Cámara abría en Foto, el volumen no disparaba, el zoom no tenía un tope pensado para cámara lenta y escoger
el tramo era arrastrar una barrita. **Ordenar el teléfono** no se parece a Moments, a la Sala ni a Jam Studio, y su avance no
vive en la isla.

## Solución
Rebanadas verticales, una por PR corto, en la misma rama de cada repo. La rebanada 1 ya está en alma-app #348.

## Historias de usuario
1. Como administrador, al abrir la Cámara lo primero que veo es Moments, con una línea chiquita de cómo se usa. **(R1, hecho)**
2. Como administrador, puedo disparar con los botones de volumen, como en la cámara del iPhone. **(R1, hecho)**
3. Como administrador, en Moments hago zoom de ×0,5 a ×3. **(R1, hecho)**
4. Como administrador, la luz se adapta sola, también con poca luz (un escenario con velas). **(R1, hecho: automático y
   refuerzo de poca luz del teléfono)**
5. Como administrador, al escoger el Moment el tiempo se detiene bajo mi dedo, Los 4 salen de la isla a sostener el tramo y al
   soltar arranca en lento. **(R1, hecho)**
6. Como administrador, grabo un Moment sin que se corte la música que estoy escuchando. **(ya era así: la cámara no toca el
   audio)**
7. Como administrador, el Moment a ×3 se ve tan nítido como a ×1 (mejora de imagen propia). **(R2)**
8. Como administrador, Moments me dirige: me dice qué grabar, como el modo director. **(R3)**
9. Como administrador, Ordenar el teléfono se ve como Moments, la Sala y Jam Studio, con la isla como barra de avance y Los 4
   trabajando con ella. **(R4)**
10. Como administrador, Moments tiene su propia red social con su API independiente. **(R5, evaluar-idea primero)**

## Tickets
- **R1 · Moments mágico en la cámara** (alma-app #348): historias 1 a 6.
- **R2 · Mejora de imagen en zoom**: en Moments, a partir de ×2 sobre el lente normal, una pasada de nitidez y reducción de
  ruido con Core Image al armar el Moment (no en vivo: a 240 cuadros no alcanza). Prueba pura con el umbral en MomentsReglas.
- **R3 · Moments que dirige**: Alma mira la imagen en vivo (Vision, en el teléfono) y sugiere en una línea qué grabar
  («Acércate al trompetista», «Espera el salto»). Reusa la Escena del Modo creador.
- **R4 · Ordenar con la isla**: la pantalla Ordenar en negro mate como Moments/Jam Studio; el avance vive en la isla (la isla
  se llena como barra) y Los 4 salen de ella (LosCuatroIslaReglas, Decisión 061) a mover las fotos. Toca `OrdenarVista.swift`.
- **R5 · Red social de Moments**: pasa por el kit evaluar-idea (cuentas, privacidad, costos, quién publica) antes de programar.
