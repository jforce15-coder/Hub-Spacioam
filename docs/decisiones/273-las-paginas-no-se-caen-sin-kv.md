# 273 · Las páginas no se caen cuando Cloudflare KV no responde
**Estado:** vigente
**Fecha:** 1-ene-2027 · **Quién decidió:** Juan

## Contexto
«No están funcionando las plataformas. Corrígelo.» El Hub y las cinco web apps se cayeron juntas con el error 1101. El plan de
Cloudflare deja leer KV 100,000 veces al día y ese día se pasó: cada lectura lanzaba un error que nadie atajaba. Casi todo el gasto
era nuestro: cada corrida de los bots de prueba leía unas 7,000 veces el sitio publicado, y hubo muchas uniones.

## Decisión
- **Memoria corta.** Cada Worker guarda lo leído 60 s en la memoria del borde: una página repetida no gasta lecturas.
- **Respaldo.** Si KV falla, el archivo sale de GitHub, que es la fuente, con los mismos tipos con que se publica y solo lo publicable.
- **Nunca un error de Cloudflare.** Si las dos fuentes fallan, sale «Volvemos en un momento», en español e inglés, y se abre sola.
- **Los bots bajan cada archivo del sitio una vez por corrida** y comparten esa copia.

## Por qué
- Hola la abre un huésped desde la puerta del edificio: ahí no puede haber una pantalla de error.
- Un respaldo sin la lista completa de tipos engaña: la portada responde, pero Epi y Docs abren vacías (pasó al probarlo). Por eso hay
  una prueba que compara las dos listas.

## Dónde vive
`infra/cloudflare/hub-spacioam-kv.js` y `infra/cloudflare/web-app-kv.js` (leer, deGithub, PAUSA), `pruebas/bots.mjs` (delSitio) y su prueba,
`.github/hub-sin-kv.mjs`.

## Lo que no se toca
- No quites el respaldo ni la memoria corta «porque KV ya responde»: el límite sigue ahí (`node .github/hub-sin-kv.mjs`).
- Un tipo nuevo va en `PUBLICAR_KV_TIPOS_` y en los dos Workers a la vez.
- Completa la [006](006-hub-desde-kv.md) y la [023](023-web-apps-desde-kv.md).
