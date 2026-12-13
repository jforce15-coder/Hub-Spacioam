# 052 · A Christine, Alma le habla en inglés de Nueva Zelanda bien kiwi (Estilo de habla de la familia)
**Estado:** vigente
**Fecha:** 13-dic-2026 · **Quién decidió:** Juan (el estilo); cómo se guarda y se revisa, Claude (técnica)

## Contexto
Juan, 13-dic-2026: «Alma a mi esposa Christine le tiene que hablar en inglés de Nueva Zelanda, con un acento kiwi muy
marcado. Hacerle bromas en ese acento; tiene que ser muy kiwi, muy neozelandés en su forma de hablar.» Hasta hoy, el Modo
Weebo le daba el español neutro a todo el que no es Juan, familia incluida (Decisión de #571: con equipo, socios, familia y
huéspedes, siempre neutro).

## Decisión
- Cada persona de la familia puede tener un **Estilo de habla**: vive en su ficha de Contactos (tipo «familia», columna
  «estilo») y lo decide una sola función, `estiloHablaDe_`. El primero es «kiwi»: inglés de Nueva Zelanda muy marcado, con
  sus palabras y giros y bromas ligeras y cálidas; los datos (fechas, horas, montos, trámites, pasos) van claros y exactos
  primero, el chiste alrededor.
- Christine tiene «kiwi» por defecto (ESTILO_FAMILIA_DEFECTO_), reconocida por su ficha de familia y su nombre, nunca por un
  teléfono. Si su ficha dice otro estilo, manda la ficha; «ninguno» lo apaga.
- El estilo reemplaza al español neutro con esa persona en todos los canales de texto y en lo que Alma dice en voz: WhatsApp
  por encargo (mensaje_personal y programar_mensaje no lo mandan si no viene en su estilo), la conversación personal por
  WhatsApp, la ficha y el saludo de la llamada, lo que pide en la llamada y el agente «Alma · Familia».
- Juan lo cambia sin código: «a Christine háblale así» → guardar_familia con estilo.

## Por qué
Es una preferencia de Juan para su familia, no la voz de marca: la regla del neutro existe porque con equipo, socios y
huéspedes Alma habla en nombre de la empresa; con Christine habla como la asistente de Juan.

## Lo que no se toca
- No vuelvas a poner WEEBO_ACENTO_NEUTRO_ para toda la familia en weeboVozBloque_(true): con Juan es neutro, con quien
  tiene estilo, el suyo (weeboAcentoFamilia_).
- No identifiques a Christine por su número en el código: el número vive en Contactos.
- No cambies la voz de ElevenLabs, su modelo, los guardrails ni end_call por este estilo: solo cambian las palabras. Un
  acento kiwi de verdad en las llamadas necesita otra voz y es decisión de Juan con evidencia de una llamada real.

## Dónde vive
- `apps-script/estilohabla.js`
- `apps-script/weebo.js`
- `.github/estilo-habla.js`
