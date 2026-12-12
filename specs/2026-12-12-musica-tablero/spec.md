# Spec: musica-tablero
## Problema
Juan abre Tablero › Música y ve «Llega pronto». Lo que ya se hizo de música (Music Studio, Modo Director) no tiene puerta en la app, y Alma en el chat dice que no tiene Spotify.
## Solución
Música es una pantalla editorial oscura (estilo Cocina) a pantalla completa: la portada grande, la canción, el artista, dónde suena, los botones ⏮ ⏯ ⏭ de verdad y lo último que sonó. Abajo, «Hacer música» con cuatro entradas: Music Studio (página real alma/musica-estudio.html), Modo Director, Aprender y Afinar (sus pruebas). Alma en el chat lee lo que suena con la herramienta «suena» (solo escrita, nunca en la voz).
## Historias de usuario
### H1 · Ver lo que suena (P1)
Como administrador principal, en Tablero › Música veo la portada, la canción, el artista y dónde suena, y lo pauso, sigo o salto sin salir.
**Criterios:** con Spotify sonando se ve la portada; ⏯ manda pause/play por musica_control; sin nada sonando dice «Silencio» y el último aparato; si Spotify no está listo dice qué falta.
### H2 · Abrir lo que hice de música (P1)
Como administrador principal, desde Música abro Music Studio, Modo Director, Aprender y Afinar con un toque.
**Criterios:** Music Studio abre su página; las otras tres abren su prueba directo; «‹» de Music Studio vuelve a Tablero › Música.
### H3 · Music Studio que suena y graba (P1)
Como administrador principal, en Music Studio veo mis pistas (B), toco una y la veo en el estudio (C); toco el piano y suena, grabo y queda una pista, la guardo y sigue ahí al volver.
**Criterios:** en el iPhone con el interruptor de silencio puesto también suena (audio de reproducción); un aviso «Toca aquí para activar el sonido» si el sonido sigue dormido.
### H4 · Preguntarle a Alma qué suena (P2)
Como administrador principal, le escribo a Alma «qué suena» y me dice la canción y dónde.
**Criterios:** la herramienta solo lee; nunca está en la voz; a otro usuario le dice que la música es del administrador principal.
### H5 · Afinar y Aprender de verdad (P2, rebanada 2)
Como administrador principal, afino guitarra, ukelele o cromático con el micrófono y sigo rutas cortas de guitarra, piano y ukelele con una lección del día. Se decide mirando su banco A · B · C (registro pjmxkyvg0h531).
