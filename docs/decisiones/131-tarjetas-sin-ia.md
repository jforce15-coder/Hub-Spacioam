# 131 · Pago de tarjetas: un lector fijo por banco, sin IA, y Alma nunca paga
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: «que me pongas una notificación y me digas cuánto tengo que pagar de cada tarjeta, en dólares y en quetzales… lo más rápido posible») · Claude (técnica: cómo)

## Contexto
Juan tenía que pagar dos tarjetas (BAC y Promerica) y quería un aviso con lo que debe de cada una. Los dos bancos mandan
cada mes el **estado de cuenta** al correo: BAC con los montos en el cuerpo y Promerica en un PDF adjunto. El Hub ya sabía
leer un PDF con el modelo de visión (`correoAdjuntoVer_`, correohilo.js), pero eso gasta el cupo de IA cada hora y su
resumen en prosa puede cambiar un número, y Juan pidió el mismo día que nada gaste el cupo de Google de más (si se acaba,
Alma no contesta a los huéspedes).

## Decisión
1. Cada banco tiene su fila en `TARJ_BANCOS_` (remitente, asunto, si los montos van en el cuerpo o en el PDF) y su
   **lector puro** con expresiones fijas (`tarjLeerBac_`, `tarjLeerPromerica_`). Sumar un banco = una fila y un lector con
   su prueba en `.github/tarjetas-pago.js` (textos inventados).
2. El PDF pasa a texto con la conversión de Drive (un documento temporal que se exporta en texto y se borra en seguida,
   de verdad y no a la papelera), por `uf_`, una sola vez por correo (`vistos`): nunca con el modelo. Si lo que lo frena es
   el cupo de Google, es «espera»: no cuenta como fallo.
3. Si al lector le falta un pago de contado o la fecha límite, no devuelve nada: no se avisa con datos a medias.
4. Alma solo **lee y avisa**: nada de pagos, transferencias ni mensajes al banco; «Ya pagué» lo dice Juan.
5. Corre desde `aprender()` (`Código.js`) **antes** de la compuerta del cupo de fondo: buscar en Gmail no gasta llamadas a
   internet. El PDF se convierte solo con el cupo de «pedido» libre y como mucho 1 por vuelta; un correo que falló no se
   reintenta antes de 1 h (y de 24 h desde la segunda vez). Si el correo más nuevo de un banco no se lee, los anteriores no
   se usan (un monto viejo como si fuera el de este mes es peor que nada) y a la segunda falla seguida Juan recibe un aviso.
6. Solo el banco y los últimos 4 dígitos de la tarjeta salen en el aviso; los montos viven en las Propiedades del script
   (`TARJETAS_PAGO`), nunca en el repo, los issues ni los registros públicos.
7. La notificación push (`pushapp.js`) solo lleva el texto de entrada, sin montos ni los 4 dígitos: la pantalla bloqueada
   y OneSignal no ven lo que debe Juan; los montos se ven dentro de la app.

## Por qué
Un número de dinero tiene que ser exacto: una expresión fija sobre el texto del banco no se equivoca de cifra y no gasta
IA; si el banco cambia su formato, el lector devuelve nada y el ensayo del robot (`tarjetas_pago` con `ensayo`) lo muestra.

## Lo que no se toca
- No cambiar el lector por `correoAdjuntoVer_` ni por un prompt: gasta cupo cada hora y puede inventar un monto.
- No avisar con una tarjeta a medias (sin contado o sin fecha límite).
- No agregar ningún envío ni pago desde `tarjetas.js` (la prueba lo revisa).
- No mover `tarjetasRutina_` detrás de la compuerta `cupoPermite_('fondo')`: con el cupo en 60 % no correría nunca.
- No poner montos ni dígitos reales en el repo: la prueba solo deja los inventados.

## Dónde vive
- `apps-script/tarjetas.js`
- `apps-script/avisotexto.js`
- `apps-script/mensajes.js`
- `apps-script/Código.js`
- `apps-script/pushapp.js`
- `.github/workflows/estandares.yml`
