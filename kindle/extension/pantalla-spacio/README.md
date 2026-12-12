# Pantalla Spacio (extensión de KUAL)

Pone en tu Kindle dormido la pantalla que arma el Hub: **Mosaico** (relojes de Guatemala y Madrid, fecha y mes),
**Familia** (la rutina de «Nuestro ritmo» con el bloque AHORA) o **Solo fecha**. También **Portada del libro** y
**Apagado** (el Kindle deja su propia pantalla). El modo se cambia en el Kindle (KUAL) o a distancia en la app de Alma
(Ajustes → Kindle → Pantalla de bloqueo).

- Con batería se renueva cada **30 minutos**; cargando, cada **minuto**. La imagen dice «actualizado hh:mm».
- Sin wifi se queda la última imagen.
- La llave vive solo en tu Kindle (`config/pantalla.conf`) y viaja solo en un encabezado, nunca en la dirección.
- Probado en el Hub con imágenes reales; **en el Kindle se prueba juntos** después del jailbreak (lo que toca el sistema
  del Kindle, como despertarlo con su reloj interno, viene de extensiones parecidas y hay que confirmarlo en el tuyo).

Antes: el Kindle ya liberado (WinterBreak2), con **KUAL** (PEKI) y **MRPI** funcionando (guía del jailbreak, sección 4)
y el modo avión apagado (el jailbreak ya bloquea las actualizaciones de Amazon).

## Un Kindle nuevo: una sola instalación (2-dic-2026)
Para un Kindle nuevo (por ejemplo el Paperwhite de la familia). Nadie copia llaves: el Kindle muestra un código y tú lo
apruebas desde el celular.
1. **Jailbreak** con WinterBreak2 (si no funciona, WinterBreak) siguiendo su guía. Deberías ver: KUAL en la biblioteca.
2. **KUAL y MRPI** funcionando (la misma guía). Deberías ver: KUAL abre su menú.
3. **KOReader**: en la búsqueda del Kindle escribe `;kpm install koreader` y espera. Deberías ver: KOReader en KUAL.
4. **Copia un solo archivo**: `kindle/instalar-el-tablero.sh` del repo a la carpeta **documents** del Kindle (con la
   computadora o con el iPad en Archivos). Expulsa y desconecta.
5. **Ábrelo** desde la biblioteca, como un libro («Instalar el Tablero»). Deberías ver: «LISTO. Ahora:» y los pasos.
6. En unos segundos se abre KOReader solo y el tablero muestra **un código de 6 dígitos**.
7. **En el celular**, en la app de Alma: Ajustes → Kindle → **Tablero del Kindle**. Escribe el código (sale «Lo pidió un
   Kindle a las…»), elige **Tuyo** o **De familia** (con un nombre corto, por ejemplo «Ana») y toca **Aprobar**.
8. Deberías ver en el Kindle: «Listo» y el tablero. Un Kindle de familia dice «Mi tablero» donde el tuyo dice Spacio.
Si el código vence (10 minutos), el Kindle pide otro solo. Si pasan 30 minutos sin aprobar, toca la pantalla del Kindle.
Desde ahí el tablero se actualiza solo (paso 7 de abajo).

## Un Kindle viejo: Paperwhite 1 con 5.4.4 (2-dic-2026; 9-dic-2026: se libera desde el paquete)
Con el jailbreak clásico de NiLuJe (para 5.0 a 5.4.4.2; el Kindle se queda en su sistema, sin hotfix) no hay KPM ni scriptlets (un `.sh` en documents no se ve como
libro): se usa KUAL clásico (`KUAL-KDK-2.0.azw2`) y MRPI, y KOReader se copia como carpeta. Todo lo arma
`node kindle/koreader/armar-paquete-kindle-viejo.js` (la carpeta «Tablero para Kindle viejo» y su .zip, con su
LEEME-PRIMERO.txt): modo avión → copiar `1-liberar/` (los 7 archivos del jailbreak) → «Actualizar tu Kindle» y
«**** JAILBREAK ****» → copiar el resto con el iPad → **KUAL › Pantalla Spacio › Instalar el
Tablero** (corre el mismo libro «Instalar el Tablero») → aprobar el código como «De familia». Los certificados raíz de
ese firmware son viejos: el tablero usa el paquete de KOReader o `config/cacert.pem` (decisión 008).

## Cómo instalar (el Kindle de Juan, como se hizo la primera vez)

### Paso 1 · Una sola vez en Cloudflare (Juan, 5 minutos)
1. Entra a dash.cloudflare.com → **Workers & Pages** → **Create** → **Create Worker**.
2. Nombre: `kindle-pantalla` → **Deploy**.
3. **Edit code**: borra lo que trae, pega todo el archivo `kindle/worker/pantalla-puente.js` del repo y toca **Deploy**.
4. Deberías ver: al abrir `https://kindle-pantalla.jforce15.workers.dev/` en el navegador sale «Falta la llave de la
   pantalla en el encabezado X-Kindle-Llave.» (está bien: el navegador no manda la llave).
   Si tu dirección de Workers no termina en `jforce15.workers.dev`, anota la tuya para el paso 3.

### Paso 2 · La llave de la pantalla (app de Alma)
1. En la app de Alma: **Ajustes → Kindle → Pantalla de bloqueo** → escribe un nombre («Kindle de la sala») → **Crear llave**.
2. Deberías ver: una llave que empieza con `kdl_` y el botón **Copiar**. Se ve **una sola vez**: cópiala ahora.
   Si la pierdes, revoca esa y crea otra.

### Paso 3 · Copiar la extensión al Kindle (computador)
Desde el iPad: en el paso 2 toca **Descargar pantalla.conf** (ya trae la llave y la dirección) y cópialo con Archivos a
`Kindle/extensions/pantalla-spacio/config/`; así te saltas los puntos 3 y 4 de abajo.
Si el iPad muestra `extensions` vacía o no deja abrirla: guarda `pantalla.conf` en `Kindle/documents/`, copia también
`kindle/extension/instalar-llave.sh` a `documents` y abre en el Kindle el libro **Instalar llave de la pantalla**: lo mueve
al lugar correcto, lo borra de `documents` y muestra solo los últimos 4 caracteres de la llave.

1. Conecta el Kindle al computador.
2. Copia la carpeta `pantalla-spacio` (esta) dentro de `Kindle/extensions/` → queda `Kindle/extensions/pantalla-spacio/`.
3. En `pantalla-spacio/config/` copia `pantalla.conf.ejemplo` como **`pantalla.conf`** y ábrelo con Notepad++ (Windows)
   o TextEdit en «texto simple» (Mac).
4. Pega la llave después de `LLAVE=` (sin espacios). Si tu Worker tiene otra dirección, cámbiala en `PUENTE=`.
5. Guarda, expulsa y desenchufa.
6. Deberías ver: `Kindle/extensions/pantalla-spacio/config/pantalla.conf` con tu llave.

### Paso 4 · Camino A: KUAL pinta la pantalla (primero este)
1. Opcional pero mejor: instala **linkss** (el truco de pantallas de NiLuJe) con MRPI. Copia su archivo `.bin` a
   `Kindle/mrpackages/`, expulsa y escribe `;log mrpi` en la búsqueda.
   - Si MRPI dice «Package script failed», no pasa nada: sigue sin linkss (o pasa al camino B si la pantalla no se ve bien).
   - Con linkss, la extensión deja la imagen también en `linkss/screensavers/bg_ss00.png` y el Kindle la usa al dormirse.
2. Abre **KUAL → Pantalla Spacio → Probar ahora**. Deberías ver: tu Mosaico unos 10 segundos.
3. **KUAL → Pantalla Spacio → Encender**. Deberías ver abajo: «Pantalla Spacio encendida».
4. Duerme el Kindle (botón). Deberías ver: en 2 o 3 segundos la imagen del Hub encima de la de Amazon.
5. Para que arranque sola tras reiniciar: **KUAL → Pantalla Spacio → Arrancar sola al prender el Kindle**.
6. Cambiar de modo: **KUAL → Pantalla Spacio → Modo** (o en la app de Alma). **Estado** muestra la llave, el modo y la última imagen.

### Paso 5 · Camino B: KOReader como pantalla de descanso (si linkss no instala o la imagen parpadea)
Usa la misma imagen. Elige una de las dos formas:

**B1 · KOReader muestra el archivo que deja la extensión** (la más simple)
1. En `config/pantalla.conf` cambia `CAMINO=kual` por **`CAMINO=koreader`** y guarda.
2. KUAL → Pantalla Spacio → **Encender** (ahora solo deja el archivo al día; no pinta nada encima).
3. En KOReader: menú de arriba → ⚙ (Ajustes) → **Pantalla** → **Pantalla de suspensión** → **Fondo** →
   **Mostrar un archivo de imagen** → elige `/mnt/us/extensions/pantalla-spacio/cache/pantalla.png`.
4. Deberías ver: al dormir el Kindle dentro de KOReader, tu Mosaico.

**B2 · Plugin de TRMNL de KOReader contra nuestro Worker** (por si B1 no renueva bien al estar dormido)
1. Instala el plugin de TRMNL de KOReader siguiendo su guía.
2. En sus ajustes elige servidor propio («BYOS») con la dirección `https://kindle-pantalla.jforce15.workers.dev`
   y como **Access Token** tu llave `kdl_…` (va en un encabezado; nunca la pongas en la dirección).
3. Deberías ver: el plugin baja la imagen de `/imagen/<boleto>.png`: un boleto que sirve una vez y vence en 2 minutos.
   Los nombres exactos de los campos del plugin hay que confirmarlos al instalarlo (no lo probamos aún en tu Kindle).

### Paso 6 · Tablero al cargar (Tablero ↔ Arte), desde el iPad
1. Copia `kindle/extension/instalar-tablero.sh` a la carpeta **documents** del Kindle (la misma que usaste para
   «Instalar llave de la pantalla»). Ábrelo desde la biblioteca como si fuera un libro.
2. Debe decir «LISTO: tablero instalado y encendido». Copia `bin/tablero.sh`, la nueva `bin/pantalla.sh` y el menú.
3. Conecta el cargador: se ve el **Tablero** 1 minuto y luego una obra de **Arte** 10 minutos, y así rota. Desconecta:
   todo vuelve a ser como antes (para que dormido muestre el **Reposo**, elígelo en Ajustes → Kindle).
4. En KUAL: Pantalla Spacio → Tablero al cargar → Probar ahora / Estado / Apagar / Arrancar solo al prender el Kindle.
El Arte necesita FBInk (viene con KOReader en `/mnt/us/koreader/fbink`; si está en otro lado, ponlo en `FBINK=` de
`pantalla.conf`). Los minutos se cambian con `TABLERO_MIN` y `ARTE_MIN` (o en el Hub: propiedad KINDLE_TABLERO_ROTAR).

### Paso 7 · Actualización automática (desde la versión 1, la última que se copia a mano)
1. Copia `kindle/koreader/instalar-koreader-spacio.sh` a **documents** y ábrelo como un libro. Debe decir «Versión N.
   Desde ahora el tablero se actualiza solo».
2. Desde ahí el Kindle busca solo una versión nueva al prender, al conectar el cargador y cada hora (también:
   KOReader › Herramientas › Tablero Spacio › **Buscar actualización**, o KUAL › Pantalla Spacio › **Buscar actualización
   del tablero**). La baja de `hub.spacioam.com/kindle/ota/`, revisa la firma, instala, reinicia KOReader y avisa
   «Tablero actualizado a la versión N». Si la versión nueva no arranca, vuelve sola a la anterior.
3. Lo que pasó queda en `cache/ota/registro.txt` y en `cache/registro.txt` (líneas «actualización:»); la versión, en
   `config/ota.estado`. Para publicar una versión: `node kindle/ota/empacar.js --nueva-version`, los dos instaladores,
   `node kindle/ota/empacar.js` y su `subir.sh` (la llave privada de firma vive fuera del repo).

## Por qué no usamos Online Screensaver
Online Screensaver (github.com/Kuhno92/onlinescreensaverPW2) baja la imagen con `wget` y **solo una dirección**: no
puede mandar encabezados, así que la llave tendría que ir en la URL, y eso no se permite. Pantalla Spacio hace lo mismo
pero manda la llave en un encabezado. Si algún día quieres compararlas, sus variables de `bin/config.sh` equivalen a:

| Online Screensaver (`bin/config.sh`) | Qué hace | En Pantalla Spacio (`config/pantalla.conf`) |
|---|---|---|
| `IMAGE_URI` | Dirección de la imagen (PNG del tamaño exacto) | `PUENTE` + `ANCHO`/`ALTO` (la llave va aparte, en `LLAVE`) |
| `DEFAULTINTERVAL` y `SCHEDULE` | Cada cuántos minutos se renueva (por horario) | `RENOVAR_BATERIA_MIN=30` y `RENOVAR_CARGANDO_MIN=1` |
| `SCREENSAVERFOLDER`, `SCREENSAVERFILE` | Carpeta y archivo de linkss que se sobrescribe | Fijo: `/mnt/us/linkss/screensavers/bg_ss00.png` (si existe) y `cache/pantalla.png` |
| `NETWORK_TIMEOUT` | Segundos de espera del wifi | `ESPERA_WIFI=40` |
| `DISABLE_WIFI` | Apagar el wifi al terminar | Igual: si la extensión lo prendió, lo apaga |
| `TEST_DOMAIN` | Dominio para probar internet | No hace falta: mira si el wifi dice CONNECTED |
| `LOGGING`, `LOGFILE` | Registro | Siempre en `cache/registro.txt` (máximo ~100 KB) |
| `RTC`, `TMPFILE` | Reloj interno y archivo temporal | El reloj se programa con `rtcWakeup` de powerd; temporal `cache/nueva.png` |

## Si algo falla
| Qué pasa | Qué hacer |
|---|---|
| Estado dice «Llave: no» | Revisa `pantalla.conf`: `LLAVE=kdl_…` en una sola línea, sin espacios ni comillas. |
| `cache/registro.txt` dice «la llave no sirve» | Se revocó o se copió mal: crea otra en Ajustes → Kindle. |
| El registro dice «SSL certificate problem» | El tablero ya usa el paquete de certificados de KOReader (`koreader/data/ca-bundle.crt`) o `config/cacert.pem`. Si igual falla: baja `cacert.pem` de curl.se/docs/caextract.html y cópialo a `pantalla-spacio/config/` (o pon su ruta en `CA=`). Nunca se apaga la revisión de certificados. |
| «sin wifi: se queda la última imagen» | Normal sin internet. Revisa que el modo avión esté apagado. |
| La imagen no aparece al dormir | Prueba el camino B1 (KOReader) o mándame `cache/registro.txt`. |
| «No se pudo actualizar: la firma no es nuestra» | El aviso del Hub no lo firmó nuestra llave: no se instala nada (está bien que se niegue). Vuelve a publicar con `node kindle/ota/empacar.js`. |
| Quiero quitarla | KUAL → Pantalla Spacio → No arrancar sola → Apagar, y borra la carpeta `extensions/pantalla-spacio`. |
