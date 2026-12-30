# 071 · Tarjeta de Alma: el Hub (nunca el agente) ve la tarjeta, y Alma solo paga sola lo que el dueño le encargó
**Estado:** vigente
**Enmienda:** la regla de Los 4 «el agente nunca ve ni guarda datos de tarjeta» (cuatro.js, Juan 12-dic-2026): sigue igual
para el agente; ahora la ve el Hub, solo al momento de pagar
**Fecha:** 16-dic-2026 · **Quién decidió:** Juan (montos, regla del monto sin preguntar y la tarea asignada); dónde vive el
llenado, la autorización de una sola compra y el modo seco, Claude (técnica)

## Contexto
Juan, 16-dic-2026: «Tengo Mercury, así que para una prueba podría hacer una prueba con ese.» y «Alma tiene autorizado un
monto en donde no pregunta. Y luego, después de eso, siempre tiene que pedir autorización del dueño. El monto que no pregunta,
eso lo establece la persona.» Luego: el máximo mensual es un techo que nunca se pasa, ni con su autorización, y el monto sin
preguntar vale **solo** para gastos de una tarea que el dueño le asignó a Alma («pide comida», «pídeme un Uber»): Alma nunca
gasta por iniciativa propia.

Hechos (16-dic-2026): Mercury tiene **tarjetas de agente** que crea una persona en su app con un límite diario, semanal o
mensual; el agente no puede crearlas, subir el límite ni descongelarlas. La **Vault API** (`GET
https://vault-api.mercury.com/api/v1/cards/{id}/reveal`, otro host) da el número, el vencimiento y el CVC, solo de tarjetas de
agente. Hasta hoy los agentes se detenían en «Aprobar pago» y Juan pagaba en su aparato.

## Decisión
- **Una sola regla**, `tjaDecidir_` (apps-script/tarjetaalma.js): `sola` (paga sin preguntar) · `pide_si` («Aprobar
  compra») · `no` (pasa el máximo mensual, el total no está en dólares o falta configurarla: paga Juan).
  · El **máximo mensual** nunca se pasa: cuenta lo gastado más lo autorizado sin llenar, también con el sí del dueño.
  · **Sin preguntar** solo con una **tarea del dueño** (`tjaTarea_`): un pedido de Los 4 en curso que él pidió (nunca una
    prueba del robot), cuyas palabras (las del dueño, no las del Coordinador ni las de la página) piden comprar algo, y la
    compra nombra algo de ese pedido. Sin eso, «Aprobar compra» aunque sea de US$1.
  · Y dentro del **monto sin preguntar** del día (lo gastado + lo autorizado + esta compra).
- Los montos y el id de la tarjeta los pone el dueño en Ajustes › Tú › Tarjeta (el id de Mercury, en Ajustes › Los 4 Fantásticos) y viven en la propiedad
  `TARJETA_ALMA`; el contador, en `TARJETA_ALMA_GASTO`. Nunca en el repo. La llave `MERCURY_TOKEN`, en Ajustes › Llaves.
- **Una autorización = una compra**: un pedido, un rol, un sitio, un monto, 15 min (`tjaAutDe_`; al cerrar el pedido o apagar a Los 4 se borra, `tjaCierra_`). Se gasta y se cuenta (día y mes) **al
  entregarla** a la app, con su id y dentro del candado (`tjaEntrega_`), nunca con menos de 60 s por delante. Vuelve solo si la app
  contesta `no_escrito: true` (`tjaDevolver_`): un resultado perdido, tardío o a medias la deja gastada, así que el contador puede
  quedar alto (seguro), nunca bajo, y la tarjeta no se escribe dos veces. Lo que llenó Mercury se anota en el Libro de transacciones.
- **Solo dólares.** El Hub no tiene una tasa propia: si la página cobra en otra moneda, o no se sabe en cuál, se niega y paga Juan.
  Una conversión que diga el agente nunca cuenta.
- **El sitio es una tienda, no un alojamiento**: `myshopify.com`, `web.app`, `github.io` y parecidos (`TJA_COMPARTIDOS_`) no se
  autorizan enteros; `mitienda.myshopify.com`, sí. Tampoco una terminación que comparten todos (`or.jp`, `co.com`; `tjaSitioVale_`): en un
  país, una marca de 3 letras o menos (`kfc.gt`) la paga Juan. La app tiene la misma regla (`sitioSirve`) y los mismos casos de prueba.
- **Un no es un no** (29-dic-2026): si Juan toca «No» en la hoja o en «Aprobar compra», la compra se descuenta, la autorización no vuelve y,
  desde ahí, ninguna compra de ese pedido va sola: siempre «Aprobar compra» (`tjaNo_`). Si nadie contesta la hoja, vuelve una sola vez.
- **Dónde se llena**: en la pestaña de agente de la app (paso `tarjeta`, solo el Navegador). El Hub pide la tarjeta a Mercury
  **al entregar** ese paso y la pone solo en esa entrega (`tjaEntrega_`): nunca en `SESIONES_ESTADO`, la bitácora, `ALMA_LOG`,
  el registro, las capturas ni lo que ve el modelo. La app la escribe en los campos de tarjeta que ella misma encuentra y
  devuelve solo sí o no, nunca texto de la página (el Hub tampoco lo deja pasar, `sesSoloTarjeta_`). El Safari de respaldo no llena tarjetas. Lo que el modelo ve es solo
  «pestana accion tarjeta».
- **Aprobar compra**: el aviso «Aprobar pago» con `tarjeta: true`; el dueño toca «Sí, con la Tarjeta de Alma» (sesiones op
  `compra`, solo su sesión) y el agente despierta autorizado; con «No», no compra.
- **Modo seco**: sin `MERCURY_TOKEN` o sin el id de la tarjeta, decide, autoriza y cuenta, pero no pide la tarjeta ni llena
  (el paso vuelve con «Modo seco: esta vez paga Juan»).

## Enmienda (22-dic-2026): tu tarjeta, en tu iPhone
Juan, 22-dic-2026: «El proceso de agregar una tarjeta no debería ser complicado como agregar una llave. Debe ser una seccion en
settings en donde tengamos una tarjeta y podamos subirla tomándole fotos o de una forma sencilla.» El sitio donde vive y los
frenos de abajo, Claude (técnica).
- **El aspecto lo eligió Juan** en el banco A · B · C («Elegí c pero quiero que al ingresar la interfaz para ingresar la tarjeta sea
  como A»): la fila «Tarjeta» en Ajustes › Tú y la hoja con los montos son de la C; dentro de la hoja, el recorrido para agregarla
  (hueco, foto, «¿Está bien el número?», el giro para el código y la cara) es de la A. Los montos salen del Hub, sin valor
  inventado: sin nada puesto, al día pregunta siempre y al mes dice que todavía no paga.
- **Se agrega con la cámara o a mano** en esa hoja (pantalla de la app). La cámara lee en el
  aparato el número y el vencimiento; no se toma, guarda ni sube ninguna imagen. El código de seguridad se escribe.
- **Alma solo llena; Juan toca Pagar.** Con la tarjeta del teléfono, Alma escribe los datos y se detiene: Juan ve el total real de
  la página y toca el botón. Si quedó a medias o la página no contestó, el aviso le pide revisarla y el agente no reintenta. El Hub nunca manda `pagar` con `local`, y la app nunca toca ese botón con `local`, aunque se lo
  manden. Los montos son **hasta cuánto puede Alma preparar una compra** al día y al mes. Como nadie comprueba el pago, esa compra
  no se dice «pagada» ni va al Libro. Con la tarjeta de Mercury no cambia nada: Alma puede tocar Pagar.
- **Con la tarjeta puesta, los agentes no miran**: desde justo antes de escribir y hasta que cambie el documento, la pestaña no se
  lee, no se toca ni se fotografía; «Listo» no la libera. Lo que sale de cualquier página va con los números de tarjeta tapados.
- **Vive solo en el llavero de ese aparato**: sin iCloud ni respaldo, con Face ID en **cada** lectura (el código de bloqueo no
  alcanza) y se invalida si cambia la cara registrada. En cada aparato se agrega la suya, y queda a
  nombre de la cuenta que la agregó: con otra sesión abierta, la app contesta que no hay.
- **El Hub nunca la recibe.** El latido dice solo `tarjeta_local: true`; la entrega del paso lleva `{ local: true }` y la compra
  autorizada: su id, sitio, monto con su moneda y segundos que le quedan. Con tarjeta en el aparato no se llama a Mercury; sin ella, sigue Mercury, y
  sin ninguna, el modo seco.
- **El Hub sigue decidiendo**: `tjaDecidir_`, los montos, la tarea del dueño, el máximo mensual y el contador no cambian.
- **«Llenar» antes de Face ID** (29-dic-2026): Face ID se cumple con solo mirar el teléfono, así que el sí es un toque. Una hoja de la
  app («Llenar tu tarjeta») enseña la dirección real de la pestaña y el monto, con «Llenar» y «No»; sin ese toque no se lee la tarjeta. Con la pantalla grabándose o
  compartida no se llena.
- **La app vuelve a mirar** antes de empezar, después del toque y justo antes de escribir: https, el sitio autorizado y el
  tiempo. Un «no» del Hub manda aunque haya tarjeta, y solo se escribe en la dirección que enseñó la hoja.
- **Solo en campos claros**: número, vencimiento y código en el mismo formulario y a la vista (mirar si un campo se ve es el mejor esfuerzo de
  la app, no una garantía: por eso Juan ve el sitio en la hoja y toca Pagar él); con dos candidatos no adivina, y nunca en
  uno de regalo, de socio, de identidad o un cupón: ahí la escribe Juan. La app recuerda los id que ya usó, también después de cerrarse, y no repite ninguno.
- **«Sin preguntar» también pide «Llenar» y Face ID** con esta tarjeta: no hay «Aprobar compra», pero el toque y la cara sí. Una tarjeta personal no
  tiene detrás el tope de la tarjeta de agente de Mercury, y el monto lo dice el agente: el toque y la cara de Juan son ese freno.

## Por qué
La regla en una sola función, la tarjeta solo en la entrega y la autorización de una sola compra hacen imposible que el
agente vea la tarjeta, que gaste sin una tarea del dueño o que pase el máximo mensual. El tope de la tarjeta en Mercury es la
garantía de fondo: aunque una página engañara al agente sobre el monto, el banco no deja pasar de ahí.

## Lo que no se toca
- No le des al agente una herramienta que devuelva datos de la tarjeta, ni la guardes en una propiedad, la caché o una hoja.
- No cuentes la tarea con las palabras del Coordinador ni de la página: solo con las del pedido del dueño.
- No dejes que el sí del dueño pase el máximo mensual.
- No mandes al Hub la tarjeta del aparato ni sus últimos 4, no la guardes fuera del llavero y no quites «Llenar» ni Face ID de cada compra.
- No hagas que Alma toque Pagar con la tarjeta del teléfono, ni devuelvas una autorización por tiempo agotado o sin respuesta.
- No dejes llenar desde el Safari de respaldo ni desde sesiones_probar.
- Lo revisan `.github/tarjeta-alma.js` y, en alma-app, `Pruebas/Tarjeta` y el paso «Probar la Tarjeta de Alma».

## Dónde vive
- `apps-script/tarjetaalma.js` (tjaDecidir_, tjaTarea_, tjaAutDe_, tjaCierra_, tjaNo_, tjaDijoNo_, tjaAlPago_, tjaCompra_, tjaEntrega_, tjaDevolver_, tjaMercury_, tjaResultado_, tjaAjustes_)
- `apps-script/cuatrolanzar.js` (llegue_al_pago), `apps-script/cuatro.js` (cuatroEsperar_, cuatroApi_), `apps-script/sesiones.js`
  (paso tarjeta, op compra, entrega y resultado), `apps-script/llaves.js` (MERCURY_TOKEN), `alma/inicio.html` (Ajustes)
- En alma-app (otro repo): Alma/TarjetaTelefono.swift, TarjetaTelefonoReglas.swift, TarjetaTelefonoVista.swift y TarjetaLlenarVista.swift, TarjetaMontos.swift (con
  Pruebas/TarjetaTelefono), Alma/TarjetaReglas.swift, Alma/SesionAgente.swift, Alma/TeToca.swift y Pruebas/Tarjeta/main.swift
