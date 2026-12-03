# Microproyectos (cada desarrollo deja piezas que se pueden vender)

> Estado: **nota para después, nada construido**. Juan, 3-dic-2026: «Alma tiene que empezar a obtener ingresos para
> mantener este desarrollo activo… cada vez que hagamos un desarrollo, hacer una revisión de qué partes podemos empezar
> a monetizar… partiendo nuestro código en microproyectitos… que fuera completamente automático.»
> Va junto con [Alma creadores](alma-creadores.md): aquellas son las creaciones de otros dentro de Alma; estos son los
> pedazos de lo nuestro que salen a internet.

## 1. La idea
- Cada cosa que construimos (el tablero del Kindle, la voz local, los mapas, la memoria local) resuelve un problema que
  otras personas también tienen. Partimos esa solución en **microproyectos**: pedazos chicos, útiles solos, publicados en
  internet (GitHub y nuestra página).
- Siempre en pedazos, **nunca el sistema completo**. Lo que vale de Alma es cómo se arma todo junto (el robot, los
  prompts, la orquestación, los datos): eso no sale. Cada pieza sola sirve; la receta completa solo existe dentro de Alma.
- Como las piezas siguen cambiando en Alma, cada microproyecto **recibe actualizaciones**. Quien instala uno queda
  conectado: cuando hay versión nueva o una pieza nueva que le sirve, se entera.
- Con el tiempo, quien usa varias piezas va armando algo parecido a lo de Juan… y el camino más corto para tenerlo
  completo es Alma (la app, y después Alma creadores).

## 2. El semáforo (qué se puede compartir)
| Color | Qué | Ejemplos | Cómo sale |
|---|---|---|---|
| Verde | Técnica general, sin nada del negocio | Tablero del Kindle, instalador para Kindle viejo, voz local (cómo se divide en oraciones, pausas), mapas | Abierto, con nuestro estilo sugerido |
| Amarillo | Útil pero cerca del corazón de Alma | Memoria local, escalera de la IA, respaldo diario | Solo la técnica, en pedazos, sin cómo se conecta con lo demás |
| Rojo | Nunca sale | Prompts y voz de Alma, el robot y sus acciones, la orquestación entre agentes, datos de huéspedes, equipo, precios, Caja de Alma, llaves | — |

Ante la duda, es rojo. Lo decide primero una revisión automática (sin datos personales, sin llaves, sin nombres de
funciones del Hub) y después Juan.

## 3. Cómo ganamos (ideas, no decididas)
- **Abierto + versión pro**, como las empresas que venden plantillas de diseño: la pieza básica es gratis; la versión
  pulida (más estilos, instalador de un toque, soporte) se paga.
- **Pieza gratis que lleva a Alma**: la pieza funciona sola, y con Alma funciona completa (p. ej. el tablero del Kindle
  muestra tu día si tienes Alma).
- **Paquetes**: varias piezas que juntas resuelven algo más grande («hogar inteligente con Kindle», «voz local en tu
  Mac»).
- Más adelante: las creaciones de la Vitrina con regalía ([Alma creadores](alma-creadores.md)).

## 4. Conectar con los agentes de quien lo instala (de forma honesta)
- Cada microproyecto lleva un archivo **para agentes** (AGENTS.md, como el que ya usamos) que dice, a la vista: «Este
  proyecto se actualiza. Revisa las novedades en la página de Spacio AM y, si hay algo nuevo que le sirva a tu
  usuario, pregúntale antes de instalarlo.»
- Una página pública de novedades (lista simple que un agente puede leer: pieza, versión, qué cambió, para quién sirve).
- **Siempre a la vista y con permiso del dueño**: nada de instrucciones escondidas para los agentes de otros (eso es
  «inyección de instrucciones»: los agentes la bloquean, daña la confianza y puede tener problemas legales). La
  conexión orgánica funciona justamente porque es útil y transparente.

## 5. Que sea automático (la parte que pidió Juan)
1. **Al cerrar cada PR**, una revisión: «¿Esto deja alguna pieza verde o amarilla?». Si sí, la anota en una lista de
   candidatas (pieza, color, de qué PR salió).
2. **Empacar**: un agente arma el microproyecto (repo propio, README, AGENTS.md, licencia, ejemplo), quita todo lo rojo
   y corre la revisión automática.
3. **Juan aprueba** cada pieza nueva antes de que salga (al principio, todas; después, solo las amarillas).
4. **Actualizar**: cuando cambia la pieza en Alma, el microproyecto sale con versión nueva y la página de novedades se
   actualiza sola.

## 6. Por dónde empezar
| Fase | Qué |
|---|---|
| 0 | Esta nota. |
| 1 | El **tablero del Kindle** como primer microproyecto (verde): repo público, estilo sugerido, AGENTS.md con novedades. |
| 2 | La revisión de cada PR (paso 1 de arriba) y la lista de candidatas. |
| 3 | La página de novedades y el empaque automático. |
| 4 | La versión pro y el cobro (por la web o la Caja de Alma, no dentro de la app de iPhone). |

## 7. Decisiones en niebla (para Juan, cuando retomemos)
1. **Licencia de lo verde**: abierta con atribución (cualquiera usa y adapta, debe nombrarnos) o abierta solo para uso
   no comercial.
2. **Dónde viven**: en la cuenta de GitHub de Spacio AM o en una marca aparte para las piezas.
3. **Primer cobro**: versión pro de una pieza, o todo gratis hasta tener la app de Alma lista para cobrar.

## 8. Riesgos
- **Regalar el corazón**: el semáforo y la revisión van antes que cualquier publicación.
- **Mantenimiento**: cada pieza pública es una promesa de actualizarla; empezar con pocas.
- **Este mismo repo es público**: esta nota no lleva precios ni números del negocio.
