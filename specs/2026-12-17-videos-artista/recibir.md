# Recibir: videos-artista
**Pedido tal cual:** «Quiero que implementemos esto para los perfiles de música de artistas y que puedan producir sus propios
videos de esta forma: que desarrollen un concepto, una idea; se puedan grabar ellos mismos o usar un avatar creado, y tienen
que narrar las escenas que quieren que aparezcan. Esto se mezcla con el modo editor que teníamos pensado para Moments: es una
mezcla, porque aquí ellos también van a tener acceso a una herramienta similar.» (Juan, 17-dic-2026, por chat, con un video
de referencia de redes).

**El video de referencia (solo la idea, no se copia ni se guarda):** 38 s que comparan una toma real de músicos en un cuarto
cualquiera con la misma toma con un mundo creado por IA alrededor. La idea: un artista con poco presupuesto se filma en su
sala con una cámara normal y la IA pone el entorno.

**En una frase, con palabras del glosario:** desde su **Perfil de oficio** de Música (Jam Studio), un artista arma su
**Video de artista**: un concepto, sus **escenas** narradas con su voz en el **Tablero de corcho**, cada **panel** grabado por
él (o hecho con su avatar) y con un **Mundo con IA** alrededor, y al final lo edita como un **Moment** y queda en su perfil.

**Para quién es y qué le pasa hoy:** para quien hace música en Jam Studio. Hoy su perfil muestra Skills · Herramientas ·
Logros, pero no tiene cómo mostrar su música en video; un video con escenografía cuesta lo que un artista que empieza no
tiene.

**Qué se sabe ya (hechos con su fuente):**
- El **Modo creador** ya existe: Tu material, Tablero de corcho con storyboard a lápiz, hoja de personaje, tope de 2:00; sus
  pasos 1 a 5 dicen «pronto» (specs/2026-12-14-modo-creador-escena; `alma/creador.html`, `apps-script/creador.js`,
  `js/creador-lapiz.js`).
- Su R-06 dice «sin servicios de imagen ni video de pago». Este pedido necesita uno: cambia esa regla para el Video de
  artista (pregunta 1).
- **Moments** tiene el editor del tramo lento y su R3 «Moments que dirige» reusa la Escena del Modo creador
  (specs/2026-12-15-moments-y-ordenar).
- El perfil de Música es el **Perfil de oficio** (Decisión 088; `js/sa-perfil-oficio.js`, `js/jam-oficio.js`): sus pestañas
  son siempre Skills · Herramientas · Logros y cuenta en el aparato, porque Jam Studio no tiene sesión (Decisión 065).
- Jam Studio, Moments y Body Skills son **Módulos** que también serán **App aparte** (Decisión 065); la Cámara va al centro
  del menú (Decisión 064).
- Lo social (compartir con otros) vive en **Clubs**, por la **Puerta a Clubs**; ningún módulo arma su propia red.

**Qué no se sabe todavía:** qué motor de video con IA se usa y quién lo paga; cómo se crea el avatar y con qué
consentimiento; si el video sale a redes o solo vive en el perfil; y cómo entra el artista al flujo (banco «Videos de
artista»: A · B · C).
