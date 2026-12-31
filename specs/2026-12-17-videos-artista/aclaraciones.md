# Aclaraciones: videos-artista
| Rama | Tinta o niebla | Respuesta | Fuente o fecha del sí de Juan |
|---|---|---|---|
| Para quién | tinta | Los perfiles de música de artistas (Perfil de oficio de Música, Jam Studio) | Juan, 17-dic-2026 |
| Concepto → narrar escenas | tinta | El artista cuenta la idea y narra cada escena | Juan, 17-dic-2026 |
| Grabarse o avatar | tinta | Las dos, por escena | Juan, 17-dic-2026 |
| Editor | tinta | El de Moments y el Modo creador («es una mezcla») | Juan, 17-dic-2026 |
| Cómo entra el artista | tinta | **A · Del perfil al estudio** (banco «Videos de artista»): un botón grande abajo del perfil, «Crea tu video», abre un estudio por pasos (Concepto, Narra, Tablero, Graba o avatar, Mundo, Edita, Publica). Reemplaza a la primera elección, B · Tablero primero | Juan, 25-dic-2026, en Pruebas (volvió a votar: A; el 17-dic-2026 había elegido B) |
| Motor del Mundo con IA | tinta | Wan 2.2 (VACE), intercambiable a IA local | Juan, 17-dic-2026 |
| Quién paga | tinta | El primer video lo paga Spacio AM; después, los **Créditos** del usuario | Juan, 17-dic-2026 |
| Cómo se crea el avatar | tinta | De 10 a 15 fotos propias + un video corto de consentimiento | Juan, 17-dic-2026 |
| Publicar fuera | tinta | El video es del artista: lo baja con la marca «hecho con IA» y lo publica él; Alma es solo la herramienta | Juan, 17-dic-2026 |
| Para qué es el video | tinta | El artista elige: video para redes o video musical de su canción completa | Juan, 17-dic-2026 |
| Precio de los Créditos | tinta (el porcentaje en niebla) | Costo del motor más el porcentaje de ganancia de Spacio AM | Juan, 17-dic-2026 |
| Pestaña del video en el perfil | supuesto | Portada del perfil y tarjeta en Logros, sin pestaña nueva (Decisión 088) | Claude, 17-dic-2026 |
| La narración | supuesto | Se guarda el texto, no el audio | Claude, 17-dic-2026 |
| Tope | tinta | Video para redes: 2:00 como el Modo creador. Video musical: el largo de la canción completa | Modo creador; Juan, 17-dic-2026 |
| Largo máximo del Video musical | supuesto | Hasta 4:00, con escenas de 3 a 15 s para seguir en 16 paneles (`limites` de js/creador-lapiz.js); se sube si una canción lo pide | Claudio, 23-dic-2026, al construir T1 |

## Pregunta 1 · Qué motor pone el Mundo con IA y quién lo paga
**Contexto:** el Modo creador se hizo sin servicios de pago (su R-06). Poner un mundo alrededor de una toma real es «video a
video» y solo lo hacen servicios de pago, que cobran por segundo. Cada panel se genera una vez; si al artista no le gusta, se
genera otra (por eso la columna «con repeticiones» suma la mitad más).

Precios por segundo de lista, revisados el 17-dic-2026 en páginas públicas (no en una factura nuestra; pueden cambiar):

| Motor | Qué hace bien | Precio | Video de 30 s | Video de 60 s | 60 s con repeticiones (×1,5) |
|---|---|---|---|---|---|
| Kling O1 Edit (por fal.ai) | cambia el fondo y deja a la persona | 0,168 USD/s | 5,04 USD | 10,08 USD | ~15 USD |
| Runway Aleph 2 (API de Runway) | la mejor calidad para cambiar el entorno de una toma | 0,28 USD/s (28 créditos) | 8,40 USD | 16,80 USD | ~25 USD |
| Luma Ray 3.2 Modify Video | el más barato; las cifras públicas no coinciden entre sí | ~0,08 USD/s (revendedor) | ~2,40 USD | ~4,80 USD | ~7 USD |
| (Avatar) HeyGen Avatar IV | la persona hablando o cantando con su avatar | 3–4 USD/min | 1,50–2 USD | 3–4 USD | — |
| (Avatar) Veo 3.1 Fast 1080p | una escena del avatar desde su foto | 0,12 USD/s | 3,60 USD | 7,20 USD | ~11 USD |

Opciones:
- **A · Créditos por plan (recomendada):** el Hub usa Kling O1 Edit por una sola acción (se puede cambiar de motor sin tocar
  la app). El primer video de 30 s de cada artista lo paga Spacio AM (~5 USD); después, el artista compra créditos (p. ej.
  un video de 60 s a un precio que cubra los ~15 USD con repeticiones). Tope por mes.
- B · Lo paga Spacio AM con tope: gratis para el artista, N videos al mes; el gasto crece con cada artista.
- C · Lo paga el artista con su propia cuenta del motor: nosotros no pagamos nada, pero el artista tiene que abrir una cuenta y
  poner su llave (difícil para quien empieza).

**Decisión de Juan (17-dic-2026), el motor:** «deberíamos de optar por Wan 2, que es más barato que Kling. Y inclusive deberíamos
de poder hacerlo con IA local eventualmente». El Mundo con IA usa **Wan 2.2** (abierto, de Alibaba), con VACE para cambiar el
entorno y dejar a la persona. Precios de lista en fal.ai el 17-dic-2026 (no de una factura nuestra): Wan 2.2 VACE a 720p 0,10 USD/s
(30 s ≈ 3 USD; 60 s ≈ 6 USD; ~9 USD con repeticiones) y Wan 2.2 video a video a 720p 0,08 USD/s (30 s ≈ 2,40 USD). Como sus pesos
son abiertos, la misma acción `video_mundo` podrá pasar después a un equipo propio (IA local) sin tocar la app: el motor es una
llave de configuración, nunca un nombre fijo en el código.
**Decisión de Juan (17-dic-2026), quién paga:** «Sí, pagamos el primero y luego va con créditos del usuario… cada usuario tiene tokens
o créditos que puede usar para este tipo de trabajos». El primer video de 30 s de cada artista lo paga Spacio AM (~3 USD con
Wan 2.2); después, cada generación descuenta de los **Créditos** del usuario: un saldo por persona que sirve para todos los
trabajos de IA que cuestan (no solo videos). Hoy no existe ese saldo en el Hub: nace como rebanada propia (T0) antes de T4.
Sigue en niebla, y se pregunta al construir T0: cuántos créditos vale un segundo de video, cómo se recargan y si hay tope al mes.

## Pregunta 2 · Cómo se crea el avatar
**Contexto:** un avatar es la cara y el cuerpo de una persona hechos por IA. Mal cuidado, alguien podría hacer el avatar de otra
persona. Afecta lo que el artista ve al empezar y lo que se guarda de él.

- **A · Fotos propias + un video corto de consentimiento (recomendada):** de 10 a 15 fotos suyas y un video de 5 s donde dice
  en voz alta una frase que le damos («Soy yo y acepto mi avatar en Alma»). Solo de sí mismo, privado, se borra cuando quiera.
- B · Solo fotos: más rápido, pero no hay forma de saber que es él.
- C · Sin avatar al inicio: el primer corte es solo «Tú» (grabarse); el avatar llega en otra rebanada.

**Decisión de Juan (17-dic-2026), el avatar:** «Sí, usamos fotos y video de consentimiento para el avatar». Opción A: de 10 a 15
fotos suyas y un video de 5 s donde dice la frase de consentimiento; solo de sí mismo, privado y se borra cuando quiera. El mismo
cuidado sirve para la Foto que habla de Clubs.

## Pregunta 3 · Si el video sale a redes o solo vive en el perfil
**Contexto:** publicar fuera multiplica el alcance, pero pide marcar el video como hecho con IA, revisar la música y cuidar la
imagen de quien sale. Lo social de Alma vive en Clubs.

- **A · Perfil + bajar el video con la marca «hecho con IA» (recomendada):** el artista lo sube él mismo a sus redes. Más
  adelante, compartir en un club por la Puerta a Clubs.
- B · Solo en el perfil: nada sale de Alma.
- C · Publicar directo a TikTok, Instagram y YouTube desde Alma: pide conectar sus cuentas y la revisión de cada red.

**Decisión de Juan (17-dic-2026), de quién es el video:** «Los videos que el artista cree serán de él. Nosotros solo seremos la
herramienta. El artista los creará, nosotros cobraremos tokens con nuestro porcentaje de ganancia y el artista se queda con el
archivo. Puede decidir si hacer videos para redes sociales o si hacer videos musicales de su canción completa.» Opción A: el
video vive en su perfil y lo baja con la marca «hecho con IA» para publicarlo donde quiera; Alma no publica en sus redes. Cada
generación se cobra en **Créditos** al costo del motor más el porcentaje de ganancia (el porcentaje se pregunta al construir
T0). Al empezar, el artista elige **Video para redes** (vertical, hasta 2:00) o **Video musical** (la canción completa; con Wan 2.2
a 0,10 USD/s una canción de 3:30 cuesta ~21 USD de motor antes de repeticiones, así que el estudio muestra el precio en Créditos
antes de generar).
