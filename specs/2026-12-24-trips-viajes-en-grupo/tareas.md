# Tareas: Trips › Planificar viajes en grupo

| Fase | Ticket | Qué | Estado |
|---|---|---|---|
| 1 | H0 | Hub: este rastro (spec, aclaraciones, plan, tareas) y el glosario | este PR |
| 1 | T1 | Banco A · B · C de la pantalla del viaje en Alma › Pruebas; Claudio elige y lo cuenta | sigue |
| 1 | T2 | App: armazón del módulo y el viaje de ejemplo | sigue |
| 1 | T3 | App: Ideas y Llevar | sigue |
| 1 | T4 | App: mis vuelos en el viaje | sigue |
| 2 | T5 a T7 | Servidor, invitaciones, avisos y Alma que arma y resume | espera las preguntas |
| 3 | T8 | Trips como app aparte («Trips by Alma») | espera a Juan |

- [ ] T1 [H1, H2] Banco de prueba de la pantalla del viaje (`docs/plantillas/banco-prueba.html` → robot `prueba_visual_subir`,
  título «Trips: el viaje»): A · plan en lista de días, B · plan en tarjetas que se deslizan, C · línea de tiempo con la roca
  marcando hoy. · prueba: `node .github/prueba-liviana.js` · Cómo probarlo: 1. Abrir el banco en Alma › Pruebas. Debería verse
  el viaje de ejemplo arriba y A · B · C abajo, sin bajar. 2. Tocar B. Debería cambiar el plan a tarjetas sin recargar.
- [ ] T2 [H1, H2] App: `Ecosistema.json`, `Trips/` (modelo, reglas, servidor de ejemplo, ventanilla, mis viajes, el viaje
  con el plan por día según el diseño elegido), `Alma/TripsEnAlma.swift`, la entrada en el menú, `Pruebas/Trips/main.swift` y
  «Probar Trips». · prueba: «Probar Trips» y «Probar que un módulo no importa a otro» · Cómo probarlo: 1. Abrir Alma y tocar
  Trips en el menú. Debería salir el viaje de ejemplo con «Faltan N días». 2. Tocar el viaje. Debería verse el plan día por
  día, con dónde se duerme y quién llega.
- [ ] T3 [H3, H4] App: pestañas Ideas (proponer, votar, pasar a un día) y Llevar (marcar, apuntarse). · prueba: reglas de votos
  y de pasar una idea en `Pruebas/Trips` · Cómo probarlo: 1. En Ideas, votar una idea. Debería subir de lugar. 2. Pasarla al
  día 3. Debería salir en el plan de ese día. 3. En Llevar, apuntarse a algo. Debería salir tu cara junto a eso.
- [ ] T4 [H5] App: pestaña Vuelos con mis vuelos de la acción `viajes` que caen en las fechas, «solo tú lo ves» y Compartir.
  · prueba: regla de fechas y de privacidad en `Pruebas/Trips`; `revisor-seguridad` (lo que se manda al Hub) · Cómo probarlo:
  1. Abrir Vuelos con un vuelo tuyo dentro de las fechas. Debería decir «solo tú lo ves». 2. Tocar Compartir. Debería salir en
  el día de llegada del plan, con la hora del aeropuerto.

Prompt de cada ticket para un subagente (formato de CLAUDE.md §5):

```json
{"rol":"desarrollador de alma-app (Swift, SwiftUI)",
 "tarea":"Construir el ticket <Tn> de specs/2026-12-24-trips-viajes-en-grupo (Hub)",
 "contexto":"Lee spec.md, plan.md y tareas.md de esa carpeta, y Clubs/ como modelo de módulo (ventanilla, servidor de ejemplo, pruebas).",
 "pasos":["/consejo de la app","construir solo lo del ticket","python3 -I .github/revisar-local.py","PR con la plantilla"],
 "restricciones":["no importar nada de Clubs/ ni de Alma/ fuera del núcleo","nada de datos reales","una sola pantalla en el teléfono"],
 "formato_de_respuesta":"enlace del PR, qué probaste y qué falla"}
```
