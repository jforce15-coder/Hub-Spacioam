# Navegación por voz en el Navegador de Alma · «Navega con la voz»

## Problema
En el Navegador de Alma, Juan abre una página y tiene que buscar con el dedo, entre menús, la opción que quiere. Las manos
de Alma (leer, marcar, tocar) solo trabajaban durante la llamada de voz. Juan (17-dic-2026): «el usuario abre el URL y luego
dice qué es lo que quiere buscar… navegar hacia alguna opción que se asemeje… Si hay pantalla de login, mostrar la pantalla
de login».

## Solución
El botón «Navega con la voz» en el lugar del obturador de la Cámara, fuera de la llamada: dictado en el teléfono (con lo
dicho a medias ya marca) → atajos sin modelo → sin página, la web y el sitio oficial → con página, la tabla y el puntaje
local → solo en la duda, una pregunta corta al Hub (`navVozElegir`) → si nada, la web. Marca con el círculo durazno,
comprueba antes de tocar (stale_target) y dice en una frase a dónde llegó. En un inicio de sesión se detiene («te toca a
ti»); lo que paga, envía o borra lo marca pero no lo toca. Decisión 084. Ideas de Freefall (MIT) y OpenUltron (Apache 2.0),
adaptadas.

## Árbol de decisiones
- Cómo se entra → **tinta** (Juan, 17-dic-2026): el botón «Navega con la voz» en el lugar y del tamaño del obturador de la
  Cámara, en vertical y en horizontal. (Se había armado una prueba A · B · C de la entrada; no se subió: Juan ya lo decidió.)
- Una pestaña nueva → tinta (Juan): «muéstrame seguridad social de España» busca en la web y abre el sitio oficial.
- Qué pasa en un inicio de sesión → tinta (Juan): se muestra y se detiene.
- Qué pasa con pagar/enviar/borrar → tinta (reglas de las manos): se marca, no se toca.
- Cuánto cuesta → tinta (pedido): el teléfono primero; la IA solo en la duda, el modelo rápido, 60 por hora.
- Durante la llamada → tinta: la maneja Alma con sus manos; «Dime qué buscas» no aparece.

## Historias de usuario
1. Como administrador, en una página abierta toco «Navega con la voz», digo «llévame a precios» y Alma marca «Tarifas» y me lleva ahí.
1b. Como administrador, en una pestaña nueva digo «muéstrame seguridad social de España» y Alma abre el sitio oficial (.gob.es).
1c. Como administrador, con ese sitio ya abierto, lo mismo me dice «Ya estás en…».
1d. Como administrador, el botón está donde está el obturador de la Cámara, de pie y de lado.
2. Como administrador, digo «atrás», «recarga» o «hasta arriba» y pasa al instante, sin esperar a ninguna IA.
3. Como administrador, si la página tiene dos opciones parecidas («Mi cuenta» y «Cuenta empresarial»), Alma elige la correcta en un par de segundos.
4. Como administrador, si lo que pido no está en la página, Alma lo busca en la web (o en el buscador del sitio si digo «en esta página»).
5. Como administrador, si llego a un inicio de sesión, Alma me lo muestra y dice «Aquí está el inicio de sesión. Te toca a ti.»
6. Como administrador, si pido «pagar», Alma me marca el botón pero no lo toca.
7. Como administrador, si la página cambia mientras Alma busca, Alma no toca otra cosa: vuelve a mirar.

## Tickets (una rama por repo, un PR por repo)
- T1 · App, reglas: `NavegadorVozReglas.swift` + `Pruebas/NavegadorVoz/main.swift` + paso «Probar la navegación por voz».
- T2 · App, página: «tabla» e «ir» en `ManosAlma.swift` + `Pruebas/NavegadorVoz/pagina.mjs` (Chromium).
- T3 · App, flujo y entrada: `NavegadorVoz.swift` (con `BotonNavegaVoz` en el lugar del obturador), `ContentView.swift`, `SesionAudioReglas.Quien.navegador`.
- T4 · Hub: `apps-script/navegadorvoz.js` (`navVozElegir_`), su caso en `Código.js`, glosario, Decisión 084.
- T5 · Sin página: la web y el sitio oficial (`elegirSitio`, `resto`, `yaAqui`; `dominio` en la tabla).

## Rondas de revisión (Juan, 17-dic-2026: «revísalo 3 veces y cada vez hazle mejoras más finas»)
Cada ronda: revisión del diff línea por línea, pruebas Swift en la Mac del PR, la prueba del JS en Chromium
(Pruebas/NavegadorVoz/pagina.mjs) y una simulación con capturas en iPhone (390 × 844 y de lado) y iPad (1024 × 1366 y de lado):
el JS real de las manos sobre páginas de ejemplo y el botón en el punto de ObturadorReglas.lugar.

**Ronda 1 · que funcione.** El flujo completo de «muéstrame seguridad social de España» desde una pestaña nueva: buscador →
el resultado oficial (sede.seg-social.gob.es) marcado → el sitio → «vida laboral» → inicio de sesión («Te toca a ti»).
Arreglos: si lo dicho a medias marcó una opción y la frase final no la confirma, el círculo se borra antes de seguir;
«el buscador no contestó» ya no se dice como si fuera un inicio de sesión; el progreso del botón gira con el reloj
(TimelineView), no con un onAppear que SwiftUI puede saltarse.

**Ronda 2 · casos difíciles y rapidez.** Revisados: menús que se abren al pasar el dedo (fila «oculto», se va por la
dirección), sitios en inglés, nombres parecidos, la página que cambia sola (stale_target), el buscador del sitio, sin red
(el Hub no contesta → la mejor por puntaje en 4 s). Arreglos: sin internet o con el aviso de cookies del buscador no hay
resultados y lo dice («No me llegaron resultados de la web…») en vez de «no vi un sitio claro»; con unos resultados ya
abiertos, si uno trae todo lo pedido (y del país que se dijo) se abre ese sin buscar otra vez. Pruebas nuevas para los dos.
Rapidez: atajos y página abierta sin red (la tabla tarda 28–41 ms); la única espera de red es el buscador o, solo en la
duda, el Hub (máximo 4 s).

**Ronda 3 · acabado.** Todas las frases en un solo lugar (NavegadorVozReglas) y con una prueba: cortas (caben en la
burbuja) y terminan en punto; la de pagar se acortó. VoiceOver lee lo que pasó (valor del botón) y el ejemplo de la ayuda
es el de Juan; la burbuja crece con el tamaño de letra hasta un tope. El círculo durazno, la onda al escuchar y el progreso
respetan «Reducir movimiento».
