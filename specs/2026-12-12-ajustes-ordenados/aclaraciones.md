# Aclaraciones: ajustes-ordenados

## 1. Inventario de Ajustes hoy (hechos, `alma/inicio.html` de origin/main, 12-dic-2026)

No hay dato de uso: la app no cuenta cuántas veces se abre cada fila (buscado en `apps-script/` y `js/`). «Principal» =
solo el administrador principal (`p-health-f` y las que lo siguen); «Todos» = cualquier administrador con sesión.

| # | Fila (grupo hoy) | Qué hace | Quién la ve | Tipo |
|---|---|---|---|---|
| 1 | Tu cuenta (perfil) | Rol, correo alterno, teléfono, Face ID | Todos | Ajuste |
| 2 | Wearables (sin título) | Tarjetas con batería (anillo, lentes, audífonos, estabilizador), «Alma con el anillo», Probar ahora | Todos (tarjetas solo en la app) | Ajuste + aparatos |
| 3 | Health | Abre `../health/`: sueño, ritmo y pasos | Principal | App |
| 4 | Casa | Abre `casa.html`: luces, enchufes, la tele, el aire (y edita la hoja CASA) | Principal | App + aparatos |
| 5 | Cocina | Abre `cocina.html`: Recetario y Ajustes del Joule | Principal | App + aparato |
| 6 | Tarjetas y boletos | Tarjetas de clubes, solo en este iPhone | Solo la app que las sabe abrir | Herramienta |
| 7 | Voz y modos (Alma) | Escucha activa, voces locales, Modo calle, conferencia, Música, Alice, compañero, Navegador de Alma | Todos (partes solo en la app) | Ajuste |
| 8 | Notificaciones (Alma) | Qué dice al oído y qué suena; Ajustes por tipo | Todos | Ajuste |
| 9 | Personalidad (Alma) | Adaptación, Modo Weebo, probar la roca | Todos | Ajuste |
| 10 | Atajos (Alma) | Atajos permitidos | Todos | Ajuste |
| 11 | Tu equipo de agentes (Equipo) | `agentes.html`: quién hace qué | Todos | Ajuste/consulta |
| 12 | Los 4 Fantásticos (Equipo) | Tiempo encendidos, topes, interruptor | Principal | Ajuste |
| 13 | Reportes (Equipo) | Solo un enlace: «Ahora están en Centro de mando › Reportes» | Principal | Enlace repetido |
| 14 | La lista de Alma (Equipo) | `lista.html`: lo que pide tu atención, en orden | Todos | App (trabajo del día) |
| 15 | Bandeja (Equipo) | `bandeja.html`: todas las redes, una persona por fila | Todos | App (trabajo del día) |
| 16 | Tus correos (Equipo) | `correos.html`: lo que Alma lee y responde | Todos | App + ajuste |
| 17 | Lo que Alma aprendió (Equipo) | `aprendio.html`: sus recetas | Principal | Consulta de Alma |
| 18 | Hilo de Claudio (Equipo) | `claudio.html`: lo que le pediste, sus respuestas y acciones | Principal | Conversación |
| 19 | Biblioteca de Claudio (Equipo) | `biblioteca.html`: skills y documentos | Principal | Consulta de Alma |
| 20 | Mini estudio (Equipo) | `estudio.html`: grabar la voz oficial de Alma | Principal | Herramienta de voz |
| 21 | Conexiones (Avanzado) | Google, WhatsApp y más | Todos | Ajuste técnico |
| 22 | Kindle (Avanzado) | `kindle.html`: aprobar el código, revocar llaves | Principal | Aparato |
| 23 | Llaves (Avanzado) | Llaves de los servicios | Principal | Ajuste técnico |
| 24 | Diagnóstico (Avanzado) | Lo que pasó la última vez, el anillo por Bluetooth | Todos | Técnico |
| 25 | Abrir el Hub (Avanzado) | hub.spacioam.com | Todos | Enlace |
| — | Cerrar sesión | — | Todos | Acción |

Resultado: de 25 filas, 9 no son ajustes (apps del día, conversaciones o un enlace repetido) y 4 son aparatos repartidos en
3 lugares distintos (Wearables, Casa/Cocina y Avanzado).

## 2. Orden nuevo propuesto (recomendación)

El **Menú único** en Ajustes (abajo en el teléfono, como en el Tablero) con 5 opciones (icono; la elegida con su nombre). «Inteligente»: abre en el grupo que
tiene algo que mirar (batería baja, una llave vencida, un aparato desconectado) con un puntito en su icono; si no hay nada,
abre en **Tú**.

1. **Tú**: Tu cuenta (rol, Face ID), Tarjetas y boletos, Cerrar sesión.
2. **Dispositivos**: la página editorial (ver §3). Adentro: Wearables (anillo, lentes, reloj, audífonos) · Para grabar
   (estabilizador) · Cocina (Joule) · Casa (bocina, luces) · Pantallas (iPad, Kindle).
3. **Alma**: Voz y modos (con Mini estudio adentro), Notificaciones, Personalidad, Atajos, Lo que aprendió, Biblioteca.
4. **Equipo**: Tu equipo de agentes, Los 4 Fantásticos.
5. **Sistema**: Conexiones (con Tus correos como una conexión más), Llaves, Diagnóstico, Abrir el Hub.

## 3. Qué sale de Ajustes y a dónde (recomendación)

| Fila | A dónde | Por qué |
|---|---|---|
| Reportes | Se quita (ya vive en Centro de mando › Reportes) | Es un enlace que solo manda a otro lado |
| La lista de Alma | Tablero (La jornada de Alma #1036: «La lista» en pantalla C del Tablero) | Es el trabajo del día, no un ajuste |
| Bandeja | Tablero › Spacio | Es trabajo del día con huéspedes y equipo |
| Tus correos | Bandeja (lo que Alma lee) + Sistema › Conexiones (las cuentas) | Partido entre trabajo y conexión |
| Hilo de Claudio | Centro de mando › Temas | Es una conversación con acciones, como los Temas |
| Health | Tablero (opción nueva «Salud») | Es una app para mirar, no para configurar |
| Casa (control) | Tablero › Casa (ya existe); sus aparatos en Dispositivos › Casa | El Tablero ya tiene Casa |
| Cocina (Recetario) | Tablero (opción nueva «Cocina»); el Joule en Dispositivos › Cocina | El Recetario es una app; el Joule es un aparato |
| Kindle | Dispositivos › Pantallas | Es un aparato conectado |
| Mini estudio | Alma › Voz y modos | Es parte de la voz de Alma |

## 4. Ramas: tinta o niebla

| Rama | Tinta o niebla | Respuesta | Fuente o fecha del sí de Juan |
|---|---|---|---|
| Ajustes usa el Menú único del Tablero | Tinta | Sí | Juan, 12-dic-2026 («el mismo menú que estamos usando en el tablero») |
| Wearables editorial como la Cocina, fotos grandes | Tinta | Sí; look de la Cocina = A «Documental sutil» | Juan, 12-dic-2026; registro pr:pjmxktr4ze199 |
| Orden en la página: wearables primero, luego estabilizador, Joule y los demás | Tinta | Sí | Juan, 12-dic-2026 |
| Forma del menú en Ajustes (A arriba · B abajo · C columna) | Niebla | Recomiendo **B · Píldora abajo**: es exactamente donde está el menú del Tablero en el teléfono (`.tbo-tel .tbo-rail`, abajo, en la zona del pulgar), así que Ajustes y el Tablero se usan igual; A copia las pestañas del Centro de mando y C la columna del Tablero acostado o en el iPad | Banco, grupo «menu» |
| Forma de la página editorial (A documental · B portada y estantes · C revista) | Niebla | Recomiendo **A · Documental**: pantalla completa por aparato con la invitación constante a pasar la hoja, como eligió en la Cocina; la batería y el estado van chicos sobre la foto | Banco, grupo «wearables» |
| Qué sale de Ajustes (1 todo lo que no es ajuste · 2 solo lo repetido · 3 nada, solo reordenar) | Niebla | Recomiendo **1** (tabla del §3) | Banco, grupo «sale» |
| Nombre de la página: «Dispositivos» o seguir «Wearables» | Niebla (en cola) | Recomiendo **Dispositivos** con «Wearables» como su primera sección: la página ya tiene Joule, Kindle y la casa, que no se ponen. «Aparatos» no sirve: en el glosario es el teléfono, el iPad o la computadora (**Papel del aparato**). Entra al glosario en el PR | Pendiente |
| Hilo de Claudio: Centro de mando › Temas o quedarse en Alma | Niebla (en cola) | Recomiendo Centro de mando › Temas | Pendiente |
| Health: Tablero o quedarse en Tú | Niebla (en cola) | Recomiendo Tablero («Salud») | Pendiente |
| «Inteligente» = abre en el grupo con algo que mirar, con puntito | Supuesto | La opción más simple que cumple; sin IA ni internet (se arma con lo que la app ya sabe: baterías, llaves, conexiones) | Supuesto, se confirma al elegir el menú |
| Fotos: una por aparato, generadas, sin marcas ni personas | Tinta | 10 fotos (anillo, lentes, reloj, audífonos, estabilizador, Joule, iPad, Kindle, bocina, lámpara) en `assets/dispositivos/` del worktree; sin logos ni personas | Pedido de la sesión, 12-dic-2026 |
| Reloj, iPad y bocina como aparatos | Supuesto | Hoy la app no los conecta; en el banco salen como «Agregar» o «Próximamente» hasta que existan | Supuesto |

## 5. Lo que contestó Juan en el banco (12-dic-2026, registro pjmxkzbpsu119)

| Rama | Ahora | Lo que dijo |
|---|---|---|
| Forma del menú | **Tinta**: columna a la izquierda; la opción elegida se estira hacia la derecha y dice su nombre (sin texto encima) | «el botón elegido debe estirarse hacia la derecha, mostrando el nombre de la selección» |
| El menú se mueve | **Tinta**: izquierda de fábrica; derecha, arriba o abajo dejando el dedo quieto y arrastrando (o Tú › Lugar del menú) | «se debe poder mover arriba, hacia un lado, etcétera» |
| Alma en el menú | **Tinta y regla**: el primer ícono de todo menú de navegación (Decisión 048, `.github/menu-unico.js` paso 6) | «Alma siempre tiene que estar en el menú de navegación… como el primer ícono… es una regla» |
| Forma de la página | **Tinta**: documental, una hoja que rota sola; el botón dice «Ver todos» (no «Siguiente»); «Ver todos» abre portada y estantes y elegir uno vuelve a su hoja con su configuración | «en lugar de "Siguiente", le vamos a poner "Ver todos"… van rotando» |
| Dónde empieza | **Tinta**: en Dispositivos, con los wearables primero; arriba siempre la batería de todos | «Me gusta que empecemos en "Wearables"… siempre tiene que aparecer hasta arriba el nivel de batería» |
| Otras pestañas editoriales | Propuesta abajo (§6), sin construir | «veamos si alguna de las otras pestañas pueden ser así estilo editorial también» |
| Qué sale de Ajustes | **Niebla (en cola)**: no eligió 1 · 2 · 3. Se construyó sin sacar nada: solo se ordenó en cinco grupos | — |
| Nombre «Dispositivos» | **Tinta** (Juan lo usa: «en dispositivos se vea estilo documental»); entra al glosario | — |
| Reloj, iPad y bocina de ejemplo | Fuera: solo sale lo que de verdad hay | Supuesto del banco, retirado |

## 6. Otras pestañas que pueden ir en hoja documental (propuesta, no construida)

- **Voz y modos**: una hoja por modo (Conversación, Instrucción, Escucha activa, Modo calle, conferencia, compañero) con su
  foto y su interruptor. Es la que más gana: hoy son textos largos.
- **Personalidad**: una hoja por nivel de Weebo con una frase de ejemplo de Alma (se escucha con la voz local).
- **Equipo › Tu equipo de agentes**: una hoja por agente (qué hace, cuánto tiempo encendido), como fichas.
- No conviene en **Sistema** (Llaves, Diagnóstico, Conexiones) ni en **Tú**: son listas para buscar algo rápido.
