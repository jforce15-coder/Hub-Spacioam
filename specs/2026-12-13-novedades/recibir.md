# Recibir: novedades

**Pedido tal cual:** «En los ajustes de Alma se puedan ver las últimas actualizaciones, así como se ven cuando se buscan apps
en App Store… solo que en este caso deberíamos verlas en forma de prueba. ¿Qué fue lo último que cambió? Y ahí podemos ver
las pruebas: cambió, ahora tenemos un nuevo tema de música, una cosa de esto, lo otro… Por lo menos deberíamos ver las
últimas 10 y el resto en archivo para cargar.» (Juan, 13-dic-2026, por la sesión de Claude).

**En una frase, con palabras del glosario:** **Ajustes** tiene una página **Novedades** (palabra nueva, propuesta) con lo
último que cambió en Alma, como las «Novedades» del App Store: las 10 más nuevas arriba y el resto en un **Archivo** que se
carga de 10 en 10; cada renglón es una **Prueba** que se abre ahí mismo y dice si ya la probaste o la elegiste.

**Para quién es y qué le pasa hoy:** el administrador principal. Hoy lo nuevo vive en la **Plataforma de pruebas** del Centro
de mando, ordenado por **Tipo de prueba** y estado, no como «qué cambió y cuándo». No hay un lugar que responda «¿qué fue lo
último que cambió?» de un vistazo.

**Qué se sabe ya (hechos con su fuente):**
- El registro de proyectos (robot `proyectos_listar`) trae por proyecto: nombre, proyecto › subproyecto, estado, actualizado,
  guion (con `banco`), anotaciones (con `eleccion`), dónde (PRs) y si está **Revisado**. El 13-dic-2026 tenía 248 filas:
  98 «por probar» y 44 «listo».
- Lo que ya probó o eligió Juan: `anotaciones.eleccion` (glosario **Elección de la prueba**) y una prueba que funcionó y
  se cerró sola pasa a «Probadas hoy» (glosario **Prueba**).
- Enlace directo a una prueba: `hub.spacioam.com/alma/inicio.html?prueba=pr:<id>`; otro trabajo abre `alma/prueba.html?id=`.
- Ajustes vive en `alma/inicio.html` (#ajustes) con el menú a la izquierda y los grupos Dispositivos · Tú · Alma · Equipo ·
  Sistema (PR #1621, Decisión 048; `specs/2026-12-12-ajustes-ordenados/`).
- La palabra «Novedades» no está en `docs/GLOSARIO.md`; «Archivo de pruebas» sí (lo archivado de la Plataforma de pruebas).

**Qué no se sabe todavía:** la forma (A · B · C, en su banco), dónde va la fila y qué cuenta como novedad (ver
`aclaraciones.md`).
