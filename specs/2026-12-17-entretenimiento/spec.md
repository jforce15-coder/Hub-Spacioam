# Entretenimiento · el bento del Tablero

## Problema
Juan lo pidió hace tiempo y nunca se hizo: no hay un lugar en Alma para entrar a jugar o ver algo. En el iPad, Xbox en la
nube con Better xCloud no cargaba: Xbox mandaba al sitio nuevo (play.xbox.com) y el user script solo corre en
www.xbox.com/…/play.

## Solución
Una pantalla **Entretenimiento** en el Tablero (oscura, como Música) con un bento: Xbox grande, Netflix, Disney+, IPTV,
RightNow Media y una franja de Moments. En la app, Xbox abre dentro de Alma ya con Better xCloud puesto (de su fuente
oficial, MIT, guardado en el aparato) y siempre en la dirección vieja que sí funciona; las otras abren su app o, si no
está, la App Store. Fuera de la app, cada cuadro abre su web.

## Historias de usuario
1. Como administrador, veo «Entretenimiento» en el menú (en el iPad, después de Lectura; en el teléfono, después de Clubs).
2. Como administrador, al tocar Xbox en la app de iPad, entro a Xbox en la nube con Better xCloud funcionando, sin instalar nada.
3. Como administrador, si Xbox me manda a play.xbox.com, Alma me regresa sola a www.xbox.com/es-ES/play (y si Xbox insiste,
   me dice cómo salir de la vista previa).
4. Como administrador, toco Netflix, Disney+ o RightNow Media y se abre su app; si no la tengo, la App Store (RightNow: su web).
5. Como administrador, toco Moments y llego a los Moments de mis grupos (Clubs).
6. Como administrador, toco IPTV y Alma me dice que falta saber qué app uso.
7. Como administrador, nunca escribo contraseñas en Alma: entro yo mismo en cada servicio.

## Árbol (tinta · niebla)
- Dónde va → Tablero, menú único (tinta: Juan, «una de las opciones del menú»).
- Xbox → Better xCloud ya puesto + URL corregida (tinta). De dónde sale el script → fuente oficial con su licencia,
  guardado en el aparato; «Buscar versión nueva» a mano (tinta, restricción).
- Netflix, Disney+, RightNow → abrir su app, si no, App Store (tinta).
- Moments → los Moments de Clubs (tinta). «Personas cercanas» → espera la fase 2 de Clubs (niebla, no la decide hoy).
- IPTV → qué app usa Juan en el iPad (**niebla**: pregunta; el cuadro queda listo, punteado, «Falta elegir la app»).
- Cómo se acomoda el bento → banco A · B · C en Pruebas (se construyó A, la recomendada).

## Tickets (un PR por repo)
- T1 · Hub: APPS + ORDEN_MENU + HECHAS, la pantalla y `entAbrir` en `js/alma-tablero.js`; `data-entretenimiento` en el inicio.
- T2 · alma-app: `XboxReglas` (script, URL corregida, dominios), `XboxVista`, `EntretenimientoReglas`, acción `entretenimiento`
  del Puente, sus pruebas y su paso en `testflight.yml`.

## Cambio del pedido (Juan, 17-dic-2026, tinta)
«La parte de entretenimiento me gustaría que tuviera Netflix, Disney y después simplemente un buscador… si yo pongo una
película, me debería de buscar ya sea en Disney Plus, en Netflix, en IPTV, en Right Now Media… y abrir directamente la
opción para ver esa película.» Xbox y Moments se quedan (no los quitó; queda anotado).
8. Como administrador, escribo una película y veo en cuál de Netflix o Disney+ está en España (datos de JustWatch vía TMDB).
9. Como administrador, toco el servicio y se abre su app con esa película buscada.
10. Como administrador, RightNow Media me ofrece buscarla en su biblioteca e IPTV dice que falta saber qué app uso.

Hechos: TMDB da en qué servicio está, no el id del título en Netflix o Disney+: el botón abre la búsqueda del servicio con
el nombre (el id exacto solo lo da la API no oficial de JustWatch). RightNow Media no está en TMDB. Niebla: la llave de TMDB
(TMDB_TOKEN; cuenta gratis, la pide Juan) y qué app de IPTV usa.
- T3 · Hub: `apps-script/entretenimiento.js` (entretenimiento_buscar), el buscador en `js/alma-tablero.js`.
- T4 · alma-app: `EntretenimientoReglas.busqueda` (solo el dominio de ese servicio) y la acción del Puente con `url`.

## 26-dic-2026 · TV en vivo y Tus servicios
IPTV deja de estar pendiente. **TV en vivo** trae Pluto TV y RTVE Play. **Tus servicios**: como administrador, agrego uno con su
nombre y su enlace, leo el aviso y solo yo lo veo, en todos mis aparatos; lo quito cuando quiera. Alma no trae ninguno puesto.

## 29-dic-2026 · Estantes (Juan eligió «A · Estantes» en la prueba «Entretenimiento con Alma»)
11. Como administrador, le digo a Alma qué quiero ver (la roca o el micrófono del buscador) y, si es un título de mis estantes, se abre de una vez.
12. Como administrador, veo «Seguir viendo» con lo último que abrí, y tres estantes: Para los niños, Tus clásicos y Para escuchar y descubrir.
13. Como administrador, toco una portada y se abre en el servicio donde está en España; si no está en ninguno, Alma me lo dice.
Hecho: `js/alma-estantes.js` (se carga al abrir la pantalla) y el buscador con Alma en `js/alma-tablero.js`; «Abrir» suma YouTube.
Queda para después (niebla, no lo pidió esta prueba): ver los capítulos y los «momentos» dentro de Alma, los Libros vivos y Loop Labs del prototipo.

## 29-dic-2026 · La lámina, las imágenes y la pantalla completa (corrección de Juan)
14. Como administrador, veo la lámina holográfica en las portadas y en «Abrir»; se mueve con el iPad o con el dedo.
15. Como administrador, veo la imagen de verdad de cada programa; si no hay, el dibujo.
16. Como administrador, abro Miffy y la pongo en pantalla completa (alma-app `NavegadorReglas.abreAparte`: lo de fuera va a su pestaña).
Hecho: `entHolo…` y `entPortadas` en `js/alma-tablero.js`, `AlmaEstantes.fotos`, y la acción «entretenimiento_portadas» (nombre y año iguales, o el dibujo).
Privacidad: al abrir la pantalla, el aparato pide las imágenes a TMDB, Apple y YouTube, sin decir desde qué página ni nada de la persona.
