# Spec: modo-director

## Problema
El Modo creador va de una idea a un storyboard, pero no hay un lugar donde «estar» en la escena: caminarla, probar la luz y
grabar las tomas como en un set. Juan probó tres formas (voz con sugerencias, entrada al mundo con la luz, maqueta de tomas)
y eligió unirlas en el orden de un director de verdad.

## Solución
Una página nueva, `alma/director.html`, con un mundo 3D dibujado en el aparato (three.js) y cuatro pasos que no se saltan:
**Maqueta → Ensayo → Rodaje → Revisión**. La voz y las sugerencias funcionan en todos. Las reglas viven en una sola pieza,
`js/director-reglas.js`, con su prueba `.github/director-reglas.js`. Se abre desde el Modo creador («● Mundo 3D»).

## Historias de usuario
1. Como administrador principal, en la Maqueta toco el suelo y pongo una toma; la arrastro, la giro, le cambio el plano
   (General · Medio · Cerca) y los segundos (3 a 8).
2. Como administrador principal, en el Ensayo entro al mundo, camino con el círculo, miro arrastrando, miro por cada toma y
   cambio la luz (mañana, mediodía, atardecer, noche); la primera vez me dice qué puedo hacer.
3. Como administrador principal, en el Rodaje digo «acción» y graba lo que ve la cámara de la toma; «corte» o su tiempo la
   termina y sigue la siguiente toma.
4. Como administrador principal, en la Revisión veo las tomas grabadas, marco la buena y la guardo en el teléfono.
5. Como administrador principal, dirijo con la voz o tocando las sugerencias de abajo; una pregunta no mueve nada.
6. Como administrador principal, si cierro y vuelvo, el plan y las tomas grabadas siguen ahí (en el aparato).

## Requisitos
- R-01: Nada sale del aparato ni gasta servicios (sin fetch; el plan en localStorage, las tomas en IndexedDB).
- R-02: No se salta un paso (`puedePaso`), con un mensaje que dice qué hacer.
- R-03: Una sola pantalla en el teléfono (de pie y acostado) y en el iPad; todo lo que se toca mide 44 px o más.
- R-04: Un solo bucle de animación; se para con la app escondida y en la Revisión.

## Éxito medible
- E-01: `node .github/director-reglas.js` dice «todo bien» (20 frases que sí y 20 que no).
- E-02: Playwright en 390×844, 844×390, 820×1180 y 375×667: maqueta, ensayo, rodaje y revisión sin errores ni scroll.
