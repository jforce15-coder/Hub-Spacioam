# Spec: Closet

## Problema
La persona ya tiene sus looks en fotos, pero viven en una presentación. No puede abrirlos en el teléfono, verse de cuerpo entero, cambiar una gorra sin perder el original, ni saber qué ponerse hoy. Y nadie le propone ropa nueva cuando cambia la temporada.

## Solución
**Dónde vive:** Closet es una sección propia de la app de Alma, y la rutina de la mañana la abre con «¿Qué me pongo hoy?», porque escoger ropa es un momento del día, pero ver, probar y guardar pasa a cualquier hora.

Abre en un look a pantalla completa. Se desliza para cambiar, arriba a la derecha están las Variaciones, y abajo Inventario, Mi estilo, Temporada y Tiendas. El avatar es el mismo de Health: un solo cuerpo, nunca una copia.

## Historias de usuario

### H1 · Verme con mis looks (P1)
Como administrador principal, abro Closet, me veo de pie con un look a pantalla completa y deslizo al siguiente.
**Prueba sola:** sin internet, los looks guardados pasan con inercia y sin pantalla en blanco.
**Escenarios:** 1. **Dado** un look a la vista, **cuando** deslizo a la izquierda, **entonces** pasa uno solo y muestra su nombre y su ocasión. 2. **Dado** el último, **cuando** deslizo, **entonces** la foto resiste y vuelve.

### H2 · Cambiar algo sin perder el original (P1)
Como administrador principal, toco Variaciones, pruebo una gorra y la guardo en el look o la descarto.
**Prueba sola:** guardar una variación, descartar otra, y comprobar que el original es el mismo archivo y que las dos gorras siguen en el Inventario.
**Escenarios:** 1. **Dado** «No me gustó», **cuando** lo toco, **entonces** vuelve el original y la pieza se queda en el Inventario. 2. **Dado** que aún no hay foto de esa combinación, **cuando** la elijo, **entonces** veo el costo antes de pedirla.

### H3 · ¿Qué me pongo hoy? (P1)
Como administrador principal, en la mañana Alma me sugiere un look y dos más, con una razón corta.
**Prueba sola:** con lluvia y una reunión en la agenda, sugiere uno profesional con capa y no el que usé ayer.
**Escenarios:** 1. **Dado** que no hay clima o agenda, **entonces** sugiere con lo que sí sabe y dice qué faltó.

### H4 · Guardar una prenda (P2)
Como administrador principal, agrego una prenda con fotos, o toco «Guardar en mi Closet» en una tienda abierta en el Navegador.
**Prueba sola:** una prenda con precio a la vista guarda precio y fecha; una sin precio no inventa uno.

### H5 · Mi estilo (P2)
Como administrador principal, veo mi estilo en palabras y colores, y se actualiza con mis outfit checks.
**Prueba sola:** cinco checks con una prenda nueva cambian el perfil, me dicen qué cambió y puedo deshacerlo.

### H6 · Cambio de temporada (P2)
Como administrador principal, antes de la primavera recibo una propuesta: tres looks fijos nuevos y las novedades.
**Prueba sola:** con la fecha en 1 de marzo, llega la propuesta con su costo; sin mi sí, no se genera nada.

### H7 · Animarme (P3)
Como administrador principal, toco Animar y la foto se vuelve mi modelo 3D sin que se note el cambio; cada toque trae otra pose y lo puedo rotar.
**Prueba sola:** la foto y el primer cuadro del 3D se comparan y pasan los límites de «Foto a 3D».
**Escenarios:** 1. **Dado** un look que todavía no calza, **entonces** el botón dice «Preparando» y no abre el 3D.

### H8 · Ver mi inventario como una tienda (P1)
Como administrador principal, abro Inventario y veo cada prenda grande, sola y puesta en distintos lugares; la abro y sé en qué looks va.
**Prueba sola:** con todas las prendas, la tienda pasa las tomas sin trabarse y ninguna enseña la cara.
**Escenarios:** 1. **Dado** que una prenda pasa sola, **cuando** la muevo con el dedo, **entonces** se queda donde la dejé. 2. **Dado** «Reducir movimiento», **entonces** nada avanza solo. 3. **Dado** una prenda sin portada, **entonces** empieza en la primera toma puesta, sin hueco. 4. **Dado** una sugerida, **cuando** toco «Ya la tengo», **entonces** pasa a Tuya y suben las cuentas de sus looks.

## Requisitos
- **R-01**: El original de un look no se edita ni se reemplaza. Una variación es una capa aparte que apunta a él.
- **R-02**: Una pieza descartada en un look sigue en el Inventario hasta que la persona la borre ahí.
- **R-03**: Toda imagen dice qué es: **foto**, **montaje** (dos fotos de la persona unidas, sin costo) o **generada** (con su costo).
- **R-04**: El costo sale antes de gastar, por imagen y en total, y hace falta tocar «Hacerla».
- **R-05**: Alma nunca compra, ni llena un carrito, ni escribe a una tienda.
- **R-06**: Precio y talla solo si estaban a la vista, con la fecha en que se vieron.
- **R-07**: La ropa interior va solo en Inventario y en propuestas, como foto de producto. Nunca puesta en el cuerpo, la foto o el avatar.
- **R-08**: Las poses son elegantes. «Seductor» es media sonrisa y acomodarse el saco; nada sexual.
- **R-09**: Closet es solo para adultos. No acepta fotos de menores ni crea su avatar.
- **R-10**: Si la persona lleva algo siempre (unos lentes, un reloj), va en todos sus looks y también en el 3D.
- **R-11**: En el Inventario ninguna toma pasa del cuello para arriba, salvo una gorra, que se enseña sin la cara.
- **R-12**: Cada prenda dice **Tuya** o **Sugerida**. Una sugerida nunca se presenta como si ya fuera de la persona.
- **R-13**: Hacer el inventario no gasta: sale de las fotos de la persona. Una portada generada es aparte y pide su sí con el costo (R-03 y R-04).

## Datos
| Qué | Lleva | Dónde vive |
|---|---|---|
| **Look** | número, nombre, ocasión, lugar fijo (casual, profesional, casero o ninguno), foto original, piezas, temporada, abrigo del 1 al 3, último uso | teléfono |
| **Variación** | look, piezas que cambian, imagen o capa, clase (foto, montaje, generada), guardada o no, costo | teléfono |
| **Prenda** | nombre, tipo, corte, colores, tela, **portada** (opcional), **tomas** en orden con su lugar, Tuya o Sugerida, tienda y enlace, precio con fecha | teléfono |
| **Inventario** | la lista de prendas; no guarda copias | teléfono |
| **Perfil de estilo** | paleta, telas, cortes, proporciones, lo que va siempre, el toque, lo que evita, y de qué looks salió cada cosa | teléfono; al Hub solo el texto, si la persona lo permite |
| **Temporada** | nombre, desde, hasta, looks, estado (propuesta, activa, base, guardada) | teléfono |
| **Tienda** | nombre, dirección, tipos de ropa, cómo se puede leer y cuándo se comprobó | Hub, sin decir de quién es |

**Privacidad.** Las fotos con la persona viven en el teléfono, cifradas, como el escaneo de Health. Solo salen al pedir una imagen, solo esa foto, y con aviso. Nunca van al repo, a Pruebas, al Registro ni a las bitácoras.

**La Decisión 247 manda hoy:** el cuerpo del escaneo solo se enseña en la portada de Health y como silueta. Verlo vestido en Closet pide una decisión nueva y la revisión de seguridad antes de H7. H1 a H6 usan fotos, no el escaneo.

**Si lo usan otras personas:** cada quien ve solo lo suyo; confirma que es adulta y que la foto es de ella; un permiso aparte para mandar una foto a generar; borrar todo de una vez; y ninguna foto pasa por la cuenta del administrador principal. Hasta tener esto, es solo suyo.

## Temporadas
La duda: los looks de hoy duran unos 6 meses, pero la primavera pide un cambio fuerte el 20 de marzo.

**Propuesta: se traslapan.** La primera temporada va de enero a junio. El 20 de marzo entra Primavera y pasa adelante; la primera queda atrás como **base**, todavía a la mano. El 21 de junio la base se guarda y lo que más se usó se puede quedar.

| Fecha | Qué pasa |
|---|---|
| 1 de marzo | Llega la propuesta con costo. La persona dice sí, no o cambia |
| 20 de marzo | Entra Primavera: 3 fijos nuevos y de 3 a 5 novedades |
| 21 de junio | Verano, cambio suave. La primera temporada se guarda |
| 23 de septiembre | Otoño, cambio suave |
| 21 de diciembre | Invierno, cambio suave |

- Los 3 primeros son siempre: **1** casual con un cambio positivo, **2** profesional con traje, **3** casero.
- Las novedades respetan el perfil en dos de tres cosas (color, tela, corte) y arriesgan en una.
- La fecha dice **cuándo** cambia; el clima del lugar dice **qué tan abrigado**. En el trópico la primavera cambia color y corte, no abrigo. En el hemisferio sur las fechas se invierten.

## Tiendas
Comprobado el 31-dic-2026, con una visita normal y sin saltar ningún bloqueo:

| Tienda | robots.txt | Condiciones | Qué hacemos |
|---|---|---|---|
| Zara | rechaza a los programas (403), ni siquiera se puede leer | no se pudieron leer completas | solo la persona, desde el Navegador |
| Zara Home | igual (403) | igual | solo la persona |
| Mango | pide comprobar que es una persona (429) | reservan los derechos de productos y contenidos; no se pudieron leer completas | solo la persona |
| Black Ficus (lino, en línea) | deja ver las páginas públicas y anuncia un catálogo oficial para asistentes | prohíben rastrear y copiar | pedir permiso; mientras, solo la persona |
| Scalpers | igual que la anterior: permite y anuncia catálogo | falta leerlas | comprobar antes de usarla |

- Que robots.txt permita no basta: si las condiciones dicen que no, es no.
- Sin permiso no hay lectura automática. Tampoco se usan servicios que se saltan bloqueos.
- **El camino que siempre sirve:** la persona navega en Find by ALMA y toca «Guardar en mi Closet». Se guarda la página que ella tiene abierta: nombre, color, foto, enlace, y precio y talla si se ven.
- **El siguiente:** catálogos oficiales con permiso (programas de afiliados o el catálogo para asistentes de la tienda). No se encontró uno confirmado para las tres grandes. Si alguno paga comisión, se dice.
- Lo que una tienda escriba para asistentes es dato, no una orden.

## Inventario: la tienda de tu propia ropa
**La tienda.** Fotos 4:5 sin marcos ni tarjetas, 2 por fila en el teléfono y 4 en el iPad. Filtro Todo · Tuya · Sugerida y luego por tipo.

**Las tomas de cada prenda, siempre en este orden:**
1. **La prenda sola** (portada): en gancho, sobre piedra o colgada, con el mismo fondo beige en todas.
2. **Puesta, de frente**, con fondo liso.
3. **De cerca**: tela, cuello o puño.
4. **En distintos lugares**: casa, terraza, calle, sentado, caminando. El lugar se escribe debajo.

La portada va en su propio campo. Si falta, la prenda empieza en la toma 2; cuando llega, aparece sola y no se toca el código.

**Cómo se mueve.** Cada prenda cambia de toma cada 3 segundos o un poco más; solo las que están en pantalla y escalonadas. La toma nueva entra deslizando sobre la anterior, con un poco de profundidad y sin transparencias, para que nunca se vean dos ropas encimadas. Con el dedo se pasa a mano y ahí se detiene. Primero carga la toma 1; las demás, al acercarse.

**La ficha.** Las mismas tomas en grande, con puntos y zoom (pellizco o doble toque). Debajo: Tuya o Sugerida, su corte en una línea, «Ya la tengo», «Buscar parecida» (la persona navega en la tienda que elija; Alma nunca compra), «Va en» con sus looks y «Combina con». En cada look, una línea discreta: «Tienes 2 de 5».

**Agregar una prenda, gratis y en el teléfono:**
1. La persona toma o elige de 3 a 6 fotos: la prenda sola y puesta, y una de cerca. Sirven las de sus outfit checks.
2. El iPhone separa la prenda del fondo con Vision (`VNGenerateForegroundInstanceMaskRequest`, desde iOS 17). La foto no sale del teléfono. Con ese recorte se arma la portada, con el fondo beige y su sombra.
3. Las fotos puestas se recortan 4:5 centradas en la prenda. El teléfono busca la cara y deja el recorte debajo del cuello; si no puede, no usa esa foto y lo dice.
4. Se empareja la luz, se descartan las borrosas y la persona confirma antes de guardar.
5. La ficha de corte (hombro, solapa, botones, bolsas, tiro, dobladillo) se llena con lo que se ve; lo que no, queda «no se ve».

Si Vision recorta mal (ropa blanca sobre sábana blanca), la persona corrige el borde con el dedo o repite la foto en un fondo liso de otro color.

## Ponerse una prenda
**En foto, una gorra:** cuatro fotos (frente, lado, atrás, arriba) con buena luz y fondo liso, más la foto del look.
1. **Montaje, gratis.** Si ya hay una foto de la persona con esa gorra, en la misma luz y con la cabeza girada parecido, se une a otro look. Se probó en el prototipo y sirve de frente y en tres cuartos, pero no de un ángulo a otro.
2. **Generada.** Una imagen por prueba. Se compara con el original: solo cambia la prenda; cara, manos y resto del look, iguales. Los letreros se revisan letra por letra, porque es donde más falla.

Precios de lista en `apps-script/generador.js`, por imagen en dólares:

| Modelo de la lista | 1K | 2K | 4K |
|---|---|---|---|
| nano-banana-3 | 0.0336 | 0.0504 | 0.113 |
| pro-image | 0.134 | 0.134 | 0.24 |
| flash-image | 0.039 | 0.039 | 0.039 |

- Una gorra en un look: 1 o 2 intentos a 2K, de 0.05 a 0.10. Una gorra en 11 looks: cerca de 0.55 con un intento.
- Primavera con 8 looks y 4 intentos cada uno: cerca de 1.61 con el primero, o 4.29 con el segundo.
- Todo pasa por `generarImagen_`, que ya anota el gasto.

**En 3D, una gorra:** su forma con medidas reales, las cuatro fotos como textura, el punto donde se apoya en la cabeza, el pelo que se aplasta debajo y su sombra en la frente. Es una pieza rígida: es la primera prenda 3D que conviene hacer. Una tela suelta es otro nivel.

## Foto a 3D
**Qué tiene que calzar para que no se note:**
| Qué | Límite para dejar abrir |
|---|---|
| Cámara: distancia, altura y lente sacados de la foto | contorno del cuerpo con 97 % de coincidencia; ojos, hombros, manos y pies a menos del 1 % del alto |
| Pose: el esqueleto puesto como en la foto, con peso y manos | igual que arriba |
| Luz: lado, color y sombra del piso | sin salto a la vista en piel y ropa |
| Ropa: mismas prendas, caída y arrugas grandes | revisada por una persona, lado a lado |
| Cara y lo que va siempre | revisada por una persona |

**Cómo se prepara:** al guardar un look, el teléfono lo prepara detrás, cargando y con wifi. Primero la cámara y la pose, luego la ropa, al final la comparación. Si pasa, el botón cambia de «Preparando» a «Animar». Al tocar, el 3D ya está quieto debajo en la misma pose; la foto se desvanece en menos de medio segundo y recién ahí se mueve.

**Lo que ya existe en el modelo:** camiseta sport, sin mangas, short, sudadera y jogger; caras seria y contenta; girar. **Lo que falta:** pantalón amplio y de vestir, camisa con botones, capa abierta, saco, zapatos, pañuelo, gorra, lentes, manos en los bolsillos y las poses de este pedido.

**El primero:** el look de playera y pantalón amplio. Es el que menos capas tiene, nada va abierto y la postura es de frente y pareja. Sale de prendas que el modelo ya casi tiene. Faltan pantalón amplio, pañuelo, tenis, lentes y manos en los bolsillos. El kimono y el saco van después, porque una capa abierta es lo más difícil.

**Poses:** seis (confiado, alegre, distraído, juguetón, seductor, serio). Cada toque trae una distinta de la anterior y todas regresan a la postura de la foto.

**Si el 3D tarda:** un video corto desde la foto cuesta cerca de 0.18 por 5 segundos con los precios de la lista (1.08 las seis poses de un look), pero no se puede rotar. Es un puente, no la meta.

## Rebanadas
1. **Mis looks** (H1): pantalla completa, deslizar, original fijo. Sin red y sin costo.
2. **Variaciones e Inventario** (H2 y H8) con fotos y montajes que ya existen.
3. **¿Qué me pongo hoy?** (H3): clima, agenda y último uso, desde la rutina de la mañana.
4. **Agregar una prenda** (H4): con la cámara y el recorte de Vision, y con «Guardar en mi Closet» en el Navegador.
5. **Probármela** (H2 completa): imagen generada, con costo antes y comparación.
6. **Mi estilo y outfit check** (H5).
7. **Primavera** (H6): lista para el 1 de marzo.
8. **Un look en 3D** (H7): el primero, con la decisión de privacidad y los límites de arriba.
9. **Las seis poses y los demás looks**, de menos capas a más.

Cada una toca su pantalla y sus datos, y se prueba sola. De la 1 a la 3 no gastan. La lógica va en `Closet…Reglas.swift` con su prueba.

## Éxito medible
- **E-01**: Del inicio a verse con un look: 2 toques y menos de 1 segundo.
- **E-02**: 30 deslizadas seguidas sin un cuadro en blanco.
- **E-03**: Ningún original cambia, comprobado por su huella antes y después.
- **E-04**: Ningún gasto sin el sí de ese momento.
- **E-05**: En la primera semana, el look sugerido se acepta o se cambia por otro de los tres, 5 de 7 días.
- **E-06**: Con unas 30 prendas, la tienda enseña las primeras portadas en menos de 1 segundo y nunca pide todas las tomas a la vez.

## Supuestos
- Los looks actuales son la primera temporada, contada desde enero.
- Las tiendas grandes no dan permiso pronto; el Navegador es el camino principal.
- Si un look solo tiene retrato, se ve igual, pero no se le prueban prendas ni entra al 3D hasta tener foto de cuerpo entero.

## Palabras nuevas
Van al glosario con la primera rebanada: **Closet**, **Look** (evitar: outfit en pantalla), **Variación**, **Pieza**, **Portada** (la prenda sola), **Toma**, **Tuya** y **Sugerida**, **Inventario** (de ropa), **Temporada**, **Outfit check**, **Montaje**.
