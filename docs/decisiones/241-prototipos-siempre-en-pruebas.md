# 241 · Un prototipo para elegir llega siempre a Alma › Pruebas, también desde una sesión sin la llave del robot
**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué: «Debes mandármelo siempre allá para poder elegir») · Claude (técnica: cómo)

## Contexto
Los prototipos ya iban en Pruebas, pero subirlos pedía la llave del robot. Una sesión sin ella los mandó por el chat, como páginas
aparte: Juan los veía y no podía elegir ahí mismo.

## Decisión
- **Un solo comando**: `node tools/prueba-enviar.js <carpeta>`. Revisa el banco y su guion, sube esos dos archivos a una rama suya y abre
  un issue «para-alma» con el commit exacto. Alma lo pone en Pruebas y contesta con el enlace.
- **Las mismas reglas del robot**: el Hub lo guarda con `pvSubirRobot_` y `regUpsert_`. Por aquí solo entran pruebas de elegir.
- **Sin IA y sin llave en la sesión.** La orden sigue siendo un issue del dueño que nadie más editó; el issue dice qué commit y qué
  carpeta, y se lee solo eso.
- **Nada personal**: la rama es pública. Un prototipo que necesite datos de verdad va con el robot.

## Por qué
La regla escrita ya existía y no alcanzó, porque a la sesión le faltaba el camino. Con el camino, cumplirla es lo más fácil.

## Lo que no se toca
- Quién puede pedirle algo a Alma por un issue (`paraAlmaAutorizado_`) y que la página corre en un recuadro sin la sesión ni las llaves.

## Dónde vive
- `tools/prueba-enviar.js`, `apps-script/pruebavisual.js` (pvPreparada_) y `apps-script/paraalma.js` (paraAlmaLeer_). Lo cuida
  `.github/prueba-enviar.js`.
