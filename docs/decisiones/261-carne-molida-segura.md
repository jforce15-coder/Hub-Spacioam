# 261 · La carne molida en el Joule: nunca menos de 56 °C, con el tiempo de una sola tabla
**Estado:** vigente
**Fecha:** 31-dic-2026 · **Quién decidió:** Claudio, por seguridad (Juan lo revisa antes de unir)

## Contexto
La hamburguesa ofrecía 52 °C («Muy jugosa», 2 h) y daba 1 h a 58 y 60 °C. A 52 °C la carne molida no queda segura: su centro nunca llega a
54,4 °C, la temperatura que pide la fuente en menos de 6 h, y con su propio modelo harían falta casi 8 h. A 58 y 60 °C, 1 h es poco para
2,5 cm. Además, los atajos de Ajustes del Joule cambiaban la temperatura y dejaban el tiempo en 1 h.

## Decisión
- **Una sola tabla**, `TERM` en `js/alma-recetario.js`: el tiempo de la fila de 25 mm, desde la refri y con el agua ya caliente.

| Término | Hasta 2,5 cm | Congelada |
|---|---|---|
| 56 °C | 2 h 15 min | 3 h 15 min |
| 58 °C | 1 h 45 min | 2 h 45 min |
| 60 °C | 1 h 30 min | 2 h 30 min |

- **Un tiempo por término, sin preguntar el grosor.** Con 2 cm bastarían 15 min menos; se usa siempre el más largo.
- **Congelada, 1 h más.** La fuente no trae ese caso y pide no sacarlo de sus tablas de calentar. Con su modelo (el mismo que da su tabla)
  salen de 16 a 25 min más; la hora deja margen.
- **71 °C en el centro**, con termómetro, para niños, embarazadas, mayores o defensas bajas: en la pantalla del término y en Ajustes del Joule.
- **Con la receta no se baja de lo seguro**, ni a mano ni por lo que el Joule tenía de antes. Un atajo con menos avisa y pregunta. La
  cocción libre sigue libre: sirve para pescado o bistec.
- **Lo que ya iba a 52 °C** no se corta: dice «Termínala en la sartén hasta 71 °C en el centro».

## Por qué
La carne molida lleva las bacterias por dentro. Se vuelve segura con temperatura y tiempo juntos, y los dos tienen que salir del mismo lugar.

Fuentes: [Baldwin, Sous Vide, Tabla 5.1](https://douglasbaldwin.com/sous-vide.html) · [CDC, carne molida](https://www.cdc.gov/restaurant-food-safety/php/practices/ground-beef-handling.html) ·
[CDC, quién se cuida más](https://www.cdc.gov/food-safety/risk-factors/index.html). La CDC pide 71 °C para la carne molida; el sous vide baja la temperatura a cambio de más tiempo.

## Lo que no se toca
- Ningún término por debajo de 56 °C, ni un tiempo menor que el de la tabla, aunque «quede más jugosa».
- Ninguna temperatura ni tiempo de carne molida escrito fuera de `TERM`.
- El aviso de 71 °C y sus fuentes.

## Dónde vive
- `js/alma-recetario.js`
- `alma/cocina.html`
- `js/alma-cocina.js`
- `.github/hamburguesa-segura.js`
