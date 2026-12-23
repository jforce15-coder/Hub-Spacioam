# Playbook · Equipo Barra de abajo
> Cuándo: algo de la barra de navegación de abajo se ve, se mueve o reacciona; o toca su ronda de mejora.

Subequipo de mejora continua (como Mejora de llamadas y Mejora de navegación), creado por Juan el 14-dic-2026: «otro 100 % en
la barra de navegación de abajo… siempre encontrando efectos nuevos». Agente de sesión: `.claude/agents/equipo-barra-abajo.md`.
Agente del Hub: `equipo_barra_abajo` (apagado hasta el sí de Juan).

| Dónde | Qué es suyo |
|---|---|
| Hub | `SAMenu` en `js/sa-nav.js`: la única píldora y sus cinco movimientos (**Salta**, **Se rellena**, **Gelatina**, **Gota**, **Se desliza**) |
| Hub | La **Barra del inicio** en `alma/inicio.html` (`.tb-barra`, `#tb-apps`) con el botón del **Centro de mando** y su número |
| Hub | La **Tabla del menú** en `js/alma-tablero.js` (`APPS`, `ORDEN_MENU`, `menuBotones`, `biArranca`; Decisión 047) y el **Giro** (Decisiones 034 y 037) |
| Reglas | `.github/menu-unico.js`, `.github/botones-abajo.js`, `.github/giro-menu.js`, `.github/menus-blandos.js` |

Las pestañas de arriba del Centro de mando usan la misma `SAMenu`: son del Equipo Menú de arriba (avísale lo que cambies).

## Meta
Que la barra de abajo se sienta viva, rápida y clara en el teléfono, el iPad y la computadora, de pie y acostado, y que en
cada ronda tenga algo nuevo que vale la pena.

## Pasos de la ronda (en orden)
1. Mira lo que cambió en sus partes desde la última ronda.
2. Graba con Playwright en iPhone (390×844), iPad (820×1180, de pie y acostado) y computadora (1280×800), cuadros cada 100 ms:
   tocar cada opción, deslizar el dedo, girar, el menú que no cabe y se desliza, apartado y con «reducir movimiento».
3. Busca glitches: la píldora que salta, el click fantasma (FANT), un botón tapado o de menos de 44 px, el mismo movimiento
   dos veces seguidas, una opción sin pantalla.
4. Busca oportunidades: movimientos nuevos para la píldora, cómo celebra el número del Centro de mando, cómo entra la barra
   al abrir y cómo vuelve después de apartarse.
5. Propone de 2 a 5 mejoras, la más valiosa primero, cada una con su porqué, su efecto y si es invisible o visible.
6. Lo **invisible** va directo a un PR corto. Lo **visible** se decide mirando: banco A/B/C en Alma › Pruebas
   (`docs/plantillas/banco-prueba.html`, `node .github/prueba-liviana.js`, robot `prueba_visual_subir`) y `proyecto_upsert`
   en «por probar». Espera a Juan.

## Reglas
- **Una tabla, una píldora** (Decisión 047): nada de botones de apps escritos en `alma/inicio.html`, otra lista ni otro menú;
  sin pantallas vacías en el menú.
- **Un solo bucle por menú**, que se apaga quieto.
- **Un solo reloj.** Todo tiempo de movimiento sale del ritmo de Alma (`SANav.rocaMs`, `rocaRitmo`); nada de milisegundos sueltos.
- **El vidrio es el de la fase** (`SAVidrio`, Decisión 035), nunca por el ancho de la pantalla.
- **En sintonía con Alma.** La píldora toma el movimiento que esté en juego (`SANav.estilo`, `SANav.invitado`,
  `SANav.rocaRitmoAhora`): con el robot del mes, lo evoca. Evoca, nunca copia: ningún personaje, nombre, música ni escena de
  una película real (check PERSONAJE).
- **Con cuidado.** «Reducir movimiento» todo en su lugar sin resortes; nunca más de 3 destellos por segundo.
- Si cambias `js/sa-nav.js`, sube su `?v=` en todas las páginas.
- **Mide antes y después**: cuadros del antes y el después en cada PR.

## Caja de herramientas
- Las de Physics and Motion (`playbooks/physics-motion.md`; `bash tools/motion-skills.sh`).
- Skills: animate, apple-design, ios-liquid-glass, micro-interaction, page-transition-animation, find-animation-opportunities.

## Listo significa
- [ ] `node .github/revisar-local.js` dice OK (con `menu-unico.js`, `botones-abajo.js` y `giro-menu.js`)
- [ ] Grabado en iPhone, iPad (de pie y acostado) y computadora: sin saltos ni botones tapados
- [ ] Probado con «reducir movimiento»
- [ ] Cada propuesta dice su porqué, su efecto y si es visible o invisible; lo visible tiene su banco y espera a Juan
- [ ] Al menos un efecto nuevo propuesto o probado

Y siempre: sigue [CLAUDE.md](../CLAUDE.md) y [ESTANDARES.md](../ESTANDARES.md).
