# 027 · El tecleo de la voz local solo suena cuando trabaja
**Estado:** vigente
**Fecha:** 10-dic-2026 · **Quién decidió:** Juan («no hay ningún typing hasta que empiece a procesar o a trabajar», como
ElevenLabs; pedido pc1796896320031); el diseño, Claude (técnica)

## Contexto
El 24-nov-2026 el tecleo volvió a la voz local porque a Juan «el tap tap sí me gustaba; me preocupa no saber si Alma está
trabajando». Pero sonaba en cada turno desde 0,8 s después de que Juan callaba, aunque fuera solo plática (la respuesta rápida
tarda 1-3 s). En ElevenLabs el tecleo solo suena cuando el agente llama una herramienta.

## Decisión
El tecleo de la voz local suena solo cuando trabaja de verdad (la secretaria, después del puente «Claro, ya lo hago.») o, si no
se sabe, cuando la respuesta tarda más de 3 s. Nunca en la plática normal. No quitarlo del todo ni volverlo a cada turno.
Las frases de espera (4 s / 8 s / 12 s) y el interruptor de Ajustes no cambian.

## Dónde vive
- `apps-script/vozfluida.js`

En alma-app: la regla del tecleo (VozFluidaReglas, tecleoSinSaber) y ClaudioLocal (trabajando).

## Por qué
Se oye natural en la plática y sigue avisando que Alma trabaja cuando la espera es larga.

## Lo que no se toca
- No bajes el umbral de 3 s por debajo de lo que tarda la respuesta rápida: volvería el tap tap en cada turno.
