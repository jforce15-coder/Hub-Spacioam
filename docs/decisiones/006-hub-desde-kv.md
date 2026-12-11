# 006 · hub.spacioam.com se sirve desde Cloudflare KV
**Estado:** vigente
**Fecha:** nov-2026 · **Quién decidió:** Juan (seguir en Cloudflare) y Claude (cómo)

## Contexto
El acceso a GitHub se cortó y el Hub tenía que seguir en línea. Se armó el Worker `hub-spacioam`, que sirve las
páginas desde KV. Cuando GitHub volvió, se quedó así: es rápido y el Kindle ya usa ese KV.

## Decisión
hub.spacioam.com lo sirve el Worker `hub-spacioam` desde el KV `hub-paginas` (prefijo de versión `V`). Las páginas son
los archivos de este repo más lo generado (`arte/`, `kindle/ota/`, `descargas/`). Después de unir un cambio que toca
páginas, se suben a KV. Desde el 6-dic-2026 lo hace solo el workflow «Publicar páginas» en cada empuje a main: le pasa
el cambio al Hub y el Hub los sube con su llave de Cloudflare (CLOUDFLARE_KV_TOKEN, Ajustes → Llaves), que nunca sale
del Hub. Así lo que unen Claudio por la API o Alma también sale en hub.spacioam.com.

## Por qué
GitHub sigue siendo la fuente; KV es lo que se sirve. Así el Hub no depende de que GitHub publique.

## Lo que no se toca
- No redirigir «/x.html» a «/x» ni «/x/index.html» a «/x/» (lo hacía hasta el 2-dic-2026): la app del iPhone compara la
  ruta exacta de su inicio («/alma/inicio.html»), Health y Creator, y con la redirección abría el inicio como una página
  más, con la barra de dirección y la pantalla «Conectando…» al llamar (Juan, 2-dic-2026, con capturas). Las dos formas
  se sirven, como en GitHub Pages.
- No cambiar `V` sin volver a subir todas las páginas con el prefijo nuevo.
- No asumir que unir en GitHub ya publica las páginas: las sube «Publicar páginas»; si falla (sin la llave de Cloudflare
  en el Hub), su corrida queda en rojo.
- No volver a subir «lo que cambió desde `event.before`» (11-dic-2026): así, cada corrida fallida (tiempo agotado, «0 de 3»)
  dejaba sus archivos viejos para siempre (js/alma-voz.js del 5-dic y el Kindle en inglés del 9-dic). El Hub recuerda el
  último commit publicado **entero** (`PUBLICAR_KV_SHA`) y sube desde ese; no lo anota si algo falló, nunca vuelve atrás
  y no sube dos veces a la vez. El workflow reintenta una vez y manda en tandas lo que faltó
  (`.github/publicar-paginas.py`), y cada día compara byte a byte lo servido con main y sube lo que difiera
  (la comprobación; a mano: «Publicar páginas» con `comprobar`). Al comparar se quita el script que Cloudflare Web
  Analytics mete en las páginas HTML.
- KV tarda en mostrar lo subido: la API de Cloudflare puede seguir dando el valor anterior ~1–2 min después de un
  «success», y el Worker guarda cada archivo hasta 5 min (`cacheTtl: 300`). Para verificar, espera ~7 min.
- No pongas la llave de Cloudflare en GitHub ni la mandes al workflow: el Hub sube, el workflow solo avisa.

## Dónde vive
- `infra/cloudflare/hub-spacioam-kv.js`
- `apps-script/publicarkv.js`
- `.github/workflows/publicar-paginas.yml` y `.github/publicar-paginas.py`
