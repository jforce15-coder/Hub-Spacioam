# Causa: estudio-vuelve
**Síntoma:** el Estudio ya no se parece al de #1631: el botón de grabar quedó abajo del todo (iPhone a 758 px de 844, iPad
en una columna a la derecha del instrumento), más chico (76 y 88 px en vez de 100 y 132) y los Personajes pasaron a ser
esferas.
**Causa raíz:** dos PRs cambiaron lo visual de más. #1643 (batería) además bajó el Pedal debajo del instrumento y lo achicó;
#1647 cambió los Personajes por esferas. #1654 sacó el pedal a `js/sa-pedal.js` con el tamaño chico de #1643.
**Arreglo mínimo:** se deshace #1647 en el Estudio (vuelven las figuras de #1631 y su glosario); el Pedal vuelve a su
tamaño de #1631 con la variante `tam: "grande"` de la pieza única (`js/sa-pedal.js`, la mesa de trabajo de Los 4 sigue con
la de 88 px) y vive en una franja en medio: después de la consola y antes del selector de instrumentos, con el botón al
centro, ▶︎ y Deshacer a la izquierda y su estado a la derecha. Teléfono acostado: columna izquierda, como en #1631. Todo el
motor de #1643 (nota(), un solo reloj, un solo bucle de dibujo, pausa al ocultarse) queda igual.
**Escalón de la pirámide:** diseño (la variante vive en la pieza única: nadie copia el pedal para agrandarlo; lo cuida
`.github/pedal-unico.js`). El motor sigue cuidado por `.github/estudio-liviano.js`.
