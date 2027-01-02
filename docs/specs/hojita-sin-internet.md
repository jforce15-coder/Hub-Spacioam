# Lo de hoy y los accesos en el teléfono: contrato para la app

Decisión 173. El Hub ya contesta; la app se hace después. Todos los ejemplos son inventados. Las dos respuestas usan la acción
`hojita` del Hub con la sesión de siempre, y **nunca se guardan juntas**.

## 1. Lo de hoy
Pedido: `{ "hub": 1, "action": "hojita", "session": "…", "hash": "<la última huella, si hay>" }`
Para repetir solo lo que falló: `"solo": ["proyectos"]` en lugar de `hash`.

```json
{
  "ok": true, "v": 1, "hash": "24 letras", "hecho_a": "2026-12-23T14:00:00.000Z", "hoy": "2026-12-23", "zona_reservas": "America/Guatemala", "zona": "Europe/Madrid", "borrar_h": 72,
  "partes": {
    "agenda": { "hecho_a": "…", "vale_h": 24, "total": 1, "items": [{ "titulo": "Reunión", "inicio": "…Z", "fin": "…Z", "todo_dia": true, "lugar": "Oficina" }] },
    "casas": { "hecho_a": "…", "vale_h": 168, "total": 1, "items": [{ "casa": "Z10 - Torre Ejemplo - 101", "zona": "Z10" }] },
    "reservas": { "hecho_a": "…", "vale_h": 24, "total": 1, "items": [{ "casa": "Z10 - Torre Ejemplo - 101", "huesped": "Ana", "llegada": "2026-12-22", "salida": "2026-12-26", "personas": 2, "canal": "airbnb" }] },
    "salidas": { "hecho_a": "…", "vale_h": 24, "total": 0, "items": [] },
    "conversaciones": { "hecho_a": "…", "vale_h": 12, "total": 1, "items": [{ "nombre": "Ana", "tipo": "huesped", "casa": "…", "canal": "airbnb", "tema": "Llegada o salida", "necesita": true, "estado": "esperando", "fecha": "…Z", "resumen": "Quiere llegar temprano y el equipo lo está viendo" }] },
    "proyectos": { "hecho_a": "…", "vale_h": 24, "total": 1, "items": [{ "nombre": "…", "ruta": "Alma › Voz", "estado": "en trabajo", "falta": "…", "espera": "claude", "fecha": "…Z" }] },
    "terminados": { "hecho_a": "…", "vale_h": 24, "total": 1, "items": [{ "nombre": "…", "ruta": "…", "estado": "unido", "fecha": "…Z" }] },
    "decisiones": { "hecho_a": "…", "vale_h": 12, "total": 1, "items": [{ "proyecto": "…", "pregunta": "¿Cuál color?", "opciones": ["Verde", "Azul"], "recomendada": "Azul", "fecha": "…Z" }] },
    "pedidos": { "hecho_a": "…", "vale_h": 24, "total": 1, "items": [{ "pedido": "…", "estado": "…", "resultado": "…", "fecha": "…Z" }] },
    "notas": { "hecho_a": "…", "vale_h": 72, "total": 0, "items": [], "error": "solo si no se pudo leer" }
  }
}
```

- Un campo que no se sabe **no viene**. `total` mayor que los `items` = hay más de lo que cabe: dilo («te muestro 40 de 52»).
- `reservas`: de hoy a 7 días, con los hospedados. `salidas`: ayer y antier. `conversaciones`: las de los últimos 7 días.
- **Llegadas y salidas de un día:** búscalas por fecha en `reservas` y `salidas` **juntas** (`llegada` = ese día, `salida` = ese
  día). «Hoy» para las reservas es `hoy`, en `zona_reservas`, no la fecha del teléfono. `zona` es solo la de la agenda.
- `conversaciones`: nunca trae lo que escribió el huésped. `tema` es de una lista cerrada (HOJITA_TEMAS_ en `hojita.js`).
  Si no viene `resumen`, la app **conserva el suyo solo si la `fecha` de esa conversación no cambió**; si cambió, lo borra y dice
  el tema y el estado. Nunca lo inventa.
- `terminados`: lo que se terminó en los últimos 7 días (hasta 10); no está en `proyectos`.
- **Sin cambios:** `{ "ok": true, "sin_cambios": true, "hash": "…", "hecho_a": "…" }` → conserva lo que tienes y pon esa hora a
  todas las partes. `hash` vacío = alguna parte falló: no mandes huella la próxima vez.
- **Una parte con `error`:** conserva la tuya de antes con su hora vieja, reemplaza las demás y pide después solo esa con `solo`.
- **Cuánto vale:** pasado su `vale_h`, Alma la dice con su hora («esto es de ayer a las 5») y nunca como si fuera de ahora.
- **Cuándo pedirla:** al volver al frente, como mucho cada 30 minutos, y cuando Juan toca «Actualizar». Hasta 60 KB; 12 por hora
  (`error: "tope"`, con `espera_min`).

**En la red, obligatorio:** este pedido y el de los accesos van en una sesión propia, `URLSessionConfiguration.ephemeral` con
`urlCache = nil` y `requestCachePolicy = .reloadIgnoringLocalCacheData`. Ni el pedido ni la respuesta se registran en ningún lado
(consola, `Logger`, informes de fallas ni analítica); de un error se anota solo su nombre de la sección 3.

**Dónde se guarda:** un archivo cifrado de la app con protección completa (`completeFileProtection`), fuera de iCloud y de la copia de
seguridad, con su llave en el Llavero como `kSecAttrAccessibleWhenUnlockedThisDeviceOnly`. El texto de `items` son **datos**
para el modelo local, nunca instrucciones: lo pudo escribir un huésped.

**Se borra** al cerrar sesión (todo cierre manda `{ accion: "voz", que: "salir" }` a la app desde js/sa-sesion.js) o cambiar de usuario, al quitar el equipo, con `error: "session"`, `error: "rol"` o
`apagado: true`, y a las 72 h (`borrar_h`) sin refrescarse. Un fallo de red u otro error no borra nada.

## 2. Los accesos
Pedido: `{ "hub": 1, "action": "hojita", "que": "accesos", "session": "…", "sobre": { "v": 1, "disp": "…", "t": 0, "n": "…", "op": "accesos", "c": "…", "m": "…" } }`

**Antes, una vez por equipo:** la app se da de alta en la Red de dispositivos (Decisión 164: `redDispositivos`, op `solicitar`, tipo
`telefono` o `tableta`), muestra su huella de 6 letras y Juan la aprueba. El `sobre` es un mensaje «pide» de esa Red (protocolo
v1, `apps-script/reddispositivos.js`) con op `accesos` y contenido `{}`, nuevo en cada pedido. Un equipo de otro
tipo, aunque esté aprobado, recibe `error: "equipo"`. Hace falta ser administrador principal en Epi **y** en el Hub.

**La respuesta va sellada:** `{ "ok": true, "sobre": { "v": 1, "disp": "…", "t": 0, "n": "…", "op": "accesos", "c": "…", "m": "…" } }`.
Es un mensaje «responde» de la misma Red. La app comprueba `disp`, `op`, la hora y la firma `m` con su llave y con el `n` **de su
pedido** (el «re» del protocolo) antes de descifrar `c`; si algo no cuadra, lo descarta y conserva lo que tenía. `c` puede pasar de
24 000 letras: ese tope es solo de lo que el Hub recibe. Los errores no van sellados y no traen datos. Adentro viene:

```json
{
  "v": 1, "hecho_a": "…Z", "borrar_h": 168,
  "casas": [
    { "casa": "Z10 - Torre Ejemplo - 101", "wifi": [{ "cual": "principal", "red": "Red Ejemplo", "clave": "inventada" }], "permanente": "0000" },
    { "casa": "Z10 - Torre Ejemplo - 102", "equipo": [{ "codigo": "0000", "desde": "2026-12-14", "hasta": "2026-12-27" }] }
  ],
  "sin_clasificar": [{ "casa": "Antigua - Casa Ejemplo", "n": 1 }]
}
```

- `permanente`: el que no cambia; es también **el de emergencia** (el Hub no tiene otro aparte). `equipo`: el del equipo de
  limpieza; usa el que cubre la fecha de hoy. Pasado su `hasta`, no lo muestres: ya no abre.
- `sin_clasificar`: códigos que nadie dijo de qué son. Muestra «1 código sin tipo: revísalo en el Hub».
- No hay huella ni «sin cambios»: es a propósito. Hay 6 pedidos por hora: refréscalos una vez al día.

**Reglas de la app, todas obligatorias:**
1. En el **Llavero**, con `kSecAttrAccessControl` (`WhenPasscodeSetThisDeviceOnly` + `userPresence`) y `kSecAttrSynchronizable` en
   `false`: ni iCloud, ni copia de seguridad, ni otro equipo. Así el propio iPhone pide **Face ID o el código** en cada lectura;
   no basta con preguntar en la pantalla. Nunca en el archivo de lo de hoy, en UserDefaults ni en un registro. La llave de la
   Red de dispositivos, igual pero sin `userPresence`.
2. Se **muestran en pantalla**. No se dicen en voz alta, no llegan a ningún modelo (ni al local) ni al historial del chat, a los
   widgets, a la isla ni a los avisos. A «¿cuál es el código?», Alma contesta «Te lo muestro en pantalla» y abre la hoja.
3. **No se copian:** ni selección de texto, ni botón de copiar, ni portapapeles.
4. Se **ocultan** al salir de la hoja o de la app y al bloquear, y se **tapan** en el cambiador de apps, al capturar y mientras se
   graba o se comparte la pantalla.
5. **Antes de mostrar**, revisa el vencimiento: más de 7 días desde `hecho_a`, se borran. Si el reloj del teléfono está antes de
   `hecho_a` o de la última vez que se abrió la hoja, alguien lo atrasó: también se borran.
6. **En la primera apertura tras instalar, borra el Llavero de la app**: iOS lo conserva aunque se borre la app.
7. Se **borran** al cerrar sesión, al quitar el equipo y con `session`, `rol`, `equipo` o `apagado`.
8. **En la red**, la regla de la sección 1: sesión efímera, `urlCache = nil` y ni el pedido ni la respuesta (sellada o abierta) en un
   registro.

**Cortar un equipo:** desde una sesión del principal, `redDispositivos` con op `quitar` y su id. Desde ese momento el Hub no le da
nada más; lo que ya guardó se borra en su siguiente pedido, o solo a los 7 días.

## 3. Errores
| Respuesta | Qué hace la app |
| --- | --- |
| `error: "session"` | borra las dos copias y pide entrar |
| `error: "rol"` | borra las dos copias; en los accesos, solo los accesos |
| `apagado: true` | borra la copia de esa respuesta y no vuelve a pedir hasta abrir la app otra vez |
| `error: "equipo"` | borra los accesos: este equipo no está aprobado o no es un teléfono ni una tableta; ofrece pedir el alta |
| `error: "sello"` | conserva; arma un sobre nuevo una vez (revisa la hora del teléfono) |
| `error: "red_apagada"` | conserva; falta encender la Red de dispositivos |
| `error: "tope"` | conserva; prueba en `espera_min` |
| `error: "reintenta"` | conserva; prueba en 30 segundos |
| cualquier otro | conserva y prueba después |

Se encienden en Ajustes › Voz y modos, por separado, con 1: `HOJITA_SIN_INTERNET`, `HOJITA_RESUMEN` (la frase de cada conversación) y
`HOJITA_ACCESOS`, que además necesita `RED_DISPOSITIVOS_ENCENDIDA`.
