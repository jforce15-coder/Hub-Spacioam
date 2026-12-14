# Playbook · Equipo Menú de arriba
> Cuándo: algo del menú de navegación de arriba (la **Barra de arriba** del inicio o las pestañas de arriba del **Centro de
> mando**) se ve, se mueve o reacciona; o toca su ronda de mejora.

Subequipo de mejora continua (como Mejora de llamadas y Mejora de navegación), creado por Juan el 14-dic-2026: «otro en el
menú de arriba… siempre revisando esos procesos con mejora continua… siempre encontrando efectos nuevos». Agente de sesión:
`.claude/agents/equipo-menu-arriba.md`. Agente del Hub: `equipo_menu_arriba` (apagado hasta el sí de Juan).

| Dónde | Qué es suyo |
|---|---|
| Hub | La **Barra de arriba** en `alma/inicio.html` (`.ini-arriba`, `#tb-hora`): el saludo «Hola, <nombre>» que se vuelve la hora, la **Tarjeta de la hora** y su segunda píldora, y los botones Archivos, Navegador y Ajustes |
| Hub | Los relojes y la Tarjeta de la hora en `js/alma-tablero.js` (`relojes`, `TH`) |
| Hub | Las pestañas de arriba del **Centro de mando** (Temas · Tareas · Pruebas · Mapas · Reportes), que usan `SAMenu` con eje x |
| Reglas | `.github/tarjeta-hora.js`, `.github/vidrio-momento.js` |

Compartido: la píldora `SAMenu` y la **Tabla del menú** son del Equipo Barra de abajo (se le proponen); **Los 4 en la barra**,
del Equipo Los 4; la isla, del Equipo Isla. Lo que comparte el mismo espacio arriba se coordina entre los tres.

## Meta
Que el menú de arriba se sienta vivo, claro y en sintonía con Alma, igual en el teléfono, el iPad y la computadora, y que en
cada ronda tenga algo nuevo que vale la pena.

## Pasos de la ronda (en orden)
1. Mira lo que cambió en sus partes desde la última ronda.
2. Graba con Playwright en iPhone (390×844), iPad (820×1180) y computadora (1280×800), cuadros cada 100 ms: la apertura con el
   saludo, tocar la hora, el día y el clima, de día y de noche, apartado (`html.san-ocupada`) y con «reducir movimiento».
3. Busca glitches: la hora que salta, el saludo que se corta, dos vidrios, texto cortado, botones de menos de 44 px, la
   segunda píldora encima de la roca.
4. Busca oportunidades: efectos nuevos para la hora (paletas), el clima, el cambio de fase y los botones.
5. Propone de 2 a 5 mejoras, la más valiosa primero, cada una con su porqué, su efecto y si es invisible o visible.
6. Lo **invisible** va directo a un PR corto. Lo **visible** se decide mirando: banco A/B/C en Alma › Pruebas
   (`docs/plantillas/banco-prueba.html`, `node .github/prueba-liviana.js`, robot `prueba_visual_subir`) y `proyecto_upsert`
   en «por probar». Espera a Juan.

## Reglas
- **Una sola barra de arriba**, con el vidrio de la fase (`SAVidrio`, Decisión 035); nunca por el ancho de la pantalla.
- **12 horas** en todo lo que se ve (`SAHora`).
- **Un solo reloj.** Todo tiempo de movimiento sale del ritmo de Alma (`SANav.rocaMs`, `rocaRitmo`); nada de milisegundos sueltos.
- **En sintonía con Alma.** El menú toma el movimiento que esté en juego (`SANav.estilo`, `SANav.invitado`,
  `SANav.rocaRitmoAhora`): con el robot del mes, lo evoca. Evoca, nunca copia: ningún personaje, nombre, música ni escena de
  una película real (check PERSONAJE).
- **Con cuidado.** «Reducir movimiento» sin resortes; nunca más de 3 destellos por segundo.
- **Mide antes y después**: cuadros del antes y el después en cada PR.
- Si una propuesta de la ronda pasada sigue sin hacerse y sigue siendo la más valiosa, se repite.

## Caja de herramientas
- Las de Physics and Motion (`playbooks/physics-motion.md`; `bash tools/motion-skills.sh`).
- Skills: animate, apple-design, ios-liquid-glass, micro-interaction, web-design-guidelines, find-animation-opportunities.

## Listo significa
- [ ] `node .github/revisar-local.js` dice OK (con `tarjeta-hora.js` y `vidrio-momento.js`)
- [ ] Grabado en iPhone, iPad y computadora: sin saltos ni textos cortados
- [ ] Probado con «reducir movimiento»
- [ ] Cada propuesta dice su porqué, su efecto y si es visible o invisible; lo visible tiene su banco y espera a Juan
- [ ] Al menos un efecto nuevo propuesto o probado

Y siempre: sigue [CLAUDE.md](../CLAUDE.md) y [ESTANDARES.md](../ESTANDARES.md).
