/* Los kits que usa Alma (kits/README.md). Lo arma node tools/kits.js --catalogo desde kits/; no se edita a mano.
   La herramienta «kit» (kitsalma.js) los lee de aquí: el Apps Script no lee el repo. */
var KITS_DATOS_ = {
 "kits": [
  {
   "id": "evaluar-idea",
   "nombre": "Evaluar una idea",
   "para_que": "Decidir con evidencia si una idea merece inversión antes de construir nada; si va, pasa al kit construir.",
   "cuando": [
    "Juan comparte una idea, un video o un repo para ver si nos sirve",
    "una mejora grande con costo o riesgo que no se conoce",
    "comparar opciones (modelos, proveedores, planes)"
   ],
   "no_cuando": [
    "Juan ya dijo que se hace (construir)"
   ],
   "estado": "probado",
   "veredictos": {
    "bueno": [
     "va",
     "se cae"
    ],
    "otros": [
     "falta aclarar"
    ]
   },
   "sigue_con": "construir",
   "fases": [
    {
     "id": "recibir",
     "que_hace": "Pasar el pedido crudo (lo que dijo Juan, un enlace, un aviso de Alma, un issue) a una nota clara.",
     "hecha_cuando": "La frase del pedido usa palabras del glosario y cada hecho dice de dónde salió."
    },
    {
     "id": "investigar",
     "que_hace": "Juntar evidencia a favor y en contra: el código, las hojas, el historial de PRs e issues, el registro, y fuera si hace falta.",
     "hecha_cuando": "Cada afirmación tiene su fuente (archivo:línea, PR, issue, enlace o acción del robot)."
    },
    {
     "id": "definir",
     "que_hace": "Decir el problema sin la solución: a quién le pasa, qué le duele, qué sería un éxito y qué queda fuera.",
     "hecha_cuando": "El éxito se puede medir y no nombra una tecnología."
    },
    {
     "id": "dar-forma",
     "que_hace": "Dos o tres caminos posibles con su costo, su riesgo y cuánto vale la pena invertir. Sin diseño técnico todavía.",
     "hecha_cuando": "Hay al menos dos caminos y uno recomendado con su porqué."
    },
    {
     "id": "decidir",
     "que_hace": "Aplicar la compuerta: va, falta aclarar o se cae. Si va, se pasa al kit que construye; si se cae, queda escrito por qué.",
     "hecha_cuando": "El veredicto es uno de los del kit y tiene su porqué. Si toca dinero o lo que ve Juan, el veredicto lo da Juan."
    },
    {
     "id": "cierre",
     "que_hace": "Anotar el veredicto final en estado.json y en el registro (proyecto_upsert), y la retro del kit: qué le faltó o sobró. Si algo se repite, se cambia la receta del kit en el mismo PR o en uno corto.",
     "hecha_cuando": "estado.json tiene veredicto y el registro de proyectos está al día."
    }
   ]
  },
  {
   "id": "operacion",
   "nombre": "Pedido de operación",
   "para_que": "Llevar un pedido del día a día de las propiedades (un dato que cambió, una gestión con un proveedor, una reparación que coordinar) desde lo que dijo Juan hasta comprobar que quedó hecho.",
   "cuando": [
    "Juan pide algo de una propiedad, un huésped, el equipo o un proveedor que toma más de un paso",
    "cambió un dato de operación (un número de recepción, un código, un horario) y hay que ponerlo al día donde se usa",
    "coordinar una reparación, una compra o una visita y confirmar que pasó"
   ],
   "no_cuando": [
    "cambiar el código del Hub o de la app (construir o arreglar, en una sesión de Claude)",
    "decidir si una idea vale la pena antes de hacerla (evaluar-idea)",
    "algo de un solo paso: se hace directo, sin kit"
   ],
   "estado": "nuevo",
   "veredictos": {
    "bueno": [
     "hecho"
    ],
    "otros": [
     "no se pudo",
     "abandonado"
    ]
   },
   "sigue_con": "",
   "fases": [
    {
     "id": "recibir",
     "que_hace": "Pasar el pedido crudo (lo que dijo Juan, un enlace, un aviso de Alma, un issue) a una nota clara.",
     "hecha_cuando": "La frase del pedido usa palabras del glosario y cada hecho dice de dónde salió."
    },
    {
     "id": "investigar",
     "opcional": true,
     "que_hace": "Juntar evidencia a favor y en contra: el código, las hojas, el historial de PRs e issues, el registro, y fuera si hace falta.",
     "hecha_cuando": "Cada afirmación tiene su fuente (archivo:línea, PR, issue, enlace o acción del robot)."
    },
    {
     "id": "aclarar",
     "opcional": true,
     "que_hace": "Buscar lo que quedó en niebla en lo escrito y resolverlo: los hechos se averiguan; las decisiones se le preguntan a Juan, una a la vez, máximo 3, con la opción recomendada. Las respuestas se escriben de vuelta en el archivo.",
     "hecha_cuando": "No queda ningún [ACLARAR] en spec.md, o lo que queda está anotado como supuesto."
    },
    {
     "id": "hacer",
     "que_hace": "Hacer lo pedido con las herramientas de siempre (Hola, Hospitable, el calendario, una tarea al equipo). Un mensaje a un huésped, al equipo o a un tercero sale solo con el sí de Juan para ese texto exacto.",
     "hecha_cuando": "Cada paso del pedido está hecho o tiene escrito por qué no, y lo que espera a otra persona dice a quién y desde cuándo."
    },
    {
     "id": "comprobar",
     "que_hace": "Mirar en la fuente que lo pedido ya pasó: el dato nuevo se ve donde se usa, la tarea está cerrada, el proveedor confirmó, el envío llegó.",
     "hecha_cuando": "Hay un veredicto con su fuente: comprobado, a medias (qué falta) o no pasó."
    },
    {
     "id": "cierre",
     "que_hace": "Anotar el veredicto final en estado.json y en el registro (proyecto_upsert), y la retro del kit: qué le faltó o sobró. Si algo se repite, se cambia la receta del kit en el mismo PR o en uno corto.",
     "hecha_cuando": "estado.json tiene veredicto y el registro de proyectos está al día."
    }
   ]
  }
 ]
};
