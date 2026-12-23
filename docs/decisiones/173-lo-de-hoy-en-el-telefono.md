# 173 · Lo de hoy en el teléfono, y los accesos aparte y con Face ID
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué se guarda) · Claude (técnica: cómo)

## Contexto
Juan quiere que Alma conteste en el iPhone y el iPad sin internet, con un cerebro local. Para eso el teléfono necesita tener
algo que leer. Primero aprobó la agenda, sus casas y las reservas; después pidió «más información… reservas confirmadas de esa
semana y que hicieron check out los últimos 2 días, resumen de las conversaciones y cualquier otra cosa útil para desarrollo,
no solo operativo». Y el 23-dic-2026: «WiFi y códigos permanentes o de emergencia sí debe tener… al igual que los códigos del
equipo de limpieza».

## Decisión
- **Dos respuestas de la acción `hojita`, nunca juntas.** «Lo de hoy» (agenda, casas, reservas, salidas, conversaciones,
  proyectos, terminados, decisiones, pedidos y notas) y, con `que: "accesos"`, los accesos (wifi, código permanente y código
  del equipo).
- **Lista permitida de campos.** Lo que no está escrito en HOJITA_PARTES_ no sale, aunque la fuente lo traiga.
- **De una conversación, nada de lo que escribió el huésped**, ni su último mensaje. Van un tema de lista cerrada, el estado, la
  fecha y, si existe, una frase corta de la pasada de cada hora: se pide en la misma llamada a la IA que ya nombra los momentos
  (sin llamadas nuevas), sin números, claves ni nombres, y `hojitaResumenOk_` la rechaza entera si trae algo raro, al guardarla
  y al leerla. Tampoco se guarda si repite 3 palabras seguidas de la persona (`hojitaCopia_`; «la hora de llegada» no cuenta), y con
  `HOJITA_RESUMEN` apagado no sale ni la que ya estaba guardada. Un filtro que tacha pedazos deja pasar lo que nadie previó; una lista cerrada, no.
- **El texto de trabajo** (proyectos, decisiones, pedidos, notas y agenda) sí se filtra (`hojitaLimpio_`): una frase que nombra un
  secreto sale entera junto con la que sigue. Una lista corta y fija de frases normales («revisar el código») se queda, igual que
  el número de un PR, un issue o una Decisión.
- **Las reservas se cruzan con la bandeja.** La hoja puede ir atrasada: manda la más reciente y una cancelada no reaparece.
- **Cuesta poco.** No llama a Hospitable ni a ninguna IA; huella de 10 minutos; 12 por hora; si una parte falla, se pide solo esa.
- **Accesos: solo lo que dice su tipo.** El permanente y el del equipo salen de Epi; el wifi, de la ficha. Lo que no dice qué es,
  o una red cuyo nombre trae un código de puerta o una clave, se cuenta en `sin_clasificar` (casa y número), sin adivinar.
  Una red que se llama «Huéspedes» o «Guest» sí sale.
  Los códigos de los huéspedes no se leen.
- **Accesos: tres llaves a la vez.** Un teléfono o una tableta que Juan aprobó con su huella en la Red de dispositivos (Decisión 164), la sesión
  comprobada en ese momento contra el login, y `admin_principal` en Epi en ese perfil recién leído (no en otra app, ni en la lista
  guardada), que además sea administrador principal en el Hub. Quitar el equipo de la Red lo corta en el siguiente pedido.
- **Accesos sellados de ida y de vuelta.** La respuesta va en un sobre que solo abre ese equipo y solo para ese pedido.
- **Accesos sin rastro.** Ni caché, ni huella, ni valores en registros o errores. Se anota quién y desde qué equipo antes de leer;
  6 por hora.
- **Tres interruptores, apagados de fábrica:** `HOJITA_SIN_INTERNET`, `HOJITA_RESUMEN` y `HOJITA_ACCESOS`.

## Por qué
Una lista de prohibidos falla el día que una fuente gana un campo nuevo; una lista permitida no. Los accesos abren puertas: van
separados para que la app los guarde en otro lugar, con otra llave, y para poder apagarlos sin apagar lo demás. Y una sesión
robada no basta: hace falta también el teléfono de Juan.

## Lo que no se toca
- `js/sa-copia.js` sigue sin guardar en la página títulos de la agenda ni conversaciones: esto va dentro de la app y cifrado.
- Los códigos que Alma da hoy con internet (`codigo_acceso`, `codigoEquipo_`) dan lo mismo que antes.
- La bandeja, los momentos y la Red de dispositivos funcionan igual que antes; con `HOJITA_RESUMEN` apagado, la pasada pide lo mismo.
- Nadie agrega un campo, una parte ni un tipo de código sin pasar por HOJITA_PARTES_ o por esta decisión.

## Dónde vive
- `apps-script/hojita.js`: lo de hoy, el filtro y la puerta.
- `apps-script/hojitaaccesos.js`: los accesos.
- `apps-script/codigos.js`: cdTablaLeer_, la tabla de Epi sin caché.
- `apps-script/Código.js`: la acción hojita, el robot hojita_accesos_cuantos, sesionFresca_ y la marca firma_local.
- `apps-script/momentos.js`: la frase de la pasada de cada hora (momResumenDe_).
- `apps-script/reddispositivos.js`: rdisSobre_, de qué equipo aprobado es un pedido.
- `apps-script/llaves.js`: los tres interruptores.
- [El contrato para la app](../specs/hojita-sin-internet.md).

## Cómo se cuida
- `.github/hojita.js` (en `estandares.yml`): carga todo el Apps Script con dobles y, con `--mutar`, quita cada arreglo y exige
  que su caso caiga.
