# Un solo Claudio

**Problema.** Claudio responde distinto según dónde piensa: cuatro juegos de instrucciones que se contradicen. Al cambiar de cerebro empieza
de cero, y dos pueden tocar el mismo trabajo.

**Solución.** Una copia de las instrucciones que leen los tres cerebros, y un relevo por trabajo en el Hub.

**Historias**
1. Como Juan, le pido algo a Claudio y me responde igual, con las mismas revisiones, esté encendido el cerebro que esté.
2. Como Juan, si un cerebro se corta o se llena, otro sigue donde quedó, sin revisar todo de nuevo.
3. Como Juan, nunca veo dos cerebros tocando el mismo trabajo.

**Tickets.** T1 instrucciones y puertas · T2 relevo en el Hub · T3 las dos rutinas con el mismo texto (al publicar) · T4 memoria privada.
Decisión 149. Prueba: `.github/un-solo-claudio.js`.
