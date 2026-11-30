# Workers de Cloudflare (copia fiel de lo publicado)

Lo que corre en Cloudflare tiene que estar igual aquí (Juan, 30-nov-2026: «tener siempre el mismo archivo en GitHub y en Cloudflare»).
Ninguno lleva llaves: el token de Cloudflare nunca va al repo.

| Worker | Código en el repo | Qué hace |
|---|---|---|
| `hub-spacioam` | `infra/cloudflare/hub-spacioam-kv.js` | Sirve hub.spacioam.com desde KV (namespace hub-paginas, prefijo de versión `V`). Las páginas son los archivos de este repo (index.html, alma/, js/…) más lo generado: `arte/` (kindle/arte/preparar.py), `kindle/ota/` (kindle/ota/empacar.js) y `descargas/`. |
| `kindle-pantalla` | `kindle/worker/pantalla-puente.js` | El puente del Kindle (pantallas, acciones con boleto, Lectura, portadas, fotos). |
| `alma-puente` | `infra/cloudflare/alma-puente.js` | Reenvía al Hub los pedidos de voz (`?voz=`). |
| `hola-spacioam`, `epi-spacioam`, `mi-spacioam`, `grow-spacioam`, `docs-spacioam` | Cada repo de su app (archivos estáticos) | Las web apps. |

Al cambiar un Worker o una página publicada, sube el mismo cambio aquí en el mismo PR.
