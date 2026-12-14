# Spec: Alma vive en la isla
## Problema
Alma minimizada ocupa una esquina como botón roca y, en el navegador de la app, una roca flota sobre la página que Juan lee.
## Solución
Alma vive en la isla (Decisión 059) con tres tamaños de una línea: escucha, acompaña y aviso (el de siempre).
## Historias de usuario
1. Como administrador principal, al minimizar la llamada en el inicio de la app, veo a Alma pequeñita en la isla, escuchando, y tocarla la trae de vuelta grande.
2. Como administrador principal, al leer cualquier página en el navegador de la app (noticias, un libro, una tienda), Alma está en la isla, un poco más grande, con el título de la página. Las pantallas propias del Hub (la Cocina, Los 4) siguen con su roca, salvo con la llamada minimizada o la conferencia (escucha).
3. Como administrador principal, en una reunión con el modo conferencia o con la llamada minimizada mientras leo una página, Alma en la isla es del tamaño de la isla.
4. Como administrador principal, en Safari de la computadora todo queda como antes.
## Requisitos
- R-01: escucha, acompaña y aviso salen de una sola función (Hub: AlmaIslaReglas.forma; app: AlmaEnIslaReglas.forma), siempre de una línea.
- R-02: una sola roca: con Alma en la isla no se ve el botón ni la roca de la capa.
- R-03: la roca nunca encima de la isla de la cámara del iPhone.
- R-04: con «reducir movimiento», sin viaje.
