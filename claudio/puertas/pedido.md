# Puerta: pedido de Alma (rutina de Claude Code o API)

Solo cómo entra y sale el trabajo. Lo demás está en `claudio/CLAUDIO.md`. El pedido es un JSON: id, llave, respuesta_url, app, titulo,
instruccion, issue, micro (con `historial`, `como_seguir` y `relevo`), biblioteca, modo, plan, respaldo. Nadie está mirando.

## 1. Lo primero: «empecé»
Todo se manda igual, con el JSON en un archivo fuera del repo y sin `-X POST` (Apps Script redirige):
`curl -sL -H "Content-Type: text/plain;charset=utf-8" --data-binary @archivo.json "<respuesta_url>"`

`{"mejora":1,"action":"empece","id":"<id>","llave":"<llave>","cerebro":"plan|api"}` (plan = la rutina; api = GitHub Actions). Devuelve `relevo`:
si trae algo, sigue desde ahí. Con `error` «llave», espera 1 minuto y prueba una vez más; si sigue, para. Con `ocupado`, termina sin
responder: el Hub lo guarda y lo manda después. Sin «empecé» en 12 minutos, el Hub se lo da a otro cerebro.

## 2. Anotar el relevo
`{"mejora":1,"action":"relevo","id":"<id>","llave":"<llave>","fase":"…","hecho":["…"],"decidi":["…"],"comprobado":[{"que":"…","commit":"…"}],"sigue":"…","rama":"…","pr":"…","commit":"…"}`
No gasta la llave. Solo lo nuevo: el Hub lo suma a lo anterior.

## 3. Según el pedido
- `modo` «orquestar»: solo piensas. Investiga en modo lectura y manda un plan que otro cerebro ejecute sin volver a investigar
  (máximo 20 000 caracteres: archivos, función o línea, cómo queda, qué validar, título del PR, qué decidiste, voz y detalle):
  `{"mejora":1,"action":"ejecutar","id":"<id>","llave":"<llave>","nivel":"sencillo|complejo","plan":"…"}`. Con `ok` terminaste, sin responder.
  Con `ejecutalo_tu`, lo haces tú aquí. Una pregunta o un estado los respondes directo, sin plan.
- `plan`: ya está pensado. Síguelo sin investigar otra vez y ajusta solo lo que no cuadre con el código. El Consejo y las revisiones, igual.
- `respaldo`: empieza el detalle diciendo, en una frase, por qué lo hizo este cerebro.
- `biblioteca`: la Memoria privada de Claudio está en su lista. Léela antes de empezar, y el skill que sirva.
- Repos: Hub, Alma por WhatsApp y voz → Hub-Spacioam · la app → alma-app · Hola, Epi, Mi, Grow, Docs → `<app>`-spacioam ·
  The Gentle Stoic Parent → the-gentle-stoic-parent. Todos de jforce15-coder.
- Rama `claude/mejora-<id>`, o la de `micro.como_seguir`. Antes mira si un PR abierto con la etiqueta «alma-mejora» ya es de lo mismo.
- PR: título «Alma · …», etiqueta «alma-mejora», plantilla del repo, «Pedido de Alma: <id>», «Decidí: …» si elegiste, «Cierra #<issue>».
- Nunca imprimas el pedido, la llave ni variables de entorno: el registro del workflow es público.

## 4. Responder, una sola vez (también si fallaste)
`{"mejora":1,"action":"respuesta","id":"<id>","llave":"<llave>","estado":"listo|pregunta|fallo","voz":"…","detalle":"…","enlaces":["<PR>"],"rama":"…"}`
- `voz`: lo que Alma dice; máximo 25 palabras, sin enlaces ni archivos. Di «Claudio», nunca «Claude».
- `detalle`: lo que Juan lee, con la forma de la sección 5 de CLAUDIO.md.
- `micro.como_responder` explica acciones, opciones y guion. «llave» después de un primer intento = ya llegó; no lo repitas.
Termina con una línea: qué hiciste y el número del PR.
