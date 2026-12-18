# Hechos: qué gasta el cupo de Google (18-dic-2026 ~11:00, robot cupo_top)

- **Qué cuota es**: llamadas a internet de Apps Script (UrlFetch por día). La comparten todos los Apps Script de la cuenta
  (Hub, Hola, Epi, Grow, Docs, Mi y el login). No es el tiempo de activadores ni Gmail.
- **Límite**: 21 249 (aprendido en el corte del 18-nov; `CUPO_DIA` dice 100 000 pero Google cortó antes). Último corte: 18-nov.
- **Últimas 24 h**: 14 697 llamadas = 69,2 %. Ritmo de hoy: ~450 por hora.

## Por canal (24 h)
Huéspedes 6 525 · App Hola 2 219 · Chat de Alma 1 480 · Voz 1 373 · Modo inicio 1 019 · Otros 716 · App Epi 549 ·
Mejoras y fondo 312 · Epi 176 · Otras apps 135 · Login 111 · App Mi 58 · IA 9 · WhatsApp 7 · Cerebro 5 · Hola 3.

## Las 10 funciones que más gastan (24 h)
| # | Función | Canal | Llamadas | Qué es |
|---|---|---|---|---|
| 1 | promesasRevisar_ | Huéspedes | 2 880 | promesas: escalar a Juan, repaso, una por mensaje (corre en la cola cada minuto) |
| 2 | sincronizarInbox_ | Huéspedes | 1 293 | respaldo de la bandeja si un webhook no llegó |
| 3 | publicarKv_ | Chat de Alma / Otros | 994 | subir páginas a Cloudflare KV (una llamada por archivo) |
| 4 | webhook Hospitable | Huéspedes | 780 | mensajes que entran: responder a huéspedes |
| 5 | procesarColaNucleo_ | Huéspedes | 768 | la cola: responder a huéspedes |
| 6 | vozChicoSiToca_ | Voz | 702 | el paquete del Hub chico de la voz |
| 7 | hub · notificaciones | Modo inicio | 515 | la app pregunta por avisos |
| 8 | pubSoloRevisar_ | Chat de Alma | 401 | ¿cambió una app? + subir web apps a KV |
| 9 | hub · pendientes | Modo inicio | 380 | la app pregunta por Pendientes |
| 10 | hub · vozWeb | Voz | 333 | la voz en la app |

Responder a huéspedes de verdad (webhook + cola + responder + reservaInfo) es ~2 000 al día (~9 % del límite).

## Lo que se movió en este PR
- Subir a KV (3 y la parte de web apps de 8): ~1 000–1 300 al día pasan a GitHub cuando el cupo va en 40 % o más.
- «promesasRevisar_» ahora cuenta cada parte con su nombre: la próxima medición dice cuál es (escalar, repaso o una por mensaje).

## Lo que no se puede mover desde el Hub
- App Hola (2 219) es otra app de la cuenta: cuenta en el mismo cupo pero el Hub no la controla.
- sincronizarInbox_ es respaldo de mensajes de huéspedes: queda en Google (clase huespedes).
