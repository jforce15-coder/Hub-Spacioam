# Workers de Cloudflare (copia fiel de lo publicado)

Lo que corre en Cloudflare tiene que estar igual aquí (Juan, 30-nov-2026: «tener siempre el mismo archivo en GitHub y en Cloudflare»).
Ninguno lleva llaves: el token de Cloudflare nunca va al repo.

| Worker | Código en el repo | Qué hace |
|---|---|---|
| `hub-spacioam` | `infra/cloudflare/hub-spacioam-kv.js` | Sirve hub.spacioam.com desde KV (namespace hub-paginas, prefijo de versión `V`). También arma `/robots.txt` y la senda `/senda/` del **Laberinto de las 3 llaves** (Decisión 187). Una página con su propia política de seguridad (como `alma/wearables.html`, Decisión 236) sale con `no-transform`, para que Cloudflare Web Analytics no le meta su baliza (Hub #2331). Las páginas son los archivos de este repo (index.html, alma/, js/…) más lo generado: `arte/` (kindle/arte/preparar.py), `kindle/ota/` (kindle/ota/empacar.js) y `descargas/`. |
| `kindle-pantalla` | `kindle/worker/pantalla-puente.js` | El puente del Kindle (pantallas, acciones con boleto, Lectura, portadas, fotos). |
| `alma-puente` | `infra/cloudflare/alma-puente.js` | Reenvía al Hub los pedidos de voz (`?voz=`). |
| `meta-puerta` | `infra/cloudflare/meta-puerta.js` (sin bindings ni secretos) | La **Puerta de los mensajes de Meta** (Decisión 186), en `https://meta-puerta.jforce15.workers.dev`: Meta manda aquí los webhooks de WhatsApp, Instagram y Messenger; el Worker pasa al Hub el cuerpo exacto y la firma `X-Hub-Signature-256`, y el Hub la comprueba con `META_APP_SECRET` (`apps-script/metapuerta.js`). |
| `los4-puerta` | `infra/cloudflare/los4-puerta.js` (sin bindings ni secretos) · **todavía sin publicar** | La **Puerta de Los 4** (Decisión 218): el único sitio que puede abrir la sesión de Claude Code de Los 4. Solo pasa al Hub `cuatro_sigue`, `cuatro_usar` y `cuatro_devolver`; la dirección del Hub es fija. Su dirección va en Ajustes › Llaves (`CUATRO_RUTINA_PUERTA`); sin ella Los 4 piensan por la API (`docs/infra/rutina-los-4.md`). |
| `vigia-alma` | `infra/cloudflare/vigia-alma.js` | El **Vigía de ALMA** (30-nov-2026): cada 10 min (Cron Trigger) pregunta `{"salud":1}` al Hub. ALMA caída → correo desde el Vigía · correo (`vigia-correo/`, Apps Script aparte); reloj detenido → WhatsApp de ALMA (robot `vigia_avisar`). Un aviso por caída y uno al volver. Estado en el KV del Kindle con la clave `vigia:estado`; `GET /estado` sin datos personales. |
| `hola-spacioam`, `epi-spacioam`, `mi-spacioam`, `grow-spacioam`, `docs-spacioam` | `infra/cloudflare/web-app-kv.js` (bindings `P` = KV hub-paginas, `V` = el prefijo de su app: `hola1`, `epi1`, `mi1`, `grow1`, `docs1`) | Las web apps, servidas desde KV. El Hub las publica solas en cada unión a main del repo de cada una (`apps-script/publicarweb.js`, Decisión 023). |
| `alma-entrega` | `infra/cloudflare/alma-entrega.js` (binding `K` = KV `alma-entrega`, sin secretos) | Entrega una **versión especial** de Alma a un solo iPhone: recibe su identificador, el robot de alma-app sube ahí la app firmada con su pase de GitHub y se instala desde un enlace privado que se vence. Los enlaces los crea y borra la sesión de Claude. |
| `kindle-firma` | `infra/cloudflare/kindle-firma.js` (bindings `P` = KV hub-paginas, `V` = `h1`; secreto `FIRMA`: la llave privada de la **Actualización automática (Kindle)**, solo en Cloudflare) | Firma y publica la versión nueva del tablero del Kindle cuando main la trae. Solo `POST /publicar`, sin datos: baja todo del commit de main que da GitHub y nunca firma una versión igual o menor (Decisión 004). Lo llama el Hub (`apps-script/publicarkindle.js`). |

Al cambiar un Worker o una página publicada, sube el mismo cambio aquí en el mismo PR.

**Si KV no responde** (Decisión 273), `hub-spacioam` y las web apps sacan el archivo de GitHub; lo leído queda 60 s en la memoria del
borde y, si todo falla, sale «Volvemos en un momento». Prueba: `node .github/hub-sin-kv.mjs`.

## Vigía de ALMA (`vigia-alma`)

- **Bindings y secretos** (nunca en el repo): `KV` = el namespace del Kindle (`2504d8b5b65a417698fb32e1a2051453`, clave
  `vigia:estado`); secretos `ROBOT_TOKEN` (la llave del robot del Hub), `VIGIA_LLAVE` (la llave del Vigía · correo; en el
  repo solo su huella SHA-256) y `VIGIA_CORREO_URL` (el `/exec` del Vigía · correo).
- **Horario**: `*/10 * * * *` (PUT `workers/scripts/vigia-alma/schedules`).
- **Escrituras al KV**: solo cuando cambia algo y, sin cambios, cada 30 min (~50 al día).
- **El destinatario del correo** no pasa por el Worker: el Hub se lo manda al Vigía · correo una vez al día (`apps-script/vigia.js`).
- **GitHub de respaldo**: `.github/workflows/vigia-alma.yml` lee `GET /estado` y no vigila si el Worker revisó en la última
  hora (variable `VIGIA_GITHUB`: `siempre` o `nunca` para forzarlo).
- Prueba con dobles: `node .github/vigia-alma.js`.
