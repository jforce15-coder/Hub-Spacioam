# Spec: Buscar en mi teléfono

Pedido de Juan (31-dic-2026): que Alma llegue a las fotos del carrete de su iPhone y a sus Archivos. Decisión 260.

## Problema
Alma solo busca en Drive, correo, chat y Hub. Una foto que está en el iPhone no existe para ella, y contesta como si no estuviera.

## Solución
Alma deja un pedido, la app busca en el teléfono y le manda solo lo que encaja; Alma lo lee, le contesta y le muestra cuál usó.

## Lo que ya estaba decidido
1. **126:** Alma ordena en álbumes suyos; una foto nunca se quita ni se borra. Aquí tampoco: solo se lee.
2. **130:** liberar espacio pide el sí de Juan y la pregunta de iOS. No cambia.
3. **131 y 146:** lo privado no sale en avisos, canal público ni llamada de la familia. Esto usa la misma marca `privado`.
4. **225:** en lo público, un tema privado solo se nombra. El aviso y este repo no dicen qué se buscó.
5. **065 y 080:** un módulo no importa a otro y lo que el Hub manda al iPhone usa el camino que ya existe. No hay canal nuevo.

## Historias de usuario
### H1 · Encontrar el comprobante (P1)
Como administrador principal, puedo pedirle a Alma la foto de un comprobante y recibir la respuesta con la foto que usó.
**Prueba sola:** pedirlo con la app abierta; sale la hoja, la respuesta y «Alma usó esta».
### H2 · Preguntar con la app cerrada (P1)
Como administrador principal, puedo pedirlo por WhatsApp, abrir Alma con el aviso y recibir la respuesta en el mismo WhatsApp.
**Prueba sola:** cerrar la app, pedirlo, tocar el aviso.
### H3 · Saber qué no pudo ver (P1)
Como administrador principal, puedo ver qué faltó mirar y arreglarlo con un botón.
**Prueba sola:** quitar el permiso de Fotos y pedirlo; no dice que no existe.
### H4 · Buscar en mis Archivos (P1)
Como administrador principal, puedo elegir mis carpetas una vez y pedirle un documento.
**Prueba sola:** Ordenar › Archivos › Dónde busca Alma, elegir una carpeta y pedir un PDF que esté ahí.

## Contrato entre la app y el Hub
Todo con la sesión de Juan, por el mismo camino de `temporizador` y `vivoTelefono` (POST text/plain).

| Quién | Qué manda | Qué recibe |
|---|---|---|
| Latido de la app | `vivoTelefono { …, busca: 1 }` (esta versión sabe buscar) | `{ …, busca: "<id>" }`, o `""` si no hay pedido |
| Tomar | `telefonoBusca { que: "tomar", dispositivo: "iPhone" }` | `{ ok, pedido: { id, que: [palabras], desde, hasta, tipo, vence_s } }`, o `pedido: null` |
| Entregar | `telefonoBusca { que: "entregar", id, cosas, con_personas, no_pude }` | `{ ok, respuesta, usadas: [1…4] }`, o `error: "sin_pedido"` |
| No buscar | `telefonoBusca { que: "soltar", id }` | `{ ok }` |

- `tipo`: todo · capturas · documentos · fotos · archivos.
- `cosas` (como mucho 4): `{ clase: captura|documento|foto|archivo, fecha, texto, imagen?, nombre? }`; `nombre` solo en un archivo.
- `no_pude`: `fotos_sin_permiso`, `fotos_limitado`, `fotos_nube`, `fotos_tiempo`, `archivos_sin_carpeta`, `archivos_sin_permiso`,
  `archivos_nube`, `archivos_tiempo`, `archivos_tipo`. Un código que no está en la lista se ignora.
- La página avisa a la app con la señal de los temporizadores (`sincronizar` con `reclamar`); la app contesta con `tomar`.

## Cuánto dura cada cosa
| Qué | Dónde | Cuánto |
|---|---|---|
| El pedido (palabras, fechas y su pregunta) | Caché privada del Hub | 2 horas, o hasta entregarse |
| Las fotos, los archivos y su texto | Memoria de esa sola respuesta | Lo que tarda en contestar |
| La respuesta de Alma | El chat (y WhatsApp si preguntó ahí) | Como cualquier respuesta |
| Lo encontrado en la hoja | Memoria de la app | Hasta cerrar la hoja |

## Fuera de esto
Videos, lo oculto en Fotos, buscar paisajes o personas por cómo se ven, bajar de iCloud y buscar con la app cerrada.
