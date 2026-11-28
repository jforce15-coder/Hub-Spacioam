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

## Cómo instalar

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
| El registro dice «SSL certificate problem» | Baja `cacert.pem` de curl.se/docs/caextract.html, cópialo a `pantalla-spacio/config/` y pon `CA=/mnt/us/extensions/pantalla-spacio/config/cacert.pem`. |
| «sin wifi: se queda la última imagen» | Normal sin internet. Revisa que el modo avión esté apagado. |
| La imagen no aparece al dormir | Prueba el camino B1 (KOReader) o mándame `cache/registro.txt`. |
| Quiero quitarla | KUAL → Pantalla Spacio → No arrancar sola → Apagar, y borra la carpeta `extensions/pantalla-spacio`. |
