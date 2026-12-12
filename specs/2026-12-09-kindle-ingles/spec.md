# Spec: kindle-ingles
## Problema
El Kindle de Christine (perfil de familia) muestra todo en español y ella lo quiere en inglés. Juan: «se debe poder cambiar en la configuración del tablero», sin entrar a los ajustes del Kindle ni de KOReader.
## Solución
Cada Kindle tiene un idioma (español, el de siempre, o inglés). En Ajustes del tablero hay una fila «Idioma · Language» con Español / English. Al elegir English, ese Kindle muestra en inglés el menú y todas las pantallas, su Lectura, su configuración en el celular, y KOReader cambia sus propios menús (se reabre solo). El Kindle de Juan no cambia.
## Historias de usuario
### H1 · Elegir el idioma en Ajustes del tablero (P1)
Como dueña de un Kindle, puedo elegir Español o English en Ajustes del tablero, y el Kindle lo recuerda.
**Por qué esta prioridad:** sin el interruptor no hay nada más.
**Prueba sola:** en la simulación de KOReader, tocar English guarda el idioma en el Kindle y en su llave del Hub, y pide reabrir KOReader en inglés.
**Escenarios:** 1. **Dado** un Kindle en español, **cuando** toca Ajustes → Idioma → English, **entonces** las pantallas que dibuja el Kindle salen en inglés y KOReader se reabre en inglés.
### H2 · Las pantallas del Hub en inglés (P1)
Como dueña de un Kindle en inglés, veo el menú, Inicio, Mi tablero, Casa, Música, Familia, Ciudades, Libros y avisos en inglés, con fechas en inglés.
**Prueba sola:** el Hub dibuja cada vista con una llave en inglés y no queda texto en español.
**Escenarios:** 1. **Dado** una llave con idioma en, **cuando** pide la vista inicio, **entonces** el menú dice Home, Library… y la fecha va en inglés.
### H3 · Su Lectura en inglés (P2)
Como dueña de un Kindle en inglés, mi Lectura del sábado trae títulos, resúmenes, nombres de temas y el EPUB en inglés.
**Prueba sola:** armar la Lectura de un perfil en inglés pide al modelo escribir en inglés y el EPUB dice lang en.
### H4 · Configurar desde el celular en inglés (P2)
Como dueña de un Kindle en inglés, la página del QR (temas, fuentes, libros, Mi tablero con Alma) y el texto para mi Claude salen en inglés.
**Prueba sola:** la página abierta con un boleto de un Kindle en inglés muestra sus textos en inglés y Alma pregunta en inglés.
## Requisitos
- **R-01**: El idioma es de la llave (no del perfil): español por defecto; solo «es» o «en».
- **R-02**: Un solo lugar traduce en el Hub y uno en el Kindle; un check revisa que cada texto que pasa por ahí tenga su inglés.
- **R-03**: Cambiar el idioma no toca la llave, los temas, los libros ni Mi tablero.
- **R-04**: Lo del administrador principal (Kindle de Juan) sigue igual.
## Éxito medible
- **E-01**: Con una llave en inglés, ninguna vista del Kindle muestra una palabra en español (revisión automática sobre las vistas dibujadas).
- **E-02**: Christine cambia el idioma desde Ajustes del tablero sin salir a otra configuración.
## Supuestos
- El texto que manda el Hub como error o aviso al Kindle también va en el idioma de la llave.
- Las noticias completas («Leer completo») quedan en el idioma original del artículo (no se traducen).
