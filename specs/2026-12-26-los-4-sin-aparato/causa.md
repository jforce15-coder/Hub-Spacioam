# Causa: Los 4 sin aparato, callados

**Síntoma (cómo se reproduce):** Los 4 encendidos, el Navegador «trabajando» y Juan mirando la app sin ver que pase nada ni
recibir un aviso. Se reproduce con dobles en `.github/cuatro-nadie.js` (casos 1, 2 y 5): sin el arreglo, fallan.

**Causa raíz (con su evidencia, en el main b45dde75):** las páginas de Los 4 se abren en un aparato con Alma abierta. Cuando no
hay ninguno, nadie corre el paso y nadie lo dice:
- `apps-script/sesiones.js:792-797` (`sesHerramienta_`): sin la app abierta, manda al Navegador al Safari de respaldo.
- `apps-script/cuatrolanzar.js:524` (`cuatroLPaginas_`): si ningún Safari toma la tarea, «sigue en marcha: a dormir otra vez».
- `apps-script/sesiones.js:362` y `:828` (`sesVencidos_`, `sesVencer_`): con el paso ya en la cola y la app cerrada, a los 5
  min despiertan al agente con un error; a Juan, nada.
- `apps-script/cuatro.js:932` (`cuatroPildora_`): la isla sigue mostrando el último paso («Abro…»), como si trabajara.
- `apps-script/cuatrobase.js:49`: a los 8 min lo da por trabado, reintenta contra lo mismo y entrega a medias.
- `apps-script/cuatrolanzar.js` (`cuatroTicCorrer_`): la pausa por el límite de Google tampoco se decía.

**Arreglo mínimo:** a los 90 s sin aparato, la causa en el estado, un aviso por pedido, espera sin gastar y sigue solo al abrir
Alma. La pausa por Google, igual.

**Escalón de la pirámide:** diseño (una sola función decide qué se lee de cada agente, `cuatroPasoDe_`) y check
(`.github/cuatro-nadie.js`).
