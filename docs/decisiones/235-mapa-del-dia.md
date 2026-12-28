# 235 · Spacio AM abre en el Mapa del día y «Lo de hoy» queda a un deslizar
**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué: reportes que se tocan; en Epi, un mapa con las propiedades y las rutas del día; al deslizar, lo de
siempre; y que ahí mismo se pueda actuar) · Claude (cuál de los tres prototipos y la técnica)

## Contexto
Para saber cómo iba el día había que abrir Hoy, leer una lista y pasar a Epi para cambiar algo. Hubo tres prototipos: A, el mapa manda y la hoja
sube con el pulgar; B, el mapa con tarjetas; C, ver pasar el día en una línea de tiempo.

## Decisión
- **A.** El mapa es lo primero y lo que no cuadra se resuelve sin salir de él. C queda como complemento posible.
- **«Lo de hoy» no cambia.** Sigue montado debajo; el mapa es una capa que se corre. Si el mapa no carga, se ve el inicio de siempre.
- **Los datos son los que ya llegaban.** Usa lo que trae `hoyCargar` con la sesión de la persona: lo que cada una ve lo recorta Epi. El Hub solo agrega
  dónde queda cada propiedad (`mapaLugares`).
- **El mapa pide el papel de Epi** (`mapaPuede_`): administrador principal o secundario en Epi, administrador principal del Hub, o su única ficha activa
  en Epi marcada como administrador. El servidor lo decide para ver y para pasar; a los demás les queda el inicio de siempre.
- **Actuar es pasar un trabajo o asignar la limpieza que falta.** Usa lo que Epi ya sabía hacer. Antes de guardar, la pantalla dice a quién le escribe Epi
  o que no le escribe a nadie. El cambio lleva el trabajo exacto, la persona exacta y quién lo tenía: si ya cambió, no se pisa. También lleva lo que la pantalla
  dijo del correo: si la ruta se confirmó mientras la mirabas, no se mueve y se vuelve a preguntar. La hora, el código y
  cancelar siguen en Epi.
- **Calles propias, sin servicio de mapas.** Vienen de OpenStreetMap (© sus colaboradores, licencia ODbL; datos del 28-dic-2026), adaptadas: solo calles,
  verdes y pistas, simplificadas. El archivo derivado queda bajo la misma licencia y el mapa muestra siempre «© OpenStreetMap». Se rehace con
  `tools/mapa-guatemala.py`.

## Por qué
El repo es público: en él va la ciudad, nunca dónde queda una propiedad. Un mapa propio no manda la ruta del equipo a otra empresa, no
necesita llave, pesa poco y sigue el estilo clay (Decisión 042).

## Lo que no se toca
- Las líneas unen las paradas en su orden; no son el camino. Las horas son un cálculo con los tiempos de Epi. La pantalla lo dice.
- Nada se guarda en el teléfono, y ningún correo sale sin el toque de la persona.
- Sin coordenadas, una propiedad va en el centro de su zona y dice «(aprox.)».

## Dónde vive
- `js/mapa-del-dia.js`, `js/mapa-del-dia-reglas.js`, `js/mapa-guatemala.js`, `ds/mapa-del-dia.css`, el enganche en `index.html`,
  `apps-script/mapadeldia.js` y `apps-script/epiajustes.js` (epiPasarTrabajo_). Lo cuida `.github/mapa-del-dia.js`.
