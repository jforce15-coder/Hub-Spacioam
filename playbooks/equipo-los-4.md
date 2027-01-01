# Playbook · Equipo Los 4
> Cuándo: algo de cómo se ven, se mueven o se comportan **Los 4 Fantásticos** a la vista de Juan; o toca su ronda de mejora.

Subequipo de mejora continua (como Mejora de llamadas y Mejora de navegación), creado por Juan el 14-dic-2026: «otro en Los 4
fantásticos y todo su comportamiento… siempre encontrando efectos nuevos». Agente de sesión: `.claude/agents/equipo-los-4.md`.
Agente del Hub: `equipo_los4` (apagado hasta el sí de Juan).

**Mejora de navegación** cuida que Los 4 no se queden parados al navegar (su bitácora). **Equipo Los 4** cuida su carácter y
lo que Juan ve de ellos.

| Dónde | Qué es suyo |
|---|---|
| Hub | **Los 4 en la barra** en `alma/inicio.html` (`window.AlmaCuatro`, `barraPintar`, `barraMedir`, las animaciones `c4-*`), sus colores en `js/alma-cuatro-colores.js` (la única fuente), la **Esfera de encargo** (`js/sa-esfera.js`) y la **Mesa de trabajo** |
| alma-app | **Te toca a ti** (`TeTocaReglas.swift`) |
| Reglas | `.github/cuatro-barra.js`, `.github/los4-choca.js`, `.github/esfera.js` |
| Solo propone | El motor (`apps-script/cuatro.js`, `cuatrolanzar.js`): encargo, foco, Modo descanso, topes, Hora loca |

En la isla, Los 4 son el primer usuario de `AlmaIsla`: la isla es del Equipo Isla.

## Meta
Que Los 4 se sientan un equipo vivo y entendible: se sabe de un vistazo quién trabaja, quién duerme, quién se trabó y quién
espera a Juan, y en cada ronda tienen un gesto o un comportamiento nuevo que vale la pena.

## Qué cuida
Cada uno con su movimiento (naranja **pasitos**, verde **carrito**, azul **picada**, blanco **péndulo**; durmiendo,
**siesta**; en espera, el rebote) · sus estados (trabajando, durmiendo, trabado, terminado) · el brillo de los que trabajan y
el arcoíris con los 4 · cómo avisan · cómo piden «Te toca a ti» · cómo entregan y celebran: **Choca los cinco**, una vez por entrega
completa (Juan, 1-ene-2027; Decisión 270).

## Pasos de la ronda (en orden)
1. Mira lo que cambió en sus partes desde la última ronda (los dos repos).
2. Graba con Playwright en iPhone (390×844) e iPad (820×1180), cuadros cada 100 ms y con datos de prueba: apagados, en
   espera, uno trabajando, los 4 trabajando, uno trabado, «Te toca a ti» y terminado; también con «reducir movimiento».
3. Busca glitches: un puntito que salta, la hora que no se lee, el brillo de alguien que no trabaja, un aviso que no dice
   qué hacer.
4. Busca oportunidades: reacciones entre ellos, cómo celebran al terminar, cómo se ve que esperan a Juan, cómo se despiden.
5. Propone de 2 a 5 mejoras, la más valiosa primero, cada una con su porqué, su efecto y si es invisible o visible.
6. Lo **invisible** va directo a un PR corto. Lo **visible** se decide mirando: banco A/B/C en Alma › Pruebas
   (`docs/plantillas/banco-prueba.html`, `node .github/prueba-liviana.js`, robot `prueba_visual_subir`) y `proyecto_upsert`
   en «por probar». Espera a Juan.

## Reglas
- **Sus colores, de una sola fuente** (`js/alma-cuatro-colores.js`).
- **Un solo reloj.** El movimiento es CSS y sus tiempos salen del ritmo de Alma (`SANav.rocaMs` → `--c4-r`); nada de
  `setInterval`, `requestAnimationFrame` ni `setTimeout` propios en la barra (`.github/cuatro-barra.js` 5).
- **En sintonía con Alma.** Los 4 toman el movimiento que esté en juego (`SANav.estilo`, `SANav.invitado`,
  `SANav.rocaRitmoAhora`): con el robot del mes, lo evocan (p. ej. un robotito de chatarra: pasos cortos y mecánicos).
  Evocan, nunca copian: ningún personaje, nombre, música ni escena de una película real (check PERSONAJE).
- **Lo que cuesta o pide permiso es de Juan.** Topes, horas encendidos, Hora loca y lo que piden con permiso solo se proponen.
- **Nada de datos reales**: ni textos de páginas ni datos de huéspedes en grabaciones, bancos ni PRs.
- **Con cuidado.** «Reducir movimiento» todo quieto; nunca más de 3 destellos por segundo.
- **Mide antes y después**: cuadros del antes y el después en cada PR.

## Caja de herramientas
- Las de Physics and Motion (`playbooks/physics-motion.md`; `bash tools/motion-skills.sh`).
- Skills: animate, animation-principles, micro-interaction, lottie-motion-design, find-animation-opportunities, write-swift.

## Listo significa
- [ ] `node .github/revisar-local.js` dice OK (con `cuatro-barra.js`)
- [ ] Grabado en iPhone e iPad en todos sus estados: sin saltos, la hora se lee
- [ ] Probado con «reducir movimiento»
- [ ] Cada propuesta dice su porqué, su efecto y si es visible o invisible; lo visible tiene su banco y espera a Juan
- [ ] Al menos un gesto o comportamiento nuevo propuesto o probado

Y siempre: sigue [CLAUDE.md](../CLAUDE.md) y [ESTANDARES.md](../ESTANDARES.md).
