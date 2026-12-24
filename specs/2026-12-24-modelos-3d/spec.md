# Spec: Hub › Proyectos: modelos 3D

Proyecto del registro pjmy1i6piw714, microproyecto mpmy1xi73j752, issue #2196. Kit: construir. Versión corta para el repo
público. El plan del registro decía: «de fotos de referencia a lista de piezas, 3D Builds y vista 3D dentro del proyecto».

## Problema
Un proyecto con algo físico (un mueble, un arreglo de un apartamento) hoy vive en fotos sueltas y en mensajes: nadie ve
cómo queda, qué piezas lleva ni cuántas comprar, y cada cambio se pierde entre capturas.

## Solución
El **Modelo 3D** de un proyecto: Claudio mira las fotos de referencia y arma su **lista de piezas** (cajas con nombre,
cantidad, medidas en mm, posición y material). Se guarda con el robot (`modelo3d_guardar`) y cada vez nace un **Build** nuevo
(1, 2, 3…) sin pisar el anterior. En `alma/modelo3d.html?p=<proyecto>` se ve: arriba la vista 3D (gira con el dedo, acerca con
dos dedos, doble toque la endereza; se queda arriba al bajar) y abajo los builds y la lista de piezas agrupada; tocar una fila
resalta esa pieza en la vista. Sin proyecto, la página lista los proyectos con modelo. El resumen de un proyecto personal
(`ver_proyecto`) trae su enlace si tiene modelo.

## Decidí (pedido por Alma: elige Claudio y lo cuenta)
1. **Cajas, no mallas.** Un mueble o un arreglo se describe bien con piezas rectas y así cualquier cerebro lo arma de unas
   fotos y lo valida una sola función (`m3dValidar_`). Mallas o modelos sacados de fotos (fotogrametría) quedan para después.
2. **Sin librerías 3D.** Un canvas 2D dibuja las cajas solo cuando algo cambia: abre al instante (equipo-velocidad) y no
   pesa en el iPhone.
3. **De las fotos a las piezas lo hace Claudio** (sesión o rutina, que ve las fotos), no la API del Hub: no gasta y el tope
   de este mes ya se llenó. Cuando haya un cerebro de visión más barato, se suma como ticket 3.
4. **Solo el principal** lo ve (`modelo3dVer`), como el registro de proyectos.

## Historias de usuario
1. Como administrador principal, abro el enlace del modelo de un proyecto y veo cómo queda en 3D y lo giro con el dedo.
2. Como administrador principal, veo la lista de piezas con las iguales juntas y cuántas van, para cortar o comprar.
3. Como administrador principal, toco una pieza de la lista y se resalta en la vista.
4. Como administrador principal, cambio entre los builds de un proyecto para comparar versiones.
5. Como Claudio, guardo un modelo con el robot y, si algo está mal, la respuesta me dice qué pieza arreglar.

## Tickets (rebanadas verticales)
1. **Formato, hoja y vista (este PR).** `apps-script/modelo3d.js` (hoja ALMA_MODELOS_3D, `m3dValidar_`, `m3dLista_`,
   `modelo3d_guardar`, `modelo3d_ver`, `modelo3dVer`), `alma/modelo3d.html` y la revisión `.github/modelo3d.js`.
2. **Las fotos dentro del proyecto.** Subir las fotos de referencia desde la página (o desde la Carpeta de archivos) y
   «Pídele el modelo a Claudio»: sale como pedido con las fotos y vuelve como Build nuevo.
3. **Cerebro de visión del Hub** (si cumple y cuesta menos; Juan, 23-dic: neutral al elegir cerebro): arma el primer build
   solo, con tope de gasto y el sí de Juan.
4. **Medidas en la vista** (cotas al tocar una pieza) y exportar la lista de piezas como hoja para el carpintero.

## Cómo se prueba
- `node .github/modelo3d.js`: el formato se valida, la lista se junta y la vista no carga librerías ni dibuja en bucle.
- La página con datos de ejemplo (`window.ALMA_MODELO3D`) en iPhone: gira, resalta y cambia de build sin errores.
