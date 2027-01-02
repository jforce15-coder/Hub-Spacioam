# Registros de decisión

Juan, 1-dic-2026 («implementemos esto»: el video sobre el prompt de Matt Pocock para borrar los comentarios del código).
Lo que tomamos del video y de su advertencia final:

1. **Ningún comentario-excusa** («hack», «por ahora», «TODO», «mientras tanto»): el siguiente agente lo lee como permiso
   y copia el atajo. Ya era regla desde el 20-nov-2026 (`.github/correcciones.js`, regla `comentario-excusa`).
2. **Las decisiones grandes van aquí**, una por archivo, con lo que un agente rompería si no la conoce.
3. **En el código queda una línea que apunta aquí**, junto al comentario que explica el rodeo:
   `Decisión 001 (docs/decisiones/001-kindle-libreria-limpia.md)`.
4. **Nunca se borran comentarios a ciegas.** En la prueba que cita el video (un repo de 335 000 líneas), sin los
   comentarios de los rodeos el agente rompió el rodeo 13 de 25 veces; con ellos, 2 de 25. El comentario se queda: lo
   que cambia es que apunta a su decisión.

## Cuándo se escribe una

- Cuando el código hace algo raro a propósito y un agente lo «arreglaría» (un rodeo, un límite, algo que parece de más).
- Cuando Juan elige entre opciones y la elegida no se ve en el código (por qué A y no B).
- No para lo que ya cuenta el código solo, ni para lo que vive en una revisión automática (eso es más fuerte: docs/PIRAMIDE.md).

## Cómo se escribe

Archivo `NNN-nombre-corto.md` (el siguiente número libre), con:

```
# NNN · Título en una frase
**Estado:** vigente            (o «reemplazada por NNN» cuando otra la cambia; nunca se borra)
**Fecha:** 1-dic-2026 · **Quién decidió:** Juan | Claude (técnica)

## Contexto        qué pasaba
## Decisión        qué se hace, como hecho
## Por qué         lo que la sostiene (con la prueba si la hay)
## Lo que no se toca   lo que un agente rompería sin saber esto
## Dónde vive      los archivos (con comillas invertidas); cada uno lleva la línea «Decisión NNN (…)»
```

`.github/decisiones.js` (en `estandares.yml` y `revisar-local.js`) revisa que cada registro tenga sus partes, que cada
archivo de «Dónde vive» exista y lleve su línea, y que cada línea del código apunte a un registro vigente que existe. Así
un registro no se queda viejo en silencio: si el código se mueve, falla.

## Las decisiones

| Nº | Decisión | Estado |
|---|---|---|
| 001 | [El tablero del Kindle limpia las librerías de KOReader antes de usar curl](001-kindle-libreria-limpia.md) | vigente |
| 002 | [El Worker del Kindle nunca es un proxy abierto](002-worker-kindle-sin-proxy.md) | vigente |
| 003 | [Casa solo manda frases de plantillas fijas](003-casa-plantillas-fijas.md) | vigente |
| 004 | [El tablero del Kindle se actualiza solo con paquetes firmados](004-kindle-ota-firmada.md) | vigente |
| 005 | [La Lectura no se manda a Amazon por correo](005-lectura-sin-correo-amazon.md) | vigente |
| 006 | [hub.spacioam.com se sirve desde Cloudflare KV](006-hub-desde-kv.md) | vigente |
| 007 | [Socios sin +1 reciben la plantilla vieja hasta que Meta apruebe la nueva](007-socios-plantilla-vieja.md) | vigente |
| 008 | [El Kindle baja por https con su propio paquete de certificados, nunca sin revisarlos](008-kindle-certificados-propios.md) | vigente |
| 009 | [En el Modo inicio Alma nunca empieza haciendo un sol: empieza sin ojos, dos parpadeos y los ojos](009-inicio-sin-sol.md) | vigente |
| 010 | [Los pedidos de Alma a Claudio van siempre por la API, con tope de US$100 al mes](010-claudio-por-api.md) | reemplazada por 011 |
| 011 | [Claudio piensa en Claude Code y ejecuta con tokens; tres modos en Ajustes](011-claudio-tres-modos.md) | vigente |
| 012 | [Un mensaje sale con la orden de Juan: el modelo razona el entregable, no busca palabras de sí](012-entregable-envio-o-redaccion.md) | vigente |
| 013 | [Lo que Alma envía por orden de Juan sale a los 2 minutos: la ventana para deshacer](013-ventana-para-deshacer.md) | vigente |
| 014 | [Alma no une sola un cambio que debilita sus propias revisiones](014-verificador-intocable.md) | vigente |
| 015 | [En su lugar del inicio Alma se queda quieta hasta la siesta o un toque en un espacio vacío](015-inicio-quieto.md) | vigente |
| 016 | [Una sola vara decide qué versión gana: eficacia, luego calidad, luego eficiencia](016-la-vara.md) | reemplazada por 020 |
| 017 | [A un socio siempre se le contesta; lo que depende de Juan va a su tarjeta y Alma vuelve con la respuesta](017-socios-siempre-respuesta.md) | vigente |
| 018 | [Al trabajo se le nombra por Proyecto › Subproyecto; la esfera es solo para archivos](018-proyecto-subproyecto.md) | vigente |
| 019 | [Cuando Alma o Claudio narran, la roca y el texto van con la voz que suena](019-narrar-con-la-voz.md) | vigente |
| 020 | [La vara pone un puntaje de 0 a 100 con pesos; si queda muy cerrada y una cuesta mucho más, se pregunta A o B](020-la-vara-con-puntaje.md) | vigente |
| 021 | [Lo que se sube a Apps Script va compactado (sin comentarios ni sangría) y el Hub tiene tope de tamaño](021-codigo-compactado.md) | vigente |
| 022 | [El camino C (skill ejecutada) corre en una sola función, y su texto se calienta con una llamada corta que no toca los datos](022-camino-c.md) | vigente |
| 023 | [Las web apps se sirven desde KV como el Hub, y el Hub las publica solo en cada unión](023-web-apps-desde-kv.md) | vigente |
| 024 | [Después del checkout solo sigue la promesa de la factura](024-promesas-solo-factura-despues.md) | vigente |
| 025 | [Con el administrador principal, WhatsApp es solo conversación](025-whatsapp-solo-conversacion.md) | vigente |
| 026 | [Lo que Juan da por resuelto deja de avisarse, y la guardia no vuelve a pedir lo ya pedido](026-resuelto-dicho-por-juan.md) | vigente |
| 027 | [Cuando la secretaria tarda, Alma no cuelga: lo trabaja por detrás y pregunta «¿algo más?»](027-no-colgar-cuando-tarda.md) | vigente |
| 028 | [Segunda mirada limpia antes de que salga lo que Juan manda](028-segunda-mirada.md) | vigente |
| 029 | [El Motion Insignia es el único movimiento de menús, selección y paso entre pantallas](029-motion-insignia.md) | vigente |
| 030 | [El inicio y su barra son una sola disposición en el teléfono, el iPad y la computadora](030-una-sola-disposicion-inicio.md) | vigente |
| 031 | [Los detectores del anillo solo se ponen en el teléfono](031-anillo-solo-en-el-telefono.md) | vigente |
| 032 | [La firma del anillo no toma un pulgar y su pausa tiene límite](032-firma-del-anillo-y-pausa-con-limite.md) | vigente |
| 033 | [El menú lleva el Vidrio del momento, el mismo en el teléfono y en el iPad](033-vidrio-del-momento.md) | vigente |
| 034 | [El Giro: de pie la barra abajo, acostado la columna a la izquierda, y la roca se lleva el menú](034-giro-del-menu.md) | vigente |
| 035 | [La fase del día: el cielo, el vidrio, el brillo de Alma y el astro salen de una sola función](035-fase-del-dia.md) | vigente |
| 036 | [El Hub apaga las protecciones de contenido y moderación de ElevenLabs](036-protecciones-de-contenido-apagadas.md) | vigente |
| 037 | [Giro sin cortes: iOS no anima el giro, la página lo hace con física; y el inicio acostado del teléfono](037-giro-sin-cortes.md) | vigente |
| 038 | [Con Hora loca, Los 4 Fantásticos mandan mensajes sin el sí a cada texto, siempre por la guardia de envíos](038-hora-loca-los-cuatro.md) | vigente |
| 039 | [Los 4 Fantásticos duermen con una nota en vez de esperar abiertos, y los topes los pone el Hub](039-modo-descanso-los-cuatro.md) | vigente |
| 040 | [Alma empuja los menús: son de «líquido duro» y se apartan de ella como un solo objeto](040-alma-empuja-los-menus.md) | vigente |
| 041 | [El anochecer: la segunda mitad del atardecer es una quinta fase con el cielo de la foto de Juan](041-anochecer.md) | vigente |
| 042 | [Mapas de navegación en estilo clay negro, brillo suave](042-mapas-estilo-clay.md) | vigente |
| 043 | [La portada de cada receta es la foto final: la del platillo terminado](043-portada-foto-final.md) | vigente |
| 044 | [El tecleo de la voz local solo suena cuando trabaja](044-tecleo-solo-trabajando.md) | vigente |
| 045 | [Si Hola no tiene el registro, Alma nunca le confirma al huésped que está listo](045-registro-dicho-no-se-confirma.md) | vigente |
| 047 | [El menú sale de una sola tabla: la misma píldora en el inicio y en el Tablero, y su orden por aparato](047-menu-una-tabla.md) | vigente |
| 048 | [Alma es el primer ícono de todo menú de navegación](048-alma-primero-en-el-menu.md) | vigente |
| 049 | [Lo que Juan pide a Los 4 Fantásticos es pedido directo: el cupo de Google solo los pausa en crítico](049-los-cuatro-pedido-directo.md) | vigente |
| 050 | [Toda promesa al huésped tiene dueño y plazo; si vence, sube a Juan y Alma la resuelve con las reglas](050-promesas-con-dueno.md) | vigente |
| 051 | [Con la mano se navega por niveles: señalar, abrir la mano entra y cerrarla sube](051-gestos-niveles.md) | vigente |
| 052 | [A Christine, Alma le habla en inglés de Nueva Zelanda bien kiwi (Estilo de habla de la familia)](052-estilo-de-habla-familia.md) | vigente |
| 053 | [El organigrama vivo de Tu equipo: la luz de Alma al centro, planetas que giran y destellos que titilan](053-organigrama-luz-de-alma.md) | vigente |
| 054 | [El resultado de un encargo de la misma llamada se dice dentro de ella (encargo en espera)](054-encargo-en-espera.md) | vigente |
| 055 | [La pantalla de la llamada, editorial: letra grande, burbujas, sin GIF grande y sugerencias](055-pantalla-editorial-llamada.md) | vigente |
| 056 | [La nube «Escucha lo que pienso» pegada a Alma y de vidrio líquido](056-nube-pegada-a-alma-vidrio.md) | vigente |
| 057 | [Los 4 preparan el bloqueo del calendario y se ejecuta con un sí de Juan](057-bloqueo-calendario-con-si.md) | vigente |
| 058 | [Los 4 viven en la isla de arriba y sus avisos son de una sola línea (altos solo con imagen o archivo)](058-los-4-en-la-isla.md) | vigente |
| 059 | [Alma vive en la isla: chiquita cuando escucha, un poco más grande cuando acompaña](059-alma-vive-en-la-isla.md) | vigente (la 060 la enmienda para la Sala) |
| 060 | [La Sala de Alma v3: un enlace que no cambia, cada persona en su círculo y la reunión guardada en el Hub](060-sala-enlace-reunion-isla.md) | vigente (la 061 la enmienda para la isla del iPhone) |
| 061 | [Nunca dos islas: en el iPhone la isla de la Sala va encima de la de verdad o no va, y la Sala se ve completa desde inicio](061-nunca-dos-islas.md) | vigente (la 063 la enmienda: la llave del escenario) |
| 062 | [Los 4 viven en la isla: salen de ella a trabajar, descansan en ella y ahí reciben lo que se archiva](062-los-4-viven-en-la-isla.md) | vigente (amplía la 058) |
| 063 | [La llave del escenario: en la Sala solo es escenario quien trae la llave de esa sala](063-llave-del-escenario.md) | vigente |
| 064 | [En la Barra del inicio la elegida va al centro, al empezar es la Cámara y mantenerla abre Moments](064-camara-al-centro.md) | vigente |
| 065 | [Cada módulo del Ecosistema de Alma vive dentro de Alma y también es una app aparte; lo social se junta en Clubs](065-cada-modulo-tambien-es-app-aparte.md) | vigente (la 067 la enmienda: Clubs ya se desarrolla) |
| 066 | [Todos nuestros QR llevan arte de dominio público, cambian de obra y solo salen si se leyeron](066-qr-con-arte.md) | vigente |
| 067 | [Clubs › Grupo privado: un módulo nativo en su carpeta, con el servidor detrás de una interfaz y primero un grupo de ejemplo](067-clubs-grupo-privado.md) | vigente |
| 068 | [El menú siempre vuelve: una sola función lo esconde mientras gira o se inclina, y una guardia lo devuelve](068-el-menu-siempre-vuelve.md) | vigente |
| 069 | [La Isla simulada: todo aparato sin isla de verdad tiene una barrita arriba al centro, súper elástica, que siempre vuelve](069-isla-simulada.md) | vigente (enmienda la 059, la 060 y la 061) |
| 070 | [La reserva del corte aprende en la llamada y el tema nuevo se crea fuera de ella](070-reserva-del-corte-aprende.md) | vigente |
| 071 | [Tarjeta de Alma: el Hub (nunca el agente) ve la tarjeta, y Alma solo paga sola lo que el dueño le encargó](071-tarjeta-de-alma.md) | vigente (enmienda la regla de tarjetas de Los 4) |
| 072 | [La Agencia de especialistas: los lee el Hub desde hub.spacioam.com y quien orquesta elige uno por parte, con su sombrero](072-agencia-de-especialistas.md) | vigente |
| 073 | [Early check-in del día: llegada hoy con la noche anterior libre se aprueba sola](073-early-checkin-del-dia.md) | vigente |
| 074 | [Cierre automático de proyectos: Alma cierra sola lo terminado, con su motivo y «Reabrir»](074-cierre-automatico-de-proyectos.md) | vigente |
| 075 | [Para ti: Pendientes abre en «Lo que necesito de ti» y solo trae pruebas de elegir](075-para-ti-lo-que-necesito-de-ti.md) | vigente (enmienda la regla de Pruebas de #1063) |
| 076 | [Para ti agrupado: lo que se repite va en una sola tarjeta](076-para-ti-agrupado.md) | vigente (amplía la 075) |
| 077 | [Los 4 grandes y a la vista, adentro de la isla (la fila de Los 4)](077-los-4-grandes-en-la-isla.md) | vigente |
| 078 | [Lo que Juan eligió no se queda quieto: a las 12 h sin sesión, Alma se lo pasa a Claude](078-lo-elegido-no-se-queda-quieto.md) | vigente |
| 079 | [El Mapa del Coordinador: el Coordinador arriba como destello y 3 filas de 4 pantallas](079-mapa-del-coordinador.md) | vigente |
| 080 | [Lo privado lo trae Alma: Los 4 nunca buscan en el correo](080-lo-privado-lo-trae-alma.md) | vigente |
| 081 | [Lo de OpenUltron: los secretos se tachan antes de la IA, y la hora y el día salen sin la IA](081-lo-de-ultron.md) | vigente |
| 082 | [Abrir con un toque: de pie, recorrer el menú no abre nada](082-abrir-con-un-toque.md) | vigente |
| 083 | [La Base de Los 4: el agente que se traba vuelve a una pantalla intermedia](083-base-de-los-4.md) | vigente |
| 084 | [Navegación por voz en el Navegador de Alma: «Navega con la voz» en el lugar del obturador](084-navegacion-por-voz.md) | vigente |
| 085 | [Kit de la Mac de IA local y Puente de escritorio](085-kit-mac-ia-local.md) | vigente (preparado; espera la Mac) |
| 086 | [Mi cocina: Herramientas por persona, el Diseñador de cocina con una más sana y los Logros en el Núcleo común](086-cocina-herramientas-y-disenador.md) | vigente |
| 087 | [Los 4 del tamaño de los semáforos, al lado de la isla](087-los-4-del-tamano-de-los-semaforos.md) | vigente |
| 088 | [Perfil de oficio: el perfil de la persona en Cocina y Música, con una sola pieza](088-perfil-de-oficio.md) | vigente (la línea espera a Juan) |
| 089 | [Toda notificación lleva a su contexto y su decisión](089-toda-notificacion-lleva-a-su-decision.md) | vigente |
| 090 | [El mensaje de Alma se abre con su contexto](090-el-mensaje-de-alma-con-su-contexto.md) | vigente |
| 091 | [La decisión con su recomendada, y el mensaje que sale de la isla](091-la-decision-con-su-recomendada.md) | vigente |
| 092 | [La ventanita cuelga de la isla y el número va dentro del texto](092-la-ventanita-cuelga-de-la-isla.md) | vigente |
| 093 | [Para después y responder desde la ventanita](093-para-despues-y-responder-desde-la-ventanita.md) | vigente |
| 094 | [Una promesa por mensaje, nunca un conteo](094-una-promesa-por-mensaje.md) | vigente |
| 095 | [El contexto que aprende, y la tarjeta de decisión con un solo scroll](095-el-contexto-que-aprende.md) | vigente |
| 096 | [Rust solo donde conviene, nunca una migración de todo](096-rust-solo-donde-conviene.md) | vigente |
| 097 | [Un sitio no seguro pide el sí de Juan, con sus riesgos](097-sitio-no-seguro-pide-permiso.md) | vigente |
| 098 | [Cola de sesión: cada 3 horas, los 3 proyectos más viejos que esperan a una sesión](098-cola-de-sesion-cada-3-horas.md) | vigente |
| 099 | [La ventanita solo sale sola con una decisión, se esconde de verdad y Alma tiene su lugar en ella](099-la-ventanita-solo-sale-con-una-decision.md) | vigente |
| 100 | [El progreso de cada pedido lo calcula una sola función y Los 4 son sus puntos](100-progreso-de-cada-pedido.md) | vigente |
| 101 | [El aviso de logro: primero C (el sello) y luego A (arriba)](101-aviso-de-logro-c-y-luego-a.md) | vigente |
| 102 | [Ruta propia: una sola puerta para generar, y Higgsfield solo para lo complejo](102-ruta-propia-higgsfield-solo-lo-complejo.md) | vigente |
| 103 | [Las tres formas del aviso: C en una reunión, B en lo demás y A al tocar](103-las-tres-formas-del-aviso.md) | vigente |
| 104 | [Los 4 no se apagan con trabajo: la hora vencida nunca mata un pedido](104-los-4-no-se-apagan-con-trabajo.md) | vigente |
| 105 | [El arranque de la app aterriza en la roca del inicio](105-arranque-aterriza-en-la-roca.md) | vigente |
| 106 | [La llamada del inicio es un chat de voz; el tablero de la llamada se vuelve burbujas ricas](106-chat-de-voz.md) | vigente |
| 107 | [La ventanita y el banner empiezan debajo de la isla y del área segura](107-la-ventanita-debajo-de-la-isla.md) | vigente |
| 108 | [En el iPad, el aviso de la isla va debajo de la hora y nada desenfoca la isla](108-el-aviso-del-ipad-debajo-de-la-hora.md) | vigente |
| 109 | [Antialgoritmo: las ideas de Alma salen fuera de la caja](109-antialgoritmo-ideas-fuera-de-la-caja.md) | vigente |
| 110 | [Nadie de Los 4 queda «trabajando» sin su turno real](110-retomar-lanza-el-turno-real.md) | vigente |
| 111 | [«Llévame a casa»: Alma pregunta el transporte en el inicio y el Uber queda listo](111-mandado-transporte.md) | vigente |
| 112 | [El astro tiene vida propia: su carácter sale del movimiento de la siesta](112-astro-con-vida-propia.md) | vigente |
| 114 | [Todo trabajo lleva el criterio del Consejo de expertos: sus guías al trabajar y su auditoría después](114-consejo-de-expertos.md) | vigente |
| 113 | [Reseñas difíciles: análisis el mismo día, respuesta pública a los 10 días con el sí de Juan](113-resenas-dificiles.md) | vigente |
| 115 | [Lo trabado de Juan se retoma solo: Los 4 no se quedan atorados](115-los-4-retoman-lo-trabado.md) | vigente |
| 116 | [Los 4 bloquean el valor de una llave, no la palabra](116-los-4-bloquean-el-valor-de-una-llave.md) | vigente |
| 117 | [La isla solo pide algo o muestra el avance](117-la-isla-solo-pide-o-muestra-el-avance.md) | vigente |
| 118 | [Los mapas de la app siguen la Fase del día (versión E)](118-mapas-por-fase-del-dia.md) | vigente |
| 119 | [Estudio de motion: los videos se hacen con HyperFrames en GitHub, y el arte pasa por una sola puerta](119-estudio-de-motion-hyperframes.md) | vigente |
| 120 | [IA local en la nube: una L4 spot en nuestro Google Cloud, apagada sin trabajo y con tope de US$30 al mes](120-ia-local-en-la-nube.md) | vigente |
| 121 | [Alma guía: la frase de Alma con la música y el Moment arriba de la roca](121-alma-guia.md) | vigente |
| 122 | [En vivo de Jam Studio: solo cuentas de Alma, lo abre el principal, PeerJS como la Sala y se graba por la reunión](122-en-vivo-de-jam-studio.md) | vigente |
| 123 | [La Jam session en la Cocina nace en la isla y la marca el anfitrión](123-jam-session-cocina.md) | vigente |
| 124 | [Trámites: el paso previo arranca ya, cada paso con su estado y se fija en la isla](124-tramites-con-paso-previo.md) | vigente |
| 125 | [Storyboards al estilo Disney 80 y 90 y Pixar en una sola pieza; Storyboard → Movie still → Creación](125-estilo-de-storyboards-y-proceso-del-creador.md) | vigente |
| 126 | [Ordenar el teléfono puede quitar los álbumes que Alma armó (y solo esos)](126-quitar-los-albumes-de-alma.md) | vigente |
| 127 | [El chat con Alma: la roca no tapa la caja, nada se fija sin título y motivo, «Escribiendo…» con tiempo límite y la piel C](127-la-roca-no-tapa-la-caja-del-chat.md) | vigente |
| 128 | [El camino del pedido en las órbitas: procesando → plan → Los 4](128-camino-del-pedido-en-las-orbitas.md) | vigente |
| 129 | [Cadena de respaldo de Claudio: una sola función decide dónde corre cada pedido](129-cadena-de-respaldo-de-claudio.md) | vigente |
| 135 | [El chat escrito es una réplica del chat de voz; colgar vuelve al chat con la conversación (cambia en parte la 106 y la 127)](135-el-chat-escrito-es-replica-del-chat-de-voz.md) | vigente |
| 132 | [Alma y su entorno: todo reacciona a su paso](132-alma-y-su-entorno.md) | vigente |
| 131 | [Pago de tarjetas: un lector fijo por banco, sin IA, y Alma nunca paga](131-tarjetas-sin-ia.md) | vigente |
| 133 | [Reserva de cupo para huéspedes y lo de fondo por GitHub: una sola función decide](133-reserva-de-huespedes-y-fondo-en-github.md) | vigente |
| 138 | [El inicio queda vivo: volver al inicio nunca lo carga de cero](138-el-inicio-queda-vivo.md) | vigente |
| 136 | [Una pieza por cosa: Los 4 con una sola pieza en todas las pantallas y la roca en la escala común](136-una-pieza-por-cosa.md) | vigente |
| 142 | [En la isla, o Los 4 o el texto; una pantalla de la app nunca la deja borrosa debajo](142-o-los-4-o-el-texto.md) | vigente |
| 144 | [El aviso del inicio va dentro de la Tarjeta de la hora: Carpeta, Navegador y Ajustes no se mueven](144-el-aviso-va-en-la-hora.md) | vigente |
| 137 | [Elegir en una prueba es instantáneo: se guarda primero en el aparato y nunca se pierde](137-elegir-se-guarda-primero-en-el-aparato.md) | vigente |
| 134 | [Director automático del En vivo de Jam Studio: corta al compás a donde hay acción, dice por qué y se puede fijar](134-director-automatico-del-en-vivo.md) | vigente |
| 140 | [La roca no tapa los botones de una hoja, y los nombres de la órbita no se congelan encima de nada](140-la-roca-no-tapa-los-botones-de-una-hoja.md) | vigente |
| 141 | [Una sola regla de capas mientras algo vuela: la barra de arriba nunca tapa sus botones](141-un-grupo-baja-entero.md) | vigente |
| 143 | [El progreso va por secciones, con filtros que filtran y la decisión ahí mismo; GitHub no se ve](143-progreso-por-secciones.md) | vigente |
| 145 | [En el chat, Enviar siempre se ve al final del cuadro y la roca queda en su lugar junto al cuadro, nunca encima de un botón](145-enviar-siempre-a-la-vista-y-la-roca-en-su-lugar.md) (cambia en parte la 106 y la 135) | vigente |
| 146 | [Cuando la respuesta son datos que se siguen, Alma pone una Tarjeta de datos; la primera es «Tus tarjetas», por banco y con «Pagado» por moneda](146-tarjeta-de-datos.md) | vigente |
| 147 | [El resumen de los últimos 5 pasos va siempre a la vista, en el chat y en Lo que pienso, y desde ahí se sigue](147-el-resumen-de-pasos.md) | vigente |
| 148 | [Notas: el aparato guarda primero, Alma ordena por temas y «Implementar» va al cerebro activo; el Navegador baja al menú](148-notas.md) (cambia en parte la 047 y la 144) | vigente |
| 149 | [Un solo Claudio: las mismas instrucciones en todo cerebro, y un relevo para seguir donde quedó el otro](149-un-solo-claudio.md) | vigente |
| 150 | [El aviso dice qué pasó, al tocarlo sale ya, y nadie habla encima mientras se revisa](150-el-aviso-dice-lo-que-paso.md) (cambia en parte la 090 y la 117) | vigente |
| 151 | [Voice ID: Alma reconoce la voz de Juan solo para lo que actúa](151-voice-id-solo-para-lo-que-actua.md) | vigente |
| 152 | [El reparto de Jam Studio: 20 % neto para Alma y el 80 % por algoritmo entre quienes tocaron](152-reparto-de-jam-studio.md) | vigente |
| 153 | [El Sistema del público: una sola pieza, hecha con el sistema del inicio, para las páginas que ven terceros](153-sistema-del-publico.md) | vigente |
| 154 | [El Resumen de la isla: dos veces al día, callado, y lo urgente sigue al momento](154-el-resumen-de-la-isla.md) (cambia en parte la 117) | vigente |
| 167 | [La Pantalla de Alma: una pieza, con píldoras y formas combinadas, y las barras que no se van](167-pantalla-de-alma.md) (cambia en parte la 056 y la 121) | vigente |
| 155 | [El progreso dice lo que de verdad pasa: un lugar es de Claudio, la etapa sale de lo que hay y la roca vive en el encabezado](155-el-progreso-dice-la-verdad.md) (cambia en parte la 143) | vigente |
| 156 | [La caída de vuelta: al volver al inicio, las barras quietas y la roca cae a su lugar](156-volver-quietas-cae.md) (completa el punto 5 de la 138) | reemplazada por 271 |
| 271 | [La vuelta al inicio: las barras cambian de forma y la roca camina a su casa](271-volver-morph-y-camina.md) (reemplaza la 156; completa el punto 5 de la 138) | vigente |
| 158 | [Sonidos de Alma: una puerta, sonido del sistema en la app y callan en la llamada](158-sonidos-de-alma.md) | vigente |
| 159 | [El Botón Record único: redondo, con su LED, se mueve con la voz; en las pruebas y en «Contestar con voz»](159-boton-record-unico.md) | vigente |
| 160 | [A los socios no se les contacta por lo operativo (ni mensajes, ni tareas, ni propuestas), salvo que Juan lo pida; si escriben, se les contesta](160-socios-sin-contacto-operativo.md) | vigente |
| 161 | [La Ficha de mis datos: Alma la arma sola, lo que tú corriges manda y el correo solo sugiere](161-ficha-de-mis-datos.md) | vigente |
| 162 | [En todo chat, junto a Enviar, siempre Nota de voz y Mejorar](162-trio-junto-a-enviar.md) (cambia en parte la 145, la 106 y la 135) | vigente |
| 164 | [Red de dispositivos: solo nuestros equipos, cifrada desde ya, y lista para abrirse por etapas](164-red-de-dispositivos.md) (amplía la 085) | vigente |
| 165 | [Publicar el Hub sin versiones: una Entrada fija publicada una vez y el Código vivo en modo desarrollo](165-publicar-sin-versiones.md) (el corte espera el sí de Juan) | vigente |
| 166 | [Toda decisión trae sus opciones, y lo que no se puede decidir es una notificación](166-toda-decision-con-opciones.md) (cambia en parte la 075 y completa la 091) | vigente |
| 169 | [Los rótulos sobre el cielo del inicio se quedan como están](169-rotulos-del-inicio-como-estan.md) | vigente |
| 168 | [Las reseñas difíciles se responden solas: agradecen, dicen que ya tomamos medidas y nunca se disculpan](168-resenas-dificiles-se-responden-solas.md) (cambia en parte la 113) | vigente |
| 170 | [Nada se queda callado 24 h: un aviso al día con lo que lleva 24 h sin avance](170-nada-se-queda-callado-24-h.md) | vigente |
| 171 | [Línea sin confianza: por la línea nueva nadie es administrador ni huésped solo por su número](171-linea-sin-confianza.md) | vigente |
| 172 | [Una queja o una urgencia avisa a una persona sin esperar a la IA, y el agente chico empieza en sombra](172-una-queja-avisa-sin-ia.md) | vigente |
| 173 | [Lo de hoy en el teléfono, y los accesos aparte y con Face ID](173-lo-de-hoy-en-el-telefono.md) | vigente |
| 174 | [El código de emergencia sale solo cuando un huésped lleva 15 minutos sin poder entrar](174-codigo-de-emergencia.md) | vigente |
| 175 | [Un pedido guardado sin internet sale solo con un sí y se hace una sola vez](175-pedido-guardado-una-sola-vez.md) | vigente |
| 176 | [Las conversaciones se hablan entre sí: el dato que llega después se suma al pedido en proceso](176-las-conversaciones-se-hablan.md) (completa la 070) | vigente |
| 177 | [Sin revisión no sale: si el revisor falla, la respuesta espera](177-sin-revision-no-sale.md) | vigente |
| 178 | [El cerebro chico en la nube mira en sombra, fuera del turno y con el mismo contrato](178-cerebro-chico-en-la-nube.md) | vigente |
| 179 | [Un enlace corto con datos de contacto solo se abre con sesión](179-enlace-corto-privado.md) | vigente |
| 180 | [La lista de sitios peligrosos sale de Google y la de oficiales crece sola](180-lista-de-sitios-peligrosos.md) | vigente |
| 182 | [El Modelo Alma recomienda con 4 fuentes, y primero solo recomienda](182-modelo-alma.md) | vigente |
| 183 | [Si la IA se cae a media tarea, Alma sigue donde quedó](183-retoma-donde-quedo.md) | vigente |
| 184 | [Si Claude retira un modelo, Alma sigue con su equivalente y avisa una vez](184-modelo-retirado.md) | vigente |
| 185 | [El orden de la IA sale de una tabla de rutas, sin preferir marca, y lo que no llega al mínimo lleva supervisores](185-rutas-de-la-ia-y-supervisores.md) | vigente |
| 186 | [Solo entra lo que Meta firmó: la Puerta de los mensajes de Meta](186-puerta-de-los-mensajes-de-meta.md) | vigente |
| 187 | [El laberinto de las 3 llaves: la defensa contra copias y agentes](187-laberinto-de-las-3-llaves.md) | vigente |
| 188 | [El Buscador en paralelo: hasta 15 páginas públicas a la vez, desde GitHub y con un portero](188-buscador-en-paralelo.md) | vigente |
| 189 | [Cada paso dice de qué pedido es, y la pestaña de Juan solo se presta para el suyo](189-el-paso-dice-su-pedido.md) (cambia en parte la 079) | vigente |
| 190 | [Respuestas revisadas antes de salir: consultas y promesas vencidas pasan por el mismo revisor](190-respuestas-revisadas-fuera-de-la-cola.md) | vigente |
| 191 | [Lo alcanzado no se pierde: si Claudio por la API se corta, lo no subido va a su rama y al relevo](191-lo-alcanzado-no-se-pierde.md) | vigente |
| 192 | [El peldaño de la Mac: el mismo modelo abierto en la Mac, solo consultas y sin puertos](192-peldano-de-la-mac.md) | vigente |
| 193 | [El examen propio del Modelo Alma: casos inventados, sin juez, un error grave es 0, apagado y con tope](193-examen-propio.md) | vigente |
| 194 | [IA local más rápida: un modelo chico adelanta y el grande corrige, y solo se usa si se midió que gana](194-ia-local-mas-rapida.md) | vigente |
| 195 | [Al instante: la foto borrosa, la última pantalla, tocar sin esperar y subir mientras escribes](195-al-instante.md) | vigente |
| 196 | [Una solicitud todavía no es una reserva: Alma no le escribe](196-una-solicitud-no-se-contesta.md) | vigente |
| 198 | [La isla es de Los 4: lo que pide algo entra con una palabra y queda en un número](198-los-4-primero.md) (cambia en parte la 058, 100, 104, 108 y 154) | vigente |
| 199 | [El Centro de mando no cambia solo: si el Hub falla, se queda lo último en su orden](199-el-centro-de-mando-no-cambia-solo.md) | vigente |
| 200 | [Los 4 van sin círculos y al tocarlos se ve cómo va todo](200-los-4-sin-circulos-y-a-su-progreso.md) | vigente |
| 201 | [Alma tiene su propia línea de fotos, y el banner de Los 4 cambia con cada persona](201-fotos-y-banner-de-alma.md) | vigente |
| 130 | [Alma nunca borra sin permiso: sugiere grupos y el usuario confirma cada uno](130-alma-nunca-borra-sin-permiso.md) | vigente |
| 206 | [El Consejo de expertos se nombra por lo que cuida cada uno, nunca por un nombre propio](206-consejo-por-su-aporte.md) | vigente |
| 207 | [El Kindle vive en su propio proyecto: el Hub recibe y se lo pasa, y su destino es un repo abierto](207-kindle-aparte.md) | vigente |
| 202 | [Find by ALMA es el único nombre del navegador de Alma](202-find-by-alma-unico-nombre.md) | vigente |
| 157 | [La isla con señal y batería: en el inicio del iPhone la isla se ensancha y las muestra adentro, sin la hora](157-isla-con-bateria-y-senal.md) | reemplazada por la 211 |
| 208 | [Una prueba se descarta con su motivo, escrito o en nota de voz](208-descartar-una-prueba-con-su-motivo.md) | vigente |
| 209 | [Desatar choques: los cambios que chocan solo por ?v= o por un índice se destraban solos](209-desatar-choques.md) | vigente |
| 210 | [El Navegador de la casa: Magnitude en la Mac, pedido desde el chat de Alma, que solo mira](210-navegador-de-la-casa.md) | vigente |
| 211 | [La barra real del iPhone: la hora, la señal y la pila son las de iOS, y Los 4 bajan a la barra de arriba](211-la-barra-real-del-iphone.md) | vigente |
| 212 | [Un solo chat de desarrollo: las demás sesiones le informan a Claudio, y Claudio une](212-un-solo-chat-de-desarrollo.md) | vigente |
| 213 | [Un solo hilo: lo que Juan habla con la sesión y con el Claudio de la app lo saben los dos](213-un-solo-hilo-con-claudio.md) | vigente |
| 214 | [Alma usa tu computadora: Windows o Mac, pedido en su chat, con un plan antes y el sí de Juan](214-alma-usa-tu-computadora.md) | vigente |
| 217 | [La página primero, y mientras le toca a Juan es de Juan](217-la-pagina-primero-y-es-de-juan.md) | vigente |
| 219 | [Lo que Alma le dice a un huésped tiene detrás a una persona](219-lo-que-alma-dice-tiene-una-persona.md) (completa la 050, la 172 y la 174) | vigente |
| 220 | [Refuerzos de privacidad](220-refuerzos-de-privacidad.md) (completa la 190 y la 196) | vigente |
| 218 | [Los 4 piensan con dos cerebros: Claude Code y la API, y el que no puede le deja el turno al otro](218-los-4-con-dos-cerebros.md) | vigente |
| 221 | [El login comprueba una sesión sin llave compartida: ningún backend lleva una llave de reserva escrita](221-verify-sin-llave.md) | vigente |
| 224 | [«No contestar» es una señal, no un texto](224-no-contestar-es-una-senal.md) (completa la 172 y la 219) | vigente |
| 229 | [Aprender piano: espera, repite y se proyecta en la pared, con cualquier piano](229-aprender-piano.md) | vigente |
| 225 | [Un encargo preparado: Alma conversa de parte de Juan y enseña láminas](225-encargo-preparado-y-laminas.md) | vigente |
| 226 | [Chats: lo que espera por Juan, y cada tema en su chat](226-chats-lo-que-espera-a-juan.md) (completa la 089, la 150 y la 199) | vigente |
| 227 | [Alma expandida y lanzada: la roca llena la pantalla con dos dedos, y con uno abre la voz o el texto](227-alma-expandida.md) | vigente |
| 228 | [Reporte vivo: el gráfico es el control, una sola pieza para todos los reportes](228-reporte-vivo.md) (cambia una línea de la 100) | vigente |
| 230 | [Un solo chat con Alma: voz y texto son la misma pantalla, y una caja para mandar](230-un-solo-chat.md) (cambia en parte la 106, la 135 y la 162) | vigente |
| 231 | [En la app, la barra de arriba lleva la fecha y Los 4; la hora es la del aparato](231-la-fecha-y-los-4-en-la-barra.md) (cambia en parte la 211) | vigente |
| 233 | [Conectar: una forma sencilla de conectar con personas nuevas](233-conectar.md) | vigente |
| 235 | [Spacio AM abre en el Mapa del día, y «Lo de hoy» queda a un deslizar](235-mapa-del-dia.md) | vigente |
| 236 | [Wearables: pruébate unas gafas en vivo, con la cámara y sin que nada salga del aparato](236-wearables.md) | vigente |
| 238 | [La Habitación de Alma: profundidad, sombra y un sol que se baja, sobre el mismo cielo](238-habitacion.md) | vigente |
| 239 | [Páginas que te guían: una pregunta a la vez, y nadie empieza dos veces](239-paginas-que-te-guian.md) | vigente |
| 240 | [La secretaria de la voz se reintenta una vez, solo antes de escribir nada y sin frase nueva](240-reintento-de-la-secretaria.md) | vigente |
| 241 | [Un prototipo para elegir llega siempre a Alma › Pruebas, también desde una sesión sin la llave del robot](241-prototipos-siempre-en-pruebas.md) | vigente |
| 242 | [El inicio en 3D: un cuarto, las barras de gel y la misma Alma con volumen; cada pieza toca su botón de siempre](242-inicio-en-3d.md) | vigente |
| 243 | [El paro forzado del Joule: la cocción nunca se cierra sola](243-paro-forzado-del-joule.md) | vigente |
| 244 | [El motor propio: en Alma, un solo choque mueve, alumbra y suena; Unreal, solo en Body y en Health](244-motor-propio.md) (completa la 158 y la 242) | vigente |
| 245 | [La Entrada de Cocina y la Rueda del Joule: precalentar sin abrir una receta](245-entrada-de-cocina-y-rueda-del-joule.md) | vigente |
| 246 | [El solecito: bajar la luz de Alma por un rato, con el mismo astro y una sola luz](246-solecito.md) (completa la 238 y la 242) | vigente |
| 247 | [En Health te ves con tu escaneo, y solo como silueta: el cuerpo en sombra, lo demás con luz y neblina](247-silueta-de-health.md) | vigente |
| 248 | [Precios del día: una pila de estrategias en ensayo, que no escribe en Hospitable](248-precios-del-dia.md) | vigente |
| 250 | [Señales de demanda: el recolector solo junta filas con su fuente; nunca pone un precio](250-senales-de-demanda.md) | vigente |
| 251 | [Precios vive en su propio proyecto: nace fuera del Hub y se enciende como biblioteca, igual que el Kindle](251-precios-aparte.md) (completa la 207, la 248 y la 250) | vigente |
| 252 | [La cadena de imagen del motor propio: cine con fórmulas propias, por niveles, y apagada: Juan eligió «como hoy»](252-imagen-de-cine.md) (completa la 244 y la 242) | vigente |
| 253 | [Chispas y polvo: la cuarta reacción del mismo golpe del motor propio, pocas, cortas y apagadas de fábrica](253-chispas-y-polvo.md) (completa la 244 y la 252) | vigente |
| 255 | [Profundidad de escena: la luz por distancia del Movie still, con luz viva que también sube y baja y ajustes por zona](255-profundidad-de-escena.md) | vigente |
| 256 | [Arriba de Alma, en el inicio, no hay ningún widget: la Pantalla de Alma queda apagada](256-sin-widget-arriba-de-alma.md) (cambia la 121 y la 167) | vigente |
| 257 | [Oferta: Alma la calcula y la sigue, Juan da un solo sí, una persona toca «Enviar» en Airbnb, y el precio en el calendario nace apagado](257-oferta-con-si-de-juan.md) (parte de la 013 y la 057) | vigente |
| 258 | [Reportes y Pruebas son partes aparte del Hub: nacen apagadas y, encendidas, le devuelven más de 200 KB](258-reportes-y-pruebas-aparte.md) (completa la 021 y la 207) | vigente |
| 259 | [Los 4 guían dentro de la página: la instrucción se lee completa, se señala el campo correcto, al entrar lo llevan a la página del encargo y ningún pedido vago le llega a Juan](259-los-4-guian-dentro-de-la-pagina.md) (completa la 116, la 124, la 200 y la 217) | vigente |
| 266 | [Los títulos de Alma van en la letra de su logo, la Λ solo en los rótulos, y Valky queda para Spacio AM](266-la-letra-de-alma.md) | vigente |
| 264 | [La hoja que manda: un personaje tiene una sola hoja aprobada, fuera de la escena](264-la-hoja-que-manda.md) | vigente |
| 262 | [Mis recetas: las que cada persona cuenta, privadas, sin nada inventado](262-mis-recetas.md) | vigente |
| 261 | [La carne molida en el Joule: nunca menos de 56 °C, con el tiempo de una sola tabla](261-carne-molida-segura.md) | vigente |
| 268 | [Lo que pasa en el chat no va en el pedido a Desarrollo](268-lo-del-chat-no-va-en-el-pedido.md) | vigente |
| 265 | [Una receta se hace de varias formas: tarjetas, con su fuente oficial y recordadas en el aparato](265-formas-de-hacer-una-receta.md) (parte de la 043, la 086 y la 123) | vigente |
| 269 | [El menú de navegación es una rueda: gira igual de grande y solo crece la lupa con su ícono](269-el-menu-es-una-rueda.md) (cambia la forma de la 034, la 047 y la 064) | vigente |
| 270 | [Los 4 celebran chocando los cinco, una vez por entrega de verdad](270-choca-los-cinco.md) | vigente |
| 272 | [Los efectos de Alma: sutiles, en cadena y con su verdad; cada uno en una sola pieza](272-efectos-sutiles.md) (completa la 132 y la 136) | vigente |
| 273 | [Las páginas no se caen cuando Cloudflare KV no responde: memoria corta y respaldo desde GitHub](273-las-paginas-no-se-caen-sin-kv.md) (completa la 006 y la 023) | vigente |
