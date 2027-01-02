# 222 · Una sola puerta de administradores: el servidor del Hub comprueba que quien llama es administrador
**Estado:** vigente
**Fecha:** 27-dic-2026 · **Quién decidió:** Juan (qué: «Sí, publícala», a la regla que comprueba en el servidor que quien usa el Hub es administrador) · Claude (técnica: cómo)

## Contexto
El login de Spacio AM es uno para todas las apps, y cada app decide a quién recibe. El Hub es del equipo administrador (`index.html`, `abrirSesion`), y quién lo es se decide en el servidor, en un solo lugar.

## Decisión
- **Una sola puerta, en el servidor.** `hubApi_` llama a `hubPuertaAdmin_` (`apps-script/puertaadmin.js`) justo después de comprobar la sesión
  y antes de cualquier acción. Si la sesión no es de un administrador, responde `{ ok:false, error:'admin' }` y no hace nada más. Cada acción
  conserva sus propias reglas (solo el principal, lo privado): la puerta va antes, no las reemplaza.
- **Administrador** es la misma regla que la página (`SA.rolDePerfil`): un rol admin_principal, admin, admin_secundario o admin2 en cualquier
  app del perfil verificado, o el correo (o uno alterno) entre los administradores de Control de usuarios (`adminsOp_`). Basta una de las dos,
  para que un fallo al leer la hoja no deje fuera a nadie.
- **Invitados, en una lista corta.** Las acciones que son a propósito para cuentas que no son administradoras pasan sin ser administrador, y
  cada una comprueba sola a quién deja pasar: `cajaNegra` (solo conteos), `jamVivoUnirse`
  (Decisión 122), `jamCocinaAbrir`, `jamCocinaPaso`, `jamCocinaTemporizador`, `jamCocinaEntrar`, `jamCocinaLatido`, `jamCocinaMoment` y `jamCocinaTerminar` (Decisión 123), `reunionGuardar`, `reunionGrabar` (con la llave
  de la reunión), `estudio` y `estudioSubir` (el principal y sus invitados). Una nueva se agrega a `HUB_PUERTA_INVITADOS_` y su función debe
  revisar la sesión o la llave.
- **Lo propio de cada cuenta en Cocina y Música**: `recetarioFavoritas`, `recetarioFavorita`, `recetarioChef`, `perfil_oficio`, `cocina` y `logros`. Cada una
  da solo lo de quien tiene la sesión (el Chef del día es igual para todos).
- **De quién es la sesión lo decide una sola función**, `hubFichasDe_` (`apps-script/puertaadmin.js`): por su correo, entre los de Control de usuarios
  (primero como principal, luego como alterno). Un rol de administrador en una app abre el Hub; ser el principal lo dice su propia ficha.
  Sin excepciones. La usan `hubEsAdmin_`, la voz (`vozWebAdmin_`), el chat (`chatSesAdm_`), los enlaces privados y el
  Hub chico de la voz (copia exacta, `tools/voz-chico-copiar.js`). El Mini estudio invita por el correo de la sesión. Nadie más la repite.
- **Si Control de usuarios no se puede leer**, `adminsOp_` sigue con la última lista buena (hasta 6 horas) y prueba de nuevo cada minuto. Sin ninguna
  lista, `esAdminPrincipal_` solo acepta a quien trae admin_principal en su perfil (`hubAdmSes_`), y las llaves (`llavesAdmin_`)
  esperan a una lista leída de la hoja: con la de respaldo no abren.
- **Cuántos invitados del Mini estudio no tienen fila propia** lo dice el robot `{"action":"estudio_invitados"}`: solo números, no cambia nada.
- **Los ajustes propios de cada cuenta**: `dockLeer`, `dockGuardar`, `notifAjustes`, `notifAjustesGuardar`, `vozModo` y `vozModoGuardar`. De quién es lo decide
  `notifQuien_` (`apps-script/notifajustes.js`), en un solo lugar: cada cuenta, lo suyo.
- **La regla**: la puerta cierra lo que es del administrador; no le quita a nadie algo que ya usa a propósito.
- **Apagado de emergencia**: el robot `{"action":"puerta_admin","valor":"0"}` deja de comprobar quién es administrador y lo anota en el
  registro; `"1"` la enciende y sin `valor` dice cómo está. Responde también `cambio`, la fecha del último cambio. Solo lo pide una persona.
  La sesión se pide igual, apagada o encendida. Mientras está apagada, la línea «Revisión de permisos» de Ajustes › Diagnóstico se lo
  dice al principal (`hubPuertaAviso_`).
- **Toda llamada trae su sesión**: sin ella la puerta responde `session` y la página pide entrar. Solo siguen `reunionGuardar` y `reunionGrabar`
  (`HUB_PUERTA_CON_LLAVE_`), que traen la llave de su reunión (`hubPuertaConLlave_` mira su forma y `reuAcceso_` comprueba que sea la suya):
  la Sala de Alma sigue guardando aunque la sesión venza a la mitad. Vale igual con el modo «solo con sesión» encendido.
- **La otra entrada sin sesión de login** es la llave de lectura del Modo Creator (`creatorLecturaPuerta_`, `apps-script/creator.js`): la crea
  el Hub cuando el principal abre el Modo Creator, vale 6 horas, entra como ese principal y solo contesta lecturas de una lista cerrada
  (`CREATOR_LECTURA_`). Cualquier otra acción con esa llave responde que no, sin tocar nada.
- **El orden**: primero la sesión, luego el apagado de emergencia, los invitados y por último quién es administrador. Si esa comprobación falla,
  la puerta no deja pasar y lo dice («No pude comprobar tu acceso. Prueba otra vez en un minuto.»).
- **El medidor de la llave del cliente** (`marcaAcceso_`) se marca después de la puerta: cuenta solo las llamadas sin sesión que sí siguieron.
- **La Revisión de permisos** (`apps-script/sombrapermisos.js`, temporal) solo cuenta: va justo antes de la puerta en `hubApi_` y nadie usa su respuesta.
  Mientras exista, es una copia idéntica de esta regla (`.github/sombra-permisos.js`); se quita en su propio PR cuando la puerta ya esté en uso.

## Por qué
Quién entra lo decide el servidor, en un solo lugar. Con una sola puerta, toda acción nueva nace con la misma regla.

## Lo que no se toca
- La puerta va en `hubApi_`, una sola vez, después de comprobar la sesión y antes de cualquier acción. No se mueve dentro de cada acción.
- No se suma a `HUB_PUERTA_INVITADOS_` una acción cuya función no revise por su cuenta la sesión o la llave.
- No se apaga sola: el apagado es solo el robot `puerta_admin`, a mano y en emergencia. Un respaldo no la cambia.
- La sesión va antes que el apagado de emergencia: apagada, la puerta sigue pidiendo sesión.

## Dónde vive
- `apps-script/puertaadmin.js`: hubPuertaAdmin_, hubEsAdmin_, hubPuertaConLlave_, hubPuertaAviso_, puertaAdminRobot_ y la lista HUB_PUERTA_INVITADOS_.
- `apps-script/Código.js`: la llamada en hubApi_.
- `apps-script/respaldo.js`: un respaldo no la vuelve a apagar.
- `.github/puerta-admin.js`: su revisión.

## Cómo se cuida
`.github/puerta-admin.js` (paso «Puerta de administradores» de `estandares.yml`): la puerta está en `hubApi_` una sola vez y antes de las
acciones; quién es administrador y quién no; las acciones de invitados son las de las
Decisiones 122 y 123 más las de siempre, y corridas de verdad rechazan a quien no les toca; toda acción pide sesión, también con la puerta
apagada; la reunión sigue con su llave, también con el modo «solo con sesión»; el medidor se marca después de la puerta; el apagado de
emergencia, también cuando la comprobación falla.
