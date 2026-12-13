# 053 · El organigrama vivo de Tu equipo: la luz de Alma al centro, planetas que giran y destellos que titilan
**Estado:** vigente
**Fecha:** 12-dic-2026 · **Quién decidió:** Juan (planetas que giran: B; destello atorado que titila: 2; órbitas alrededor sin
pasar por enfrente; Los 4 siempre con su brillo de la píldora; zoom por niveles y API de gestos); la técnica, Claude

## Contexto
Juan eligió en el banco del organigrama (registro pjmxkyny6i677) y agregó por voz: «Los destellos deben orbitar alrededor de
las esferas, pero no pasar por enfrente, sino alrededor: arriba, a un lado, abajo o al otro, pero sin tocar. Cuando se pase
información, digamos de mantenimiento a finanzas, debería poder verse. Y si tocamos una esfera, deberían verse otras esferas
con todos los proyectos, microproyectos o equipos que hay debajo.» Después: Los 4 Fantásticos siempre presentes con el
degradado arcoíris de su píldora («una sola fuente, no una copia»), pistas cuando descansan, gestos con el índice y un menú
con zoom por niveles («el zoom contrario sube un nivel; siempre se ve dónde estás, y Alma siempre está visible»).

## Decisión
- **Al centro, la luz de Alma, sin piedra.** La roca es una sola y es la de sa-nav (SANav.pagina, Una sola roca #1067). Los
  planetas usan el material de la piedra (var(--san-esfera)) pero no son rocas: no llevan gradientes propios de alabastro.
- **Planetas que giran despacio** alrededor del centro (banco: B) y **destellos atorados que se frenan y titilan** con su «!»
  (banco: 2). Al tocarlos dicen por qué y qué los destraba.
- **La órbita de un destello** (lunaPos en js/alma-organigrama.js) pasa por detrás de su planeta y nunca por enfrente ni
  tocándolo. Lo revisa .github/organigrama.js en todos los tamaños.
- **Lo que pasa de un planeta a otro viaja** con una curva que sale por la tangente de una órbita y entra por la del otro;
  nunca recta, nunca con líneas.
- **Los colores y el arcoíris de Los 4 viven en js/alma-cuatro-colores.js**: la barra de arriba del inicio (T3) y el
  organigrama cargan ese archivo (window.AlmaCuatroColores y las variables --cuatro-…). Nadie copia los colores (hay un check).
- **Zoom por niveles**: Tu equipo › un planeta › lo de abajo (con sus destellos) › El equipo › Cómo trabaja › Su mapa (el
  mapa de alma/mapas.html; sin el suyo, «El mapa de todo» y se dice). La ruta de arriba dice dónde estás; Alma se ve al
  centro o, más adentro, en la esquina.
- **API para los gestos** en window.AlmaOrganigrama: apuntar, entrar, salir, girar, acercar, nivelActual, planetas y el
  evento «alma-organigrama-nivel». El dedo y el mouse usan la misma API. Además se registra como adaptador de SANiveles
  (js/sa-niveles.js, Decisión 051): con el organigrama a la vista, la mano (js/sa-gestos.js) señala, entra y sube aquí.

## Por qué
Una sola roca evita que cada página dibuje la suya y se vuelvan a desviar los estilos. Una sola fuente de colores evita que la
barra de Los 4 y el organigrama terminen con arcoíris distintos (alma/los4.html todavía tiene los suyos: pendiente).

## Lo que no se toca
- No pongas una piedra ni SANav.roca al centro del organigrama: va la luz de Alma.
- No hagas que un destello pase por enfrente de su planeta (cambia lunaGeo/lunaPos solo con el check en verde).
- No escribas los colores de Los 4 fuera de js/alma-cuatro-colores.js: usa window.AlmaCuatroColores o var(--cuatro-…).
- No quites el evento «alma-organigrama-nivel», el registro en SANiveles ni los data-nivel-id: los usan los gestos de la mano.

## Dónde vive
- `js/alma-organigrama.js`
- `js/alma-cuatro-colores.js`
- `apps-script/organigrama.js`
- `alma/agentes.html`
- `.github/organigrama.js`
