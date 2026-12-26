# 214 · Alma usa tu computadora: Windows o Mac, pedido en su chat, con un plan antes y el sí de Juan
**Estado:** vigente
**Fecha:** 26-dic-2026 · **Quién decidió:** Juan (qué: controlar el escritorio desde Alma, en Windows y en Mac) · Claude (técnica: cómo)
**Se apoya en:** la 085 (Puente de escritorio), la 164 (Red de dispositivos) y la 210 (Navegador de la casa).

## Contexto
La Mac tenía kit, puente y cola (085), pero ninguna pantalla ni herramienta le pedía «actuar»: en el chat solo se podía mirar una página
(210). Para Windows no había nada. Freefall, lo que mueve la Mac, nuestro kit solo lo tiene fijado para Mac con Apple silicon.

## Decisión
- **Se pide escribiéndole a Alma**, con la herramienta `usar_computadora` (plan · hazlo · para). Solo el administrador principal, en
  el canal «hub»; ni la voz, ni WhatsApp, ni un issue. Aparece solo con la cola encendida y un equipo que preguntó hace menos de 2 min.
- **Plan primero, siempre.** «plan» crea una tarea «prueba»: el equipo mira y dice qué haría. «hazlo» lo decide el código, no el modelo: el
  mensaje de Juan tiene que ser un sí y lo último que dijo Alma, la pregunta de ese plan. Corre el mismo texto, en el mismo equipo, una vez.
- **La misma cola y el mismo puente.** Windows usa `alma-puente.py` tal cual y solo cambia la llave, las carpetas y las manos. Su llave es
  otra (`ESCRITORIO_LLAVE_WIN`): el Hub sabe qué equipo es por la llave, no por lo que el equipo diga.
- **«sigue»**: a mitad de una tarea el equipo pregunta cada 10 s si sigue. «Para» en el chat o apagar la cola la detiene; también en la Mac.
- **En Windows piensa Claude** (la herramienta de uso de la computadora, el mismo modelo que el kit de la Mac) y mueven pywinauto, pywin32 y
  mss: abiertas (BSD, PSF, MIT), con versión y huella fijas. PyAutoGUI no: arrastra una pieza GPL. La API se llama con la biblioteca
  estándar, como el resto del puente: menos piezas que cuidar en una máquina que se maneja sola.
- **Las reglas viven en la computadora** (`reglas.py`), no en el modelo: antes de cada clic lee qué hay debajo. Lo que envía, paga, compra,
  borra, publica o acepta, y lo que no alcanza a leer, pregunta en esa pantalla (60 s; sin respuesta es no). Contraseñas, tarjetas,
  consolas y gestores de contraseñas: no, ni con el sí.
- **Parar**: un botón a la vista (sin él no toca nada), Esc, mover el mouse, el chat, 40 vueltas o 10 minutos.
- **Sin permisos de administrador, sin puertos.** Arranca al entrar a Windows, con la sesión de Juan.

## Por qué
Un sí en el chat a un plan que se leyó protege de lo que el modelo entienda mal; la pregunta en la pantalla protege de lo que una página o un
correo le quieran hacer creer a la mitad. Son dos cosas distintas y hacen falta las dos.

## Riesgos que se aceptan
- Las fotos de la pantalla van a Claude (Anthropic) mientras dura la tarea. El instalador y el README lo dicen.
- Las reglas leen nombres de botones: uno con un nombre engañoso pasa, y una dirección web puede llevar un dato de la pantalla. Por eso la sesión no se deja sola con cosas delicadas abiertas.
- En la Mac, el sí de cada paso lo pide Freefall con sus propias reglas, no estas.

## Lo que no se toca
- «hazlo» sin plan, o que el robot de Claude pida «actuar».
- Quitar la pregunta en pantalla, el botón de parar o la lista de programas prohibidos sin otra revisión de seguridad.

## Dónde vive
- `apps-script/computadora.js` (el pedido, el sí y la respuesta al chat), `apps-script/escritorio.js` (la cola), `apps-script/agente.js`.
- `instalar/windows/puente/alma_windows.py`, `instalar/windows/puente/cerebro.py`, `instalar/windows/puente/reglas.py`, `instalar/windows/puente/manos_windows.py`,
  `instalar/windows/puente/ventana.py`; al lado, el instalador (instalar.ps1) y las versiones fijas (requisitos.txt).

## Cómo se cuida
- `.github/windows-ia-local.js` y `.github/windows_ia_local.py`: con dobles, en cada PR.
- `.github/workflows/windows-ia-local.yml`: el instalador y el puente en un Windows de GitHub, contra el Bloc de notas, con un Claude y un Hub
  de mentira. No prueba al modelo de verdad ni la computadora de Juan.
