# 182 · El Modelo Alma recomienda con 4 fuentes, y primero solo recomienda
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué: un puntaje propio por función, con al menos 4 fuentes con peso, que se actualiza solo) · Claude (técnica: cómo)

## Contexto
Juan quiere que Alma ahorre y mezcle modelos según cada petición, con un puntaje propio y no el de una sola página. Las tablas
públicas cambian cada semana, miden cosas distintas y algunas tienen clientes o patrocinadores del mismo negocio.

## Decisión
- **Cuatro fuentes con peso**: LiveBench 30, Artificial Analysis 30, Epoch 20, Arena 20. Hacen falta al menos 2 para recomendar.
- **Primero solo recomienda**: el robot `modelo_alma` lee; ninguna función cambia de modelo por esto.
- **Frenos en código**: sin `publico: true` en la función solo se recomienda Claude, y solo «programar» lo tiene. La lista de
  modelos es cerrada y los nombres entre fuentes van escritos a mano: un modelo nuevo entra con un PR.
- **Las fuentes abiertas las junta un workflow semanal** (Apps Script no lee parquet) y se las entrega al Hub con la llave compartida.
  No empuja nada a main. **Artificial Analysis la lee solo el Hub**: su licencia no deja redistribuir y este repo es público.
- **Dos trabajos en el workflow**: el que abre archivos de afuera no tiene llaves; el que tiene la llave solo recibe el JSON.
- **El último dato bueno se conserva**: una fuente que falla, o a la que le falta una señal que se usa, no pisa nada; a los 21 días sale vieja.

## Por qué
Una sola fuente se equivoca o se puede inclinar; cuatro con peso se corrigen entre sí. Recomendar antes de cambiar deja comparar con casos
propios: las tablas públicas miden al esfuerzo más alto y en inglés casi todo, y Alma trabaja con esfuerzo bajo y en español.

## Lo que no se toca
- Qué modelo contesta: sigue en el interruptor de modelo nuevo (`IA_MODELO_NUEVO`) y en cada función.
- El modelo de las llamadas (ElevenLabs).
- Abrir a otros modelos algo que toca huéspedes, envíos, pagos o llaves: lo decide Juan.

## Dónde vive
- `apps-script/modeloalma.js`: funciones, lista cerrada, nombres, cálculo, lectura de Artificial Analysis y robot.
- `apps-script/Código.js`: la entrada del workflow y el robot modelo_alma.
- `.github/workflows/modelo-alma.yml` y `.github/modelo-alma-fuentes.py`: las fuentes abiertas y los precios.

## Cómo se cuida
`.github/modelo-alma.js`, con dobles: las cuentas, los frenos, el último dato bueno, que ni la llave ni el dato de Artificial Analysis
salgan, y que ningún otro archivo use el puntaje para elegir modelo.
