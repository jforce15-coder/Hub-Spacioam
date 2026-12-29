# Playbook · Equipo Velocidad
> Cuándo: algo tarda en abrir, en volver o en cambiar de pantalla; antes de sumar algo pesado a una página; o toca su ronda.

Departamento permanente creado por Juan el 18-dic-2026: «Tenemos que tener un agente, un departamento que se enfoque en cómo
hacer que las páginas carguen más rápido en Alma. Esa es su función. Tiene que ver todos los tipos de páginas que usamos y
navegamos y buscar maneras para que carguen más rápido, y que el usuario tenga una experiencia casi inmediata en pantalla».
Agente de sesión: `.claude/agents/equipo-velocidad.md` (en alma-app, una copia corta que apunta aquí).

## Meta
Casi inmediato en pantalla, en todas las páginas de Alma: nunca una pantalla en blanco, nunca una apertura que se repite
al volver, y la espera que no se puede quitar, diseñada (ds/velocidad.md).

## Presupuesto (lo que se mide en cada ronda)
| Momento | Presupuesto |
|---|---|
| Volver a una página ya vista (atrás, «Volver al inicio», cambiar de pestaña) | primer pintado útil **< 300 ms**, sin blanco, sin repetir la apertura |
| Abrir una página ya vista antes (copia de la última vez) | lo de la persona a la vista en **< 1 s** en 4G, con «actualizando…» |
| Abrir una página por primera vez | el esqueleto con su forma en **< 1 s** en 4G; nunca «Cargando…» suelto |
| Un toque que casi nunca falla («Ya está», «Fijar», «Unir») | el resultado en **0 ms** (y se deshace si falla) |
| Pantalla en blanco | **nunca** |

## Inventario de páginas (todas se miden en la ronda)
| Tipo | Dónde | Cómo vuelve hoy |
|---|---|---|
| Inicio de Alma | `alma/inicio.html` en el WKWebView de la pestaña de Alma | Vivo: se estaciona al salir y se destapa al volver (alma-app `InicioVivoReglas.swift`, Decisión 138) |
| Chat de Alma y chat de voz | dentro del inicio (`js/alma-chatvoz.js`, `js/alma-piensa.js`) | vive con el inicio |
| Navegador (pestañas de navegar) | alma-app `Navegador.swift`, `PestanasVista.swift` | cada pestaña su página viva; las guardadas se cargan al abrirlas |
| Progreso de cada pedido | web `alma/progreso.html`; nativa `ProgresoVista.swift` (hoja) | la web, vista de encima del inicio vivo; la nativa pide la lista cada vez |
| Pendientes y registro de proyectos | `alma/proyectos.html`, Pendientes en `js/sa-nav.js` | copia + precarga (`pvPrecargar`) |
| Pruebas y bancos | `alma/prueba.html?id=…`, `js/sa-prueba.js` | armazón; regresar cierra en el acto (#1411) |
| Sala | `/sala/`, alma-app `SalaVista.swift` | pantalla propia |
| Pagar | `/pagar/` | página pública |
| Música, Cocina, Health | `alma/` y `health/`, Jam | por medir |
| Ajustes | alma-app (nativa) y Ajustes del Hub | por medir |
| Web apps | Mi, Epi, Hola, Docs, Grow | cascarón + esqueleto + copia (ver lecciones) |
| Pantallas nativas de alma-app | hojas y pantallas SwiftUI (Progreso, Clubs, Alice, Cámara…) | por medir: que abran con lo último que mostraron |

## Lecciones ya aprendidas (no se vuelven a descubrir)
- **Rápido de sentir** (ds/velocidad.md, reglas 1-6): resultado primero, esqueleto, vista previa, barra que termina rápido,
  trabajo adelantado y trabajo a la vista. En Mi, Epi y Hola: esqueleto en la carga (los PR «rápido de sentir»).
- **Cargar rápido de verdad** (reglas 7-9): una sola llamada con todo lo de la pantalla (Mi y Epi piden juntas las pestañas de
  la hoja y el código; el inicio del Hub, la acción `inicio`); la copia de la última vez por persona y versión, sin datos
  sensibles, 24 h, «actualizando…» (Hola: sin documentos); la sesión firmada basta para pintar («Sesión única instantánea»).
- **No compilar en el teléfono**: Epi llega ya compilado (sin Babel ni 1,8 MB que compilar); Mi usa React de producción y
  las librerías pesadas solo cuando se usan.
- **Caché del servidor**: Epi guarda su arranque 10 min y lo invalida cualquier escritura; Pendientes guarda el historial de
  pruebas 10 min y la primera llamada trae solo los últimos 10.
- **El cascarón** (inicio del Hub, `.github/inicio-instantaneo.js`): lo de arriba se pinta antes de React y lo pesado se pide
  en tiempo ocioso y solo donde se ve (`js/hub-bento.js`, nunca en el teléfono).
- **Fotos rápidas**: la cara en 225 px con previa de 48 px y la miniatura guardada por persona (`js/sa-fotos.js`).
- **Volver no es cargar** (18-dic-2026): volver de Progreso al inicio cargaba de cero ~750 KB y 42 scripts, con el Portal
  tapando y la roca esperando su «arranque»: 2,7 s hasta el primer pintado en 4G con caché caliente y la apertura otra vez.
  Ahora el inicio queda vivo y volver es un cuadro. Ojo con los atajos: un `pageshow` falso hace que SAVersion baje la
  página entera en cada vuelta; una vista nueva nace con `sessionStorage` vacío (hay que pasarle la sesión de pestaña). La transición de vuelta es un fundido neutro de 220 ms con las
  barras quietas y la roca que cae a su lugar (Juan eligió B «Quietas, cae»; Decisión 156), sobre el gancho `alma:volver-inicio`.
  Decisión 138 (docs/decisiones/138-el-inicio-queda-vivo.md)
- **Al instante** (24-dic-2026, los 4 trucos de Instagram): una función por truco, `SAFotos.fundir`, `SACopia`, `ALMA.toque` y la
  subida privada al elegir. Ojo: un toque sobre un huésped no se guarda en el teléfono, y subir antes no es publicar antes.
  Decisión 195 (docs/decisiones/195-al-instante.md)
- **Un parpadeo no se tapa con setTimeout** (ESTANDARES.md): se pinta cuando los datos están o se espera el evento real.

## Cómo medir
- **Web**: Playwright con el Chrome del contenedor, la página servida desde el repo (lo de `hub.spacioam.com` se sirve del
  disco con `route.fulfill`), en **390×844** y **820×1180**, red 4G (60 ms, 9 Mb/s) y 3G (300 ms, 750 kb/s) con
  `Network.emulateNetworkConditions`. Se anota `first-contentful-paint`, la pantalla útil (el selector de lo que importa) y
  `load`, en frío y al volver. Guarda el script y los números en el scratchpad, nunca en el repo.
- **Volver**: mide igual el camino real (el enlace o el «‹»), no un `goto` a mano.
- **App**: Safari › Desarrollo › el iPhone › la página (el WKWebView es inspeccionable) para la red y la línea de tiempo; para
  lo nativo, Instruments (Time Profiler / SwiftUI) o un `os_signpost` alrededor de la apertura. En la Evidencia, el número
  antes y después, el aparato y la red.
- **Sin pantalla en blanco**: cuadros cada 100 ms durante la transición; ningún cuadro puede ser el fondo vacío.

## La ronda (semanal)
1. `git log` de la semana en el Hub, alma-app y las web apps: qué páginas cambiaron o crecieron.
2. Mide el inventario completo (arriba) y compara con la ronda anterior; marca lo que pasó el presupuesto.
3. Elige la espera más cara y quítala (PR corto si es invisible; banco A/B/C si cambia lo que se ve).
4. Deja de 3 a 5 siguientes en el registro de proyectos (`proyecto_upsert`), la más valiosa primero.

## Listo significa
- La medida antes y después en la Evidencia, en los dos tamaños y con la red anotada.
- Ningún cuadro en blanco en la transición medida.
- Si se puede romper sin darse cuenta: su prueba (`Pruebas/<Algo>/main.swift` + «Probar …» en testflight.yml) o su check.
- `node .github/revisar-local.js` (y `python3 -I .github/revisar-local.py` en la app) en OK.
