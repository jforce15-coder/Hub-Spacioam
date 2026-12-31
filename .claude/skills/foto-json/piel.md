# Receta de piel · una sola, para todo lo que lleva gente

Juan, 30-dic-2026: «usamos el mismo aprendizaje que ya tenemos, no reaprendemos». Lo que se aprende de piel, poros y luz
vive aquí y lo usan las tres salidas: las **fotos** (`/foto-json`), los **videos** con personas (`/estudio` y los clips
generados) y el **motor propio** (el modelo 3D en vivo). Si una salida aprende algo nuevo, se escribe aquí, no en su rincón.

## 1. La luz (primero la luz; la piel solo se ve con ella)
- Principal suave, 5600 K, a 45° y un poco arriba. Relleno cálido de rebote, a la mitad de fuerza o menos.
- Contra fría detrás, que separa del fondo. Ambiente cálido, 2700 K, muy bajo.
- Al aire libre: sol de día, de lado; nunca plano de frente.

## 2. La piel tiene tres capas
1. **Arriba (epidermis):** poros, vello fino, líneas, pecas, lunares. El relieve va en la forma, no pintado en el color.
2. **En medio (dermis):** la luz entra y sale teñida de rojo. Se nota en orejas, nariz y dedos a contraluz.
3. **Encima (grasa):** un brillo fino y otro ancho. Frente, nariz y pómulos brillan; mejilla y cuello, menos.

## 3. Cuatro cosas que se ponen a mano
Variación de tono (más rojo en nariz, mejillas y nudillos) · reflejo de grasa por zona · profundidad del poro (más en
nariz y mejilla) · microsombras que caen dentro de poros y arrugas.

## 4. Cláusulas para un prompt (en inglés; van en `realism` y en `avoid`)
- `realism`: `visible pores and fine skin texture, natural oily sheen on forehead, nose and cheekbones, uneven skin tone
  with redness on nose and cheeks, fine lines, peach fuzz, individual beard and eyebrow hairs, tiny imperfections kept`
- `avoid`: `skin smoothing, airbrushing, beauty filter, plastic or waxy skin, CGI look`
- En video se suma: `fine lines move with the expression`.

## 5. La prueba de 6 puntos (6 de 6 o no se entrega)
Mirando la imagen al 100 %, o tres cuadros del video:
1. Se ven los poros. 2. Los brillos no parecen plástico. 3. La grasa está donde va. 4. El tono varía por zona.
5. La luz cambia con el ángulo de la cara. 6. Hay imperfecciones a propósito.
La que falla se repite cambiando una sola cosa.

## 6. Quién la usa
| Salida | Dónde entra |
|---|---|
| Foto con gente | `validar.js` se niega si `realism` y `avoid` no traen la receta |
| Video con gente | el `arte` de la escena o el prompt del clip llevan las cláusulas del punto 4 |
| Motor propio | las capas del punto 2 son sus materiales; la luz del punto 1, su estudio |
