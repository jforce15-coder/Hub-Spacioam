# 248 · Precios del día: una pila de estrategias en ensayo, que no escribe en Hospitable

**Estado:** vigente
**Fecha:** 29-dic-2026 · **Quién decidió:** Juan (qué: el análisis de precios para todas las propiedades, a diario y «de forma inteligente»; «las mejores estrategias de pricing»; «ver aumento de demanda antes») · Claude (técnica: la pila, su orden, la foto del día y el ensayo)

## Contexto
Juan, 29-dic-2026: «Necesito que hagamos el análisis del otro día […]. Pero ahora para todas las propiedades
y que evaluáramos y cambiáramos precios a diario de forma inteligente». Antes de mover un solo precio hay que ver qué movería la
cuenta y por qué. Estas dos primeras rebanadas son el **ensayo**: leen, calculan y muestran; no escriben.

Lo que se confirmó en la documentación pública de Hospitable (developer.hospitable.com, API pública v2: «Get Property Calendar»,
«Update Property Calendar», el modelo «Property»):
- `GET /properties/{id}/calendar?start_date&end_date` devuelve `data.days[]` con `date`, `min_stay`, `status` (`reason`:
  AVAILABLE, RESERVED o BLOCKED; `source_type` dice de dónde viene el bloqueo) y `price` (`amount` en unidades menores, es decir
  centavos, con su `currency`).
- **El calendario no dice quién puso un precio.** `source_type` habla de la disponibilidad, no del precio. Por eso existe la foto
  del día: es la única forma de saber que un precio cambió sin un cambio nuestro.
- Las habitaciones están en la propiedad (`capacity.bedrooms`). El motor las lee de la hoja de configuración, que llena otro equipo.
- La moneda del calendario es la del anuncio principal de la propiedad.
- Escribir (para la rebanada que venga) es `PUT /properties/{id}/calendar`, se procesa después de responder, y Hospitable lo
  **rechaza** cuando la propiedad tiene sus precios dinámicos encendidos o el calendario restringido.

## Decisión
1. **Ensayo, no escritura.** `apps-script/preciosreglas.js` y `apps-script/preciosdia.js` solo hacen lecturas a Hospitable (GET).
   El modo vive en la propiedad `PRECIOS_DIA_MODO` (apagado · ensayo · real); nace apagado y, mientras no exista la rebanada que
   escribe, «real» se trata como ensayo.
2. **El precio sale de una pila de estrategias**, no de una regla. Cada estrategia es una función pura que recibe el contexto de
   (propiedad, fecha) y devuelve un factor y su razón, o nada. El orden es fijo:
   base (la de entre semana o la de viernes y sábado) × prueba × temporada y feriados × día de la semana × demanda externa ×
   anticipación × (ritmo × escasez, con un tope conjunto) × **un solo descuento** (el mayor entre último minuto, noche huérfana
   y anuncio frío; nunca sumados) → piso y techo → paso del día contra el primer precio del día → redondeo al entero → zona plana.
3. **La base es del grupo y cada propiedad guarda su diferencia fija por calidad** (`ajuste_calidad`). La base sale de la hoja o,
   si no la trae, de lo ya vendido y de la primera foto; **nunca de lo que piden hoy las demás**. Así ninguna propiedad baja
   porque bajó su vecina y el grupo no se persigue a sí mismo. Una base calculada se queda quieta varios días.
   **Viernes y sábado tienen su propia base** cuando la hoja la trae o lo vendido de ese tipo de día alcanza: se llenan distinto
   que entre semana y eso pesa más que cualquier ajuste, así que se usa antes que todos.
4. **El ritmo se mide contra lo esperado a esa anticipación** (una curva por grupo que viene de la hoja), no contra un número
   fijo de ocupación. Sin curva, el ritmo no actúa.
5. **Invariantes del motor** (los cuida `.github/precios-dia.js`):
   - Comparables: mismo edificio y mismas habitaciones; con menos de los que pide el motor, misma zona y habitaciones; si tampoco,
     no hay propuesta y se dice. Solo se compara en la misma moneda. Lo bloqueado no cuenta como vendido ni como disponible.
   - Nunca por debajo del piso ni por encima del techo. Sin techo en la hoja no hay propuesta; sin piso, el motor usa una parte
     de la base.
   - Un paso corto por día contra el primer precio del día, con un tope absoluto de 15 % que es una constante del código
     (`PRG_TOPE_DIA_MAX_`): la hoja lo puede bajar, nunca subir; sin tope en la hoja, con cero o con uno más alto, vale el del
     código. **Dos excepciones**, solo hacia arriba y nunca sobre el techo: la primera carga de una fecha especial y la subida
     por escasez.
   - **Zona plana.** Si el ingreso estimado casi no cambia entre el precio de hoy y el propuesto, el motor no mueve. La estimación
     es gruesa (la ocupación responde al precio como una curva en S, con la ocupación del grupo para ese tipo de día como ancla):
     sirve para no mover cuando da igual, no para decidir el precio. No frena una fecha con evento, señal, escasez o prueba.
   - **Unidades iguales del mismo edificio llevan el mismo nivel.** Bajar una sola le quita reservas a sus vecinas: el anuncio frío
     no baja a una que tiene gemelas, y lo que se mide es el ingreso del grupo, no el de la unidad.
   - En una fecha con evento o feriado no hay descuentos, tampoco el del ritmo. Donde el grupo ya vendió casi todo, solo se sube.
   - Una señal de **menos** demanda (fuerza −1) hace lo contrario: esa noche no sube y el descuento del ritmo vale aunque sea feriado.
6. **Los descuentos de la plataforma van encima.** Los descuentos por semana y por mes que se configuran en Airbnb se aplican
   sobre el precio que pone el motor y pueden dejar la noche bajo el piso. El motor tiene que conocerlos: la columna
   `descuento_max` de la configuración sube el piso lo necesario para que, ya descontado, el precio no lo rompa.
7. **Demanda externa.** La hoja `ALMA_PRECIOS_SENALES` la llena el recolector de Señales de demanda (Decisión 250); el motor
   solo la lee. Una señal sin fuente o vencida no cuenta. Entre fuentes hay **una sola regla**, la del recolector
   (`pseCombinar_`): la mayor; dos fuentes distintas que suben, +1 (tope 3); la de menos demanda solo si nada sube. Las de zona
   `TODO` cuentan junto con las de la zona. Una «probable» llega ya con un nivel menos: el motor no la descuenta otra vez.
   La razón del cambio nombra la señal por su clase (de un feriado, de las reservas del Hub, de un evento, del mercado o anotada
   a mano), su noche, su zona, su fuerza y el nombre de su fuente tal como está en la hoja. **Nunca cita la nota de la fila ni
   otro texto libre:** el motor no lee la nota, así que lo que un recolector leyó afuera no llega a una razón, al reporte, a la
   bitácora ni a lo que lee Alma.
8. **Otra herramienta.** Una propiedad cuyo precio de noche libre cambia de un día al otro sin un cambio nuestro queda como «la
   mueve otra herramienta o una persona». La que tiene los **precios dinámicos de Hospitable** encendidos (columna
   `precio_dinamico` = si) también: el ensayo igual calcula y muestra la diferencia entre lo que pide esa herramienta y lo que
   pediría la pila, y la marca «no se puede escribir».
9. **Lo que mide el reporte es el ingreso por noche disponible** del grupo, por fecha de estancia y sin bloqueos; no la ocupación.
10. **La prueba A · B va por edificio entero**, nunca mitad y mitad dentro de un edificio. El brazo de cada edificio lo dice la
    columna `prueba` de la configuración; cada brazo lleva su factor por noche de estancia y los dos se cruzan cada dos semanas.
    Nace apagada. Un edificio cuyas propiedades dicen brazos distintos no entra, y se avisa.
11. **La foto del día es lo que deja medir.** Por propiedad guarda cada noche futura con su precio pedido, su estado (libre,
    reservada o bloqueada, y de dónde viene), su mínimo de noches y si deja llegar; y quién puso el precio hasta donde se puede
    saber. Cada noche que entre dos fotos pasa de libre a reservada queda en una bitácora de reservas con la fecha en que se vio
    y a cuánto se pedía. Sin eso no se puede saber cuánto cae la ocupación cuando sube el precio.
12. **Sin IA, sin correo, sin WhatsApp y sin notificación.** El resumen de tres renglones lo arma el código y el reporte es un
    Reporte vivo (Decisión 228) que pinta lo que dejó la corrida. Los robots devuelven solo conteos y porcentajes. Solo el
    administrador principal ve el reporte y usa la herramienta.

## Condiciones de la rebanada que escribe (todavía no existe)
- No se escribe en una propiedad con los precios dinámicos de Hospitable encendidos: Hospitable rechaza el cambio. No se rodea.
- No se escribe en una propiedad que mueve otra herramienta o una persona hasta que Juan decida quién manda ahí.
- Cada escritura deja en la bitácora lo que de verdad quedó puesto: de ahí salen «nuestros cambios» para la deriva y la primera
  carga de un feriado. Como Hospitable procesa el cambio después de responder, la foto del día siguiente es la comprobación.
- El Bloqueo de calendario (Decisión 057) sigue siendo aparte: esta cuenta no cierra ni abre noches.
- Mover solo donde la dirección es firme: pasos cortos y mirar. La prueba por edificios se carga por noche de estancia desde el
  primer día, con los precios dinámicos apagados en esos edificios; ahí hay que decidir si el paso del día la frena o no.
- En la foto, «quién puso el precio» pasa a decir «motor» y con qué regla cuando el cambio sea de aquí.

## Dónde corre
Precios vive en su propio proyecto de Apps Script, como biblioteca del Hub, y nace «fuera»: Decisión 251.

## Por qué
- Un ensayo deja ver el criterio antes de arriesgar ingresos; y deja medir contra qué se compara.
- Una pila con orden fijo y una razón por cambio se puede explicar, apagar por partes y ajustar desde la hoja sin tocar código.
- Si la base siguiera a los precios que piden hoy las vecinas, una rebaja se contagiaría a todo el grupo.

## Lo que no se toca
- Ningún PUT, POST ni PATCH a Hospitable desde `preciosreglas.js` ni `preciosdia.js` (hay un check).
- El orden de la pila, el «un solo descuento» y que piso y techo van después de todas las estrategias.
- Los valores de arranque viven en `PRG_REGLAS_` y se cambian en la hoja `ALMA_PRECIOS_REGLAS`, no en el código de cada estrategia.
- Tarifas, ingresos y la lista de propiedades viven en las hojas privadas; nunca en el repo.

## Dónde vive
- `apps-script/preciosreglas.js` (la pila, el motor y el plan; funciones puras)
- `apps-script/preciosdia.js` (lecturas, foto del día, bitácoras, resumen, robots, lo que Alma lee por precio_por_noche y los datos del reporte)
- `alma/precios.html` · `js/reporte-vivo-precios.js` (el Reporte vivo)
- `.github/precios-dia.js` (la prueba con dobles)
- Las hojas privadas (configuración, reglas, factores, señales, cambios, reservas y foto) no están en el repo: sus nombres los tiene `apps-script/preciosdia.js`.
