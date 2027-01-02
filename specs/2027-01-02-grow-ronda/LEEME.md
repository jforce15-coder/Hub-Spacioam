# Ronda de Grow, 2-ene-2027 (pedido pc1798907107556, #2546)

`docs/parches/grow-detenido-hoy.patch` es el cambio del repo Grow-spacioam. Claudio (por API) no tiene permiso de escritura en ese
repo (403 al subir la rama), así que lo deja aquí, ya probado en local: se aplica limpio sobre `main` de Grow (cf202fa),
`node tools/aligerar.js --revisar` OK y los 11 checks de `.github/` de Grow en verde.

Para aplicarlo (una sesión con acceso a Grow):

    git clone https://github.com/jforce15-coder/Grow-spacioam.git && cd Grow-spacioam
    git checkout -b claude/mejora-pc1798907107556
    git am ../Hub-Spacioam/docs/parches/grow-detenido-hoy.patch
    node tools/aligerar.js --revisar && git push -u origin HEAD   # y abrir el PR «Alma · Grow: lo detenido va primero en Hoy»

Qué hace (solo `assets/app/plantilla.html` y el sello de `index.html`):
- **Hoy › Proyectos recientes**: un proyecto detenido (14 días o más en su etapa, la misma regla `diasEtapa` del tablero) va
  primero, con la etiqueta «Detenido · N d». Antes no se marcaba, y como un proyecto detenido es el que nadie toca, al ordenar
  solo por «tocado hace poco» se caía de los 5 y no se veía en Hoy.
- Los de 7 a 13 días en su etapa dicen sus días en la línea de abajo («Eon · Visita · 9 días»), como el tablero.
- «Ver todos →» pasa de 22 px a 44 px de alto (zona de toque).

Evidencia (modo demostración, datos de ejemplo; Attica 702 con 22 días en Reunión, Eon 901 con 9 en Visita): `evidencia/`.
