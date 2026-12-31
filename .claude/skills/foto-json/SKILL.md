---
name: foto-json
description: Úsalo antes de generar cualquier foto con IA (Google por el Hub, ElevenLabs o Higgsfield) - personas, negocios, apartamentos, producto, portada de una página o de un anuncio - y cuando Juan pida un prompt en JSON o diga que una imagen «se ve falsa» o «se ve de IA». Convierte la idea en un prompt JSON con cámara, lente, ángulo, luz y descripción visual, lo revisa Marketing del Consejo y se valida antes de gastar. No para gráficos, logos ni ilustraciones.
---

# Foto JSON · la foto se dirige, no se describe

El método (idea → campos → valores por defecto → validar) está adaptado de **sinancan34/nano-banana-json-prompt** (MIT, © 2026
Sinan Can; texto en `LICENSE`). Los campos y el validador son nuestros.

## Pasos
1. **Para qué es.** Qué página, qué frase acompaña, qué debe sentir quien la ve. Eso decide el formato y el encuadre.
2. **Escribe el JSON** con los campos de abajo, en inglés (el modelo lo entiende mejor). Una acción concreta por foto, a medio
   hacer: nadie posa ni mira a la cámara, salvo que sea un retrato.
3. **Marketing lo revisa.** Lanza `consejo-miembro` con la ficha `marketing` de `consejo/miembros.json`: que venda, que no sea
   cliché, que la gente se reconozca. Una serie se revisa entera, no foto por foto.
4. **Valida:** `node .claude/skills/foto-json/validar.js <archivo.json>`. No se genera nada con un error. Con gente, el
   validador exige la **Receta de piel** (`piel.md`, punto 4): es la misma de los videos y del motor propio.
5. **Genera** por la puerta única: robot `generar_imagen` con `texto` = el JSON en una línea (tope 4,000 letras), `aspecto`,
   `tamano` y `para`. Gastar pide el sí de Juan, con un tope.
6. **Mira cada foto** a tamaño completo: manos, dientes, ojos, texto inventado, objetos dobles o fundidos (las tabletas fallan: mejor un teléfono), paredes sucias, piel de plástico. La que falla
   se repite cambiando un solo campo. Con gente, pasa además la prueba de 6 puntos de `piel.md`. Dos fallas seguidas = cambia la escena.

## Campos
| Campo | Qué lleva |
|---|---|
| `purpose` | dónde va y qué debe sentir quien la ve |
| `photo_type` | «candid editorial documentary photograph» o el que toque |
| `camera` | `body`, `lens`, `aperture`, `shutter`, `iso`: que combinen entre sí y con la luz |
| `composition` | `angle` (altura y lado), `framing`, `distance`, `focus`, `negative_space` |
| `people[]` | `role`, `age`, `skin`, `face`, `hair`, `clothing`, `action`, `gaze` |
| `scene` | `place`, `details` (de 3 a 5 objetos con uso), `imperfection` (algo real: harina, un rayón) |
| `light` | `source`, `direction`, `quality`, `time` |
| `color` | paleta y, si es de una marca, su acento en **un solo** objeto que tenga sentido ahí |
| `realism` | con gente, las cláusulas de `piel.md`; además asimetría, arrugas de ropa, grano |
| `avoid` | texto y letreros legibles, logos, retoque de piel (cláusula de `piel.md`), sonrisa de catálogo, manos raras, fondo falso |

## Lentes y luz que sirven
- Gente trabajando en su lugar: 35 mm f/2.8 a la altura de los ojos o del pecho. Retrato: 85 mm f/2. Manos u oficio: 50 mm f/2.8
  desde arriba, a 45°. Lugar entero: 24–28 mm f/5.6, nivelado.
- La luz sale de algo que existe en la escena (puerta, ventana, bombillo). Interior con ventana: ISO 640–1600 y 1/125 a 1/250.

## Gente de Guatemala (Juan, 23-dic-2026)
Los guatemaltecos tienen muchos tonos de piel: en una serie hay mezcla, sutil, sin contrastes dramáticos y sin repetir uno solo.
Cada persona lleva su tono en palabras naturales; nunca se usa como tema de la foto. Ropa de trabajo de todos los días; el traje
típico, los volcanes y la bandera no hacen falta para que sea Guatemala. Nada de imitar a una persona real.
