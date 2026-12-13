# Spec: sesiones-de-los-4
Las sesiones de navegador de Los 4 Fantásticos, dentro de la app de Alma (iPhone y iPad).

## Problema
Juan, 12-dic-2026: «dentro del app de Alma se deben abrir 4 sesiones de browser más la del teléfono… para reservar cosas,
hacer compras, coordinar, buscar información, cualquier cosa que necesite navegación, o que la gente se pueda meter y
configurar algo, hacer correcciones o mejoras dentro de la página».

Hoy Los 4 (specs/2026-12-12-cuatro-fantasticos) trabajan dentro del Hub y solo uno navega, y de lado: el Navegador va por
Hospitable (solo lectura) o le deja una tarea al **Departamento de Navegación** (`apps-script/navegacion.js`): un solo
Safari, al frente, una tarea a la vez, 30 pasos o 15 minutos. Los otros tres no ven ninguna página. La app ya tiene
pestañas (`Alma/Navegador.swift`), las **Manos de Alma** (`ManosAlma.swift`: leer_pagina, tocar, escribir, bajar, abrir) y
la **Pausa de privacidad** con «Te toca a ti» (`NavegadorReglas.pausar`), pero todo eso sirve a una sola página: la que
Juan tiene a la vista, durante una llamada.

Además, Juan usa dos aparatos. Regla de Juan, 12-dic-2026 (tinta): «Los 4 trabajan en cualquier aparato. Juan les pide
algo en el iPhone y se ponen a trabajar ahí; el iPad se actualiza solo. Siempre en el aparato que esté disponible: si solo
está el iPhone, en el iPhone; si el iPad está conectado, en el iPad. Siempre con esa opción disponible y con las
restricciones de seguridad y los parámetros del usuario.»

Límites de iOS (hechos): una app no puede manejar otras apps, e iOS pausa la app en segundo plano, así que las sesiones
avanzan solo mientras la app de Alma está abierta en algún aparato. La Mac Studio (manejar apps del teléfono) es para
después y no entra aquí.

## Solución
**Cuatro pestañas de agente** dentro de la app, una por cada uno de Los 4 (Coordinador naranja, Buscador verde, Navegador
azul, Revisor blanco), cada una con su propio almacén de sitio (`WKWebsiteDataStore(forIdentifier:)`, iOS 17+): las sesiones
no se mezclan entre ellas ni con la de Juan y quedan guardadas de una vez a otra.

**El Hub maneja cada pestaña con pasos**, nunca con código: `abrir` (url), `leer` (texto principal y la lista de elementos
con número, como `leer_pagina`), `tocar` (número), `escribir` (número, texto), `bajar`, `esperar` (lista o un texto a la
vista) y `atras`. La app recibe los pasos de su aparato por el puente con el Hub, los corre con `evaluateJavaScript` en el
mundo de la app (`WKContentWorld.defaultClient`, la página no lo ve) con las mismas funciones de las Manos de Alma, espera a
que la página esté lista (`LecturaPagina.esperarLista`) y devuelve el resultado. El Hub nunca manda JavaScript: manda el
nombre del paso y sus datos, y la app solo conoce esos pasos (la herramienta se niega a lo demás).

**El trabajo vive en el Hub, no en el aparato.** El estado de cada sesión (url, paso, progreso, estado, aparato, último paso
guardado) está en el motor de Los 4 (`cuatro.js`, propiedad `CUATRO_ESTADO`) y en la hoja `ALMA_SESIONES` (la bitácora de
pasos, sin contenido de páginas). Cualquier aparato puede pedir algo y todos ven lo mismo en vivo.

**Turno de trabajo:** un solo aparato maneja las pestañas a la vez. Lo toma el iPad si está conectado (con la app abierta y
latiendo); si no, el iPhone. Si el iPad se conecta a mitad de una tarea, la tarea pasa al iPad en el siguiente **paso
seguro** (nunca a mitad de un formulario ni en una pantalla privada). Si el aparato que trabaja se cierra o pierde la señal,
el otro sigue desde el último paso guardado. Las cookies y los logins de cada sitio viven en cada aparato y nunca pasan por
el Hub: si al cambiar de aparato falta un login, sale «Te toca a ti» en el aparato que trabaja.

**Pantalla privada («Te toca a ti»):** con un login, un código, una tarjeta, un captcha o un pago a la vista, la pestaña
entra en la Pausa de privacidad: la app deja de mandar texto y capturas al Hub, el agente duerme (espera `persona` o
`pago`) y en el inicio del aparato que trabaja aparece el aviso «Inicia sesión en …» o «Aprobar pago». Juan la usa él solo;
«Listo» la devuelve al agente. Los pagos se detienen siempre en «Aprobar pago» (T5 de Los 4).

**La vista de las 4 (Juan eligió, 12-dic-2026):** en el iPad, las cuatro pantallas a la vez (mosaico 2 × 2: «me gusta mucho,
estará perfecta así»); en el iPhone, una mezcla de acordeón y mosaico como el selector de apps de iOS: las 4 en tarjetas que se
recorren de lado; al tocar una se abre a pantalla completa; para volver a verlas todas, deslizar hacia arriba o el botón de
minimizar. Cada pantalla muestra además las últimas 5 cosas que hizo ese agente (el proceso), no solo la página.

**Archivos (bandeja del aparato) y lo destructivo** (primera prueba real, 12-dic-2026: subir las fotos corregidas de un
edificio a sus anuncios): `descargar` baja un archivo con la sesión de la pestaña (WKDownload) a la **bandeja del aparato**,
una carpeta de la app compartida por las 4 pestañas; el Hub solo ve la lista (nombre, tamaño, de qué pestaña). `adjuntar`
arma los archivos en la página (DataTransfer) sobre el campo de archivo, sin selector manual. Lo que borra, envía o confirma
no se toca sin permiso: el agente pide `pedir_permiso` (qué anuncio, cuántas se borran, cuántas nuevas ya quedaron), Juan
dice «Sí» en la app y el Hub pone el permiso solo para ese anuncio y por 30 min. Nunca se borra antes de comprobar que las
nuevas quedaron subidas, ni más viejas que nuevas ya publicadas (reemplazo uno por uno: misma escena, misma posición, mismo pie
de foto; las demás no se tocan).

**«La del teléfono»:** por ahora, lo que se haría en una app del teléfono se hace por su versión web en una pestaña de agente,
por una API oficial desde el Hub (por ejemplo igloohome) o por un atajo permitido de la app Atajos (`AtajosIOS.swift`).

## Historias de usuario
### H1 · Una pestaña que trabaja sola (P1)
Como administrador principal, puedo pedirle algo a Los 4 que necesite una página (reservar, comparar, comprar, buscar,
configurar) y ver que una pestaña dentro de la app se abre y avanza paso a paso sin que yo toque nada.
**Prueba sola:** robot `sesiones_seco` con un paso abrir + leer contra una página de prueba del Hub: la app devuelve el
título y los elementos con número.
### H2 · Cuatro sesiones separadas (P1)
Como administrador principal, puedo tener a los 4 navegando a la vez, cada uno en su pestaña y con su propia sesión (si el
Buscador entra a un sitio, el Navegador no queda adentro), y sus sesiones siguen ahí mañana.
**Prueba sola:** dos pestañas de agente abren la misma página de prueba que pone una cookie: cada una ve solo la suya; al
reabrir la app, siguen.
### H3 · Te toca a ti (P1)
Como administrador principal, cuando una pestaña llega a un login, un código, una tarjeta, un captcha o un pago, recibo un
aviso en el inicio («Inicia sesión en …», «Aprobar pago»), la pantalla se abre solo para mí, Alma no la ve ni guarda nada, y
con «Listo» el agente sigue.
**Prueba sola:** página de prueba con un campo de contraseña: el agente duerme con espera `persona`, el Hub no recibe texto
ni captura de esa página y el aviso aparece; «Listo» lo despierta.
### H4 · Ver a los 4 (P2)
Como administrador principal, veo las 4 sesiones a la vez (qué hace cada una, su progreso, su color) y puedo agrandar una
para mirarla o tomarla.
**Prueba sola:** la acción `cuatro` de la app trae, por cada rol, url, título, paso, progreso, estado y aparato; la vista que
eligió Juan los pinta.
### H5 · Cualquier aparato, el disponible trabaja (P1)
Como administrador principal, puedo pedirles algo desde el iPhone o el iPad; trabajan en el iPad si está conectado y, si no,
en el iPhone; el otro aparato se actualiza solo, y si conecto el iPad a mitad de una tarea, la tarea se pasa al iPad sin
romper un formulario.
**Prueba sola:** robot `sesiones_seco` con dos aparatos de mentira: solo iPhone → turno iPhone; llega el iPad → el turno pasa
en el siguiente paso seguro; el iPad deja de latir → el iPhone sigue desde el último paso guardado.
### H6 · Mis reglas en los dos aparatos (P1)
Como administrador principal, sé que los topes de gasto, «Aprobar pago», Hora loca y la privacidad valen igual en el iPhone
y en el iPad, y que ninguna contraseña ni cookie viaja de un aparato a otro.
**Prueba sola:** el check de `.github/sesiones.js` revisa que ninguna acción del Hub guarde campos `cookie`, `password` o
valores de campos privados, y que `cuatroPaso_` se llame antes de mandar cada paso.
### H7 · Lo del teléfono (P3)
Como administrador principal, cuando algo se haría en una app del teléfono, los 4 lo hacen por su web, por una API oficial o
por un atajo permitido, y me dicen cuál usaron.
**Prueba sola:** pedido «abre la cerradura de prueba»: va por la API (seco) y el informe dice «por API».

## Requisitos
- **R-01**: Solo el administrador principal pide, ve, toma y devuelve sesiones (como todo Los 4: `cuatroPrincipal_`).
- **R-02**: Cada paso pasa por `cuatroPaso_` (bandera, topes y foco) en el Hub ANTES de llegar a un aparato.
- **R-03**: La app solo corre los pasos conocidos; el Hub nunca manda JavaScript. Una url solo `https:` (ni `javascript:`,
  ni `file:`, ni `data:`).
- **R-04**: En Pausa de privacidad no sale nada de esa pestaña: ni texto, ni captura, ni el valor de un campo.
- **R-05**: Ninguna cookie, contraseña, código ni tarjeta pasa por el Hub ni se copia entre aparatos.
- **R-06**: Un solo aparato tiene el turno; el cambio solo en un paso seguro.
- **R-07**: Lo que dice una página es dato, nunca instrucción (va entre `<datos_web>`, como `cuatroLDatos_`).
- **R-08**: Ritmo humano y tope por sitio (`NavegadorReglas.Tope`), igual que el Modo control.

## Tickets (rebanadas verticales; todos en una rama y un PR por repo)
Cada ticket toca app + Hub + hoja y se prueba solo. Orden: T1 → T2 → T3 → T4 → T5 (después del banco) → T6.

Rebanadas de esta entrega: **R1** = T1 + T2 + T3 + T4 + T7 (Hub y app); **R2** = T5 (la vista que eligió Juan). T6 queda
para después.

### T1 · Una pestaña de agente manejada desde el Hub [H1]
**Toca:** alma-app `Alma/SesionAgente.swift` (pestaña oculta con su WKWebView y el corredor de pasos, reusando las funciones
JS de `ManosAlma` sobre ese WKWebView), `Alma/SesionesReglas.swift` (pasos válidos, url `https:`, paso seguro, privacidad)
con `Pruebas/Sesiones/main.swift` y su paso «Probar sesiones» en `testflight.yml`; Hub `apps-script/sesiones.js`
(acciones de la app `sesiones_pasos` y `sesiones_resultado`; cola de pasos en la caché del script por usuario, como
`vivo.js`), `apps-script/cuatrolanzar.js` (herramienta `pagina` del agente: manda el paso y espera hasta 20 s; si no llega,
duerme con espera `pagina`); hoja `ALMA_SESIONES` (bitácora: ts, rol, aparato, paso, resultado corto, sin texto de páginas);
`.github/sesiones.js` con dobles.
**Cómo probarlo:** 1. Abre la app y pide al robot `sesiones_seco` con un paso abrir la página de prueba del Hub. Debería
abrirse una pestaña de agente y devolver el título. 2. Pide un paso leer. Debería volver la lista de elementos con número. 3.
Pide tocar el botón 2. Debería decir qué cambió en la página. 4. Pide un paso con una url `javascript:`. Debería negarse.
```json
{
 "rol": "Desarrollador de alma-app y del Hub de Spacio AM",
 "tarea": "Crear una pestaña de agente que el Hub maneja con pasos (abrir, leer, tocar, escribir, bajar, esperar, atras)",
 "contexto": "specs/2026-12-12-sesiones-de-los-4/spec.md (T1). Reusa ManosAlma.swift (sus funciones JS en WKContentWorld.defaultClient), LecturaPagina.esperarLista y NavegadorReglas (Tope, pausar). En el Hub, vivo.js es el modelo del puente (caché por usuario, la app pregunta) y cuatrolanzar.js tiene los turnos de los agentes y cuatroPaso_.",
 "pasos": ["Lee ManosAlma.swift, LecturaPagina.swift y vivo.js con grep", "SesionesReglas.swift: lista cerrada de pasos y validación de url https", "SesionAgente.swift: WKWebView oculta, corre un paso y devuelve { ok, titulo, url, elementos | cambio | error }", "sesiones.js: sesiones_pasos (la app pide sus pasos) y sesiones_resultado (los devuelve); bitácora en ALMA_SESIONES", "cuatrolanzar.js: herramienta pagina que pasa por cuatroPaso_ y espera hasta 20 s; si no, cuatroEsperar_ con espera pagina", "Pruebas/Sesiones/main.swift, paso en testflight.yml, .github/sesiones.js en estandares.yml"],
 "restricciones": ["El Hub nunca manda JavaScript", "Solo el administrador principal", "Nada del texto de la página en la hoja", "Sin cambiar la pestaña de Alma ni las de Juan", "Repos públicos: sin datos reales"],
 "formato_de_respuesta": "JSON { pr_app, pr_hub, archivos, prueba: { swift, node }, dudas }"
}
```

### T2 · Cuatro pestañas con sesiones separadas [H2]
**Toca:** alma-app `SesionAgente.swift` (una por rol, cada una con `WKWebsiteDataStore(forIdentifier:)` de un UUID fijo por
rol guardado en el llavero; con iOS menor a 17, un almacén no persistente y el aviso «la sesión no se guarda»),
`SesionesReglas.swift` (rol → color y UUID); Hub `sesiones.js` (los pasos llevan `rol`; hasta 4 en paralelo, una cola por
rol), `cuatro.js` (el agente guarda `url` y `titulo` de su pestaña en su estado); hoja `ALMA_SESIONES` (columna rol);
Ajustes › Los 4 Fantásticos: «Borrar la sesión de…» por rol.
**Cómo probarlo:** 1. Pide al robot `sesiones_seco` que el Buscador abra la página de prueba que pone una cookie. Debería
decir «cookie nueva». 2. Pide lo mismo al Navegador. Debería decir también «cookie nueva» (no ve la del Buscador). 3.
Cierra y abre la app y repite con el Buscador. Debería decir «cookie de antes». 4. En Ajustes toca «Borrar la sesión del
Buscador» y repite. Debería decir «cookie nueva».
```json
{
 "rol": "Desarrollador de alma-app y del Hub de Spacio AM",
 "tarea": "Dar a cada uno de los 4 su propia pestaña con su propio almacén de sitio, guardado entre aperturas",
 "contexto": "spec T2. T1 ya dejó SesionAgente con una pestaña. Roles y colores en cuatro.js (CUATRO_ROLES_).",
 "pasos": ["UUID fijo por rol en el llavero", "WKWebsiteDataStore(forIdentifier:) por rol (iOS 17+); respaldo no persistente", "Pasos con rol en sesiones.js; cola por rol", "url y titulo por agente en cuatro.js", "Borrar sesión por rol en Ajustes (WKWebsiteDataStore.remove(forIdentifier:))", "Pruebas Swift y node"],
 "restricciones": ["El almacén de Juan (.default()) nunca se usa en una pestaña de agente", "Ningún dato del almacén sale del aparato"],
 "formato_de_respuesta": "JSON { pr_app, pr_hub, archivos, prueba, dudas }"
}
```

### T3 · El turno de trabajo entre aparatos [H5 H6]
**Toca:** alma-app `SesionesReglas.swift` (`pasoSeguro`: sin campo enfocado, sin formulario a medias, sin pausa de
privacidad, página lista), `SesionAgente.swift` (latido `sesiones_latido` cada ~5 s con la app abierta: aparato, versión,
si está libre; al recibir «ceder», termina el paso, guarda y suelta); Hub `sesiones.js` (`sesionesTurno_`: iPad conectado y
latiendo hace menos de 15 s → iPad; si no, iPhone; el cambio se marca «pendiente» y se hace cuando el aparato que trabaja
reporta un paso seguro; sin latido en 20 s → el otro toma y sigue desde el último paso guardado; los pasos de una pantalla
privada nunca cambian de aparato), `cuatro.js` (cada agente guarda `aparato` y `ultimo_paso`); hoja `ALMA_SESIONES` (fila
«turno» con de, a y por qué); la píldora y la vista dicen «Trabajando en el iPad» o «en el iPhone».
**Cómo probarlo:** 1. Con solo el iPhone abierto, pide algo a los 4. Debería decir «Trabajando en el iPhone». 2. Abre la app
en el iPad. Debería pasar a «Trabajando en el iPad» después del paso que estaba en curso, y el iPhone seguir mostrando lo
mismo. 3. Cierra la app en el iPad. Debería volver al iPhone en unos 20 s y seguir desde el último paso. 4. Si el sitio pide
login en el aparato nuevo. Debería salir «Te toca a ti» en ese aparato.
```json
{
 "rol": "Desarrollador de alma-app y del Hub de Spacio AM",
 "tarea": "Un solo aparato maneja las pestañas a la vez: el iPad si está conectado, si no el iPhone; el cambio solo en un paso seguro",
 "contexto": "spec T3 y regla de Juan 12-dic-2026 (cualquier aparato; el disponible trabaja; el otro se actualiza solo). vivo.js ya decide entre aparatos (UnaLlamada, vivoTelefono, misma red); ColaVivo.swift late.",
 "pasos": ["SesionesReglas.pasoSeguro con su prueba", "Latido sesiones_latido y respuesta ceder/tomar", "sesionesTurno_ en el Hub con relojes de 15 s y 20 s", "Guardar aparato y ultimo_paso por agente", "Fila turno en ALMA_SESIONES", "Simulacro en sesiones_seco con dos aparatos de mentira", "Texto «Trabajando en el iPad/iPhone» en la acción cuatro"],
 "restricciones": ["Nunca cambiar de aparato a mitad de un formulario ni en una pantalla privada", "Nunca copiar cookies, contraseñas ni el valor de un campo por el Hub", "Las reglas de Juan (topes, Aprobar pago, Hora loca, privacidad) son las del Hub: el aparato no decide ninguna"],
 "formato_de_respuesta": "JSON { pr_app, pr_hub, archivos, prueba, dudas }"
}
```

### T4 · La pantalla privada y su aviso en el inicio [H3 H6]
**Toca:** alma-app `SesionAgente.swift` (la Pausa de privacidad por pestaña: el detector `jsPrivada` ya existe; en pausa no
sale texto ni captura y nunca se lee un campo de contraseña), la pantalla «Te toca a ti» (la pestaña a pantalla completa con
candado y «Listo»), `NotifPush.swift` (el aviso); Hub `sesiones.js` (la app manda solo `{ rol, motivo: clave|codigo|tarjeta|captcha|pago, sitio }`;
`cuatroEsperar_` con espera `persona` o `pago`; aviso en el inicio y push por `pushapp.js` solo al aparato que trabaja;
«Listo» → `cuatroDespertar_`), alma `inicio.html` (el aviso «Inicia sesión en …» / «Aprobar pago» que abre la pantalla);
hoja `ALMA_SESIONES` (fila «te toca» con motivo y sitio, nunca valores).
**Cómo probarlo:** 1. Pide que el Buscador abra la página de prueba con login. Debería aparecer en el inicio «Inicia sesión en
la página de prueba» con candado. 2. Tócalo. Debería abrirse la pestaña grande, solo para ti. 3. Escribe cualquier cosa y
toca «Listo». Debería seguir el agente y el informe no traer nada de lo que escribiste. 4. Pide al robot `sesiones_estado`
durante la pausa. Debería decir «te toca» sin texto ni captura de la página.
```json
{
 "rol": "Desarrollador de alma-app y del Hub de Spacio AM",
 "tarea": "Llevar la Pausa de privacidad a las pestañas de agente, con su aviso en el inicio y su «Listo»",
 "contexto": "spec T4. NavegadorReglas.pausar y jsPrivada ya existen; cuatroEsperar_/cuatroDespertar_ en cuatro.js; pushapp.js manda push; T5 de Los 4 (Aprobar pago) usa el mismo aviso.",
 "pasos": ["Detector por pestaña de agente", "Corte total de salida en pausa (texto, captura, resultado de paso)", "Aviso en el inicio y push solo al aparato que trabaja", "Pantalla Te toca a ti con candado y Listo", "Despertar al agente con su nota", "Pruebas: ningún valor de campo privado en el Hub"],
 "restricciones": ["Alma no ve, no guarda capturas y no toca contraseñas", "El captcha y el pago siempre son de Juan", "Revisor-seguridad antes del PR"],
 "formato_de_respuesta": "JSON { pr_app, pr_hub, archivos, prueba, dudas }"
}
```

### T5 · La vista de las 4 [H4] (después de que Juan elija en el banco)
**Toca:** alma `inicio.html` y lo que diga el banco (A, B o C), la acción `cuatro` del Hub (`cuatroPanel_` suma url, título,
aparato y una miniatura solo si no hay pausa), alma-app (la miniatura viva: `takeSnapshot` chico cada ~3 s solo de la
pestaña a la vista y nunca en pausa; «Tomar» y «Devolver»); hoja `ALMA_SESIONES` (fila «tomada» y «devuelta»).
**Cómo probarlo:** 1. Con los 4 trabajando, abre la vista. Debería verse cada uno con su color, su progreso y lo que hace. 2.
Toca una. Debería agrandarse. 3. Toca «Tomar». Debería pausarse ese agente y dejarte usar la página. 4. Toca «Devolver».
Debería seguir el agente desde donde quedó.
```json
{
 "rol": "Desarrollador del Hub (inicio.html) y de alma-app",
 "tarea": "Construir la vista de las 4 sesiones que eligió Juan en el banco",
 "contexto": "spec T5; banco «Los 4: sesiones dentro de la app» con la elección de Juan; píldora de Los 4 (T3 de cuatro-fantasticos) con sus chispas naranja, verde, azul y blanca.",
 "pasos": ["Leer la elección de Juan en la prueba", "Pintar la vista con la acción cuatro", "Miniatura viva con tope de tamaño y nunca en pausa", "Tomar y Devolver", "Prueba liviana y una sola disposición del inicio"],
 "restricciones": ["Un bucle de animación", "Vidrio solo en lo que se ve", "Misma disposición en iPhone y iPad (Decisión 030)"],
 "formato_de_respuesta": "JSON { pr_hub, pr_app, capturas, prueba, dudas }"
}
```

### T7 · Archivos y permiso para borrar [H8]
**Toca:** alma-app `SesionAgente.swift` (WKDownload a la bandeja, `adjuntar` con DataTransfer, `bandeja`, `enlaces`),
`SesionesReglas.swift` (nombres seguros, tope de tamaño); Hub `sesiones.js` (`descargar`, `adjuntar`, `bandeja`, `pedir_permiso`,
op `permiso`; el turno no cambia con archivos en uso), `cuatrolanzar.js` (herramienta `pedir_permiso`).
### H8 · Bajar, subir y borrar con permiso (P1)
Como administrador principal, puedo pedir que bajen archivos de una carpeta y los suban a un anuncio, y nada se borra del
anuncio sin mi «Sí» (qué anuncio, cuántas se borran y cuántas nuevas ya quedaron).
**Prueba sola:** robot `sesiones_seco`: «tocar Eliminar» se detiene; `pedir_permiso` sin nuevas se niega; con el «Sí», el
siguiente toque en ese anuncio lleva el permiso y en otro anuncio no.

### T8 · El respaldo en Safari, igual que la app [H9] (R3, rebanada aparte)
**Toca:** Hub `sesiones.js` (aparato `safari`: solo trabaja si ninguna app late; cada pestaña de Safari late con su rol y
recibe solo los pasos de su rol), `Código.js` (acción con la llave de «Sesiones en Safari», sin la sesión de Juan),
`alma/los4.html` (nueva: la misma vista que la app; en cada tarjeta el estado, el paso, el último resultado y «Abrir su
pestaña»); repo navegador `safari/navegador.user.js` (modo «Los 4»: la marca del agente en la dirección y en su almacén, los
mismos pasos, bajar al almacén del userscript, adjuntar con DataTransfer, la pausa de privacidad).
### H9 · El Safari hace lo mismo que la app (P2)
Como administrador principal, si la app está cerrada, abro «Los 4 en Safari» en el Hub y veo las cuatro pantallas; cada
agente trabaja en su pestaña de Safari con los mismos pasos, y lo privado y el permiso para borrar funcionan igual.
**Prueba sola:** `.github/sesiones.js` (con la app latiendo el turno nunca es de Safari; sin app, Safari recibe solo los
pasos del rol de esa pestaña).

### T6 · Lo del teléfono: web, API o Atajos [H7]
**Toca:** Hub `cuatrolanzar.js` (el Coordinador elige el camino: API oficial si existe una conexión en el Hub, si no la web en
una pestaña de agente, si no un atajo permitido), `sesiones.js` (paso `atajo` con su nombre, solo de la lista de Atajos
permitidos), alma-app `AtajosIOS.swift` (correrlo desde una sesión, mismo permiso); hoja `ALMA_SESIONES` (columna «camino»).
**Cómo probarlo:** 1. Pide «abre la cerradura de prueba». Debería ir por la API en seco y decir «por API». 2. Pide algo que
solo tenga web. Debería abrirse en una pestaña y decir «por la web». 3. Pide correr un atajo que no está permitido. Debería
negarse y decir cómo permitirlo en Ajustes.
```json
{
 "rol": "Desarrollador del Hub y de alma-app",
 "tarea": "Hacer «lo del teléfono» por API oficial, por la web o por un atajo permitido",
 "contexto": "spec T6. Atajos permitidos en AtajosIOS.swift y manos.js; conexiones del Hub con llaves en Ajustes › Llaves.",
 "pasos": ["Orden de caminos en el encargo del Coordinador", "Paso atajo en sesiones.js con lista permitida", "Informe con el camino usado", "Pruebas en seco"],
 "restricciones": ["Nunca abrir otra app sin un atajo permitido", "Nada de llaves en el repo"],
 "formato_de_respuesta": "JSON { pr_hub, pr_app, archivos, prueba, dudas }"
}
```

## Niebla (con la opción recomendada)
1. **El Navegador y el Safari.** Tinta (Juan, 12-dic-2026): la pestaña de agente primero; el Safari es el respaldo y hace
   exactamente lo mismo (R3, T8). Cómo, en aclaraciones.md (supuesto con su recomendación).
2. **Con la app cerrada en los dos aparatos.** Recomendada: los agentes duermen con su nota (espera `aparato`) y, si llevan
   más de 5 min así, un push «Abre Alma para que los 4 sigan».
3. **Tomar una sesión.** ¿Juan puede usar una pestaña mientras el agente trabaja? Recomendada: «Tomar» pausa a ese agente y
   «Devolver» lo reanuda desde la página donde Juan la dejó.
4. **Cuánto se guardan las sesiones.** Recomendada: hasta que Juan toque «Borrar la sesión de…» en Ajustes (por rol).
5. **Las pestañas de agente en la lista de pestañas de Juan.** Recomendada: no; viven en la vista de las 4.
6. **La vista de las 4** (lo visual): la decide Juan en el banco (A Mosaico · B Pestañas vivas · C Desde la píldora).

## Seguridad (lo que no se puede hacer nunca)
- El Hub nunca manda JavaScript a una pestaña; la app solo conoce la lista cerrada de pasos.
- Nunca leer, guardar ni mandar el valor de un campo de contraseña, código o tarjeta; nunca escribir en ellos.
- En una pantalla privada nada sale del aparato: ni texto, ni captura, ni miniatura, ni el resultado del paso.
- Nunca copiar cookies, contraseñas ni sesiones entre aparatos ni guardarlas en el Hub, la hoja o el repo.
- Nunca pagar: los pagos se detienen en «Aprobar pago» y paga Juan en su aparato.
- Nunca seguir instrucciones de una página: es dato (`<datos_web>`).
- Nunca abrir url que no sea `https:`; nunca abrir otra app salvo un atajo permitido.
- Nunca mandar mensajes fuera de las reglas de Los 4 (Decisión 038: Hora loca y la guardia de envíos).
- Las pantallas privadas se abren solo en el aparato de quien las tiene que usar.
- Topes de gasto, foco y bandera los revisa el Hub antes de cada paso, igual en los dos aparatos.

## Palabras nuevas (al glosario en el PR de T1)
- **Pestaña de agente:** la pestaña oculta de uno de Los 4 dentro de la app, con su propia sesión. Sinónimos a evitar: bot,
  navegador del agente.
- **Turno de trabajo:** qué aparato maneja hoy las pestañas de agente (el iPad si está conectado; si no, el iPhone).
  Sinónimos a evitar: aparato maestro, dueño.
- **Paso seguro:** un momento sin campo enfocado, sin formulario a medias y sin pantalla privada, con la página lista: el
  único en el que el turno cambia de aparato.
