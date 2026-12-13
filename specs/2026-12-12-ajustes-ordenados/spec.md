# Spec: ajustes-ordenados

## Problema
Juan, 12-dic-2026: «Está muy complicado el menú, tenemos que organizarlo mejor. Hay cosas que no deberían de ir acá.» y «Así
debería ser el área de wearables: fotos editoriales del anillo, de lentes…». Ajustes es una lista de 25 filas que mezcla
ajustes con apps del día y repite lo que ya vive en el Tablero o el Centro de mando; los aparatos están en tres lugares.

## Solución
Ajustes con el **Menú único** del Tablero y 5 grupos (Tú · Dispositivos · Alma · Equipo · Sistema), que abre donde hay algo
que mirar. Lo que no es un ajuste sale a su lugar (tabla en `aclaraciones.md` §3). Los aparatos se juntan en una página
editorial con una foto grande por cada uno: primero los wearables, luego el estabilizador, el Joule y los demás.

## Historias de usuario
### H1 · Encontrar un ajuste en dos toques (P1)
Como administrador principal, puedo elegir un grupo en el menú de Ajustes y ver solo sus filas.
**Por qué esta prioridad:** es la queja principal («está muy complicado el menú»).
**Prueba sola:** abrir Ajustes, tocar «Alma» en el menú, tocar «Voz y modos».
**Escenarios:** 1. **Dado** Ajustes abierto, **cuando** toco «Sistema», **entonces** veo Conexiones, Llaves, Diagnóstico y
Abrir el Hub, y nada más.

### H2 · Ver mis dispositivos como en la Cocina (P1)
Como administrador principal, puedo abrir Dispositivos y ver cada uno en su foto grande con su batería y si está conectado; la hoja pasa sola al siguiente y «Ver todos» los muestra en estantes.
**Prueba sola:** abrir Dispositivos y pasar del anillo a los lentes.
**Escenarios:** 1. **Dado** el anillo al 18 %, **cuando** abro Ajustes, **entonces** el menú abre en Dispositivos con un
puntito y el anillo dice «18 %» sobre su foto.

### H3 · Lo que no es un ajuste está donde lo busco (P2)
Como administrador principal, encuentro La lista, la Bandeja, el Recetario y Health en el Tablero, y Reportes en el Centro de
mando, sin pasar por Ajustes.
**Prueba sola:** abrir el Tablero y encontrar la Bandeja en Spacio.

## Requisitos
- **R-01**: El menú de Ajustes es el Menú único (`SAMenu`), sin un menú propio.
- **R-02**: Las filas que ve solo el principal siguen igual (mismo permiso, el Hub lo vuelve a comprobar).
- **R-03**: La página editorial muestra los aparatos en el orden: Wearables · Para grabar · Cocina · Casa · Pantallas.
- **R-04**: Las fotos no traen marcas, logos ni personas; van livianas (JPG comprimido) para no tumbar el iPhone.
- **R-05**: Menú en columna a la izquierda que se puede mover; la elegida se estira y dice su nombre; Alma es su primer ícono (Decisión 048).
- **R-06**: Dispositivos empieza la pantalla: arriba la batería de todos; la hoja documental rota sola; «Ver todos» (portada y estantes); elegir uno vuelve a su hoja con «Configurar».
- **R-07**: Qué sale de Ajustes: en cola (Juan no lo eligió); por ahora nada sale, solo se ordena.

## Éxito medible
- **E-01**: Ajustes pasa de 25 filas en una lista a 5 grupos de 2 a 6 filas cada uno.
- **E-02**: Ningún aparato conectado vive fuera de Dispositivos.

## Supuestos
- «Menú inteligente» = los cinco grupos en el orden de uso, empezando por Dispositivos (Juan, 12-dic-2026); un grupo sin nada a la vista no sale.
- Solo sale lo que de verdad hay: sin reloj, iPad ni bocina de ejemplo (respuesta del banco, 12-dic-2026).
