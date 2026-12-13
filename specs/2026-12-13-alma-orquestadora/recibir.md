# Recibir: alma-orquestadora
**Pedido tal cual:** «Necesito que haya un orquestador, que en este caso va a ser Alma, que una vez que le demos la
solicitud, tiene que encontrar cuál es la forma más eficiente para ejecutar esa tarea. Nos estamos demorando mucho en
navegación, en hacer cambios y todo. Tenemos que hacer rápidas esas navegaciones, no tan rápidas que activen alarmas, pero
rápidas para ejecutar.» (Juan, 13-dic-2026, a la sesión de Claude).
Y el mismo día: «cuando estamos dando una instrucción se está yendo directamente a la ejecución y debe haber un proceso
donde alguien revise, planifique la mejor ruta y después ejecute».

**En una frase, con palabras del glosario:** antes de hacer un pedido, Alma arma un **plan** con la **escalera de caminos**
(lo que ya sabe o una **receta** → API o conector → robot del Hub → **Navegador** → Juan), lo **revisa** y recién entonces lo
ejecuta; y el Navegador, cuando hace falta, va rápido con **ritmo de persona**.

Ojo con las palabras: en el glosario, **Alma orquestadora** ya es el modelo de negocio (Alma trae al cliente y lo reparte,
20-nov-2026). Lo que Juan llamó hoy «el orquestador» se llama **escalera de caminos** y el paso previo, **plan antes de
ejecutar** (las dos entran al glosario en este PR). La carpeta conserva el nombre con que se abrió el trabajo.

**Para quién es y qué le pasa hoy:** para Juan (administrador principal). Los pedidos se van directo a ejecutar y se
demoran: cada paso del Navegador tarda varios segundos y a veces se elige el Navegador cuando había un camino más corto.

**Qué se sabe ya (hechos con su fuente):**
- Hoy, para editar una regla de Hospitable, se fue por el Navegador (Safari del iPad con el userscript 0.4.0) y tardó mucho;
  al final el editor nuevo de Hospitable no guardó lo escrito por máquina (informe de la sesión del 13-dic). La receta que sí
  guarda: nav_reemplazar, una tecla en el editor, esperar 4 s y salir del editor (coordinador, 13-dic).
- Medido hoy con Playwright y el centro de verdad (repo navegador, pruebas/velocidad/, 700 ms de demora por llamada):
  editar una regla en 6 pasos tardaba **23,4 s** (unos 3,9 s por paso), y **tocar un enlace que cambia de página no
  contestaba: 50,7 s y error** (el userscript solo anotaba abrir y atrás; un toque que se iba de página nunca mandaba
  resultado y el centro esperaba 45 s).
- De dónde salía el tiempo (código de main, navegador 5dc8774): el userscript preguntaba al centro cada 2,5 s
  (safari/navegador.user.js, POLL_MS); después de tocar dormía 1,2 s, de escribir 0,8 s, de reemplazar 0,6 s, de una tecla
  0,6 s, de bajar 0,5 s; al cargar una página nueva 0,8 s y, si la página no se recargaba, 5 s fijos; cada respuesta traía la
  página entera (hasta 300 elementos y 4 000 letras); el centro miraba la caché cada 400 ms (apps-script/Code.gs, cmd_).
- Los 4 tardaron buscando «los cambios de Claudio» en la bandeja cuando el contexto ya estaba en el pedido (coordinador, 13-dic).
- Los enlaces públicos de los anuncios de Airbnb salen de Hospitable por API sin abrir el navegador (coordinador, 13-dic).
  La conexión con Hospitable (MCP) lee las reglas de mensajes (get-messaging-rules) pero no tiene cómo cambiarlas: para
  editarlas sigue haciendo falta el Navegador (lista de herramientas del conector, 13-dic).
- Piezas que ya existen: **Recetas** (apps-script/recetas.js: lo que Alma repite sin IA), **Camino C** (caminoc.js: la skill
  sin razonamiento), **Camino rápido** (rapido.js), **Los 4 Fantásticos** (cuatrolanzar.js: el Navegador va primero por la
  conexión directa con Hospitable y después por su pestaña), **Esfera de encargo** (esfera.js), **Mejora continua de Macros**
  (mejoramacros.js), el registro de **Hábitos** en espera (pjmxhf4z68669) y el **Departamento de Navegación** (repo
  navegador: userscript, centro y MCP).
- Los 4 en Safari ya tienen su propio ritmo (1,5 s mínimo entre acciones y de 0,6 a 1,8 s al azar; navegador.user.js, conRitmo).

**Qué no se sabe todavía:** si Juan quiere ver el plan y dar su sí antes de cada ejecución o solo verlo; cuántas tareas a la
vez acepta en paralelo; si un camino que funcionó se vuelve receta solo o con su sí (preguntas en aclaraciones.md).
