# 110 · «Llévame a casa»: Alma pregunta el transporte en el inicio y el Uber queda listo
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan probó tres pantallas del viaje (A Tarjeta · B Alma al centro · C Mínima) y no eligió ninguna (12-dic-2026, registro
pjmxkpqg67549, #1871):

> «Alma debería estar como pantalla de inicio. Si yo le pido eso, en la pantalla de inicio me deben aparecer las opciones;
> ella me tiene que preguntar qué transporte quiero. Si pongo "tráeme un Uber", lo pedimos y abrimos la pantalla, como la A,
> donde ya me va diciendo en cuánto tiempo está el transporte. Mientras esperamos se tiene que estar reproduciendo música.»
> «Si mientras esperamos queremos volver a la pantalla de inicio, debería haber una opción.» «En la navegación, en vez de
> "tú" y la persona tridimensional, debería aparecer Alma.» «Como en la cocina: una animación cuando se pidió, cuando ya
> te recogió y cuando llegaste; y en todos los tiempos de espera un temporizador alrededor de Alma.»

## Decisión
- **Las opciones en el inicio**: «llévame a…» sin medio muestra Uber · Carro · Caminando · Bici · Bus como Sugerencias de
  Alma (Decisión 055); tocar una se la dice a Alma. Herramienta de voz `pedir_transporte` (`apps-script/transporte.js`).
- **Uber sin API**: Uber solo da su API de pedidos a socios aprobados. «Pedir» = el Uber listo de `uber.js` (la app de Uber
  se abre con la ruta puesta) y Juan toca Confirmar ahí. **Alma no paga nada.** Al volver, la Pantalla del transporte ya
  está abierta y pregunta en cuántos minutos llega (3 · 5 · 8 · 12 o por voz).
- **Recogido y llegada con el GPS**: recogido = más de 4 m/s durante 20 s (o el botón «Ya me recogió»); llegaste = a menos
  de 120 m del destino y a menos de 2 m/s. Nunca inventado (guardia #946).
- **Casa guardada**: la primera vez Alma pregunta la dirección y queda en las Propiedades del script (`TRANSPORTE_CASA_…`),
  nunca en el repo. Sirve para el Uber y para la Guía de camino.
- **Otro medio = la Guía de camino** de siempre; en su 3D, a pie Alma reemplaza a la persona; en carro, bici y bus Alma
  flota encima del vehículo.
- **Un solo halo**: el MISMO Halo temporizador (`SANav.rocaTemporizador`). Prioridad: Cocción > Transporte > Temporizador.
- **Animaciones** una vez por viaje: «¡Pedido!», «¡Ya vas!», «¡Llegaste!» (la lluvia de hojas del Pan de oro es una sola
  función, `AlmaOro.hojas` en `js/alma-coccion.js`). Con «reducir movimiento», solo texto y color.
- La música lo-fi suena en la app mientras se espera y se pausa si se abre una llamada.

## Por qué
Juan quiere a Alma como la pantalla de inicio, no otra pantalla para elegir; y que la espera se sienta como la Cocina.
Uber no deja pedir carros a terceros, así que lo honesto es dejarlo listo y que Juan confirme: nada de cobros por Alma.

## Lo que no se toca
- Alma nunca pide ni paga un Uber por su cuenta: solo deja la ruta lista y Juan confirma en Uber.
- «Llegaste» solo con el GPS de la app; la voz no lo dice por su cuenta.
- Un solo halo (`SANav.rocaTemporizador`) y una sola lluvia de hojas (`AlmaOro.hojas`): nada de copias.
- La dirección de la Casa vive en las Propiedades del script, nunca en el repo.

## Dónde vive
- `apps-script/transporte.js` (Casa guardada, el Uber listo y la herramienta pedir_transporte) · `apps-script/guia.js` (la Guía de camino entiende «casa»).
- `js/alma-transporte.js` (la Pantalla del transporte) · `js/alma-coccion.js` (la lluvia de hojas compartida, AlmaOro) · `js/sa-nav.js` (prioridad del halo).
- `alma/inicio.html` (las opciones y los eventos de la app) · en alma-app, TransporteEnCurso.swift y TransporteReglas.swift.
- `.github/transporte.js` y su paso en `.github/workflows/estandares.yml`.
