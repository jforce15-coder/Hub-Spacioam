# Spec: generacion-propia-construir
## Problema
Juan (17-dic-2026): «podemos reemplazar Higgsfield conectándonos directo a Google Nano, siempre el más nuevo, y… a
herramientas de video más baratas». El plan fijo pierde créditos cada mes y no hay datos para decidir si se cancela.

## Solución
El Hub tiene una sola puerta para generar: imágenes por Google directo (con el modelo más nuevo y el anterior de respaldo),
videos simples por Wan cuando esté su llave, y lo complejo sigue en Higgsfield desde una sesión. Cada generación anota su
ruta, modelo y costo; a los 30 días el Reporte del día dice cuánto costó cada ruta y si conviene el plan.

## Historias de usuario
### H1 · Una imagen por la Ruta propia (P1)
Como administrador principal, puedo pedir una imagen del sistema (una ciudad para trips, una foto editorial, un diseño) y
sale de Google directo, privada en el Drive de Alma.
**Por qué esta prioridad:** las fotos son la mayor parte del volumen y la llave ya existe.
**Prueba sola:** el robot `generar_imagen` devuelve la imagen y su costo.
**Escenarios:** 1. **Dado** que GEN_IMAGEN_MODELO no existe, **cuando** pido una imagen, **entonces** sale con el anterior
conocido. 2. **Dado** que el proyecto no tiene facturación, **entonces** el error lo dice claro.

### H2 · Un video simple por Wan (P2)
Como administrador principal, puedo pedir un video simple (gratis de usuario, B-roll) y sale por Wan; si no está la llave o
es complejo, sigue por la ruta de hoy sin romper nada.
**Por qué esta prioridad:** falta la llave de Wan.
**Prueba sola:** `generar_video` sin llave dice «ruta de hoy» y lo anota; con llave da la tarea y `generar_video_estado`
trae el video.

### H3 · Cuánto costó cada ruta (P1)
Como administrador principal, veo en Gasto de Alma y en el Reporte del día lo que costó la Ruta propia, y a los 30 días una
comparación con el plan de Higgsfield.
**Prueba sola:** `generacion_comparar` suma por ruta y da el veredicto.

## Requisitos
- **R-01**: Una sola función genera imágenes y una sola videos; nada más llama a un generador (con un check).
- **R-02**: El modelo de imagen se cambia sin tocar código y cae al anterior si no existe.
- **R-03**: Lo de Higgsfield también se anota (créditos), sin sumar dólares (ya lo paga el plan).
- **R-04**: La Ruta propia no se cuenta como tokens de Claude.

## Éxito medible
- **E-01**: A los 30 días, el Reporte del día dice cuánto costó cada ruta y si conviene el plan de Higgsfield.
- **E-02**: Ninguna generación del sistema pasa por fuera de la puerta (el check en verde).

## Supuestos
- El precio por imagen y por segundo es el de lista del estudio (forma.md); se corrige con la propiedad GEN_PRECIOS.
- Higgsfield sin API: lo complejo lo genera una sesión y lo anota con `generacion_anotar`.
