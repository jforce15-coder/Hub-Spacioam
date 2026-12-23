# 096 · Rust solo donde conviene, nunca una migración de todo
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan

## Contexto
Juan vio que muchos pasan sus apps a Rust por liviano y rápido, y preguntó si migrar todo para ganar velocidad y margen
para movimientos. Hechos: el Hub corre en Google Apps Script, que solo acepta JavaScript (unos 320 archivos); la app de
iPhone y iPad ya es Swift compilado, tan rápido como Rust; las animaciones las pinta la tarjeta gráfica (Core Animation,
CSS con transform y opacity), no el lenguaje. Migrar el Hub obliga a salir de Google y pagar servidores propios.

## Decisión
Juan, 17-dic-2026: «Usemos Rust únicamente donde conviene. Seamos inteligentes en eso y, cuando valga la pena, hagámoslo.
Pero también hay que ver el tema de compatibilidad y nuestra infraestructura y los servicios que utiliza.»
1. **No se migra todo.** El Hub sigue en Apps Script y la app en Swift.
2. **Rust entra pieza por pieza** cuando las tres cosas se cumplen: gana algo medible (peso, velocidad, batería), corre
   donde vive (la Mac mini, un proceso aparte, WebAssembly en una página) y no rompe un servicio que ya usamos (Google,
   Apple, GitHub, ElevenLabs).
3. **Cada pieza en Rust se propone con su medida antes y después** en el PR.

## Por qué
La lentitud que se siente viene de cuánto tarda un pedido en construirse y unirse, no de la velocidad del código. Una
reescritura frena todo lo demás meses y no hace más bonitos los movimientos.

## Lo que no se toca
- No abras PRs que reescriben el Hub o la app en otro lenguaje.
- No cambies un programa del kit de la Mac (Decisión 085) solo por estar en Rust: Freefall se queda mientras sea el único
  que habla con Claude, tiene modo de prueba y lo maneja el puente.

## Dónde vive
- `instalar/mac-ia-local/packs/02-freefall.sh`: el agente de pantalla fijado del kit de la Mac (junto a la Decisión 085).
