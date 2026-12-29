# 207 · El Kindle vive en su propio proyecto: el Hub recibe y se lo pasa, y su destino es un repo abierto
**Estado:** vigente
**Fecha:** 25-dic-2026 · **Quién decidió:** Juan (separar las funciones del Hub, empezando por el Kindle) · Claude (técnica: cómo) · encenderlo espera el sí de Juan

## Contexto
El Hub sube 4,99 MB y su tope son 5 (Decisión 021): ya no cabe casi nada nuevo. Juan pidió separar las funciones en proyectos
independientes. Su destino, en sus palabras (25-dic-2026): «Todas estas funciones serán apps independientes integradas
nativamente en el app de Alma con la única excepción que sería el kindle (ese podría ser un GitHub público o algo por el estilo
pues por el tema del jailbreak no creo que podamos comercializarlo)».

## Decisión
- El Kindle sube a **su propio proyecto** de Apps Script («kindle» de `traslado/proyectos.json`), como biblioteca en modo
  desarrollo, igual que el Código vivo (Decisión 165). El Hub sigue recibiendo todo en su dirección y se lo pasa adentro de la
  misma ejecución: para el Kindle, KOReader, el celular y las páginas no cambia nada.
- El código sigue en `apps-script/`. Lo reparte `traslado/aparte.js` **al publicar** y arma el puente de los dos lados.
- La **frontera** es una lista cerrada (`traslado/aparte/kindle.json`): 21 archivos, 55 cosas que usa del Hub y 39 que el Hub usa de él.
- Encender y volver atrás es **un ajuste**: `"aparte": { "kindle": true | false }` en `hub`. Nace apagado: unir esto no cambia
  nada de lo publicado.
- **Destino:** un repositorio abierto, sin nada de Spacio AM adentro; lo privado llega por el puente o por ajustes. No es una app
  para vender ni va nativo en Alma. El **Tablero de iPad y computadora no es esto**: se queda en Alma.

## Por qué
- **Biblioteca y no otro servidor** (como el Hub chico de la voz): el Kindle lee 55 cosas del Hub (Casa, música, Lectura, permisos, su
  lista de llaves). Por internet serían varias vueltas de 3 a 4 s por pantalla, un secreto más y las Propiedades mudadas a otro
  lado, con riesgo de que un Kindle ya aprobado deje de entrar. Así no se muda ningún dato ni se pide un permiso nuevo.
- **Se quedan en el Hub:** `kindle.js` (las pantallas del propio Hub: bandeja, pendientes y reportes), `kindlemusica.js` y
  `kindlewidgets.js` (también los usa el Tablero de iPad) y `lectura.js` (la Lectura de la semana: sale por correo, la usan Alma y
  el Tablero de iPad, y tiene activadores, que solo pueden vivir en el Hub).
- **Lo que no se sabe todavía:** si Google carga la biblioteca en cada ejecución o solo cuando se usa. El Hub baja 241 KB y se aleja
  del tope, pero lo que Google lee en total puede ser casi lo mismo. En la prueba del 17-dic-2026 una biblioteca de unos 6 MB no fue
  más lenta. Se mide al encender (pasos en specs/2026-12-25-kindle-aparte/encender.md) **antes** de gastar el espacio ganado.

## Lo que no se toca
- Un archivo de Kindle nuevo va en `archivos` de la frontera. Los topes de `se_quedan` y `marcas_propias` solo bajan.
- La biblioteca nunca usa sus propias Propiedades, caché, candado, ScriptApp ni Session: serían otros, vacíos, y ningún Kindle
  entraría. Los da el Hub por el puente.
- Un activador (`newTrigger`) nunca va en un archivo del Kindle: tiene que existir en el Hub.
- El Hub que usa la biblioteca se publica solo si ella subió en la misma corrida y su id es el de `proyectos.json` (`repartir`), y
  encendida sale solo de main. En Google, solo alma@ es editor de ese proyecto: su código corre con los permisos del Hub. No borres ese proyecto en Google con el ajuste
  encendido: el Hub entero deja de arrancar sin su biblioteca.
- Volver atrás con el ajuste sirve mientras todo junto quepa en 5 MB; la revisión avisa cuando ya no.
- El tope de 5 MB del Hub no se sube (Decisión 021).

## Dónde vive
- `traslado/aparte.js` (reparte, arma el puente y la huella)
- la frontera: kindle.json, en la carpeta traslado/aparte/
- `traslado/empacar.js`
- `.github/workflows/traslado.yml`
- `.github/kindle-aparte.js` (las pruebas) y `.github/tamano-apps-script.js`
