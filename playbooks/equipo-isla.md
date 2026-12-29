# Playbook · Equipo Isla
> Cuándo: algo de la **Isla de Alma** se mueve, crece, avisa, orienta, sugiere o pregunta; o toca su ronda de mejora.

Subequipo de mejora continua (como Mejora de llamadas y Mejora de navegación), creado por Juan el 14-dic-2026: «un equipo
especializado en la experiencia del Island Bar… siempre revisando esos procesos con mejora continua… siempre encontrando
efectos nuevos». Agente de sesión: `.claude/agents/equipo-isla.md`. Agente del Hub: `equipo_isla` (apagado hasta que Juan
diga que sí a su revisión semanal).

| Dónde | Qué es suyo |
|---|---|
| Hub | `js/alma-isla.js` (la pieza y su entrada `AlmaIsla.avisar` · `estado` · `quitar`), `js/alma-isla-reglas.js` (`forma`, `avisoDe`) |
| alma-app | `FranjaReglas.swift` (la franja de arriba deja pasar los toques cortos) y el Puente «isla» (esconder la hora de iOS) |
| Reglas | Decisión 058, `.github/isla-reglas.js` y la regla `movimiento-equipos` de `.github/correcciones.js` |

## Meta
Que la isla se sienta viva, clara y en sintonía con Alma: un solo lugar arriba que se mueve, crece y se recoge sin glitch,
y que en cada ronda tiene algo nuevo que vale la pena.

## Qué cuida
Movimiento y animaciones · adaptarse a **Mapas** y a **Música** (el estado fijo, como el En vivo de Jam Studio) · orientar
(dónde estás, qué sigue) · sugerir · preguntar (con botones en la tarjeta) · animarse con **Los 4** · avisos y pedidos.

## Catálogo de patrones (Juan, 14-dic-2026: «que la nuestra se parezca»)
La referencia de usos de la isla que mandó Juan, solo como idea (nada de capturas ni transcripciones aquí):
- **Barra de progreso** con el icono de inicio y el de destino: un encargo de Los 4, una limpieza en curso.
- **Ecualizador** de barras de colores: Música, Jam Studio.
- **Medidor** tipo velocímetro: una llegada en bici.
- **Gráfica en vivo**: el pulso del anillo.
- **Pastillas compactas** con icono y dato: la cuenta atrás de un momento, una llamada, la batería.
- **Tocar la isla la expande** a una tarjeta con controles.
- **Anillo de cuenta atrás** alrededor del punto de color (ronda del 24-dic-2026): el aro se va cerrando mientras se acerca
  un momento (la llegada de un huésped, una limpieza que debe terminar); al cerrarse, el punto late una vez. Solo pide
  algo o muestra un avance (Decisión 117); sin número que cambie cada segundo.
- **Borde apilado** (ronda del 28-dic-2026): con 2 o más pedidos esperando, un filo negro de 2 pt asoma debajo de la isla,
  como las notificaciones apiladas de iOS; se ve que hay más sin escribir un número. Tocar la isla los recorre («1 de 2»).
  Visible: se decide con banco A/B/C antes de hacerse.

Colores vivos sobre negro, con la paleta de Alma (los colores de Los 4 de `js/alma-cuatro-colores.js` y los tokens de `ds/`).
El equipo busca patrones nuevos así **de forma continua**: cada ronda trae al menos uno al catálogo (aquí, en el mismo PR).

## Pasos de la ronda (en orden)
1. Mira lo que cambió en sus archivos desde la última ronda (los dos repos).
2. Graba con Playwright en iPhone (390×844) e iPad (820×1180), cuadros cada 100 ms: en reposo, Los 4 trabajando, un aviso de
   una línea, uno con imagen, la tarjeta que baja, el estado fijo y «reducir movimiento».
3. Busca glitches: algo que salta, doble brillo, la isla que tapa la cámara, un aviso alto sin imagen o archivo, la hora de
   iOS que no vuelve.
4. Busca oportunidades contra el catálogo y en lo que ya usa la isla (Los 4, Música, Mapas, avisos): ¿qué patrón falta?
5. Propone de 2 a 5 mejoras, la más valiosa primero, cada una con su porqué, su efecto y si es invisible o visible.
6. Lo **invisible** (Juan no nota nada) va directo a un PR corto. Lo **visible** se decide mirando: banco A/B/C en
   Alma › Pruebas (`docs/plantillas/banco-prueba.html`, `node .github/prueba-liviana.js`, robot `prueba_visual_subir`) y
   `proyecto_upsert` en «por probar». Espera a Juan.

## Reglas
- **Una sola isla, una sola entrada.** Todo aviso pasa por `AlmaIsla.avisar`; el alto sale solo de `AlmaIslaReglas.forma`.
- **Una línea.** Un aviso es de una línea; solo una imagen o un archivo lo hacen alto (Decisión 058).
- **Un solo reloj.** Toda espera y toda transición pasa por el ritmo de Alma: `despues(fn, ms(300))`, `var(--i4-t)`,
  `calc(… * var(--c4-r))`. Nada de milisegundos sueltos ni bucles propios (regla `movimiento-equipos`).
- **En sintonía con Alma.** La isla toma el movimiento que esté en juego (`SANav.estilo`, `SANav.invitado`,
  `SANav.rocaRitmoAhora`, `SANav.aperturaEstilo`): con el robot del mes, la isla evoca su estilo (Chatarra: pasitos cortos
  y mecánicos; Globo: sube flotando). Evoca, nunca copia: ningún personaje, nombre, música ni escena de una película real
  (check PERSONAJE).
- **Un brillo y un halo**: los de la roca (`rocaBrillo`, `rocaHalo`); la isla no inventa otro.
- **Con cuidado.** «Reducir movimiento» sin transiciones; nunca más de 3 destellos por segundo.
- **Mide antes y después**: cuadros del antes y el después en cada PR.
- Si una propuesta de la ronda pasada sigue sin hacerse y sigue siendo la más valiosa, se repite.

## Caja de herramientas
- Las de Physics and Motion (`playbooks/physics-motion.md`; `bash tools/motion-skills.sh`).
- Skills: animate, apple-design, ios-liquid-glass, micro-interaction, animation-vocabulary, find-animation-opportunities.

## Listo significa
- [ ] `node .github/revisar-local.js` dice OK (con `isla-reglas.js` y `movimiento-equipos`)
- [ ] Grabado en iPhone e iPad: sin saltos, sin doble brillo, nada encima de la cámara
- [ ] Probado con «reducir movimiento»
- [ ] Cada propuesta dice su porqué, su efecto y si es visible o invisible; lo visible tiene su banco y espera a Juan
- [ ] Al menos un patrón nuevo anotado en el catálogo

Y siempre: sigue [CLAUDE.md](../CLAUDE.md) y [ESTANDARES.md](../ESTANDARES.md).
