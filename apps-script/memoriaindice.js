/* Spacio AM · Índice de la memoria (Juan, 10-dic-2026: «un índice único de la memoria, como la bóveda de Chase», ajustes del
   mapa «Una conversación con Alma»). Un mapa único de dónde vive cada recuerdo de Alma, como el index.md de la bóveda.
   La secretaria lo lee con la herramienta indice (solo por escrito) antes de buscar algo viejo. */

var MEMORIA_INDICE_ = [
  { id: 'chat', que: 'Chat único con Alma (lo que hablamos, por escrito y por llamada)', donde: 'hoja ALMA_OPERATIVO (opGuardar_, Código.js)', cuando_buscar: 'qué dijimos hoy o hace pocos días' },
  { id: 'fresca', que: 'Memoria fresca (últimas llamadas y menciones)', donde: 'propiedad MF_<correo> (memoriafresca.js)', cuando_buscar: 'lo de las últimas horas' },
  { id: 'cerebro', que: 'Cerebro de Alma (todo lo viejo, por significado)', donde: 'BigQuery alma_cerebro.pedazos con embeddings (cerebro.js)', cuando_buscar: 'algo de hace semanas o meses' },
  { id: 'amano', que: 'A la mano (paquetes listos: limpieza, ruta, socio, reserva)', donde: 'caché del script (amano.js)', cuando_buscar: 'la operación de hoy, al instante' },
  { id: 'recetas', que: 'Recetas (pedidos repetidos y cómo se hacen)', donde: 'hoja ALMA_RECETAS (recetas.js)', cuando_buscar: 'cómo se hizo antes un pedido igual' },
  { id: 'temas', que: 'Temas (hilos abiertos por asunto)', donde: 'hoja ALMA_TEMAS (temas.js)', cuando_buscar: 'en qué quedó un asunto' },
  { id: 'micro', que: 'Microproyectos (pedidos a Claudio y su avance)', donde: 'hoja ALMA_MICROPROYECTOS (microproyectos.js)', cuando_buscar: 'qué se le pidió a Claudio' },
  { id: 'recibos', que: 'Recibos de cada pedido y consumo de IA', donde: 'hojas ALMA_RECIBOS (recibos.js) e IA_USO (Código.js)', cuando_buscar: 'qué se pidió, con qué cerebro y cuánto costó' },
  { id: 'fuente', que: 'Fuente única de Alma (quién es, reglas, audiencias)', donde: 'playbooks/alma.json del repo', cuando_buscar: 'cómo debe actuar Alma' }
];
function memoriaIndiceTexto_() {
  return MEMORIA_INDICE_.map(function (l) { return '· ' + l.que + ': ' + l.donde + ' (búscalo cuando ' + l.cuando_buscar + ')'; }).join('\n').slice(0, 1500);
}
