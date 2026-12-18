# Tareas (rebanadas verticales)

- [x] **T1 · La función única y la reserva de cupo para huéspedes** — `cupoDonde_` + `CUPO_TAREAS_` (cupodonde.js); `cupoPermite_` siempre le
  pregunta; desde el 94 % `cupoReservaFrena_` (con `cupoHuespedesFrena_`) para lo de fondo, lo pedido y el Modo inicio; la
  voz, el chat, Epi, Hola y la limpieza siguen; el respaldo de la bandeja corre la mitad de seguido. Prueba: `.github/cupo-donde.js`.
- [x] **T2 · Subir a KV por GitHub** — `.github/cupo_kv.py`, «Publicar páginas» y «Publicar web apps»; el Hub dice dónde y
  solo anota. GitHub cuenta como listo solo tras una subida buena (2 h); los fallos vuelven a Google y, a los 2 seguidos,
  avisan a Juan. Requiere el secreto `CLOUDFLARE_KV_TOKEN` en GitHub (solo en el paso que lo usa).
- [x] **T3 · Aviso a Juan** — `cupo_huespedes` en la isla (nivel 2), uno al día, solo con la reserva en peligro, desde
  `cupoAvisarSiToca_`; «Uso» y cupo_top dicen cuánto dura la reserva a este ritmo.
- [x] **T4 · Medir promesas** — cada parte de promesasRevisar_ con su nombre en «Uso».
- [ ] **T5 · Lo que diga la medición de promesas** — con una semana de datos por parte, bajar la que gasta (p. ej. no
  releer una conversación que no cambió). Niebla: cuánto puede esperar el escalamiento de una promesa (pregunta a Juan).
- [ ] **T6 · Respaldo de la bandeja en GitHub** — sincronizarInbox_ (1 293) con la llave de Hospitable en GitHub o en el
  trabajo de Cloud Run (cloud-run-hospitable.yml, ya existe). Niebla: dónde vive la llave de Hospitable.
- [ ] **T7 · Hola frena con el nivel del Hub** (otro PR, repo de Hola) — el Hub ya le manda `{ nivel, pct, reserva_huespedes }`
  en cada lectura `__cupo` (cada hora); Hola lo guarda y, con `reserva_huespedes`, para lo suyo de fondo. Hola es la app que
  más gasta después del Hub (2 219 al día). Hasta entonces la reserva no está garantizada.
