# Recibir: camino-c-real
**Pedido tal cual:** «Un skill es una serie de pasos ya conocidos: le quitamos el razonamiento para que solo sea ejecución; debería gastar menos, no más.» Y «sí» a llevar el camino C de la prueba A/B a los caminos reales de Alma, con una llamada corta final para que el texto no salga seco (Juan, 8-dic-2026).
**En una frase, con palabras del glosario:** la skill ejecutada (camino C) corre en las rutas reales por una sola función, y cuando el script ya arma la respuesta, la llamada corta final calienta su texto sin tocar los datos.
**Para quién es y qué le pasa hoy:** el administrador principal. Las preguntas de leer de siempre (respuestas instantáneas) ya se contestan sin IA, pero por escrito la frase de plantilla sale seca (en la prueba A/B el juez ciego le puso 17,5 de 20 a ese texto).
**Qué se sabe ya (hechos con su fuente):**
- Prueba A/B (apps-script/pruebaab.js): B descubre la skill en 3 llamadas; C hace a lo más 1 y cuesta cerca de 17 veces menos; con la respuesta completa, 0 llamadas pero texto seco.
- IA_USO, 7 días al 7-dic-2026 (robot ia_cache, solo números): «Chat operativo» es la ruta que más gasta (30 % del gasto de Claude, ~21 000 tokens por llamada); «Chat · completo tras el rápido» 3,8 %; «Chat · camino rápido» 0,1 %.
- Vigilante de solicitudes (robot solicitudes_tipos, semana al 7-dic): 12 % de los pedidos son búsquedas y 45 % charla; la mayoría por llamada o calle.
- Las 5 preguntas de leer de siempre ya son C con cero llamadas (apps-script/instantaneas.js: ≈280 de ~1500 pedidos en dos semanas): reglas fijas, lectura fija y frase fija.
- leer_playbook (persona.js, agente.js) es el único «descubrir el procedimiento» del chat, y los playbooks son de trabajos de un área (casi siempre con acciones: no van por C).
- Los agentes de área (agentes.js) revisan con su playbook en el prompt y proponen acciones: tampoco es leer y redactar.
**Qué no se sabe todavía:** cuántas instantáneas salen por escrito y cuántas por voz (INSTANT_USO no separa el canal); si en la voz también conviene calentar.
