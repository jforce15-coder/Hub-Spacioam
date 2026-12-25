# Mapa de procesos · Llegada de un huésped

De la reserva confirmada a la primera noche: quién hace cada paso, con qué sistema, cuándo, cómo se nota que falló y qué
indicador del **Reporte de la operación** lo mide. Sale del código del Hub (`apps-script/`); lo que el sistema no hace
está marcado **a mano (no está en el sistema)**. Pedido de Juan, 16-dic-2026 (pedido pc1797453190519), para la reunión de
**Control operativo y mejoras en procesos**. Repo público: aquí solo va el proceso, sin datos de huéspedes.

## 1. El dibujo

```mermaid
flowchart TD
  A[Reserva confirmada<br/>Hospitable] --> B[Mensajes antes de la llegada<br/>reglas de Hospitable]
  B --> C[Registro en Hola<br/>lo llena el huésped]
  C --> D[Registro a recepción<br/>PDF + resumen por WhatsApp]
  A --> E[Limpieza programada en Epi<br/>equipo]
  E --> F{Formulario de limpieza<br/>antes de las 15:00?}
  F -- sí --> G[Lista para el huésped]
  F -- no --> F1[Limpieza tarde / sin formulario<br/>limpieza_huesped · equipo_limpieza]
  F1 --> G
  A --> H{¿Pide entrada temprana?}
  H -- sí --> H1[Alma revisa a las 21:15 la noche anterior<br/>libre: sí · ocupado: maletas desde 12:00]
  H -- no --> I
  H1 --> I
  G --> I[Código de acceso por la conversación<br/>equipo o plataforma]
  D --> I
  I --> J{¿Entra?}
  J -- sí --> K[Primera noche<br/>first morning de Hospitable]
  J -- pide su código --> J1[AMARILLO: contención + aviso al equipo<br/>revisión a los 6 min]
  J1 -- nadie responde en 15 min --> J3
  J -- no puede entrar --> J2[Alerta roja: contención + aviso al equipo<br/>se pausan los programados]
  J2 -- nadie responde en 15 min --> J3[Código de emergencia]
  J3 --> K
  K --> L[Seguimiento: mensajes, promesas, daños]
  L --> M[Salida · Limpieza tras la salida]
```

## 2. Paso por paso

| # | Paso | Quién | Sistema y archivo | Cuándo | Señal de que falló | Indicador |
|---|---|---|---|---|---|---|
| 1 | Reserva confirmada | Huésped | Hospitable | Al reservar | Se cancela | `cancelaciones` |
| 2 | Mensajes antes de la llegada (check-in, first morning, checkout) | Hospitable | Reglas de Hospitable; el Hub solo los reconoce (`Código.js` `esAutoHosp_`, `tipoPlantilla_`) | Según la regla de Hospitable (**no está en el sistema del Hub**) | El huésped pregunta lo que el mensaje debía decir | `preguntas` |
| 3 | Registro en Hola | Huésped | Hola · hoja «Formularios» (`Código.js` `formsOk_`); llegadas de hoy y mañana en `amanollegadas.js` | Antes de llegar; el Hub lo mira cada 5 min de 6:00 a 22:00 | Llega sin registro; dice que no puede abrir el formulario (`holaacceso.js`) | — |
| 4 | Registro a recepción | Alma | `recepcion.js` (`recepcionEncolar_`, `recepcionEnviar_`) | Al enviar el registro (cada minuto); una sola vez | Fila con error en `recepcionLog_` | — |
| 5 | Limpieza programada | Equipo | Epi (el Hub lee la **Copia de Epi**, `episnap.js`) | Antes del día de llegada | Programada y sin formulario | `equipo_limpieza` (Faltaron) |
| 6 | Limpieza hecha (**Formulario de limpieza**) | Equipo | Epi · `formlimpieza.js`; se cuenta en `reporteoperacion.js` | Antes de las **15:00** (a tiempo) | Formulario a las 15:00 o después, o ninguno; queja de limpieza | `equipo_limpieza` · `limpieza_huesped` |
| 7 | Entrada temprana | Alma | `early.js` (`earlyRegistrar_`, `earlyRevisar_`) | Noche anterior desde las **21:15** | Estado sin datos, vencido o error (aviso a Juan) | — |
| 8 | Código de acceso | Equipo o plataforma | Por la conversación; código del equipo en `codigos.js`. **Envío programado al huésped: a mano (no está en el sistema)** | Antes de la llegada | Lo pide el día de llegada desde las **14:30** o en la puerta | `sin_entrar` (pidió su código) |
| 9 | Pidió su código | Alma | `Código.js` `manejarCodigo_` / `verificarCodigo_`; un aviso por reserva cada 2 h (`codigoaviso.js`) | Segundo aviso al equipo a los **6 min**; código de emergencia a los **15 min** sin respuesta (`codigoemergencia.js`) | Sigue sin código → código de emergencia | `sin_entrar` |
| 10 | Entra | Huésped | **No está en el sistema** (la cerradura no le avisa al Hub) | Desde las 15:00 | — | — |
| 11 | No puede entrar | Alma + equipo | `Código.js` alerta roja: `contencionAcceso_`, `avisarRojo_`, `verificarRojo_` | Al instante; código de emergencia a los **15 min** sin respuesta; «sin atender» a los 10 min y otra vez a los 30 | Alerta roja o código de emergencia usado | `sin_entrar` (alerta roja) |
| 12 | Promesas al huésped | Alma | `promesas.js` (abierta → cumplida / vencida) | Mientras dure la estadía | Promesa vencida | `promesas` · `preguntas` |
| 13 | Primera noche y seguimiento | Hospitable + equipo | Regla «first morning» de Hospitable (**no está en el sistema del Hub**) | Primera mañana | Sin respuesta más de **60 min** | `sin_respuesta` · `preguntas` |
| 14 | Daños | Equipo | Epi «Reporte de Daños» | Al limpiar | Daño grave | `danios` |
| 15 | Salida | Hospitable + equipo | Plantilla checkout; **Limpieza tras la salida** (`agente.js`) | Día de salida | — | `danios` |

## 3. Puntos de control para el puesto de Control operativo

- **Cada mañana:** el Reporte de la operación de ayer (Centro de mando › Reportes › Spacio AM › Operación; sale a las 7:00
  de Guatemala). Mirar primero lo rojo: `sin_entrar`, `sin_respuesta`, promesas vencidas, limpiezas que faltaron.
- **Cada semana:** pedirle a Alma «el reporte de la operación de la última semana» (`reporte_operacion`): da lo que salió
  bien, lo que salió mal, las fallas y los días sin reporte.
- **Durante el día:** `tareas_abiertas` (lo pendiente del equipo) y `ruta_del_dia` (limpiezas y llegadas del día, con sus
  formularios).
- **Antes de las 15:00:** que cada llegada de hoy tenga su Formulario de limpieza y su registro en Hola.

## 4. Metas propuestas (Juan decide)

Propuesta para planificar las metas del puesto, medidas con los nueve indicadores:

1. **0 huéspedes sin poder entrar** por semana (`sin_entrar`).
2. **0 huéspedes sin respuesta** y «respondidos tarde» a la baja cada semana (`sin_respuesta`).
3. **0 promesas vencidas** (`promesas`, parte «Sin cumplir»).
4. **Limpieza a tiempo ≥ 95 %** y 0 limpiezas que faltaron (`equipo_limpieza`).
5. **Daños graves atendidos en 24 h** (`danios`, parte «Graves»; el seguimiento de las 24 h es a mano por ahora).
6. **0 llegadas sin registro en Hola** a las 15:00 (a mano por ahora: el reporte aún no lo cuenta).
