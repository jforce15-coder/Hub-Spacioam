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
  en el Hub), su corrida queda en rojo y hay que subirlas a mano.
- No pongas la llave de Cloudflare en GitHub ni la mandes al workflow: el Hub sube, el workflow solo avisa.

## Dónde vive
- `infra/cloudflare/hub-spacioam-kv.js`
- `apps-script/publicarkv.js`
- `.github/workflows/publicar-paginas.yml`
