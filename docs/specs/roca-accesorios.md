# Accesorios de la roca (Juan, 4-dic-2026)

## Problema
La roca (Alma, Claudio, Maricarmen) puede llevar accesorios: sombrero, moño, corbata, bigote, pelo. Hasta hoy la M del
logo salía como accesorio casi la mitad de las veces que se abría el inicio. Juan quiere lo contrario: **la roca casi
siempre va sin accesorios**, y los accesorios aparecen pocas veces, por temporadas, como los **invitados del mes**.
Más adelante, los usuarios los **ganan** y los **guardan**, al estilo de los videojuegos.

> «La preferencia siempre va a ser sin accesorios, pero van a haber algunas apariciones durante el mes en donde aparece
> con algún gorrito, con algún corbatín.» · «Alma es chica, Claudio es chico y Maricarmen es chica.» · «Me gustaría que
> los accesorios se ganaran, como en los videojuegos… ciertos accesorios van por temporadas, van rotando… otros se ganan
> después de llegar a cierto nivel… los de temporada las personas los pueden guardar si quieren usarlos.»

## Solución por fases

### Fase 1 · Automáticos (hecho en este PR)
- **Sin accesorio por defecto.** La M sale como sobre todos los días, menos en los **días de accesorio** del mes.
- **Días de accesorio**: `cara.m.temporada.dias_al_mes` (hoy 4) días fijos para todo el mes, distintos cada mes
  (`rocaDiasAccesorio(año, mes, T)` en `js/sa-nav.js`). Ese día, la M puede salir como un accesorio.
- **Un juego por persona**: `cara.m.temporada.personas` dice quién es chica o chico (Alma y Maricarmen chicas, Claudio
  chico) y `juegos` qué accesorios lleva cada uno. Nunca sale uno de otro juego (bigote o corbata en Alma, moño en Claudio).
- Revisa: `.github/roca-cara.js`, paso «7 bis».

### Fase 2 · Accesorios de temporada (por diseñar)
- Cada temporada trae los suyos (diciembre: gorrito, bufanda…), como los invitados del mes, y rotan.
- Dibujos propios, en el trazo de la roca: nunca copiados de un juego, una película o una marca.
- Se deciden mirando: un banco con la roca de cada persona y cada accesorio.

### Fase 3 · Ganar, guardar y elegir (por diseñar)
- **Colección**: lo que el usuario ganó, guardado para usarlo cuando quiera.
- **De temporada**: aparecen un tiempo; quien lo consigue en esa temporada lo puede guardar.
- **Por nivel**: se desbloquean al llegar a cierto nivel.
- El usuario elige qué lleva su roca (o «sin accesorio», que sigue siendo lo normal).
- De los videojuegos se toma solo la mecánica (temporadas, niveles, colección), nunca sus objetos ni sus nombres.

## Historias de usuario
1. Como administrador, abro el inicio casi todos los días y veo a Alma sin accesorios.
2. Como administrador, algunos días del mes veo a Alma con un accesorio de chica (moño, sombrero, pelo).
3. Como administrador, cuando hablo con Claudio, sus accesorios son de chico (corbata, bigote, sombrero, pelo).
4. Como usuario, en una temporada consigo un accesorio y lo guardo en mi colección. *(fase 3)*
5. Como usuario, al subir de nivel desbloqueo un accesorio nuevo. *(fase 3)*
6. Como usuario, elijo qué accesorio lleva mi roca, o ninguno. *(fase 3)*

## Decisiones en niebla
1. **Cuántos días al mes** sale un accesorio. Propuesta: 4 (uno por semana, en días al azar). *(Preguntado a Juan.)*
2. **Qué accesorios trae cada temporada** (diciembre primero). Propuesta: banco con 3 o 4 por persona.
3. **Qué da un nivel**: días usando Alma, pedidos resueltos, racha de días. Propuesta: pedidos resueltos.
4. **Accesorios de la app de iPhone** (Guia3D y la roca nativa): siguen la misma regla al leer `RocaTokens.swift`.
