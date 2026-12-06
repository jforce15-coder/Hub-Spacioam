# Verificar: aligerar-inicio
| | Antes | Después |
|---|---|---|
| Relojes (setInterval vivos) | 17 | 3 |
| Capas que pintan | 36 | 27 |
| Memoria de capas a 3x | ~99 MB | ~43–53 MB |
| Vidrio a la vista | 18 | 10 |
| Con Conversaciones abierta | otra página completa | capa: 8 capas, ~35 MB, 0 vidrio del inicio |
| Bucles de animación del inicio con Conversaciones encima | 2 (pob) | 0 |

`node .github/inicio-liviano.js` (cada PR) y `node .github/inicio-liviano.js --navegador` (a mano y bots): todo ✓.
