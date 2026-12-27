# Spec: respuestas que se tocan
## Problema
Cuando Alma contesta algo con varias partes, llega un párrafo largo. Para leerlo hay que ir despacio, y para actuar hay que escribirle otra vez.
## Solución
Alma contesta con una frase corta y, debajo, lo que se toca: tarjetas, una tabla o fichas, con sus botones. Tocar una cosa abre su detalle; tocar un botón hace la acción o la deja lista para el sí de Juan.
## Prototipo
Banco de prueba con A · Tarjetas (una por cosa, botón adentro), B · Tabla (filas que se tocan, botones abajo) y C · Frase y fichas (una frase y fichas que se deslizan), con cuatro conversaciones de ejemplo y Antes · Después. Juan elige; después se construye solo lo elegido.
## Historias de usuario
### H1 · Leer de un vistazo (P1)
Como administrador principal, puedo ver en una frase y unas tarjetas lo que antes era un párrafo.
**Prueba sola:** «¿Quién llega hoy?» trae una tarjeta por llegada con su hora y su estado.
### H2 · Actuar desde la respuesta (P1)
Como administrador principal, puedo tocar «Mandar código» o «Avisar al equipo» en la misma respuesta.
**Prueba sola:** el botón deja el mensaje listo y pide mi sí; nada sale solo.
### H3 · Contestar una pregunta de Alma con un toque (P1)
Como administrador principal, cuando Alma me pregunta algo con opciones, las toco como botones y quedan marcadas.
**Prueba sola:** después de tocar una, las otras quedan apagadas.
### H4 · Ver el detalle (P2)
Como administrador principal, puedo tocar una fila o una tarjeta y ver su detalle sin salir del chat.
### H5 · Sin romper lo de antes (P2)
Como administrador principal, en una app o página que todavía no sabe pintarla, sigo viendo la respuesta como texto.
## Después de elegir (rebanadas)
1. Hub: la respuesta de Alma trae, además del texto, un bloque con lo que se toca (una sola forma para web y app).
2. Web: el chat lo pinta con el estilo elegido (`ds/chat.css`).
3. App: el chat nativo lo pinta igual (alma-app).
4. Acciones: cada botón llama a una acción que ya existe; las que escriben a alguien piden el sí.
