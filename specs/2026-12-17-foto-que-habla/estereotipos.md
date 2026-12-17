# Los 20 estereotipos de foto de perfil
Lo que la gente pone como foto de perfil (de lo más común a lo menos), qué encuentra la **Lectura de la foto** con Apple Vision
en el teléfono y qué hace la **Foto que habla**:
- **Habla:** se mueven los labios y parpadea.
- **Parcial:** sin labios (no hay boca a la vista); parpadea y se mueve suave con la voz.
- **Por defecto:** los ojos de Alma hablando, con su Expresión.

| # | Estereotipo | Rostro | Figura humana | Ojos | Boca | Manos | Resultado |
|---|---|---|---|---|---|---|---|
| 1 | Selfie de frente, cara cerca | sí | sí | sí | sí | a veces | Habla |
| 2 | Retrato de frente con fondo liso (foto profesional, CV) | sí | sí | sí | sí | no | Habla |
| 3 | Tres cuartos (cara un poco girada) | sí, giro < 45° | sí | sí | sí | no | Habla (la boca sigue el giro) |
| 4 | De perfil, de lado | sí, giro ≥ 45° | sí | uno | de lado | no | Parcial |
| 5 | Con lentes de sol | sí | sí | no | sí | no | Habla, sin parpadeo |
| 6 | Boca tapada (cubrebocas, mano, micrófono, taza, instrumento de viento) | sí | sí | sí | no | a veces | Parcial |
| 7 | Medio cuerpo (de la cintura para arriba) | sí | sí | sí | sí | a veces | Habla, con la foto recortada a la cara |
| 8 | Cuerpo entero o de lejos (viaje, montaña, escenario) | chico | sí | si la cara mide 64 px o más | igual | a veces | Habla si la cara alcanza; si no, Por defecto |
| 9 | De espaldas o silueta a contraluz | no | sí | no | no | a veces | Por defecto |
| 10 | En grupo o en pareja | varios | sí | sí | sí | a veces | Habla solo la cara que la persona marca «soy yo»; sin marcar, Por defecto |
| 11 | Con un bebé o un niño | varios | sí | sí | sí | a veces | Solo la cara marcada «soy yo» (nunca la del niño); sin marcar, Por defecto |
| 12 | Con su mascota | sí + animal | sí | sí | sí | a veces | Habla la persona; la mascota quieta |
| 13 | Solo la mascota | no (animal) | no | — | — | no | Por defecto |
| 14 | Foto artística (blanco y negro, filtro fuerte, desenfoque, sombra en la cara) | sí | sí | sí | sí | a veces | Habla si la calidad de la cara pasa el mínimo; si no, Parcial |
| 15 | Cara recortada (solo los ojos o media cara, muy de cerca) | parcial | no | sí | no o cortada | no | Parcial |
| 16 | Manos o un detalle del cuerpo (manos en un instrumento, un tatuaje, los pies) | no | parcial | no | no | sí | Por defecto |
| 17 | Dibujo, caricatura, Memoji o avatar | a veces | a veces | a veces | a veces | no | Habla si encuentra la boca (es su avatar); si no, Por defecto |
| 18 | Logo, marca o letras (negocio) | no | no | no | no | no | Por defecto (el logo se queda en su perfil) |
| 19 | Paisaje, objeto, comida o arte abstracto | no | no | no | no | no | Por defecto |
| 20 | Sin foto | — | — | — | — | — | Por defecto |

**Cómo se decide (una sola función, `FotoHablaReglas.clasificar`, con su prueba):**
1. Sin rostro humano → Por defecto (cubre 9, 13, 16, 18, 19 y 20).
2. Varios rostros → solo el que la persona marcó «soy yo»; sin marca → Por defecto (10, 11). Una sola vez, al poner la foto.
3. Cara de menos de 64 px en la foto original o calidad baja → Por defecto o Parcial (8, 14).
4. Sin boca a la vista (tapada, de lado, recortada) → Parcial (4, 6, 15).
5. Con boca → Habla; sin ojos a la vista (lentes de sol) → Habla sin parpadeo (5).
Lo que se guarda de la lectura son datos (el tipo y los puntos de la boca y los ojos, entre 0 y 1), nunca una copia de la cara
en otro lugar. La lectura se hace una vez, al poner la foto, y se repite solo si la foto cambia.
