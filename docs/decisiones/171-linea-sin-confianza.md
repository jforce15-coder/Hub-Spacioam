# 171 · Línea sin confianza: por la línea nueva nadie es administrador ni huésped solo por su número
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan va a conectar una línea fija de Guatemala para Alma: llega a ElevenLabs por SIP desde la central del proveedor.
Por la red de teléfono, el número de quien llama se puede falsear. Hasta hoy, el Hub reconoce a Juan, al equipo, a los
socios, a la familia y a los huéspedes por ese número (vozQuien_, lookup_reservation). Regla de Juan antes de conectarla
(22-dic-2026): «por esa línea nadie es administrador ni huésped solo por su número».

## Decisión
- Las líneas donde el número no identifica a nadie se anotan en `VOZ_LINEAS_SIN_CONFIANZA` (robot `voz_lineas`
  con `agregar` o `quitar`). Sin esa propiedad, nada cambia.
- `vozLineaGuardia_` (apps-script/vozlinea.js) corre al entrar cada llamada a herramienta, antes de todo: si la llamada va
  por esa línea, borra el número de quien llama del pedido. Sin número, nadie es Juan, equipo, socio, familia, registro ni
  huésped validado. El huésped se valida con nombre, apellido y fecha de entrada.
- El inicio trae la línea (called_number) y deja una marca de 1 h por el número de quien llama; las herramientas, que no
  traen la línea, la leen. Si ese número llama por la línea de siempre en esa hora, sigue como desconocido: es el lado
  seguro.
- La ficha de esa llamada lo dice: a quien diga ser Juan o del equipo no se le da nada privado ni se usa secretaria; eso lo
  ve desde la app de Alma o desde su número de siempre por WhatsApp.
- Al colgar, la llamada no entra al chat ni a la memoria de nadie: queda como una llamada suelta, con el nombre y los
  últimos dígitos del número «sin verificar».
- El botón de voz de la app no toma en esa línea un vínculo pendiente (vozWebIdentificar_ se salta).

## Por qué
Una sola puerta (borrar el número al entrar) hace que ninguna parte del Hub pueda identificar a alguien por ese número,
sin tener que revisar cada función que lo usa. Elegí (pedido por Alma) que el administrador no tenga un camino propio por
esa línea: lo suyo va por la app o por su WhatsApp, que sí lo identifican.

## Lo que no se toca
- Las herramientas del agente en ElevenLabs no cambian (la marca del inicio basta); el fin de llamada, las protecciones,
  el modelo y la voz, tampoco.
- La línea no se conecta sin anotarla con `voz_lineas` y sin una llamada de prueba.
- Lo revisa `.github/linea-sin-confianza.js` (paso de estandares.yml).

## Número fijo: lista para probar (24-dic-2026)
- La central (PBX) pasa toda llamada a ElevenLabs y contesta Alma, siempre. La central solo entra si Alma necesita a alguien
  (transfer_to_number → su grupo de timbre: primero el equipo; si no contesta, el administrador principal) o si Alma no
  contesta (el desvío de la central, al mismo grupo).
- `voz_lineas` con `revisar` dice en orden qué falta: importada en ElevenLabs, anotada sin confianza (con `anotar` la anota
  sola), asignada al agente de Alma y con destino en transfer_to_number. Solo lee; nunca devuelve números ni destinos completos.
  Lo prueba `.github/numero-fijo.js`.
- Música de espera de la central (24-dic-2026): mientras Alma pasa la llamada, quien espera oye en la central las mismas
  canciones lo-fi de la Música de espera, en un archivo para teléfono (`assets/alma/sonidos/numero-fijo-espera.wav`, WAV PCM
  16 bits, 8 kHz, mono). Se sube a mano en la central; el robot solo dice dónde está (`musica_espera`) y lo deja en
  `pendiente_a_mano`. `.github/numero-fijo.js` lee la cabecera del archivo.

## Dónde vive
- `apps-script/vozlinea.js`: la guardia, la ficha, lo de al colgar y el robot de las líneas (vozLineasRobot_).
- `apps-script/voz.js`: vozApi_ (la guardia al entrar), vozWebIdentificar_, vozInicio_ y vozPostCall_.
- `.github/linea-sin-confianza.js`: la prueba con dobles.
