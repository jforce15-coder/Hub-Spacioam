# Spec: jam-varias-camaras (Jam session › Varias cámaras)

## Problema
En el En vivo de Jam Studio la grabación muestra siempre el escenario con todos en círculos: nadie decide qué cámara se ve, y
con varios aparatos (iPhone, iPad) la grabación no cuenta quién está tocando.

## Solución
Juan eligió en el banco (14-dic-2026) **B · Director automático** (Decisión 134): al compás, sale en pantalla la cámara donde
hay acción, dice por qué y se puede fijar. Lo que está en pantalla es lo que se graba.

## Historias de usuario
1. Como quien abrió el En vivo, cada 2 compases veo con un aro rojo la cámara de quien más suena y arriba «Director · … suena más».
2. Como quien abrió, toco un asiento y se queda fijo en pantalla («Fijaste a …»); otro toque lo suelta.
3. Como quien abrió, la grabación muestra a todo el cuadro la cámara en pantalla, con los demás en chico.
4. Como invitado, veo el mismo aro rojo y la misma línea del director.
5. Como quien abrió, sumo mi iPad como otra cámara del director (sin instrumento).
6. Como quien abrió, elijo el lente de cada aparato (frontal, trasera, gran angular).

## Rebanadas
- J1 · ✅ Este PR: el director (reglas, medir, aro, línea, fijar, grabación) en el Hub, sin hojas nuevas.
- J2 · Aparato extra como cámara: entrar al En vivo como «Solo cámara» con la misma cuenta (apps-script/jamvivo.js acepta el medio).
- J3 · Lentes: cambiar la cámara de cada asiento (frontal, trasera, gran angular) desde quien abrió.
- J4 · La pantalla del iPad y la cámara USB: necesitan la app de iPhone (Safari no comparte la pantalla en iOS).
- J5 · Estabilizador (DockKit) que sigue a quien está en pantalla.
