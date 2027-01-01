# 141 · Una sola regla de capas mientras algo vuela: la barra de arriba nunca tapa sus botones
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: «algunos botones en la barra superior… aparecen en el layer de atrás
y después se pasan adelante… en la esquina superior izquierda sigue apareciendo un objeto como blanco por unos momentos…
esa aparición de la pantalla tiene que ser muy fina, sin errores») · la presidencia del Consejo (la regla) · Claude (técnica)

## Contexto
En la apertura del inicio, lo que cae iba por la **capa de vuelo** (`SANav.capa().vuelo`, 889), debajo de la roca
(capaVuelo de `js/alma-fisica.js`). Bajaba **solo el botón que caía**: el vidrio de la barra de arriba (`.ini-arriba`,
891) se quedaba en su capa y ya estaba visible. Archivos, Navegador y Ajustes caían **debajo de su propia barra**: el
desenfoque del vidrio los volvía una mancha blanca borrosa (la Carpeta, arriba a la izquierda) y al aterrizar su capa
volvía de golpe y saltaban adelante. Además, en la apertura Decidido la Carpeta entraba por la orilla de la izquierda y
cruzaba la esquina de arriba (`.github/esquina-limpia-navegador.js`). Pasaba en todas las aperturas, en el iPhone y el
iPad, en la app y en el navegador; no con «reducir movimiento» (sin física).

## Decisión
Una sola regla de capas mientras algo vuela: **un grupo con su vidrio queda encima de todo lo que vuela y no es suyo; lo
que no es suyo pasa siempre detrás de su vidrio; la roca, encima de todo.** Una sola pieza la aplica: capaVuelo.
- **Lo de un grupo que solo vuela (la apertura, la vuelta a su lugar) no baja**: va en la capa de su grupo, delante de su
  vidrio. No se puede bajar el grupo entero en la apertura: los botones de la escena de la roca (Pregúntale, la llamada)
  vuelan dentro de la escena (890, con la roca) y pasarían por delante de la barra; ningún z queda a la vez debajo de la
  roca y encima de su escena. Lo de la barra no cruza la roca al entrar (y si la roca queda tapada, sa-nav la sube).
- **Cuando la roca de paseo toca o tiene al grupo** (la siesta), el grupo baja **entero** a la capa de vuelo, debajo de la
  roca. Su vidrio va primero en el DOM: queda detrás de sus botones (entre el saludo y la Carpeta el orden puede cambiar
  mientras baja, pero no se tocan). **Si la roca agarra un botón del grupo** (la Carpeta, Ajustes), el grupo baja entero
  con él: el botón va delante de su vidrio y debajo de la roca, y el velo del vidrio no lo esconde (para la física deja su
  grupo, Decisión 040; para las capas sigue en él). Antes bajaba solo y el velo lo escondía: parpadeaba.
- **Todo lo demás que vuela baja un escalón más** (vuelo − 1, base + 8): detrás de los vidrios, esté el grupo bajado o en
  su capa; así nada cambia de lado cuando el grupo aterriza. El velo de la escena baja a base + 7 para dejarle lugar.
- **Lo que el velo del vidrio esconde un momento sigue en escena** para la página: quien mira si un botón de la escena se
  ve (para ubicar la Carpeta, el Navegador, el Silencio y Conferencia) pregunta a una sola función, AlmaApertura.seVe, que
  usa AlmaFisica.velado. Antes, al cruzar la escena la barra, la Carpeta y el Navegador se escondían casi un segundo.
- **Lo que todavía está entrando también sigue en escena** (1-ene-2027): AlmaFisica.velado cuenta además lo que espera su
  turno, lo que una escena va a sacar y lo que está apareciendo. Antes solo contaba el velo del vidrio: si la página revisaba
  sus botones a media apertura, creía que «Pregúntale» e «Iniciar llamada» no estaban y escondía la Carpeta, que en Globo y
  Flotan ya se empezaba a ver; volvía hasta un segundo después. Lo cuida `.github/esquina-limpia-navegador.js` (3).
  Esa prueba busca también manchas blancas en la esquina y pinta de azul el ícono y el borde de la Carpeta: de día, con el
  cielo claro, el borde llega a blanco y parecía una mancha.
- **En Decidido, lo de un grupo con vidrio** (`data-vidrio`) entra derecho desde arriba, no desde la orilla del lado.
- La capa de cada cuerpo y su z de siempre se leen al escanear (una vez por segundo); en cada cuadro capaVuelo solo
  compara y escribe. Lejos de su lugar, con histéresis (entra a más de 3 px, sale a menos de 1,5 px).

## Por qué
Juan ve la apertura cada vez que abre Alma: un botón que nace borroso detrás de la barra y luego salta adelante se ve como
un error. La barra de arriba ya es UN objeto para la física (Decisión 040); su capa tiene que comportarse igual, y lo de
fuera tiene que pasar siempre del mismo lado.

## Dónde vive
- `js/alma-fisica.js` · capaVuelo, bajar, capaLeer, vuela y la entrada Decidido (lugar, planearEstilo, entrada).
- `js/sa-nav.js` · CAPA: el velo de la escena en base + 7.
- `alma/inicio.html` · AlmaApertura.seVe (lo usan visible, confUbicar, mudoUbicar y lugares); la barra de arriba y sus botones, con data-fisica-grupo «arriba»; el vidrio con data-vidrio.

## Cómo se revisa
`.github/aparicion-capas-navegador.js` (a mano y en los bots después de unir): abre el inicio con cada apertura, en el
iPhone de pie y acostado, el iPad de pie y acostado, con Conferencia y Modo calle a la vista, cambiando el tamaño a mitad
de la caída, con «reducir movimiento» y de vuelta desde otra página, y en cada cuadro falla si un botón del grupo queda
debajo de su vidrio, si algo de fuera pasa por delante del vidrio o de sus botones, o si algo cambia de lado mientras se
ve, o si un botón de la barra que ya se veía se vuelve a esconder; y un caso en que la roca agarra la Carpeta, la lleva y la suelta (debe verse todo el tiempo). Los cuadros por
segundo de mediana se avisan si bajan de 30 (dependen de la máquina), no fallan. La isla es la simulada (html.isla-libre); Chromium no simula la zona segura del iPhone, así que eso no queda cubierto.
WebKit se prueba solo si está instalado. `.github/roca-siempre.js` (paso 5) revisa el orden de las capas.

## Lo que no se toca
- No subir el z-index de los botones para «ganarle» al vidrio: pasarían por delante de la roca.
- No bajar solo el botón que vuela, ni bajar el grupo en la apertura.

## Cómo se revisó
Consejo de expertos en dos rondas (Marta, Raúl, Mateo, Bruno, Hugo y Tomás); el ALTO de Bruno y los MEDIO de Marta quedaron arreglados antes de unir, con 3 corridas seguidas del check de capas en verde.
