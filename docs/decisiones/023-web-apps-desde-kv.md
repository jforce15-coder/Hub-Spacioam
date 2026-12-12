# 023 · Las web apps se sirven desde KV como el Hub, y el Hub las publica solo en cada unión
**Estado:** vigente
**Fecha:** 9-dic-2026 · **Quién decidió:** Juan («A», 9-dic-2026: «Cloudflare sirve Hola igual que el Hub y se publica solo cada vez que se une algo»); el diseño, Claude (técnica)

## Contexto
hola.spacioam.com (y epi, mi, grow y docs) servía archivos estáticos subidos a mano al Worker (assets) el 28-nov-2026 y nadie los volvía a subir:
lo unido después (#46 y #50 de Hola) no salía. La subida de assets de Cloudflare pide un permiso que la llave del Hub no
tiene; la llave del Hub sí escribe en KV (lo que ya usa hub.spacioam.com, Decisión 006).

## Decisión
- Cada web app tiene su Worker con el mismo código, `infra/cloudflare/web-app-kv.js`: lee el namespace **hub-paginas**
  (binding `P`) con el prefijo de su app (binding de texto `V`: `hola1`, `epi1`, `mi1`, `grow1`, `docs1`). Sirve como GitHub Pages
  (`/` → `index.html`, `/x.html` tal cual, una carpeta sin `index.html` da 404).
- El Hub publica solo: `pubWebRevisar_` (`apps-script/publicarweb.js`) corre en cada vuelta de `pubSoloRevisar_`
  (cada 30 min y al instante con el aviso `{"publicarAviso":1}`). Por cada app de `PUB_WEB_` mira el último commit de
  main; si cambió, sube a KV solo lo servido que cambió (la primera vez, todo el árbol) con `publicarKvLote_`, la misma
  función que sube las páginas del Hub. Si Cloudflare se niega, no anota el commit y la siguiente vuelta reintenta.
- Lo servido: todo menos `.github/`, `apps-script/`, `tools/`, `node_modules/`, los ocultos y lo que no tiene un tipo
  conocido (`PUBLICAR_KV_TIPOS_`).

## Por qué
Una sola función sube a KV para el Hub y para las web apps: lo que se arregle en una vale para todas (CLAUDE.md §8,
primer escalón). Reusar la llave que ya escribe en KV evita pedirle a Juan una llave nueva con más permisos. Cada app con
su prefijo impide que una pise los archivos de otra o del Hub (hay un check).

## Lo que no se toca
- No vuelvas a subir assets a mano al Worker de una web app: lo que sirve está en KV y se publica solo.
- No le pongas a una app el prefijo del Hub (`PUBLICAR_KV_V_`) ni el de otra app.
- No borres de KV lo que se borra del repo sin pensarlo: una página vieja abierta puede seguir pidiendo su archivo.
- Para volver atrás un Worker, sus versiones de assets anteriores (9-dic-2026): hola-spacioam `460e1824-b43a-4f2d-b251-2dc9127eb769`,
  epi-spacioam `0c537da2-90f4-4f6f-b954-3ee3c4c340af`, mi-spacioam `f282ab3f-ab28-4928-a5d5-f770388459bd`,
  grow-spacioam `03bc79b5-3467-418d-b62b-d9e7040e3aee`, docs-spacioam `297d468f-9e87-4499-8c61-0d818a249282`.

## Dónde vive
- `infra/cloudflare/web-app-kv.js`
- `apps-script/publicarweb.js`
- `apps-script/publicarkv.js`
- `apps-script/publicarsolo.js`
- `.github/publicar-web.js`
