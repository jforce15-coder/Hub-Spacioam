# Verificar: estudio-bateria
Sesión larga con Playwright (`mt/larga.js`, iPhone 390 x 844, 150 BPM, 8–9 Personajes, 18 cambios de ritmo y cambios de
Personaje, 6 min):

| | Antes | Después |
|---|---|---|
| Nodos de Web Audio conectados | crecen sin parar: 4 137 (15 s) → 52 364 (6 min) | se quedan entre 180 y 460 (259 al final) |
| Cuadros por segundo dibujados | 69 de promedio, siempre | 34 de promedio, solo cuando algo se mueve |
| CPU del hilo principal | 12,1 % | 9,9 % |
| Memoria (heap) al final | 4,6 MB | 2,6 MB |
| Cambios de ritmo y de Personaje que entraron | 18 de 18 | 18 de 18 |

Hilo principal ocupado (`mt/atraso.js`, 4 bloqueos de 400 ms): antes 5, 14, 5 y 14 notas tarde (hasta 0,3 s, en ráfaga);
después 0, 0, 0 y 0. Página congelada 8 s y vuelta: el cambio a reggae y el Personaje entran.
Página oculta (`mt/oculta.js`): el reloj se apaga, el AudioContext queda suspendido y no se pide ningún cuadro nuevo; al
volver sigue sonando con los mismos Personajes.
Prueba funcional del Estudio (`mt/cap-est2.js`, iPhone de pie, acostado e iPad con varios dedos): 0 fallas.
Check `node .github/estudio-liviano.js`: todo ✓ en la versión nueva; en la vieja falla (88 778 nodos de más solo con los
Personajes, sin pausa al ocultar, toca en ráfaga).

Botón de grabar: antes arriba a la izquierda (iPhone: a 69 px del borde de arriba; iPad: a 73 px); ahora junto al
instrumento: iPhone de pie abajo a la derecha (758 px de 844), acostado en una columna a la derecha del instrumento con el
botón abajo, iPad abajo a la derecha del instrumento. Capturas en capturas/ (antes y después).
