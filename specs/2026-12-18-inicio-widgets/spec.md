# Spec: inicio-widgets

> **30-dic-2026:** Juan quitó estos widgets del inicio. Quedan apagados con EN_INICIO en `js/alma-guia.js` (Decisión 256:
> `docs/decisiones/256-sin-widget-arriba-de-alma.md`). Las barras que viajan al chat de voz siguen igual.
**Problema:** el inicio tiene demasiadas cosas sueltas (la nube de pensamiento, las órbitas, la frase de Alma guía, los
avisos que aparecen arriba de la roca) y, al entrar a una llamada o a un chat, las dos barras desaparecen y aparecen otras:
se pierde el lugar de las cosas.

**Solución (por elegir en el banco «Inicio con widgets», registro pjmxsukras783):** un solo espacio arriba de la roca, la
**Pantalla de Alma**, donde Alma muestra una cosa a la vez con **Widgets de Alma** de formas mixtas; y las dos barras como
piezas fijas que cambian de contenido (morph) al pasar al chat de voz C (el mismo para voz y texto).
- A · Una pieza: un widget que cambia de forma; las barras cambian en su sitio y el widget se vuelve la primera burbuja.
- B · Pila que asoma: uno enfrente y asoman dos; la barra de arriba crece para ser el encabezado y Alma entra en la píldora.
- C · Constelación: tres formas a la vez, cambia una por turno; los widgets suben a ser las fichas del tema.

**Historias de usuario:**
1. Como administrador, en el inicio veo arriba de Alma un widget a la vez (lo que pienso, la música, lo que me toca, el
   avance) y nada más suelto en la pantalla.
2. Como administrador, toco ‖ (o un widget) y la rotación se para; en Modo calma queda un solo widget quieto.
3. Como administrador, toco «Escucha lo que pienso» y Alma me lo cuenta con su voz.
4. Como administrador, al empezar una llamada o un chat, la barra de arriba se vuelve el tema con colgar y la de abajo la
   píldora para escribir, sin que ninguna desaparezca; al colgar vuelven a ser la hora y el menú.
5. Como administrador, arrastro la barra de arriba para verla chica (solo la hora), normal o grande (la meta del día o el
   paso de la conversación).
6. Con «reducir movimiento», todo cambia con un fundido, sin viajar ni crecer.
