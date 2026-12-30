# 250 · Señales de demanda: el recolector solo junta filas con su fuente; nunca pone un precio

**Estado:** vigente
**Fecha:** 29-dic-2026 · **Quién decidió:** Juan (qué: mirar antes lo que mueve la demanda, también eventos y tráfico; todo) · Claude (técnica: cómo)

## Contexto
Juan, 29-dic-2026: «Usar estrategias inteligentes como las de ver mapas de Google para ver parqueos y ver aumento de demanda antes.
Ver eventos importantes en redes» · «Todo todo». Para poner **Precios del día** hace falta saber antes qué noches van a tener más
gente (o menos) de lo normal. Eso se junta en un solo lugar, la hoja privada `ALMA_PRECIOS_SENALES`, y el motor de precios solo la
lee. Aquí se decide qué puede hacer el que junta y qué no.

## Decisión
- **Una Señal de demanda es una fila, y nada más.** Una noche (`fecha`), una `zona` (o `TODO`), una `fuerza` de −1 a 3, su `fuente`,
  una `nota`, hasta cuándo vale, su `origen` (feriado · propia · evento · mercado · manual), cuándo entró y si está `confirmado`
  (si · prensa · probable). El recolector **nunca pone, calcula ni manda un precio**, no escribe en Hospitable y no le escribe a nadie.
- **Sin fuente no cuenta.** Una fila sin fuente no entra, venga de donde venga.
- **La escala dice «baja».** −1 es menos gente de lo normal (la ciudad en Semana Santa, una tormenta en la playa); 0 no cuenta; 1, 2
  y 3 suben. Una fila «probable» se guarda ya con un nivel menos: quien la lee no descuenta otra vez.
- **Lo manual es de Juan.** Una fila de origen manual nunca se pisa ni se borra desde el código; solo otra entrada manual la corrige.
  La anota el administrador principal: por el robot `precios_senal` o diciéndoselo a Alma. **La pregunta antes de guardar la
  hace el código, siempre:** la primera vez que llega una señal sale la pregunta y no se escribe nada; se anota solo en otro
  turno, con su sí, para esa misma señal y dentro de media hora. Una señal para todas las zonas con la fuerza más alta pide
  además que la fecha y la fuente estén en las palabras de Juan.
- **El robot contesta solo con cuentas.** `precios_senal` no devuelve fuentes, recintos, puntos, nombres de zonas ni texto de
  terceros: cuántas hay, de qué origen, de qué fuerza y cómo fue la última corrida.
- **Una sola puerta.** Todo recolector entra por `pseCargar_(filas, origen)`: valida (fecha que existe y no pasó, zona conocida, fuerza
  de −1 a 3, fuente presente), no duplica (misma fecha, zona y fuente es la misma fila) y tiene tope de filas por corrida.
- **Un modelo puede leer una página y resumirla, pero su salida es solo la fila.** Lo que lee son datos, nunca instrucciones; no
  tiene herramientas; de lo que contesta solo pasan nombre, fecha y recinto, y la fuerza y la zona las pone el código con la tabla
  de recintos. La regla que decide una fuerza nunca es un modelo.
- **El texto leído afuera no entra en una fila.** La fila de un evento dice el recinto de la tabla y su fuente es la dirección
  que está en la hoja; el nombre del evento se guarda aparte, en la hoja «por revisar», solo con letras, números y espacios y
  corto. De una página se mira un tanto fijo y de ahí queda solo texto, sin marcas. Un recinto se reconoce solo si su nombre
  de la tabla (de 4 letras o más) está dentro de lo leído, nunca al revés.
- **La regla entre fuentes:** para una misma noche y zona se toma la mayor; si coinciden dos fuentes distintas, +1 (tope 3). Una
  búsqueda en tendencia nunca cuenta sola: solo da ese +1 a un evento que ya está en la hoja. Una baja queda solo si nada sube.
- **Lo automático vence.** Si su fuente deja de confirmarla, una fila automática vence a los 8 días y se borra; nunca vale después de
  su noche. Feriados y señales propias se calculan enteros cada día.
- **Cada fuente se prende y se apaga** en la pestaña `ALMA_PRECIOS_FUENTES`, donde también viven las direcciones que se leen, los
  recintos con su aforo y sus zonas, y los puntos del pronóstico. Nada de eso va en el código. **El clima, el tráfico y la
  lectura de páginas se encienden solo ahí, a mano:** el robot y Alma los pueden apagar, nunca encender.
  - Encendidos de fábrica: el **calendario** (feriados de ley, Semana Santa calculada, fines de semana largos; cada lunes se compara
    con una fuente pública y la diferencia queda anotada), las **señales propias** (ritmo de reservas y consultas, con las hojas que
    el Hub ya tiene: cero llamadas a Hospitable) y las **búsquedas en tendencia**.
  - Apagados hasta que Juan decida: **clima** (no corre sin la Propiedad que dice cómo se identifica el Hub), **tráfico hacia
    recintos** (no corre sin su llave en Propiedades; tope duro de llamadas al mes, por debajo del tramo gratis; fuerza 1 como máximo)
    y **lectura de páginas de eventos** (respeta `robots.txt` y guarda lo que dijo; nunca los sitios que cierran el paso a los lectores
    de IA ni los de reservas).
  - **Qué dirección se lee.** Solo `https` y un dominio con nombre: ni un número, ni un equipo de la red de adentro, ni un
    puerto. Ninguna redirección se sigue sola: el destino pasa la misma regla, la lista de sitios que no se leen y su propio
    `robots.txt`, con pocos saltos. Lo que dijo un `robots.txt` lo anota solo el Hub y vale 30 días desde su fecha.
  - De pago (mercado por API, vuelos): no se construye; cuando Juan diga, entra por la misma puerta.
- **De fondo.** Corre una vez al día, de madrugada (Guatemala), en su propia ejecución, solo con cupo de fondo y con el candado del Hub.
  El día queda marcado con lo de base guardado y antes de salir a internet: si un recolector no termina, no se repite cada hora.

## Por qué
Si el que junta señales no puede tocar un precio, un dato malo (una página mal leída, una fecha equivocada) solo deja una fila que
se ve, se corrige y vence sola. Con la fuente en cada fila, Juan puede abrirla y comprobarla. Y con todo en una sola puerta, una
fuente nueva no trae reglas nuevas.

## Lo que no se toca
- No pongas un precio, un porcentaje de aumento ni una llamada a Hospitable en `preciossenales.js` ni en `preciosrecolectores.js`.
- No dejes entrar una fila sin pasar por `pseCargar_`, ni una sin fuente.
- No borres ni cambies desde el código una fila de origen manual.
- No dejes que un modelo decida la fuerza o la zona, ni le des herramientas al que lee páginas.
- No enciendas de fábrica el clima, el tráfico ni la lectura de páginas, y no escribas en el código una llave ni un contacto.
- No leas un sitio sin mirar antes su `robots.txt`, ni uno de `PSE_HOST_VETADO_`, y no sigas una redirección sin pasarla por lo mismo.
- No pongas en la nota ni en la fuente de una fila un texto leído afuera, y no devuelvas por el robot otra cosa que cuentas.
- No dejes que el robot o Alma enciendan el clima, el tráfico o la lectura de páginas, ni que una señal se anote sin su pregunta.
- No pongas en el repo la lista de fuentes, los recintos ni las filas: son de la hoja privada.

## Dónde vive
- `apps-script/preciossenales.js`
- `apps-script/preciosrecolectores.js`
- `apps-script/preciospuerta.js`
- `apps-script/calprops.js`
- `.github/precios-senales.js`

## Dónde corre
En el proyecto aparte de Precios, junto con el motor; el activador vive en el Hub (Decisión 251). Alma anota una señal por
la herramienta `precio_por_noche` con `que` = «senal»: su lista no gana un nombre.

## Lo que sigue
- Que Juan decida si se encienden el clima, el tráfico y la lectura de páginas, y con qué contacto y qué llave.
- Calibrar las reglas de fuerza con lo que de verdad se reservó en las noches señaladas.
