# Recibir: proyecto-subproyecto
**Pedido tal cual:** «Cuando me pongas las conversaciones, no me pongas las esferas. Las esferas es una clasificación más que todo para el tema de archivos, para hacerlo simplificado, pero cuando nos refiramos a algo, no tenemos que hablar en tema de esferas, eso lo tenemos que cambiar en todos lados, sino que tenemos que hablar en función de proyectos y de proyectos dentro del proyecto. Por ejemplo, si estamos hablando de un tema de voz, sería Alma App › Voz. Si estamos hablando de UI/UX en alguna de las web apps, podría ser proyecto Spacio AM › Web app Hola.» (Juan, 8-dic-2026, en la sesión de Claude Code)
**En una frase, con palabras del glosario:** todo trabajo se nombra y se agrupa por Proyecto › Subproyecto; la Esfera queda solo para el archivo.
**Para quién es y qué le pasa hoy:** el administrador principal recibe respuestas y ve el Centro de mando, Pruebas, el Registro de proyectos, el tablero y el Correo con Alma agrupados por esfera (casi todo cae en Propósito) y tiene que traducir.
**Qué se sabe ya (hechos con su fuente):**
- 300 proyectos en el registro (robot proyectos_listar, 8-dic-2026): 279 en Propósito; la columna area es libre («Sin área» 83, «Spacio AM › Desarrollo» 79, «Alma app» 27…).
- Agrupan por esfera: registro.js (regAgrupar_), alma/proyectos.html, pendientes.js + js/sa-nav.js (pvJuntar, pvGrupos, notiEsferas), pruebaguiada.js, tablero.js (tdPendientes_), correotriage.js (ctriTexto_), usomensual.js (usoMensualTexto_), vozficha.js (VOZ_FORMATO_JUAN_).
- Reportes ya usa «proyecto › tema» (reportes.js, 7-dic-2026).
- La esfera también decide lo privado (privado.js) y clasifica cada mensaje del chat: eso es archivo y se queda.
**Qué no se sabe todavía:** cuáles son los proyectos de primer nivel además de Alma App y Spacio AM; dónde va lo personal; si las esferas del inicio y del chat pasan a proyectos.
