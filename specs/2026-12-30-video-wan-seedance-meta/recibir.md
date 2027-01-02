# Recibir: video-wan-seedance-meta
**Pedido tal cual:** «Estoy pensando cancelar la subscripcion de higgsfield y conseguir acceso a los modelos de video e imagen por medio de API» · «Para video necesiton que usemos WAN, Serdánce y el modelo de meta» · de la imagen: «Y si la generamos con meta o con Google. La nitidez es muy buena y el costo es menor» (Juan, 30-dic-2026, en la sesión).
**En una frase, con palabras del glosario:** Que la **Ruta propia** haga video por tres **motores de generación** (Wan, Seedance y Meta) e imagen por dos (Google y Meta), cada uno con la API oficial de su proveedor.
**Para quién es y qué le pasa hoy:** Juan, el administrador principal. Hoy Seedance solo le llega dentro de Higgsfield, que piensa cancelar, y el modelo de Meta no le llega por ningún lado.
**Qué se sabe ya (hechos con su fuente):**
- La Ruta propia ya hace imágenes por Google y videos simples por Wan, con una sola puerta y su gasto anotado (`apps-script/generador.js`, Decisión 102).
- Higgsfield no tiene API para el Hub: lo genera una sesión y se anota a mano (Decisión 102).
- Seedance tiene API oficial de ByteDance: BytePlus ModelArk, su plataforma internacional. Meta tiene API pública directa: Meta Model API, con Muse Video y Muse Image. Detalle, enlaces y fecha en `investigacion.md`.
- Las llaves se cargan en Ajustes › Llaves (`apps-script/llaves.js`); nunca van en el chat ni en el código.
- Alma no tiene hoy una herramienta que llame al generador: su `hacer_video` es el Estudio de motion (anima un guion y solo pide arte fijo por `generarImagen_`). El generador se usa por el robot (`generar_video`, `generar_imagen`).
**Qué queda fuera:** cancelar Higgsfield (lo decide Juan) · abrir cuentas o aceptar condiciones de un proveedor · cualquier llamada de verdad a un proveedor · una herramienta nueva de Alma para pedir un clip (ticket T8, con sus preguntas).
