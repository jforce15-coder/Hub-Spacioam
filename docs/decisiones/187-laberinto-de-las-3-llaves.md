# 187 · El laberinto de las 3 llaves: la defensa contra copias y agentes
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué: la opción A, el laberinto de Cloudflare más una trampa y robots.txt propios) · Claude (técnica: cómo)

## Contexto
hub.spacioam.com no tenía ninguna defensa contra los robots que copian páginas ni contra los agentes de IA: ni robots.txt ni avisos.
Se le dieron a Juan tres opciones (A: el laberinto de Cloudflare + una trampa y robots.txt propios; B: un laberinto propio con las 3
llaves de acceso; C: solo robots.txt). Eligió la A.

## Decisión
Tres llaves, de la más amable a la más dura, en el Worker `hub-spacioam` (`infra/cloudflare/hub-spacioam-kv.js`):
- **Llave 1 · el aviso.** `/robots.txt` lo arma el Worker: los robots de IA conocidos (`IA_ROBOTS`) no entran a nada, y para todos
  `Content-Signal: search=no, ai-input=no, ai-train=no`. Cada respuesta lleva `X-Robots-Tag: noai, noimageai`.
- **Llave 2 · la senda.** `/senda/` está prohibida en robots.txt y solo la enlaza un enlace oculto en `404.html` (que una persona no
  ve ni alcanza con el teclado). Quien entra ignoró el aviso y recibe páginas de relleno: palabras sueltas, nada real, sin leer KV,
  la misma página para la misma dirección, con `noindex`. **Tiene fondo**: 5 niveles de 3 enlaces (364 páginas); así un robot no gasta
  el cupo diario del plan gratis de Cloudflare (Juan: Cloudflare de pago, ahora no).
- **Llave 3 · el AI Labyrinth de Cloudflare.** Es gratis y es de Cloudflare: le muestra un laberinto de páginas falsas a los robots que
  ignoran las reglas. Lo prende Juan en el panel (spacioam.com › Seguridad › Bots: «AI Labyrinth» y «Bloquear robots de IA»): la llave
  de Cloudflare de las sesiones no tiene permiso sobre los bots, y así se queda.

## Por qué
La llave 1 basta para los robots que obedecen (casi todos los grandes). Los que no obedecen se gastan en la senda sin tocar nada de
verdad, y Cloudflare atrapa al resto con su laberinto, que corre fuera del Worker y no cuenta en su cupo. El código del Hub ya es
público en GitHub: esto protege las páginas publicadas y sus datos, no el código. Las web apps (Hola, Epi, Mi, Grow, Docs) se suman
después con lo mismo en `web-app-kv.js`, cuando esta se vea funcionar.

## Lo que no se toca
- No se borra la senda ni se le quita el fondo: sin fondo, un robot gasta el cupo diario del Worker y el Hub se cae.
- No se prohíbe en robots.txt nada que usen las vistas previas de enlaces ni la app.

## Dónde vive
- `infra/cloudflare/hub-spacioam-kv.js`: robots.txt, la lista de robots de IA y las páginas de la senda.
- `404.html`: el enlace oculto a la senda.
- `.github/hub-kv.mjs`: la prueba con dobles.

Las páginas de verdad se sirven igual (lo revisa la prueba con dobles, también la senda y su fondo). Los bots de prueba, la app
del iPhone y las vistas previas de enlaces no pasan por la senda y no se tocan.
