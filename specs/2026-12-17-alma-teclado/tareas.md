# Tareas: alma-teclado
Rebanadas verticales: cada una toca app + Hub y se prueba sola. Una rama y un PR por repo para todo el pedido (CLAUDE.md §5);
T1 va primero y decide si siguen T2–T4 (si la barrita no sale con el Magic Keyboard, se pasa a T5).
Repos: alma-app (público) y Hub-Spacioam (público): nada de textos reales, llaves ni datos personales.

## T1 · Prueba de humo: «Mejora» de punta a punta (camino A)
```json
{"rol":"Desarrollador iOS de alma-app y de Apps Script del Hub",
 "tarea":"Crear la extensión Teclado de Alma con un solo botón, Mejora, que lee el texto del campo, lo manda al Hub y lo cambia ahí mismo.",
 "contexto":{"spec":"specs/2026-12-17-alma-teclado/spec.md","hechos":"investigacion.md: textDocumentProxy, RequestsOpenAccess, sin micrófono, teclas físicas no llegan","ya_existe":"Alma/Teclado.swift (hay teclado físico), sesión del principal en la app, secretosTexto_ (Decisión 081)"},
 "pasos":["project.yml: target app-extension com.apple.keyboard-service (TecladoAlma), RequestsOpenAccess true, PrimaryLanguage es, App Group compartido con la app para la sesión","TecladoAlmaReglas.swift (lógica pura: qué texto se manda, tope de letras, cuándo se deshace) con su prueba Pruebas/TecladoAlma/main.swift y su paso «Probar el teclado de Alma» en testflight.yml","La barrita con Mejora y Deshacer; sin teclado físico, teclas de letras mínimas y el botón de siguiente teclado (regla 4.4.1)","Hub: apps-script/teclado.js con tecladoAlma_ (solo el principal, modelo rápido, tope 60 por hora, secretosTexto_, sin guardar el texto) y su caso en Código.js","Glosario: Teclado de Alma y Barrita de Alma"],
 "restricciones":["Nada sale del teclado sin un toque a un botón","Sin teclas de hardware ni reuso de teclas (4.4.1)","No guardar textos en hojas ni trazas","revisor-seguridad antes del PR (sesión compartida, acceso total)"],
 "formato_de_respuesta":"PRs de alma-app y Hub con la Evidencia y una prueba en la app (en_app) de 3 pasos en el iPad de Juan: elegir el teclado con el globo con el Magic Keyboard puesto · tocar Mejora · deshacer"}
```

## T2 · Responde y Llévame (camino A)
```json
{"rol":"Desarrollador iOS de alma-app y de Apps Script del Hub",
 "tarea":"Agregar Responde (usa lo copiado como el mensaje recibido y escribe la respuesta en el campo, sin enviar) y Llévame (abre una URL o una app por su enlace).",
 "contexto":{"depende_de":"T1 funcionó en el iPad de Juan","spec":"historias 4 y 6"},
 "pasos":["TecladoAlmaReglas: armar el pedido con { copiado, escrito } y cortar a 2000 letras","Hub tecladoAlma_: comando responde con el tono de Juan","Llévame: la barrita pide a la app abrir la URL (el teclado no abre apps: 4.4.1); la app la abre"],
 "restricciones":["Nunca enviar: Juan da el último toque","El portapapeles solo se lee al tocar Responde"],
 "formato_de_respuesta":"PRs con su prueba en la app"}
```

## T3 · Dicta con el salto a Alma (camino A)
```json
{"rol":"Desarrollador iOS de alma-app",
 "tarea":"Dicta: la barrita pide a Alma abrir una sesión de micrófono (salto corto a la app y vuelta), Alma transcribe en el teléfono (SFSpeechRecognizer es-MX, en el aparato cuando se pueda) y lo limpia con el Hub; el texto entra al campo por el App Group.",
 "contexto":{"hechos":"la extensión no tiene micrófono; Wispr Flow salta a su app; 4.4.1 zona gris (TestFlight interno)","ya_existe":"ClaudioLocal.swift y NavegadorVoz.swift ya dictan con SFSpeechRecognizer"},
 "pasos":["DictadoTecladoReglas (pura): estados quieto · escuchando · listo, cierre a los 5 min sin uso","La sesión de micrófono visible (indicador del sistema) y un botón para cerrarla","Mientras la app escucha en segundo plano, la barrita muestra la onda"],
 "restricciones":["El micrófono nunca queda abierto sin el indicador","Si App Review lo niega un día, Dicta cae al dictado del iPad (Control dos veces) sin romper lo demás"],
 "formato_de_respuesta":"PR con prueba en la app"}
```

## T4 · Pide y Envía en otras apps, lo honesto (camino A)
```json
{"rol":"Desarrollador iOS de alma-app y de Apps Script del Hub",
 "tarea":"Pide: si la app tiene búsqueda por URL o Atajos conocidos, Alma la abre con lo pedido; si no, una frase: «Esto lo hago en mi navegador o con la Mac» y un botón para abrir la página en el Navegador de Alma. Envía: deja el texto listo y dice «tócale enviar».",
 "contexto":{"decisiones":"084 (lo que envía se marca, no se toca), 085 (la Mac)"},
 "pasos":["Tabla corta de apps conocidas (correo web, WhatsApp por enlace, calendario) en reglas puras con su prueba","Dentro del Navegador de Alma, Pide usa NavegadorVoz"],
 "restricciones":["Nada que envíe, pague o borre sin el sí de Juan para ese texto"],
 "formato_de_respuesta":"PRs con su prueba en la app"}
```

## T5 · Atajos de teclas con el portapapeles (camino B, o respaldo si T1 falla)
```json
{"rol":"Desarrollador iOS de alma-app y de Apps Script del Hub",
 "tarea":"Tres App Intents sin abrir la app: «Mejora con Alma», «Responde con Alma», «Llévame con Alma». Leen el portapapeles, piden al Hub (tecladoAlma) y dejan el resultado en el portapapeles con un aviso corto.",
 "contexto":{"ya_existe":"IntentsAlma.swift y AtajosDeAlma","hechos":"Acceso total con teclado › Comandos asigna teclas a un Atajo (dudoso en iPadOS 26)"},
 "pasos":["Intents con openAppWhenRun false y su frase en AtajosDeAlma","Guía de una pantalla en Ajustes de Alma para asignar las teclas"],
 "restricciones":["El portapapeles solo se lee al correr el atajo"],
 "formato_de_respuesta":"PR con prueba en la app"}
```

## T6 · Comandos dentro del Navegador de Alma (camino C)
```json
{"rol":"Desarrollador de alma-app y de la página del Hub",
 "tarea":"En el Modo escritorio, dentro de las pestañas del Navegador de Alma: ⌘⇧M Mejora, ⌘⇧R Responde (lee la página con las manos), ⌘⇧D Dicta, ⌘⇧P Pide (Navegación por voz), con la barrita de Alma abajo.",
 "contexto":{"ya_existe":"ManosAlma.swift, NavegadorVoz.swift, js/alma-escritorio.js (modoDe)"},
 "pasos":["UIKeyCommand en el navegador solo en Modo escritorio","Reusar tecladoAlma del Hub"],
 "restricciones":["Enviar sigue pidiendo el sí de Juan (Decisión 084)"],
 "formato_de_respuesta":"PR con prueba en la app"}
```

## T7 · Cuando llegue la Mac (espera)
Pide y Envía completos en cualquier app con Freefall y el Puente de escritorio (Decisión 085): «envía esto y llévame a la
página tal» como tarea «actuar» con el sí de Juan para ese texto. No se abre hasta que exista la Mac.
