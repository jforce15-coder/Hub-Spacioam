# Spec: creador-storyboard-still

## Problema
Juan acordó como referencia de los storyboards los de Disney de los 80 y 90 y de Pixar, y los de lanzamiento salieron con
monigotes: el estilo no tenía dueño en el código. Además el Modo creador solo tenía el storyboard; Juan quiere el proceso
completo: storyboard → movie still → creación dirigida con la voz.

## Solución
Una sola pieza del estilo (`apps-script/storyboardestilo.js`, Decisión 125) arma el rol de Claude y los prompts de imagen
del cuadro y del movie still; un check rechaza cualquier otro. En el Modo creador, la tira pasa a **Storyboard · Movie still
· Creación** (Video, pronto). En Movie still cada cuadro tiene su ficha (personajes, escena, iluminación, escenario,
efectos), que arranca con lo del storyboard y se cambia por voz; en Creación cada nota dictada queda pegada a su cuadro o a
su transición al siguiente. No se salta una fase. Generar imágenes espera el sí de Juan al costo.

## Historias de usuario
### H1 · El estilo acordado, siempre (P1)
Como administrador principal, todo storyboard y movie still que Alma pide sale con el estilo Disney 80-90 y Pixar.
**Prueba sola:** `node .github/storyboard-estilo.js` dice «todo bien»; un prompt suelto se rechaza.

### H2 · Pasar del storyboard al movie still (P1)
Como administrador principal, toco «Movie still» y cada cuadro trae su ficha llena con lo que ya dice el storyboard.
**Prueba sola:** con una escena, tocar Movie still y un cuadro muestra Personajes, Escena, Iluminación, Escenario, Efectos.

### H3 · Cambiar el movie still con la voz (P1)
Como administrador principal, digo «la luz más cálida y con polvo en el aire» y solo esos campos cambian.

### H4 · Dirigir con la voz en la Creación (P1)
Como administrador principal, en Creación dicto qué pasa en el cuadro y, con «Transición», cómo pasa al siguiente; cada
nota queda pegada a su cuadro y se guarda con la escena. «Que se funda a negro» marca la transición fundido a negro.

### H5 · No saltarse un paso (P1)
Como administrador principal, si el movie still de un cuadro está incompleto, Creación me dice qué falta y no abre.

### H6 · Los storyboards de lanzamiento con el estilo y su costo (P1)
Como administrador principal, veo los prompts de los 56 cuadros armados con la pieza y el costo de generarlos, sin gastar.

### H7 · Cómo se ven la ficha y las notas (P2, visual)
Como administrador principal, elijo mirando en un banco A · B · C cómo se ven el movie still y las notas.

## Requisitos
- **R-01**: El estilo vive solo en `apps-script/storyboardestilo.js`; los prompts no nombran estudios; la pantalla de un
  teléfono va en blanco (la Alma oficial se pone encima).
- **R-02**: Redibujar un cuadro no borra su ficha ni sus notas.
- **R-03**: Ninguna acción genera imágenes; solo arma prompts.
- **R-04**: Solo el administrador principal; todo privado en el Drive de alma@.

## Éxito medible
- **E-01**: Un cambio del movie still cuesta menos de un centavo de dólar (llamada corta, effort low).
- **E-02**: La página no se cae en el iPhone ni en el iPad (Playwright 390×844 y 1180×820 sin errores).
