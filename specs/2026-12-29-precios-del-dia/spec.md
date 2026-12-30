# Spec: Precios del día (ensayo)

## Problema
El análisis de precios se hizo una vez y a mano para un solo edificio. Con decenas de propiedades nadie mira todos los días si una
noche libre pide de más o de menos frente a sus comparables, ni si viene una fecha con más demanda. Y antes de dejar que una cuenta
mueva precios hace falta ver, sin riesgo, qué movería y por qué.

## Solución
Cada madrugada el Hub lee el calendario de todas las propiedades (una lectura por propiedad), las agrupa con sus comparables y pasa
cada noche libre de los próximos días por una pila de estrategias en orden fijo. Deja dentro de Alma qué cambiaría y por qué, en una
frase por cambio, y un reporte que mide el ingreso por noche disponible. En estas rebanadas es un ensayo: nada se escribe en
Hospitable. Las reglas se prenden, se apagan y se ajustan en una hoja privada; el código trae solo los valores de arranque.

## Historias de usuario

### H1 · Ver qué cambiaría y por qué (P1)
Como administrador principal, puedo abrir en Reportes «Precios del día» y ver cuántas noches cambiarían, en qué propiedades y la
razón de cada cambio en una frase.
**Prueba sola:** `node .github/precios-dia.js apps-script` (plan, bitácora, página del reporte).

### H2 · Saber que no se tocó nada (P1)
Como administrador principal, puedo confiar en que el ensayo no escribió en Hospitable: el reporte lo dice y la bitácora queda con
modo «ensayo».
**Prueba sola:** la prueba cuenta las llamadas: una lectura por propiedad y ninguna escritura.

### H3 · Límites que nunca se rompen (P1)
Como administrador principal, puedo fijar el piso y el techo de cada propiedad en la hoja y ninguna propuesta los rompe, ni cambia
más del máximo por día, salvo las dos excepciones escritas (primera carga de un feriado y escasez), que tampoco pasan del techo.
**Prueba sola:** la sección «La combinación» de la prueba.

### H4 · Saber por qué una propiedad no tiene propuesta (P2)
Como administrador principal, puedo ver qué propiedades quedaron sin propuesta y el motivo: no se toca, sin techo, sin comparables,
otra moneda, sin calendario.
**Prueba sola:** la sección «El plan» de la prueba.

### H5 · Adelantarme a la demanda (P2)
Como administrador principal, puedo anotar (o dejar que otro recolector anote) una señal de demanda por fecha y zona, y el ensayo
sube esas noches según su fuerza, nombra la señal en la razón (clase, noche, zona, fuerza y fuente; nunca su nota) y no rompe techo ni tope.
**Prueba sola:** las pruebas de señales (fuerza 0 a 3 y −1, vencida, sin fuente) y «una sola regla entre fuentes»: el motor da
lo mismo que `pseCombinar_` y no descuenta otra vez una «probable».

### H6 · Ver quién más mueve los precios (P2)
Como administrador principal, puedo ver qué propiedades mueve otra herramienta o una persona, y cuáles tienen los precios dinámicos
de Hospitable encendidos y por eso no se pueden escribir.
**Prueba sola:** la prueba de la deriva (día siguiente) y la de precios dinámicos.

### H7 · Preguntarle a Alma (P3)
Como administrador principal, puedo preguntarle a Alma por los precios del día y me contesta con el resumen del ensayo; a nadie más.
**Prueba sola:** lo que Alma lee (herramienta `precio_por_noche` con `que` = «ensayo») se niega a quien no es el administrador
principal, y la lista de herramientas de Alma no gana ningún nombre.

### H8 · Que no gaste de más (P3)
Como administrador principal, puedo contar con que corre una sola vez al día, se pausa si el cupo está en pausa y me lo dice.
**Prueba sola:** las pruebas «una vez al día», «guarda de tiempo» y «cupo en pausa».

### H9 · Tocar el reporte (P2)
Como administrador principal, puedo pasar el dedo por las noches que vienen y ver cambiar las cifras y la lista de lo que cambiaría,
con su razón al tocar un renglón.
**Prueba sola:** la descripción del Reporte vivo pasa `SAReporteVivo.revisar` y sus cifras cuadran con la bitácora.

### H10 · No mover cuando da igual (P1)
Como administrador principal, puedo contar con que el precio se mueve en pasos cortos y no se mueve si el ingreso estimado casi no
cambia; y con que viernes y sábado se comparan contra su propia base.
**Prueba sola:** las pruebas «paso del día», «zona plana» y «base por tipo de día».

### H11 · Poder medir después (P2)
Como administrador principal, puedo contar con que cada día queda guardada la foto de cada noche futura y cada reserva nueva, y con
que la prueba por edificios enteros está lista y apagada.
**Prueba sola:** las pruebas «la foto guarda cada noche», «bitácora de reservas» y «prueba por edificios».

### H12 · Que el Hub no pase su tope (P1)
Como administrador principal, puedo contar con que Precios vive en su propio proyecto y el Hub no pasa de 5 MB: nace «fuera»,
unir no crea nada en Google, y se enciende en dos pasos cortos cuando yo diga.
**Prueba sola:** `node .github/precios-aparte.js` (frontera, «fuera», separado igual que junto, el ajuste, el peso y los pasos
del workflow). Los pasos para encender: `encender.md`.

### H13 · Señales y motor, una sola cuenta (P2)
Como administrador principal, puedo decirle a Alma una señal de demanda y al día siguiente el ensayo la nombra en su razón.
**Prueba sola:** el recorrido de `node .github/precios-aparte.js` («la señal que Alma anotó la lee el motor al día siguiente»).
